# Suantechs Studio

Internal platform for producing short videos with AI assistance, from idea and script to rendering, approval and publishing.

**Role:** designer and main developer. **Stack:** TypeScript, NestJS, Vue, PostgreSQL, Redis, BullMQ, Remotion, Claude and OpenAI APIs.

## The problem

Generating a script or an image with AI is easy. Producing videos about finance repeatedly is not: figures must be correct, small edits must not change everything else, and someone has to be accountable for what gets published.

## Decisions

### A video is a document

Each video is a JSON document validated with Zod: scenes, narration, visual components and references to calculations. The renderer turns that document into a video. Versions are immutable, so comparing, reverting and auditing work on data.

### AI proposes patches

An instruction such as "shorten the second scene" returns a patch against the current document. The patch is validated and shown as a diff before it becomes a new version. The model does not write rendering code, so an invalid answer fails validation before anything is rendered.

*Trade-off:* the model can only use components the schema knows about. New visual ideas need engineering work first.

### Figures come from code

Financial values are computed by a deterministic library with decimal arithmetic. Scripts reference results instead of containing them, and a checker flags any number that has neither a calculation nor a cited source. Those findings block publication.

### State changes are requests

An external project board shows where each video is, but the API owns the state. Moving a card asks for a transition, and the API can refuse it, for example when an approval is missing.

### Spending is reserved before the work starts

Jobs that use paid AI reserve an upper bound in the same transaction that creates them. Two jobs starting together therefore cannot both spend the last of a budget.

## Testing

The calculation library has tests with known values and property-based tests, for example that a loan balance never becomes negative. Other suites cover patches, state transitions and permissions, including a check that every API route declares the permission it needs.

# Per-conversation ordering on a concurrent queue

Chat messages from one person must be handled in order, while different people's messages should run in parallel. A queue with several consumers gives you the second and not the first.

Each message gets a position when it arrives. A worker runs it only when the previous position has finished, and otherwise puts it back without using up a retry. Waiting has a limit, so one lost message cannot block a conversation forever.

```bash
npm install && npm run typecheck && npm test
```

The rule is a pure function in `ordering.ts`; `conversation.processor.ts` applies it with NestJS and BullMQ. The tests use an in-memory position store and a fake job, so they do not cover Redis itself.

Delivery is at least once: if a worker dies after handling a message and before recording it, the message runs again. Handlers still need to be idempotent.

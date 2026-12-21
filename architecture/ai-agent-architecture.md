# Keeping an LLM agent within bounds

These are the rules I follow when a model can cause real effects, such as creating an order.

```mermaid
flowchart LR
  M[Message] --> Q[Queue]
  Q --> L[LLM]
  L -- tool call --> V[Validate and resolve]
  V -- error or question --> L
  V --> S[(Application state)]
  S --> G{Ready to commit?}
  G -- no --> L
  G -- yes --> T[Transaction]
```

## The model requests, code decides

Tools have schemas, but a valid schema does not make a valid request. The server resolves names to real records, checks permissions and computes amounts. Totals are never accepted from the model.

## Critical steps are deterministic

Conditions for an irreversible action live in code. If confirmation is required, the system checks for it, however certain the model sounds.

## Ambiguity goes back to the user

When two products match, the tool returns the options and the agent asks. Guessing is cheaper in the moment and more expensive later.

## Context is a cost

Tool definitions are sent on every call. Listing every catalog identifier in a schema is precise but grows with the catalog, and it still does not replace validation. Short references resolved by the server cost much less.

## Limits and failure

- Spending and rate are limited per tenant as well as globally.
- Each limiter needs a decision about what happens when it is unavailable.
- Handing over to a person is a normal outcome and is tested like one.

## Evaluate outcomes

Unit tests cover the tools. Conversations are evaluated on the final state: the right items, the right total, no order when there should be none. Wording changes between runs and outcomes should not. Checks that code can do are done in code, and model-based grading is kept for what code cannot judge.

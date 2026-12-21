# Integration patterns

External services time out, repeat themselves and change without notice. These are the patterns I use for messaging, payments and identity.

## Incoming webhooks

1. Verify the signature against the raw body.
2. Record the event under its provider id, with a unique constraint.
3. Do the work so that running it twice is safe.
4. Answer quickly, and move slow work to a queue.

A unique constraint is more reliable than checking first and inserting later, because two deliveries can arrive at the same moment.

## Payments

A notification is a hint. The payment is confirmed with the gateway, including amount and type, before an invoice is settled. When the gateway cannot confirm, the payment stays pending and a reconciliation step asks again later. A person can trigger that check but cannot mark an unconfirmed gateway payment as approved, since that would allow settling an invoice nobody paid.

*Trade-off:* a legitimate payment may show as pending for a while. That is easier to repair than income that never existed.

Sample: [idempotent webhook](../code-samples/laravel/idempotent-webhook).

## Queues

Concurrency and order are in tension. I keep order only where it matters, usually within one conversation, and let the rest run in parallel. Waiting for a predecessor always has a limit.

Sample: [ordered queue](../code-samples/nestjs/ordered-queue).

## Side effects

An email, a push message or an analytics event should not undo a valid order. The main change is committed first, and secondary effects are attempted afterwards with their failures reported.

## Shared services

Identity, billing and notifications are shared across products behind defined contracts. Products verify tokens locally with public keys, so a request does not need a call to the identity service. A shared service is only worth it once a second product needs it.

## Adapters

Provider types stay at the edge. The rest of the code uses its own types, which makes a provider replaceable and tests simple.

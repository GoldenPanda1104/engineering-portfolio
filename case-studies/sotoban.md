# Sotoban

Multi-tenant SaaS for restaurants. Customers order over WhatsApp or at the counter, and the restaurant runs its kitchen, delivery, payments and catalog from one dashboard. Live at [sotoban.com](https://sotoban.com).

**Role:** founder and main developer. **Stack:** NestJS, Angular, PostgreSQL, Redis, BullMQ, OpenAI, Docker, GitHub Actions.

## The problem

Orders that arrive by chat are free text: half sentences, corrections, voice notes, a location sent before the order. A restaurant needs them as structured orders with the right products and the right total, and it needs that to hold during the busiest hour.

## Decisions

### The model talks, the server decides

The agent interprets the conversation and requests operations through typed tools. It never supplies a price or a total. The server matches products against the catalog, asks when a modifier is ambiguous, and recomputes every amount. Before an order is created, ordinary code checks the cart, fulfilment mode, location, payment method and the customer's explicit confirmation.

*Trade-off:* every new capability needs a tool, validation and tests, so it takes longer than extending a prompt. In exchange, a wrong model answer turns into a question and not into a wrong charge.

### Work outlives the request

A conversation turn can take several seconds, and a deployment may restart the API in the middle of it. Inbound messages go to a queue and the webhook is acknowledged once the job is accepted. Messages from one conversation keep their order while different conversations run in parallel. If the queue is unavailable, the turn runs inline and the fallback is counted, because losing a customer's message is the worse outcome.

### Isolation in two layers

Queries are scoped by tenant in the application, and the schema defines PostgreSQL row level security policies as a second barrier. See [multi-tenant isolation](../architecture/multi-tenant-isolation.md).

### AI capacity is shared, so it is budgeted

Provider rate limits apply to the whole account. A counter per tenant and minute stops one busy restaurant from using everyone's capacity. If the counter's store is down, requests are allowed: blocking all conversations to protect a limit would do more harm than the limit itself.

## Testing

Unit and integration tests cover pricing, orders, authorization and tenant scoping. The agent has its own evaluation suite: scripted conversations and a simulated customer run through the real pipeline, and graders compare the resulting order with the expected one. They check outcomes such as lines, subtotal, payment method and hand-off to a person, not the wording of the reply.

## Delivery

CI builds images tagged by commit. Deployments run migrations and then check that the running version matches the one that was released. Rolling back means deploying an earlier image.

## What I would do differently

I would build the conversation evaluations before tuning prompts. Without them, it is hard to tell an improvement from a change that only helps the example at hand.

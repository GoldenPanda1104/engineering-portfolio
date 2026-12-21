# Engineering portfolio

Case studies and small code samples from products I have designed and built.

The products are private, so this repository explains the decisions behind them instead of their source. The code samples were written for this repository; each one isolates a single problem and has tests that run in CI.

## Case studies

| Project | What it is | Main topics |
|---|---|---|
| [Sotoban](case-studies/sotoban.md) | Restaurant ordering over WhatsApp and at the counter | Multi-tenancy, LLM agents, queues |
| [Suantechs Studio](case-studies/suantechs-studio.md) | AI-assisted video production | Structured AI output, versioning, approvals |
| [Selektly](case-studies/selektly.md) | Recruiting and candidate matching | Embeddings, LLM evaluation, background jobs |
| [Novara Logistics](case-studies/novara-logistics.md) | Package reception and tracking | Modular monolith, database roles, auditability |
| [Moodle Wrapper Assistant](case-studies/moodle-wrapper-assistant.md) | Study assistant, open source | Browser automation, change detection, encryption |

## Architecture notes

- [Multi-tenant isolation](architecture/multi-tenant-isolation.md)
- [Keeping an LLM agent within bounds](architecture/ai-agent-architecture.md)
- [Integration patterns](architecture/integration-patterns.md)

## Code samples

| Sample | Shows |
|---|---|
| [PostgreSQL: tenant isolation](code-samples/postgresql/tenant-isolation) | Row level security, including the ways it fails silently |
| [NestJS: ordered queue](code-samples/nestjs/ordered-queue) | Per-conversation ordering with concurrent workers |
| [Laravel: idempotent webhook](code-samples/laravel/idempotent-webhook) | Applying a payment once when notifications repeat |

## About

I'm Juan Mendoza, a Senior Software Engineer focused on backend, SaaS architecture and applied AI. [GitHub](https://github.com/GoldenPanda1104) · [LinkedIn](https://www.linkedin.com/in/juan-andres-mendoza-ibarra/)

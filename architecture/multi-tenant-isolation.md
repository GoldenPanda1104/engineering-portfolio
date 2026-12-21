# Multi-tenant isolation

For most of the SaaS products I build, I prefer one database and one schema, a `tenant_id` on every tenant-owned table, and isolation enforced both in the application and in PostgreSQL.

## Why both layers

Filtering in the application is easy to read and easy to forget. One query without its condition is a data leak, and it looks like normal code in review. Row level security covers that case, because the database applies the filter whether or not the query mentions it.

RLS alone is not enough either. It does not decide which users may do what within a tenant, and a wrong role disables it without any error.

## How a request is scoped

```mermaid
sequenceDiagram
  participant C as Client
  participant A as API
  participant P as PostgreSQL
  C->>A: Request with token
  A->>A: Verify token, resolve tenant
  A->>P: BEGIN, set tenant for this transaction
  A->>P: Queries
  P-->>A: Rows of that tenant
  A->>P: COMMIT, setting is discarded
```

The tenant comes from the verified identity, never from a request parameter. The setting is local to the transaction because connections are pooled and reused.

## Ways it fails silently

| Failure | Result | Guard |
|---|---|---|
| The API connects as a superuser | Policies are ignored | Dedicated runtime role, checked after deployment |
| The API owns the tables | Policies are skipped by default | `FORCE ROW LEVEL SECURITY` |
| Setting applied to the session | The next request inherits a tenant | Transaction-local setting |
| No tenant set | An error, or worse, all rows | Policy that matches nothing by default |
| A child table has no policy | Data leaks through a join | Policies on children, composite foreign keys |
| A background job has no tenant | It reads zero rows and reports success | Explicit platform context, verified before trusting counts |

The last one is the least obvious. With RLS, "nothing to do" and "not allowed to see it" look identical.

## Costs

- Requests hold a transaction, so slow external calls must stay outside it.
- Policies that look up a parent table add work to each query. Storing `tenant_id` on child tables avoids it.
- Administrative access needs a deliberate bypass, which should live in one place that is easy to audit.

A schema or database per tenant is a better fit when customers require physical separation or independent restores. It makes migrations and connection management considerably harder.

Runnable version: [tenant isolation sample](../code-samples/postgresql/tenant-isolation).

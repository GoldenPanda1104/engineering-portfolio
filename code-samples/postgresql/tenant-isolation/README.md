# Tenant isolation with row level security

A small schema where PostgreSQL, not the query author, decides which tenant's rows are visible.

The tests run against an in-process PostgreSQL (PGlite), so there is nothing to set up:

```bash
npm install && npm test
```

They cover reads, writes, cross-tenant foreign keys, a connection with no tenant set, and the most common way to get this wrong: connecting as a role that ignores policies.

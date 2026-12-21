-- Tenant isolation enforced by PostgreSQL row level security.

CREATE TABLE orders (
  id        integer PRIMARY KEY,
  tenant_id uuid    NOT NULL,
  total     integer NOT NULL CHECK (total >= 0),
  UNIQUE (tenant_id, id)
);

-- The composite foreign key stops a line from pointing at another tenant's
-- order. Foreign key checks bypass RLS, so the policy alone would not.
CREATE TABLE order_lines (
  id        integer PRIMARY KEY,
  tenant_id uuid    NOT NULL,
  order_id  integer NOT NULL,
  FOREIGN KEY (tenant_id, order_id) REFERENCES orders (tenant_id, id)
);

-- Superusers and table owners skip policies by default. The application must
-- connect as a role that is neither.
CREATE ROLE app_runtime NOSUPERUSER NOBYPASSRLS;
GRANT SELECT, INSERT, UPDATE, DELETE ON orders, order_lines TO app_runtime;

ALTER TABLE orders      ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders      FORCE  ROW LEVEL SECURITY;
ALTER TABLE order_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_lines FORCE  ROW LEVEL SECURITY;

-- NULLIF matters: once a transaction-local setting has been used, it reads back
-- as '' rather than NULL, and ''::uuid raises an error. With NULLIF, a missing
-- tenant matches no rows.
CREATE POLICY tenant_isolation ON orders
  USING      (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation ON order_lines
  USING      (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

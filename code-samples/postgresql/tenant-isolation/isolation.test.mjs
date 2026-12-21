import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const A = '00000000-0000-0000-0000-00000000000a';
const B = '00000000-0000-0000-0000-00000000000b';
let db;

/** Runs work as the application role, pinned to a tenant for one transaction. */
const asTenant = (tenantId, work) =>
  db.transaction(async (tx) => {
    await tx.exec('SET LOCAL ROLE app_runtime');
    if (tenantId) {
      await tx.query("SELECT set_config('app.tenant_id', $1, true)", [tenantId]);
    }
    return work(tx);
  });

const orderIds = async (tx) =>
  (await tx.query('SELECT id FROM orders ORDER BY id')).rows.map((r) => r.id);

before(async () => {
  db = new PGlite();
  await db.exec(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
  await asTenant(A, (tx) => tx.query('INSERT INTO orders VALUES (1, $1, 500)', [A]));
  await asTenant(B, (tx) => tx.query('INSERT INTO orders VALUES (2, $1, 900)', [B]));
});

after(() => db.close());

test('a tenant reads only its own rows without a WHERE clause', async () => {
  assert.deepEqual(await asTenant(A, orderIds), [1]);
  assert.deepEqual(await asTenant(B, orderIds), [2]);
});

test('a missing tenant reads nothing, including on a reused connection', async () => {
  await asTenant(A, orderIds);
  assert.deepEqual(await asTenant(null, orderIds), []);
});

test('a tenant cannot insert rows for another tenant', async () => {
  await assert.rejects(
    asTenant(A, (tx) => tx.query('INSERT INTO orders VALUES (3, $1, 1)', [B])),
    /row-level security/,
  );
});

test("a tenant cannot update another tenant's rows", async () => {
  const result = await asTenant(A, (tx) =>
    tx.query('UPDATE orders SET total = 0 WHERE id = 2'),
  );
  assert.equal(result.affectedRows, 0);
});

test("a line cannot reference another tenant's order", async () => {
  await assert.rejects(
    asTenant(A, (tx) => tx.query('INSERT INTO order_lines VALUES (1, $1, 2)', [A])),
    /foreign key/,
  );
});

test('a superuser bypasses the policy, so it must not be the runtime role', async () => {
  assert.deepEqual(await orderIds(db), [1, 2]);
});

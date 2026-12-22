// Runs against the real database with rows it makes and then removes.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL), run = randomUUID().slice(0, 8), lot = `test-race-${run}:2027-01-01`, made = [];
const order = (qty = 1) => JSON.stringify({
  key_hash: `test-${run}`, user_id: null, lang: "en", items_total: 100 * qty, delivery: 50, test: true,
  parcels: [{ name: "Test", phone: "9876543210", address: "Test Street", pincode: "411001", gift: null, items: [{ lot, kind: "jar", product: "test", day: "2027-01-01", capacity: 5, qty, price: 100, arrive: null, extra: null }] }],
});
const hold = async (qty) => { const [r] = await sql`select hold_order(${order(qty)}::jsonb) as id`; made.push(r.id); return r.id; };
const pay = async (id, event, amount) => (await sql`select pay_order(${id}::uuid, ${event}, 'test', ${amount}) as r`)[0].r;
const taken = async () => (await sql`select taken from lots where id = ${lot}`)[0].taken;
const runOut = (id) => sql`update orders set hold_until = now() - interval '1 minute' where id = ${id}`;

try {
  const tries = await Promise.allSettled(Array.from({ length: 12 }, () => hold(1)));
  assert.equal(tries.filter((t) => t.status === "fulfilled").length, 5);
  assert.ok(tries.filter((t) => t.status === "rejected").every((t) => t.reason.message.includes(`full:${lot}`)));
  assert.equal(await taken(), 5);
  console.log("ok  12 buyers at once, 5 jars, 5 sold");

  const [a, b, c] = made;
  assert.deepEqual(await Promise.all([pay(a, `${run}-1`, 150), pay(a, `${run}-1`, 150), pay(a, `${run}-1`, 150)]), ["paid", "paid", "paid"]);
  assert.equal((await sql`select count(*)::int as n from payments where order_id = ${a}`)[0].n, 1);
  assert.equal(await pay(a, `${run}-2`, 150), "already_paid");
  console.log("ok  the same payment sent three times counts once");

  assert.equal(await pay(b, `${run}-3`, 1), "wrong_amount");
  assert.equal((await sql`select status from orders where id = ${b}`)[0].status, "held");
  console.log("ok  a wrong amount does not pay for an order");

  await runOut(b);
  await sql`select release_expired()`;
  assert.equal(await taken(), 4);
  assert.equal(await pay(b, `${run}-4`, 150), "paid");
  assert.equal(await taken(), 5);
  console.log("ok  a late payment takes the jar again while one is left");

  await runOut(c);
  await sql`select release_expired()`;
  await hold(1);
  assert.equal(await pay(c, `${run}-5`, 150), "refund_due");
  assert.equal(await taken(), 5);
  console.log("ok  a late payment for a sold-out batch is marked for refund");

  // Asked, never tried: a test must not depend on a refusal to keep the data safe.
  const [r] = await sql`select has_table_privilege('users', 'delete') as people, has_table_privilege('payments', 'delete') as money, has_schema_privilege('public', 'create') as make,
    exists (select 1 from pg_tables where schemaname = 'public' and tableowner = current_user) as owns`;
  assert.deepEqual(r, { people: false, money: false, make: false, owns: false });
  console.log("ok  the site's own role cannot remove people or payments, and owns no table");
} finally {
  await sql`delete from orders where key_hash = ${`test-${run}`}`;
  await sql`delete from lots where id = ${lot}`;
}

// Runs new files from db/migrations in order. Uses the owner connection, which the site itself never sees.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { Client } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL_OWNER;
if (!url) throw new Error("Set DATABASE_URL_OWNER");
const dir = path.join(import.meta.dirname, "../db/migrations");
const client = new Client(url);
await client.connect();
try {
  await client.query("create table if not exists migrations (name text primary key, ran_at timestamptz not null default now())");
  const done = new Set((await client.query("select name from migrations")).rows.map((r) => r.name));
  for (const name of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(name)) continue;
    await client.query("begin");
    try {
      await client.query(readFileSync(path.join(dir, name), "utf8"));
      await client.query("insert into migrations (name) values ($1)", [name]);
      await client.query("commit");
      console.log("ran", name);
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  }

  const password = process.env.APP_DB_PASSWORD;
  if (password) {
    if (!/^[A-Za-z0-9_-]{20,}$/.test(password)) throw new Error("APP_DB_PASSWORD must be 20 or more letters, digits, - or _");
    const { rowCount } = await client.query("select 1 from pg_roles where rolname = 'shop_app'");
    await client.query(`${rowCount ? "alter" : "create"} role shop_app login password '${password}'`);
    await client.query("grant usage on schema public to shop_app");
    await client.query("grant select, insert, update, delete on all tables in schema public to shop_app");
    await client.query("revoke all on migrations from shop_app");
    await client.query("revoke delete on payments, users from shop_app");
    await client.query("grant execute on all functions in schema public to shop_app");
    console.log("shop_app can read and write rows, and nothing else");
  }
} finally {
  await client.end();
}

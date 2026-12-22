import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { loadEnvironment, envFileArgument } from "./load-env.mjs";
await loadEnvironment(envFileArgument());
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing.");
const url = new URL(process.env.DATABASE_URL);
assert.ok(url.hostname.includes("-pooler"), "App connection must use Neon's pooled endpoint.");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 15000 });
try {
  await client.connect();
  assert.equal((await client.query("SELECT 1 AS ok")).rows[0].ok, 1);
  console.log(`PASS ${process.env.NEON_BRANCH || "configured branch"}: pooled Neon connection established.`);
  const tables = await client.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename LIKE 'salon_%'");
  for (const name of ["salon_content", "salon_sessions", "salon_rate_limits", "salon_uploads"]) assert.ok(tables.rows.some(row => row.tablename === name));
  console.log("PASS schema: salon_content, salon_sessions, salon_rate_limits, salon_uploads.");
  const key = `verification-${randomUUID()}`;
  await client.query("BEGIN");
  await client.query("INSERT INTO salon_rate_limits (key, attempts, expires_at) VALUES ($1, 1, now() + interval '1 minute')", [key]);
  assert.equal((await client.query("SELECT attempts FROM salon_rate_limits WHERE key = $1", [key])).rows[0].attempts, 1);
  await client.query("ROLLBACK");
  assert.equal((await client.query("SELECT 1 FROM salon_rate_limits WHERE key = $1", [key])).rowCount, 0);
  console.log("PASS transaction: write/read/rollback completed; no test rows retained.");
} finally { await client.end(); }

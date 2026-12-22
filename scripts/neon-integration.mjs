import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import pg from "pg";
import { loadEnvironment, envFileArgument } from "./load-env.mjs";

const envFile = envFileArgument();
if (!envFile) throw new Error("Use --env-file with an isolated salon-setup-verify-* Neon branch.");
await loadEnvironment(envFile);
if (!process.env.NEON_BRANCH?.startsWith("salon-setup-verify-")) throw new Error("Refusing to write test content outside the isolated verification branch.");
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
const origin = "http://localhost:3122";
const password = randomBytes(24).toString("base64url");
let server, cookie = "", initial;
async function boot() {
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3122"], { env: { ...process.env, APP_ORIGIN: origin, ADMIN_PASSWORD: password }, stdio: "ignore" });
  for (let attempt = 0; attempt < 120; attempt++) {
    try { if ((await fetch(origin + "/api/content")).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error("Production app did not become healthy.");
}
async function stop() {
  if (server && server.exitCode === null) await new Promise(resolve => { server.once("exit", resolve); server.kill(); });
}
async function request(path, method = "GET", body, authenticated = true) {
  return fetch(origin + path, { method, headers: { Origin: origin, "Content-Type": "application/json", ...(authenticated && cookie ? { Cookie: cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
}
async function json(response) {
  assert.ok(response.ok, `Expected successful HTTP response; got ${response.status}: ${await response.clone().text()}`);
  return response.json();
}
try {
  const tables = await db.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename LIKE 'salon_%'");
  for (const table of ["salon_content", "salon_sessions", "salon_rate_limits", "salon_uploads"]) assert.ok(tables.rows.some(row => row.tablename === table));
  console.log("PASS Neon schema: all four salon tables exist.");
  await boot();
  initial = await json(await request("/api/content"));
  assert.equal((await request("/api/admin/content", "PUT", initial, false)).status, 401);
  const login = await request("/api/admin/session", "POST", { email: "sivasakthisalon@gmail.com", password });
  assert.equal(login.status, 200);
  cookie = login.headers.get("set-cookie").split(";")[0];
  assert.equal((await json(await request("/api/admin/session"))).authenticated, true);
  assert.equal((await db.query("SELECT count(*)::int AS count FROM salon_sessions WHERE expires_at > now()")).rows[0].count > 0, true);
  console.log("PASS Admin sign-in: HTTP 200, session persisted in Neon.");
  const marker = `Neon verification ${randomUUID()}`;
  const draft = { ...initial, faqs: [...initial.faqs, { id: randomUUID(), question: marker, answer: "Temporary isolated-branch verification." }] };
  const result = await json(await request("/api/admin/content", "PUT", draft));
  assert.equal(result.content.version, initial.version + 1);
  assert.equal((await db.query("SELECT version FROM salon_content WHERE id = 1")).rows[0].version, result.content.version);
  const publicRead = await json(await request("/api/content"));
  assert.ok(publicRead.faqs.some(faq => faq.question === marker));
  assert.ok((await (await fetch(origin)).text()).includes(marker));
  assert.equal((await request("/api/admin/content", "PUT", draft)).status, 409);
  console.log("PASS Publish/read: HTTP 200, Neon row updated, refreshed homepage includes saved content; stale save returns 409.");
  await stop();
  await boot();
  assert.equal((await json(await request("/api/admin/session"))).authenticated, true);
  assert.ok((await json(await request("/api/content"))).faqs.some(faq => faq.question === marker));
  console.log("PASS Restart persistence: content and admin session survive a production app restart.");
  const latest = await json(await request("/api/admin/content"));
  await json(await request("/api/admin/content", "PUT", { ...initial, version: latest.version }));
  await json(await request("/api/admin/session", "DELETE"));
  assert.equal((await json(await request("/api/admin/session"))).authenticated, false);
  console.log("PASS Cleanup/logout: original content restored; session revoked.");
} finally {
  if (initial && cookie && server?.exitCode === null) {
    try { const latest = await json(await request("/api/admin/content")); await request("/api/admin/content", "PUT", { ...initial, version: latest.version }); } catch {}
  }
  await stop();
  await db.end();
}

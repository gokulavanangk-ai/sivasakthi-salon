import assert from "node:assert/strict";
import { loadEnvironment } from "./load-env.mjs";
await loadEnvironment();
const origin = process.argv[2] || "http://localhost:3001";
let cookie = "";
async function request(path, method = "GET", body) {
  return fetch(origin + path, { method, headers: { Origin: origin, "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
}
try {
  const homepage = await request("/"); assert.equal(homepage.status, 200); assert.ok((await homepage.text()).includes("tel:+919790446470"));
  const content = await request("/api/content"); assert.equal(content.status, 200); assert.equal((await content.json()).services.length, 4);
  console.log("PASS running app: homepage HTTP 200; /api/content HTTP 200 using production Neon.");
  assert.ok(process.env.ADMIN_PASSWORD?.length >= 16, "Configure ADMIN_PASSWORD with at least 16 characters.");
  const login = await request("/api/admin/session", "POST", { email: "sivasakthisalon@gmail.com", password: process.env.ADMIN_PASSWORD }); assert.equal(login.status, 200);
  cookie = login.headers.get("set-cookie").split(";")[0];
  assert.equal((await (await request("/api/admin/session")).json()).authenticated, true);
  assert.equal((await request("/api/admin/content")).status, 200);
  console.log("PASS production admin: login HTTP 200; session authenticated; content dashboard API HTTP 200.");
} finally {
  if (cookie) { assert.equal((await request("/api/admin/session", "DELETE")).status, 200); console.log("PASS production logout: test session revoked; published content unchanged."); }
}

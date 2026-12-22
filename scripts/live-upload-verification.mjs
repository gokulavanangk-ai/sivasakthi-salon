import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { put as clientPut } from "@vercel/blob/client";
import { loadEnvironment } from "./load-env.mjs";
await loadEnvironment();
if (process.env.RUN_LIVE_UPLOAD_TEST !== "1") throw new Error("Set RUN_LIVE_UPLOAD_TEST=1 to explicitly run the live upload/publish/restore checks.");
const origin = "https://sivasakthi-salon.vercel.app";
let cookie = "", initial, publishedVersion, phase = "login", failed = false;
const urls = [];
async function request(path, method = "GET", body) {
  return fetch(origin + path, { method, headers: { Origin: origin, "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body), cache: "no-store" });
}
async function json(response) {
  const body = await response.json();
  if (!response.ok) throw new Error(`HTTP ${response.status}${typeof body.code === "string" && /^[A-Z_]+$/.test(body.code) ? ` ${body.code}` : ""}`);
  return body;
}
async function image(kind, bytes) {
  phase = `${kind}.ticket`;
  const ticket = await json(await request("/api/admin/media/start", "POST", { kind, name: "salon-original-verification.jpg", mime: "image/jpeg", size: bytes.length }));
  phase = `${kind}.client_token`;
  const token = await json(await request("/api/admin/media/upload", "POST", { type: "blob.generate-client-token", payload: { pathname: ticket.pathname, multipart: false, clientPayload: null } }));
  phase = `${kind}.private_upload`;
  await clientPut(ticket.pathname, bytes, { access: "private", contentType: "image/jpeg", token: token.clientToken });
  phase = `${kind}.finalize`;
  const result = await json(await request("/api/admin/media/finalize", "POST", { id: ticket.id }));
  urls.push(result.url);
  phase = `${kind}.public_image`;
  const publicImage = await fetch(result.url); assert.equal(publicImage.status, 200); assert.equal(publicImage.headers.get("content-type"), "image/webp");
  console.log(`PASS live ${kind}: private upload, finalize HTTP 200, optimized public WebP HTTP 200.`);
  return result.url;
}
try {
  const login = await request("/api/admin/session", "POST", { email: "sivasakthisalon@gmail.com", password: process.env.ADMIN_PASSWORD });
  await json(login); cookie = login.headers.get("set-cookie").split(";")[0];
  initial = await json(await request("/api/admin/content"));
  const bytes = await readFile(new URL("../public/images/sivasakthi-storefront.jpg", import.meta.url));
  const hero = await image("hero", bytes);
  const service = await image("service", bytes);
  phase = "publish";
  const result = await json(await request("/api/admin/content", "PUT", { ...initial, hero: { ...initial.hero, desktopImageUrl: hero, altText: "Sivasakthi salon storefront and entrance" }, services: initial.services.map((item, index) => index ? item : { ...item, image: service, alt: "Sivasakthi salon storefront and entrance" }) }));
  publishedVersion = result.content.version;
  phase = "public_refresh";
  const live = await json(await request("/api/content"));
  assert.equal(live.hero.desktopImageUrl, hero); assert.equal(live.services[0].image, service);
  const homepage = await (await fetch(origin, { cache: "no-store" })).text(); assert.ok(homepage.includes(hero)); assert.ok(homepage.includes(service));
  console.log("PASS live publish/refresh: saved Hero and Service images appear in public API and server-rendered homepage.");
} catch (error) {
  failed = true;
  // Never print SDK error bodies or stacks: they can contain request credentials.
  const safeMessage = error instanceof Error && /^HTTP \d{3}(?: [A-Z_]+)?$/.test(error.message) ? error.message : "Verification check failed";
  console.error(`FAIL phase=${phase}: ${safeMessage}`);
} finally {
  if (initial && cookie && publishedVersion !== undefined) {
    try {
      const current = await json(await request("/api/admin/content"));
      if (current.version !== publishedVersion) throw new Error("Concurrent changes");
      await json(await request("/api/admin/content", "PUT", { ...initial, version: current.version }));
      console.log("PASS live restore: previous published configuration restored; unused verification images queued for deletion.");
    } catch { failed = true; console.error("RESTORE BLOCKED: check for concurrent edits before restoring; no newer content was overwritten."); }
  }
  if (cookie) {
    for (const url of urls) await request("/api/admin/media", "DELETE", { url }).catch(() => {});
    await request("/api/admin/session", "DELETE").catch(() => {});
  }
}
if (failed) process.exitCode = 1;

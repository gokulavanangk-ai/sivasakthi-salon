import assert from "node:assert/strict";
import { spawn } from "node:child_process";
const origin = "http://localhost:3121";
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-p", "3121"],
  {
    env: {
      ...process.env,
      APP_ORIGIN: origin,
      DATABASE_URL: "",
      BLOB_READ_WRITE_TOKEN: "",
      BLOB_STAGING_READ_WRITE_TOKEN: "",
      BLOB_PUBLIC_HOST: "",
    },
    stdio: "ignore",
  },
);
try {
  let ready = false;
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(origin + "/api/content")).ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  assert.ok(ready, "Test server ready");
  const request = (path, method, body, source = origin) =>
    fetch(origin + path, {
      method,
      headers: { Origin: source, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  for (const [path, method] of [
    ["/api/admin/media/start", "POST"],
    ["/api/admin/media/upload", "POST"],
    ["/api/admin/media/finalize", "POST"],
    ["/api/admin/media", "DELETE"],
    ["/api/admin/media/cleanup", "POST"],
    ["/api/admin/content", "PUT"],
    ["/api/admin/hero-upload", "POST"],
  ])
    assert.equal(
      (await request(path, method, {})).status,
      401,
      `${path} requires authentication`,
    );
  assert.equal(
    (
      await request(
        "/api/admin/media/start",
        "POST",
        {},
        "https://other.example",
      )
    ).status,
    403,
  );
  assert.equal((await fetch(origin + "/api/admin/content")).status, 401);
  const content = await (await fetch(origin + "/api/content")).json();
  assert.equal(content.version, 0);
  assert.ok(content.hero.desktopImageUrl.startsWith("/images/"));
  const login = await request("/api/admin/session", "POST", {
    email: "sivasakthisalon@gmail.com",
    password: "a-valid-long-test-password",
  });
  assert.equal(login.status, 503, "Missing persistence fails closed");
  const html = await (await fetch(origin)).text();
  assert.ok(html.includes("tel:+919790446470"));
  assert.ok(!html.includes("<form"));
  assert.equal((await fetch(origin + "/admin")).status, 200);
  console.log(
    "PASS production-mode smoke: all upload/delete/publish routes deny unauthenticated users, cross-origin requests rejected, missing persistence fails closed, public fallback and contact link render.",
  );
} finally {
  await new Promise((resolve) => {
    if (server.exitCode !== null) return resolve();
    server.once("exit", resolve);
    server.kill();
  });
}

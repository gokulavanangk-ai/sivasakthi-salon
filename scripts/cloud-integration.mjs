import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { put as clientPut } from "@vercel/blob/client";
import sharp from "sharp";
import pg from "pg";
try {
  process.loadEnvFile(".env.local");
} catch {}
const variables = [
  "DATABASE_URL",
  "BLOB_READ_WRITE_TOKEN",
  "BLOB_STAGING_READ_WRITE_TOKEN",
  "BLOB_PUBLIC_HOST",
];
if (
  process.env.RUN_CLOUD_TESTS !== "1" ||
  variables.some((key) => !process.env[key])
) {
  console.log(
    "SKIP cloud integration: set RUN_CLOUD_TESTS=1 and configure a dedicated test PostgreSQL database and both Vercel Blob stores. No cloud or redeployment persistence result is claimed.",
  );
  process.exit(0);
}
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
if ((await db.query("SELECT 1 FROM salon_content WHERE id=1")).rows.length) {
  await db.end();
  throw new Error(
    "Use an empty test database; refusing to modify existing published content.",
  );
}
const origin = "http://localhost:3119";
const password = randomBytes(24).toString("hex");
let server;
let cookie = "";
async function boot() {
  server = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-p", "3119"],
    {
      env: { ...process.env, APP_ORIGIN: origin, ADMIN_PASSWORD: password },
      stdio: "ignore",
    },
  );
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(origin + "/api/content")).ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Production test server did not start.");
}
async function stop() {
  if (server && server.exitCode === null) {
    await new Promise((resolve) => {
      server.once("exit", resolve);
      server.kill();
    });
  }
}
async function request(path, method = "GET", body, authenticated = true) {
  return fetch(origin + path, {
    method,
    headers: {
      Origin: origin,
      "Content-Type": "application/json",
      ...(authenticated && cookie ? { Cookie: cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
async function json(response) {
  assert.ok(response.ok, `Request failed (${response.status})`);
  return response.json();
}
let initial;
let current;
const urls = [];
async function upload(kind, bytes, mime = "image/png", name = "test.png") {
  const ticket = await json(
    await request("/api/admin/media/start", "POST", {
      kind,
      name,
      mime,
      size: bytes.length,
    }),
  );
  const token = await json(
    await request("/api/admin/media/upload", "POST", {
      type: "blob.generate-client-token",
      payload: {
        pathname: ticket.pathname,
        multipart: false,
        clientPayload: null,
      },
    }),
  );
  await clientPut(ticket.pathname, bytes, {
    access: "private",
    contentType: mime,
    token: token.clientToken,
  });
  const result = await json(
    await request("/api/admin/media/finalize", "POST", { id: ticket.id }),
  );
  urls.push(result.url);
  return result.url;
}
try {
  await boot();
  assert.equal(
    (await request("/api/admin/media/start", "POST", {}, false)).status,
    401,
  );
  assert.equal(
    (
      await request(
        "/api/admin/media",
        "DELETE",
        { url: "https://example.com/x" },
        false,
      )
    ).status,
    401,
  );
  const login = await request("/api/admin/session", "POST", {
    email: "sivasakthisalon@gmail.com",
    password,
  });
  assert.equal(login.status, 200);
  cookie = login.headers.get("set-cookie").split(";")[0];
  initial = await json(await request("/api/admin/content"));
  current = initial;
  assert.equal(
    (
      await request("/api/admin/media/start", "POST", {
        kind: "hero",
        name: "bad.svg",
        mime: "image/svg+xml",
        size: 30,
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await request("/api/admin/media/start", "POST", {
        kind: "gallery",
        name: "big.png",
        mime: "image/png",
        size: 5 * 1024 * 1024 + 1,
      })
    ).status,
    413,
  );
  const bytes = await sharp({
    create: { width: 160, height: 100, channels: 3, background: "#C8914A" },
  })
    .png()
    .toBuffer();
  const hero = await upload("hero", bytes);
  assert.equal(
    (await json(await request("/api/content"))).hero.desktopImageUrl,
    initial.hero.desktopImageUrl,
  );
  const saved = await json(
    await request("/api/admin/content", "PUT", {
      ...current,
      hero: {
        ...current.hero,
        desktopImageUrl: hero,
        mobileImageUrl: hero,
        altText: "Cloud persistence test",
      },
    }),
  );
  current = saved.content;
  assert.equal(
    (await json(await request("/api/content"))).hero.desktopImageUrl,
    hero,
  );
  assert.ok((await (await fetch(origin)).text()).includes(hero));
  assert.equal(
    (await request("/api/admin/media", "DELETE", { url: hero })).status,
    409,
  );
  assert.equal(
    (await request("/api/admin/content", "PUT", initial)).status,
    409,
  );
  const first = await upload("gallery", bytes);
  current = (
    await json(
      await request("/api/admin/content", "PUT", {
        ...current,
        gallery: [
          {
            id: "cloud-test",
            src: first,
            alt: "Test image",
            caption: "Test caption",
            visible: true,
          },
        ],
      }),
    )
  ).content;
  const second = await upload(
    "gallery",
    await sharp(bytes).negate().png().toBuffer(),
  );
  current = (
    await json(
      await request("/api/admin/content", "PUT", {
        ...current,
        gallery: [{ ...current.gallery[0], src: second }],
      }),
    )
  ).content;
  assert.equal(
    (await json(await request("/api/content"))).gallery[0].src,
    second,
  );
  await stop();
  await boot();
  assert.equal(
    (await json(await request("/api/content"))).hero.desktopImageUrl,
    hero,
  );
  assert.equal(
    (await json(await request("/api/admin/session"))).authenticated,
    true,
  );
  assert.equal((await fetch(hero)).status, 200);
  assert.equal((await fetch(second)).status, 200);
  current = (
    await json(
      await request("/api/admin/content", "PUT", {
        ...initial,
        version: current.version,
      }),
    )
  ).content;
  console.log(
    "PASS real cloud integration: private upload, optimization, publish/read, gallery replacement, protected deletion, version conflicts, and app-process restart persistence. This is not a Vercel redeployment or browser UI test.",
  );
} finally {
  if (initial && current && cookie) {
    try {
      const latest = await json(await request("/api/admin/content"));
      await request("/api/admin/content", "PUT", {
        ...initial,
        version: latest.version,
      });
      for (const url of urls)
        await request("/api/admin/media", "DELETE", { url });
    } catch {
      console.error(
        "Test cleanup incomplete; inspect the dedicated test stores.",
      );
    }
  }
  await stop();
  await db.end();
}

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  publicBlobHost,
  requireBlobConfiguration,
  requireDatabaseConfiguration,
  requireAppOrigin,
} from "../src/lib/media-config";
import {
  MediaFailure,
  configurationSnapshot,
  finalizeLogRecord,
  mediaOperation,
} from "../src/lib/media-failure";
import { apiError } from "../src/lib/api-error";

const keys = [
  "DATABASE_URL",
  "BLOB_READ_WRITE_TOKEN",
  "BLOB_STAGING_READ_WRITE_TOKEN",
  "BLOB_PUBLIC_HOST",
  "APP_ORIGIN",
] as const;
function withConfig(values: Record<string, string>, work: () => void) {
  const saved = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  try {
    for (const key of keys) delete process.env[key];
    Object.assign(process.env, values);
    work();
  } finally {
    for (const key of keys) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
}
function expectCode(work: () => unknown, code: string) {
  assert.throws(
    work,
    (error) => error instanceof MediaFailure && error.code === code,
  );
}

test("rejects the actual misconfigured store-ID hostname and accepts the Base URL", () => {
  expectCode(
    () =>
      publicBlobHost("store_hC8bexKWNmtGGuAE.public.blob.vercel-storage.com"),
    "PUBLIC_BLOB_HOST_INVALID",
  );
  assert.equal(
    publicBlobHost("hC8bexKWNmtGGuAE.public.blob.vercel-storage.com"),
    "hc8bexkwnmtgguae.public.blob.vercel-storage.com",
  );
  for (const value of [
    undefined,
    "",
    "https://hc8bexkwnmtgguae.public.blob.vercel-storage.com",
    "hc8bexkwnmtgguae.public.blob.vercel-storage.com/",
    "example.com",
  ])
    expectCode(() => publicBlobHost(value), "PUBLIC_BLOB_HOST_INVALID");
});
test("identifies each missing configuration before generic responses", () => {
  withConfig({}, () => {
    expectCode(requireDatabaseConfiguration, "DATABASE_NOT_CONFIGURED");
    expectCode(requireBlobConfiguration, "PUBLIC_BLOB_NOT_CONFIGURED");
    expectCode(requireAppOrigin, "APP_ORIGIN_NOT_CONFIGURED");
  });
  withConfig({ BLOB_READ_WRITE_TOKEN: "test-public-value" }, () =>
    expectCode(requireBlobConfiguration, "STAGING_BLOB_NOT_CONFIGURED"),
  );
  withConfig(
    {
      BLOB_READ_WRITE_TOKEN: "test-public-value",
      BLOB_STAGING_READ_WRITE_TOKEN: "test-staging-value",
    },
    () => expectCode(requireBlobConfiguration, "PUBLIC_BLOB_HOST_INVALID"),
  );
  withConfig(
    { APP_ORIGIN: "https://sivasakthi-salon.vercel.app" },
    requireAppOrigin,
  );
  withConfig({ APP_ORIGIN: "https://sivasakthi-salon.vercel.app/" }, () =>
    expectCode(requireAppOrigin, "APP_ORIGIN_INVALID"),
  );
});
test("structured logs contain only booleans and sanitized wrapper metadata", async () => {
  const secrets = {
    DATABASE_URL: "postgresql://private-user:private-password@private-host/db",
    BLOB_READ_WRITE_TOKEN: "public-secret-value",
    BLOB_STAGING_READ_WRITE_TOKEN: "staging-secret-value",
    ADMIN_PASSWORD: "admin-private-password",
    COOKIE: "session-private-value",
    APP_ORIGIN: "https://sivasakthi-salon.vercel.app",
    BLOB_PUBLIC_HOST: "hc8bexkwnmtgguae.public.blob.vercel-storage.com",
  };
  const unsafe = new Error(`${JSON.stringify(secrets)} raw-upload-bytes-AAAA`);
  unsafe.name = "BlobAccessError";
  let error: MediaFailure | undefined;
  try {
    await mediaOperation(
      "finalize.public_upload",
      "PUBLIC_BLOB_UPLOAD_FAILED",
      "Public image upload failed.",
      async () => {
        throw unsafe;
      },
    );
  } catch (caught) {
    error = caught as MediaFailure;
  }
  assert.ok(error);
  const record = finalizeLogRecord(error, secrets);
  assert.deepEqual(
    Object.keys(record).sort(),
    [
      "hasDatabaseUrl",
      "hasPublicBlobToken",
      "hasStagingBlobToken",
      "hasPublicBlobHost",
      "hasAppOrigin",
      "operation",
      "errorName",
      "errorMessage",
      "stack",
    ].sort(),
  );
  assert.equal(record.errorName, "BlobAccessError");
  assert.equal(record.operation, "finalize.public_upload");
  const serialized = JSON.stringify(record);
  for (const key of [
    "DATABASE_URL",
    "BLOB_READ_WRITE_TOKEN",
    "BLOB_STAGING_READ_WRITE_TOKEN",
    "ADMIN_PASSWORD",
    "COOKIE",
  ] as const)
    assert.ok(!serialized.includes(secrets[key]));
  assert.ok(!serialized.includes("raw-upload-bytes-AAAA"));
  assert.ok(record.stack.includes("at "));
  assert.equal(configurationSnapshot({}).hasDatabaseUrl, false);
});
test("SQL failure logs a safe specific reason and never raw driver details", async () => {
  const unsafe = Object.assign(
    new Error("SQL query credentials and private row content"),
    { code: "42P01" },
  );
  await assert.rejects(
    mediaOperation(
      "finalize.database_write",
      "DATABASE_WRITE_FAILED",
      "Database write failed.",
      async () => {
        throw unsafe;
      },
    ),
    (error) =>
      error instanceof MediaFailure &&
      error.code === "DATABASE_WRITE_FAILED" &&
      error.message.includes("migration"),
  );
});
test("admin responses expose safe codes but never stack traces or internal errors", async () => {
  const response = apiError(
    new MediaFailure(
      503,
      "IMAGE_PROCESSING_FAILED",
      "Image processing failed.",
      "finalize.image_processing",
      new Error("private internal details"),
    ),
  );
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    error: "Image processing failed.",
    code: "IMAGE_PROCESSING_FAILED",
  });
});

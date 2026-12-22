# Production finalize 503: root cause, repair and verification

## Exact root cause

The production `BLOB_PUBLIC_HOST` was set to:

```text
store_hC8bexKWNmtGGuAE.public.blob.vercel-storage.com
```

`vercel blob get-store store_hC8bexKWNmtGGuAE` reported the actual PUBLIC store Base URL:

```text
hc8bexkwnmtgguae.public.blob.vercel-storage.com
```

The configured value used the **store ID** (with `store_` prefix and mixed case) as the DNS label. The SDK returned the real public URL, so the old exact hostname comparison failed **after** uploading the WebP. That branch threw `Error("SETUP_REQUIRED")`. The global error handler returned the generic 503 without logging that exception. Both Blob stores and their credentials were present in production; the SSL warning was unrelated to this failure.

The public store already contained 11 files when inspected, consistent with uploads reaching `put()` before the failing hostname check. No historical files were deleted by this repair.

## Changes

- Corrected live `BLOB_PUBLIC_HOST` to the actual Base URL hostname, without protocol or path. Host validation now rejects a store-ID prefix, protocol, path or invalid hostname and compares canonical lowercase hostnames.
- Verified and explicitly set live `APP_ORIGIN=https://sivasakthi-salon.vercel.app`.
- Updated local and production `DATABASE_URL` and `DATABASE_URL_UNPOOLED` to `sslmode=verify-full`. Kept the existing Neon database/credentials. Production and Preview were targets of the existing shared database variables; the CLI updated both targets for those entries. No secret values were printed.
- Added configuration-specific and operation-specific error codes, including database, public/staging Blob, origin, host mismatch, image processing and database write/commit errors.
- Instrumented authentication, request validation, database connection/read/write/commit/rollback, private download/streaming, image processing, public upload, hostname verification and private cleanup failure paths.
- Structured logs contain exactly five configuration-presence booleans plus operation, safe error name, controlled error message and server-only wrapper stack. Original SDK/SQL messages, raw causes/stacks, request bodies, cookies, URLs, tokens, passwords and image bytes are never serialized. Known SQLSTATE values map to safe diagnostic descriptions. Cleanup/rollback failures are also logged rather than silently discarded.
- Admin errors include a safe `code`; the client displays it alongside the safe message. API responses never contain stack traces or raw internal causes.
- Added explicit `.vercelignore` rules for all environment files, private data and local artifacts.
- Preserved the private-staging -> server validation/optimization -> public Blob -> database record architecture.

Changed source files: `src/lib/media-config.ts`, `media-failure.ts`, `media-store.ts`, `api-error.ts`, `db.ts`, `upload-client.ts`, `src/app/api/admin/media/finalize/route.ts`, `next.config.ts`, `tests/media-finalize.test.ts`, `scripts/live-upload-verification.mjs`, `package.json`, `.env.example`, `.vercelignore`. Local ignored `.env.local` and `.vercel/project.json` were updated by setup; production variables were updated through authenticated Vercel CLI.

## Deployment

- Production URL: https://sivasakthi-salon.vercel.app
- Deployment ID: `dpl_Dh3Si1bfS9UEpuazjwKdehMqYbjg`
- Deployment URL: https://sivasakthi-salon-96ybx4ufj-gokulavanan-s-projects.vercel.app
- Created: **2026-12-22 05:51:52 UTC / 11:21:52 IST**
- Ready and assigned to the production alias.

All environment-update commands completed before this deployment was created. The corrected host and exact app origin were pulled back and verified as matching booleans; secret values remained non-readable placeholders. The failed earlier deployment did not replace production. Its test-only TypeScript mismatch was corrected before the successful deployment.

## Actual verification

```text
npm test
13 passed, 0 failed

npm run lint
passed

npx tsc --noEmit
passed

npm run build
Compiled successfully
Finished TypeScript
Generating static pages (15/15)

npm run db:check
PASS production: pooled Neon connection established.
PASS schema: salon_content, salon_sessions, salon_rate_limits, salon_uploads.
PASS transaction: write/read/rollback completed; no test rows retained.
```

The database check no longer emitted the SSL-mode alias warning.

Using the original salon storefront image and the real live admin APIs:

```text
PASS live hero: private upload, finalize HTTP 200, optimized public WebP HTTP 200.
PASS live service: private upload, finalize HTTP 200, optimized public WebP HTTP 200.
PASS live publish/refresh: saved Hero and Service images appear in public API and server-rendered homepage.
PASS live restore: previous published configuration restored; unused verification images queued for deletion.
```

Vercel request metadata independently confirmed:

```json
{"requestPath":"/api/admin/media/finalize","requestMethod":"POST","httpStatus":200}
{"requestPath":"/api/admin/media/finalize","requestMethod":"POST","httpStatus":200}
```

An authenticated invalid-ID request also verified the deployed failure path:

```text
HTTP 400, code INVALID_UPLOAD_REQUEST, no client stack trace
```

The matching Vercel server log contained all five booleans as `true`, operation `finalize.request_validation`, error name `ZodError`, a controlled validation message and server-only stack frames. No uploaded bytes, credentials, request IDs, cookies or database URLs were present in that structured record.

The test temporarily published real salon Hero/Service images, verified the public response and server-rendered homepage, then restored the previous configuration with a version check to avoid overwriting concurrent owner changes. Its unused files were deleted through the authenticated media API. No lasting content changes were made.

## Review and temporary artifacts

Automatic approval review rejected saving a raw environment API response because it could contain sensitive values. That operation was not executed and no such file was created. CLI metadata, store metadata and a subsequent deployment were sufficient to verify the repair. The ignored production env-pull diagnostic file was removed after checking the nonsecret host/origin values.

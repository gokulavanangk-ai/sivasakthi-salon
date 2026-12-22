> Latest live result: Hero and Service uploads, finalization, public delivery and publishing were verified on production after the hostname fix. See [FINALIZE-FIX.md](FINALIZE-FIX.md). Earlier blocked-test entries below describe the initial implementation audit.

> Update: Neon PostgreSQL is now connected and verified. See [NEON-SETUP.md](NEON-SETUP.md) for the latest database test evidence. The cloud-image tests below remain blocked by missing Vercel Blob credentials.

# Production image uploads: audit, setup and verification

## Audit result

The previous image system was **not deployment-safe**.

| Area | Previous storage | Failure mode |
| --- | --- | --- |
| Hero images | `.data/hero/*.webp` on the app server | Lost on ephemeral deployments/redeployments; unavailable to other instances |
| Hero settings | `.data/hero/config.json` | Local JSON was not shared or durable on Vercel |
| Gallery and service images | base64 in browser localStorage | Browser-only; other visitors never received updates; quota failures were suppressed |
| Gallery/service/FAQ metadata | browser localStorage | No shared publishing source |
| Admin sessions | process-memory Map | Other instances/redeployments did not recognize sessions |

There was no cloud object storage or persistent database. The original developer-supplied storefront/logo in `public/images` remain approved bundled fallback assets. Admin uploads no longer write there, to `.data`, or to browser storage. React state and object URLs are used only for unsaved drafts/previews.

## Selected provider and architecture

**Vercel Blob** is the only image storage provider, selected because this site is intended for Vercel. Two stores from this same provider are used: PRIVATE quarantine for original files and PUBLIC storage for decoded, optimized WebP images. PostgreSQL (for example Neon through Vercel Marketplace) stores published content and metadata, not image bytes. There is no Cloudinary integration.

Admin -> authenticated upload ticket -> short-lived, path-restricted token -> direct private Blob upload -> authenticated server finalization -> actual image decoding and validation -> public optimized WebP -> PostgreSQL media record -> explicit Save & Publish -> PostgreSQL content transaction -> `revalidatePath('/')`.

Files bypass the Vercel Function request-body limit. Finalization downloads the private image directly from Blob into bounded memory, validates actual decoded format against MIME, rejects SVG/animated/invalid images and files over 40 million pixels, strips metadata, and creates a WebP capped at 2560px for hero or 1800px wide for card/gallery images. Original files are never served by the public website. Private staging files have a one-day expiry and are deleted after successful finalization where possible.

Hero originals accept up to **8 MB**; gallery/service images accept up to **5 MB** each. Safe UUID filenames prevent collisions. All write/token/delete endpoints require a database-backed admin session and a same-origin request. HttpOnly, SameSite=Strict cookies use Secure in production. Session tokens are stored as SHA-256 hashes and expire after eight hours. Login attempts are limited in PostgreSQL, not server memory.

Published content includes URLs, hero settings, service details, gallery order/captions/alt text/visibility, FAQs and a version number. Service categories/offering lists and all homepage identity, copy, contact, navigation and SEO remain developer-controlled. Styles stay removed, as confirmed by the owner.

The public homepage reads PostgreSQL on every request and receives the published content on its initial server render. No browser localStorage overrides exist. Public JSON uses `Cache-Control: no-store`. Saving invalidates the homepage; refreshing or opening the public page shows saved content without rebuilding. An already-open page is not a live socket subscription: refresh it to see another session's edits.

Images use `next/image`, exact Blob hostname/path remote patterns, responsive sizes and stable aspect-ratio containers. The hero retains priority loading; gallery images remain lazy-loaded. New replacements get new URLs to avoid stale image caches.

## Exact required environment variables

Add these in **Vercel project -> Settings -> Environment Variables** for Production. Use isolated resources and appropriate origins for Preview/Development. None may have a `NEXT_PUBLIC_` prefix.

| Variable | Value/source |
| --- | --- |
| `ADMIN_PASSWORD` | A unique password of at least 16 characters |
| `DATABASE_URL` | PostgreSQL pooled TLS connection URL, preferably from the connected Neon integration |
| `BLOB_READ_WRITE_TOKEN` | Read/write token for the PUBLIC Vercel Blob store |
| `BLOB_STAGING_READ_WRITE_TOKEN` | Read/write token for the PRIVATE Vercel Blob store |
| `BLOB_PUBLIC_HOST` | Exact public store hostname, e.g. `store-id.public.blob.vercel-storage.com`; no scheme/path |
| `APP_ORIGIN` | Exact origin admins visit, e.g. `https://your-verified-domain.com`; no trailing slash. Locally `http://localhost:3000` |

`.env.example` contains placeholders only. A credential that had been entered there was removed. Keep real values only in `.env.local` and deployment secrets. Rotate any password that has been shared publicly or committed; no secret rotation was performed by this task.

### Setup sequence

1. In the Vercel project's Storage tab create/connect a PUBLIC Blob store. Connect its read/write token as `BLOB_READ_WRITE_TOKEN`.
2. Create/connect a PRIVATE Blob store from the same provider. Use a custom prefix or manually set its token under `BLOB_STAGING_READ_WRITE_TOKEN`; do not overwrite the public-store token.
3. Set `BLOB_PUBLIC_HOST` to the public store's actual hostname. It must match the token's store. Never use a private-store hostname for public images.
4. Add a PostgreSQL integration (such as Neon) from Vercel Marketplace, and configure its pooled TLS URL as `DATABASE_URL`. Separate preview/test databases from live data. The app uses Vercel's database-pool lifecycle helper.
5. Install the schema once using the database SQL editor with `db/schema.sql`, or configure local secrets and run `npm run db:migrate`. Deployments reuse these tables; do not reset them on redeploy.
6. Set `ADMIN_PASSWORD` and `APP_ORIGIN` in the matching environment. Locally copy variable names from `.env.example` into `.env.local` and supply real values. Never paste credentials into chat.
7. Restart locally or redeploy once to load environment settings, including the `next/image` remote hostname. Sign in at `/admin` with `sivasakthisalon@gmail.com`.
8. Upload files, review draft/current-published previews, enter meaningful alt text, and Save & Publish. Verify from a separate public browser session.

If PostgreSQL is not configured, admin login/publishing returns a setup error and has no disk or localStorage fallback. Blob setup is required for image uploads/deletions, but does not block authenticated metadata editing. The public site can still show the original approved developer defaults if `DATABASE_URL` is absent. A configured database failure is reported rather than silently replacing published content with defaults.

## Replacement, deletion and failures

- Uploading changes only the draft. Upload failures do not replace an existing saved image. Save/Publish is disabled during uploads, and retry retains the failed file selection.
- Gallery supports multiple uploads, replacement, captions, alt text, visibility and ordered move controls.
- All destructive reset/removal/discard actions require confirmation. Published shared images are protected from deletion while any hero/gallery/service still references them.
- Saving commits the new document before deleting removed, unused cloud files. Cleanup failures leave the website published and report a warning; retry through the cleanup action. Rows marked `deleting` cannot be republished.
- Concurrent edits use a version check. A stale save gets HTTP 409, keeping the last saved document intact. Reload published content before editing again.
- Discard restores the saved draft and tries to delete newly uploaded files no longer needed. Uploads superseded multiple times or abandoned by closing a tab are cleaned by **Clean unused uploads** after 24 hours. That action also retries pending deletions. Cloud staging TTL removes unfinished private uploads.
- Do not manually delete media in the Blob dashboard while the content database still references it.

## Legacy content migration

The former `.data` directory and existing browser localStorage were not erased. They are not read by the live application now. This workspace contained a legacy hero `config.json` but no uploaded hero image binaries when inspected. Back up any old files/browser uploads before clearing them or redeploying the legacy app. Re-upload those originals through the new media manager after cloud setup, then re-enter captions/alt text and publish. No real cloud migration could be performed without credentials. The bundled storefront and logo need no migration.

## Tests and honest deployment status

Commands:

```text
npm run db:migrate
npm test
npm run lint
npx tsc --noEmit
npm run build
npm run test:smoke
npm run test:cloud
```

`npm test` exercises real file decoding, format/MIME mismatch, renamed SVG, oversized byte buffers, 8/5 MB limits, pixel bounds, image resizing, content shape validation, ordering and visibility. The production-mode smoke script starts an isolated `next start` server with persistence intentionally unset; it checks all writes are protected and absent cloud/database configuration fails closed.

`npm run test:cloud` is explicitly skipped until `RUN_CLOUD_TESTS=1` and real test credentials exist. Use a fresh **dedicated test database and Blob stores**. It refuses to modify an existing published content row. It uses the same short-lived client-token/private upload/finalization APIs as the browser, checks publishing, replacement, session persistence, protected deletion, optimistic version checks and app-process restart. It restores defaults and deletes its own files. An app-process restart is not a Vercel redeployment.

| Requested verification | Result in this workspace |
| --- | --- |
| Local real-cloud upload | Blocked: Blob/database credentials absent |
| Save + browser refresh persistence | Blocked: credentials absent; no cloud persistence pass claimed |
| Production project build | Passed |
| Production-equivalent process | Smoke checks passed; real-cloud production flow not run |
| Live hero upload/public refresh | Blocked: no connected Vercel project/secrets or live deployment |
| Gallery replacement public result | Real-cloud test supplied; blocked pending credentials |
| Invalid type / oversize rejection | Passed real decoder and boundary tests |
| Unauthenticated upload/delete/publish | Passed production-mode HTTP smoke checks |
| Redeploy, then verify old media | Not run; requires a real Vercel redeployment using the same Blob stores/database |
| Browser/mobile admin interactions | Not verified; browser automation host unavailable |
| Lint and TypeScript | Passed |

**This implementation is not certified production-ready yet.** The code uses persistent cloud/database services, but stores are not connected and live upload, browser-refresh and actual redeployment persistence tests remain necessary. Run the real cloud suite, then perform the following live smoke sequence: upload/publish hero; open public homepage in a separate session; replace a gallery image and save; redeploy with unchanged stores/database; confirm hero/gallery URLs and settings still resolve. Record the deployment IDs and test results before launch.

Provider references: [Vercel direct client uploads](https://vercel.com/docs/vercel-blob/client-upload), [Blob security](https://vercel.com/docs/vercel-blob/security), [Blob SDK and TTL](https://vercel.com/docs/vercel-blob/using-blob-sdk), [Neon pooling](https://neon.com/docs/connect/connection-pooling).

## Changed files

- `package.json`, `package-lock.json`, `.env.example`, `next.config.ts`
- `src/data/content.ts`, `src/context/SiteContentContext.tsx`
- `src/lib/admin-auth.ts`, `api-error.ts`, `db.ts`, `content-store.ts`, `media-store.ts`, `image-validation.ts`, `upload-client.ts`, `hero-store.ts`
- `src/app/page.tsx`, `layout.tsx`, `admin/page.tsx`
- `src/components/admin/HeroBannerManager.tsx`, `ImageUpload.tsx`, `src/components/Services.tsx`, `Gallery.tsx`
- `src/app/api/admin/session/route.ts`, `admin/content/route.ts`, `admin/media/route.ts`, `admin/media/start/route.ts`, `admin/media/upload/route.ts`, `admin/media/finalize/route.ts`, `admin/media/cleanup/route.ts`, `admin/hero-upload/route.ts`
- `src/app/api/content/route.ts`, `hero/route.ts`, `hero/image/[name]/route.ts`
- `db/schema.sql`, `scripts/migrate.mjs`, `scripts/security-smoke.mjs`, `scripts/cloud-integration.mjs`, `tests/image-validation.test.ts`, `hero-integration.mjs`
- `README.md`, `HERO-ADMIN.md`, `PHASE9.md`, `PRODUCTION-UPLOADS.md`

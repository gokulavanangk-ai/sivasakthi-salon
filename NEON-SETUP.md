> Follow-up: production Blob uploads are now configured and verified, and database SSL settings use verify-full. See [FINALIZE-FIX.md](FINALIZE-FIX.md).

# Neon setup and verification

## Linked service

- Organization: `org-shy-silence-84709102`
- Project: `odd-art-54148442` (`sivasakthi-salon`)
- Branch: `production` (`br-soft-base-bi5ios2i`)
- Provisioned service: Postgres only. Vercel remains the frontend host; Vercel Blob remains the image-storage provider.

Installed `neon@latest` globally, completed the CLI browser sign-in, and ran:

```text
neon init -y --org-id org-shy-silence-84709102 --project-id odd-art-54148442 --branch production --services postgres
neon deploy
```

Deploy output:

```text
Applying to branch production (br-soft-base-bi5ios2i)
No changes ? branch production already matches the policy.
Utilized services: Postgres
Pulled 5 Neon variables into .env.local
```

`neon.ts` is the checked-in service policy. `.neon` holds the ignored local branch binding. `.env.local` contains actual connection secrets and remains ignored. The CLI preserved the existing admin credential. Do not print or commit connection URLs.

## Application wiring

- `DATABASE_URL`: pooled Neon endpoint for the existing `pg` driver and Vercel `attachDatabasePool` lifecycle handling.
- `DATABASE_URL_UNPOOLED`: direct endpoint used by `npm run db:migrate` for schema changes.
- `NEON_BRANCH`, `NEON_BRANCH_ID`: local branch identity used by tooling and verification scripts.
- `NEON_FUNCTION_HOST_SUFFIX`: CLI-supplied metadata; no Neon Function is declared or provisioned.

The server validates its required database environment with `parseEnv(neonConfig, ["DATABASE_URL"])`. Scripts use Next.js environment-file precedence via `@next/env`; an explicit `--env-file` selects isolated test credentials. Missing storage credentials no longer prevent the admin from loading or publishing metadata. Image uploads still require the separately configured Vercel Blob stores.

The installed Neon and neon-postgres skills recommend preserving the existing driver and using `pg` plus Vercel pooling for this runtime, with direct connections for migrations. No ORM, auth provider, or object-storage migration was introduced.

## Schema and tests performed

Created an expiring branch, `salon-setup-verify-20261222`, from production. Applied `db/schema.sql` there first with the direct connection, then applied the same idempotent, transactional schema to production. The four tables are `salon_content`, `salon_sessions`, `salon_rate_limits`, and `salon_uploads`.

Commands and output proving the production database connection:

```text
npm run db:migrate
Database schema installed on production using the direct connection.

npm run db:check
PASS production: pooled Neon connection established.
PASS schema: salon_content, salon_sessions, salon_rate_limits, salon_uploads.
PASS transaction: write/read/rollback completed; no test rows retained.
```

Build and app-level verification:

```text
npm run build
Compiled successfully
Finished TypeScript
Generating static pages (15/15)

npm run test:neon -- --env-file .env.neon-verify
PASS Neon schema: all four salon tables exist.
PASS Admin sign-in: HTTP 200, session persisted in Neon.
PASS Publish/read: HTTP 200, Neon row updated, refreshed homepage includes saved content; stale save returns 409.
PASS Restart persistence: content and admin session survive a production app restart.
PASS Cleanup/logout: original content restored; session revoked.

npm run start -- --hostname localhost --port 3001
Ready

npm run test:neon:app
PASS running app: homepage HTTP 200; /api/content HTTP 200 using production Neon.
PASS production admin: login HTTP 200; session authenticated; content dashboard API HTTP 200.
PASS production logout: test session revoked; published content unchanged.
```

The mutation/restart test used only the isolated Neon branch and restored its initial content. It started a real production-mode Next.js server, called the app's own authentication/content APIs, and queried real Neon rows; it was not a mocked database test. The temporary branch and its ignored credential file were removed after testing. Production received the schema and a write/read/rollback check, plus normal admin login/logout; no test copy or FAQ was published to production.

`npm run lint` and `npx tsc --noEmit` also passed. The built app is running at `http://localhost:3001`; `/admin` uses the existing configured admin email/password.

## Re-running later

```text
neon deploy
npm run db:migrate
npm run db:check
npm run build
npm run start -- --hostname localhost --port 3001
npm run test:neon:app
```

To rerun mutating integration tests, first create a fresh expiring `salon-setup-verify-*` branch, pull its Postgres credentials into an ignored file with `neon env pull --branch <name> --file .env.neon-verify --service postgres`, migrate that file with `npm run db:migrate -- --env-file .env.neon-verify`, and then run `npm run test:neon -- --env-file .env.neon-verify`. The test refuses to write to production. Remove the temporary resources afterwards.

For live Vercel hosting, add the pooled `DATABASE_URL` to the Vercel project's Production environment (or connect the same Neon integration), retain `ADMIN_PASSWORD` and `APP_ORIGIN`, and supply the existing Blob variables separately. Neon deploy provisions the Neon backend and pulls local variables; it does not deploy the Next.js frontend to Vercel.

## Warnings and remaining scope

- Global CLI installation, linking, deploy, migrations, build and real Postgres tests succeeded.
- Codex/Cursor/VS Code Neon plugins installed. Optional separate skills for Antigravity/Gemini/Copilot/OpenCode were skipped because this machine uses Node 20.19.6 and that installer requires Node 22.20+. The installed Codex skills were available and used; no Node upgrade was required for the app.
- npm printed existing peer-dependency/engine warnings. The build retained the existing `metadataBase` domain warning. `pg` printed a future SSL-mode semantics warning for the CLI-generated `sslmode=require`; the current driver validates TLS certificates. These were nonfatal.
- Blob credentials are still not configured, so this task does not claim image-upload or image-redeployment verification. Only Postgres was requested and deployed. No Managed Auth, Data API, Functions, Realtime, or Neon Object Storage service was added.

Changed: `neon.ts`, ignored `.neon`/`.env.local`, `.gitignore`, `.env.example`, `package.json`/lockfile, `src/lib/db.ts`, `src/app/api/admin/content/route.ts`, `scripts/load-env.mjs`, `scripts/migrate.mjs`, `scripts/neon-check.mjs`, `scripts/neon-integration.mjs`, `scripts/neon-app-check.mjs`, and the setup documentation.

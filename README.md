# Sivasakthi Hair and Beauty Salon

Next.js website with the existing dark/cream/gold design, GSAP/Lenis motion, accessible navigation and a content-only admin.

Start locally with `npm install` then `npm run dev`. The original developer-approved salon content renders without cloud credentials. Admin publishing requires persistent cloud storage and PostgreSQL; it intentionally has no local upload fallback.

Read [PRODUCTION-UPLOADS.md](PRODUCTION-UPLOADS.md) for exact Vercel Blob/PostgreSQL setup, environment variables, schema migration, security, upload lifecycle, legacy data migration, tests and outstanding live verification.

Secrets belong in `.env.local` locally and Vercel project environment settings for live deployment. `.env.example` has placeholders only. Never commit credentials.

Validation: `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npm run test:smoke`. Real-cloud tests: `npm run test:cloud` using dedicated test resources and `RUN_CLOUD_TESTS=1`.

Neon Postgres is connected and verified on the production branch. See [NEON-SETUP.md](NEON-SETUP.md) for driver choices, migration commands, end-to-end evidence, and remaining Blob configuration.

# Hero Banner admin

The original local-disk implementation has been replaced. See [production upload setup and audit](PRODUCTION-UPLOADS.md) for current architecture, environment variables, migration and testing.

Sign in at `/admin` using `sivasakthisalon@gmail.com` and the server-configured `ADMIN_PASSWORD`. PostgreSQL is now connected through Neon and sign-in/content publishing were verified. Both Vercel Blob stores still need configuration before image uploads work. No password is shipped in source.

The hero editor supports separate desktop/mobile images, current published previews, draft crop previews, alt text, overlay presets, confirmed reset, and Save & Publish / Discard. Hero text remains developer-controlled. Existing navbar motion is unchanged by the upload migration.

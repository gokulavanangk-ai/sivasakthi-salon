> Historical Phase 9 report. The localStorage/disk admin described below has since been replaced; see [current production upload audit](PRODUCTION-UPLOADS.md).

# Phase 9 content verification

The supplied business details live in `src/data/site.ts`. Homepage copy, contact information, navigation and SEO remain developer-controlled. No external stock images are used.

Uploaded assets: `shop photo.png` (storefront) and `sslogo.png` (logo). Their public copies are used across Hero, About, Gallery and CTA. No uploaded assets were left unplaced. The people depicted on the storefront sign are signage artwork, not identified staff, customers or examples of salon results.

The public site has no enquiry form, Styles section, team, testimonials, ratings, products or checkout. Services have empty default prices; the content editor can supply owner-confirmed prices later. Friday is closed.

Admin is limited to gallery, services and FAQ. The existing editor is a browser-local prototype: its email gate is not secure authentication, and localStorage changes are not shared with other visitors. Production owner access and publishing require a server-backed identity and content store. The content storage key was advanced to v2 so previous browser content cannot override verified defaults.

Validation: ESLint, TypeScript and production build passed. The rendered homepage was checked for exact phone, WhatsApp, email and Maps hrefs. Browser host access was unavailable, so desktop/mobile visual checks and interactive lightbox checks remain unverified. Keyboard focus containment and restoration were added to the lightbox.

Deployment: configure metadataBase with the verified production origin when it is available. No business domain was supplied; the invented example domain was removed. Next.js currently warns that social image URLs use localhost during local builds.

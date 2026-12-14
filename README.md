# Proxa Labs website

The Proxa Labs marketing site and its CMS, in one app:

- **Next.js 16** (App Router) renders every public page on the server.
- **Payload CMS 3** runs inside the same app: the admin is at `/admin`, the API at `/api`.
- **Postgres** stores the content. Uploaded media is kept on disk in `media/`.

> **Live at https://www.proxalabs.com**, on the single AWS server in `infra/temp-host/`.
> Merging to `main` does not deploy: run `infra/temp-host/deploy.sh` from the commit to release.

## Run it locally

You need Node 22.23.4 or newer (`nvm use` reads `.nvmrc`) and Docker.

```bash
cp .env.example .env        # then set PAYLOAD_SECRET and PREVIEW_SECRET (openssl rand -hex 32)
npm install
npm run db:up               # Postgres 16 in Docker, on port 5433
npm run dev                 # http://localhost:3000
```

Open `http://localhost:3000/admin` and create the first account; it becomes the admin.

To fill a fresh database with the content from the live site:

```bash
npx payload run scripts/import-live-content.ts
```

That script only reads the live site's public endpoints. It is safe to run again.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server. Payload updates the database schema automatically. |
| `npm run lint` | ESLint. |
| `npm test` | Unit tests for the pure logic (routes, content getter, rich-text adapter, security helpers, structured data). |
| `npm run build` | Production build. Needs a migrated database (pages are prerendered from it). |
| `npm run ci` | `payload migrate && next build`: what a deploy pipeline should run. |
| `npm start` | Serve the production build. |
| `node scripts/verify-site.mjs [url]` | Crawl the running site the way a search engine does and check every SEO basic. |
| `node scripts/e2e-check.mjs [url]` | Against a production build: publish, edit, unpublish and trash content through the CMS API and check what visitors and crawlers then see. Creates and removes its own "E2E" content; not for a live site. |
| `npm run generate:types` | Regenerate `src/payload-types.ts` after changing a collection. |
| `npm run payload -- migrate:create <name>` | Create a migration after changing a collection or global. |

`npm run ci` is for a database that only ever gets migrations. The development database has
its schema pushed automatically instead, so to try a production build locally, point
`DATABASE_URL` at a second, empty database first.

## How content works

**Fixed pages** (home, platform, advisory, …) keep their copy in code under `src/content/`.
Each one has a matching entry under *Site pages* in the admin where any field can be
overridden. An empty field means "use the built-in copy", which is shown as the placeholder.

**Everything else** lives in the CMS: blog posts, case studies, videos, landing pages built
from a kit of sections, forms, authors, media, the header menus and redirects.

**Publishing is immediate.** Pages are statically generated and cached. When something is
published, edited, unpublished or deleted, a hook refreshes exactly the pages it appears on,
plus the sitemap, `llms.txt` and the RSS feed. No rebuild is needed.

**Drafts, versions, scheduling and preview** are built in. Scheduled posts are published by a
job runner that starts with the server (`src/instrumentation.ts`).

**Roles.** Admins can do everything. Editors manage content but not users, site-page copy,
navigation, redirects or a landing page's custom code.

## SEO

- Every page is server-rendered with its title, description, canonical URL, Open Graph and
  Twitter tags (`src/lib/seo.ts`).
- Structured data is in the HTML: Organization, WebSite (with site search), BreadcrumbList,
  BlogPosting, ProfilePage, FAQPage, VideoObject, Service, SoftwareApplication and listing
  pages (`src/lib/jsonLd.js`). The company facts it states are in `src/content/company.js`.
- `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt` and `/blog/rss.xml` are generated
  from the CMS and leave out anything marked "hide from search engines".
- `robots.txt` names the AI crawlers (ChatGPT, Claude, Perplexity, Gemini, …) and lets them in.
- The questions and answers at the foot of the fixed pages are in `src/content/faqs.js`. Their
  structured data is made from the same words, so the two cannot drift apart.
- Each page has its own share card (`public/og`). Change the words in
  `src/content/shareCards.js`, then run `node scripts/make-og-image.mjs`.
- When you change what a fixed page says, move its date in `COPY_UPDATED` (`src/lib/pageMeta.js`).
- Blog, News, Case studies and Videos stay out of search engines while they are empty, and
  open up by themselves with their first item.
- Every author with a published article has a page at `/authors/<name>`.
- The articles by Proxa Labs started in `src/content/articles`, with their sources. The first
  deploy after they were merged puts them in the CMS (`scripts/publish-articles.ts`); edit them
  there from then on.
- On the live server (`INDEXNOW=1`) a published change is announced to Bing and other engines
  through IndexNow; `deploy.sh` announces the whole sitemap after a release. Google does not
  use IndexNow and reads the sitemap.
- To verify the site in Google Search Console and Bing Webmaster Tools, set
  `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` and `NEXT_PUBLIC_BING_SITE_VERIFICATION`, then rebuild.
- Unknown addresses return a real 404. Redirects from the CMS are permanent (308).
- All navigation is real `<a href>` links.
- Fonts are self-hosted (`public/fonts`, `src/fonts.css`). Uploaded images are resized to WebP.

`node scripts/verify-site.mjs` checks all of this against a running server, and CI runs it on every pull request together with `scripts/e2e-check.mjs`.

## Photographs and product screens

The marketing pages use real photographs and real screens of the apps. All of them are
listed, with their size and description, in `src/content/images.js`; the files are in
`public/assets/photos` and `public/assets/product`.

- **Photographs** are stock photos from Pexels (free for commercial use, no attribution
  required). Each entry records the page it came from. The people in them are models, so
  never place one beside a named quote or present it as a member of staff or a customer.
- **Product screens** are real screens of Forge, Cue, Stage and Trace, captured from local
  runs on throwaway data holding demo content only (made-up organisations, people and
  training text). The home page's product tour (`src/content/productTour.js`) lists which
  screen each product shows.
- **To add one:** `node scripts/optimize-image.mjs <source> public/assets/photos/<name> 1600 800`,
  then add an entry to `src/content/images.js` (a test checks the files exist).
- **To show one:** `<Photo name="…" />`, or one of the layouts in `src/components/media`
  (`HeroPhoto`, `PhotoBand`, `PhotoMosaic`, `ProductGlimpse`).

The floating effect is React Bits' TiltedCard, copied into `src/components/reactbits` with
its licence.

## Layout

```
src/app/(frontend)/   public routes and the root layout
src/app/(payload)/    Payload's admin and API (generated; do not edit)
src/payload.config.ts collections, globals, plugins, endpoints
src/collections/      posts, case studies, videos, landing pages, media, …
src/globals/          header menus, and one global per fixed page (generated from src/content)
src/endpoints/        /api/contact, /api/newsletter, /api/event-register, /api/submit-form
src/lib/data/         server-side data access (Payload's Local API)
src/lib/              routes, rich-text adapter, structured data, security helpers
src/views/            the page components
src/components/       shared components and the landing-page sections
src/migrations/       database migrations (used by production builds)
scripts/              content import, SEO check
```

## Before going live

- **Hosting.** Set up the production server and a deploy workflow. The server needs Node 22,
  a Postgres database and the variables in `.env.example`. Run `npm run ci` then `npm start`.
  `infra/temp-host/` is a temporary single-server copy with no domain, not the production setup.
- **Media storage.** Uploads are written to local disk (`media/`, `files/`). On AWS, add
  Payload's S3 storage adapter so they survive a redeploy. Gated files are served through
  `/api/gated-file`, which reads from disk and will need the same change.
- **Email.** Set `RESEND_API_KEY` and a `FROM_EMAIL` on a domain verified in Resend. Without the key, notification emails are only
  written to the server log (submissions are still stored under *Leads* and *Form submissions*).
- **Content.** Run the import against the production database, then create the admin and
  editor accounts.
- **Firebase.** `functions/`, `firebase.json`, the Firestore and Storage rules and the Hosting
  deploy workflow have been removed from this branch. They are still on `main`, which serves
  the live site. Retire the Firebase project once the new site has replaced it.

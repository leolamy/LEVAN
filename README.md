# LEVAN website

Static [Astro](https://astro.build) site with one Cloudflare Pages Function for quote requests.
Design spec: `docs/spec.md`.

## Making changes

Push changes straight to `main` as soon as they are made; no review branch is needed.
Cloudflare rebuilds and deploys the site automatically on every push to `main`, so a pushed change
goes live within a few minutes.

Model photos for the reference builder are background-removed cut-outs in `public/img/models/`,
listed per model in `MODEL_IMG` in `public/js/app.js`. Models without photos show their family picture.

## Run locally

Needs Node 22.23.4 or later (Astro 7 refuses to start on older versions).

```sh
npm install
npm run dev       # pages only, http://localhost:4321 (the form cannot send here)
npm run check     # type check
npm test          # quote function tests, fetch is mocked, nothing is sent
npm run build     # output in dist/
```

To run the pages and the function together:

```sh
cp .dev.vars.example .dev.vars   # then edit; .dev.vars is git-ignored
npm run build
npx wrangler dev                 # http://localhost:8787
```

A real `RESEND_API_KEY` in `.dev.vars` sends real email.

Each request is also handed to the private app (Worker `levan-workspace`) through the `APP` service binding in
`wrangler.jsonc`. If the app does not answer, the email still goes out, and the other way round.

## Where things are

The 2026 redesign (design by LUSANT Prod.) replaced the previous pages. The previous site is kept
on the branch `archive/legacy-site`.

| What | File |
|---|---|
| Header, mobile menu, footer, page head | `src/layouts/Site.astro` |
| Pages: home, reference builder, about, contact, privacy, 404 | `src/pages/` (`products/builder.astro` for the builder) |
| Styles and fonts (Archivo, self-hosted) | `public/css/site.css`, `public/css/fonts/` |
| Navigation, home sections, comparator, builder, quote form | `public/js/app.js` |
| Hero animation (dome light, then the machine) | `public/js/hero-anim.js` |
| Ordering-code data for the 31 models of the reference builder | `public/js/ref-data.js` |
| Images | `public/img/` |
| Form options, length limits, contact email | `src/data/quote.ts` |
| Quote function | `functions/api/quote.ts` |
| Redirects from old URLs | `public/_redirects` |

The contact form posts to `/api/quote` (the same Worker as before). A configuration made in the
reference builder is handed to the contact page in session storage and sent inside the message.

## Deploy on Cloudflare (Worker with static assets)

`wrangler.jsonc` serves `dist/` as static assets; `worker/index.ts` answers `/api/quote` with the
function in `functions/api/quote.ts`.

1. Cloudflare dashboard, Workers & Pages, Create application, From Git repository, pick the repository.
2. Build command `npm run build`, deploy command `npx wrangler deploy`, root `/`.
   Node comes from `.node-version`.
3. After the first deploy: the Worker, Settings, Variables and Secrets, add `RESEND_API_KEY` as a
   **Secret** (locally it lives in the git-ignored `.dev.vars`). `QUOTE_TO` and `QUOTE_FROM` are in
   `wrangler.jsonc`; `QUOTE_FROM` must be on the domain verified in Resend.
4. Send one test request from the `workers.dev` URL.
5. Custom domains (Worker, Settings, Domains & Routes): add `www.levancorp.com` once the preview is approved. Redirect the apex
   `levancorp.com` to `www` (canonical URLs and the sitemap use `www`). Before changing nameservers
   or records, export the current DNS zone and recreate every **MX**, SPF, DKIM and DMARC record.

## Resend domain verification

1. In Resend, Domains, add `levancorp.com` (the site sends from contact@levancorp.com). Until it shows as
   verified, Resend answers 403 "domain is not verified" and the form shows its error message; the reason
   appears in the Cloudflare Functions logs.
2. Add the DNS records Resend shows (DKIM, SPF, and the MX for its return path) exactly on the names it gives.
3. **Keep the existing MX records of `levancorp.com`.** They deliver the company mail. Resend's records are
   added next to them, never in place of them. Do not create a second SPF record on the same name.
4. When the domain shows as verified, send one test request (locally: `npx wrangler dev`).
   Use an API key limited to sending.

## Spam

The form has a honeypot field only. If spam arrives, add a Cloudflare rate limiting rule on `/api/quote`, or Turnstile.

## Assets to supply

Product pictures are in `public/img/` (the `cut-*.webp` files are cut-outs on a transparent
background). Still to supply: team portraits for the About page, real application photos, and
pictures of the Skylight and Machine Barlight families.

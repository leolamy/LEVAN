# LEVAN website

Static [Astro](https://astro.build) site with one Cloudflare Pages Function for quote requests.
Design spec: `docs/spec.md`.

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

## Where things are

| What | File |
|---|---|
| Product families, C-Bar specs, phone | `src/data/site.ts` |
| Form options, length limits, contact email | `src/data/quote.ts` |
| Quote function | `functions/api/quote.ts` |
| Redirects from old URLs | `public/_redirects` |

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

Each box on the site shows its label and size. Put the file in `public/images/` and add
`src="/images/file.jpg"` to the matching `<Placeholder>` (resize and compress first).

Logo, product photos, the software screenshot and the C-Bar frames now come from the owner's `assets/`
folder (optimized to WebP in `public/images/`).
Still missing:

| Asset | Size (px) | Page |
|---|---|---|
| C-Bar E and C-Bar S drawing with pinout | 1200 x 800 | model pages |
| Custom lighting (industrial PCB, pipe inspection) | 800 x 600 | `/products/custom` |
| RF tracking board, Active PoE board | 800 x 600 | `/products/custom` |
| AKENA main photo | 800 x 800 | hidden page (`_akena.astro`) |
| AKENA worn, pods, charger and case | 800 x 600 | hidden page (`_akena.astro`) |

Photos used in a loop (C-Bar, custom, applications) need a `src` added to that page's data list.

## To confirm before launch

- **Warranty.** The brochure says "lifetime warranty" (within LED lifespan); both C-Bar datasheets say 3 years.
  The site currently shows both.
- **C-Bar current.** 253 mA / 506 mA at 24 V is about 6 W / 12 W, but the datasheets give up to 95 W / 190 W.
- **C-Bar length.** "Useful length + 37 mm" and "+ 30 mm" are both listed; the drawing gives 15.70 cm for 15 cm.
- Client names from the brochure are not published until permission is confirmed.

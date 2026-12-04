# LEVAN website: design spec

## Intent
Replace https://www.levancorp.com/ (Squarespace) with a hand-coded showcase site for LEVAN,
a Texas company making vision & machine lighting and custom hardware. Audience: US engineers
and buyers. Single goal: get quote requests. No cart, no online payment, no prices needed to buy.

## Approaches
- **A. Astro + Cloudflare Pages (chosen by the owner).** Static, fast, free tier allows commercial use.
- B. Astro + Vercel: simpler deploy, free tier excludes commercial use.
- C. Next.js + Vercel: only worth it for a real shop or client area.

## Non-goals / anti-goals
No shop, CMS, accounts, blog, analytics, i18n. Must not look AI-generated: no gradients,
glassmorphism, emoji icons, pill badges, generic three-card grids, invented slogans or stats.

## Stack
- Astro (static output), TypeScript, plain CSS. No UI framework, no Tailwind, no Resend SDK.
- `functions/api/quote.ts`: Cloudflare Pages Function calling the Resend REST API with `fetch`.
- Env: `RESEND_API_KEY`, `QUOTE_TO` (contact@levancorp.com), `QUOTE_FROM`. Ship `.dev.vars.example`; no real secrets.

## Visual identity
White and dark navy (about #002459, from the brochure) only, plus neutral greys. **No orange.**
Shapes (owner, 2026-12-04, inspired by github.com/leolamy/Dentist_website): pill buttons, large rounded
product cards and panels; no diagonal cuts. Brochure cues: bold uppercase geometric headings (Poppins-like) with DM Sans-like body,
numbered catalog list (01 to 06), lettered setup options (A to E). Self-host fonts.
Light background. Data-sheet feel: spec tables, thin rules.

## Images
The owner has not supplied assets. Every photo and the logo is a clearly sized, labelled blank
placeholder from one component, so a real file can be dropped in later. Do not hotlink or download
images from the current site. Logo placeholder is the text "LEVAN".

## Content
English (US). Take text from the current site (all pages in /sitemap.xml) and the brochure below.
Fix obvious grammar. Never invent specs, claims, certifications or client names. Missing data is left blank
or says "Specifications on request".

Pages: `/`, `/products` (6 families), one page per family (bar, ring, backlight, coaxial, dome, spot),
`/products/c-bar-e`, `/products/c-bar-s` (spec tables from the public datasheets
/s/C-Bar-E-PDF-datasheet.pdf and /s/C-Bar-S-PDF-datasheet.pdf), `/custom` (custom lighting, custom
hardware & PCB, system integration), `/applications`, `/about` (incl. the JRLEDs testimonial and partner),
`/akena` (surgical headlight, quote request, no price), `/contact` (quote form), `/privacy` (short, factual:
what the form collects and where it goes), 404.
Redirect old URLs (`public/_redirects`, 301) to the new ones. Past events are dropped.
N-Bar and C-Bar I: list by name with "Specifications on request".

### Brochure
- Tagline: "Engineered to Enlighten" (site adds "Built to Last"). Subtitle: "Vision & Machine Lighting Solutions".
- Who we are: "LEVANCORP is an American company with extensive expertise in vision & machine lighting.
  Based in Texas, we offer the latest LED technology coupled with high-quality aluminum enclosures to make
  the most advanced and compact lighting products. Our lighting products are designed in the USA and backed
  by French manufacturing know-how since 2005."
- Why choose us: LED CRI > 90; embedded current drivers; lifetime warranty*; up to 300% overdrive strobe;
  programmable lighting; external control; temperature feedback loop.
  *Within LED lifespan (~50,000 h, depending on wavelength).
- 51+ countries, 1200+ clients.
- Catalog: 01 Bar lights, 02 Ring lights, 03 Backlights & light panels, 04 Coaxial, 05 Dome, 06 Spot.
- Set up: A variable sizes; B UV, Blue, Green, Red, NIR, SWIR, White; C filter/polarizer compatible;
  D programmable intensity/strobe; E customization.
- Contact: contact@levancorp.com, +1 (951) 415-5582, The Woodlands, Texas.
  Mailing: 9450 Pinecroft Drive #8124, Spring, TX 77387.
- The brochure's client name list is **not published** until the owner confirms permission.

## Quote form
Fields: name*, work email*, company*, phone, product family (preselected from `?product=`), wavelength,
quantity, message*. Works without JavaScript; with JS shows inline sending/success/error states.
Server: validate required fields, email format and length caps; reject non-form content; honeypot;
escape or send plain text only; `reply_to` = visitor; strip newlines from subject. On Resend failure
return an error that shows the contact email, never a fake success.
ponytail: honeypot only; add Turnstile / a Cloudflare rate limit rule if spam arrives.

## Changes (owner, 2026-12-04)
- AKENA hidden: code kept (`src/pages/_akena.astro` and commented lines), not built.
- Custom is not in the header: a card the same size as the families, just after them, on `/products` opens `/products/custom`.
- `/applications` presents the two files in `assets/` (lighting guide rebuilt in HTML, brochure) with animation.
- Datasheet PDFs and C-Bar I / N-Bar descriptions restored from the current site.

## Done when
`npm run build` and a type check pass; a runnable test covers the quote function (valid, missing field,
bad email, honeypot, Resend failure) with `fetch` mocked; no horizontal scroll at 375px; keyboard and
labels OK; per-page title/description, sitemap, robots.txt; `README.md` documents local run, Cloudflare
Pages deploy, Resend domain verification (keep existing MX records) and the list of assets to supply.

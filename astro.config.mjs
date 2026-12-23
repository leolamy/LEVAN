import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://www.levancorp.com",
  // about.html is served at /about by Cloudflare Pages, with no trailing-slash redirect.
  build: { format: "file" },
  trailingSlash: "never",
  // Family pages are drafts (noindex) until approved; keep them out of the sitemap until then.
  integrations: [sitemap({ filter: (page) => !/\/(bar-lights|ring-lights|backlights|dome-lights|coaxial-lights|spot-lights)$/.test(page) })],
});

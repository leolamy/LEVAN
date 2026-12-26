import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://www.levancorp.com",
  // about.html is served at /about by Cloudflare Pages, with no trailing-slash redirect.
  build: { format: "file" },
  trailingSlash: "never",
  // /lighting-techniques is a draft (noindex) until approved; keep it out of the sitemap until then.
  integrations: [sitemap({ filter: (page) => !/\/lighting-techniques$/.test(page) })],
});

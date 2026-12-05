// Cloudflare Worker entry. The static site in dist/ is served by Workers static assets (see wrangler.jsonc);
// this code only runs for requests that match no file, so it handles the quote endpoint and lets the
// assets layer answer everything else (including the 404 page).
import { onRequestPost } from "../functions/api/quote";

type Env = Parameters<typeof onRequestPost>[0]["env"] & { ASSETS: { fetch(request: Request): Promise<Response> } };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname === "/api/quote") {
      if (request.method === "POST") return onRequestPost({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
    }
    return env.ASSETS.fetch(request);
  },
};

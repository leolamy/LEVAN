// Cloudflare Pages Function: POST /api/quote -> one plain-text email through the Resend REST API,
// and a copy in the private LEVAN workspace (app.levancorp.com). The visitor gets an error only if both fail.
// ponytail: honeypot only; add Turnstile / a Cloudflare rate limit rule if spam arrives.
import { CBAR_OPTIONS, CONTACT_EMAIL, HONEYPOT, LIMITS, PRODUCTS, REQUIRED, WAVELENGTHS } from "../../src/data/quote.ts";

interface Asked { name: string; email: string; company: string; phone: string; details: [string, string][]; message: string }

interface Env {
  APP?: { ask(request: Asked): Promise<boolean> }; // service binding, see wrangler.jsonc
  RESEND_API_KEY?: string;
  QUOTE_TO?: string;
  QUOTE_FROM?: string;
}

type Field = keyof typeof LIMITS;

const MAX_BODY = 60_000; // 5000-char message, fully percent-encoded, plus the other fields
const LABELS: Record<Field, string> = {
  name: "Name",
  email: "Work email",
  company: "Company",
  phone: "Phone",
  product: "Product family",
  wavelength: "Wavelength",
  quantity: "Quantity",
  message: "Message",
};
const EMAIL = /^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\]+$/;
const SENT = "Request sent. We will reply to the email address you gave.";
const APP_WAIT = 5_000;
const NOT_SENT = `Your request could not be sent. Please email ${CONTACT_EMAIL} directly.`;

// Messages are fixed strings: nothing the visitor typed is ever echoed into the HTML.
function reply(request: Request, status: number, message: string): Response {
  const ok = status === 200;
  const headers = { "cache-control": "no-store" };
  if (request.headers.get("accept")?.includes("application/json")) {
    return Response.json(ok ? { ok, message } : { ok, error: message }, { status, headers });
  }
  const title = ok ? "Request sent" : "Request not sent";
  return new Response(
    `<!doctype html><html lang="en-US"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} | LEVAN</title><style>body{font:1.0625rem/1.6 system-ui,sans-serif;color:#1c2230;max-width:36rem;margin:4rem auto;padding:0 1.25rem}h1,a{color:#002459}</style></head><body><main><h1>${title}</h1><p>${message}</p>${ok ? "" : "<p>Use your browser's Back button to return to the form with your text.</p>"}<p><a href="/contact">Back to the contact page</a></p></main></body></html>`,
    { status, headers: { ...headers, "content-type": "text/html; charset=utf-8" } },
  );
}

// Never throws and never waits long: the email must go out whatever happens here.
async function keep(env: Env, asked: Asked): Promise<boolean> {
  if (!env.APP) return false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      env.APP.ask(asked),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("no answer in time")), APP_WAIT); }),
    ]);
  } catch (error) {
    console.error("quote: the workspace did not keep the request", error);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function onRequestPost({ request, env }: { request: Request; env: Env }): Promise<Response> {
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/x-www-form-urlencoded") {
    return reply(request, 415, `Please use the quote form, or email ${CONTACT_EMAIL}.`);
  }
  const tooLarge = `Your request is too long. Shorten it, or email ${CONTACT_EMAIL}.`;
  if (Number(request.headers.get("content-length")) > MAX_BODY) return reply(request, 413, tooLarge);
  const body = await request.text();
  if (body.length > MAX_BODY) return reply(request, 413, tooLarge);

  const form = new URLSearchParams(body);
  if (form.get(HONEYPOT)) return reply(request, 200, SENT); // bot: drop silently

  const problems: string[] = [];
  const config: string[] = []; // C-Bar configurator lines; every value must be one of the listed options
  for (const [field, [label, options]] of Object.entries(CBAR_OPTIONS)) {
    const value = form.get(field)?.trim();
    if (!value) continue;
    if (options.includes(value)) config.push(`${label}: ${value}`);
    else problems.push(`Choose a ${label.toLowerCase()} from the list.`);
  }

  const data = {} as Record<Field, string>;
  for (const field of Object.keys(LIMITS) as Field[]) {
    let value = (form.get(field) ?? "").replace(/\r\n?/g, "\n").trim();
    if (field !== "message") value = value.replace(/\s*\n\s*/g, " ");
    data[field] = value;
    const required = (REQUIRED as readonly string[]).includes(field) && !(field === "message" && config.length);
    if (!value && required) problems.push(`${LABELS[field]} is required.`);
    else if (value.length > LIMITS[field]) problems.push(`${LABELS[field]} is limited to ${LIMITS[field]} characters.`);
  }
  if (data.email && !EMAIL.test(data.email)) problems.push("Enter a valid work email address.");
  if (data.product && !Object.hasOwn(PRODUCTS, data.product)) problems.push("Choose a product family from the list.");
  if (data.wavelength && !WAVELENGTHS.includes(data.wavelength)) problems.push("Choose a wavelength from the list.");
  if (problems.length) return reply(request, 422, problems.join(" "));

  const kept = keep(env, {
    name: data.name,
    email: data.email,
    company: data.company,
    phone: data.phone,
    details: [
      ["Product family", PRODUCTS[data.product] ?? ""],
      ["Wavelength", data.wavelength],
      ["Quantity", data.quantity],
      ...config.map((line): [string, string] => [line.slice(0, line.indexOf(": ")), line.slice(line.indexOf(": ") + 2)]),
    ].filter(([, value]) => value) as [string, string][],
    message: data.message,
  });
  const emailFailed = async () => ((await kept) ? reply(request, 200, SENT) : reply(request, 502, NOT_SENT));

  if (!env.RESEND_API_KEY || !env.QUOTE_TO || !env.QUOTE_FROM) {
    console.error("quote: RESEND_API_KEY, QUOTE_TO or QUOTE_FROM is not set");
    return emailFailed();
  }

  const text = (Object.keys(LIMITS) as Field[])
    .filter((field) => field !== "message")
    .map((field) => `${LABELS[field]}: ${(field === "product" ? PRODUCTS[data.product] : data[field]) || "-"}`)
    .concat(config.length ? ["", "C-Bar configuration:", ...config] : [])
    .concat("", "Message:", data.message || "-")
    .join("\n");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: env.QUOTE_FROM,
        to: [env.QUOTE_TO],
        reply_to: data.email,
        subject: `${config.length ? "C-Bar quote request" : "Quote request"}: ${data.company} (${data.name})`.replace(/[\r\n\u2028\u2029]+/g, " "),
        text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      // Resend's reason (e.g. domain not verified), for the Cloudflare logs only: never shown to the visitor
      console.error("quote: Resend returned", response.status, (await response.text().catch(() => "")).slice(0, 300));
      return emailFailed();
    }
  } catch (error) {
    console.error("quote: Resend request failed", error);
    return emailFailed();
  }
  await kept;
  return reply(request, 200, SENT);
}

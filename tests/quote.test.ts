import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test, type Mock } from "node:test";
import { onRequestPost } from "../functions/api/quote.ts";
import { HONEYPOT } from "../src/data/quote.ts";

const env = { RESEND_API_KEY: "re_test", QUOTE_TO: "to@example.com", QUOTE_FROM: "from@example.com" };
const valid = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  company: "Analytical Engines",
  product: "bar",
  message: "Need two bar lights.",
};

let send: Mock<typeof fetch>;
beforeEach(() => {
  send = mock.method(globalThis, "fetch", async () => new Response('{"id":"1"}', { status: 200 }));
  mock.method(console, "error", () => {});
});
afterEach(() => mock.restoreAll());

function post(fields: Record<string, string>, headers: Record<string, string> = {}, environment = env) {
  const request = new Request("https://example.com/api/quote", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json", ...headers },
    body: new URLSearchParams(fields).toString(),
  });
  return onRequestPost({ request, env: environment });
}
const sent = () => JSON.parse(send.mock.calls[0].arguments[1]!.body as string);

test("valid request sends one plain-text email with the visitor as reply_to", async () => {
  const res = await post(valid);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).ok, true);
  assert.equal(send.mock.callCount(), 1);
  assert.equal(send.mock.calls[0].arguments[0], "https://api.resend.com/emails");
  const mail = sent();
  assert.equal(mail.reply_to, "ada@example.com");
  assert.deepEqual(mail.to, ["to@example.com"]);
  assert.equal(mail.from, "from@example.com");
  assert.equal(mail.html, undefined);
  assert.match(mail.text, /Need two bar lights\./);
  assert.match(mail.text, /Bar lights/);
});

test("newlines are stripped from the subject", async () => {
  await post({ ...valid, name: "Ada\r\nBcc: x@evil.test", company: "A\nB" });
  assert.doesNotMatch(sent().subject, /[\r\n]/);
});

test("missing required field is rejected", async () => {
  const res = await post({ ...valid, company: "   " });
  assert.equal(res.status, 422);
  assert.match((await res.json()).error, /Company/);
  assert.equal(send.mock.callCount(), 0);
});

test("bad email is rejected", async () => {
  for (const email of ["nope", "a@b", "a@b.com, c@d.com", "a b@c.com"]) {
    assert.equal((await post({ ...valid, email })).status, 422, email);
  }
  assert.equal(send.mock.callCount(), 0);
});

test("over-long and unknown values are rejected", async () => {
  assert.equal((await post({ ...valid, message: "x".repeat(5001) })).status, 422);
  assert.equal((await post({ ...valid, product: "laser" })).status, 422);
  assert.equal((await post({ ...valid, message: "x".repeat(70_000) })).status, 413);
  assert.equal(send.mock.callCount(), 0);
});

test("C-Bar configurator: options go into the email and the message becomes optional", async () => {
  const res = await post({ ...valid, message: "", model: "C-Bar S", source: "Red 625 nm", size: "30 cm", cord: "5 m" });
  assert.equal(res.status, 200);
  const { text, subject } = sent();
  assert.match(text, /C-Bar configuration:\nModel: C-Bar S\nLight source: Red 625 nm\nUseful length: 30 cm\nPower cord M8-4P-F: 5 m/);
  assert.match(subject, /^C-Bar quote request/);
  assert.equal((await post({ ...valid, model: "C-Bar I" })).status, 200);
});

test("C-Bar configurator: values outside the lists are rejected", async () => {
  assert.equal((await post({ ...valid, model: "C-Bar X" })).status, 422);
  assert.equal((await post({ ...valid, size: "1 km" })).status, 422);
  assert.equal((await post({ ...valid, message: "" })).status, 422); // no configuration: message still required
  assert.equal(send.mock.callCount(), 0);
});

test("non-form content is rejected", async () => {
  const res = await post(valid, { "content-type": "application/json" });
  assert.equal(res.status, 415);
  assert.equal(send.mock.callCount(), 0);
});

test("honeypot submissions are dropped without sending", async () => {
  const res = await post({ ...valid, hp_check: "http://spam.test" });
  assert.equal(res.status, 200);
  assert.equal(send.mock.callCount(), 0);
});

test("Resend error status returns a failure that shows the contact email", async () => {
  send.mock.mockImplementation(async () => new Response("nope", { status: 500 }));
  const res = await post(valid);
  assert.equal(res.status, 502);
  const body = await res.json();
  assert.equal(body.ok, false);
  assert.match(body.error, /contact@levancorp\.com/);
});

test("network failure and missing configuration are failures too", async () => {
  send.mock.mockImplementation(async () => {
    throw new TypeError("network");
  });
  assert.equal((await post(valid)).status, 502);
  assert.equal((await post(valid, {}, { ...env, RESEND_API_KEY: "" })).status, 502);
});

test("without JavaScript the answer is an HTML page", async () => {
  const res = await post(valid, { accept: "text/html" });
  assert.match(res.headers.get("content-type")!, /text\/html/);
  assert.match(await res.text(), /Request sent/);
});

test("the workspace gets a copy, and either path alone is enough", async () => {
  const kept: any[] = [];
  const APP = { ask: async (asked: unknown) => { kept.push(asked); return true; } };
  assert.equal((await post(valid, {}, { ...env, APP } as any)).status, 200);
  assert.equal(send.mock.callCount(), 1);
  assert.deepEqual(kept[0], { name: "Ada Lovelace", email: "ada@example.com", company: "Analytical Engines", phone: "", details: [["Product family", "Bar lights"]], message: "Need two bar lights." });
  const broken = { ask: async () => { throw new Error("down"); } };
  assert.equal((await post(valid, {}, { ...env, APP: broken } as any)).status, 200);
  send.mock.mockImplementation(async () => new Response("no", { status: 500 }));
  assert.equal((await post(valid, {}, { ...env, APP } as any)).status, 200);
  assert.equal((await post(valid, {}, { ...env, APP: broken } as any)).status, 502);
  assert.equal((await post(valid, {}, { ...env, APP: { ask: async () => false } } as any)).status, 502);
});

test("bots and invalid requests never reach the workspace", async () => {
  let calls = 0;
  const APP = { ask: async () => { calls++; return true; } };
  await post({ ...valid, email: "nope" }, {}, { ...env, APP } as any);
  await post({ ...valid, [HONEYPOT]: "x" }, {}, { ...env, APP } as any);
  assert.equal(calls, 0);
});

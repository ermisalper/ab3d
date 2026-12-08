// X-07 · Oberfläche für Kundinnen und Kunden ohne ChatGPT-Konto, umschaltbereit, aber nicht aktiv.
// Synthetisch und offline: keine echte Anmeldung, keine Mail, kein Server. Die Authentifizierung bleibt beim Backend (Codex).
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { closeHarness, json, mount, until } from "./helpers/component-dom.mjs";

const root = new URL("../", import.meta.url);
const { default: SignOutControl } = await import("../app/sign-out-control.tsx");
const { EMAIL_CODE_LOGIN_LIVE, signInHref } = await import("../app/sign-in-link.ts");
after(closeHarness);

async function sourceFiles(dir) {
  const entries = await readdir(new URL(dir, root), { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => entry.isDirectory() ? sourceFiles(`${dir}${entry.name}/`)
    : /\.(?:ts|tsx)$/.test(entry.name) ? [`${dir}${entry.name}`] : []));
  return nested.flat();
}

test("X-07 every customer sign-in link goes through sign-in-link.ts, so one switch moves all of them", async () => {
  const allowed = new Set(["app/sign-in-link.ts", "app/chatgpt-auth.ts", "app/brand-routing.ts"]);
  const offenders = [];
  for (const file of await sourceFiles("app/")) {
    if (allowed.has(file) || file.startsWith("app/api/")) continue;
    if (/["'`]\/signin-with-chatgpt/.test(await readFile(new URL(file, root), "utf8"))) offenders.push(file);
  }
  assert.deepEqual(offenders, [], "no hard-coded ChatGPT sign-in link in the interface");
  assert.equal(EMAIL_CODE_LOGIN_LIVE, false, "stays off until backend and operator approval");
  assert.equal(signInHref("/studio", "ab3d"), "/signin-with-chatgpt?return_to=%2Fstudio", "today: unchanged ChatGPT sign-in");
  assert.equal(signInHref("/studio", "ab3d", true), "/anmelden?return_to=%2Fstudio", "after the switch: own login page");
  assert.equal(signInHref("/cappatex/gestaltungen", undefined, true), "/cappatex/anmelden?return_to=%2Fcappatex%2Fgestaltungen");
});

test("X-07 a ChatGPT session keeps the document sign-out and sends no request", async () => {
  let calls = 0;
  const ui = await mount(SignOutControl, { provider: null, legacyHref: "/signout-with-chatgpt?return_to=%2F", className: "account-tabs-signout" },
    { fetch: async () => { calls++; return json({}); } });
  try {
    const link = ui.container.querySelector("a.account-tabs-signout");
    assert.equal(link.getAttribute("href"), "/signout-with-chatgpt?return_to=%2F");
    assert.equal(link.textContent, "Abmelden");
    assert.equal(ui.container.querySelector("button"), null);
    assert.equal(calls, 0);
  } finally { await ui.close(); }
  const chatgpt = await mount(SignOutControl, { provider: "chatgpt", legacyHref: "/signout-with-chatgpt?return_to=%2F" });
  try { assert.ok(chatgpt.container.querySelector("a")); } finally { await chatgpt.close(); }
});

test("X-07 an own customer session signs out with POST /api/auth/logout and only then leaves the page", async () => {
  const requests = [];
  let status = 500;
  const ui = await mount(SignOutControl, { provider: "email-code", legacyHref: "/signout-with-chatgpt?return_to=%2F", className: "account-tabs-signout" },
    { fetch: async (url, init) => { requests.push({ url, init }); return new Response(null, { status }); } });
  try {
    assert.equal(ui.container.querySelector("a"), null);
    await ui.click(ui.button("Abmelden"));
    await until(() => assert.match(ui.text(), /Abmelden hat nicht geklappt/));
    assert.equal(ui.redirects.length, 0, "a failed sign-out does not pretend success");
    status = 204;
    await ui.click(ui.button("Abmelden"));
    await until(() => assert.deepEqual(ui.redirects, ["/"]));
    assert.equal(requests.length, 2);
    for (const { url, init } of requests) {
      assert.equal(url, "/api/auth/logout");
      assert.equal(init.method, "POST");
      assert.equal(init.credentials, "same-origin");
      assert.equal(init.body, "{}");
    }
  } finally { await ui.close(); }
});

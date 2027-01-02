// Plan CLOUDFLARE-PLAN.md, no. 6: what the interface offers as sign-in on the separate CAPPATEX host.
// Synthetic and offline: no account, mail, provider or real host.
import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import React from "react";
import { closeHarness, json, mount, until } from "./helpers/component-dom.mjs";

const { SignInProvider } = await import("../app/sign-in-context.tsx");
const { signInMode } = await import("../app/sign-in-mode.ts");
const { signInLink } = await import("../app/sign-in-link.ts");
const { safeReturnTo } = await import("../app/login/auth-client.ts");
const { default: SiteHeader } = await import("../app/site-header.tsx");
const { default: SignOutControl } = await import("../app/sign-out-control.tsx");
const { default: EmailCodeLogin } = await import("../app/login/email-code-login.tsx");
const { default: PreparedReview } = await import("../app/cappatex/vorbereitung/[id]/review.tsx");
const { default: CappatexDesigner } = await import("../app/cappatex/cappatex-designer.tsx");
const names = ["CAPPATEX_HOST_MODE", "CUSTOMER_AUTH_ENABLED", "EMAIL_CODE_LOGIN_ENABLED", "CUSTOMER_AUTH_ALLOWED_ORIGINS", "CUSTOMER_AUTH_ENCRYPTION_KEY",
  "EMAIL_CODE_PROVIDER_APPROVED", "EMAIL_CODE_MAIL_PROVIDER", "BREVO_LOGIN_API_KEY", "CAPPATEX_LOGIN_FROM_EMAIL"];
const before = Object.fromEntries(names.map(name => [name, process.env[name]]));
const restore = () => { for (const name of names) if (before[name] === undefined) delete process.env[name]; else process.env[name] = before[name]; };
after(() => { restore(); closeHarness(); });
beforeEach(() => { for (const name of names) delete process.env[name]; });
const ready = { CAPPATEX_HOST_MODE: "cloudflare", CUSTOMER_AUTH_ENABLED: "true", EMAIL_CODE_LOGIN_ENABLED: "true",
  CUSTOMER_AUTH_ALLOWED_ORIGINS: "https://pilot.example.test", CUSTOMER_AUTH_ENCRYPTION_KEY: "ab".repeat(32),
  EMAIL_CODE_PROVIDER_APPROVED: "true", EMAIL_CODE_MAIL_PROVIDER: "brevo", BREVO_LOGIN_API_KEY: "offline-key", CAPPATEX_LOGIN_FROM_EMAIL: "login@pilot.example.test" };
const on = (mode, Component) => function WithSignInMode(props) { return React.createElement(SignInProvider, { mode }, React.createElement(Component, props)); };
const hrefs = ui => [...ui.container.querySelectorAll("a")].map(link => link.getAttribute("href") || "");
const PLATFORM = /signin-with-chatgpt|signout-with-chatgpt|\/callback|shopify/i;

test("the mode stays platform on the existing host and is off on the separate host until every login setting is there", () => {
  assert.equal(signInMode(), "platform");
  Object.assign(process.env, ready);
  assert.equal(signInMode(), "email-code");
  for (const name of names) {
    Object.assign(process.env, ready);
    if (name === "CAPPATEX_HOST_MODE") process.env[name] = "unknown"; else delete process.env[name];
    assert.equal(signInMode(), "off", `${name} missing or unknown`);
  }
  for (const name of ["CUSTOMER_AUTH_ENABLED", "EMAIL_CODE_LOGIN_ENABLED", "EMAIL_CODE_PROVIDER_APPROVED"]) {
    Object.assign(process.env, ready, { [name]: "false" });
    assert.equal(signInMode(), "off", `${name}=false`);
  }
});

test("links: unchanged on the platform, only /cappatex/anmelden on the separate host, none for AB3D or while closed", () => {
  assert.equal(signInLink("platform", "/cappatex#studio", "cappatex"), "/signin-with-chatgpt?return_to=%2Fcappatex%23studio");
  assert.equal(signInLink("email-code", "/cappatex#studio", "cappatex"), "/cappatex/anmelden?return_to=%2Fcappatex%23studio");
  assert.equal(signInLink("email-code", "/studio", "ab3d"), null);
  assert.equal(signInLink("email-code", "/konto"), null);
  assert.equal(signInLink("off", "/cappatex", "cappatex"), null);
});

test("the way back after a sign-in never leads to a sign-in, sign-out, provider or API address", () => {
  for (const bad of ["/signin-with-chatgpt?return_to=%2F", "/signout-with-chatgpt", "/callback", "/api/auth/logout", "/x/../api/auth/logout", "/x/..//evil.example",
    "/cappatex/anmelden?return_to=%2Fcappatex", "/anmelden"]) assert.equal(safeReturnTo(bad, "/cappatex"), "/cappatex", bad);
  for (const good of ["/cappatex/konto#tokens-kaufen", "/cappatex?preparationId=CPP-1&resume=1#studio", "/cappatex/anmeldenswert", "/apimotiv"])
    assert.equal(safeReturnTo(good, "/"), good);
});

test("header: no sign-in while closed, the own page once open, the platform link unchanged", async () => {
  for (const [mode, expected] of [["off", []], ["email-code", ["/cappatex/anmelden?return_to=%2Fcappatex%23studio"]], ["platform", ["/signin-with-chatgpt?return_to=%2Fcappatex%23studio"]]]) {
    const ui = await mount(on(mode, SiteHeader), { area: "cappatex", userName: null });
    try {
      assert.deepEqual([...new Set(hrefs(ui).filter(href => /anmelden|signin/.test(href)))], expected, mode);
      assert.equal(/Anmelden/.test(ui.text()), mode !== "off", mode);
      if (mode !== "platform") assert.ok(!hrefs(ui).some(href => PLATFORM.test(href)), mode);
    } finally { await ui.close(); }
  }
});

test("header: an e-mail code account keeps its account link and never shows its address", async () => {
  for (const mode of ["email-code", "off"]) {
    const ui = await mount(on(mode, SiteHeader), { area: "cappatex", userName: "kundin@example.test" });
    try {
      assert.equal(ui.container.querySelector(".account-button").getAttribute("href"), "/cappatex/konto");
      assert.equal(ui.container.querySelector(".account-button span").textContent, "Konto");
      assert.equal(ui.container.querySelector(".mobile-account-link").textContent, "Mein Konto");
      assert.doesNotMatch(ui.text(), /example\.test/);
    } finally { await ui.close(); }
  }
});

test("sign-out on the separate host is always POST /api/auth/logout, whatever the session type says", async () => {
  const calls = [];
  const ui = await mount(on("email-code", SignOutControl), { provider: null, legacyHref: "/cappatex" },
    { fetch: async (url, init) => { calls.push(`${init.method} ${url}`); return new Response(null, { status: 204 }); } });
  try {
    assert.equal(ui.container.querySelector("a"), null);
    await ui.click(ui.button("Abmelden"));
    await until(() => assert.deepEqual(ui.redirects, ["/"]));
    assert.deepEqual(calls, ["POST /api/auth/logout"]);
  } finally { await ui.close(); }
});

test("sign-in page: closed explains without a form; a failure on the separate host names no other sign-in and can be retried", async () => {
  const closed = await mount(EmailCodeLogin, { brand: "cappatex", returnTo: "/cappatex", legacyHref: null, closed: true });
  try {
    assert.equal(closed.container.querySelectorAll("form, input").length, 0);
    assert.match(closed.text(), /Die Anmeldung ist noch nicht geöffnet/);
    assert.deepEqual(hrefs(closed), ["/cappatex#studio", "/cappatex/kontakt"]);
  } finally { await closed.close(); }
  const ui = await mount(EmailCodeLogin, { brand: "cappatex", returnTo: "/cappatex", legacyHref: null },
    { fetch: async () => json({ error: "login_unavailable" }, 503) });
  try {
    assert.doesNotMatch(ui.text(), /ChatGPT|wie bisher/i);
    await ui.change(ui.container.querySelector('input[type="email"]'), "kundin@example.test");
    const { act } = React;
    await act(async () => { ui.container.querySelector("form").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })); });
    await until(() => assert.match(ui.text(), /Im Moment können wir dich nicht anmelden/));
    assert.doesNotMatch(ui.text(), /ChatGPT|wie bisher/i);
    await ui.click(ui.button("Erneut versuchen"));
    assert.equal(ui.container.querySelector('input[type="email"]').value, "kundin@example.test", "the address stays");
  } finally { await ui.close(); }
});

test("saved state after an expired session: own sign-in with the way back, or an explanation while closed", async () => {
  const id = "CPP-" + "a".repeat(32), fetch = async () => json({ error: "Bitte zuerst anmelden.", code: "sign_in_required" }, 401);
  for (const mode of ["email-code", "off"]) {
    const ui = await mount(on(mode, PreparedReview), { id }, { fetch });
    try {
      await until(() => assert.match(ui.text(), /Bitte zuerst anmelden/));
      const link = hrefs(ui).find(href => /anmelden/.test(href));
      if (mode === "off") { assert.equal(link, undefined); assert.match(ui.text(), /noch nicht geöffnet/); }
      else assert.equal(link, `/cappatex/anmelden?return_to=${encodeURIComponent(`/cappatex/vorbereitung/${id}`)}`);
      assert.ok(!hrefs(ui).some(href => PLATFORM.test(href)));
    } finally { await ui.close(); }
  }
});

test("studio without an account: every sign-in leads to the own page; closed shows none and explains it", async () => {
  const fetch = async path => path === "/api/account" ? json({ error: "Bitte zuerst anmelden." }, 401)
    : json({ products: [], catalogState: "empty", checkoutEnabled: false, message: "Testkatalog: leer." });
  for (const mode of ["email-code", "off"]) {
    const ui = await mount(on(mode, CappatexDesigner), {}, { fetch, url: "https://pilot.example.test/cappatex#studio" });
    try {
      await until(() => assert.ok(ui.container.querySelector(".cappatex-sign-in-note")));
      const links = hrefs(ui).filter(href => /anmelden|signin/.test(href));
      assert.deepEqual([...new Set(links)], mode === "off" ? [] : ["/cappatex/anmelden?return_to=%2Fcappatex%23studio"]);
      assert.equal(/Die Anmeldung ist noch nicht geöffnet/.test(ui.text()), mode === "off");
      assert.equal(ui.button("Motiv erstellen"), undefined, "no generation without an account");
    } finally { await ui.close(); }
  }
});

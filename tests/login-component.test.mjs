import assert from "node:assert/strict";
import { after, test } from "node:test";
import { closeHarness, json, mount, until } from "./helpers/component-dom.mjs";

const { default: EmailCodeLogin } = await import("../app/login/email-code-login.tsx");
const { safeReturnTo, looksLikeEmail, normalizeCodeInput } = await import("../app/login/auth-client.ts");
after(closeHarness);

const props = { brand: "cappatex", returnTo: "/cappatex/sammlung", legacyHref: "/signin-with-chatgpt?return_to=%2Fcappatex%2Fsammlung" };
const emailInput = ui => ui.container.querySelector('input[type="email"]');
const codeInput = ui => ui.container.querySelector(".login-code-input");
const submit = async (ui, label) => ui.click(ui.button(label));
// Forms submit through the button's click in the DOM harness, so dispatch submit explicitly.
const submitForm = async (ui) => { const { act } = await import("react"); await act(async () => { ui.container.querySelector("form").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })); }); };

function recorder(responses) {
  const calls = [];
  return { calls, fetch: async (url, init) => { calls.push({ url, method: init?.method, body: init?.body ? JSON.parse(init.body) : null, credentials: init?.credentials });
    const next = responses.shift(); if (!next) throw new Error(`Unexpected request ${url}`); return typeof next === "function" ? next(url, init) : next; } };
}

test("return targets are restricted to same-site relative paths", () => {
  assert.equal(safeReturnTo("/konto", "/"), "/konto");
  assert.equal(safeReturnTo("/cappatex/sammlung?x=1#a", "/"), "/cappatex/sammlung?x=1#a");
  for (const bad of ["//evil.example", "https://evil.example", "javascript:alert(1)", "/\\evil", "/api/account", "/signout", "", null, undefined, "konto", "/a\u0000b"])
    assert.equal(safeReturnTo(bad, "/fallback"), "/fallback", String(bad));
  assert.equal(looksLikeEmail(" kunde@beispiel.ch "), true);
  assert.equal(looksLikeEmail("kunde@beispiel"), false);
  assert.equal(normalizeCodeInput("12 34-56 7"), "123456");
});

test("e-mail code login: invalid e-mail sends nothing, then code is requested and verified with a safe redirect", async () => {
  const api = recorder([
    json({ ok: true, challengeId: "ch_1", expiresInSeconds: 600, resendAfterSeconds: 30 }, 202),
    json({ ok: true, returnTo: "https://evil.example/steal" }),
  ]);
  const ui = await mount(EmailCodeLogin, props, { fetch: api.fetch, url: "https://ab3d.example.test/cappatex/anmelden" });
  try {
    await ui.change(emailInput(ui), "kein-mail");
    await submitForm(ui);
    assert.match(ui.container.querySelector(".login-error").textContent, /gültige E-Mail/);
    assert.equal(api.calls.length, 0, "no request for an invalid address");

    await ui.change(emailInput(ui), "  kunde@beispiel.ch ");
    await submitForm(ui);
    await until(() => assert.ok(codeInput(ui)));
    assert.deepEqual(api.calls[0], { url: "/api/auth/start", method: "POST", credentials: "same-origin",
      body: { email: "kunde@beispiel.ch", returnTo: "/cappatex/sammlung", brand: "cappatex" } });
    assert.match(ui.text(), /ku•+@beispiel\.ch/, "address is shown masked");
    assert.equal(ui.button(/Neuen Code senden/).disabled, true, "resend waits for the server cooldown");
    assert.equal(ui.button("Anmelden").disabled, true);

    await ui.change(codeInput(ui), "12a3456");
    assert.equal(codeInput(ui).value, "123456");
    await submitForm(ui);
    await until(() => assert.equal(ui.redirects.length, 1));
    assert.deepEqual(api.calls[1].body, { challengeId: "ch_1", code: "123456" });
    assert.deepEqual(ui.redirects, ["/cappatex/sammlung"], "an unsafe server returnTo falls back to the page target");
    assert.equal(ui.storage.values.size, 0, "nothing is written to session storage");
  } finally { await ui.close(); }
});

test("e-mail code login shows wrong, expired and too-many-attempts states without leaking details", async () => {
  const api = recorder([
    json({ ok: true, challengeId: "ch_2", expiresInSeconds: 600, resendAfterSeconds: 0 }, 202),
    json({ error: "invalid_code", attemptsRemaining: 2 }, 400),
    json({ error: "code_expired" }, 410),
    json({ ok: true, challengeId: "ch_3", expiresInSeconds: 600, resendAfterSeconds: 0 }, 202),
    json({ error: "too_many_attempts", retryAfterSeconds: 120 }, 429),
  ]);
  const ui = await mount(EmailCodeLogin, { ...props, brand: "ab3d", returnTo: "/konto" }, { fetch: api.fetch });
  try {
    await ui.change(emailInput(ui), "kunde@beispiel.ch"); await submitForm(ui);
    await until(() => assert.ok(codeInput(ui)));
    await ui.change(codeInput(ui), "111111"); await submitForm(ui);
    await until(() => assert.match(ui.container.querySelector(".login-error").textContent, /Noch 2 Versuche/));
    assert.equal(codeInput(ui).value, "", "a wrong code is cleared");
    await ui.change(codeInput(ui), "222222"); await submitForm(ui);
    await until(() => assert.match(ui.container.querySelector(".login-error").textContent, /abgelaufen/));
    await submit(ui, "Neuen Code senden");
    await until(() => assert.match(ui.text(), /neuen Code gesendet/));
    assert.equal(api.calls[3].url, "/api/auth/start");
    await ui.change(codeInput(ui), "333333"); await submitForm(ui);
    await until(() => assert.match(ui.container.querySelector(".login-error").textContent, /Zu viele Versuche/));
    assert.match(ui.button(/Neuen Code senden/).textContent, /\(1[12]\d s\)/);
    assert.equal(ui.button(/Neuen Code senden/).disabled, true);
    assert.equal(ui.redirects.length, 0);
  } finally { await ui.close(); }
});

test("e-mail code login falls back honestly while the backend is not yet available", async () => {
  const api = recorder([new Response("Not Found", { status: 404 })]);
  const ui = await mount(EmailCodeLogin, props, { fetch: api.fetch });
  try {
    await ui.change(emailInput(ui), "kunde@beispiel.ch"); await submitForm(ui);
    await until(() => assert.match(ui.text(), /noch nicht freigeschaltet/));
    const legacy = [...ui.container.querySelectorAll("a")].find(link => link.textContent === "Wie bisher anmelden");
    assert.equal(legacy.getAttribute("href"), props.legacyHref);
    assert.equal(emailInput(ui), null);
  } finally { await ui.close(); }
});

test("rate limited start request disables sending until the wait is over", async () => {
  const api = recorder([json({ error: "rate_limited", retryAfterSeconds: 45 }, 429)]);
  const ui = await mount(EmailCodeLogin, props, { fetch: api.fetch });
  try {
    await ui.change(emailInput(ui), "kunde@beispiel.ch"); await submitForm(ui);
    await until(() => assert.match(ui.container.querySelector(".login-error").textContent, /Zu viele Anfragen/));
    const send = ui.button(/Erneut möglich in/);
    assert.ok(send && send.disabled);
  } finally { await ui.close(); }
});

test("sign-in links stay on the existing login until the e-mail code login is approved", async () => {
  const { signInHref, EMAIL_CODE_LOGIN_LIVE } = await import("../app/sign-in-link.ts");
  const { resolveBrandRouting } = await import("../app/brand-routing.ts");
  assert.equal(EMAIL_CODE_LOGIN_LIVE, false, "switching to the new login needs the coordinated X-07 release");
  assert.equal(signInHref("/konto"), "/signin-with-chatgpt?return_to=%2Fkonto");
  assert.equal(signInHref("/konto#tokens-kaufen", "cappatex"), "/signin-with-chatgpt?return_to=%2Fkonto%23tokens-kaufen");
  assert.equal(signInHref("//evil.example"), "/signin-with-chatgpt?return_to=%2Fkonto");
  // Prepared targets once live: each brand keeps its own login page.
  assert.equal(signInHref("/konto", "ab3d", true), "/anmelden?return_to=%2Fkonto");
  assert.equal(signInHref("/konto", "cappatex", true), "/cappatex/anmelden?return_to=%2Fkonto");
  assert.equal(signInHref("/cappatex/sammlung", undefined, true), "/cappatex/anmelden?return_to=%2Fcappatex%2Fsammlung");
  assert.equal(signInHref("/cappatexx", undefined, true), "/anmelden?return_to=%2Fcappatexx");
  // Without configured domains the login pages are served unchanged.
  assert.equal(resolveBrandRouting("ab3d.example.test", "/cappatex/anmelden", "").type, "next");
});

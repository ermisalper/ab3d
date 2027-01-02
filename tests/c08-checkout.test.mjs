import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { closeHarness, json, MemoryStorage, mount, until } from "./helpers/component-dom.mjs";

// C-08: checkout UIs only. All data below is synthetic; no real prices, products or provider calls.
const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const { ab3dCheckoutProblem, cappatexCheckoutAction } = await import("../app/checkout-feedback.ts");
const { default: CartDrawer } = await import("../app/shop-cart-drawer.tsx");
after(closeHarness);

const codesIn = (source, pattern) => [...new Set([...source.matchAll(pattern)].map(match => match[1]))];

test("every AB3D checkout code from the route gets its own wording and a next step", async () => {
  const codes = codesIn(await read("app/api/shopify/checkout/route.ts"), /error\(\d+, "([a-z_]+)"/g);
  assert.ok(codes.length >= 8, "route codes were found");
  for (const code of codes) {
    const problem = ab3dCheckoutProblem(code, "Serverfehler-Platzhalter");
    assert.equal(problem.code, code);
    // Only a closed shop leads to a question; every other code keeps an action the customer can take.
    if (code === "checkout_disabled") assert.equal(problem.action, "contact");
    else assert.ok(["retry", "cart", "reload", "terms"].includes(problem.action), `${code} → ${problem.action}`);
    assert.ok(problem.message.length > 20, `${code} has a customer sentence`);
  }
  // The server sentence names the exact product/size/colour; it is kept and the way out is added.
  const unavailable = ab3dCheckoutProblem("variant_unavailable", "Testartikel in M / Blau ist nicht verfügbar.");
  assert.equal(unavailable.action, "cart");
  assert.match(unavailable.message, /^Testartikel in M \/ Blau ist nicht verfügbar\. Entferne ihn im Warenkorb/);
  assert.equal(ab3dCheckoutProblem("terms_required").action, "terms");
  assert.equal(ab3dCheckoutProblem("invalid_item").action, "reload");
  assert.equal(ab3dCheckoutProblem("network").action, "retry");
  assert.match(ab3dCheckoutProblem("invalid_checkout_url").message, /Es wurde nichts bezahlt/);
  // Unknown codes never invent a reason: they show the server's sentence (or a neutral fallback) and offer a retry.
  assert.deepEqual(ab3dCheckoutProblem("future_code", "Neue Servermeldung."), { code: "future_code", action: "retry", message: "Neue Servermeldung." });
  assert.equal(ab3dCheckoutProblem(undefined, 42).message, "Der sichere Checkout konnte nicht vorbereitet werden.");
});

test("every CAPPATEX checkout code maps to one honest next step", async () => {
  const route = await read("app/api/cappatex/checkout/route.ts"), prepared = await read("app/cappatex-prepared-checkout.ts");
  const codes = [...codesIn(route, /error\(\d+, "([a-z_]+)"/g), ...codesIn(prepared, /rejected\("([a-z_]+)"/g)];
  assert.ok(codes.length >= 25, "route and prepared-checkout codes were found");
  for (const code of codes) assert.ok(["sign_in", "terms", "reload", "contact", "recheck", "saved"].includes(cappatexCheckoutAction(code)), code);
  assert.equal(cappatexCheckoutAction("sign_in_required"), "sign_in");
  // F10: an unclear Shopify answer never invites a blind second attempt; the same saved state is read again first.
  assert.equal(cappatexCheckoutAction("checkout_failed"), "recheck");
  // F10: only a saved state of this account can be ordered, so the way out is the own saved states, not a question.
  for (const code of ["prepared_checkout_required", "account_changed"]) assert.equal(cappatexCheckoutAction(code), "saved", code);
  // Missing operator releases cannot be fixed by retrying.
  for (const code of ["checkout_disabled", "profile_unapproved", "shipping_unapproved", "side_price_unapproved", "sides_unapproved"]) assert.equal(cappatexCheckoutAction(code), "contact", code);
  // Changed price, stock, files or approvals: check the same saved state again.
  for (const code of ["cart_changed", "price_or_stock_changed", "approval_changed", "artwork_changed", "preparation_changed"]) assert.equal(cappatexCheckoutAction(code), "recheck", code);
  assert.equal(cappatexCheckoutAction(undefined), "recheck");
});

const variant = (id, price) => ({ id: `gid://shopify/ProductVariant/${id}`, sku: `SYN-${id}`, color: "Synthetisch", size: "M", price, available: true });
const product = (id, price) => ({ id, shopifyId: id, handle: id, name: `Syntheseartikel ${id}`, category: "Test", vendor: "AB3D", price, currency: "CHF",
  image: null, imageAlt: "", description: "", leadTime: "", colors: [{ name: "Synthetisch", value: "#999" }], sizes: ["M"], variants: [variant(id.length, price)] });
const products = [product("syn-a", 10), product("syn-bb", 20)];

function drawerProps(overrides = {}) {
  const calls = { checkout: 0, steps: [], removed: [], quantities: [], terms: [], reloads: 0 };
  const props = { open: true, step: "cart", cart: { "syn-a": 2, "syn-bb": 1 }, products, subtotal: 40, shipping: 9, total: 49, termsAccepted: false, checkoutBusy: false,
    checkoutProblem: null, selectionFor: () => ({ color: "Synthetisch", size: "M" }), onClose() {}, onStep: step => calls.steps.push(step),
    onQuantity: (id, delta) => calls.quantities.push([id, delta]), onRemove: id => calls.removed.push(id), onTerms: value => calls.terms.push(value),
    onCheckout: () => { calls.checkout += 1; }, onReload: () => { calls.reloads += 1; }, ...overrides };
  return { props, calls };
}

test("cart step shows steps, line totals, remove and the server's quantity limit", async () => {
  const { props, calls } = drawerProps({ cart: { "syn-a": 20, "syn-bb": 1 } });
  const ui = await mount(CartDrawer, props);
  try {
    const current = ui.container.querySelector('.checkout-steps [aria-current="step"]');
    assert.match(current.textContent, /Warenkorb/);
    assert.match(ui.text(), /CHF\s200\.00/, "line total 20 × 10");
    assert.match(ui.text(), /Gesamt \(Richtwert\)/);
    const plus = ui.container.querySelector('button[aria-label="Syntheseartikel syn-a Menge erhöhen"]');
    assert.equal(plus.disabled, true, "no more than 20 per line, like the checkout route");
    assert.match(ui.text(), /Höchstens 20 Stück pro Artikel/);
    await ui.click(ui.container.querySelector('button[aria-label="Entfernen: Syntheseartikel syn-bb"]'));
    assert.deepEqual(calls.removed, ["syn-bb"]);
    await ui.click(ui.button("Sicher zum Checkout"));
    assert.deepEqual(calls.steps, ["checkout"]);
  } finally { await ui.close(); }
});

test("review step explains missing consent instead of silently doing nothing", async () => {
  const { props, calls } = drawerProps({ step: "checkout" });
  const ui = await mount(CartDrawer, props);
  try {
    assert.match(ui.container.querySelector('.checkout-steps [aria-current="step"]').textContent, /Prüfen/);
    const pay = ui.button("Zahlung bei Shopify öffnen →");
    assert.equal(pay.disabled, false, "stays reachable for keyboard and screen readers");
    assert.equal(pay.getAttribute("aria-disabled"), "true");
    // The simulator does not track document.activeElement; count focus() calls on the real checkbox instead.
    const box = ui.container.querySelector('input[type="checkbox"]');
    let focused = 0; box.focus = () => { focused += 1; };
    await ui.click(pay);
    assert.equal(calls.checkout, 0, "no checkout without consent");
    assert.equal(focused, 1, "focus moves to the consent checkbox");
    assert.equal(box.getAttribute("aria-invalid"), "true");
    assert.match(ui.container.querySelector('[role="alert"]').textContent, /Bitte bestätige zuerst die AGB und die Datenschutzerklärung/);
    for (const href of ["/recht/agb", "/recht/datenschutz", "/recht/versand-rueckgabe"]) {
      const link = ui.container.querySelector(`a[href="${href}"]`);
      assert.equal(link.getAttribute("rel"), "noopener noreferrer", href);
      assert.match(link.textContent, /öffnet in neuem Tab/);
    }
    await ui.render({ ...props, termsAccepted: true });
    assert.equal(ui.container.querySelector('[role="alert"]'), null, "hint disappears once consent is given");
    await ui.click(ui.button("Zahlung bei Shopify öffnen →"));
    assert.equal(calls.checkout, 1);
    await ui.render({ ...props, termsAccepted: true, checkoutBusy: true });
    const busy = ui.button("Checkout wird vorbereitet …");
    assert.equal(busy.disabled, false, "focus is not dropped while the checkout is prepared");
    assert.equal(busy.getAttribute("aria-busy"), "true");
    await ui.click(busy);
    assert.equal(calls.checkout, 1, "no second checkout while one is being prepared");
    assert.match(ui.container.querySelector('.checkout-steps [aria-current="step"]').textContent, /Bezahlen bei Shopify/);
  } finally { await ui.close(); }
});

test("checkout problems offer exactly the step that helps", async () => {
  const { props, calls } = drawerProps({ step: "checkout", termsAccepted: true });
  const ui = await mount(CartDrawer, { ...props, checkoutProblem: ab3dCheckoutProblem("variant_unavailable", "Syntheseartikel syn-a in M / Synthetisch ist nicht verfügbar.") });
  try {
    assert.match(ui.container.querySelector(".checkout-problem[role=alert]").textContent, /nicht verfügbar\. Entferne ihn im Warenkorb/);
    await ui.click(ui.button("Zum Warenkorb"));
    assert.deepEqual(calls.steps, ["cart"]);
    await ui.render({ ...props, checkoutProblem: ab3dCheckoutProblem("invalid_item") });
    await ui.click(ui.button("Seite neu laden"));
    assert.equal(calls.reloads, 1);
    await ui.render({ ...props, checkoutProblem: ab3dCheckoutProblem("checkout_failed") });
    assert.equal(ui.button("Erneut versuchen"), undefined, "no duplicate of the payment button right below");
    assert.match(ui.text(), /Deine Auswahl bleibt erhalten/);
    await ui.render({ ...props, cart: {} });
    assert.match(ui.text(), /Dein Warenkorb ist noch leer/, "an emptied cart never shows a checkout");
    assert.equal(ui.button("Zahlung bei Shopify öffnen →"), undefined);
  } finally { await ui.close(); }
});

test("actual storefront maps the route's error code and only redirects to an https checkout", async () => {
  const { default: ShopExperience } = await import("../app/shop-experience.tsx");
  // Simulator gaps (no viewport/idle/observer): the 3D boot is never started here; nothing is asserted about it.
  window.requestIdleCallback = () => 1; window.cancelIdleCallback = () => {};
  globalThis.IntersectionObserver = window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  const local = new MemoryStorage();
  window.localStorage = local;
  const posts = [];
  let answer = () => json({ error: "Syntheseartikel syn-a in M / Synthetisch ist nicht verfügbar.", code: "variant_unavailable" }, 409);
  const ui = await mount(ShopExperience, { user: null, products }, { fetch: async (url, init) => {
    assert.equal(url, "/api/shopify/checkout"); assert.equal(init.method, "POST");
    posts.push(JSON.parse(init.body)); return answer();
  } });
  try {
    await ui.click(ui.button(/^In den Warenkorb/));
    await until(() => assert.ok(ui.button("Sicher zum Checkout")));
    await ui.click(ui.button("Sicher zum Checkout"));
    await ui.check(ui.container.querySelector('.checkout-consent input[type="checkbox"]'));
    await ui.click(ui.button("Zahlung bei Shopify öffnen →"));
    await until(() => assert.ok(ui.button("Zum Warenkorb")));
    assert.equal(posts.length, 1);
    assert.equal(posts[0].termsAccepted, true);
    assert.deepEqual(posts[0].items, [{ productHandle: "syn-a", variantId: "gid://shopify/ProductVariant/5", quantity: 1 }]);
    assert.match(ui.text(), /nicht verfügbar\. Entferne ihn im Warenkorb/);
    assert.equal(ui.redirects.length, 0);

    answer = () => { throw new TypeError("offline"); };
    await ui.click(ui.button("Zahlung bei Shopify öffnen →"));
    await until(() => assert.match(ui.text(), /Keine Verbindung zum Checkout/));
    assert.equal(ui.redirects.length, 0);

    answer = () => json({ checkoutUrl: "http://insecure.example.test/checkout", sessionId: "CHK-SYNTHETIC" });
    await ui.click(ui.button("Zahlung bei Shopify öffnen →"));
    await until(() => assert.match(ui.text(), /Zahlungsseite konnte nicht sicher bestätigt werden/));
    assert.equal(ui.redirects.length, 0, "never leaves for a non-https address");

    answer = () => json({ checkoutUrl: "https://synthetic-shop.myshopify.com/cart/c/synthetic", sessionId: "CHK-SYNTHETIC" });
    await ui.click(ui.button("Zahlung bei Shopify öffnen →"));
    await until(() => assert.deepEqual(ui.redirects, ["https://synthetic-shop.myshopify.com/cart/c/synthetic"]));
  } finally { await ui.close(); delete window.localStorage; }
});

test("CAPPATEX review keeps its safeguards and moves focus to a checkout problem", async () => {
  const review = await read("app/cappatex/vorbereitung/[id]/review.tsx");
  assert.match(review, /disabled=\{!terms \|\| !previewReady \|\| Boolean\(busy\)\} onClick=\{checkout\}>Zur Kasse</);
  assert.match(review, /window\.requestAnimationFrame\(\(\) => problemRef\.current\?\.focus\(\)\)/);
  // D.2 (07.12.): the pending state from the answer reaches the mapping on both the GET and the checkout path.
  assert.equal((review.match(/cappatexCheckoutAction\(caught\.code, caught\.state\)/g) || []).length, 2);
  assert.match(review, /const href = signInHref\(`\/cappatex\/vorbereitung\/\$\{id\}`, "cappatex"\);\s+return href \? <a className="cappatex-problem-action" href=\{href\}>Anmelden</);
  assert.match(review, /<dt>Zwischensumme<\/dt>/, "the amount shown is no total");
  assert.match(review, /Zuzüglich Versand\. Die Kosten siehst du an der Kasse, bevor du bezahlst\./, "shipping is not estimated in the browser");
  assert.doesNotMatch(review, />[^<{]*Shopify/, "customers read about the checkout, not about its provider");
});

test("F10 CAPPATEX review leads an account or saved-state problem to the customer's own saved states and keeps the server sentence", async () => {
  const { default: PreparedReview } = await import("../app/cappatex/vorbereitung/[id]/review.tsx");
  const id = "CPP-" + "a".repeat(32), calls = [];
  const ui = await mount(PreparedReview, { id }, { fetch: async (url, init) => {
    calls.push([url, init?.method || "GET"]);
    return json({ error: "Das Konto stimmt nicht mit dem Gestaltungsstand überein.", code: "account_changed" }, 409);
  } });
  try {
    await until(() => assert.match(ui.text(), /Das Konto stimmt nicht mit dem Gestaltungsstand überein\./));
    const action = ui.container.querySelector(".cappatex-problem-action");
    assert.equal(action.getAttribute("href"), "/cappatex/gestaltungen");
    assert.equal(action.textContent, "Meine Gestaltungen");
    assert.equal(ui.container.querySelector('.cappatex-problem a[href="/cappatex/kontakt"]'), null, "no contact detour for the customer's own state");
    assert.equal(ui.button("Zur Kasse"), undefined);
    assert.ok(ui.button("Erneut prüfen"));
    assert.deepEqual(calls, [[`/api/cappatex/preparations/${id}`, "GET"]]);
    assert.equal(ui.redirects.length, 0);
  } finally { await ui.close(); }
});

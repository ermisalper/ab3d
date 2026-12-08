// F10 · Anschluss an den Wiederaufnahmevertrag (Übergabe D.2, Ergänzung 07.12.). Nur Oberfläche, synthetische Daten,
// kein echter Shopify-Aufruf: eine requestId je bewusst begonnenem AB3D-Versuch, Pending-Antworten führen zum Kontakt.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { closeHarness, json, MemoryStorage, mount, until } from "./helpers/component-dom.mjs";

const { AB3D_CHECKOUT_ATTEMPT_KEY, checkoutOwnerKey, createCheckoutAttempts, randomUuidV4 } = await import("../app/checkout-attempt.ts");
const { ab3dCheckoutProblem, cappatexCheckoutAction } = await import("../app/checkout-feedback.ts");
after(closeHarness);

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
let counter = 0;
const sequentialIds = () => `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`;
const pending = { code: "checkout_failed", state: "checkout_pending", retryable: false,
  error: "Für diesen Stand wurde bereits ein Checkout begonnen. Bitte prüfe den vorhandenen Checkout oder kontaktiere uns vor einem neuen Versuch." };

test("F10 one requestId per attempt: kept across calls and reloads, replaced only after completion or an account change", () => {
  const storage = new MemoryStorage();
  const first = createCheckoutAttempts(storage, sequentialIds);
  const id = first.current("guest");
  assert.match(id, UUID_V4);
  assert.equal(first.current("guest"), id, "double click / retry keeps the id");
  assert.equal(createCheckoutAttempts(storage, sequentialIds).current("guest"), id, "a reload in the same tab keeps the id");
  assert.doesNotMatch(storage.getItem(AB3D_CHECKOUT_ATTEMPT_KEY), /@/, "no e-mail address is stored");
  const account = checkoutOwnerKey("Kunde@Example.test");
  assert.equal(account, checkoutOwnerKey(" kunde@example.test "));
  assert.notEqual(account, checkoutOwnerKey("other@example.test"));
  assert.equal(checkoutOwnerKey(null), "guest");
  const switched = first.current(account);
  assert.notEqual(switched, id, "an account change never continues the old attempt");
  first.complete();
  assert.equal(storage.getItem(AB3D_CHECKOUT_ATTEMPT_KEY), null);
  const next = first.current(account);
  assert.notEqual(next, switched, "a confirmed handoff ends the attempt");
});

test("F10 blocked or damaged storage still keeps the id for the page and never invents a non-v4 id", () => {
  const blocked = new MemoryStorage(); blocked.blocked = true;
  const attempts = createCheckoutAttempts(blocked, sequentialIds);
  const id = attempts.current("guest");
  assert.equal(attempts.current("guest"), id);
  const damaged = new MemoryStorage(); damaged.setItem(AB3D_CHECKOUT_ATTEMPT_KEY, JSON.stringify({ requestId: "not-a-uuid", owner: "guest" }));
  assert.match(createCheckoutAttempts(damaged, sequentialIds).current("guest"), UUID_V4);
  assert.throws(() => createCheckoutAttempts(null, () => "1234").current("guest"), /checkout_request_id_invalid/);
  const fallback = randomUuidV4({ getRandomValues: bytes => bytes.fill(255) });
  assert.match(fallback, UUID_V4, "getRandomValues fallback sets version and variant bits");
});

test("F10 pending answers lead to contact for both brands and never to a retry", () => {
  const ab3d = ab3dCheckoutProblem(pending.code, pending.error, pending.state);
  assert.equal(ab3d.action, "contact");
  assert.equal(ab3d.code, "checkout_pending");
  assert.match(ab3d.message, /bereits ein Checkout begonnen; ein zweiter wurde nicht angelegt/);
  assert.equal(cappatexCheckoutAction(pending.code, pending.state), "contact");
  // Without the pending state the earlier mapping stays: an unclear provider answer is checked again.
  assert.equal(ab3dCheckoutProblem("checkout_failed").action, "retry");
  assert.match(ab3dCheckoutProblem("checkout_failed").message, /Ein neuer Versuch prüft zuerst, ob bereits ein Checkout begonnen wurde/);
  assert.equal(cappatexCheckoutAction("checkout_failed"), "recheck");
});

const variant = (id, price) => ({ id: `gid://shopify/ProductVariant/${id}`, sku: `SYN-${id}`, color: "Synthetisch", size: "M", price, available: true });
const product = (id, price) => ({ id, shopifyId: id, handle: id, name: `Syntheseartikel ${id}`, category: "Test", vendor: "AB3D", price, currency: "CHF",
  image: null, imageAlt: "", description: "", leadTime: "", colors: [{ name: "Synthetisch", value: "#999" }], sizes: ["M"], variants: [variant(id.length, price)] });
const products = [product("syn-a", 10)];

async function openCheckout(ui) {
  await ui.click(ui.button(/^In den Warenkorb/));
  await until(() => assert.ok(ui.button("Sicher zum Checkout")));
  await ui.click(ui.button("Sicher zum Checkout"));
  await ui.check(ui.container.querySelector('.checkout-consent input[type="checkbox"]'));
}

test("F10 AB3D storefront sends the same requestId until Shopify is confirmed and shows contact for a pending attempt", async () => {
  const { default: ShopExperience } = await import("../app/shop-experience.tsx");
  window.requestIdleCallback = () => 1; window.cancelIdleCallback = () => {};
  globalThis.IntersectionObserver = window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.localStorage = new MemoryStorage();
  const tab = new MemoryStorage(), posts = [];
  let answer = () => json({ error: "Der Checkout ist gerade nicht erreichbar.", code: "checkout_failed" }, 502);
  const fetch = async (url, init) => { assert.equal(url, "/api/shopify/checkout"); posts.push(JSON.parse(init.body)); return answer(); };
  let ui = await mount(ShopExperience, { user: null, products }, { storage: tab, fetch });
  try {
    await openCheckout(ui);
    await ui.click(ui.button("Zahlung bei Shopify öffnen →"));
    await until(() => assert.match(ui.text(), /Ein neuer Versuch prüft zuerst/));
    const id = posts[0].requestId;
    assert.match(id, UUID_V4);

    answer = () => { throw new TypeError("offline"); };
    await ui.click(ui.button("Zahlung bei Shopify öffnen →"));
    await until(() => assert.match(ui.text(), /Keine Verbindung zum Checkout/));
    assert.equal(posts[1].requestId, id, "a lost connection keeps the id");
  } finally { await ui.close(); }

  // Reload of the same tab: the attempt continues with the same id; the server answers pending.
  answer = () => json(pending, 409);
  ui = await mount(ShopExperience, { user: null, products }, { storage: tab, fetch });
  try {
    await openCheckout(ui);
    await ui.click(ui.button("Zahlung bei Shopify öffnen →"));
    await until(() => assert.match(ui.text(), /ein zweiter wurde nicht angelegt/));
    assert.equal(posts.at(-1).requestId, posts[0].requestId, "no new id as an error fix");
    const contact = ui.container.querySelector(".checkout-problem a.checkout-problem-action");
    assert.equal(contact.getAttribute("href"), "/kontakt");
    assert.equal(contact.textContent, "AB3D kontaktieren");
    assert.equal(ui.redirects.length, 0);

    // Only a confirmed https handoff ends the attempt.
    answer = () => json({ checkoutUrl: "https://synthetic-shop.myshopify.com/cart/c/synthetic", sessionId: "CHK-SYNTHETIC" });
    await ui.click(ui.button("Zahlung bei Shopify öffnen →"));
    await until(() => assert.deepEqual(ui.redirects, ["https://synthetic-shop.myshopify.com/cart/c/synthetic"]));
    assert.equal(posts.at(-1).requestId, posts[0].requestId);
    assert.equal(tab.getItem(AB3D_CHECKOUT_ATTEMPT_KEY), null, "the next checkout starts a new attempt");
    assert.ok(posts.every(body => body.termsAccepted === true && body.items.length === 1));
  } finally { await ui.close(); delete window.localStorage; }
});

test("F10 CAPPATEX review keeps the pending state from the answer and offers contact instead of another attempt", async () => {
  const { default: PreparedReview } = await import("../app/cappatex/vorbereitung/[id]/review.tsx");
  const id = "CPP-" + "a".repeat(32);
  const ui = await mount(PreparedReview, { id }, { fetch: async () => json(pending, 409) });
  try {
    await until(() => assert.match(ui.text(), /bereits ein Checkout begonnen/));
    const action = ui.container.querySelector(".cappatex-problem-action");
    assert.equal(action.getAttribute("href"), "/cappatex/kontakt");
    assert.equal(ui.button("Weiter zu Shopify"), undefined);
    assert.equal(ui.redirects.length, 0);
  } finally { await ui.close(); }
});

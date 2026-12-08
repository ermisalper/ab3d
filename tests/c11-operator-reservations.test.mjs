// D.2 (08.12.) · Offene Kaufversuche in den Betreiberseiten – nur lesen. Synthetische Antworten im Format von
// `GET /api/checkout-reservations` (Codex `032e33a`); kein Server, keine Datenbank, kein Shopify.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { closeHarness, json, mount, until } from "./helpers/component-dom.mjs";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");
const { default: Panel, parseReservationPage } = await import("../app/checkout-reservations-panel.tsx");
after(closeHarness);

const entry = (overrides = {}) => ({ brand: "ab3d", sessionId: "CHK-0123456789ABCDEF", createdAt: Date.UTC(2026, 11, 8, 9, 30), state: "checkout_pending",
  ageSeconds: 7200, account: null, shopifyId: "gid://shopify/Cart/synthetic", items: [{ variantId: "gid://shopify/ProductVariant/1", sku: "SYN-1", quantity: 2 }],
  reconciliation: "manual_review_required", ...overrides });
const page = (reservations, nextCursor = null) => ({ reservations, nextCursor, readOnly: true, checkedAt: Date.UTC(2026, 11, 8, 11, 30), providerVerified: false });

test("C-05/D.2 operator panel lists open attempts read-only, shows unknown details as open and pages with the cursor", async () => {
  const calls = [];
  const answers = [
    json(page([entry(), entry({ sessionId: "CHK-FEDCBA9876543210", state: "checkout_created", account: "***@***", shopifyId: null, items: null })], "cursor_1")),
    json(page([entry({ sessionId: "CHK-00000000000000AA", ageSeconds: 3 * 86_400 })])),
  ];
  const fetch = async (url, init = {}) => { calls.push({ url, init }); return answers.shift(); };
  const ui = await mount(Panel, { brand: "ab3d" }, { fetch });
  try {
    await until(() => assert.match(ui.text(), /2 geladen/));
    assert.equal(calls[0].url, "/api/checkout-reservations?brand=ab3d&limit=20");
    assert.ok(!calls[0].init.method || calls[0].init.method === "GET", "only GET");
    assert.match(ui.text(), /Reserviert – Antwort von Shopify unklar/);
    assert.match(ui.text(), /Checkout erstellt – keine Bestellung zugeordnet/);
    assert.match(ui.text(), /2 × SYN-1/);
    assert.match(ui.text(), /Gast/);
    assert.match(ui.text(), /Konto \(Adresse verborgen\)/);
    assert.match(ui.text(), /Keine gespeichert – im Shopify-Admin/);
    assert.match(ui.text(), /Nicht zuverlässig lesbar – im Shopify-Admin prüfen/);
    assert.match(ui.text(), /kein Zahlungsnachweis/);
    assert.equal(ui.container.querySelectorAll("form, input, select, textarea").length, 0, "no way to save or release anything");
    assert.deepEqual([...ui.container.querySelectorAll("button")].map((button) => button.textContent), ["Aktualisieren", "Weitere laden"]);

    await ui.click(ui.button("Weitere laden"));
    await until(() => assert.match(ui.text(), /3 geladen/));
    assert.equal(calls[1].url, "/api/checkout-reservations?brand=ab3d&limit=20&cursor=cursor_1");
    assert.match(ui.text(), /vor 3 Tagen/);
    assert.equal(ui.button("Weitere laden"), undefined, "no further page");
  } finally { await ui.close(); }
});

test("C-05/D.2 operator panel explains refusals and unclear answers without showing partial data", async () => {
  for (const [status, message] of [[401, /Anmeldung ist abgelaufen/], [403, /nur für Betreiberkonten/], [404, /noch nicht verfügbar/], [503, /vorübergehend nicht verfügbar. Es wurde nichts verändert/]]) {
    const ui = await mount(Panel, { brand: "cappatex" }, { fetch: async () => json({ error: "x", code: "x" }, status) });
    try { await until(() => assert.match(ui.text(), message)); } finally { await ui.close(); }
  }
  // A response that is not explicitly read-only, or carries another brand, is not shown at all.
  const mixed = await mount(Panel, { brand: "cappatex" }, { fetch: async () => json(page([entry()])) });
  try {
    await until(() => assert.match(mixed.text(), /Antwort war unvollständig/));
    assert.doesNotMatch(mixed.text(), /CHK-0123456789ABCDEF/);
  } finally { await mixed.close(); }
  assert.equal(parseReservationPage({ ...page([]), readOnly: false }, "ab3d"), null);
  assert.equal(parseReservationPage({ ...page([]), providerVerified: true }, "ab3d"), null);
  assert.equal(parseReservationPage(page([entry({ account: "kunde@example.test" })]), "ab3d"), null, "a raw e-mail is never displayed");
  assert.equal(parseReservationPage(page([entry({ reconciliation: "resolved" })]), "ab3d"), null);
  assert.deepEqual(parseReservationPage(page([]), "ab3d"), { reservations: [], nextCursor: null, checkedAt: page([]).checkedAt });
});

test("C-05/D.2 both operator pages include the read-only panel for their own brand", async () => {
  const [ab3d, cappatex] = await Promise.all([read("app/betrieb/page.tsx"), read("app/cappatex/betrieb/page.tsx")]);
  assert.match(ab3d, /<CheckoutReservationsPanel brand="ab3d" \/>/);
  assert.match(cappatex, /<CheckoutReservationsPanel brand="cappatex" \/>/);
  // Access to the pages themselves is unchanged.
  assert.match(ab3d, /requireChatGPTUser\("\/betrieb"\)[\s\S]*isOwnerEmail\(user\.email\)/);
  assert.match(cappatex, /requireChatGPTUser\("\/cappatex\/betrieb"\)[\s\S]*generationAccess\(user\.email, "owner"/);
});

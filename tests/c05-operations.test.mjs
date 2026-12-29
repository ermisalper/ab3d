// C-05 · Betreiberbereich: nur Darstellung. Prüft, dass die neue Anordnung nichts weglässt, nichts erfindet,
// nur liest und die bestehenden Sperren/Zugriffe der Seiten unverändert bleiben.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { closeHarness, json, mount, until } from "./helpers/component-dom.mjs";

const { default: CappatexOperations } = await import("../app/cappatex/betrieb/operations.tsx");
const { default: Ab3dOperations } = await import("../app/betrieb/operations.tsx");
const { fulfillmentSummary } = await import("../app/cappatex-operations.ts");
const { cappatexReadiness } = await import("../app/cappatex-readiness.ts");
const { CAPPATEX_DESIGN_PROFILES } = await import("../app/cappatex-design-profiles.ts");
const { CAPPATEX_PRINT_PROFILES } = await import("../app/cappatex-profiles.ts");
const { CAPPATEX_SHIPPING_RELEASES } = await import("../app/cappatex-shipping-releases.ts");
const { TOKEN_PACK_RELEASES } = await import("../app/token-pack-releases.ts");
const { emptyProductionOffer, calculateProductionOffer, productionOfferSheet } = await import("../app/production-offer.ts");
after(closeHarness);

const source = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const now = Date.parse("2026-12-06T14:00:00Z");
const readiness = () => cappatexReadiness({ designProfiles: CAPPATEX_DESIGN_PROFILES, salesProfiles: CAPPATEX_PRINT_PROFILES,
  shippingReleases: CAPPATEX_SHIPPING_RELEASES, tokenReleases: TOKEN_PACK_RELEASES }, now);
const order = (n, state, minutesAgo, extra = {}) => fulfillmentSummary({ id: `synthetic-${n}`, external_id: `SYNTHETIC-${n}`, state,
  printify_order_id: null, error_code: null, created_at: now - 3 * 3_600_000, updated_at: now - minutesAgo * 60_000, ...extra }, now);
const configuration = (change = {}) => ({ checkoutEnabled: false, fulfillmentEnabled: false, automaticProductionRequested: false,
  registeredProfiles: 0, registeredShippingReleases: 0, webhookConfigured: false, productionWritePermissions: "unverified",
  tokenPurchasesRequested: false, registeredTokenPackReleases: 0, ...change });
const overview = (change = {}) => {
  const orders = [order(1, "pending", 2), order(2, "creating", 40), order(3, "preparing", 3), order(4, "manual_review", 90, { error_code: "shipping_unapproved" }),
    order(5, "draft_ready", 120, { printify_order_id: "synthetic-printify" })];
  return { checkedAt: now, configuration: configuration(), readiness: readiness(), counts: [{ state: "pending", total: 1 }, { state: "creating", total: 1 },
    { state: "preparing", total: 1 }, { state: "manual_review", total: 1 }, { state: "draft_ready", total: 1 }], orders, limit: 50, ...change };
};
const severity = ["blockiert", "veraltet", "ungeprueft", "belegt"];
const items = (ui, selector) => [...ui.container.querySelectorAll(selector)];

test("C-05 CAPPATEX lists every evidence row once, most urgent first, without changing its content", async () => {
  const data = overview(), calls = [];
  const ui = await mount(CappatexOperations, {}, { fetch: async (url, init) => { calls.push([url, init?.method || "GET"]); return json(data); } });
  try {
    await until(() => assert.match(ui.text(), /Übersicht geladen/));
    const rows = items(ui, ".cappatex-ops-evidence > li");
    assert.equal(rows.length, data.readiness.rows.length);
    assert.deepEqual(rows.map(row => row.querySelector("h3").textContent).sort(), data.readiness.rows.map(row => row.title).sort());
    const ranks = rows.map(row => severity.indexOf(row.getAttribute("data-status")));
    assert.ok(ranks.every(rank => rank >= 0), "only known server states are shown");
    assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b), "blocked before outdated before unchecked before evidenced");
    for (const row of data.readiness.rows) {
      const shown = rows.find(item => item.querySelector("h3").textContent === row.title);
      assert.ok(shown.textContent.includes(row.detail) && shown.textContent.includes(row.next), `${row.id} keeps detail and next step`);
    }
    assert.equal(ui.container.querySelectorAll("details").length, data.readiness.rows.length);
    // Legend: only states that actually occur, with their real counts.
    const legend = items(ui, ".cappatex-ops-legend li").map(item => [item.getAttribute("data-status"), Number(item.querySelector("strong").textContent)]);
    const expected = severity.map(status => [status, data.readiness.rows.filter(row => row.status === status).length]).filter(([, total]) => total);
    assert.deepEqual(legend, expected);
    assert.deepEqual(calls, [["/api/cappatex/operations", "GET"]]);
  } finally { await ui.close(); }
});

test("C-05 CAPPATEX shows orders that need a person first and counts only what the server sent", async () => {
  const data = overview();
  const ui = await mount(CappatexOperations, {}, { fetch: async () => json(data) });
  try {
    await until(() => assert.match(ui.text(), /Übersicht geladen/));
    const groups = items(ui, ".cappatex-ops-orders");
    assert.equal(groups.length, 2);
    const refs = list => [...list.querySelectorAll(".cappatex-ops-order h4")].map(node => node.textContent);
    assert.deepEqual(refs(groups[0]), data.orders.filter(item => item.needsReview).map(item => item.reference), "server order kept inside the group");
    assert.deepEqual(refs(groups[1]), data.orders.filter(item => !item.needsReview).map(item => item.reference));
    assert.match(ui.text(), /Braucht deine Prüfung \(3\)/);
    assert.equal(items(ui, ".cappatex-ops-order[data-attention]").length, 3);
    assert.equal(items(ui, ".cappatex-ops-order").length, data.orders.length);
    assert.match(ui.text(), /keinen zweiten Auftrag anlegen/);
    assert.match(ui.text(), /Seit mindestens 15 Minuten ohne bestätigten Fortschritt/);
    assert.match(ui.text(), /synthetic-printify/);
    const tiles = items(ui, ".cappatex-ops-summary > div").map(tile => tile.querySelector("strong").textContent);
    const open = data.readiness.rows.filter(row => row.status !== "belegt").length;
    assert.deepEqual(tiles, ["5", "3", "1", `${open} / ${data.readiness.rows.length}`]);
    assert.doesNotMatch(ui.text(), /unter den angezeigten/);
  } finally { await ui.close(); }
});

test("C-05 CAPPATEX says when the attention counts only cover the displayed orders", async () => {
  const data = overview({ counts: [{ state: "pending", total: 80 }] });
  const ui = await mount(CappatexOperations, {}, { fetch: async () => json(data) });
  try {
    await until(() => assert.match(ui.text(), /Übersicht geladen/));
    assert.match(ui.text(), /80 gespeicherte Aufträge/);
    assert.match(ui.text(), /Manuell prüfen \(unter den angezeigten\)/);
  } finally { await ui.close(); }
});

test("C-05 CAPPATEX switch tiles keep one readable sentence per switch and the auto-production warning stays first", async () => {
  const data = overview({ configuration: configuration({ checkoutEnabled: true, automaticProductionRequested: true, webhookConfigured: true, registeredTokenPackReleases: 2 }) });
  const ui = await mount(CappatexOperations, {}, { fetch: async () => json(data) });
  try {
    await until(() => assert.match(ui.text(), /Übersicht geladen/));
    const switches = items(ui, ".cappatex-ops-switches li").map(item => item.textContent);
    assert.deepEqual(switches.map(text => text.split(":")[0]), ["Shopify-Checkout", "Printify-Auftragsanlage", "Neue Tokenkäufe",
      "Verkaufsprofile im Register", "Shopify-Versandfreigaben im Register", "Webhook-Konfiguration", "Produktions-Schreibrechte"]);
    assert.match(switches[0], /^Shopify-Checkout: Konfigurationsschalter aktiv – zusätzliche Produktfreigaben erforderlich$/);
    assert.match(switches[1], /^Printify-Auftragsanlage: gesperrt$/);
    assert.match(switches[2], /^Neue Tokenkäufe: gesperrt Paketzuordnungen: 2\.$/);
    assert.match(switches[5], /^Webhook-Konfiguration: hinterlegt; erfolgreiche Zustellung separat nachweisen$/);
    assert.match(switches[6], /^Produktions-Schreibrechte: noch nicht nachgewiesen$/);
    const alert = ui.container.querySelector(".cappatex-ops-alert[role=alert]");
    assert.match(alert.textContent, /Automatische Produktion ist in der Konfiguration angefordert/);
    const summary = ui.container.querySelector(".cappatex-ops-summary");
    assert.ok(alert.compareDocumentPosition(summary) & 4, "warning is shown before the overview tiles");
  } finally { await ui.close(); }
});

test("C-05 CAPPATEX page keeps the owner gate, noindex and no inline layout", () => {
  const page = source("app/cappatex/betrieb/page.tsx");
  assert.match(page, /requireChatGPTUser\("\/cappatex\/betrieb"\)/);
  assert.match(page, /generationAccess\(user\.email, "owner", process\.env\.CAPPATEX_GENERATION_ALLOWED_EMAILS\)\.allowed\) redirect\("\/cappatex\/konto"\)/);
  assert.match(page, /robots: \{ index: false, follow: false \}/);
  assert.doesNotMatch(page, /style=\{/);
  const component = source("app/cappatex/betrieb/operations.tsx");
  assert.doesNotMatch(component, /method:\s*"(POST|PUT|PATCH|DELETE)"/, "the overview only reads");
});

const inquiryId = "PRINT-SYNTH00001";
const inquiry = { id: inquiryId, email: "customer@example.test", status: "inquiry", sourceTaskId: "synthetic-task", sourceTaskType: "text-to-3d",
  sourceTaskStatus: "SUCCEEDED", templateName: "Synthetic model", heightMm: 120, material: "PLA", finish: "Natur", quantity: 1,
  estimatedTotalCents: 1000, currency: "CHF", createdAt: 1, updatedAt: 1, review: { state: "new", version: 0, updatedAt: null, notes: "", updatedBy: null } };
const blankOffer = () => { const payload = emptyProductionOffer(); return { orderId: inquiryId, version: 0, payload, calculation: calculateProductionOffer(payload),
  sheet: productionOfferSheet(inquiryId, payload), updatedAt: null, updatedBy: null, events: [] }; };

test("C-05 AB3D detail jump links point to real sections and the list stays reachable", async () => {
  const methods = [];
  const ui = await mount(Ab3dOperations, { ownerEmail: "operator@example.test" }, { fetch: async (url, init) => {
    methods.push(init?.method || "GET");
    if (url.startsWith("/api/ab3d/operations?")) return json({ orders: [inquiry], nextCursor: null });
    if (url.endsWith("/offer")) return json(blankOffer());
    return json({ order: { ...inquiry, requestDetails: null, events: [] }, files: { glb: null, stl: null, threeMf: null }, inspectionNotice: "Interne Prüfung" });
  } });
  try {
    assert.equal(ui.container.querySelector(".ab3d-ops-jump"), null, "no jump links before an inquiry is open");
    await until(() => assert.ok(ui.button(new RegExp(inquiryId))));
    await ui.click(ui.button(new RegExp(inquiryId)));
    await until(() => assert.ok(ui.container.querySelector("#ab3d-review-notes")));
    const links = items(ui, ".ab3d-ops-jump a");
    assert.deepEqual(links.map(link => link.textContent), ["Kunde", "Modell & Dateien", "Interne Prüfung", "Angebot"]);
    for (const link of [...links, ui.container.querySelector(".ab3d-ops-to-list")]) {
      const target = link.getAttribute("href");
      assert.match(target, /^#ab3d-ops-/);
      assert.ok(ui.container.querySelector(target), `${target} exists`);
    }
    assert.ok(ui.container.querySelector("#ab3d-ops-offer .ab3d-offer-panel"), "the offer draft is still rendered inside its anchor");
    assert.equal(methods.every(method => method === "GET"), true);
  } finally { await ui.close(); }
});

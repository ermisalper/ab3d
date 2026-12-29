// CAPPATEX-only launch: the customer account in the CAPPATEX look. Same account, balance and checks as /konto,
// without AB3D requests, AB3D actions or subscriptions. All data is synthetic.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { closeHarness, json, mount, until } from "./helpers/component-dom.mjs";

const { default: AccountDashboard } = await import("../app/konto/account-dashboard.tsx");
const { default: SiteHeader } = await import("../app/site-header.tsx");
const { TOKEN_PACKS } = await import("../app/token-packs.ts");
after(closeHarness);

const user = { email: "customer@example.test", displayName: "Kim Muster" };
const account = { email: user.email, tokenBalance: 4, plan: "free", subscriptionStatus: "inactive", requestedPlan: null, unlimited: false, isOwner: false,
  capabilities: { canUse3d: true, canUseCappatex: true, canDownload3d: false, canDownloadHd: false } };
const order = (id, items) => ({ id, status: "paid", totalCents: 3899, currency: "CHF", itemsJson: JSON.stringify(items), createdAt: Date.parse("2026-12-20T10:00:00Z") });
const orders = [order("shirt-order", [{ name: "Synthetisches Shirt", quantity: 1, designId: "CPX-ABCDEF123456" }]),
  order("vase-order", [{ name: "Synthetische Vase", quantity: 2, product: "vase" }]), order("broken-order", [{ name: "Unklar", quantity: 1, designId: "CPX-kaputt" }])];
async function open(overrides = {}, displayName = user.displayName) {
  const calls = [];
  const ui = await mount(AccountDashboard, { user: { ...user, displayName }, brand: "cappatex" }, { fetch: async (url, init = {}) => {
    calls.push(`${init.method || "GET"} ${url}`);
    if (overrides[url]) return overrides[url]();
    if (url === "/api/account") return json({ account });
    if (url === "/api/orders") return json({ orders });
    if (url === "/api/token-purchases") return json({ enabled: true, message: "Synthetisch offen", checkoutHosts: ["offline-shop.myshopify.com"],
      packs: TOKEN_PACKS.map(pack => ({ ...pack, available: true })), purchases: [] });
    throw new Error(`Unexpected offline request: ${url}`);
  } });
  return { ui, calls };
}

test("the CAPPATEX account shows balance, tokens and CAPPATEX orders and never asks for AB3D data", async () => {
  const { ui, calls } = await open();
  try {
    await until(() => assert.equal(ui.container.querySelector(".token-overview b").textContent, "4"));
    await until(() => assert.match(ui.text(), /shirt-order/));
    assert.doesNotMatch(ui.text(), /vase-order|broken-order/, "only confirmed orders with a CAPPATEX design");
    assert.doesNotMatch(ui.text(), /AB3D|3D-|Abos|anfragen|STL|Complete|Explorer/);
    assert.match(ui.text(), /Eigene Bilder brauchen keine Tokens/);
    assert.deepEqual([...new Set(calls)].sort(), ["GET /api/account", "GET /api/orders", "GET /api/token-purchases"]);
    // Legal links keep the AB3D frame until the purchase contract names CAPPATEX on the server (ACCOUNT_LEGAL_BRAND).
    for (const link of ui.container.querySelectorAll("a[href^='/']")) assert.match(link.getAttribute("href"), /^\/cappatex(?:[/#]|$)/);
  } finally { await ui.close(); }
});

test("the greeting uses the name and never blows up the e-mail address", async () => {
  for (const [name, greeting] of [["Kim Muster", "Hallo, Kim."], [user.email, "Hallo."]]) {
    const { ui } = await open({}, name);
    try { assert.equal(ui.container.querySelector("h1").textContent, greeting); } finally { await ui.close(); }
  }
});

test("the rule for tokens is repeated right before the purchase", async () => {
  const { ui } = await open();
  try {
    await until(() => assert.equal(ui.button("Paket auswählen")?.disabled, false));
    await ui.click(ui.button("Paket auswählen"));
    assert.match(ui.container.querySelector(".token-purchase-review").textContent, /Kein Abo.*Tokens gelten beim Start nur für KI-Motive bei CAPPATEX: ein Token pro Motiv/);
  } finally { await ui.close(); }
});

test("an unverified balance or order list is reported, never shown as empty", async () => {
  const { ui } = await open({ "/api/account": () => json({ error: "x" }, 503), "/api/orders": () => json({ error: "x" }, 503) });
  try {
    await until(() => assert.match(ui.text(), /konnten nicht aktualisiert werden/));
    await until(() => assert.match(ui.text(), /konnten nicht geladen werden/));
    assert.equal(ui.container.querySelector(".token-overview b").textContent, "Ungeprüft");
    assert.doesNotMatch(ui.text(), /Noch keine bestätigte Bestellung/);
  } finally { await ui.close(); }
});

test("the CAPPATEX header leads signed-in customers to the CAPPATEX account, the AB3D header stays as it was", async () => {
  for (const [area, target] of [["cappatex", "/cappatex/konto"], ["objects", "/konto"]]) {
    const ui = await mount(SiteHeader, { area, userName: "Kim Muster" }, { url: "https://shared.example.test/cappatex" });
    try { assert.deepEqual([...ui.container.querySelectorAll(".account-button, .mobile-account-link")].map(link => link.getAttribute("href")), [target, target]); }
    finally { await ui.close(); }
  }
});

test("the page keeps the sign-in gate, noindex and the operator check", () => {
  const page = readFileSync(new URL("../app/cappatex/konto/page.tsx", import.meta.url), "utf8");
  assert.match(page, /await requireChatGPTUser\("\/cappatex\/konto"\)/);
  assert.match(page, /robots: \{ index: false, follow: false \}/);
  assert.match(page, /generationAccess\(user\.email, "owner", process\.env\.CAPPATEX_GENERATION_ALLOWED_EMAILS\)\.allowed/);
  assert.match(page, /\{isOperator && <Link href="\/cappatex\/betrieb">/);
});

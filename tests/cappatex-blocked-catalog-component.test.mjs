import assert from "node:assert/strict";
import { after, test } from "node:test";
import { closeHarness, json, mount, until } from "./helpers/component-dom.mjs";

const { default: CappatexDesigner } = await import("../app/cappatex/cappatex-designer.tsx");
const { customerProductName } = await import("../app/cappatex/display-names.ts");
const { CAPPATEX_DESIGN_PROFILES } = await import("../app/cappatex-design-profiles.ts");
after(closeHarness);
const blocked = { id: "local-blocked", name: "Synthetic registered blank", kind: "tshirt", reasonCode: "profile_expired" };
const account = (pilotOwner = true) => ({ account: { email: "operator@example.test", cappatexGeneration: { enabled: true, pilotOwner },
  cappatexUpload: { enabled: true }, capabilities: { canDownloadHd: false } } });
function fixture(blockedProducts, { pilotOwner = true, status = 200, accountStatus = 200, products = [] } = {}) {
  const calls = [];
  return { calls, url: "https://app.example.test/cappatex#studio", fetch: async (url, init = {}) => {
    calls.push([url, init.method || "GET"]);
    assert.equal(init.method || "GET", "GET", "Listing diagnostics must never write, generate or order");
    if (url === "/api/account") return json(account(pilotOwner), accountStatus);
    assert.equal(url, "/api/cappatex/catalog");
    return json({ products, blockedProducts, checkoutEnabled: false, message: "Synthetic product status" }, status);
  } };
}

test("registered but expired blanks are visibly disabled and never become a selection or checkout", async () => {
  const f = fixture([blocked]), ui = await mount(CappatexDesigner, {}, f);
  try {
    await until(() => assert.equal(ui.container.querySelectorAll(".cappatex-unavailable-card").length, 1));
    await ui.click(ui.button(/^2Produkt/));
    const card = ui.container.querySelector(".cappatex-unavailable-card");
    assert.equal(card.disabled, true);
    assert.match(card.textContent, /Wird gerade überprüft/);
    assert.equal(card.querySelector("img"), null, "No unverified product photo is presented as a preview");
    assert.equal(ui.container.querySelectorAll(".cappatex-product-card").length, 0);
    await ui.click(card);
    assert.equal(ui.container.querySelector("#cappatex-compare-heading").textContent, "Produkt auswählen");
    assert.equal(ui.button(/Prüfen/).disabled, true);
    assert.deepEqual(f.calls.map(([, method]) => method), ["GET", "GET"]);
    assert.equal(ui.redirects.length, 0);
  } finally { await ui.close(); }
});

test("a valid selectable blank remains separate from a registered blocked product", async () => {
  const profile = CAPPATEX_DESIGN_PROFILES[0], variant = structuredClone(profile.variants[0]);
  const product = { id: profile.id, name: profile.name, kind: profile.kind, profileVersion: profile.version,
    purchaseReady: false, blockedReason: "Synthetic preview only", variants: [{ ...variant, available: true, price: null, title: "Synthetic variant" }] };
  const f = fixture([{ ...blocked, reasonCode: "verification_pending" }], { products: [product] }), ui = await mount(CappatexDesigner, {}, f);
  try {
    await until(() => assert.equal(ui.container.querySelectorAll(".cappatex-unavailable-card").length, 1));
    assert.equal(ui.container.querySelectorAll(".cappatex-product-card").length, 1);
    assert.match(ui.container.querySelector("#cappatex-compare-heading").textContent, new RegExp(`^${customerProductName(profile.name)}$`));
    assert.equal(ui.container.querySelector(".cappatex-unavailable-card").disabled, true);
    assert.match(ui.container.querySelector(".cappatex-unavailable-card").textContent, /Noch nicht verfügbar/);
    assert.equal(ui.button(/Prüfen/).disabled, true, "A preview product is not a paid order approval");
    assert.deepEqual(f.calls.map(([, method]) => method), ["GET", "GET"]);
  } finally { await ui.close(); }
});

test("an owned motif stays available when every registered product is blocked", async () => {
  const designId = "CPX-AAAAAAAAAAAA", f = fixture([blocked]);
  const read = f.fetch;
  f.url = `https://app.example.test/cappatex?designId=${designId}#studio`;
  f.fetch = async (url, init = {}) => {
    if (url === `/api/cappatex/designs/${designId}`) {
      f.calls.push([url, init.method || "GET"]);
      assert.equal(init.method || "GET", "GET");
      return json({ designId, width: 2048, height: 3072, previewWidth: 512, previewHeight: 768,
        previewUrl: `/api/cappatex/artwork/${designId}`, source: "upload", canDownloadOriginal: false });
    }
    return read(url, init);
  };
  const ui = await mount(CappatexDesigner, {}, f);
  try {
    await until(() => assert.equal(ui.container.querySelector(".cappatex-motif-preview img")?.getAttribute("src"), `/api/cappatex/artwork/${designId}`));
    assert.equal(ui.container.querySelector(".cappatex-unavailable-card").disabled, true);
    await ui.click(ui.container.querySelector(".cappatex-unavailable-card"));
    assert.equal(ui.container.querySelector(".cappatex-motif-preview img").getAttribute("src"), `/api/cappatex/artwork/${designId}`);
    assert.equal(ui.button(/Prüfen/).disabled, true);
    assert.deepEqual(f.calls.map(([, method]) => method), ["GET", "GET", "GET"]);
    assert.equal(ui.redirects.length, 0);
  } finally { await ui.close(); }
});

test("malformed private diagnostic metadata is ignored rather than rendered or made selectable", async () => {
  for (const metadata of [null, {}, [null], [blocked, blocked], [{ ...blocked, reasonCode: "approved" }],
    [{ ...blocked, name: { raw: "UNTRUSTED-DIAGNOSTIC" } }], [{ ...blocked, variants: [{ price: 0 }] }],
    [{ ...blocked, kind: "__proto__" }], [{ ...blocked, id: "<script>" }]]) {
    const f = fixture(metadata), ui = await mount(CappatexDesigner, {}, f);
    try {
      await until(() => assert.match(ui.text(), /Zurzeit ist kein Produkt verfügbar/));
      assert.equal(ui.container.querySelectorAll(".cappatex-unavailable-card").length, 0);
      assert.equal(ui.container.querySelectorAll(".cappatex-product-card").length, 0);
      assert.doesNotMatch(ui.text(), /UNTRUSTED-DIAGNOSTIC|\[object Object\]/);
      assert.deepEqual(f.calls.map(([, method]) => method), ["GET", "GET"]);
    } finally { await ui.close(); }
  }
});

test("private diagnostic cards require a confirmed owner account and HTTP200 catalogue", async () => {
  for (const options of [{ pilotOwner: false }, { status: 202 }, { accountStatus: 202 }, { accountStatus: 403 }]) {
    const f = fixture([blocked], options), ui = await mount(CappatexDesigner, {}, f);
    try {
      await until(() => assert.match(ui.text(), /Zurzeit ist kein Produkt verfügbar/));
      assert.equal(ui.container.querySelectorAll(".cappatex-unavailable-card").length, 0);
      assert.deepEqual(f.calls.map(([, method]) => method), ["GET", "GET"]);
    } finally { await ui.close(); }
  }
});

// Product step of the real CAPPATEX studio component with simulated catalogue answers:
// unreachable (with a retry in the same tab), confirmed empty, and design-only with ordering locked.
// Offline: catalogue, account, motifs and the one explicit motif creation are synthetic stubs.
// No image is loaded, nothing is generated or saved, no provider is contacted. Prices stay null.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { closeHarness, json, MemoryStorage, mount, until } from "./helpers/component-dom.mjs";

const { default: CappatexDesigner } = await import("../app/cappatex/cappatex-designer.tsx");
const { customerProductName } = await import("../app/cappatex/display-names.ts");
const { CAPPATEX_DESIGN_PROFILES } = await import("../app/cappatex-design-profiles.ts");
const { initialPlacement } = await import("../app/cappatex-print-profile.ts");
const { accountDraftKey } = await import("../app/cappatex-recovery.ts");
const { printRaster } = await import("../app/cappatex-print-raster.ts");
const { preparationSummary } = await import("../app/cappatex-preparation.ts");
after(closeHarness);

const owner = "operator@example.test", customer = "kundin@example.test";
const MOTIF_ID = "CPX-QUERFORMAT01";
const motif = { designId: MOTIF_ID, width: 2400, height: 1600, previewWidth: 600, previewHeight: 400,
  previewUrl: `/api/cappatex/artwork/${MOTIF_ID}`, source: "upload", canDownloadOriginal: false };
const WORN = { url: "https://images.printify.com/mockup/synthetic.jpg?camera_label=person-1-front", label: "Getragen · vorne" };
// Customer texts exactly as the catalogue route words them.
const MESSAGES = {
  empty: "Die Blanko-Produkte werden noch geprüft. Selbst gestaltete Artikel sind derzeit nicht bestellbar. Die fertige Kollektion findest du im normalen Katalog.",
  designOnly: "Echtes Blanko für deine Gestaltung: Farbe, Grösse und Platzierung sind wählbar. Bestellungen sind noch gesperrt.",
  outage: "Die Verfügbarkeit der Blanko-Produkte konnte gerade nicht bestätigt werden.",
};

// Server-shaped design catalogue from the registry geometry. The status only follows purchaseReady and checkoutEnabled.
function catalogProducts({ purchaseReady = () => false } = {}) {
  return ["bella-3480-tde-front", "gildan-64000-opt-front"].map(id => CAPPATEX_DESIGN_PROFILES.find(profile => profile.id === id)).map(profile => ({
    id: profile.id, name: profile.name, kind: profile.kind, profileVersion: profile.version,
    purchaseReady: purchaseReady(profile), blockedReason: purchaseReady(profile) ? null : "Offline test; no sales approval",
    mockupReferenceSize: profile.mockupReferenceSize, optionLabel: profile.optionKey === "paper" ? "Papier" : "Farbe",
    variants: profile.variants.map(variant => {
      const back = profile.backVariants?.find(item => item.shopifyVariantId === variant.shopifyVariantId);
      return { ...structuredClone(variant), available: true, price: null, title: `${variant.color} / ${variant.size}`, photos: [WORN],
        ...(back ? { back: { area: structuredClone(back.area), mockup: structuredClone(back.mockup) } } : {}) };
    }),
  }));
}
const accountFor = ({ email = owner, pilotOwner = true } = {}) => ({ account: { email, cappatexGeneration: { enabled: true, pilotOwner },
  cappatexUpload: { enabled: pilotOwner }, capabilities: { canDownloadHd: false } } });
const outage = () => json({ products: [], checkoutEnabled: false, message: MESSAGES.outage }, 503);

function studio({ catalog, account = accountFor(), url = "https://ab3d.example.test/cappatex#studio", created = null, extra = null } = {}) {
  const calls = [], unexpected = [];
  return { calls, unexpected, url, fetch: async (path, init = {}) => {
    const method = init.method || "GET";
    calls.push([path, method]);
    if (method !== "GET") {
      // Only the customer's explicit motif creation may write; it is a stub, no image service is contacted.
      assert.ok(created && method === "POST" && path === "/api/cappatex", `unexpected write ${method} ${path}`);
      return json(created);
    }
    if (path === "/api/cappatex/catalog") return catalog();
    if (path === "/api/account") return json(account);
    if (path === `/api/cappatex/designs/${MOTIF_ID}`) return json(motif);
    const handled = extra && extra(path);
    if (handled) return handled;
    unexpected.push(path); return json({ error: "unexpected" }, 404);
  } };
}
const linkTo = (product, variant, placement) => `https://ab3d.example.test/cappatex?designId=${MOTIF_ID}&profileId=${product.id}`
  + `&variantId=${encodeURIComponent(variant.shopifyVariantId)}${placement ? `&x=${placement.x}&y=${placement.y}&scale=${placement.scale}` : ""}#studio`;

const notice = ui => ui.container.querySelector(".cappatex-catalog-notice");
const noticeState = ui => notice(ui)?.getAttribute("data-catalog-state");
const stageOf = ui => ui.container.querySelector("#studio").getAttribute("data-stage");
const visible = element => { if (!element) return false; for (let node = element; node; node = node.parentElement) if (node.hasAttribute?.("hidden")) return false; return true; };
const motifImage = ui => ui.container.querySelector('[alt="Dein unverändertes Motiv in der Druckfläche"]');
const styleOf = element => Object.fromEntries((element?.getAttribute("style") || "").split(";")
  .map(part => part.split(":").map(value => value.trim())).filter(([key, value]) => key && value !== undefined));
const pct = value => Number.parseFloat(value) / 100;
// The placement the editor shows, read back from the motif box (x/y = centre, scale = width).
function shownPlacement(ui) {
  const box = styleOf(motifImage(ui));
  return { x: pct(box.left) + pct(box.width) / 2, y: pct(box.top) + pct(box.height) / 2, scale: pct(box.width) };
}
function assertSamePlacement(actual, expected, label) {
  for (const key of ["x", "y", "scale"]) assert.ok(Math.abs(actual[key] - expected[key]) < 1e-9, `${label}: ${key} ${actual[key]} statt ${expected[key]}`);
}
const badges = ui => [...ui.container.querySelectorAll(".cappatex-product-card")].map(card => [card.querySelector(".cappatex-product-card-name").textContent,
  ...[...card.querySelectorAll(".cappatex-product-badges span")].map(badge => badge.textContent)]);
function assertNoCheckoutPath(ui, label) {
  const links = [...ui.container.querySelectorAll("a")].map(link => link.getAttribute("href") || "");
  assert.ok(!links.some(href => /checkout|myshopify|\/cart/i.test(href)), `${label}: no checkout link (${links.join(", ")})`);
  const buttons = [...ui.container.querySelectorAll("button")].map(button => button.textContent.trim());
  assert.ok(!buttons.some(text => /kasse|checkout|jetzt bestellen|warenkorb|kaufen/i.test(text)), `${label}: no checkout button (${buttons.join(" | ")})`);
}
const round4 = value => Math.round(value * 1e4) / 1e4;
// Compare DOM nodes as booleans: a failing assertion must not try to print a whole simulated DOM tree.
const missing = element => element === null || element === undefined;
// A saved preparation as GET /api/cappatex/preparations/:id returns it (synthetic front side, registry geometry).
function savedPreparation(id, profile, variant, placement) {
  const art = { width: motif.width, height: motif.height }, raster = printRaster(variant.area, art, placement);
  return preparationSummary({ schemaVersion: 2, rendererVersion: "rgba-area-v1", id, createdAt: 1792240000000,
    profileId: profile.id, profileVersion: profile.version, name: profile.name, shopId: profile.shopId,
    printifyProductId: profile.printifyProductId, blueprintId: profile.blueprintId, providerId: profile.providerId,
    variant: Object.fromEntries(["shopifyVariantId", "printifyVariantId", "sku", "color", "size"].map(key => [key, variant[key]])),
    quantity: 1, country: "CH", sides: [{ position: "front", designId: MOTIF_ID, source: "upload",
      artwork: { key: "private/original.png", sha256: "a".repeat(64), ...art }, area: structuredClone(variant.area), mockup: structuredClone(variant.mockup), placement,
      file: { key: "private/front.png", sha256: "b".repeat(64), width: variant.area.widthPx, height: variant.area.heightPx },
      raster: { left: raster.left, top: raster.top, width: raster.width, height: raster.height }, dpi: raster.dpi }] }, false);
}

test("empty HTTP200: the product step says no blanks are released yet and offers the finished collection, nothing to choose", async () => {
  const fixture = studio({ account: accountFor({ email: customer, pilotOwner: false }),
    catalog: () => json({ products: [], checkoutEnabled: false, message: MESSAGES.empty }) });
  const ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.equal(noticeState(ui), "empty"));
    await ui.click(ui.container.querySelectorAll(".cappatex-flow-steps button")[1]);
    assert.equal(stageOf(ui), "2");
    assert.ok(visible(notice(ui)));
    assert.equal(notice(ui).querySelector("h3").textContent, "Zurzeit ist kein Produkt verfügbar");
    assert.equal(notice(ui).querySelector("p").textContent, "Dein Motiv kannst du trotzdem schon gestalten.");
    assert.equal(notice(ui).querySelector("a").getAttribute("href"), "#kollektion");
    assert.ok(missing(notice(ui).querySelector("button")), "a confirmed empty catalogue offers no retry");
    assert.equal(visible(ui.container.querySelector(".cappatex-comparison")), false, "no empty product picker");
    assert.equal(ui.container.querySelectorAll(".cappatex-product-card").length, 0);
    assert.ok(missing(ui.container.querySelector('[role="alert"]')), "an empty catalogue is no error");
    assert.ok(missing(ui.container.querySelector("#cappatex-recovery-heading")));
    assert.doesNotMatch(ui.text(), /Produkte gerade nicht erreichbar|Wähle dein Produkt schon jetzt/);
    assertNoCheckoutPath(ui, "empty");
    assert.deepEqual(fixture.calls.map(([path, method]) => `${method} ${path}`).sort(), ["GET /api/account", "GET /api/cappatex/catalog"]);
    assert.deepEqual(fixture.unexpected, []);
  } finally { await ui.close(); }
});

test("an unreadable HTTP200 answer counts as unreachable, never as an empty catalogue", async () => {
  for (const answer of [() => new Response("<html>Upstream</html>", { status: 200, headers: { "Content-Type": "text/html" } }),
    () => json({ message: "Ohne Produktliste", checkoutEnabled: false })]) {
    const fixture = studio({ catalog: answer }), ui = await mount(CappatexDesigner, {}, fixture);
    try {
      await until(() => assert.equal(noticeState(ui), "unavailable"));
      assert.doesNotMatch(ui.text(), /Zurzeit ist kein Produkt verfügbar|Ohne Produktliste|Upstream/);
      assert.ok(notice(ui).querySelector("button"));
    } finally { await ui.close(); }
  }
});

test("HTTP503, then a successful retry in the same tab: the motif stays visible and gets its saved placement; the retry only reads", async () => {
  const products = catalogProducts(), tank = products[0], variant = tank.variants.find(item => item.color === "White" && item.size === "M");
  const start = initialPlacement(variant.area, motif), saved = { x: round4(start.x - .04), y: round4(start.y + .03), scale: round4(start.scale * .8) };
  let catalogUp = false;
  const fixture = studio({ url: linkTo(tank, variant, saved),
    catalog: () => catalogUp ? json({ products, checkoutEnabled: false, message: MESSAGES.designOnly }) : outage() });
  const ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.equal(noticeState(ui), "unavailable"));
    assert.equal(stageOf(ui), "2", "the motif from the link opens the product step");
    assert.ok(visible(notice(ui)));
    assert.equal(notice(ui).querySelector("h3").textContent, "Produkte gerade nicht erreichbar");
    assert.match(notice(ui).textContent, /Deine Motive und dein Entwurf bleiben erhalten/);
    assert.equal(ui.container.querySelector("img.cappatex-artwork-only")?.getAttribute("src"), motif.previewUrl, "the owned motif stays visible");
    assert.ok(missing(motifImage(ui)), "no placement on an unconfirmed product");
    assert.equal(ui.container.querySelectorAll(".cappatex-product-card").length, 0);
    assert.equal(visible(ui.container.querySelector(".cappatex-comparison")), false);
    assert.ok(missing(ui.container.querySelector("#cappatex-recovery-heading")), "one explanation and one retry for a plain outage");
    assert.match(ui.text(), /Produkte konnten nicht geladen werden/);
    assert.doesNotMatch(ui.text(), /Zurzeit ist kein Produkt verfügbar|Bestellen ist noch nicht möglich/);
    assert.equal(ui.container.querySelector(".cappatex-stage-actions .button.primary").disabled, true);
    const link = new URL(window.location.href);
    assert.deepEqual(["designId", "x", "y", "scale"].map(key => link.searchParams.get(key)), [MOTIF_ID, ...[saved.x, saved.y, saved.scale].map(String)],
      "the outage keeps the motif and its placement in the link");

    const before = fixture.calls.length;
    catalogUp = true;
    await ui.click(notice(ui).querySelector("button"));
    await until(() => assert.equal(noticeState(ui), "design-only"));
    await until(() => assert.ok(motifImage(ui)));
    assert.ok(!ui.history.includes("reload"), "retried in the same tab without a page reload");
    assert.equal(stageOf(ui), "2");
    assertSamePlacement(shownPlacement(ui), saved, "saved placement after the retry");
    assert.equal(ui.container.querySelectorAll(".cappatex-product-card").length, 2);
    assert.ok(missing(ui.container.querySelector('[role="alert"]')), "the outage message is gone after a confirmed answer");
    assert.deepEqual(fixture.calls.slice(before).map(([path, method]) => `${method} ${path}`).sort(),
      ["GET /api/account", "GET /api/cappatex/catalog", `GET /api/cappatex/designs/${MOTIF_ID}`], "the retry only reads");
    assert.deepEqual(fixture.unexpected, []);
  } finally { await ui.close(); }
});

test("HTTP503 with a local tab draft: the draft stays unchanged during the outage and the retry restores it without any write", async () => {
  const storage = new MemoryStorage(), products = catalogProducts(), tank = products[0];
  const variant = tank.variants.find(item => item.color === "White" && item.size === "M");
  let catalogUp = true, placed;
  const fixture = studio({ url: linkTo(tank, variant),
    catalog: () => catalogUp ? json({ products, checkoutEnabled: false, message: MESSAGES.designOnly }) : outage() });
  let ui = await mount(CappatexDesigner, {}, { ...fixture, storage });
  try {
    await until(() => assert.ok(ui.container.querySelector(".cappatex-blank-image") && motifImage(ui)));
    await ui.image(ui.container.querySelector(".cappatex-blank-image"), variant.mockup.width, variant.mockup.height);
    await ui.image(motifImage(ui), motif.previewWidth, motif.previewHeight);
    for (let i = 0; i < 5; i++) await ui.key(ui.container.querySelector(".cappatex-verified-area.is-editable"), "ArrowRight");
    placed = shownPlacement(ui);
    await ui.click(ui.button("Vorderseite übernehmen"));
    await until(() => assert.match(ui.container.querySelector(".cappatex-capture-status").textContent, /Übernommen ✓/));
  } finally { await ui.close(); }
  const key = await accountDraftKey(owner), draft = storage.getItem(key);
  assert.ok(draft, "the tab draft with the captured front exists");

  catalogUp = false;
  ui = await mount(CappatexDesigner, {}, { ...fixture, url: window.location.href, storage });
  try {
    await until(() => assert.equal(noticeState(ui), "unavailable"));
    assert.equal(storage.getItem(key), draft, "the outage leaves the tab draft byte for byte unchanged");
    assert.ok(ui.container.querySelector("#cappatex-recovery-heading"), "the local-draft decisions stay available");
    await ui.click(ui.container.querySelectorAll(".cappatex-flow-steps button")[1]);
    assert.ok(visible(notice(ui)));
    const before = fixture.calls.length;
    catalogUp = true;
    await ui.click(notice(ui).querySelector("button"));
    await until(() => assert.match(ui.container.querySelector(".cappatex-capture-status")?.textContent || "", /Übernommen ✓/));
    assert.ok(!ui.history.includes("reload"));
    assert.equal(noticeState(ui), "design-only");
    assert.ok(missing(ui.container.querySelector("#cappatex-recovery-heading")));
    assertSamePlacement(shownPlacement(ui), placed, "draft placement after the retry");
    await until(() => assert.deepEqual(JSON.parse(storage.getItem(key)), JSON.parse(draft), "the restored draft is the same draft, same request ID"));
    assert.ok(fixture.calls.slice(before).every(([, method]) => method === "GET"), "the retry neither creates nor saves");
    assert.deepEqual(fixture.unexpected, []);
  } finally { await ui.close(); }
});

test("a motif created during the outage is kept by the retry, which itself creates and saves nothing", async () => {
  const products = catalogProducts();
  let catalogUp = false;
  const created = { image: motif.previewUrl, designId: MOTIF_ID, width: motif.width, height: motif.height,
    previewWidth: motif.previewWidth, previewHeight: motif.previewHeight, sha256: "a".repeat(64), format: "png", quality: "high" };
  const fixture = studio({ created, catalog: () => catalogUp ? json({ products, checkoutEnabled: false, message: MESSAGES.designOnly }) : outage() });
  const ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.equal(noticeState(ui), "unavailable"));
    await until(() => assert.equal(ui.button("Mit KI gestalten").disabled, false));
    await ui.change(ui.container.querySelector("textarea"), "Eine alpine Blume als ruhige Linienzeichnung");
    await ui.check(ui.container.querySelector('input[type="radio"]'));
    await ui.check(ui.container.querySelector('.cappatex-consent input[type="checkbox"]'));
    await ui.click(ui.button("Motiv erstellen"));
    await until(() => assert.equal(stageOf(ui), "2"));
    assert.equal(ui.container.querySelector("img.cappatex-artwork-only")?.getAttribute("src"), motif.previewUrl);
    assert.equal(fixture.calls.filter(([, method]) => method !== "GET").length, 1, "one explicit creation by the customer");

    const before = fixture.calls.length;
    catalogUp = true;
    await ui.click(notice(ui).querySelector("button"));
    await until(() => assert.ok(motifImage(ui)));
    assert.equal(new URL(window.location.href).searchParams.get("designId"), MOTIF_ID, "the new motif is carried into the retry");
    assert.equal(motifImage(ui).getAttribute("src"), motif.previewUrl);
    assertSamePlacement(shownPlacement(ui), initialPlacement(products[0].variants[0].area, motif), "fitted on the first delivered product");
    assert.ok(fixture.calls.slice(before).every(([, method]) => method === "GET"), "the retry neither creates nor saves");
    assert.equal(fixture.calls.filter(([, method]) => method !== "GET").length, 1);
    assert.deepEqual(fixture.unexpected, []);
  } finally { await ui.close(); }
});

test("a new motif from the outage and the older tab draft both survive the retry; the customer chooses, nothing is replaced", async () => {
  const NEW_ID = "CPX-NEUESMOTIV01", fresh = { ...motif, designId: NEW_ID, previewUrl: `/api/cappatex/artwork/${NEW_ID}` };
  const storage = new MemoryStorage(), products = catalogProducts(), tank = products[0];
  const variant = tank.variants.find(item => item.color === "White" && item.size === "M");
  let catalogUp = true;
  const created = { image: fresh.previewUrl, designId: NEW_ID, width: fresh.width, height: fresh.height,
    previewWidth: fresh.previewWidth, previewHeight: fresh.previewHeight, sha256: "c".repeat(64), format: "png", quality: "high" };
  const fixture = studio({ url: linkTo(tank, variant), created, extra: path => path === `/api/cappatex/designs/${NEW_ID}` ? json(fresh) : null,
    catalog: () => catalogUp ? json({ products, checkoutEnabled: false, message: MESSAGES.designOnly }) : outage() });
  let ui = await mount(CappatexDesigner, {}, { ...fixture, storage });
  try {
    await until(() => assert.ok(ui.container.querySelector(".cappatex-blank-image") && motifImage(ui)));
    await ui.image(ui.container.querySelector(".cappatex-blank-image"), variant.mockup.width, variant.mockup.height);
    await ui.image(motifImage(ui), motif.previewWidth, motif.previewHeight);
    await ui.click(ui.button("Vorderseite übernehmen"));
    await until(() => assert.match(ui.container.querySelector(".cappatex-capture-status").textContent, /Übernommen ✓/));
  } finally { await ui.close(); }
  const key = await accountDraftKey(owner), draft = storage.getItem(key);
  assert.ok(draft);

  catalogUp = false;
  ui = await mount(CappatexDesigner, {}, { ...fixture, url: window.location.href, storage });
  try {
    await until(() => assert.equal(noticeState(ui), "unavailable"));
    await ui.change(ui.container.querySelector("textarea"), "Eine Retro-Sonne mit Wellen in Orange und Creme");
    await ui.check(ui.container.querySelector('input[type="radio"]'));
    await ui.check(ui.container.querySelector('.cappatex-consent input[type="checkbox"]'));
    await ui.click(ui.button("Motiv erstellen"));
    await until(() => assert.equal(ui.container.querySelector("img.cappatex-artwork-only")?.getAttribute("src"), fresh.previewUrl));
    assert.equal(storage.getItem(key), draft, "creating a motif during the outage leaves the tab draft untouched");

    const before = fixture.calls.length;
    catalogUp = true;
    await ui.click(notice(ui).querySelector("button"));
    await until(() => assert.match(ui.container.querySelector("#cappatex-recovery-heading")?.parentElement.textContent || "", /hast ein anderes Motiv geöffnet/));
    assert.equal(new URL(window.location.href).searchParams.get("designId"), NEW_ID, "the new motif is carried into the retry");
    assert.equal(ui.container.querySelector("img.cappatex-artwork-only")?.getAttribute("src"), fresh.previewUrl, "the new motif stays in the tab");
    assert.equal(storage.getItem(key), draft, "the older tab draft is not replaced");
    assert.ok(ui.button("Bisherigen Entwurf öffnen"), "the customer can still open the older draft");
    assert.ok(fixture.calls.slice(before).every(([, method]) => method === "GET"), "the retry neither creates nor saves");
    assert.equal(fixture.calls.filter(([, method]) => method !== "GET").length, 1, "only the explicit creation wrote");
    assert.deepEqual(fixture.unexpected, []);
  } finally { await ui.close(); }
});

for (const resume of [true, false]) {
  test(`a saved preparation link${resume ? " («Ändern»)" : ""} survives the outage and opens after the retry, reading only`, async () => {
    const CPP = `CPP-${"c".repeat(32)}`, products = catalogProducts(), tank = products[0];
    const profile = CAPPATEX_DESIGN_PROFILES.find(item => item.id === tank.id), variant = profile.variants.find(item => item.color === "White" && item.size === "L");
    const placement = { x: .38, y: .41, scale: .3 };
    let catalogUp = false;
    const fixture = studio({ url: `https://ab3d.example.test/cappatex?preparationId=${CPP}${resume ? "&resume=1" : ""}#studio`,
      catalog: () => catalogUp ? json({ products, checkoutEnabled: false, message: MESSAGES.designOnly }) : outage(),
      extra: path => path === `/api/cappatex/preparations/${CPP}` ? json(savedPreparation(CPP, profile, variant, placement)) : null });
    const ui = await mount(CappatexDesigner, {}, fixture);
    try {
      await until(() => assert.equal(noticeState(ui), "unavailable"));
      assert.ok(!fixture.calls.some(([path]) => path.startsWith("/api/cappatex/preparations/")), "nothing is copied before the catalogue answers");
      const link = new URL(window.location.href);
      assert.equal(link.searchParams.get("preparationId"), CPP);
      assert.equal(link.searchParams.get("resume"), resume ? "1" : null, "the link stays as it was for the retry");
      await ui.click(ui.container.querySelectorAll(".cappatex-flow-steps button")[1]);
      const before = fixture.calls.length;
      catalogUp = true;
      await ui.click(notice(ui).querySelector("button"));
      await until(() => assert.ok(motifImage(ui)));
      assertSamePlacement(shownPlacement(ui), placement, "saved placement after the retry");
      assert.equal(ui.container.querySelector(".cappatex-stage-actions .button.primary").disabled, false, "the opened copy can be reviewed after the retry");
      if (resume) assert.ok(missing(new URL(window.location.href).searchParams.get("resume")), "the resume link is used once");
      assert.ok(fixture.calls.slice(before).every(([, method]) => method === "GET"), "the retry neither creates nor saves");
      assert.deepEqual(fixture.unexpected, []);
    } finally { await ui.close(); }
  });
}

test("design-only preview: ordering stays locked with no checkout path, «Bestellbar» needs both server flags, extra photos stay separate", async () => {
  // One product reports purchaseReady, but the catalogue reports checkoutEnabled false: nothing may look orderable.
  const products = catalogProducts({ purchaseReady: profile => profile.id === "gildan-64000-opt-front" }), tank = products[0];
  const variant = tank.variants.find(item => item.color === "White" && item.size === "M");
  const fixture = studio({ account: accountFor({ email: customer, pilotOwner: false }), url: linkTo(tank, variant),
    catalog: () => json({ products, checkoutEnabled: false, message: MESSAGES.designOnly }) });
  let ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.equal(noticeState(ui), "design-only"));
    assert.ok(visible(notice(ui)), "the locked state is visible in the product step, not only inside the closed picker");
    assert.equal(notice(ui).querySelector("h3").textContent, "Bestellen ist noch nicht möglich");
    assert.equal(notice(ui).querySelector("p").textContent, "Gestalten kannst du schon jetzt.");
    assert.ok(missing(notice(ui).querySelector("button")));
    assert.deepEqual(badges(ui), products.map(product => [customerProductName(product.name), "Noch nicht bestellbar"]));
    assert.deepEqual(ui.container.querySelectorAll(".cappatex-product-filter button").length ? [...ui.container.querySelectorAll(".cappatex-product-filter button")]
      .map(button => button.textContent.replace(/\d+$/, "").trim()) : [], ["Alle", "T-Shirts", "Tanktops"], "only groups the server delivered");
    assertNoCheckoutPath(ui, "design-only product step");

    // Extra provider photos stay apart from the measured photo and never carry the motif.
    await ui.click(ui.button("Weitere Fotos"));
    const figure = ui.container.querySelector(".cappatex-provider-photo");
    assert.equal(figure.querySelector(".cappatex-photo-badge").textContent, "Ohne Motiv");
    assert.ok(missing(figure.querySelector('[alt="Dein unverändertes Motiv in der Druckfläche"]')));
    assert.equal(visible(ui.container.querySelector(".cappatex-placement-workbench")), false, "the measured editor is not shown with the extra photo");
    await ui.click(ui.button("Dein Design"));
    assert.ok(missing(ui.container.querySelector(".cappatex-provider-photo")));

    await ui.click(ui.container.querySelector(".cappatex-stage-actions .button.primary"));
    assert.equal(stageOf(ui), "3");
    assert.match(ui.text(), /Noch nicht bestellbar/);
    assert.ok(missing(ui.container.querySelector(".cappatex-preparation")), "a customer without the preparation release gets no save or checkout panel");
    assertNoCheckoutPath(ui, "design-only review step");
    assert.ok(fixture.calls.every(([, method]) => method === "GET"));
    assert.deepEqual(fixture.unexpected, []);
  } finally { await ui.close(); }

  // A mixed catalogue: the server still words ordering as locked, so the step keeps the lock heading next to that text.
  const mixed = studio({ account: accountFor({ email: customer, pilotOwner: false }), url: linkTo(tank, variant),
    catalog: () => json({ products, checkoutEnabled: true, message: MESSAGES.designOnly }) });
  ui = await mount(CappatexDesigner, {}, mixed);
  try {
    await until(() => assert.equal(noticeState(ui), "design-only"));
    assert.equal(notice(ui).querySelector("h3").textContent, "Bestellen ist noch nicht möglich");
    assert.equal(notice(ui).querySelector("p").textContent, "Gestalten kannst du schon jetzt.");
    assertNoCheckoutPath(ui, "mixed product step");
  } finally { await ui.close(); }

  // Only when the server reports purchaseReady for every product and checkoutEnabled true does the step stop showing the lock.
  // Even then the studio offers no checkout of its own; that stays with the server-checked preparation.
  const ready = catalogProducts({ purchaseReady: () => true });
  const orderable = studio({ account: accountFor({ email: customer, pilotOwner: false }), url: linkTo(ready[0], ready[0].variants.find(item => item.color === "White" && item.size === "M")),
    catalog: () => json({ products: ready, checkoutEnabled: true, message: `${ready.length} geprüfte Blanko-Produkte. Versand in die Schweiz und nach Liechtenstein.` }) });
  ui = await mount(CappatexDesigner, {}, orderable);
  try {
    await until(() => assert.equal(noticeState(ui), "orderable"));
    assert.ok(missing(notice(ui).querySelector("h3")));
    assert.doesNotMatch(notice(ui).textContent, /noch nicht möglich|gesperrt/);
    assert.deepEqual(badges(ui), ready.map(product => [customerProductName(product.name)]));
    assertNoCheckoutPath(ui, "orderable product step");
    assert.ok(orderable.calls.every(([, method]) => method === "GET"));
  } finally { await ui.close(); }
});

test("every product purchase-ready but checkoutEnabled false: the step keeps the lock heading and no badge says «Bestellbar»", async () => {
  // The server words this case as «n geprüfte Blanko-Produkte …» without naming the lock, so the heading has to carry it.
  const ready = catalogProducts({ purchaseReady: () => true });
  const message = `${ready.length} geprüfte Blanko-Produkte. Versand in die Schweiz und nach Liechtenstein.`;
  const fixture = studio({ account: accountFor({ email: customer, pilotOwner: false }),
    url: linkTo(ready[0], ready[0].variants.find(item => item.color === "White" && item.size === "M")),
    catalog: () => json({ products: ready, checkoutEnabled: false, message }) });
  const ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.equal(noticeState(ui), "design-only"));
    assert.ok(visible(notice(ui)));
    assert.equal(notice(ui).querySelector("h3").textContent, "Bestellen ist noch nicht möglich");
    assert.equal(notice(ui).querySelector("p").textContent, "Gestalten kannst du schon jetzt.");
    assert.deepEqual(badges(ui), ready.map(product => [customerProductName(product.name), "Noch nicht bestellbar"]));
    assertNoCheckoutPath(ui, "purchase-ready product step with checkout disabled");
    await ui.click(ui.container.querySelector(".cappatex-stage-actions .button.primary"));
    assert.equal(stageOf(ui), "3");
    assert.match(ui.text(), /Noch nicht bestellbar/);
    assert.ok(missing(ui.container.querySelector(".cappatex-preparation")));
    assertNoCheckoutPath(ui, "purchase-ready review step with checkout disabled");
    assert.ok(fixture.calls.every(([, method]) => method === "GET"));
    assert.deepEqual(fixture.unexpected, []);
  } finally { await ui.close(); }
});

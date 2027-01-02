// Usability tests against the real CAPPATEX studio component: the motif box the
// customer sees must be the box the server prints. Offline: catalogue, account,
// motifs and saved states are synthetic; no image is loaded and nothing is written.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { closeHarness, json, MemoryStorage, mount, until } from "./helpers/component-dom.mjs";

const { default: CappatexDesigner } = await import("../app/cappatex/cappatex-designer.tsx");
const { customerProductName } = await import("../app/cappatex/display-names.ts");
const { CAPPATEX_DESIGN_PROFILES } = await import("../app/cappatex-design-profiles.ts");
const { initialPlacement, placementGeometry } = await import("../app/cappatex-print-profile.ts");
const { printRaster } = await import("../app/cappatex-print-raster.ts");
const { motifBoxStyle, printPixelInPhoto } = await import("../app/cappatex-placement-view.ts");
const { preparationSummary } = await import("../app/cappatex-preparation.ts");
after(closeHarness);

const owner = "operator@example.test";
const LANDSCAPE = "CPX-QUERFORMAT01", SMALL = "CPX-KLEINESBILD1";
const motifMeta = (designId, width, height) => ({ designId, width, height, previewWidth: Math.ceil(width / 4), previewHeight: Math.ceil(height / 4),
  previewUrl: `/api/cappatex/artwork/${designId}`, source: "upload", canDownloadOriginal: false });
const MOTIFS = { [LANDSCAPE]: motifMeta(LANDSCAPE, 2400, 1600), [SMALL]: motifMeta(SMALL, 600, 400) };
const WORN = { url: "https://images.printify.com/mockup/synthetic.jpg?camera_label=person-1-front", label: "Getragen · vorne" };

// Server-shaped catalogue from the registry geometry. Only the listed variants lose
// their back, as the server does for an ambiguous or unchecked back approval.
function catalogProducts(ids, { withoutBack = () => false } = {}) {
  return ids.map(id => CAPPATEX_DESIGN_PROFILES.find(profile => profile.id === id)).map(profile => ({
    id: profile.id, name: profile.name, kind: profile.kind, profileVersion: profile.version, purchaseReady: false,
    blockedReason: "Offline test; no sales approval", mockupReferenceSize: profile.mockupReferenceSize,
    optionLabel: profile.optionKey === "paper" ? "Papier" : "Farbe",
    variants: profile.variants.map(variant => {
      const back = !withoutBack(variant) && profile.backVariants?.find(item => item.shopifyVariantId === variant.shopifyVariantId);
      return { ...structuredClone(variant), available: true, price: null, title: `${variant.color} / ${variant.size}`, photos: [WORN],
        ...(back ? { back: { area: structuredClone(back.area), mockup: structuredClone(back.mockup) } } : {}) };
    }),
  }));
}
function studio({ ids, profileId, variant: pick, designId = LANDSCAPE, query = "", withoutBack, extra } = {}) {
  const products = catalogProducts(ids, { withoutBack }), product = products.find(item => item.id === profileId);
  const variant = product.variants.find(pick || (() => true)), calls = [], unexpected = [];
  return { products, product, variant, calls, unexpected,
    url: `https://ab3d.example.test/cappatex?designId=${designId}&profileId=${product.id}&variantId=${encodeURIComponent(variant.shopifyVariantId)}${query}#studio`,
    fetch: async (url, init) => {
      calls.push([url, init?.method || "GET"]); assert.equal(init?.method || "GET", "GET", "designing never saves, generates or orders");
      if (url === "/api/cappatex/catalog") return json({ products, message: "Offline verified geometry" });
      if (url === "/api/account") return json({ account: { email: owner, cappatexGeneration: { enabled: true, pilotOwner: true }, cappatexUpload: { enabled: true }, capabilities: { canDownloadHd: false } } });
      const id = url.match(/^\/api\/cappatex\/designs\/(CPX-[A-Z0-9]{12})$/)?.[1];
      if (id && MOTIFS[id]) return json(MOTIFS[id]);
      const handled = extra && await extra(url);
      if (handled) return handled;
      unexpected.push(url); return json({ error: "unexpected" }, 404);
    },
  };
}

const styleOf = element => Object.fromEntries((element?.getAttribute("style") || "").split(";")
  .map(part => part.split(":").map(value => value.trim())).filter(([key, value]) => key && value !== undefined));
const pct = value => Number.parseFloat(value) / 100;
const motifImage = ui => ui.container.querySelector('[alt="Dein unverändertes Motiv in der Druckfläche"]');
const blankImage = ui => ui.container.querySelector(".cappatex-blank-image");
async function loadImages(ui, side, motif = MOTIFS[LANDSCAPE]) {
  await until(() => assert.ok(blankImage(ui) && motifImage(ui)));
  await ui.image(blankImage(ui), side.mockup.width, side.mockup.height);
  await ui.image(motifImage(ui), motif.previewWidth, motif.previewHeight);
}
// Reads the editor's DOM box, derives the placement it shows and compares it with
// the server raster for that placement through the same calibrated rectangle.
function assertEditorMatchesServer(ui, { area, mockup }, motif, label) {
  const rect = styleOf(ui.container.querySelector(".cappatex-verified-area")), box = styleOf(motifImage(ui));
  for (const [key, expected] of [["left", mockup.left / mockup.width], ["top", mockup.top / mockup.height],
    ["width", mockup.printWidth / mockup.width], ["height", mockup.printHeight / mockup.height]])
    assert.ok(Math.abs(pct(rect[key]) - expected) < 1e-9, `${label}: calibrated rectangle ${key} belongs to the shown side`);
  assert.equal(box.transform, undefined, `${label}: no extra CSS transform, mirror or rotation`);
  const placement = { x: pct(box.left) + pct(box.width) / 2, y: pct(box.top) + pct(box.height) / 2, scale: pct(box.width) };
  const art = { width: motif.width, height: motif.height }, geometry = placementGeometry(area, art, placement);
  assert.ok(Math.abs(geometry.height - pct(box.height)) < 1e-9, `${label}: motif keeps its aspect ratio, not stretched`);
  const raster = printRaster(area, art, placement), tolerance = Math.max(mockup.printWidth / area.widthPx, mockup.printHeight / area.heightPx) + 1e-6;
  const topLeft = printPixelInPhoto(area, mockup, raster.left, raster.top);
  const bottomRight = printPixelInPhoto(area, mockup, raster.left + raster.width, raster.top + raster.height);
  const shown = { left: mockup.left + pct(box.left) * mockup.printWidth, top: mockup.top + pct(box.top) * mockup.printHeight,
    right: mockup.left + (pct(box.left) + pct(box.width)) * mockup.printWidth, bottom: mockup.top + (pct(box.top) + pct(box.height)) * mockup.printHeight };
  for (const [edge, server] of [["left", topLeft.x], ["top", topLeft.y], ["right", bottomRight.x], ["bottom", bottomRight.y]])
    assert.ok(Math.abs(shown[edge] - server) <= tolerance, `${label}: ${edge} edge ${shown[edge].toFixed(2)} px in the editor, ${server.toFixed(2)} px in the print file`);
  return { placement, style: `${box.left}|${box.top}|${box.width}|${box.height}` };
}
function assertSamePlacement(actual, expected, label) {
  for (const key of ["x", "y", "scale"]) assert.ok(Math.abs(actual[key] - expected[key]) < 1e-9, `${label}: ${key} ${actual[key]} statt ${expected[key]}`);
}
const sizeSelect = ui => [...ui.container.querySelectorAll(".cappatex-variant-fields select")][1];
const colourSelect = ui => [...ui.container.querySelectorAll(".cappatex-variant-fields select")][0];
const notice = ui => ui.container.querySelector(".cappatex-area-notice")?.textContent || "";
const quality = ui => ui.container.querySelector(".cappatex-quality");

test("editor box equals the server print raster on the calibrated photo for front and back, size S and L", async () => {
  const fixture = studio({ ids: ["bella-3480-tde-front", "gildan-64000-opt-front"], profileId: "bella-3480-tde-front",
    variant: variant => variant.color === "White" && variant.size === "S" });
  const ui = await mount(CappatexDesigner, {}, fixture), motif = MOTIFS[LANDSCAPE];
  const large = fixture.product.variants.find(variant => variant.color === "White" && variant.size === "L");
  try {
    await loadImages(ui, fixture.variant);
    const frontStart = assertEditorMatchesServer(ui, fixture.variant, motif, "front S start");
    assert.deepEqual(frontStart.placement, initialPlacement(fixture.variant.area, motif), "the motif starts fitted and centred");
    const area = ui.container.querySelector(".cappatex-verified-area.is-editable");
    for (let i = 0; i < 4; i++) await ui.key(area, "ArrowLeft");
    for (let i = 0; i < 2; i++) await ui.key(area, "ArrowUp");
    const frontMoved = assertEditorMatchesServer(ui, fixture.variant, motif, "front S moved");
    assert.ok(frontMoved.placement.x < frontStart.placement.x && frontMoved.placement.y < frontStart.placement.y, "left and up stay left and up");
    assert.match(ui.text(), /Druckfläche vorne, Grösse S: 20 × 24\.6 cm\.\s+Das Foto zeigt Grösse L\./);
    assert.match(quality(ui).textContent, /Motiv \d+(\.\d)? × \d+(\.\d)? cm$/);

    await ui.click(ui.button("Rückseite"));
    await loadImages(ui, { mockup: fixture.variant.back.mockup });
    const back = assertEditorMatchesServer(ui, fixture.variant.back, motif, "back S");
    assert.deepEqual(back.placement, initialPlacement(fixture.variant.back.area, motif), "the back gets its own fitted placement");
    assert.match(ui.text(), /Druckfläche hinten, Grösse S: 14 × 17\.5 cm/);
    for (let i = 0; i < 3; i++) await ui.key(ui.container.querySelector(".cappatex-verified-area.is-editable"), "ArrowDown");
    const backMoved = assertEditorMatchesServer(ui, fixture.variant.back, motif, "back S moved");

    await ui.change(sizeSelect(ui), large.shopifyVariantId);
    await loadImages(ui, { mockup: large.back.mockup });
    const backLarge = assertEditorMatchesServer(ui, large.back, motif, "back L");
    // Printify scales the area per size; x, y and scale stay, the box height follows the area's own aspect.
    assertSamePlacement(backLarge.placement, backMoved.placement, "a size change keeps the relative placement of the same side");
    assert.match(notice(ui), /In Grösse L ist die Druckfläche anders\. Bitte prüfe die Position/);
    assert.equal(ui.container.querySelector(".cappatex-area-notice").getAttribute("role"), "status", "an information, not an error");

    await ui.click(ui.button("Vorderseite"));
    await loadImages(ui, large);
    const frontLarge = assertEditorMatchesServer(ui, large, motif, "front L");
    assertSamePlacement(frontLarge.placement, frontMoved.placement, "the front keeps its own placement through side and size changes");
    assert.deepEqual(fixture.unexpected, []);
    assert.ok(fixture.calls.every(([, method]) => method === "GET"));
  } finally { await ui.close(); }
});

test("a variant without a checked back opens the front with a fresh front placement, never the back placement", async () => {
  const fixture = studio({ ids: ["bella-3480-tde-front"], profileId: "bella-3480-tde-front", query: "&side=back",
    variant: variant => variant.color === "White" && variant.size === "S", withoutBack: variant => variant.color === "Black" });
  const ui = await mount(CappatexDesigner, {}, fixture), motif = MOTIFS[LANDSCAPE];
  const black = fixture.product.variants.find(variant => variant.color === "Black");
  try {
    await until(() => assert.equal(ui.button("Rückseite")?.getAttribute("aria-pressed"), "true"));
    await loadImages(ui, { mockup: fixture.variant.back.mockup });
    const area = ui.container.querySelector(".cappatex-verified-area.is-editable");
    for (let i = 0; i < 6; i++) await ui.key(area, "ArrowUp", { shiftKey: true });
    for (let i = 0; i < 6; i++) await ui.key(area, "ArrowLeft", { shiftKey: true });
    const back = assertEditorMatchesServer(ui, fixture.variant.back, motif, "back before");
    assert.ok(back.placement.x < .45 && back.placement.y < .45);

    await ui.change(colourSelect(ui), "Black");
    await until(() => assert.equal(ui.button("Rückseite"), undefined, "no back button without a checked back"));
    assert.equal(ui.container.querySelector(".cappatex-print-sides"), null, "one side leaves nothing to choose");
    await loadImages(ui, black);
    const front = assertEditorMatchesServer(ui, black, motif, "front after");
    assert.deepEqual(front.placement, initialPlacement(black.area, motif), "fitted and centred on the front area");
    assert.notDeepEqual(front.placement, back.placement);
    assert.match(notice(ui), /Diese Auswahl wird nur vorne bedruckt/);
    assert.equal(ui.container.querySelector(".cappatex-error[role=alert]"), null, "the switch is no error");
  } finally { await ui.close(); }
});

test("S → L with a small image warns about dpi, blocks capture and «Passend einfügen» makes it printable", async () => {
  const fixture = studio({ ids: ["gildan-64000-opt-front"], profileId: "gildan-64000-opt-front", designId: SMALL,
    variant: variant => variant.color === "White" && variant.size === "S" });
  const ui = await mount(CappatexDesigner, {}, fixture), motif = MOTIFS[SMALL];
  const large = fixture.product.variants.find(variant => variant.color === "White" && variant.size === "L");
  try {
    await loadImages(ui, fixture.variant, motif);
    assertEditorMatchesServer(ui, fixture.variant, motif, "S");
    assert.ok(quality(ui).classList.contains("cappatex-quality-ok"));
    assert.equal(ui.button("Vorderseite übernehmen").disabled, false);

    await ui.change(sizeSelect(ui), large.shopifyVariantId);
    await loadImages(ui, large, motif);
    assert.ok(quality(ui).classList.contains("cappatex-error"));
    assert.match(quality(ui).textContent, /Zu wenig Auflösung: 2\d\d dpi/);
    assert.match(quality(ui).textContent, /Mindestens 300 dpi nötig: Motiv verkleinern\./);
    assert.match(notice(ui), /In Grösse L ist die Druckfläche anders/);
    assert.equal(ui.button("Vorderseite übernehmen").disabled, true, "an unprintable placement cannot be captured");

    await ui.click(ui.container.querySelector(".cappatex-quality-fix button"));
    assert.ok(quality(ui).classList.contains("cappatex-quality-ok"));
    const fitted = assertEditorMatchesServer(ui, large, motif, "L fitted");
    assert.deepEqual(fitted.placement, initialPlacement(large.area, motif));
    assert.ok(placementGeometry(large.area, motif, fitted.placement).dpi >= 300);
    assert.equal(ui.button("Vorderseite übernehmen").disabled, false);
    assert.equal(ui.container.querySelector(".cappatex-area-notice"), null, "the notice closes after an explicit fix");
  } finally { await ui.close(); }
});

test("product switch fits the motif to the new print area, says so, and restores the earlier product exactly", async () => {
  const fixture = studio({ ids: ["gildan-64000-opt-front", "bella-3480-tde-front", "gildan-2400-opt-front", "poster-eu-opt-front"],
    profileId: "gildan-64000-opt-front", variant: variant => variant.color === "White" && variant.size === "L" });
  const ui = await mount(CappatexDesigner, {}, fixture), motif = MOTIFS[LANDSCAPE];
  const card = id => [...ui.container.querySelectorAll(".cappatex-product-card")].find(element => element.textContent.includes(customerProductName(fixture.products.find(p => p.id === id).name)));
  try {
    await loadImages(ui, fixture.variant);
    const area = ui.container.querySelector(".cappatex-verified-area.is-editable");
    for (let i = 0; i < 3; i++) await ui.key(area, "ArrowUp", { shiftKey: true });
    await ui.key(area, "-");
    const tshirt = assertEditorMatchesServer(ui, fixture.variant, motif, "T-shirt moved");

    await ui.click(card("bella-3480-tde-front"));
    const tank = fixture.products.find(p => p.id === "bella-3480-tde-front").variants[0];
    await loadImages(ui, tank);
    const fitted = assertEditorMatchesServer(ui, tank, motif, "tank top");
    assert.deepEqual(fitted.placement, initialPlacement(tank.area, motif), "another print area gets a fitted, centred motif");
    assert.match(notice(ui), /Dein Motiv wurde passend auf Unisex Tanktop eingefügt\./);

    const poster = fixture.products.find(p => p.id === "poster-eu-opt-front");
    await ui.click(card("poster-eu-opt-front"));
    await loadImages(ui, poster.variants[0]);
    assertEditorMatchesServer(ui, poster.variants[0], motif, "poster");
    assert.match(ui.container.querySelector(".cappatex-variant-fields label").textContent, /^Papier/);

    await ui.click(card("gildan-64000-opt-front"));
    await loadImages(ui, fixture.variant);
    const back = assertEditorMatchesServer(ui, fixture.variant, motif, "T-shirt again");
    assert.equal(back.style, tshirt.style, "returning restores the exact earlier placement");
    assert.equal(ui.container.querySelector(".cappatex-area-notice"), null, "a remembered placement needs no fit notice");
  } finally { await ui.close(); }
});

test("product picker groups only delivered products and separates «gestaltbar» from «bestellbar»", async () => {
  const fixture = studio({ ids: ["gildan-64000-opt-front", "bella-3480-tde-front", "gildan-2400-opt-front", "poster-eu-opt-front"],
    profileId: "gildan-64000-opt-front" });
  const ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.equal(ui.container.querySelectorAll(".cappatex-product-card").length, 4));
    const filters = [...ui.container.querySelectorAll(".cappatex-product-filter button")].map(button => button.textContent.replace(/\s+/g, " ").trim());
    assert.deepEqual(filters, ["Alle 4", "Langarmshirts 1", "T-Shirts 1", "Tanktops 1", "Poster 1"]);
    for (const element of ui.container.querySelectorAll(".cappatex-product-card")) {
      const badges = [...element.querySelectorAll(".cappatex-product-badges span")].map(badge => [badge.textContent, badge.getAttribute("data-state")]);
      assert.deepEqual(badges, [["Noch nicht bestellbar", "no"]], "no sales approval is implied by a design preview");
    }
    const tank = [...ui.container.querySelectorAll(".cappatex-product-card")].find(element => element.getAttribute("data-group") === "tanktop");
    assert.match(tank.querySelector(".cappatex-product-card-range").textContent, /Farben · S–2XL · Vorder- & Rückseite/);
    const poster = [...ui.container.querySelectorAll(".cappatex-product-card")].find(element => element.getAttribute("data-group") === "poster");
    assert.match(poster.querySelector(".cappatex-product-card-range").textContent, /Papier.* · \d Formate · Vorderseite/);
    await ui.click(ui.button(/^Poster/));
    assert.deepEqual([...ui.container.querySelectorAll(".cappatex-product-card")].map(element => element.getAttribute("data-group")), ["poster"]);
    await ui.click(ui.button(/^Alle/));
    assert.equal(ui.container.querySelectorAll(".cappatex-product-card").length, 4);
  } finally { await ui.close(); }
});

test("worn and side photos are an extra view without motif; placing stays on the measured photo", async () => {
  const fixture = studio({ ids: ["gildan-64000-opt-front"], profileId: "gildan-64000-opt-front" });
  const ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await loadImages(ui, fixture.variant);
    await ui.click(ui.button("Weitere Fotos"));
    const figure = ui.container.querySelector(".cappatex-provider-photo");
    assert.ok(figure);
    assert.equal(figure.querySelector(".cappatex-photo-badge").textContent, "Ohne Motiv");
    assert.match(figure.querySelector("figcaption").textContent, /unbedruckt\. Dein Motiv siehst du unter «Dein Design»/);
    assert.equal(figure.querySelector('[alt="Dein unverändertes Motiv in der Druckfläche"]'), null, "the motif is never stretched onto an unmeasured photo");
    assert.equal(ui.button("Vorderseite übernehmen").disabled, true, "no capture from an extra photo");
    await ui.click(ui.button("Dein Design"));
    assert.equal(ui.container.querySelector(".cappatex-provider-photo"), null);
    assert.equal(ui.button("Vorderseite übernehmen").disabled, false);
  } finally { await ui.close(); }
});

test("reloading the tab restores side, captures and the exact placement; a broken image keeps the motif", async () => {
  const storage = new MemoryStorage();
  const fixture = studio({ ids: ["bella-3480-tde-front"], profileId: "bella-3480-tde-front", variant: variant => variant.color === "White" && variant.size === "M" });
  const motif = MOTIFS[LANDSCAPE];
  let ui = await mount(CappatexDesigner, {}, { ...fixture, storage });
  let front, back;
  try {
    await loadImages(ui, fixture.variant);
    const area = () => ui.container.querySelector(".cappatex-verified-area.is-editable");
    for (let i = 0; i < 7; i++) await ui.key(area(), "ArrowRight");
    front = assertEditorMatchesServer(ui, fixture.variant, motif, "front before reload");
    await ui.click(ui.button("Vorderseite übernehmen"));
    await ui.click(ui.button("Rückseite"));
    await loadImages(ui, { mockup: fixture.variant.back.mockup });
    for (let i = 0; i < 4; i++) await ui.key(area(), "ArrowDown");
    back = assertEditorMatchesServer(ui, fixture.variant.back, motif, "back before reload");
    await ui.click(ui.button("Rückseite übernehmen"));
  } finally { await ui.close(); }

  ui = await mount(CappatexDesigner, {}, { ...fixture, url: window.location.href, storage });
  try {
    await until(() => assert.equal(ui.button("Rückseite")?.getAttribute("aria-pressed"), "true"));
    await loadImages(ui, { mockup: fixture.variant.back.mockup });
    assert.equal(assertEditorMatchesServer(ui, fixture.variant.back, motif, "back after reload").style, back.style);
    assert.equal(ui.container.querySelectorAll('.cappatex-side-status li[data-state="captured"]').length, 2);
    await ui.click(ui.button("Vorderseite"));
    await loadImages(ui, fixture.variant);
    assert.equal(assertEditorMatchesServer(ui, fixture.variant, motif, "front after reload").style, front.style);

    // A broken motif image blocks capture with an explanation; the motif and placement stay.
    await ui.image(motifImage(ui), 0, 0, "error");
    assert.match(ui.text(), /Das Motiv konnte nicht geladen werden/);
    assert.equal(ui.button(/^Vorderseite (erneut )?übernehmen$/).disabled, true);
    assert.equal(assertEditorMatchesServer(ui, fixture.variant, motif, "front after image error").style, front.style);
    await ui.image(motifImage(ui), motif.previewWidth, motif.previewHeight);
    assert.doesNotMatch(ui.text(), /Das Motiv konnte nicht geladen werden/);
    // A missing product photo never falls back to another photo.
    await ui.image(blankImage(ui), 0, 0, "error");
    assert.match(ui.text(), /Die Produktansicht konnte nicht geladen werden/);
    assert.equal(ui.button(/^Vorderseite (erneut )?übernehmen$/).disabled, true);
    assert.equal(blankImage(ui).getAttribute("src"), blankImage(ui).getAttribute("src").startsWith("/cappatex/mockups/") ? blankImage(ui).getAttribute("src") : null,
      "only the verified local reference photo is used");
  } finally { await ui.close(); }
});

test("resuming a saved preparation as a copy shows the saved placement on the saved side", async () => {
  const CPP = `CPP-${"c".repeat(32)}`, profile = CAPPATEX_DESIGN_PROFILES.find(item => item.id === "bella-3480-tde-front");
  const variant = profile.variants.find(item => item.color === "White" && item.size === "L");
  const backVariant = profile.backVariants.find(item => item.printifyVariantId === variant.printifyVariantId);
  const placements = { front: { x: .38, y: .41, scale: .3 }, back: { x: .62, y: .58, scale: .25 } };
  const sides = Object.entries(placements).map(([position, placement]) => {
    const side = position === "front" ? variant : backVariant, art = { width: 2400, height: 1600 }, raster = printRaster(side.area, art, placement);
    return { position, designId: LANDSCAPE, source: "upload", artwork: { key: "private/original.png", sha256: "a".repeat(64), ...art },
      area: structuredClone(side.area), mockup: structuredClone(side.mockup), placement,
      file: { key: `private/${position}.png`, sha256: "b".repeat(64), width: side.area.widthPx, height: side.area.heightPx },
      raster: { left: raster.left, top: raster.top, width: raster.width, height: raster.height }, dpi: raster.dpi };
  });
  const saved = preparationSummary({ schemaVersion: 2, rendererVersion: "rgba-area-v1", id: CPP, createdAt: 1792240000000,
    profileId: profile.id, profileVersion: profile.version, name: profile.name, shopId: profile.shopId,
    printifyProductId: profile.printifyProductId, blueprintId: profile.blueprintId, providerId: profile.providerId,
    variant: Object.fromEntries(["shopifyVariantId", "printifyVariantId", "sku", "color", "size"].map(key => [key, variant[key]])),
    quantity: 1, country: "CH", sides }, false);
  const fixture = studio({ ids: ["bella-3480-tde-front"], profileId: "bella-3480-tde-front", query: `&preparationId=${CPP}&resume=1`,
    variant: item => item.shopifyVariantId === variant.shopifyVariantId,
    extra: url => url === `/api/cappatex/preparations/${CPP}` ? json(saved) : null });
  const ui = await mount(CappatexDesigner, {}, fixture), motif = MOTIFS[LANDSCAPE];
  const catalogVariant = fixture.product.variants.find(item => item.shopifyVariantId === variant.shopifyVariantId);
  try {
    await until(() => assert.match(ui.text(), /bearbeitest eine Kopie/));
    await loadImages(ui, catalogVariant);
    const front = assertEditorMatchesServer(ui, catalogVariant, motif, "resumed front");
    assert.equal(front.style, Object.values(motifBoxStyle(variant.area, motif, placements.front)).join("|"));
    await ui.click(ui.button("Rückseite"));
    await loadImages(ui, { mockup: catalogVariant.back.mockup });
    const back = assertEditorMatchesServer(ui, catalogVariant.back, motif, "resumed back");
    assert.equal(back.style, Object.values(motifBoxStyle(backVariant.area, motif, placements.back)).join("|"));
    assert.deepEqual(fixture.unexpected, []);
    assert.ok(fixture.calls.every(([, method]) => method === "GET"), "resuming reads only");
  } finally { await ui.close(); }
});

test("one print side: «Weiter» takes the shown design over by itself; an extra photo or an unprintable placement never does", async () => {
  const fixture = studio({ ids: ["gildan-64000-opt-front"], profileId: "gildan-64000-opt-front", designId: SMALL,
    variant: variant => variant.color === "White" && variant.size === "S" });
  const ui = await mount(CappatexDesigner, {}, fixture), motif = MOTIFS[SMALL];
  const large = fixture.product.variants.find(variant => variant.color === "White" && variant.size === "L");
  const next = () => ui.click(ui.container.querySelector(".cappatex-stage-actions .button.primary"));
  const stage = () => ui.container.querySelector("#studio").getAttribute("data-stage");
  const card = () => ui.container.querySelector(".cappatex-preparation-main .cappatex-preparation-sides > article").getAttribute("data-state");
  const back = () => ui.click(ui.container.querySelectorAll(".cappatex-flow-steps button")[1]);
  try {
    await loadImages(ui, fixture.variant, motif);
    await ui.click(ui.button("Weitere Fotos"));
    await next();
    assert.equal(stage(), "2", "the design is shown first"); assert.equal(card(), "empty");
    assert.equal(ui.container.querySelector(".cappatex-provider-photo"), null);
    await loadImages(ui, fixture.variant, motif);
    await next();
    assert.equal(stage(), "3"); assert.equal(card(), "captured");
    assert.equal(ui.button("Vorderseite übernehmen"), undefined, "nothing left to take over");
    await back();
    await ui.change(sizeSelect(ui), large.shopifyVariantId);
    await loadImages(ui, large, motif);
    await next();
    assert.equal(stage(), "3"); assert.equal(card(), "empty", "too little resolution is never taken over");
    assert.match(ui.container.querySelector(".cappatex-preparation-main").textContent, /prüfe zuerst Position und Grösse/);
  } finally { await ui.close(); }
});

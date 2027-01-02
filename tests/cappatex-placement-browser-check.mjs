// Optional local browser acceptance (not part of `pnpm check`):
//   1. node_modules/.bin/vinext build
//   2. WRANGLER_SEND_METRICS=false node_modules/.bin/wrangler dev -c dist/server/wrangler.json --local --port 4173 --ip 127.0.0.1 --var CAPPATEX_FULL_RANGE_ENABLED:true
//   3. node tests/cappatex-placement-browser-check.mjs
//      Other registry profiles as marked test data (never a customer selection or approval):
//      PRIMARY_PROFILE=<profile with back> SWITCH_PROFILE=<profile> node tests/cappatex-placement-browser-check.mjs
// Compares the asymmetric test marks in the real browser (editor, stage-3 draft card and
// saved print-file proof) with the real server print file for the same placement.
// Every API answer is a synthetic route stub: no account, provider, payment, AI or order.
// Screenshots and the JSON/Markdown report go to outputs/ (ignored by Git).
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import { decode, encode } from "fast-png";

registerHooks({ resolve(specifier, context, next) {
  if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const candidate = new URL(`${specifier}.ts`, context.parentURL);
    if (existsSync(candidate)) return next(candidate.href, context);
  }
  return next(specifier, context);
} });
const { chromium } = createRequire(import.meta.url)("playwright");
const { CAPPATEX_DESIGN_PROFILES } = await import("../app/cappatex-design-profiles.ts");
const { renderPrintFile } = await import("../app/cappatex-print-file.ts");
const { printFileProof } = await import("../app/cappatex-print-proof.ts");
const { printRaster } = await import("../app/cappatex-print-raster.ts");
const { placementGeometry } = await import("../app/cappatex-print-profile.ts");
const { preparationSummary } = await import("../app/cappatex-preparation.ts");
const { printPixelInPhoto } = await import("../app/cappatex-placement-view.ts");

const BASE = process.env.BASE_URL || "http://127.0.0.1:4173";
const PRIMARY = process.env.PRIMARY_PROFILE || "bella-3480-tde-front", SWITCH = process.env.SWITCH_PROFILE || "gildan-64000-opt-front";
const TEST_DATA = Boolean(process.env.PRIMARY_PROFILE || process.env.SWITCH_PROFILE);
const OUT = new URL(`../outputs/produktstart-${process.env.RUN_DATE || "2026-12-10"}/${TEST_DATA ? `testdaten-${PRIMARY}/` : ""}`, import.meta.url);
mkdirSync(OUT, { recursive: true });

// «Farbecke»-motif on an integer grid of 50, so preview (÷4) and original share exact mark positions.
const COLOURS = { red: [228, 32, 40, 255], green: [24, 168, 64, 255], blue: [32, 64, 224, 255], orange: [255, 120, 0, 128] };
const RECTS = [["red", [2, 2, 13, 13]], ["green", [40, 3, 47, 10]], ["blue", [3, 40, 10, 47]], ["orange", [31, 22, 38, 29]]];
const MEASURED = ["red", "green", "blue"];
function motifPng(width, height) {
  const data = new Uint8Array(width * height * 4);
  for (const [colour, [x0, y0, x1, y1]] of RECTS)
    for (let y = Math.round(y0 * height / 50); y < Math.round(y1 * height / 50); y++)
      for (let x = Math.round(x0 * width / 50); x < Math.round(x1 * width / 50); x++) data.set(COLOURS[colour], (y * width + x) * 4);
  return encode({ width, height, data, channels: 4, depth: 8 });
}
const markUv = colour => { const [x0, y0, x1, y1] = RECTS.find(([name]) => name === colour)[1]; return { u: (x0 + x1) / 100, v: (y0 + y1) / 100 }; };
const DESIGN = "CPX-QUERFORMAT01", ORIGINAL = { width: 2400, height: 1600 };
const originalPng = motifPng(ORIGINAL.width, ORIGINAL.height), previewPng = motifPng(600, 400);
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const grey = encode({ width: 400, height: 400, channels: 4, depth: 8, data: new Uint8Array(400 * 400 * 4).fill(214) });

function catalog(ids) {
  return ids.map(id => CAPPATEX_DESIGN_PROFILES.find(profile => profile.id === id)).map(profile => ({
    id: profile.id, name: profile.name, kind: profile.kind, profileVersion: profile.version, purchaseReady: false,
    blockedReason: "Synthetischer Browsertest · keine Verkaufsfreigabe", mockupReferenceSize: profile.mockupReferenceSize,
    optionLabel: profile.optionKey === "paper" ? "Papier" : "Farbe",
    variants: profile.variants.map(variant => {
      const back = profile.backVariants?.find(item => item.shopifyVariantId === variant.shopifyVariantId);
      return { ...structuredClone(variant), available: true, price: null, title: `${variant.color} / ${variant.size}`,
        photos: [{ url: "https://images.printify.com/synthetic-worn.png?camera_label=person-1-front", label: "Getragen · vorne" }],
        ...(back ? { back: { area: structuredClone(back.area), mockup: structuredClone(back.mockup) } } : {}) };
    }),
  }));
}
const PRODUCTS = catalog([...new Set([PRIMARY, SWITCH, "bella-3480-tde-front", "gildan-64000-opt-front", "gildan-2400-opt-front", "poster-eu-opt-front"])]);
const proofs = new Map(), summaries = new Map(), unstubbed = new Set(), blockedExternal = new Set();
let saves = 0;

async function stub(route) {
  const request = route.request(), url = new URL(request.url());
  const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  if (url.hostname === "images.printify.com") return route.fulfill({ status: 200, contentType: "image/png", body: Buffer.from(grey) });
  if (url.origin !== new URL(BASE).origin) { blockedExternal.add(url.origin); return route.abort(); }
  if (!url.pathname.startsWith("/api/")) return route.continue();
  if (url.pathname === "/api/account") return json({ account: { email: "pilot@example.test", cappatexGeneration: { enabled: false, pilotOwner: true },
    cappatexUpload: { enabled: false }, capabilities: { canDownloadHd: false } } });
  if (url.pathname === "/api/cappatex/catalog") return json({ products: PRODUCTS, message: "Synthetischer Browsertest mit registrierter Geometrie." });
  if (url.pathname === `/api/cappatex/designs/${DESIGN}`) return json({ designId: DESIGN, ...ORIGINAL, previewWidth: 600, previewHeight: 400,
    previewUrl: `/api/cappatex/artwork/${DESIGN}`, source: "upload", canDownloadOriginal: false });
  if (url.pathname === `/api/cappatex/artwork/${DESIGN}`) return route.fulfill({ status: 200, contentType: "image/png", body: Buffer.from(previewPng) });
  if (url.pathname === "/api/cappatex/preparations" && request.method() === "POST") {
    const input = JSON.parse(request.postData() || "{}"), profile = CAPPATEX_DESIGN_PROFILES.find(item => item.id === input.profileId);
    const variant = profile.variants.find(item => item.shopifyVariantId === input.shopifyVariantId), id = `CPP-${String(++saves).padStart(32, "0")}`;
    const sides = [];
    for (const side of input.sides) {
      const target = side.position === "front" ? variant : profile.backVariants.find(item => item.printifyVariantId === variant.printifyVariantId);
      // The real server renderer and proof for exactly the submitted placement.
      const file = await renderPrintFile(originalPng, target.area, side.placement);
      proofs.set(`${id}:${side.position}`, (await printFileProof(file.bytes)).bytes);
      sides.push({ position: side.position, designId: side.designId, source: "upload",
        artwork: { key: "private/synthetic.png", sha256: sha(originalPng), ...ORIGINAL }, area: target.area, mockup: target.mockup,
        placement: side.placement, file: { key: `private/${side.position}.png`, sha256: sha(file.bytes), width: file.width, height: file.height },
        raster: file.raster, dpi: file.dpi });
    }
    const summary = preparationSummary({ schemaVersion: 2, rendererVersion: "rgba-area-v1", id, createdAt: Date.now(), profileId: profile.id,
      profileVersion: profile.version, name: profile.name, shopId: profile.shopId, printifyProductId: profile.printifyProductId,
      blueprintId: profile.blueprintId, providerId: profile.providerId,
      variant: Object.fromEntries(["shopifyVariantId", "printifyVariantId", "sku", "color", "size"].map(key => [key, variant[key]])),
      quantity: input.quantity, country: input.country, sides }, false);
    summaries.set(id, summary);
    return json(summary, 201);
  }
  const proof = url.pathname.match(/^\/api\/cappatex\/preparations\/(CPP-[a-f0-9]{32})$/);
  // Reopening the saved state (/cappatex/vorbereitung/<id>): the same summary, checkout stays disabled.
  if (proof && request.method() === "GET" && !url.search && summaries.has(proof[1])) return json(summaries.get(proof[1]));
  if (proof && proofs.has(`${proof[1]}:${url.searchParams.get("preview")}`))
    return route.fulfill({ status: 200, contentType: "image/png", body: Buffer.from(proofs.get(`${proof[1]}:${url.searchParams.get("preview")}`)) });
  unstubbed.add(`${request.method()} ${url.pathname}`);
  return json({ error: "Im Browsertest nicht nachgebildet." }, 404);
}

const results = [];
const record = entry => { results.push(entry); console.log(`${entry.ok ? "OK  " : "FAIL"} ${entry.viewport} ${entry.source} ${entry.side} ${entry.variant} ${entry.check} ${entry.detail}`); };
// Finds the colour marks inside a screenshot (device pixels) and returns CSS-pixel centroids.
function findMarks(png, scale, region) {
  const image = decode(png), sums = {};
  for (let y = Math.max(0, Math.floor(region.top * scale)); y < Math.min(image.height, Math.ceil(region.bottom * scale)); y++)
    for (let x = Math.max(0, Math.floor(region.left * scale)); x < Math.min(image.width, Math.ceil(region.right * scale)); x++) {
      const i = (y * image.width + x) * image.channels;
      const colour = MEASURED.find(name => [0, 1, 2].every(c => Math.abs(COLOURS[name][c] - image.data[i + c]) <= 36));
      if (!colour) continue;
      const sum = sums[colour] ||= { n: 0, x: 0, y: 0 };
      sum.n++; sum.x += x + .5; sum.y += y + .5;
    }
  return Object.fromEntries(Object.entries(sums).filter(([, sum]) => sum.n >= 4).map(([colour, sum]) => [colour, { x: sum.x / sum.n / scale, y: sum.y / sum.n / scale, n: sum.n }]));
}
const pct = value => Number.parseFloat(value) / 100;
const styleOf = text => Object.fromEntries((text || "").split(";").map(part => part.split(":").map(value => value.trim())).filter(([key]) => key));

// Compares the marks visible in `container` (photo element) with the server file for `placement`.
async function settleScroll(page) {
  // Waits until a (smooth) scroll triggered by the page itself has finished.
  await page.evaluate(() => new Promise(resolve => {
    let last = -1, stable = 0;
    const tick = () => { stable = window.scrollY === last ? stable + 1 : 0; last = window.scrollY; if (stable >= 5) resolve(); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }));
}
// The editor photo must already be visible after a change; it is checked, not scrolled into view.
async function photoVisible(page, meta) {
  await settleScroll(page);
  // The whole print area (with the motif) must be inside the window and nothing may lie over its corners or centre.
  const { ok, detail } = await page.evaluate(() => {
    const photo = document.querySelector(".cappatex-blank-photo"), area = photo?.querySelector(".cappatex-verified-area");
    if (!photo || !area) return { ok: false, detail: "Foto oder Druckfläche fehlt" };
    const r = area.getBoundingClientRect(), inside = r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
    const points = [[r.left + 2, r.top + 2], [r.right - 2, r.top + 2], [r.left + r.width / 2, r.top + r.height / 2], [r.left + 2, r.bottom - 2], [r.right - 2, r.bottom - 2]];
    const covered = points.filter(([x, y]) => { const hit = document.elementFromPoint(x, y); return !hit || !photo.contains(hit); }).length;
    return { ok: inside && covered === 0, detail: !inside ? `ausserhalb des Fensters (oben ${Math.round(r.top)}, unten ${Math.round(r.bottom)}, Fensterhöhe ${innerHeight})`
      : covered ? `${covered} von 5 Messpunkten verdeckt` : "vollständig sichtbar" };
  });
  record({ ...meta, check: "Druckfläche mit Motiv sichtbar (nicht verdeckt)", ok, detail });
}
async function compareMarks(page, { container, photo, motif, sideData, placement, scale, meta, scroll = true, save = "" }) {
  // Measure and capture the same viewport state: a full-viewport screenshot starts exactly at
  // viewport (0, 0), so fractional element positions cannot shift the comparison.
  const element = page.locator(container).first();
  // The site scrolls smoothly; jump instantly and wait until the layout is stable before measuring.
  if (scroll) await element.evaluate(node => node.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" }));
  else await settleScroll(page);
  const measure = () => element.evaluate((node, selectors) => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => {
    const rect = item => { const r = item.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; };
    resolve({ photo: rect(node.querySelector(selectors.photo)), motif: rect(node.querySelector(selectors.motif)), scrollY: window.scrollY });
  }))), { photo, motif });
  let box = await measure(), shot;
  for (let attempt = 0; attempt < 10; attempt++) {
    shot = await page.screenshot();
    const after = await measure();
    if (Math.abs(after.photo.top - box.photo.top) < .01 && Math.abs(after.photo.left - box.photo.left) < .01 && after.scrollY === box.scrollY) break;
    box = after;
  }
  const toLocal = (x, y) => ({ x, y });
  const region = { left: box.motif.left - 4, top: box.motif.top - 4, right: box.motif.left + box.motif.width + 4, bottom: box.motif.top + box.motif.height + 4 };
  const geometry = placementGeometry(sideData.area, ORIGINAL, placement);
  if (!geometry.ok) {
    record({ ...meta, check: "Platzierung druckbar", ok: false, detail: `${geometry.reason} x ${placement.x}, y ${placement.y}, Breite ${placement.scale}, ${geometry.dpi.toFixed(2)} dpi` });
    return {};
  }
  const marks = findMarks(shot, scale, region), { area, mockup } = sideData, raster = printRaster(area, ORIGINAL, placement);
  // The saved screenshot is the very window image the marks were measured on: what a customer sees at that moment.
  if (save) writeFileSync(new URL(save, OUT), shot);
  const photoScale = box.photo.width / mockup.width;
  for (const colour of MEASURED) {
    const { u, v } = markUv(colour), expectedPhoto = printPixelInPhoto(area, mockup, raster.left + u * raster.width, raster.top + v * raster.height);
    const expected = toLocal(box.photo.left + expectedPhoto.x * photoScale, box.photo.top + expectedPhoto.y * photoScale), found = marks[colour];
    const dx = found ? found.x - expected.x : NaN, dy = found ? found.y - expected.y : NaN, deviation = Math.hypot(dx, dy);
    record({ ...meta, check: `Markierung ${colour}`, referenceSize: meta.referenceSize || "–", displayPxPerPhotoPx: +photoScale.toFixed(3), ok: Number.isFinite(deviation) && deviation <= meta.tolerance,
      deviationCss: Number.isFinite(deviation) ? +deviation.toFixed(2) : null, deviationPhotoPx: Number.isFinite(deviation) ? +(deviation / photoScale).toFixed(2) : null,
      dx: Number.isFinite(dx) ? +dx.toFixed(2) : null, dy: Number.isFinite(dy) ? +dy.toFixed(2) : null,
      detail: found ? `Abweichung ${deviation.toFixed(2)} CSS-px (x ${dx.toFixed(2)}, y ${dy.toFixed(2)}; ${(deviation / photoScale).toFixed(2)} Foto-px), Toleranz ${meta.tolerance}` : "Markierung nicht gefunden" });
  }
  return marks;
}
async function editorPlacement(page) {
  // Chrome serialises inline style values with six significant digits, so the style alone can sit a hair beyond
  // the resolution limit. The design URL (history.replaceState by the designer) keeps the exact placement of the
  // current side; the style only confirms that the URL is current.
  const style = styleOf(await page.locator('[alt="Dein unverändertes Motiv in der Druckfläche"]').getAttribute("style"));
  const shown = { x: pct(style.left) + pct(style.width) / 2, y: pct(style.top) + pct(style.height) / 2, scale: pct(style.width) };
  await page.waitForFunction(expected => {
    const params = new URL(location.href).searchParams;
    return Object.entries(expected).every(([key, value]) => params.has(key) && Math.abs(Number(params.get(key)) - value) < 1e-5);
  }, shown, { timeout: 10_000 });
  const params = new URL(page.url()).searchParams;
  return { x: Number(params.get("x")), y: Number(params.get("y")), scale: Number(params.get("scale")) };
}
async function waitForEditor(page) {
  await page.waitForFunction(() => {
    const blank = document.querySelector(".cappatex-blank-image"), motif = document.querySelector('[alt="Dein unverändertes Motiv in der Druckfläche"]');
    return blank?.complete && blank.naturalWidth > 0 && motif && getComputedStyle(motif).opacity === "1";
  }, null, { timeout: 30_000 });
}
async function noOverflow(page, meta) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
  record({ ...meta, check: "Kein horizontales Scrollen", ok: scrollWidth <= innerWidth + 1, detail: `scrollWidth ${scrollWidth} / Viewport ${innerWidth}` });
}

const VIEWPORTS = [{ name: "320", width: 320, height: 720 }, { name: "390", width: 390, height: 844 }, { name: "desktop", width: 1440, height: 900 }];
// Primary product: a variant with front and back in the photo reference size, preferably White.
const tank = PRODUCTS.find(product => product.id === PRIMARY), withBack = tank.variants.filter(variant => variant.back);
const tankL = withBack.find(variant => variant.color === "White" && variant.size === (tank.mockupReferenceSize || "L"))
  || withBack.find(variant => variant.size === (tank.mockupReferenceSize || "L")) || withBack[0];
if (!tankL) throw new Error(`${PRIMARY} has no variant with a back`);
const tshirt = PRODUCTS.find(product => product.id === SWITCH), primaryLabel = `${tankL.color}/${tankL.size}`;
const browser = await chromium.launch();
try {
  for (const viewport of VIEWPORTS) {
    const scale = 2, context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: scale, locale: "de-CH" });
    const page = await context.newPage(), errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await context.route("**/*", stub);
    const base = { viewport: viewport.name, product: tank.name, referenceSize: tank.mockupReferenceSize || "–" };
    await page.goto(`${BASE}/cappatex?designId=${DESIGN}&profileId=${tank.id}&variantId=${encodeURIComponent(tankL.shopifyVariantId)}#studio`, { waitUntil: "domcontentloaded" });
    await waitForEditor(page);
    await noOverflow(page, { ...base, source: "Editor", side: "Vorderseite", variant: primaryLabel });

    // Front: asymmetric position, compared with the server raster in the real browser.
    await page.locator(".cappatex-verified-area.is-editable").focus();
    for (const key of ["ArrowLeft", "ArrowLeft", "ArrowLeft", "ArrowLeft", "ArrowUp", "ArrowUp", "-", "-"]) await page.keyboard.press(key);
    const front = await editorPlacement(page);
    if (!placementGeometry(tankL.area, ORIGINAL, front).ok) throw new Error("Test placement is not printable");
    await photoVisible(page, { ...base, source: "Editor", side: "Vorderseite", variant: primaryLabel });
    await compareMarks(page, { container: ".cappatex-blank-photo", photo: ".cappatex-blank-image", motif: '[alt="Dein unverändertes Motiv in der Druckfläche"]', scroll: false,
      sideData: tankL, placement: front, scale, save: `editor-${viewport.name}-vorderseite.png`,
      meta: { ...base, source: "Editor (Browser) ↔ Server-Druckdatei", side: "Vorderseite", variant: primaryLabel, tolerance: 1 } });
    await page.getByRole("button", { name: "Vorderseite übernehmen" }).click();

    // Back: own print area and photo, its own placement.
    await page.getByRole("button", { name: "Rückseite", exact: true }).click();
    await waitForEditor(page);
    await page.locator(".cappatex-verified-area.is-editable").focus();
    for (const key of ["ArrowRight", "ArrowRight", "ArrowRight", "ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown"]) await page.keyboard.press(key);
    const back = await editorPlacement(page);
    await photoVisible(page, { ...base, source: "Editor nach Seitenwechsel", side: "Rückseite", variant: primaryLabel });
    await compareMarks(page, { container: ".cappatex-blank-photo", photo: ".cappatex-blank-image", motif: '[alt="Dein unverändertes Motiv in der Druckfläche"]', scroll: false,
      sideData: tankL.back, placement: back, scale, save: `editor-${viewport.name}-rueckseite.png`,
      meta: { ...base, source: "Editor (Browser) ↔ Server-Druckdatei", side: "Rückseite", variant: primaryLabel, tolerance: 1 } });
    await page.getByRole("button", { name: "Rückseite übernehmen" }).click();

    // Stage 3: draft cards (same projection) and the saved server proof.
    await page.getByRole("button", { name: "Weiter →" }).click();
    for (const [side, placement, sideData] of [["Vorderseite", front, tankL], ["Rückseite", back, tankL.back]]) {
      const figure = `figure:has(img[alt="Gespeichertes Motiv für die ${side}"])`;
      await page.waitForFunction(selector => { const img = document.querySelector(selector); return img && getComputedStyle(img).visibility === "visible"; },
        `${figure} img[alt="Gespeichertes Motiv für die ${side}"]`, { timeout: 30_000 });
      await page.locator(figure).scrollIntoViewIfNeeded();
      await compareMarks(page, { container: `${figure} .cappatex-preparation-photo`, photo: `img[alt="Blanko-Produkt – ${side}"]`, motif: `img[alt="Gespeichertes Motiv für die ${side}"]`,
        sideData, placement, scale, meta: { ...base, source: "Stufe 3 Entwurfskarte ↔ Server-Druckdatei", side, variant: primaryLabel, tolerance: 1 } });
    }
    await page.getByRole("button", { name: "Weiter zur Bestellung" }).click();
    // A confirmed save opens the order page by itself; it shows the server proof of both sides.
    await page.waitForURL(/\/cappatex\/vorbereitung\/CPP-/);
    const orderUrl = page.url();
    for (const [side, placement, sideData] of [["Vorderseite", front, tankL], ["Rückseite", back, tankL.back]]) {
      const proofSelector = `img[alt="Gespeicherte Druckdatei für die ${side}"]`, figure = `figure:has(${proofSelector})`;
      await page.waitForFunction(selector => { const img = document.querySelector(selector); return img && getComputedStyle(img).visibility === "visible"; },
        proofSelector, { timeout: 30_000 });
      await page.locator(figure).scrollIntoViewIfNeeded();
      await compareMarks(page, { container: `${figure} .cappatex-preparation-photo`, photo: `img[alt="Blanko-Produkt – ${side}"]`, motif: proofSelector,
        sideData, placement, scale, save: `stufe3-${viewport.name}-${side === "Vorderseite" ? "vorderseite" : "rueckseite"}-gespeichert.png`,
        meta: { ...base, source: "Bestellseite nach dem Speichern (Server-Proof)", side, variant: primaryLabel, tolerance: 1.5 } });
    }
    await noOverflow(page, { ...base, source: "Bestellseite", side: "beide", variant: primaryLabel });

    // Reopen: the saved state on its own page (as from «Meine Gestaltungen»), compared with the same server files.
    const review = await context.newPage();
    review.on("pageerror", error => errors.push(`Wiederöffnen: ${error.message}`));
    await review.goto(orderUrl, { waitUntil: "domcontentloaded" });
    for (const [side, placement, sideData] of [["Vorderseite", front, tankL], ["Rückseite", back, tankL.back]]) {
      const proofSelector = `img[alt="Gespeicherte Druckdatei für die ${side}"]`, figure = `figure:has(${proofSelector})`;
      await review.waitForFunction(selector => { const img = document.querySelector(selector); return img && getComputedStyle(img).visibility === "visible"; },
        proofSelector, { timeout: 30_000 });
      await compareMarks(review, { container: `${figure} .cappatex-preparation-photo`, photo: `img[alt="Blanko-Produkt – ${side}"]`, motif: proofSelector,
        sideData, placement, scale, save: `wiederoeffnen-${viewport.name}-${side === "Vorderseite" ? "vorderseite" : "rueckseite"}.png`,
        meta: { ...base, source: "Wiederöffnen (gespeicherter Stand) ↔ Server-Druckdatei", side, variant: primaryLabel, tolerance: 1.5 } });
    }
    await noOverflow(review, { ...base, source: "Wiederöffnen", side: "beide", variant: primaryLabel });
    await review.close();

    // Product switch: the T-shirt gets its own print area, a visible notice and a fitted motif.
    await page.goBack({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => { const step = document.querySelectorAll(".cappatex-flow-steps button")[1]; return step && !step.disabled; });
    await page.locator(".cappatex-flow-steps button").nth(1).click();
    await page.locator(".cappatex-comparison summary").click();
    await page.locator(`.cappatex-product-card:has-text("${tshirt.name.split(" · ").at(-1)}")`).click();
    await waitForEditor(page);
    const notice = await page.locator(".cappatex-area-notice").textContent().catch(() => "");
    const tshirtVariant = tshirt.variants[0];
    record({ ...base, product: tshirt.name, referenceSize: tshirt.mockupReferenceSize || "–", source: "Editor", side: "Vorderseite", variant: `${tshirtVariant.color}/${tshirtVariant.size}`, check: "Hinweis neue Druckfläche",
      ok: /Dein Motiv wurde passend auf .+ eingefügt\./.test(notice), detail: notice.replace(/Passend einfügen.*$/, "").trim() });
    await photoVisible(page, { ...base, product: tshirt.name, referenceSize: tshirt.mockupReferenceSize || "–", source: "Editor nach Produktwechsel", side: "Vorderseite", variant: `${tshirtVariant.color}/${tshirtVariant.size}` });
    await compareMarks(page, { container: ".cappatex-blank-photo", photo: ".cappatex-blank-image", motif: '[alt="Dein unverändertes Motiv in der Druckfläche"]', scroll: false,
      sideData: tshirtVariant, placement: await editorPlacement(page), scale, save: `produktwechsel-${viewport.name}.png`,
      meta: { ...base, product: tshirt.name, referenceSize: tshirt.mockupReferenceSize || "–", source: "Editor nach Produktwechsel ↔ Server-Druckdatei", side: "Vorderseite", variant: `${tshirtVariant.color}/${tshirtVariant.size}`, tolerance: 1 } });

    // Worn photo: extra view without motif, explanation visible also on narrow screens.
    await page.getByRole("button", { name: "Weitere Fotos" }).click();
    const caption = page.locator(".cappatex-provider-photo figcaption");
    const captionBox = await caption.boundingBox();
    record({ ...base, product: tshirt.name, referenceSize: tshirt.mockupReferenceSize || "–", source: "Zusatzfoto", side: "Vorderseite", variant: `${tshirtVariant.color}/${tshirtVariant.size}`, check: "Erklärung sichtbar, kein Motiv",
      ok: Boolean(captionBox && captionBox.height > 10) && await page.locator('.cappatex-provider-photo [alt="Dein unverändertes Motiv in der Druckfläche"]').count() === 0,
      detail: `Bildunterschrift ${captionBox ? Math.round(captionBox.height) : 0} px hoch` });
    await settleScroll(page);
    await page.screenshot({ path: fileURLToPath(new URL(`zusatzfoto-${viewport.name}.png`, OUT)) });
    await noOverflow(page, { ...base, product: tshirt.name, referenceSize: tshirt.mockupReferenceSize || "–", source: "Zusatzfoto", side: "Vorderseite", variant: `${tshirtVariant.color}/${tshirtVariant.size}` });
    record({ ...base, source: "Seite", side: "–", variant: "–", check: "Keine Skriptfehler", ok: errors.length === 0, detail: errors.join(" | ") || "keine" });
    await context.close();
  }
} finally { await browser.close(); }

const failed = results.filter(result => !result.ok);
const table = ["| Viewport | Quelle | Produkt | Variante | Seite | Referenzfoto | Prüfung | Ergebnis |", "|---|---|---|---|---|---|---|---|",
  ...results.map(r => `| ${r.viewport} | ${r.source} | ${r.product} | ${r.variant} | ${r.side} | ${r.referenceSize || "–"} | ${r.check} | ${r.ok ? "✓" : "✗"} ${r.detail} |`)];
const summary = { date: new Date().toISOString(), base: BASE, checks: results.length, failed: failed.length,
  unstubbedRequests: [...unstubbed], blockedExternalOrigins: [...blockedExternal], results };
writeFileSync(new URL("browser-report.json", OUT), JSON.stringify(summary, null, 2));
writeFileSync(new URL("browser-report.md", OUT), `# CAPPATEX Browserabnahme (synthetisch, lokal${TEST_DATA ? `, Testdaten ${PRIMARY} → ${SWITCH}` : ""})\n\n${results.length} Prüfungen, ${failed.length} Abweichungen.\n\n${table.join("\n")}\n`);
console.log(`\n${results.length} checks, ${failed.length} failed. Report: ${fileURLToPath(new URL("browser-report.md", OUT))}`);
console.log("Unstubbed API requests:", [...unstubbed].join(", ") || "none", "· Blocked external origins:", [...blockedExternal].join(", ") || "none");
process.exitCode = failed.length ? 1 : 0;

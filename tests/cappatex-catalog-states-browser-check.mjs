// Optional local browser check (not part of `pnpm check`):
//   1. node_modules/.bin/vinext build
//   2. WRANGLER_SEND_METRICS=false node_modules/.bin/wrangler dev -c dist/server/wrangler.json --local --port 4173 --ip 127.0.0.1 --var CAPPATEX_FULL_RANGE_ENABLED:true
//   3. node tests/cappatex-catalog-states-browser-check.mjs
// Product step of the CAPPATEX studio at 320, 390 and 1440 px: catalogue unreachable with an in-tab retry,
// confirmed empty catalogue, and design possible with ordering locked. Every API answer is a synthetic route
// stub: no account, provider, payment, AI or order. Screenshots and the report go to outputs/ (ignored by Git).
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import { encode } from "fast-png";

registerHooks({ resolve(specifier, context, next) {
  if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const candidate = new URL(`${specifier}.ts`, context.parentURL);
    if (existsSync(candidate)) return next(candidate.href, context);
  }
  return next(specifier, context);
} });
const { chromium } = createRequire(import.meta.url)("playwright");
const { CAPPATEX_DESIGN_PROFILES } = await import("../app/cappatex-design-profiles.ts");

const BASE = process.env.BASE_URL || "http://127.0.0.1:4173";
const OUT = new URL(`../outputs/produktstart-${process.env.RUN_DATE || "2026-12-11"}/katalogzustaende/`, import.meta.url);
mkdirSync(OUT, { recursive: true });

const DESIGN = "CPX-QUERFORMAT01";
const preview = encode({ width: 600, height: 400, channels: 4, depth: 8, data: new Uint8Array(600 * 400 * 4).map((_, index) => index % 4 === 3 ? 255 : index % 4 === 0 ? 169 : 80) });
const grey = encode({ width: 400, height: 400, channels: 4, depth: 8, data: new Uint8Array(400 * 400 * 4).fill(214) });
// Customer texts exactly as the catalogue route words them.
const MESSAGES = {
  empty: "Die Blanko-Produkte werden noch geprüft. Selbst gestaltete Artikel sind derzeit nicht bestellbar. Die fertige Kollektion findest du im normalen Katalog.",
  designOnly: "Echtes Blanko für deine Gestaltung: Farbe, Grösse und Platzierung sind wählbar. Bestellungen sind noch gesperrt.",
  outage: "Die Verfügbarkeit der Blanko-Produkte konnte gerade nicht bestätigt werden.",
};
const PRODUCTS = ["bella-3480-tde-front", "gildan-64000-opt-front", "gildan-2400-opt-front", "poster-eu-opt-front"]
  .map(id => CAPPATEX_DESIGN_PROFILES.find(profile => profile.id === id)).map(profile => ({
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
const tank = PRODUCTS[0], tankVariant = tank.variants.find(variant => variant.color === "White" && variant.size === "M");
const motifLink = `/cappatex?designId=${DESIGN}&profileId=${tank.id}&variantId=${encodeURIComponent(tankVariant.shopifyVariantId)}#studio`;
const SCENARIOS = [
  { name: "nicht-erreichbar", path: motifLink, catalog: attempt => attempt === 1 ? [503, { products: [], checkoutEnabled: false, message: MESSAGES.outage }]
    : [200, { products: PRODUCTS, checkoutEnabled: false, message: MESSAGES.designOnly }] },
  { name: "leer", path: "/cappatex#studio", catalog: () => [200, { products: [], checkoutEnabled: false, message: MESSAGES.empty }] },
  { name: "gestaltung-ohne-kauf", path: motifLink, catalog: () => [200, { products: PRODUCTS, checkoutEnabled: false, message: MESSAGES.designOnly }] },
];
const VIEWPORTS = [{ name: "320", width: 320, height: 740 }, { name: "390", width: 390, height: 844 }, { name: "desktop", width: 1440, height: 900 }];

const results = [], unstubbed = new Set(), blockedExternal = new Set();
const record = entry => { results.push(entry); console.log(`${entry.ok ? "OK  " : "FAIL"} ${entry.viewport} ${entry.scenario} · ${entry.check} · ${entry.detail}`); };

const browser = await chromium.launch();
try {
  for (const viewport of VIEWPORTS) {
    for (const scenario of SCENARIOS) {
      const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 2 });
      const page = await context.newPage(), errors = [], writes = [], failedLoads = [], expectedLoads = new Set();
      let catalogAttempts = 0;
      page.on("pageerror", error => errors.push(error.message));
      // Failed loads are judged by their response below; every other console error counts.
      page.on("console", message => { if (message.type() === "error" && !/^Failed to load resource/.test(message.text())) errors.push(message.text()); });
      page.on("response", response => {
        if (response.status() < 400) return;
        const url = new URL(response.url());
        // Expected and named in the report: the deliberate catalogue outage, and the hosting platform's sign-in
        // route, which the local server does not provide (prefetch of the account link).
        const expected = (scenario.name === "nicht-erreichbar" && url.pathname === "/api/cappatex/catalog" && response.status() === 503)
          || (url.pathname === "/signin-with-chatgpt.rsc" && response.status() === 404);
        (expected ? expectedLoads.add.bind(expectedLoads) : failedLoads.push.bind(failedLoads))(`${response.status()} ${url.pathname}`);
      });
      await page.route("**/*", async route => {
        const request = route.request(), url = new URL(request.url());
        const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
        if (url.hostname === "images.printify.com") return route.fulfill({ status: 200, contentType: "image/png", body: Buffer.from(grey) });
        if (url.origin !== new URL(BASE).origin) { blockedExternal.add(url.origin); return route.abort(); }
        if (!url.pathname.startsWith("/api/")) return route.continue();
        if (request.method() !== "GET") { writes.push(`${request.method()} ${url.pathname}`); return json({ error: "Im Browsertest gesperrt." }, 405); }
        if (url.pathname === "/api/account") return json({ account: { email: "kundin@example.test", cappatexGeneration: { enabled: false, pilotOwner: false },
          cappatexUpload: { enabled: false }, capabilities: { canDownloadHd: false } } });
        if (url.pathname === "/api/cappatex/catalog") { const [status, body] = scenario.catalog(++catalogAttempts); return json(body, status); }
        if (url.pathname === `/api/cappatex/designs/${DESIGN}`) return json({ designId: DESIGN, width: 2400, height: 1600, previewWidth: 600, previewHeight: 400,
          previewUrl: `/api/cappatex/artwork/${DESIGN}`, source: "upload", canDownloadOriginal: false });
        if (url.pathname === `/api/cappatex/artwork/${DESIGN}`) return route.fulfill({ status: 200, contentType: "image/png", body: Buffer.from(preview) });
        unstubbed.add(`${request.method()} ${url.pathname}`);
        return json({ error: "Im Browsertest nicht nachgebildet." }, 404);
      });
      const meta = { viewport: viewport.name, scenario: scenario.name };
      try {
        await page.goto(`${BASE}${scenario.path}`, { waitUntil: "networkidle" });
        const notice = page.locator(".cappatex-catalog-notice");
        await page.waitForFunction(() => document.querySelector(".cappatex-catalog-notice")?.getAttribute("data-catalog-state") !== "loading");
        if (await page.locator("#studio").getAttribute("data-stage") !== "2") await page.locator(".cappatex-flow-steps li:nth-child(2) button").click();
        await notice.scrollIntoViewIfNeeded();
        const layout = async () => page.evaluate(() => {
          const element = document.querySelector(".cappatex-catalog-notice"), box = element.getBoundingClientRect();
          const button = element.querySelector("button")?.getBoundingClientRect();
          return { state: element.getAttribute("data-catalog-state"), heading: element.querySelector("h3")?.textContent || "", text: element.textContent.replace(/\s+/g, " ").trim(),
            left: box.left, right: box.right, width: box.width, overflow: document.documentElement.scrollWidth - window.innerWidth,
            button: button ? { height: button.height, width: button.width, inside: button.left >= box.left - 1 && button.right <= box.right + 1 } : null,
            picker: Boolean(document.querySelector(".cappatex-comparison")?.checkVisibility?.()),
            artwork: (() => { const image = document.querySelector("img.cappatex-artwork-only"); return image ? { loaded: image.complete && image.naturalWidth === 600, visible: image.checkVisibility() } : null; })(),
            orderLinks: [...document.querySelectorAll("a")].map(link => link.getAttribute("href") || "").filter(href => /checkout|myshopify|\/cart/i.test(href)),
            orderButtons: [...document.querySelectorAll("button")].map(item => item.textContent.trim()).filter(text => /kasse|checkout|jetzt bestellen|warenkorb|kaufen/i.test(text)) };
        });
        const first = await layout();
        record({ ...meta, check: "Zustand im Schritt Produkt sichtbar und eindeutig benannt", ok: {
          "nicht-erreichbar": first.state === "unavailable" && first.heading === "Produkte gerade nicht erreichbar",
          leer: first.state === "empty" && first.heading === "Zurzeit ist kein Produkt verfügbar",
          "gestaltung-ohne-kauf": first.state === "design-only" && first.heading === "Bestellen ist noch nicht möglich" }[scenario.name],
          detail: `${first.state}: ${first.text.slice(0, 110)}` });
        record({ ...meta, check: "Kein seitliches Überlaufen", ok: first.overflow <= 0 && first.left >= 0 && first.right <= viewport.width,
          detail: `Überlauf ${first.overflow} px, Hinweis ${Math.round(first.left)}–${Math.round(first.right)} px` });
        record({ ...meta, check: "Kein Bestellweg aus dem Status", ok: !first.orderLinks.length && !first.orderButtons.length,
          detail: [...first.orderLinks, ...first.orderButtons].join(" | ") || "keiner" });
        await page.screenshot({ path: fileURLToPath(new URL(`${scenario.name}-${viewport.name}.png`, OUT)) });
        if (scenario.name === "nicht-erreichbar") {
          record({ ...meta, check: "«Erneut prüfen» gut antippbar", ok: Boolean(first.button && first.button.height >= 40 && first.button.inside),
            detail: first.button ? `${Math.round(first.button.width)} × ${Math.round(first.button.height)} px` : "fehlt" });
          record({ ...meta, check: "Vorhandenes Motiv bleibt beim Ausfall sichtbar", ok: Boolean(first.artwork?.loaded && first.artwork.visible) && !first.picker,
            detail: first.artwork ? `Motiv ${first.artwork.loaded ? "geladen" : "nicht geladen"}, Produktwahl ${first.picker ? "sichtbar" : "verborgen"}` : "kein Motiv" });
          await page.evaluate(() => { window.__sameTab = true; });
          await notice.locator("button").click();
          await page.waitForFunction(() => document.querySelector(".cappatex-catalog-notice")?.getAttribute("data-catalog-state") === "design-only");
          await page.locator('[alt="Dein unverändertes Motiv in der Druckfläche"]').waitFor({ state: "attached" });
          await page.waitForFunction(() => { const image = document.querySelector('[alt="Dein unverändertes Motiv in der Druckfläche"]'); return image?.complete && getComputedStyle(image).opacity === "1"; });
          const after = await layout(), sameTab = await page.evaluate(() => window.__sameTab === true);
          record({ ...meta, check: "Erneut prüfen im selben Tab, Motiv auf dem Produkt, nur Lesezugriffe", ok: sameTab && after.state === "design-only" && !writes.length && catalogAttempts === 2,
            detail: `${sameTab ? "ohne Neuladen" : "neu geladen"}, Katalogabrufe ${catalogAttempts}, Schreibzugriffe ${writes.join(", ") || "keine"}` });
          record({ ...meta, check: "Nach dem Retry kein seitliches Überlaufen", ok: after.overflow <= 0, detail: `Überlauf ${after.overflow} px` });
          await page.locator(".cappatex-catalog-notice").scrollIntoViewIfNeeded();
          await page.screenshot({ path: fileURLToPath(new URL(`${scenario.name}-nach-retry-${viewport.name}.png`, OUT)) });
        }
        if (scenario.name === "leer") {
          const link = await notice.locator('a[href="#kollektion"]').isVisible();
          record({ ...meta, check: "Leerer Katalog: Hinweis auf fertige Kollektion, keine Produktwahl", ok: link && !first.picker && !first.button,
            detail: `Link ${link ? "sichtbar" : "fehlt"}, Produktwahl ${first.picker ? "sichtbar" : "verborgen"}` });
        }
        if (scenario.name === "gestaltung-ohne-kauf") {
          const badges = await page.locator(".cappatex-product-badges span").allTextContents();
          record({ ...meta, check: "Alle Produkte «Noch nicht bestellbar»", ok: badges.length === PRODUCTS.length && badges.every(text => text === "Noch nicht bestellbar"),
            detail: [...new Set(badges)].join(" | ") || "keine Karten" });
        }
        record({ ...meta, check: "Keine Skriptfehler, keine unerwarteten Ladefehler, keine Schreibzugriffe", ok: !errors.length && !failedLoads.length && !writes.length,
          detail: `${[...errors, ...failedLoads, ...writes].join(" | ").slice(0, 160) || "keine"}${expectedLoads.size ? ` · erwartet: ${[...expectedLoads].join(", ")}` : ""}` });
      } catch (error) {
        record({ ...meta, check: "Ablauf", ok: false, detail: error.message.split("\n")[0].slice(0, 160) });
      } finally { await context.close(); }
    }
  }
} finally { await browser.close(); }

const failed = results.filter(entry => !entry.ok);
const table = ["| Viewport | Zustand | Prüfung | Ergebnis |", "|---|---|---|---|", ...results.map(entry => `| ${entry.viewport} | ${entry.scenario} | ${entry.check} | ${entry.ok ? "OK" : "FEHLER"}: ${entry.detail.replace(/\|/g, "/")} |`)];
writeFileSync(new URL("katalogzustaende-report.json", OUT), JSON.stringify({ date: new Date().toISOString(), base: BASE, checks: results.length, failed: failed.length,
  unstubbedRequests: [...unstubbed], blockedExternalOrigins: [...blockedExternal], results }, null, 2));
writeFileSync(new URL("katalogzustaende-report.md", OUT), `# CAPPATEX Katalogzustände im Schritt Produkt (synthetisch, lokal)\n\n${results.length} Prüfungen, ${failed.length} Abweichungen.\n\n${table.join("\n")}\n`);
console.log(`\n${results.length} checks, ${failed.length} failed. Report: ${fileURLToPath(new URL("katalogzustaende-report.md", OUT))}`);
console.log("Unstubbed API requests:", [...unstubbed].join(", ") || "none", "· Blocked external origins:", [...blockedExternal].join(", ") || "none");
if (failed.length) process.exitCode = 1;

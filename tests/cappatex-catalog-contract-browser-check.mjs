// Optional local browser check (not part of `pnpm check`):
//   1. node_modules/.bin/vinext build
//   2. WRANGLER_SEND_METRICS=false node_modules/.bin/wrangler dev -c dist/server/wrangler.json --local --port 4173 --ip 127.0.0.1 --var CAPPATEX_FULL_RANGE_ENABLED:true
//   3. RUN_DATE=2026-12-14 node tests/cappatex-catalog-contract-browser-check.mjs
// Product step of the CAPPATEX studio at 320, 390 and 1440 px with the catalogue contract (catalogState, orderable per
// product, checkoutEnabled as its alias): mixed list, design_only, empty, HTTP 503 with a keyboard retry, an older
// answer, a contradictory and an unreadable answer. Checks what is visible, the label per product, the accessible name of
// the product cards, keyboard reach and focus. Every API answer is a synthetic route stub on the local host: no account,
// provider, payment, AI or order. The server texts are synthetic. Screenshots and the report go to outputs/ (ignored by Git).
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
const { customerProductName } = await import("../app/cappatex/display-names.ts");

const BASE = process.env.BASE_URL || "http://127.0.0.1:4173";
const OUT = new URL(`../outputs/produktstart-${process.env.RUN_DATE || "2026-12-14"}/katalogvertrag/`, import.meta.url);
mkdirSync(OUT, { recursive: true });

const grey = encode({ width: 400, height: 400, channels: 4, depth: 8, data: new Uint8Array(400 * 400 * 4).fill(214) });
const [TANK, SHIRT, LONG, POSTER] = ["bella-3480-tde-front", "gildan-64000-opt-front", "gildan-2400-opt-front", "poster-eu-opt-front"];
const ALL = [TANK, SHIRT, LONG, POSTER];
const TEXT = { mixed: "Testkatalog: zwei Produkte sind bestellbar.", designOnly: "Testkatalog: Gestalten möglich, Bestellungen gesperrt.",
  empty: "Testkatalog: noch keine Blanko-Produkte.", outage: "Testkatalog: Verfügbarkeit nicht bestätigt.", legacy: "Testkatalog: ältere Antwort." };
const LOCKED = "Bestellen ist noch nicht möglich", UNAVAILABLE = "Produkte gerade nicht erreichbar", EMPTY = "Zurzeit ist kein Produkt verfügbar";
const MIXED_HINT = "Einige Produkte kannst du schon gestalten, aber noch nicht bestellen.", DESIGN_HINT = "Gestalten kannst du schon jetzt.", EMPTY_HINT = "Dein Motiv kannst du trotzdem schon gestalten.";
const products = ({ ready = [], orderable } = {}) => ALL.map(id => CAPPATEX_DESIGN_PROFILES.find(profile => profile.id === id)).map(profile => ({
  id: profile.id, name: profile.name, kind: profile.kind, profileVersion: profile.version, purchaseReady: ready.includes(profile.id),
  blockedReason: ready.includes(profile.id) ? null : "Synthetischer Browsertest · keine Verkaufsfreigabe", mockupReferenceSize: profile.mockupReferenceSize,
  optionLabel: profile.optionKey === "paper" ? "Papier" : "Farbe", ...(orderable ? { orderable: orderable.includes(profile.id) } : {}),
  variants: profile.variants.map(variant => ({ ...structuredClone(variant), available: true, price: null, title: `${variant.color} / ${variant.size}`,
    ...(orderable ? { orderOptions: orderable.includes(profile.id) ? [{ country: "CH", quantity: 1, sideSets: [["front"]] }] : [] } : {}) })),
}));
const nameOf = id => customerProductName(CAPPATEX_DESIGN_PROFILES.find(profile => profile.id === id).name);
const mixed = { products: products({ ready: [SHIRT, LONG, POSTER], orderable: [SHIRT, POSTER] }), catalogState: "orderable", checkoutEnabled: true, message: TEXT.mixed };
const SCENARIOS = [
  { name: "gemischt", catalog: () => [200, mixed], expect: { state: "orderable", heading: "", status: MIXED_HINT, hint: true, orderable: [SHIRT, POSTER] } },
  { name: "nur-gestalten", catalog: () => [200, { products: products({ ready: [SHIRT], orderable: [] }), catalogState: "design_only", checkoutEnabled: false, message: TEXT.designOnly }],
    expect: { state: "design-only", heading: LOCKED, status: DESIGN_HINT, hint: false, orderable: [] } },
  { name: "leer", catalog: () => [200, { products: [], catalogState: "empty", checkoutEnabled: false, message: TEXT.empty }],
    expect: { state: "empty", heading: EMPTY, status: EMPTY_HINT, hint: false, orderable: null } },
  { name: "ausfall-503", catalog: attempt => attempt === 1 ? [503, { code: "catalog_unavailable", message: TEXT.outage }] : [200, mixed],
    expect: { state: "unavailable", heading: UNAVAILABLE, hint: false, orderable: null }, after: { state: "orderable", focus: "#cappatex-product", orderable: [SHIRT, POSTER] } },
  { name: "alte-antwort", catalog: () => [200, { products: products({ ready: [SHIRT] }), checkoutEnabled: true, message: TEXT.legacy }],
    expect: { state: "design-only", heading: LOCKED, status: DESIGN_HINT, hint: false, orderable: [SHIRT] } },
  { name: "widerspruechlich", catalog: () => [200, { ...mixed, products: products({ ready: ALL, orderable: ALL }), checkoutEnabled: false }],
    expect: { state: "design-only", heading: LOCKED, status: DESIGN_HINT, hint: false, orderable: [] } },
  { name: "unlesbar", catalog: () => [200, "<html>Upstream</html>"],
    expect: { state: "unavailable", heading: UNAVAILABLE, hint: false, orderable: null }, after: { state: "unavailable", focus: "retry" } },
];
const VIEWPORTS = [{ name: "320", width: 320, height: 740 }, { name: "390", width: 390, height: 844 }, { name: "desktop", width: 1440, height: 900 }];

const results = [], unstubbed = new Set(), blockedExternal = new Set();
const record = entry => { results.push(entry); console.log(`${entry.ok ? "OK  " : "FAIL"} ${entry.viewport} ${entry.scenario} · ${entry.check} · ${entry.detail}`); };

// Moves the focus with Tab from the step navigation until `selector` holds it; returns the number of key presses or null.
async function tabTo(page, selector, limit = 30) {
  await page.locator(".cappatex-flow-steps li:nth-child(2) button").focus();
  for (let presses = 1; presses <= limit; presses++) {
    await page.keyboard.press("Tab");
    if (await page.evaluate(target => document.activeElement?.matches(target) ?? false, selector)) return presses;
  }
  return null;
}
const focusShown = page => page.evaluate(() => {
  const element = document.activeElement, style = element && getComputedStyle(element);
  return Boolean(style && ((style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0) || style.boxShadow !== "none"));
});
const focusName = page => page.evaluate(() => { const element = document.activeElement;
  return !element || element === document.body ? "body" : element.id ? `#${element.id}` : `${element.tagName.toLowerCase()} ${element.textContent.trim().slice(0, 40)}`; });

const browser = await chromium.launch();
try {
  for (const viewport of VIEWPORTS) {
    for (const scenario of SCENARIOS) {
      const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 2 });
      const page = await context.newPage(), errors = [], writes = [], failedLoads = [], expectedLoads = new Set();
      let catalogAttempts = 0;
      page.on("pageerror", error => errors.push(error.message));
      page.on("console", message => { if (message.type() === "error" && !/^Failed to load resource/.test(message.text())) errors.push(message.text()); });
      page.on("response", response => {
        if (response.status() < 400) return;
        const url = new URL(response.url());
        // Expected and named in the report: the deliberate 503, and the hosting platform's sign-in route, which the
        // local server does not provide (prefetch of the account link).
        const expected = (scenario.name === "ausfall-503" && url.pathname === "/api/cappatex/catalog" && response.status() === 503)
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
        if (url.pathname === "/api/cappatex/catalog") {
          const [status, body] = scenario.catalog(++catalogAttempts);
          return typeof body === "string" ? route.fulfill({ status, contentType: "text/html", body }) : json(body, status);
        }
        unstubbed.add(`${request.method()} ${url.pathname}`);
        return json({ error: "Im Browsertest nicht nachgebildet." }, 404);
      });
      const meta = { viewport: viewport.name, scenario: scenario.name };
      const look = () => page.evaluate(() => {
        const notice = document.querySelector(".cappatex-catalog-notice"), box = notice.getBoundingClientRect();
        const cards = [...document.querySelectorAll(".cappatex-product-card")].map(card => {
          const frame = card.getBoundingClientRect(), badges = [...card.querySelectorAll(".cappatex-product-badges span")];
          return { name: card.querySelector(".cappatex-product-card-name").textContent, label: badges.map(badge => badge.textContent).join(),
            inside: badges.every(badge => { const item = badge.getBoundingClientRect(); return item.left >= frame.left - 1 && item.right <= frame.right + 1; }) };
        });
        return { state: notice.getAttribute("data-catalog-state"), heading: notice.querySelector("h3")?.textContent || "",
          status: [...notice.querySelectorAll('[role="status"]')].map(item => item.textContent), paragraphs: [...notice.querySelectorAll("p")].map(item => item.textContent),
          shown: notice.checkVisibility(), left: box.left, right: box.right, overflow: document.documentElement.scrollWidth - window.innerWidth, cards,
          orderLinks: [...document.querySelectorAll("a")].map(link => link.getAttribute("href") || "").filter(href => /checkout|myshopify|\/cart/i.test(href)),
          orderButtons: [...document.querySelectorAll("button")].map(item => item.textContent.trim()).filter(text => /kasse|checkout|jetzt bestellen|warenkorb|kaufen/i.test(text)) };
      });
      const labels = (state, orderable) => orderable === null ? state.cards.length === 0
        : state.cards.length === ALL.length && ALL.every(id => { const card = state.cards.find(item => item.name === nameOf(id));
          return card && card.inside && card.label === (orderable.includes(id) ? "" : "Noch nicht bestellbar"); });
      try {
        await page.goto(`${BASE}/cappatex#studio`, { waitUntil: "networkidle" });
        await page.waitForFunction(() => document.querySelector(".cappatex-catalog-notice")?.getAttribute("data-catalog-state") !== "loading");
        if (await page.locator("#studio").getAttribute("data-stage") !== "2") await page.locator(".cappatex-flow-steps li:nth-child(2) button").click();
        await page.locator(".cappatex-catalog-notice").scrollIntoViewIfNeeded();
        const first = await look(), expect = scenario.expect;
        record({ ...meta, check: "Zustand sichtbar, eindeutig benannt, kurze Statusansage", ok: first.shown && first.state === expect.state && first.heading === expect.heading
          && (expect.state === "unavailable" ? first.status.length === 1 : first.status.length === 1 && first.status[0] === expect.status)
          && first.paragraphs.includes(MIXED_HINT) === expect.hint,
          detail: `${first.state} · «${first.heading || "ohne Überschrift"}» · ${first.paragraphs.join(" / ").slice(0, 120)}` });
        record({ ...meta, check: "Kennzeichnung je Produkt («Bestellbar» nur nach orderable bzw. alter Regel), Hinweise innerhalb der Karte", ok: labels(first, expect.orderable),
          detail: first.cards.map(card => `${card.name.split(" ")[0]}: ${card.label}`).join(" | ") || "keine Karten" });
        record({ ...meta, check: "Kein seitliches Überlaufen", ok: first.overflow <= 0 && first.left >= 0 && first.right <= viewport.width,
          detail: `Überlauf ${first.overflow} px, Hinweis ${Math.round(first.left)}–${Math.round(first.right)} px` });
        record({ ...meta, check: "Kein Bestellweg aus Katalog oder Kennzeichnung", ok: !first.orderLinks.length && !first.orderButtons.length,
          detail: [...first.orderLinks, ...first.orderButtons].join(" | ") || "keiner" });
        await page.screenshot({ path: fileURLToPath(new URL(`${scenario.name}-${viewport.name}.png`, OUT)) });

        if (expect.orderable !== null) {
          // Keyboard: the product picker is reachable, and an opened card announces its label in its accessible name.
          const presses = await tabTo(page, ".cappatex-comparison > summary");
          const summaryFocus = presses !== null && await focusShown(page);
          if (presses !== null && !(await page.locator(".cappatex-comparison").evaluate(details => details.open))) await page.keyboard.press("Enter");
          let card = null;
          for (let step = 0; step < 15 && presses !== null; step++) {
            await page.keyboard.press("Tab");
            card = await page.evaluate(() => document.activeElement?.matches(".cappatex-product-card") ? document.activeElement.querySelector(".cappatex-product-card-name").textContent : null);
            if (card) break;
          }
          const snapshot = card ? await page.locator(".cappatex-product-card:focus").ariaSnapshot() : "";
          const id = ALL.find(item => nameOf(item) === card), locked = Boolean(id) && !expect.orderable.includes(id);
          const cardFocus = card ? await focusShown(page) : false;
          record({ ...meta, check: "Tastatur: Produktwahl erreichbar, Fokus sichtbar, Karte nennt ihre Kennzeichnung", ok: presses !== null && summaryFocus && Boolean(card) && cardFocus
            && snapshot.includes(card) && snapshot.includes("Noch nicht bestellbar") === locked && !snapshot.includes("Status"),
            detail: `Produktwahl nach ${presses ?? "–"} Tab, Fokus ${summaryFocus && cardFocus ? "sichtbar" : "nicht sichtbar"} · ${snapshot.replace(/\s+/g, " ").slice(0, 130) || "keine Karte erreicht"}` });
        }
        if (scenario.name === "leer") {
          const presses = await tabTo(page, '.cappatex-catalog-notice a[href="#kollektion"]');
          record({ ...meta, check: "Tastatur: Hinweis auf fertige Kollektion erreichbar, Fokus sichtbar", ok: presses !== null && await focusShown(page),
            detail: `nach ${presses ?? "–"} Tab` });
        }
        if (scenario.after) {
          // Keyboard retry: Tab to «Erneut prüfen», Enter; afterwards the focus is on a sensible element, never lost to the page.
          const presses = await tabTo(page, ".cappatex-catalog-notice button[data-retry]");
          const shown = presses !== null && await focusShown(page);
          await page.keyboard.press("Enter");
          for (let wait = 0; wait < 100 && catalogAttempts < 2; wait++) await page.waitForTimeout(50);
          await page.waitForFunction(state => document.querySelector(".cappatex-catalog-notice")?.getAttribute("data-catalog-state") === state
            && !document.querySelector(".cappatex-account-check"), scenario.after.state);
          await page.waitForFunction(() => document.activeElement && document.activeElement !== document.body, null, { timeout: 3000 }).catch(() => null);
          const target = await focusName(page), after = await look();
          const expectedFocus = scenario.after.focus === "retry" ? "button Erneut prüfen" : scenario.after.focus;
          record({ ...meta, check: "Tastatur: «Erneut prüfen» erreichbar und sichtbar fokussiert, nach dem Durchlauf Fokus auf sinnvollem Ziel", ok: presses !== null && shown
            && catalogAttempts === 2 && target === expectedFocus && !writes.length,
            detail: `nach ${presses ?? "–"} Tab, Katalogabrufe ${catalogAttempts}, Fokus danach ${target}` });
          if (scenario.after.orderable) record({ ...meta, check: "Nach dem Retry: Kennzeichnung je Produkt und Hinweis für gemischte Listen", ok: labels(after, scenario.after.orderable)
            && after.paragraphs.includes(MIXED_HINT) && !after.heading && after.overflow <= 0, detail: `${after.state} · Überlauf ${after.overflow} px` });
          await page.locator(".cappatex-catalog-notice").scrollIntoViewIfNeeded();
          await page.screenshot({ path: fileURLToPath(new URL(`${scenario.name}-nach-retry-${viewport.name}.png`, OUT)) });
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
writeFileSync(new URL("katalogvertrag-report.json", OUT), JSON.stringify({ date: new Date().toISOString(), base: BASE, checks: results.length, failed: failed.length,
  unstubbedRequests: [...unstubbed], blockedExternalOrigins: [...blockedExternal], results }, null, 2));
writeFileSync(new URL("katalogvertrag-report.md", OUT), `# CAPPATEX Katalogvertrag im Schritt Produkt (synthetisch, lokal)\n\n${results.length} Prüfungen, ${failed.length} Abweichungen.\n\n${table.join("\n")}\n`);
console.log(`\n${results.length} checks, ${failed.length} failed. Report: ${fileURLToPath(new URL("katalogvertrag-report.md", OUT))}`);
console.log("Unstubbed API requests:", [...unstubbed].join(", ") || "none", "· Blocked external origins:", [...blockedExternal].join(", ") || "none");
if (failed.length) process.exitCode = 1;

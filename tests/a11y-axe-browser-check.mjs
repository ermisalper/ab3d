// Optional local accessibility check with axe-core (not part of `pnpm check`):
//   1. pnpm check (builds dist) or node_modules/.bin/vinext build
//   2. WRANGLER_SEND_METRICS=false node_modules/.bin/wrangler dev -c dist/server/wrangler.json --local --port 4173 --ip 127.0.0.1 --var CAPPATEX_FULL_RANGE_ENABLED:true
//   3. RUN_DATE=2026-12-22 node tests/a11y-axe-browser-check.mjs
// axe-core is the version already locked for the lint setup (eslint-config-next → eslint-plugin-jsx-a11y → axe-core);
// nothing is installed or downloaded. Both brands at 320, 390 and 1440 px: start pages (menu open on phones), the way
// back from the Shopify checkout (the redirect theme's targets: product link, collection, article, contact, legal page),
// the 3D studio up to a saved AB3D inquiry, the CAPPATEX studio (motif and product step), the logo of each brand and the
// links of header, menu and footer. Every API answer is a synthetic route stub on the local host; the signed-in AB3D
// studio uses the platform's sign-in header with a synthetic address, as the offline route tests do. No account,
// provider, payment, AI or order. Report goes to outputs/ (ignored by Git). axe does not replace a real screen reader.
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";
import path from "node:path";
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
const { BRANDS } = await import("../app/brand.ts");

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const BASE = process.env.BASE_URL || "http://127.0.0.1:4173";
const OUT = new URL(`../outputs/produktstart-${process.env.RUN_DATE || "2026-12-22"}/axe/`, import.meta.url);
mkdirSync(OUT, { recursive: true });

/** axe-core as locked for the lint setup: eslint-config-next → eslint-plugin-jsx-a11y → axe-core. */
function lockedAxe() {
  const config = realpathSync(path.join(ROOT, "node_modules/eslint-config-next"));
  let plugin = path.dirname(createRequire(path.join(config, "package.json")).resolve("eslint-plugin-jsx-a11y"));
  while (!existsSync(path.join(plugin, "package.json"))) plugin = path.dirname(plugin);
  const file = createRequire(path.join(plugin, "package.json")).resolve("axe-core/axe.min.js");
  return { file, version: JSON.parse(readFileSync(path.join(path.dirname(file), "package.json"), "utf8")).version };
}
const AXE = lockedAxe();
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

// ---- Synthetic answers -------------------------------------------------------------------------------------------
const grey = encode({ width: 400, height: 400, channels: 4, depth: 8, data: new Uint8Array(400 * 400 * 4).fill(214) });
/** An empty but valid binary glTF: the model viewer loads it without any provider file. */
function emptyGlb() {
  const json = Buffer.from(JSON.stringify({ asset: { version: "2.0" }, scene: 0, scenes: [{ nodes: [] }] }));
  const chunk = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
  const header = Buffer.alloc(20);
  header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(20 + chunk.length, 8);
  header.writeUInt32LE(chunk.length, 12); header.writeUInt32LE(0x4e4f534a, 16);
  return Buffer.concat([header, chunk]);
}
const IDS = ["bella-3480-tde-front", "gildan-64000-opt-front", "gildan-2400-opt-front", "poster-eu-opt-front"];
const profile = id => CAPPATEX_DESIGN_PROFILES.find(item => item.id === id);
const catalog = { catalogState: "orderable", checkoutEnabled: true, message: "Testkatalog: zwei Produkte sind bestellbar.",
  products: IDS.map(profile).map(item => ({ id: item.id, name: item.name, kind: item.kind, profileVersion: item.version, purchaseReady: item.id !== IDS[0],
    blockedReason: item.id === IDS[0] ? "Synthetischer Browsertest · keine Verkaufsfreigabe" : null, mockupReferenceSize: item.mockupReferenceSize,
    optionLabel: item.optionKey === "paper" ? "Papier" : "Farbe", orderable: [IDS[1], IDS[3]].includes(item.id),
    variants: item.variants.map(variant => ({ ...structuredClone(variant), available: true, price: null, title: `${variant.color} / ${variant.size}`,
      orderOptions: [IDS[1], IDS[3]].includes(item.id) ? [{ country: "CH", quantity: 1, sideSets: [["front"]] }] : [] })) })) };
// AB3D studio: the same synthetic planner, engine and inquiry answers as tests/ab3d-studio-component.test.mjs.
const plan = {
  planVersion: "ab3d-print-plan-v2", templateId: "free-design", productName: "Synthetic holder", customerIdea: "Ein runder Stiftehalter", intro: "Synthetic planner response",
  questions: [], answers: {}, summary: "Synthetic test geometry", parts: ["Holder"], specifications: ["Stable base"], safetyNotes: [],
  manufacturing: { strategy: "single-part", printedParts: ["Holder"], sourcedComponents: [], interfaces: [], assemblySteps: ["Inspect before printing"], excludedGeometry: [], meshDirective: "Synthetic closed geometry" },
  technicalBrief: "Synthetic closed holder for a local browser check", complete: true, requiresProductionReview: true,
};
const printability = { status: "healthy", issue_count: 0, error_count: 0, warning_count: 0,
  metrics: { is_watertight: true, volume: 10, non_manifold_edges: 0, degenerate_faces: 0, holes: 0 },
  intended_print: { printer_type: "fdm", height_mm: 200, wall_thickness_mm: 1.2 }, thin_walls: { status: "healthy", has_thin_walls: false } };
const INQUIRY_MESSAGE = "Unverbindliche Anfrage gespeichert; keine Zahlung oder Produktion";
const SYNTHETIC_EMAIL = "kundin@example.test";
// Customer pages send a signed-out visitor to the platform sign-in (a route outside this app, absent in the local Worker).
const CUSTOMER_PAGES = new Set(["/konto", "/sammlung", "/cappatex/sammlung", "/cappatex/gestaltungen"]);
const PLATFORM_PATHS = new Set(["/signin-with-chatgpt", "/signout-with-chatgpt"]);

const VIEWPORTS = [{ name: "320", width: 320, height: 720 }, { name: "390", width: 390, height: 844 }, { name: "1440", width: 1440, height: 900 }];
const results = [], scans = [], unstubbed = new Set(), blockedExternal = new Set(), interceptedWrites = [];
const record = entry => { results.push(entry); console.log(`${entry.ok ? "OK  " : "FAIL"} ${entry.viewport} ${entry.scenario} · ${entry.check} · ${entry.detail}`); };

function stubFor(state) {
  const tasks = new Map();
  return async route => {
    const request = route.request(), url = new URL(request.url());
    const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (url.hostname === "images.printify.com") return route.fulfill({ status: 200, contentType: "image/png", body: Buffer.from(grey) });
    if (url.origin !== new URL(BASE).origin) { blockedExternal.add(url.origin); return route.abort(); }
    if (!url.pathname.startsWith("/api/")) return route.continue();
    const method = request.method(), key = `${method} ${url.pathname}`;
    // Only the AB3D inquiry walkthrough answers writes, and only from these stubs: nothing reaches the local server.
    if (method !== "GET") {
      if (!state.inquiry || !["POST /api/design-agent", "POST /api/meshy", "POST /api/production-orders"].includes(key)) {
        state.problems.push(`write ${key}`); return json({ error: "Im Browsertest gesperrt." }, 405);
      }
      interceptedWrites.push(key);
      const body = JSON.parse(request.postData() || "{}");
      if (key === "POST /api/design-agent") return json({ plan });
      if (key === "POST /api/production-orders") {
        state.inquiries.push(body);
        return json({ ok: true, order: { id: "PRINT-SYNTH00001", status: "inquiry", estimatedTotalCents: 4500, currency: "CHF" }, message: INQUIRY_MESSAGE });
      }
      const taskId = `synthetic-${body.action}`; tasks.set(taskId, body.action);
      return json({ taskId, type: body.action === "create" ? "text" : body.action, tokenBalance: 99 });
    }
    if (url.pathname === "/api/account") {
      if (state.brand === "cappatex") return json({ account: { email: SYNTHETIC_EMAIL, cappatexGeneration: { enabled: false, pilotOwner: false }, cappatexUpload: { enabled: false }, capabilities: { canDownloadHd: false } } });
      return state.inquiry ? json({ account: { email: SYNTHETIC_EMAIL, tokenBalance: 100, unlimited: true, capabilities: { canDownload3d: false } } })
        : json({ error: "Anmeldung erforderlich" }, 401);
    }
    if (url.pathname === "/api/cappatex/catalog") return json(catalog);
    if (state.inquiry && url.pathname === "/api/meshy") {
      if (url.searchParams.get("health") === "1") return json({ ok: true, service: "ab3d-design-engine" });
      if (url.searchParams.get("format") === "glb") return route.fulfill({ status: 200, contentType: "model/gltf-binary", body: emptyGlb() });
      const id = url.searchParams.get("taskId");
      if (tasks.has(id)) return json({ id, status: "SUCCEEDED", progress: 100, collectionSaved: true,
        model_urls: { glb: "https://assets.meshy.ai/synthetic/model.glb", ...(tasks.get(id) === "convert" ? { stl: "https://assets.meshy.ai/synthetic/model.stl", "3mf": "https://assets.meshy.ai/synthetic/model.3mf" } : {}) },
        ...(tasks.get(id) === "analyze" ? { printability } : {}) });
    }
    unstubbed.add(`GET ${url.pathname}`);
    return json({ error: "Im Browsertest nicht nachgebildet." }, 404);
  };
}

async function openPage(browser, viewport, scenario) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1, locale: "de-CH", reducedMotion: "reduce",
    ...(scenario.signedIn ? { extraHTTPHeaders: { "oai-authenticated-user-email": SYNTHETIC_EMAIL } } : {}) });
  const page = await context.newPage();
  const state = { brand: scenario.brand, inquiry: Boolean(scenario.signedIn), problems: [], inquiries: [] };
  page.on("pageerror", error => state.problems.push(error.message));
  page.on("console", message => { if (message.type() === "error" && !/^Failed to load resource/.test(message.text())) state.problems.push(message.text()); });
  page.on("response", response => {
    const url = new URL(response.url());
    if (response.status() >= 400 && !url.pathname.startsWith("/api/") && !(url.pathname === "/signin-with-chatgpt.rsc" && response.status() === 404)) state.problems.push(`${response.status()} ${url.pathname}`);
  });
  await page.route("**/*", stubFor(state));
  await page.goto(`${BASE}${scenario.path}`, { waitUntil: "networkidle" });
  return { context, page, state };
}

async function axeScan(page) {
  if (!(await page.evaluate(() => Boolean(window.axe)))) await page.addScriptTag({ path: AXE.file });
  return page.evaluate(async tags => {
    const result = await window.axe.run(document, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations", "incomplete"] });
    const nodes = list => list.map(node => ({ target: node.target.join(" "), html: node.html.slice(0, 180), summary: (node.failureSummary || "").slice(0, 400) }));
    return { violations: result.violations.map(item => ({ id: item.id, impact: item.impact, help: item.help, nodes: nodes(item.nodes) })),
      incomplete: result.incomplete.map(item => ({ id: item.id, impact: item.impact, help: item.help, nodes: nodes(item.nodes) })) };
  }, AXE_TAGS);
}

// ---- Scenario steps ----------------------------------------------------------------------------------------------
const nameOf = snapshot => snapshot.match(/^- (?:link|button) "((?:[^"\\]|\\.)*)"/)?.[1] ?? snapshot.split("\n")[0];

async function openMenu(page, meta) {
  const button = page.locator(".header-menu-button");
  await button.focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(300);
  const expanded = await button.getAttribute("aria-expanded"), controls = await button.getAttribute("aria-controls");
  record({ ...meta, check: "Menü offen: Knopf meldet aria-expanded und steuert das Menü", ok: expanded === "true" && controls === "mobile-site-navigation",
    detail: `aria-expanded=${expanded}, aria-controls=${controls}, Name «${nameOf(await button.ariaSnapshot())}»` });
}

/** Way back from the checkout: the redirect theme sends a product link (`?produkt=`) to AB3D. */
async function productLinkReturn(page, meta) {
  const notice = page.locator(".ab-link-notice");
  const text = (await notice.textContent().catch(() => "")) || "";
  record({ ...meta, check: "Rücksprung mit Produktlink: Hinweis sichtbar und als Status ausgezeichnet", ok: (await notice.isVisible()) && (await notice.getAttribute("role")) === "status" && /Produktlink|Produkt/.test(text),
    detail: text.replace("Hinweis schliessen", "").trim().slice(0, 110) || "kein Hinweis" });
  const close = notice.getByRole("button", { name: "Hinweis schliessen" });
  await close.focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(200);
  const after = await page.evaluate(() => { const element = document.activeElement;
    return !element || element === document.body ? "body" : `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""} «${(element.getAttribute("aria-label") || element.textContent || "").trim().slice(0, 40)}»`; });
  record({ ...meta, check: "Hinweis schliessen mit Tastatur: Hinweis weg, Fokus bleibt in der Seite (nicht auf body)", ok: !(await notice.count()) && after !== "body",
    detail: `Fokus danach: ${after}` });
}

const hashTarget = id => async (page, meta) => {
  const target = await page.evaluate(anchor => { const element = document.getElementById(anchor);
    return element ? { top: Math.round(element.getBoundingClientRect().top), visible: element.getClientRects().length > 0 } : null; }, id);
  record({ ...meta, check: `Rücksprung auf #${id}: Ziel vorhanden und sichtbar`, ok: Boolean(target?.visible), detail: target ? `Abstand oben ${target.top} px` : "Ziel fehlt" });
};

async function articleReturn(page, meta) {
  const back = page.getByRole("link", { name: "← Zur CAPPATEX Kollektion" });
  const heading = await page.locator("main h1").first().textContent().catch(() => "");
  record({ ...meta, check: "Rücksprung auf einen Artikel: verständlicher Zustand und Weg zurück zur Kollektion", ok: (await back.count()) === 1 && (await back.getAttribute("href")) === "/cappatex#kollektion" && Boolean(heading?.trim()),
    detail: `Überschrift «${heading?.trim().slice(0, 70)}», Zurück-Link ${await back.count()}` });
}

async function studioMotif(page, meta) {
  await page.waitForFunction(() => document.querySelector("#studio")?.getAttribute("data-stage") === "1");
  record({ ...meta, check: "CAPPATEX-Studio offen auf Schritt Motiv", ok: true, detail: "data-stage=1" });
}

async function studioProduct(page, meta) {
  await page.waitForFunction(() => document.querySelector(".cappatex-catalog-notice")?.getAttribute("data-catalog-state") === "orderable");
  if (await page.locator("#studio").getAttribute("data-stage") !== "2") await page.locator(".cappatex-flow-steps li:nth-child(2) button").click();
  await page.waitForFunction(() => document.querySelector("#studio")?.getAttribute("data-stage") === "2");
  record({ ...meta, check: "CAPPATEX-Studio im Schritt Produkt (gemischter Katalog)", ok: true, detail: "data-stage=2" });
}

/** Logo and links of a brand: header logo, favicon, structured-data logo, preview image and every link of the page. */
async function logoAndLinks(page, meta, viewport) {
  const brand = meta.brand, expected = BRANDS[brand], favicon = readFileSync(path.join(ROOT, "public", expected.favicon));
  const logo = page.locator("header .brand").first();
  const logoName = nameOf(await logo.ariaSnapshot()), logoHref = await logo.getAttribute("href");
  record({ ...meta, check: "Logo im Kopf: Name und Ziel der eigenen Marke", ok: logoName === `${expected.name} Startseite` && logoHref === (brand === "ab3d" ? "/#top" : "/cappatex"),
    detail: `«${logoName}» → ${logoHref}` });
  if (viewport.name !== "1440") return;
  const head = await page.evaluate(() => {
    const data = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap(script => { try { const parsed = JSON.parse(script.textContent); return parsed["@graph"] || [parsed]; } catch { return []; } });
    return { icon: document.querySelector('link[rel~="icon"]')?.getAttribute("href") || null, og: document.querySelector('meta[property="og:image"]')?.getAttribute("content") || null,
      logo: data.find(item => item["@type"] === "Organization")?.logo || null };
  });
  const fetchBytes = async target => {
    if (target.startsWith("data:image/svg+xml,")) return { status: 200, body: Buffer.from(decodeURIComponent(target.slice(19))) };
    const response = await page.request.get(new URL(target, BASE).href, { maxRedirects: 0 }); return { status: response.status(), body: await response.body() }; };
  const icon = head.icon ? await fetchBytes(head.icon) : null, logoFile = head.logo ? await fetchBytes(new URL(new URL(head.logo).pathname, BASE).href) : null;
  record({ ...meta, check: "Favicon und Logo der strukturierten Daten sind die Datei der eigenen Marke", ok: icon?.status === 200 && icon.body.equals(favicon) && logoFile?.status === 200 && logoFile.body.equals(favicon)
    && new URL(head.logo).pathname === expected.favicon, detail: `Favicon ${head.icon?.slice(0, 24)} (${icon?.status}), Logo ${head.logo} (${logoFile?.status}), gleich Markendatei: ${Boolean(icon?.body.equals(favicon) && logoFile?.body.equals(favicon))}` });
  const og = head.og ? await page.request.get(new URL(new URL(head.og, BASE).pathname, BASE).href, { maxRedirects: 0 }) : null;
  record({ ...meta, check: "Vorschaubild (og:image) wird ausgeliefert", ok: og?.status() === 200 && /^image\//.test(og.headers()["content-type"] || ""), detail: `${head.og} (${og?.status()})` });
  // Every link of header, menu and footer (and the page): served, a signed-out customer page goes to the platform sign-in, an anchor exists.
  const hrefs = await page.evaluate(() => [...new Set([...document.querySelectorAll("a[href]")].map(link => link.getAttribute("href")))]);
  const problems = [], checked = [];
  for (const href of hrefs) {
    const url = new URL(href, page.url());
    if (url.origin !== new URL(BASE).origin) continue;
    if (PLATFORM_PATHS.has(url.pathname)) { checked.push(`${url.pathname} (Plattform)`); continue; }
    const response = await page.request.get(url.origin + url.pathname + url.search, { maxRedirects: 0 });
    const location = response.headers().location ? new URL(response.headers().location, BASE) : null;
    const ok = response.status() === 200 || (CUSTOMER_PAGES.has(url.pathname) && [302, 303, 307].includes(response.status()) && location?.pathname === "/signin-with-chatgpt");
    if (!ok) problems.push(`${href} → ${response.status()}${location ? ` ${location.pathname}` : ""}`);
    if (ok && url.hash && response.status() === 200 && !(await response.text()).includes(`id="${url.hash.slice(1)}"`)) problems.push(`${href} → Anker fehlt`);
    checked.push(href);
  }
  record({ ...meta, check: "Alle Links der Seite (Kopf, Menü, Inhalt, Fuss): Ziel ausgeliefert, Anker vorhanden", ok: !problems.length,
    detail: problems.length ? problems.join(" | ") : `${checked.length} Ziele geprüft` });
}

/** The AB3D inquiry: through the real studio controls up to the saved inquiry, scanning the form, its error and the confirmation. */
async function inquiryFlow(page, meta, viewport, state, scanStep) {
  await page.locator("#customer-idea").fill("Ein runder Stiftehalter");
  await page.getByRole("button", { name: /Idee mit KI planen/ }).click();
  await page.getByRole("button", { name: "Diesen Aufbau verwenden" }).click();
  await page.getByRole("button", { name: /Schnelle Vorschau/ }).click();
  await page.locator('input[name="gallery-ab3d"]').first().check();
  await page.locator(".generate-button").click();
  await page.getByRole("button", { name: /Druckpaket für 20 cm vorbereiten/ }).click({ timeout: 30000 });
  // The optional contact form is a closed <details>; open it with the keyboard as a customer would.
  const contact = page.locator(".production-inquiry-contact > summary");
  await contact.waitFor({ timeout: 15000 }); await contact.focus(); await page.keyboard.press("Enter");
  await page.locator('[name="inquiry-name"]').waitFor({ timeout: 5000 });
  const region = page.locator('.file-access-note [role="status"]');
  await page.getByRole("button", { name: "Unverbindlich bei AB3D anfragen" }).waitFor();
  const before = await region.evaluate(element => ({ empty: element.childNodes.length === 0, height: element.getBoundingClientRect().height })).catch(() => null);
  record({ ...meta, check: "Anfrage: Statusregion vor dem Absenden vorhanden, leer und ohne Platz", ok: Boolean(before?.empty) && before.height <= 1,
    detail: before ? `leer ${before.empty}, Höhe ${before.height} px` : "keine Statusregion" });
  await page.locator('[name="inquiry-name"]').fill("Synthetische Kundin");
  await page.locator('[name="inquiry-postal-code"]').fill("8000");
  await page.locator('[name="inquiry-city"]').fill("Zürich");
  await page.getByRole("button", { name: "Unverbindlich bei AB3D anfragen" }).click();
  const error = page.getByText("Für Ort oder Postleitzahl bitte das Land wählen");
  await error.waitFor();
  record({ ...meta, check: "Anfrage: fehlendes Land wird gemeldet, nichts gesendet", ok: state.inquiries.length === 0, detail: `${state.inquiries.length} Anfragen gesendet` });
  await scanStep("Anfrage · Fehlermeldung");
  await page.locator('[name="inquiry-country"]').selectOption("CH");
  const handle = await region.elementHandle();
  await page.getByRole("button", { name: "Unverbindlich bei AB3D anfragen" }).click();
  await page.waitForFunction(text => document.querySelector('.file-access-note [role="status"]')?.textContent === `✓ ${text}`, INQUIRY_MESSAGE, { timeout: 15000 });
  const same = await page.evaluate(element => element === document.querySelector('.file-access-note [role="status"]'), handle);
  const box = await region.evaluate(element => ({ height: element.getBoundingClientRect().height, regions: document.querySelectorAll('.file-access-note [role="status"]').length }));
  record({ ...meta, check: "Anfrage: Bestätigung in derselben Statusregion, sichtbar", ok: same && box.regions === 1 && box.height > 1 && state.inquiries.length === 1,
    detail: `gleiche Region ${same}, ${box.regions} Region(en), Höhe ${Math.round(box.height)} px, ${state.inquiries.length} Anfrage (synthetisch)` });
}

const SCENARIOS = [
  { brand: "ab3d", name: "AB3D Start", path: "/", steps: [logoAndLinks] },
  { brand: "ab3d", name: "AB3D Start · Menü offen", path: "/", phoneOnly: true, steps: [openMenu] },
  { brand: "ab3d", name: "AB3D Rücksprung · Produktlink", path: "/?produkt=synthetischer-direktlink", steps: [productLinkReturn] },
  { brand: "ab3d", name: "AB3D Rücksprung · Kollektion", path: "/#kollektion", steps: [hashTarget("kollektion")] },
  { brand: "ab3d", name: "AB3D Rücksprung · Kontakt", path: "/kontakt" },
  { brand: "ab3d", name: "AB3D Rücksprung · AGB", path: "/recht/agb" },
  { brand: "ab3d", name: "AB3D 3D-Studio", path: "/studio" },
  { brand: "ab3d", name: "AB3D 3D-Studio · Anfrage gespeichert", path: "/studio", signedIn: true, flow: inquiryFlow },
  { brand: "cappatex", name: "CAPPATEX Start", path: "/cappatex", steps: [logoAndLinks] },
  { brand: "cappatex", name: "CAPPATEX Start · Menü offen", path: "/cappatex", phoneOnly: true, steps: [openMenu] },
  { brand: "cappatex", name: "CAPPATEX Studio · Motiv", path: "/cappatex#studio", steps: [studioMotif] },
  { brand: "cappatex", name: "CAPPATEX Studio · Produkt", path: "/cappatex#studio", steps: [studioProduct] },
  { brand: "cappatex", name: "CAPPATEX Rücksprung · Kollektion", path: "/cappatex#kollektion", steps: [hashTarget("kollektion")] },
  { brand: "cappatex", name: "CAPPATEX Rücksprung · Artikel", path: "/cappatex/kollektion/synthetischer-artikel", steps: [articleReturn] },
  { brand: "cappatex", name: "CAPPATEX Rücksprung · Kontakt", path: "/cappatex/kontakt" },
  { brand: "cappatex", name: "CAPPATEX Rücksprung · AGB", path: "/cappatex/recht/agb" },
  { brand: "cappatex", name: "CAPPATEX Designgalerie", path: "/cappatex/designs" },
];

const browser = await chromium.launch();
try {
  // The three widths are independent browser contexts and run at the same time.
  await Promise.all(VIEWPORTS.map(async viewport => {
    for (const scenario of SCENARIOS) {
      if (scenario.phoneOnly && viewport.name === "1440") continue;
      const meta = { viewport: viewport.name, scenario: scenario.name, brand: scenario.brand };
      const { context, page, state } = await openPage(browser, viewport, scenario);
      const scanStep = async label => {
        const result = await axeScan(page);
        scans.push({ ...meta, step: label, ...result });
        const counts = ["critical", "serious", "moderate", "minor"].map(impact => result.violations.filter(item => item.impact === impact).length);
        record({ ...meta, scenario: label === scenario.name ? scenario.name : `${scenario.name} · ${label}`, check: "axe ohne Verstösse (WCAG 2.2 A/AA, Best Practice)", ok: !result.violations.length,
          detail: result.violations.length ? `${result.violations.map(item => `${item.id} (${item.impact}, ${item.nodes.length})`).join(", ")} · kritisch/ernst/mittel/gering ${counts.join("/")}` : `keine · unklar: ${result.incomplete.map(item => item.id).join(", ") || "–"}` });
      };
      try {
        for (const step of scenario.steps || []) await step(page, meta, viewport, state);
        if (scenario.flow) await scenario.flow(page, meta, viewport, state, scanStep);
        await scanStep(scenario.name);
      } catch (error) {
        record({ ...meta, check: "Ablauf", ok: false, detail: error.message.split("\n")[0] });
      }
      record({ ...meta, check: "Keine Skriptfehler, keine unerwarteten Ladefehler, keine Schreibzugriffe", ok: !state.problems.length, detail: state.problems.join(" | ") || "keine" });
      await context.close();
    }
  }));
} finally {
  await browser.close();
}

const order = VIEWPORTS.map(viewport => viewport.name);
results.sort((a, b) => order.indexOf(a.viewport) - order.indexOf(b.viewport));
const failed = results.filter(result => !result.ok);
// Distinct axe findings across viewports and pages: one line per rule and element.
const distinct = new Map();
for (const scan of scans) for (const violation of scan.violations) for (const node of violation.nodes) {
  const key = `${violation.id} ${node.target}`;
  const entry = distinct.get(key) || { id: violation.id, impact: violation.impact, help: violation.help, target: node.target, html: node.html, summary: node.summary, where: new Set() };
  entry.where.add(`${scan.viewport} ${scan.step}`); distinct.set(key, entry);
}
const findings = [...distinct.values()].map(entry => ({ ...entry, where: [...entry.where] }));
const escape = text => String(text).replace(/\|/g, "\\|").replace(/\n/g, " ");
const report = [
  `# axe-Prüfung beider Marken (${process.env.RUN_DATE || "2026-12-22"})`, "",
  `Lokal (${BASE}), synthetische Antworten, axe-core ${AXE.version} (aus dem Lockfile, über eslint-plugin-jsx-a11y), Regeln: ${AXE_TAGS.join(", ")}.`,
  "Kein echter Screenreader, kein Anbieter, keine Zahlung, keine Bestellung.", "",
  `**${results.length} Prüfungen, ${failed.length} fehlgeschlagen, ${scans.length} axe-Scans, ${findings.length} verschiedene axe-Befunde.**`, "",
  "## Verschiedene axe-Befunde", "", "| Regel | Wirkung | Element | Wo | Hinweis |", "|---|---|---|---|---|",
  ...findings.map(item => `| ${item.id} | ${item.impact} | \`${escape(item.target)}\` | ${escape(item.where.join("; "))} | ${escape(item.summary.split("\n").slice(0, 2).join(" "))} |`),
  "", "## Alle Prüfungen", "", "| Viewport | Seite | Prüfung | Ergebnis |", "|---|---|---|---|",
  ...results.map(result => `| ${result.viewport} | ${escape(result.scenario)} | ${escape(result.check)} | ${result.ok ? "OK" : "FEHLER"}: ${escape(result.detail)} |`),
  "", `Nicht nachgebildete API-Lesezugriffe: ${[...unstubbed].join(", ") || "keine"} · Abgefangene synthetische Schreibanfragen: ${interceptedWrites.length} · Blockierte externe Herkunft: ${[...blockedExternal].join(", ") || "keine"}`,
];
writeFileSync(new URL("axe-report.md", OUT), `${report.join("\n")}\n`);
writeFileSync(new URL("axe-report.json", OUT), `${JSON.stringify({ axe: AXE.version, tags: AXE_TAGS, results, findings, scans }, null, 2)}\n`);
console.log(`\n${results.length} checks, ${failed.length} failed, ${scans.length} axe scans, ${findings.length} distinct axe findings. Report: ${fileURLToPath(new URL("axe-report.md", OUT))}`);
console.log(`Unstubbed API reads: ${[...unstubbed].join(", ") || "none"} · Intercepted synthetic writes: ${interceptedWrites.length} · Blocked external origins: ${[...blockedExternal].join(", ") || "none"}`);
process.exitCode = failed.length ? 1 : 0;

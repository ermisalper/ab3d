// Optional local browser check (not part of `pnpm check`):
//   1. node_modules/.bin/vinext build
//   2. WRANGLER_SEND_METRICS=false node_modules/.bin/wrangler dev -c dist/server/wrangler.json --local --port 4173 --ip 127.0.0.1
//   3. RUN_DATE=2026-12-14 node tests/release-brand-browser-check.mjs
// Release view of both brands at 320, 360, 390 and 1440 px: mobile menu with the keyboard (names, visible focus, Escape,
// leaving it with Tab), desktop navigation (current page), links that open a new tab (names, hidden extra words),
// the CAPPATEX product step (product names not broken inside a word, the notice keeps two paragraphs) and the empty
// status region of the AB3D inquiry (a fragment with the real classes, styled by the built stylesheet). Every API answer
// is a synthetic route stub on the local host: no account, provider, payment, AI or order. Report and screenshots go to
// outputs/ (ignored by Git). A real screen reader is not part of this check.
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
const OUT = new URL(`../outputs/produktstart-${process.env.RUN_DATE || "2026-12-14"}/release-sicht/`, import.meta.url);
mkdirSync(OUT, { recursive: true });

const grey = encode({ width: 400, height: 400, channels: 4, depth: 8, data: new Uint8Array(400 * 400 * 4).fill(214) });
const IDS = ["bella-3480-tde-front", "gildan-64000-opt-front", "gildan-2400-opt-front", "poster-eu-opt-front"];
const profile = id => CAPPATEX_DESIGN_PROFILES.find(item => item.id === id);
const catalog = { catalogState: "orderable", checkoutEnabled: true, message: "Testkatalog: zwei Produkte sind bestellbar.",
  products: IDS.map(profile).map(item => ({ id: item.id, name: item.name, kind: item.kind, profileVersion: item.version, purchaseReady: item.id !== IDS[0],
    blockedReason: item.id === IDS[0] ? "Synthetischer Browsertest · keine Verkaufsfreigabe" : null, mockupReferenceSize: item.mockupReferenceSize,
    optionLabel: item.optionKey === "paper" ? "Papier" : "Farbe", orderable: [IDS[1], IDS[3]].includes(item.id),
    variants: item.variants.map(variant => ({ ...structuredClone(variant), available: true, price: null, title: `${variant.color} / ${variant.size}`,
      orderOptions: [IDS[1], IDS[3]].includes(item.id) ? [{ country: "CH", quantity: 1, sideSets: [["front"]] }] : [] })) })) };
const MENU = { ab3d: ["Shop", "3D-Studio", "Materialien", "Modellgalerie", "Meine Modelle", "Tokens & Abos"],
  cappatex: ["Motiv gestalten", "Designgalerie", "Meine Motive", "Meine Gestaltungen", "So funktioniert es", "FAQ"] };
const PAGES = [{ brand: "ab3d", path: "/", current: null }, { brand: "ab3d", path: "/studio", current: "3D-Studio" },
  { brand: "cappatex", path: "/cappatex", current: null }, { brand: "cappatex", path: "/cappatex/designs", current: "Designgalerie" }];
const VIEWPORTS = [{ name: "320", width: 320, height: 720 }, { name: "360", width: 360, height: 760 }, { name: "390", width: 390, height: 844 },
  { name: "desktop", width: 1440, height: 900 }];

const results = [], unstubbed = new Set(), blockedExternal = new Set();
const record = entry => { results.push(entry); console.log(`${entry.ok ? "OK  " : "FAIL"} ${entry.viewport} ${entry.page} · ${entry.check} · ${entry.detail}`); };
const nameOf = snapshot => snapshot.match(/^- link "((?:[^"\\]|\\.)*)"/)?.[1] ?? snapshot.split("\n")[0];
const focusShown = page => page.evaluate(() => {
  const element = document.activeElement, style = element && getComputedStyle(element);
  return Boolean(style && ((style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0) || style.boxShadow !== "none"));
});
const active = page => page.evaluate(() => { const element = document.activeElement;
  return !element || element === document.body ? "body" : `${element.tagName.toLowerCase()}${element.className ? `.${String(element.className).split(" ")[0]}` : ""} ${element.textContent.trim().slice(0, 30)}`; });

async function openPage(browser, viewport, path) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1, locale: "de-CH", reducedMotion: "reduce" });
  const page = await context.newPage(), problems = [];
  page.on("pageerror", error => problems.push(error.message));
  page.on("console", message => { if (message.type() === "error" && !/^Failed to load resource/.test(message.text())) problems.push(message.text()); });
  page.on("response", response => {
    const url = new URL(response.url());
    // Expected: the hosting platform's sign-in route does not exist in the local Worker (prefetch of the account link).
    // API answers are synthetic stubs (listed separately when not modelled).
    if (response.status() >= 400 && !url.pathname.startsWith("/api/") && !(url.pathname === "/signin-with-chatgpt.rsc" && response.status() === 404)) problems.push(`${response.status()} ${url.pathname}`);
  });
  await page.route("**/*", async route => {
    const request = route.request(), url = new URL(request.url());
    const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (url.hostname === "images.printify.com") return route.fulfill({ status: 200, contentType: "image/png", body: Buffer.from(grey) });
    if (url.origin !== new URL(BASE).origin) { blockedExternal.add(url.origin); return route.abort(); }
    if (!url.pathname.startsWith("/api/")) return route.continue();
    if (request.method() !== "GET") { problems.push(`write ${request.method()} ${url.pathname}`); return json({ error: "Im Browsertest gesperrt." }, 405); }
    if (url.pathname === "/api/account") return path.startsWith("/cappatex")
      ? json({ account: { email: "kundin@example.test", cappatexGeneration: { enabled: false, pilotOwner: false }, cappatexUpload: { enabled: false }, capabilities: { canDownloadHd: false } } })
      : json({ error: "Anmeldung erforderlich" }, 401);
    if (url.pathname === "/api/cappatex/catalog") return json(catalog);
    unstubbed.add(`GET ${url.pathname}`);
    return json({ error: "Im Browsertest nicht nachgebildet." }, 404);
  });
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
  return { context, page, problems };
}

async function checkMenu(page, meta, brand) {
  const button = page.locator(".header-menu-button"), menu = page.locator("#mobile-site-navigation");
  const expanded = async () => (await button.getAttribute("aria-expanded")) === "true";
  await button.focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(300);
  const names = await Promise.all((await menu.locator(".mobile-section-links a").all()).map(async link => nameOf(await link.ariaSnapshot())));
  record({ ...meta, check: "Menü öffnet mit Enter, Einträge ohne «↗» im Namen", ok: await expanded() && JSON.stringify(names) === JSON.stringify(MENU[brand]),
    detail: names.join(" | ") || "keine Einträge" });
  await page.keyboard.press("Tab");
  const first = await active(page), shown = await focusShown(page);
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  const back = await page.evaluate(() => document.activeElement?.classList.contains("header-menu-button") ?? false);
  record({ ...meta, check: "Fokus im Menü sichtbar; Escape schliesst und führt zum Menüknopf zurück", ok: shown && /mobile|^a /.test(first) && !(await expanded()) && back,
    detail: `erster Eintrag ${first}, Fokus ${shown ? "sichtbar" : "nicht sichtbar"}, danach ${await active(page)}` });
  // Open it again (if Escape left it open, it stays open) and leave it with Tab after its last entry.
  await button.focus(); if (!(await expanded())) await page.keyboard.press("Enter"); await page.waitForTimeout(300);
  const entries = await menu.locator("a").count();
  for (let index = 0; index <= entries; index++) await page.keyboard.press("Tab");
  await page.waitForTimeout(350);
  const after = await page.evaluate(() => {
    const element = document.activeElement, box = element.getBoundingClientRect(), menu = document.getElementById("mobile-site-navigation");
    const x = Math.min(Math.max(box.left + box.width / 2, 0), innerWidth - 1), y = Math.min(Math.max(box.top + box.height / 2, 0), innerHeight - 1);
    const hit = document.elementFromPoint(x, y);
    return { inMenu: menu.contains(element), covered: Boolean(hit && menu.contains(hit)), hidden: getComputedStyle(menu).visibility === "hidden" };
  });
  record({ ...meta, check: "Tab nach dem letzten Eintrag schliesst das Menü; der nächste Fokus liegt nicht darunter",
    ok: !(await expanded()) && after.hidden && !after.inMenu && !after.covered, detail: `Menü ${await expanded() ? "offen" : "zu"}, Fokus ${await active(page)}${after.covered ? " (verdeckt)" : ""}` });
}

async function checkDesktopNav(page, meta, entry) {
  const nav = page.locator(".section-nav nav");
  const current = await nav.locator('a[aria-current="page"]').allTextContents();
  const menuHidden = !(await page.locator(".header-menu-button").isVisible());
  await nav.locator("a").first().focus();
  record({ ...meta, check: "Desktop: Bereichsnavigation sichtbar, aktuelle Seite markiert, Fokus sichtbar", ok: menuHidden && await nav.isVisible()
    && JSON.stringify(current) === JSON.stringify(entry.current ? [entry.current] : []) && await focusShown(page),
    detail: `aktuell: ${current.join(", ") || "keine (Startseite)"}` });
}

/** Name, visible arrow and hidden extra words of a link that opens a new tab (or a same-tab link with a decorative arrow). */
async function checkLink(page, meta, locator, expected, newTab) {
  const link = locator.first(), name = nameOf(await link.ariaSnapshot());
  const info = await link.evaluate(element => {
    const hidden = element.querySelector(".sr-only"), arrow = element.querySelector('[aria-hidden="true"]');
    const box = hidden?.getBoundingClientRect();
    return { target: element.target, arrow: arrow?.textContent.trim() ?? "", hiddenSize: box ? Math.max(box.width, box.height) : null,
      overflow: document.documentElement.scrollWidth - innerWidth };
  });
  const ok = name === expected && info.arrow === "↗" && info.overflow <= 0 && (newTab ? info.target === "_blank" && info.hiddenSize !== null && info.hiddenSize <= 1 : info.hiddenSize === null);
  record({ ...meta, check: `Link «${expected}»: Name ohne Pfeil${newTab ? ", neuer Tab angesagt, Zusatz unsichtbar" : ""}, Pfeil sichtbar`, ok,
    detail: `Name «${name}», Pfeil «${info.arrow}», Zusatz ${info.hiddenSize === null ? "–" : `${info.hiddenSize}px`}, Überlauf ${info.overflow}px` });
}

/** Words of the product heading that the browser split over two lines (a break after a hyphen, as in «T-Shirt», is allowed). */
const brokenWords = heading => heading.evaluate(element => {
  const text = element.firstChild, broken = [];
  if (!text || text.nodeType !== 3) return ["kein Textknoten"];
  for (const match of text.textContent.matchAll(/[^\s-]+/g)) {
    const range = document.createRange(); range.setStart(text, match.index); range.setEnd(text, match.index + match[0].length);
    const tops = new Set([...range.getClientRects()].filter(rect => rect.width > 0).map(rect => Math.round(rect.top)));
    if (tops.size > 1) broken.push(match[0]);
  }
  return broken;
});

async function checkProductStep(page, meta, viewport) {
  await page.waitForFunction(() => document.querySelector(".cappatex-catalog-notice")?.getAttribute("data-catalog-state") === "orderable");
  if (await page.locator("#studio").getAttribute("data-stage") !== "2") await page.locator(".cappatex-flow-steps li:nth-child(2) button").click();
  const gaps = await page.locator(".cappatex-catalog-notice").evaluate(notice => {
    const items = [...notice.querySelectorAll("p")].map(item => item.getBoundingClientRect());
    return items.slice(1).map((box, index) => Math.round(box.top - items[index].bottom));
  });
  record({ ...meta, check: "Hinweis: Servertext und Hinweis für gemischte Listen als zwei Absätze", ok: gaps.length === 1 && gaps[0] >= 6, detail: `Abstand ${gaps.join(", ") || "–"} px` });
  await checkLink(page, meta, page.locator("a.cappatex-subtle-link", { hasText: "Persönliche Designhilfe" }), "Persönliche Designhilfe (öffnet in neuem Tab)", true);
  const results = [];
  for (const id of IDS) {
    const picker = page.locator(".cappatex-comparison");
    if (!(await picker.evaluate(details => details.open))) { await picker.locator("> summary").focus(); await page.keyboard.press("Enter"); }
    const card = picker.locator(".cappatex-product-card", { hasText: profile(id).name }).first();
    await card.focus(); await page.keyboard.press("Enter");
    const heading = page.locator("#cappatex-product-heading");
    await page.waitForFunction(name => document.getElementById("cappatex-product-heading")?.textContent === name, profile(id).name);
    const broken = await brokenWords(heading);
    const head = await page.locator(".cappatex-preview-head").evaluate(element => ({ overflow: element.scrollWidth - element.clientWidth, right: element.getBoundingClientRect().right }));
    results.push({ id, broken, overflow: head.overflow, right: head.right });
    if (viewport.name === "320") {
      // Centred first, so the sticky site header does not cover the head in the evidence image.
      await page.locator(".cappatex-preview-head").evaluate(element => element.scrollIntoView({ block: "center", behavior: "instant" }));
      await page.locator(".cappatex-preview-head").screenshot({ path: fileURLToPath(new URL(`produktkopf-${id}-320.png`, OUT)) });
    }
  }
  record({ ...meta, check: "Produktname im Kopf der Vorschau nicht mitten im Wort getrennt (alle 4 Produkte), kein Überlaufen",
    ok: results.every(item => !item.broken.length && item.overflow <= 0 && item.right <= viewport.width),
    detail: results.map(item => `${profile(item.id).name.split(" · ")[0]}: ${item.broken.length ? `getrennt ${item.broken.join(", ")}` : "ok"}`).join(" | ") });
}

async function checkInquiryStatus(page, meta) {
  // The fragment uses the real class names and is styled only by the built stylesheet (no app state is changed).
  const sizes = await page.evaluate(() => {
    const host = document.createElement("div"); host.style.width = "min(100%, 680px)"; document.querySelector("main")?.append(host);
    host.innerHTML = '<div class="file-access-note"><b>Erst prüfen lassen, später fertigen.</b><span>Synthetischer Hinweistext für die Layoutprüfung.</span></div>';
    const note = host.firstElementChild, without = note.getBoundingClientRect().height;
    const status = document.createElement("small"); status.setAttribute("role", "status"); note.append(status);
    const empty = { note: note.getBoundingClientRect().height, box: status.getBoundingClientRect() };
    status.textContent = "✓ Synthetische Bestätigung";
    const filled = { note: note.getBoundingClientRect().height, box: status.getBoundingClientRect(), border: getComputedStyle(status).borderTopWidth };
    host.remove();
    return { without, emptyNote: empty.note, emptySize: Math.max(empty.box.width, empty.box.height), filledNote: filled.note, filledWidth: filled.box.width, border: filled.border };
  });
  record({ ...meta, check: "AB3D-Anfrage: leere Statusmeldung ohne Platz, gefüllte sichtbar mit Trennlinie", ok: Math.abs(sizes.emptyNote - sizes.without) < 0.5
    && sizes.emptySize <= 1 && sizes.filledWidth > 100 && sizes.filledNote > sizes.without && sizes.border !== "0px",
    detail: `Hinweis ${Math.round(sizes.without)} → leer ${Math.round(sizes.emptyNote)} → gefüllt ${Math.round(sizes.filledNote)} px, leer ${Math.round(sizes.emptySize)} px gross` });
}

const browser = await chromium.launch();
try {
  for (const viewport of VIEWPORTS) {
    for (const entry of PAGES) {
      if (viewport.name === "360" && entry.path !== "/cappatex") continue;
      const meta = { viewport: viewport.name, page: entry.path };
      const { context, page, problems } = await openPage(browser, viewport, entry.path === "/cappatex" ? "/cappatex#studio" : entry.path);
      try {
        if (viewport.name !== "360") {
          if (viewport.width < 1000) await checkMenu(page, meta, entry.brand); else await checkDesktopNav(page, meta, entry);
        }
        if (entry.path === "/studio" && viewport.name !== "360") {
          await checkLink(page, meta, page.locator(".studio-personal-help a"), "Persönliche 3D-Hilfe (öffnet in neuem Tab)", true);
          await checkInquiryStatus(page, meta);
        }
        if (entry.path === "/cappatex") {
          if (viewport.name !== "360") {
            await checkLink(page, meta, page.locator(".cx-hero-links a", { hasText: "Designgalerie" }), "Designgalerie", false);
            await checkLink(page, meta, page.locator(".cx-hero-links a", { hasText: "Meine Motive" }), "Meine Motive", false);
            await checkLink(page, meta, page.locator("a.cappatex-subtle-link", { hasText: "Hilfe bei deiner Idee" }), "Hilfe bei deiner Idee (öffnet in neuem Tab)", true);
          }
          await checkProductStep(page, meta, viewport);
        }
        if (viewport.name === "320" && entry.path === "/" ) {
          await page.locator(".header-menu-button").click(); await page.waitForTimeout(300);
          await page.screenshot({ path: fileURLToPath(new URL("menue-ab3d-320.png", OUT)) });
        }
        record({ ...meta, check: "Keine Skriptfehler, keine unerwarteten Ladefehler, keine Schreibzugriffe", ok: !problems.length, detail: problems.join(" | ").slice(0, 160) || "keine" });
      } catch (error) {
        record({ ...meta, check: "Ablauf", ok: false, detail: error.message.split("\n")[0].slice(0, 160) });
      } finally { await context.close(); }
    }
  }
} finally { await browser.close(); }

const failed = results.filter(entry => !entry.ok);
const table = ["| Viewport | Seite | Prüfung | Ergebnis |", "|---|---|---|---|", ...results.map(entry => `| ${entry.viewport} | ${entry.page} | ${entry.check} | ${entry.ok ? "OK" : "FEHLER"}: ${entry.detail.replace(/\|/g, "/")} |`)];
writeFileSync(new URL("release-sicht-report.json", OUT), JSON.stringify({ date: new Date().toISOString(), base: BASE, checks: results.length, failed: failed.length,
  unstubbedRequests: [...unstubbed], blockedExternalOrigins: [...blockedExternal], results }, null, 2));
writeFileSync(new URL("release-sicht-report.md", OUT), `# Release-Sicht beider Marken (synthetisch, lokal)\n\n${results.length} Prüfungen, ${failed.length} Abweichungen. Kein echter Screenreader.\n\n${table.join("\n")}\n`);
console.log(`\n${results.length} checks, ${failed.length} failed. Report: ${fileURLToPath(new URL("release-sicht-report.md", OUT))}`);
console.log("Unstubbed API requests:", [...unstubbed].join(", ") || "none", "· Blocked external origins:", [...blockedExternal].join(", ") || "none");
if (failed.length) process.exitCode = 1;

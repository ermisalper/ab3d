// Optional local browser check (not part of `pnpm check`):
//   1. node_modules/.bin/vinext build
//   2. WRANGLER_SEND_METRICS=false node_modules/.bin/wrangler dev -c dist/server/wrangler.json --local --port 4173 --ip 127.0.0.1
//   3. node tests/cappatex-account-retry-browser-check.mjs
// «Erneut prüfen» in the CAPPATEX studio while the account changes, at 320, 390 and 1440 px: a load without a confirmed
// account (own notice, nothing account-bound read or shown, in-tab retry restores the tab draft), and another account or
// a sign-out answering the retry (new session in the same tab, the previous account's details gone from address and view,
// its tab draft unchanged). While the retry's account answer is held back, nothing of the previous account may be seen,
// focused or lost; the same account then gets its state back. Every API answer is a synthetic route stub: no account,
// provider, payment, AI or order.
// Screenshots and the report go to outputs/ (ignored by Git).
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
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
// Optional: repeat single cases (ONLY_VIEWPORT=desktop ONLY_SCENARIO=unbestaetigt REPEAT=10); RUN_TAG keeps parallel reports apart.
const only = name => (process.env[name] || "").split(",").map(item => item.trim()).filter(Boolean);
const [ONLY_VIEWPORT, ONLY_SCENARIO] = [only("ONLY_VIEWPORT"), only("ONLY_SCENARIO")], REPEAT = Math.max(1, Number(process.env.REPEAT) || 1);
const OUT = new URL(`../outputs/produktstart-${process.env.RUN_DATE || "2026-12-14"}/kontowechsel${process.env.RUN_TAG ? `-${process.env.RUN_TAG}` : ""}/`, import.meta.url);
mkdirSync(OUT, { recursive: true });

const DESIGN = "CPX-QUERFORMAT01";
const ACCOUNTS = { A: "operator@example.test", B: "kundin@example.test" };
const STUDIO_PARAMETERS = ["designId", "profileId", "variantId", "quantity", "country", "x", "y", "scale", "side", "products", "preparationId", "resume"];
const preview = encode({ width: 600, height: 400, channels: 4, depth: 8, data: new Uint8Array(600 * 400 * 4).map((_, index) => index % 4 === 3 ? 255 : index % 4 === 0 ? 169 : 80) });
const grey = encode({ width: 400, height: 400, channels: 4, depth: 8, data: new Uint8Array(400 * 400 * 4).fill(214) });
const MESSAGES = {
  designOnly: "Echtes Blanko für deine Gestaltung: Farbe, Grösse und Platzierung sind wählbar. Bestellungen sind noch gesperrt.",
  outage: "Die Verfügbarkeit der Blanko-Produkte konnte gerade nicht bestätigt werden.",
};
const PRODUCTS = ["bella-3480-tde-front", "gildan-64000-opt-front"].map(id => CAPPATEX_DESIGN_PROFILES.find(profile => profile.id === id)).map(profile => ({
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
const NOTES = {
  switched: "Du bist jetzt mit einem anderen Konto angemeldet. Motive und Entwürfe des vorherigen Kontos werden hier nicht angezeigt; sie bleiben für jenes Konto erhalten.",
  "signed-out": "Du bist abgemeldet. Motive und Entwürfe erscheinen erst nach der Anmeldung wieder; sie bleiben für dein Konto erhalten.",
};
// "unbestaetigt": A's draft exists, the next load gets a 500 from the account check, then A is confirmed again.
// "wechsel" / "abgemeldet": A's draft exists, the catalogue is down, then another account or a sign-out answers the retry.
// "wechsel-sichtbar": no draft; A's motif from the link is visible during the outage when another account answers.
// "unbestaetigt-nach-anzeige": the same, but the retry's account check fails (500): new session with the account notice.
// "verzoegert-gleich" / "verzoegert-wechsel": the same start with an unsent idea; the retry's account answer is held back,
// then the same account or another one answers.
const SCENARIOS = [
  { name: "unbestaetigt", answer: "error", session: "A", draft: true },
  { name: "wechsel", answer: "B", session: "B", restart: "switched", draft: true },
  { name: "abgemeldet", answer: "signed-out", session: null, restart: "signed-out", draft: true },
  { name: "wechsel-sichtbar", answer: "B", session: "B", restart: "switched", draft: false },
  { name: "unbestaetigt-nach-anzeige", answer: "error", session: "A", restart: null, draft: false },
  { name: "verzoegert-gleich", answer: "A", session: "A", restart: null, draft: false, delayed: true },
  { name: "verzoegert-wechsel", answer: "B", session: "B", restart: "switched", draft: false, delayed: true },
];
const IDEA = "Unversendete Idee: eine alpine Blume als ruhige Linienzeichnung";
const VIEWPORTS = [{ name: "320", width: 320, height: 740 }, { name: "390", width: 390, height: 844 }, { name: "desktop", width: 1440, height: 900 }];

const results = [], unstubbed = new Set(), blockedExternal = new Set();
const record = entry => { results.push(entry); console.log(`${entry.ok ? "OK  " : "FAIL"} ${entry.viewport} ${entry.scenario} · ${entry.check} · ${entry.detail}`); };

const browser = await chromium.launch();
try {
  for (const viewport of VIEWPORTS.filter(item => !ONLY_VIEWPORT.length || ONLY_VIEWPORT.includes(item.name))) {
    for (const scenario of SCENARIOS.filter(item => !ONLY_SCENARIO.length || ONLY_SCENARIO.includes(item.name)).flatMap(item => Array(REPEAT).fill(item))) {
      const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 2 });
      const page = await context.newPage(), errors = [], writes = [], failedLoads = [], expectedLoads = new Set(), ownedReads = [];
      // account: who /api/account confirms ("error" = 500); session: whose cookie the motif routes see.
      // hold: a promise that keeps the account answer back until the scenario releases it.
      const state = { account: "A", session: "A", catalogUp: true, hold: null };
      let accountChecks = 0;
      page.on("pageerror", error => errors.push(error.message));
      page.on("console", message => { if (message.type() === "error" && !/^Failed to load resource/.test(message.text())) errors.push(message.text()); });
      page.on("response", response => {
        if (response.status() < 400) return;
        const url = new URL(response.url()), path = url.pathname, status = response.status();
        // Expected and named in the report: the deliberate outage or account answer of this scenario, and the hosting
        // platform's sign-in route, which the local server does not provide (prefetch of the account link).
        const expected = (path === "/api/cappatex/catalog" && status === 503) || (path === "/api/account" && status === 500 && scenario.answer === "error")
          || (path === "/api/account" && status === 401 && scenario.answer === "signed-out") || (path === "/signin-with-chatgpt.rsc" && status === 404);
        (expected ? expectedLoads.add.bind(expectedLoads) : failedLoads.push.bind(failedLoads))(`${status} ${path}`);
      });
      await page.route("**/*", async route => {
        const request = route.request(), url = new URL(request.url());
        const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
        if (url.hostname === "images.printify.com") return route.fulfill({ status: 200, contentType: "image/png", body: Buffer.from(grey) });
        if (url.origin !== new URL(BASE).origin) { blockedExternal.add(url.origin); return route.abort(); }
        if (!url.pathname.startsWith("/api/")) return route.continue();
        if (request.method() !== "GET") { writes.push(`${request.method()} ${url.pathname}`); return json({ error: "Im Browsertest gesperrt." }, 405); }
        if (url.pathname === "/api/account") {
          accountChecks++;
          if (state.hold) await state.hold;
          if (state.account === "signed-out") return json({ error: "Bitte zuerst anmelden." }, 401);
          if (state.account === "error") return json({ error: "Das Token-Konto ist momentan nicht erreichbar." }, 500);
          return json({ account: { email: ACCOUNTS[state.account], cappatexGeneration: { enabled: false, pilotOwner: false },
            cappatexUpload: { enabled: false }, capabilities: { canDownloadHd: false } } });
        }
        if (url.pathname === "/api/cappatex/catalog") return state.catalogUp ? json({ products: PRODUCTS, checkoutEnabled: false, message: MESSAGES.designOnly })
          : json({ products: [], checkoutEnabled: false, message: MESSAGES.outage }, 503);
        if (/^\/api\/cappatex\/(designs|artwork|preparations)\//.test(url.pathname)) {
          ownedReads.push(url.pathname);
          if (state.session !== "A") return json({ error: "Dieses Motiv ist nicht verfügbar." }, 404);
          if (url.pathname === `/api/cappatex/designs/${DESIGN}`) return json({ designId: DESIGN, width: 2400, height: 1600, previewWidth: 600, previewHeight: 400,
            previewUrl: `/api/cappatex/artwork/${DESIGN}`, source: "upload", canDownloadOriginal: false });
          if (url.pathname === `/api/cappatex/artwork/${DESIGN}`) return route.fulfill({ status: 200, contentType: "image/png", headers: { "Cache-Control": "private, no-store" }, body: Buffer.from(preview) });
        }
        unstubbed.add(`${request.method()} ${url.pathname}`);
        return json({ error: "Im Browsertest nicht nachgebildet." }, 404);
      });
      const meta = { viewport: viewport.name, scenario: scenario.name };
      const idle = () => page.waitForFunction(() => document.querySelector(".cappatex-flow-steps button")?.disabled === false);
      const drafts = () => page.evaluate(() => Object.fromEntries(Object.keys(sessionStorage).filter(key => key.startsWith("cappatex-draft-v1:")).sort()
        .map(key => [key, sessionStorage.getItem(key)])));
      const motifOnPage = () => page.evaluate(id => [...document.querySelectorAll("img")].filter(image => (image.getAttribute("src") || "").includes(id)).length, DESIGN);
      const editorReady = (timeout = 30_000) => page.waitForFunction(() => { const image = document.querySelector('[alt="Dein unverändertes Motiv in der Druckfläche"]');
        return image?.complete && image.naturalWidth === 600 && getComputedStyle(image).opacity === "1"; }, undefined, { timeout });
      const layout = selector => page.evaluate(selector => {
        const element = document.querySelector(selector);
        if (!element) return null;
        const box = element.getBoundingClientRect(), button = element.querySelector("button")?.getBoundingClientRect();
        return { visible: element.checkVisibility(), heading: element.querySelector("h3")?.textContent || "", text: element.textContent.replace(/\s+/g, " ").trim(),
          left: box.left, right: box.right, overflow: document.documentElement.scrollWidth - window.innerWidth,
          button: button ? { height: button.height, width: button.width, inside: button.left >= box.left - 1 && button.right <= box.right + 1 } : null };
      }, selector);
      const studioParameters = () => STUDIO_PARAMETERS.filter(key => new URL(page.url()).searchParams.has(key));
      // Click a «Erneut prüfen» and wait until every check it started (also a new session's first one) has finished.
      // The new elements are not awaited, so a missing notice is reported as a finding instead of a timeout.
      const retryWith = async selector => {
        const before = accountChecks;
        await page.locator(selector).click();
        for (const end = Date.now() + 15_000; accountChecks === before;) { if (Date.now() > end) throw new Error("no account check after the click"); await page.waitForTimeout(50); }
        await idle();
      };
      const editorShown = () => editorReady(10_000).then(() => true, () => false);
      // Wait until a (smooth) scroll has come to rest, then ask the page what a person sees at the explanation.
      const settled = () => page.evaluate(() => new Promise(resolve => {
        let last = -1, still = 0;
        const frame = () => { if (window.scrollY === last) { if (++still >= 6) return resolve(); } else { still = 0; last = window.scrollY; } requestAnimationFrame(frame); };
        requestAnimationFrame(frame);
      }));
      const seen = selector => page.evaluate(selector => {
        const element = document.querySelector(selector);
        if (!element) return null;
        const box = element.getBoundingClientRect();
        const readable = y => { const hit = document.elementFromPoint(box.left + 8, y); return Boolean(hit && element.contains(hit)); };
        return { top: Math.round(box.top), bottom: Math.round(box.bottom), first: readable(box.top + 6), last: readable(box.bottom - 6), focused: document.activeElement === element };
      }, selector);
      try {
        if (scenario.draft) {
          // A's tab draft: the motif link on the tank top, saved in this tab by the studio itself.
          await page.goto(`${BASE}${motifLink}`, { waitUntil: "networkidle" });
          await editorReady();
          await page.waitForFunction(() => Object.keys(sessionStorage).some(key => key.startsWith("cappatex-draft-v1:")));
          await idle();
        } else {
          // No draft: the catalogue is down from the start, A's motif from the link is shown on its own.
          state.catalogUp = false;
          await page.goto(`${BASE}${motifLink}`, { waitUntil: "networkidle" });
          await page.waitForFunction(() => document.querySelector(".cappatex-catalog-notice")?.getAttribute("data-catalog-state") === "unavailable");
          await idle();
          const shown = await page.waitForFunction(() => { const image = document.querySelector("img.cappatex-artwork-only");
            return image?.complete && image.naturalWidth === 600 && image.checkVisibility(); }, undefined, { timeout: 10_000 }).then(() => true, () => false);
          const stored = Object.keys(await drafts()).length;
          record({ ...meta, check: "Ausgangslage: Motiv von A beim Katalogausfall sichtbar, kein Tab-Entwurf", ok: shown && !stored,
            detail: `Motiv ${shown ? "sichtbar" : "fehlt"}, ${stored} Entwurf im Tab` });
        }
        const draftsOfA = await drafts();

        if (scenario.delayed) {
          // What a person can see and reach of A: visible motif images, focusable elements in product choice and workspace
          // (focus is tried without scrolling and given back), the unsent idea and the status line.
          const look = () => page.evaluate(id => {
            const regions = [...document.querySelectorAll(".cappatex-workspace, .cappatex-comparison")];
            const focusable = regions.flatMap(region => [...region.querySelectorAll("*")])
              .filter(element => { element.focus?.({ preventScroll: true }); return document.activeElement === element; }).length;
            document.activeElement?.blur?.();
            const status = document.querySelector(".cappatex-account-check"), box = status?.getBoundingClientRect();
            return { motifs: [...document.querySelectorAll("img")].filter(image => (image.getAttribute("src") || "").includes(id) && image.checkVisibility()).length,
              focusable, idea: document.querySelector(".cappatex-prompt textarea")?.value ?? null,
              status: status?.checkVisibility() ? status.textContent : "", overflow: document.documentElement.scrollWidth - window.innerWidth,
              statusBox: box ? { left: box.left, right: box.right } : null };
          }, DESIGN);
          await page.locator(".cappatex-flow-steps li:nth-child(1) button").click();
          await page.locator(".cappatex-prompt textarea").fill(IDEA);
          await page.locator(".cappatex-flow-steps li:nth-child(2) button").click();
          const ready = await look(), link = page.url(), readsBefore = ownedReads.length, checks = accountChecks;
          let release;
          state.hold = new Promise(resolve => { release = resolve; });
          state.catalogUp = true;
          await page.evaluate(() => { window.__sameTab = true; });
          await page.locator(".cappatex-catalog-notice button").click();
          for (const end = Date.now() + 15_000; accountChecks === checks;) { if (Date.now() > end) throw new Error("no account check after the click"); await page.waitForTimeout(50); }
          await page.waitForTimeout(300);
          const pending = await look();
          record({ ...meta, check: "Antwort ausstehend: kein Bild von A sichtbar", ok: ready.motifs === 1 && pending.motifs === 0,
            detail: `vorher ${ready.motifs}, während der Prüfung ${pending.motifs}` });
          record({ ...meta, check: "Antwort ausstehend: Produktwahl, Motiv, Eingaben und Speicherschritt nicht fokussierbar", ok: ready.focusable > 0 && pending.focusable === 0,
            detail: `fokussierbar vorher ${ready.focusable}, während der Prüfung ${pending.focusable}` });
          record({ ...meta, check: "Antwort ausstehend: Idee erhalten, Statuszeile sichtbar", ok: pending.idea === IDEA && pending.status.startsWith("Dein Konto wird geprüft …"),
            detail: `Idee ${pending.idea === IDEA ? "erhalten" : "verändert"} · ${pending.status || "keine Statuszeile"}` });
          record({ ...meta, check: "Antwort ausstehend: Adresse, Tab und Abrufe unverändert, kein seitliches Überlaufen",
            ok: page.url() === link && isDeepStrictEqual(await drafts(), draftsOfA) && ownedReads.length === readsBefore && pending.overflow <= 0
              && Boolean(pending.statusBox) && pending.statusBox.left >= 0 && pending.statusBox.right <= viewport.width,
            detail: `Adresse ${page.url() === link ? "unverändert" : "verändert"}, Motivabrufe ${ownedReads.length - readsBefore}, Überlauf ${pending.overflow} px` });
          await page.screenshot({ path: fileURLToPath(new URL(`${scenario.name}-wartet-${viewport.name}.png`, OUT)) });
          Object.assign(state, { account: scenario.answer, session: scenario.session, hold: null });
          release();
          if (scenario.restart) for (const end = Date.now() + 15_000; accountChecks < checks + 2;) { if (Date.now() > end) throw new Error("no new session check"); await page.waitForTimeout(50); }
          await idle();
          const sameTab = await page.evaluate(() => window.__sameTab === true);
          if (!scenario.restart) {
            const editor = await editorShown(), status = await page.locator(".cappatex-account-check").count();
            await page.screenshot({ path: fileURLToPath(new URL(`${scenario.name}-danach-${viewport.name}.png`, OUT)) });
            await page.locator(".cappatex-flow-steps li:nth-child(1) button").click();
            const idea = page.locator(".cappatex-prompt textarea");
            const reachable = await idea.evaluate(element => { element.focus({ preventScroll: true }); return document.activeElement === element && element.checkVisibility(); });
            record({ ...meta, check: "Dasselbe Konto: Motiv auf dem Produkt wieder sichtbar, Idee erhalten und erreichbar",
              ok: sameTab && editor && !status && reachable && await idea.inputValue() === IDEA,
              detail: `${sameTab ? "ohne Neuladen" : "neu geladen"}, Motiv ${editor ? "auf dem Produkt" : "fehlt"}, Statuszeile ${status ? "noch da" : "weg"}, Idee ${reachable ? "erreichbar" : "nicht erreichbar"}` });
          } else {
            await settled();
            const view = await seen(`[data-restart="${scenario.restart}"]`), shown = await motifOnPage();
            const idea = await page.locator(".cappatex-prompt textarea").inputValue(), status = await page.locator(".cappatex-account-check").count();
            record({ ...meta, check: "Anderes Konto: neue Sitzung wie bisher, Erklärung lesbar und fokussiert, nichts von A",
              ok: sameTab && Boolean(view?.first && view.last && view.focused) && shown === 0 && idea === "" && !status && ownedReads.length === readsBefore
                && !studioParameters().length,
              detail: `${sameTab ? "ohne Neuladen" : "neu geladen"}, Erklärung ${view ? `${view.top}–${view.bottom} px, Fokus ${view.focused ? "ja" : "nein"}` : "fehlt"}, Motivbilder ${shown}, Idee ${idea ? "noch da" : "leer"}, Motivabrufe ${ownedReads.length - readsBefore}` });
            await page.screenshot({ path: fileURLToPath(new URL(`${scenario.name}-danach-${viewport.name}.png`, OUT)) });
          }
        } else if (scenario.name === "unbestaetigt") {
          Object.assign(state, { account: scenario.answer, session: scenario.session });
          const link = page.url(), readsBefore = ownedReads.length;
          await page.reload({ waitUntil: "networkidle" });
          await idle();
          const notice = await layout(".cappatex-account-notice");
          record({ ...meta, check: "Kontohinweis sichtbar und eindeutig benannt", ok: Boolean(notice?.visible && notice.heading === "Konto gerade nicht bestätigt"),
            detail: notice ? notice.text.slice(0, 120) : "fehlt" });
          record({ ...meta, check: "Kein seitliches Überlaufen", ok: Boolean(notice) && notice.overflow <= 0 && notice.left >= 0 && notice.right <= viewport.width,
            detail: notice ? `Überlauf ${notice.overflow} px, Hinweis ${Math.round(notice.left)}–${Math.round(notice.right)} px` : "fehlt" });
          record({ ...meta, check: "«Erneut prüfen» gut antippbar", ok: Boolean(notice?.button && notice.button.height >= 40 && notice.button.inside),
            detail: notice?.button ? `${Math.round(notice.button.width)} × ${Math.round(notice.button.height)} px` : "fehlt" });
          const shown = await motifOnPage(), now = await drafts(), alerts = await page.locator(".cappatex-error").count(), panel = await page.locator("#cappatex-recovery-heading").count();
          record({ ...meta, check: "Ohne bestätigtes Konto nichts Kontogebundenes gelesen, gezeigt oder gespeichert",
            ok: ownedReads.length === readsBefore && shown === 0 && isDeepStrictEqual(now, draftsOfA) && page.url() === link && !writes.length,
            detail: `Motivabrufe ${ownedReads.length - readsBefore}, Motivbilder ${shown}, Tab-Entwurf ${isDeepStrictEqual(now, draftsOfA) ? "unverändert" : "verändert"}, Adresse ${page.url() === link ? "unverändert" : "verändert"}` });
          record({ ...meta, check: "Eine Erklärung: kein zusätzlicher Fehler, kein Wiederherstellungsfeld", ok: alerts === 0 && panel === 0, detail: `Fehler ${alerts}, Wiederherstellungsfeld ${panel}` });
          const fresh = await seen(".cappatex-account-notice");
          record({ ...meta, check: "Frisch geladene Seite: Hinweis nimmt den Fokus nicht", ok: Boolean(fresh) && !fresh.focused, detail: fresh ? `Fokus ${fresh.focused ? "auf dem Hinweis" : "unverändert"}` : "kein Hinweis" });
          if (notice) await page.locator(".cappatex-account-notice").scrollIntoViewIfNeeded();
          await page.screenshot({ path: fileURLToPath(new URL(`${scenario.name}-${viewport.name}.png`, OUT)) });

          if (!notice?.button) record({ ...meta, check: "Erneut prüfen im selben Tab: Motiv und Tab-Entwurf von A zurück, nur Lesezugriffe", ok: false, detail: "kein Kontohinweis mit «Erneut prüfen»" });
          else {
            state.account = "A";
            await page.evaluate(() => { window.__sameTab = true; });
            await retryWith(".cappatex-account-notice button");
            const editor = await editorShown(), noticeLeft = await page.locator(".cappatex-account-notice").count();
            const sameTab = await page.evaluate(() => window.__sameTab === true), restored = await drafts();
            const parsed = entries => Object.fromEntries(Object.entries(entries).map(([key, value]) => [key, JSON.parse(value)]));
            record({ ...meta, check: "Erneut prüfen im selben Tab: Motiv und Tab-Entwurf von A zurück, nur Lesezugriffe",
              ok: sameTab && editor && !noticeLeft && isDeepStrictEqual(parsed(restored), parsed(draftsOfA)) && !writes.length,
              detail: `${sameTab ? "ohne Neuladen" : "neu geladen"}, Motiv ${editor ? "auf dem Produkt" : "fehlt"}, Kontohinweis ${noticeLeft ? "noch da" : "weg"}, Entwurf ${isDeepStrictEqual(parsed(restored), parsed(draftsOfA)) ? "gleich" : "abweichend"}, Schreibzugriffe ${writes.join(", ") || "keine"}` });
            await page.screenshot({ path: fileURLToPath(new URL(`${scenario.name}-nach-retry-${viewport.name}.png`, OUT)) });
          }
        } else {
          if (scenario.draft) {
            state.catalogUp = false;
            await page.reload({ waitUntil: "networkidle" });
            await page.waitForFunction(() => document.querySelector(".cappatex-catalog-notice")?.getAttribute("data-catalog-state") === "unavailable");
            await idle();
          }
          if (await page.locator("#studio").getAttribute("data-stage") !== "2") await page.locator(".cappatex-flow-steps li:nth-child(2) button").click();
          const before = await drafts(), link = page.url();
          Object.assign(state, { account: scenario.answer, session: scenario.session, catalogUp: true });
          await page.evaluate(() => { window.__sameTab = true; });
          const readsBefore = ownedReads.length;
          await retryWith(".cappatex-catalog-notice button");
          // The clicked button left with the previous session: its explanation must be readable without scrolling.
          const explanation = scenario.restart ? `[data-restart="${scenario.restart}"]` : ".cappatex-account-notice";
          await settled();
          const view = await seen(explanation);
          record({ ...meta, check: "Erklärung direkt nach dem Klick lesbar (nicht unter der Kopfzeile) und fokussiert", ok: Boolean(view?.first && view.last && view.focused),
            detail: view ? `${view.top}–${view.bottom} px, erste Zeile ${view.first ? "lesbar" : "verdeckt"}, letzte Zeile ${view.last ? "lesbar" : "verdeckt"}, Fokus ${view.focused ? "ja" : "nein"}` : "keine Erklärung" });
          const sameTab = await page.evaluate(() => window.__sameTab === true), note = await layout(explanation);
          record({ ...meta, check: "Neue Sitzung im selben Tab mit klarem Hinweis", ok: sameTab && Boolean(note?.visible)
            && (scenario.restart ? note.text === NOTES[scenario.restart] : note.heading === "Konto gerade nicht bestätigt"),
            detail: `${sameTab ? "ohne Neuladen" : "neu geladen"} · ${note ? note.text.slice(0, 100) : "kein Hinweis"}` });
          const left = studioParameters();
          if (scenario.restart) record({ ...meta, check: "Adresse ohne Studio-Angaben des vorherigen Kontos", ok: !left.length && new URL(page.url()).hash === "#studio",
            detail: left.length ? `noch: ${left.join(", ")}` : `bereinigt (${new URL(page.url()).pathname}${new URL(page.url()).hash})` });
          else record({ ...meta, check: "Unbestätigt: Adresse bleibt für eine spätere Prüfung unverändert", ok: page.url() === link,
            detail: page.url() === link ? "unverändert" : `verändert: ${left.join(", ") || "ohne Studio-Angaben"}` });
          const shown = await motifOnPage();
          record({ ...meta, check: "Nichts vom vorherigen Konto sichtbar oder abgefragt", ok: shown === 0 && ownedReads.length === readsBefore,
            detail: `Motivbilder ${shown}, Motivabrufe nach dem Wechsel ${ownedReads.length - readsBefore}` });
          const after = await drafts();
          record({ ...meta, check: "Tab-Entwurf des vorherigen Kontos unverändert, kein neuer Entwurf", ok: isDeepStrictEqual(after, before) && isDeepStrictEqual(before, draftsOfA),
            detail: `${Object.keys(after).length} Entwurf im Tab, ${isDeepStrictEqual(after, before) ? "Byte für Byte gleich" : "verändert"}` });
          record({ ...meta, check: "Kein seitliches Überlaufen", ok: Boolean(note) && note.overflow <= 0 && note.left >= 0 && note.right <= viewport.width,
            detail: note ? `Überlauf ${note.overflow} px, Hinweis ${Math.round(note.left)}–${Math.round(note.right)} px` : "fehlt" });
          if (scenario.name === "abgemeldet") {
            const hint = await page.locator("#cappatex-generation-hint").textContent();
            record({ ...meta, check: "Hinweis zur Anmeldung statt Erstellung", ok: hint === "Bitte melde dich an, um ein Motiv zu erstellen.", detail: hint || "fehlt" });
          }
          await page.screenshot({ path: fileURLToPath(new URL(`${scenario.name}-${viewport.name}.png`, OUT)) });
        }
        record({ ...meta, check: "Keine Skriptfehler, keine unerwarteten Ladefehler, keine Schreibzugriffe", ok: !errors.length && !failedLoads.length && !writes.length,
          detail: `${[...errors, ...failedLoads, ...writes].join(" | ").slice(0, 160) || "keine"}${expectedLoads.size ? ` · erwartet: ${[...expectedLoads].join(", ")}` : ""}` });
      } catch (error) {
        record({ ...meta, check: "Ablauf", ok: false, detail: error.message.split("\n")[0].slice(0, 160) });
      } finally { await context.close(); }
    }
  }
} finally { await browser.close(); }

if (!results.length) throw new Error("no case matches ONLY_VIEWPORT/ONLY_SCENARIO");
const failed = results.filter(entry => !entry.ok);
const table = ["| Viewport | Fall | Prüfung | Ergebnis |", "|---|---|---|---|", ...results.map(entry => `| ${entry.viewport} | ${entry.scenario} | ${entry.check} | ${entry.ok ? "OK" : "FEHLER"}: ${entry.detail.replace(/\|/g, "/")} |`)];
writeFileSync(new URL("kontowechsel-report.json", OUT), JSON.stringify({ date: new Date().toISOString(), base: BASE, checks: results.length, failed: failed.length,
  unstubbedRequests: [...unstubbed], blockedExternalOrigins: [...blockedExternal], results }, null, 2));
writeFileSync(new URL("kontowechsel-report.md", OUT), `# CAPPATEX «Erneut prüfen» bei Kontowechsel (synthetisch, lokal)\n\n${results.length} Prüfungen, ${failed.length} Abweichungen.\n\n${table.join("\n")}\n`);
console.log(`\n${results.length} checks, ${failed.length} failed. Report: ${fileURLToPath(new URL("kontowechsel-report.md", OUT))}`);
console.log("Unstubbed API requests:", [...unstubbed].join(", ") || "none", "· Blocked external origins:", [...blockedExternal].join(", ") || "none");
if (failed.length) process.exitCode = 1;

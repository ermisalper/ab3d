// Optional local browser walkthrough for AB3D (not part of `pnpm check`):
//   1. node_modules/.bin/vinext build
//   2. WRANGLER_SEND_METRICS=false node_modules/.bin/wrangler dev -c dist/server/wrangler.json --local --port 4173 --ip 127.0.0.1
//   3. node tests/ab3d-produktstart-browser-check.mjs
// Checks the AB3D pages at 320, 390 and 1440 px: page loads, headline, no horizontal scrolling, no script
// errors, brand-own navigation and legal pages, the shop/custom-object paths and the collection states.
// Browser API calls get synthetic answers (signed out). The server-side Shopify read is not stubbed: without
// network access it fails, which is exactly the "collection not reachable" state. No account, inquiry,
// payment, AI generation or order is created.
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE_URL || "http://127.0.0.1:4173";
const OUT = new URL(`../outputs/produktstart-${process.env.RUN_DATE || "2026-12-10"}/ab3d/`, import.meta.url);
mkdirSync(OUT, { recursive: true });

const unstubbed = new Set(), blockedExternal = new Set(), results = [];
const record = entry => { results.push(entry); console.log(`${entry.ok ? "OK  " : "FAIL"} ${entry.viewport} ${entry.page} ${entry.check} ${entry.detail}`); };

async function stub(route) {
  const request = route.request(), url = new URL(request.url());
  if (url.origin !== new URL(BASE).origin) { blockedExternal.add(url.origin); return route.abort(); }
  if (!url.pathname.startsWith("/api/")) return route.continue();
  const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  // The planner of the local Worker follows fixed rules for signed-out visitors: no AI request, no cost.
  if (request.method() === "POST" && url.pathname === "/api/design-agent") return route.continue();
  if (request.method() !== "GET") { unstubbed.add(`${request.method()} ${url.pathname}`); return json({ error: "Im Browsertest nicht nachgebildet." }, 405); }
  if (url.pathname === "/api/account") return json({ error: "Anmeldung erforderlich" }, 401);
  unstubbed.add(`GET ${url.pathname}`);
  return json({ error: "Im Browsertest nicht nachgebildet." }, 404);
}

const PAGES = [
  { path: "/", name: "Startseite" },
  { path: "/?produkt=synthetischer-direktlink", name: "Produkt-Direktlink" },
  { path: "/studio", name: "3D-Studio" },
  { path: "/modelle", name: "Modellgalerie" },
  { path: "/sammlung", name: "Eigene Modelle", protected: true },
  { path: "/kontakt", name: "Kontakt" },
  { path: "/recht", name: "Rechtliches" },
  { path: "/konto", name: "Konto", protected: true },
];
const VIEWPORTS = [{ name: "320", width: 320, height: 720 }, { name: "390", width: 390, height: 844 }, { name: "desktop", width: 1440, height: 900 }];

const browser = await chromium.launch();
try {
  for (const viewport of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 2, locale: "de-CH", reducedMotion: "reduce" });
    await context.route("**/*", stub);
    for (const entry of PAGES) {
      const page = await context.newPage(), errors = [];
      page.on("pageerror", error => errors.push(error.message));
      const meta = { viewport: viewport.name, page: entry.name };
      const response = await page.goto(`${BASE}${entry.path}`, { waitUntil: "domcontentloaded" });
      await page.waitForLoadState("load").catch(() => {});
      await page.waitForTimeout(400);
      if (entry.protected) {
        // Signed out, protected pages send the visitor to the platform sign-in (not the email-code login, which stays off).
        // That platform route does not exist in the local Worker, so only the redirect itself is checked here.
        const landed = new URL(page.url());
        record({ ...meta, check: "Abgemeldet: Weiterleitung zur Plattform-Anmeldung", ok: landed.pathname === "/signin-with-chatgpt" && landed.searchParams.get("return_to") === entry.path,
          detail: `${landed.pathname}?return_to=${landed.searchParams.get("return_to")}` });
        await page.close();
        continue;
      }
      record({ ...meta, check: "HTTP-Status", ok: response?.status() === 200, detail: String(response?.status()) });
      const facts = await page.evaluate(() => {
        const h1 = document.querySelector("h1"), rect = h1?.getBoundingClientRect();
        const brandLinks = [...document.querySelectorAll("header a")].map(link => link.getAttribute("href") || "");
        return { h1: h1?.textContent?.replace(/\s+/g, " ").trim() || "", h1Visible: Boolean(rect && rect.width > 0 && rect.height > 0),
          scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth, brandLinks,
          signIn: [...document.querySelectorAll("a")].filter(link => /anmelden/i.test(link.textContent || "")).map(link => link.getAttribute("href") || ""),
          brand: document.body.className };
      });
      record({ ...meta, check: "Überschrift sichtbar", ok: facts.h1Visible && facts.h1.length > 0, detail: facts.h1.slice(0, 70) || "keine h1" });
      record({ ...meta, check: "Kein horizontales Scrollen", ok: facts.scrollWidth <= facts.innerWidth + 1, detail: `scrollWidth ${facts.scrollWidth} / Viewport ${facts.innerWidth}` });
      record({ ...meta, check: "AB3D-Marke, keine CAPPATEX-Links in der Kopfzeile", ok: /brand-ab3d/.test(facts.brand) && !facts.brandLinks.some(href => href.startsWith("/cappatex")),
        detail: facts.brandLinks.filter(href => href.startsWith("/")).slice(0, 8).join(" ") });
      record({ ...meta, check: "Anmeldung führt nicht zum E-Mail-Code-Login", ok: facts.signIn.every(href => !href.startsWith("/anmelden")),
        detail: facts.signIn.join(" ") || "kein Anmeldelink" });

      if (entry.path === "/") {
        const empty = await page.locator(".catalog-empty").textContent().catch(() => "");
        record({ ...meta, check: "Kollektion ohne Shopify-Antwort", ok: /gerade nicht erreichbar/.test(empty) && !/synchronisiert/.test(empty),
          detail: empty.replace(/\s+/g, " ").trim().slice(0, 90) });
        const paths = await page.locator(".ab-path-compare article h3").allTextContents();
        record({ ...meta, check: "Shopartikel und eigenes Objekt getrennt erklärt", ok: paths.join("|") === "Shopartikel|Eigenes Objekt", detail: paths.join(" | ") });
        await page.screenshot({ path: fileURLToPath(new URL(`startseite-${viewport.name}.png`, OUT)) });
        await page.locator("#kollektion").scrollIntoViewIfNeeded();
        await page.waitForTimeout(200);
        await page.screenshot({ path: fileURLToPath(new URL(`kollektion-${viewport.name}.png`, OUT)) });
        await page.locator(".ab-path-compare").scrollIntoViewIfNeeded();
        await page.waitForTimeout(200);
        await page.screenshot({ path: fileURLToPath(new URL(`shop-oder-anfrage-${viewport.name}.png`, OUT)) });
      }
      if (entry.path.startsWith("/?produkt=")) {
        // The notice must be readable right away: inside the window and not covered by the sticky header.
        const notice = await page.evaluate(() => {
          const node = document.querySelector(".ab-link-notice"); if (!node) return null;
          const rect = node.getBoundingClientRect(), hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
          return { text: node.textContent.replace(/\s+/g, " ").trim(), inside: rect.top >= 0 && rect.bottom <= innerHeight, uncovered: Boolean(hit && node.contains(hit)) };
        });
        record({ ...meta, check: "Hinweis zum nicht öffnenden Produktlink", ok: Boolean(notice?.inside && notice.uncovered && /lässt sich gerade nicht öffnen/.test(notice.text)),
          detail: notice ? `${notice.inside ? "im Fenster" : "ausserhalb"}, ${notice.uncovered ? "frei" : "verdeckt"}: ${notice.text.slice(0, 80)}` : "kein Hinweis" });
        await page.screenshot({ path: fileURLToPath(new URL(`direktlink-${viewport.name}.png`, OUT)) });
      }
      if (entry.path === "/studio") {
        const gaps = await page.$$eval(".creation-card", cards => cards.map(card => card.querySelector(".creation-art").getBoundingClientRect().top - card.getBoundingClientRect().top));
        record({ ...meta, check: "Vorlagenbilder beginnen alle oben an der Karte", ok: gaps.length === 14 && gaps.every(gap => gap <= 2), detail: `${gaps.length} Karten, grösster Abstand ${Math.max(...gaps).toFixed(1)}px` });
        await page.screenshot({ path: fileURLToPath(new URL(`studio-${viewport.name}.png`, OUT)) });
        // Signing in leaves the page. The local Worker has no platform sign-in, so only the way there and back is checked.
        await page.locator(".creation-card", { hasText: "Blumentopf" }).click();
        await page.getByRole("button", { name: "Breite Form mit Untersetzer" }).click();
        await page.getByRole("button", { name: "Idee mit KI planen" }).click();
        await page.locator(".agent-options button").first().waitFor();
        for (let step = 0; step < 10 && !await page.locator(".approve-plan").count(); step++) {
          const question = await page.locator(".agent-question-title").textContent();
          await page.locator(".agent-options button").first().click();
          await page.locator(".agent-next").click();
          await page.waitForFunction(before => document.querySelector(".agent-question-title")?.textContent !== before, question);
        }
        await page.locator(".approve-plan").click();
        const inquiry = await page.evaluate(() => {
          const box = document.querySelector(".studio-direct-inquiry"), [chat, mail] = box ? [...box.querySelectorAll("a.button")] : [];
          const text = box?.querySelector("pre")?.textContent || "";
          return { text, chat: chat ? new URL(chat.href).searchParams.get("text") === text && chat.href.startsWith("https://wa.me/") : false, mail: mail?.href.startsWith("mailto:") ?? false,
            generate: document.querySelectorAll(".generate-button").length, overflow: document.documentElement.scrollWidth - innerWidth };
        });
        record({ ...meta, check: "Abgemeldet: Plan geht per WhatsApp oder E-Mail statt in die Modellerstellung", ok: /Produkt: Blumentopf/.test(inquiry.text) && inquiry.chat && inquiry.mail && inquiry.generate === 0 && inquiry.overflow <= 1,
          detail: inquiry.text.replace(/\s+/g, " ").slice(0, 90) });
        await page.locator(".studio-direct-inquiry").scrollIntoViewIfNeeded();
        await page.waitForTimeout(200);
        await page.screenshot({ path: fileURLToPath(new URL(`studio-anfrage-${viewport.name}.png`, OUT)) });
        await page.locator(".studio-direct-inquiry small a").click();
        await page.waitForURL(url => url.pathname === "/signin-with-chatgpt");
        await page.goto(`${BASE}/studio`, { waitUntil: "load" });
        await page.locator(".approve-plan.approved").waitFor({ timeout: 5000 }).catch(() => {});
        const back = await page.evaluate(() => ({ product: document.querySelector(".selected-creation b")?.textContent, idea: document.querySelector("#customer-idea")?.value,
          approved: Boolean(document.querySelector(".approve-plan.approved")), note: document.querySelector(".studio-draft-note")?.textContent, overflow: document.documentElement.scrollWidth - innerWidth }));
        record({ ...meta, check: "Angaben bleiben über die Anmeldung erhalten", ok: back.product === "Blumentopf" && back.idea === "Breite Form mit Untersetzer" && back.approved && /wieder da/.test(back.note) && back.overflow <= 1,
          detail: `${back.product}, ${back.approved ? "Plan übernommen" : "Plan fehlt"}, ${back.note}` });
        await page.locator(".ai-input-panel").screenshot({ path: fileURLToPath(new URL(`studio-nach-anmeldung-${viewport.name}.png`, OUT)) });
      }
      record({ ...meta, check: "Keine Skriptfehler", ok: errors.length === 0, detail: errors.join(" | ").slice(0, 160) || "keine" });
      await page.close();
    }
    await context.close();
  }
} finally { await browser.close(); }

const failed = results.filter(result => !result.ok);
const table = ["| Viewport | Seite | Prüfung | Ergebnis |", "|---|---|---|---|",
  ...results.map(r => `| ${r.viewport} | ${r.page} | ${r.check} | ${r.ok ? "✓" : "✗"} ${String(r.detail).replace(/\|/g, "/")} |`)];
writeFileSync(new URL("ab3d-browser-report.json", OUT), JSON.stringify({ date: new Date().toISOString(), base: BASE, checks: results.length, failed: failed.length,
  unstubbedRequests: [...unstubbed], blockedExternalOrigins: [...blockedExternal], results }, null, 2));
writeFileSync(new URL("ab3d-browser-report.md", OUT), `# AB3D Browserrundgang (synthetisch, lokal)\n\n${results.length} Prüfungen, ${failed.length} Abweichungen.\n\n${table.join("\n")}\n`);
console.log(`\n${results.length} checks, ${failed.length} failed. Report: ${fileURLToPath(new URL("ab3d-browser-report.md", OUT))}`);
console.log("Unstubbed API requests:", [...unstubbed].join(", ") || "none", "· Blocked external origins:", [...blockedExternal].join(", ") || "none");

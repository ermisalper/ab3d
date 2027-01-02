// Optional local browser check (not part of `pnpm check`): node_modules/.bin/vinext build && node tests/cloudflare-ui-browser-check.mjs
// The separate CAPPATEX host with the real Worker, gateway, D1 schema and login routes, but in memory: Miniflare answers every
// request of the browser for a reserved test host. No port, account, provider, mail, payment or outside request. The mail
// provider is a stub that keeps the code; catalogue answers are synthetic. Screenshots go to outputs/ (ignored by Git).
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { encode } from "fast-png";
import { unstable_readConfig } from "wrangler";

registerHooks({ resolve(specifier, context, next) {
  if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const candidate = new URL(`${specifier}.ts`, context.parentURL);
    if (existsSync(candidate)) return next(candidate.href, context);
  }
  return next(specifier, context);
} });
const require = createRequire(import.meta.url), { chromium } = require("playwright");
const { Miniflare } = createRequire(require.resolve("wrangler"))("miniflare");
const { CAPPATEX_DESIGN_PROFILES } = await import("../app/cappatex-design-profiles.ts");
const ORIGIN = "https://pilot.example.test", EMAIL = "kundin@example.test", PREVIEW = "offline_".repeat(5), PILOT = "gildan-64000-opt-front", ID = "CPX-QUERFORMAT01";
const OUT = new URL(`../outputs/cloudflare-ui-${process.env.RUN_DATE || "lokal"}/`, import.meta.url);
mkdirSync(OUT, { recursive: true });
const stage = unstable_readConfig({ config: "cloudflare/wrangler.jsonc", env: "test" });
const modules = ["cloudflare/worker.mjs", "cloudflare/gateway.mjs", ...readdirSync("dist/server", { recursive: true }).filter(name => name.endsWith(".js"))
  .map(name => resolve("dist/server", name))].map(path => ({ type: "ESModule", path: resolve(path) }));
let mailedCode = "";
const outside = [];
const OPEN = { CUSTOMER_AUTH_ENABLED: "true", EMAIL_CODE_LOGIN_ENABLED: "true", CUSTOMER_AUTH_ALLOWED_ORIGINS: ORIGIN, CUSTOMER_AUTH_ENCRYPTION_KEY: "ab".repeat(32),
  EMAIL_CODE_PROVIDER_APPROVED: "true", EMAIL_CODE_MAIL_PROVIDER: "brevo", BREVO_LOGIN_API_KEY: "offline-key", CAPPATEX_LOGIN_FROM_EMAIL: "login@pilot.example.test" };
// Two things the simulator needs, both in memory only. Cloudflare passes the public host name as Host header, Miniflare its own
// loopback address. And Workers reject fetch(…, { redirect: "error" }), which the mail adapter uses: the first check reports
// that as it is; so that the rest of the sign-in can be checked meanwhile, the other hosts replace it with "manual".
const entry = shim => [{ type: "ESModule", path: resolve("cloudflare/check-entry.mjs"), contents: `import "./check-fetch.mjs"; import worker from "./worker.mjs";
export default { fetch(request, env, ctx) { const headers = new Headers(request.headers); headers.set("host", new URL(request.url).host);
  return worker.fetch(new Request(request, { headers }), env, ctx); } };` },
  { type: "ESModule", path: resolve("cloudflare/check-fetch.mjs"), contents: shim ? `const real = globalThis.fetch;
globalThis.fetch = (input, init) => real(input, init?.redirect === "error" ? { ...init, redirect: "manual" } : init);` : "" }, ...modules];
const host = (extra, shim = true) => new Miniflare({ name: stage.name, modules: entry(shim), modulesRoot: resolve("."), compatibilityDate: stage.compatibility_date, compatibilityFlags: stage.compatibility_flags,
  bindings: { ...stage.vars, CAPPATEX_PREVIEW_TOKEN: PREVIEW, ...extra }, d1Databases: { DB: stage.d1_databases[0].database_id }, r2Buckets: { BUCKET: stage.r2_buckets[0].bucket_name },
  host: "127.0.0.1", port: 0, cf: false, outboundService: async request => {
    const url = new URL(request.url);
    if (url.href === "https://api.brevo.com/v3/smtp/email") { mailedCode = (await request.json()).textContent.match(/\d{6}/)[0];
      return Response.json({ messageId: "offline" }, { status: 201 }); }
    outside.push(url.host); return new Response("offline", { status: 503 });
  } });

const grey = Buffer.from(encode({ width: 400, height: 400, channels: 4, depth: 8, data: new Uint8Array(400 * 400 * 4).fill(214) }));
const art = Buffer.from(encode({ width: 600, height: 400, channels: 4, depth: 8, data: new Uint8Array(600 * 400 * 4).fill(90) }));
const profile = CAPPATEX_DESIGN_PROFILES.find(item => item.id === PILOT);
const orderable = { catalogState: "orderable", checkoutEnabled: true, message: "Testkatalog: bestellbar.", products: [{ id: profile.id, name: profile.name, kind: profile.kind,
  profileVersion: profile.version, optionLabel: "Farbe", orderable: true, purchaseReady: true, blockedReason: null, variants: profile.variants.map(variant => ({ ...structuredClone(variant),
    available: true, title: `${variant.color} / ${variant.size}`, price: { amount: "30.00", currencyCode: "CHF" }, orderOptions: [1, 2].map(quantity => ({ country: "CH", quantity, sideSets: [["front"]] })) })) }] };
const empty = { products: [], catalogState: "empty", checkoutEnabled: false, message: "Testkatalog: noch keine Blanko-Produkte." };
const account = { account: { email: EMAIL, tokenBalance: 5, cappatexGeneration: { enabled: true, pilotOwner: false }, cappatexUpload: { enabled: true }, capabilities: { canDownloadHd: false } } };
const motif = { designId: ID, width: 2400, height: 1600, previewWidth: 600, previewHeight: 400, previewUrl: `/api/cappatex/artwork/${ID}`, source: "upload", canDownloadOriginal: false };

const results = [], PLATFORM = /signin-with-chatgpt|signout-with-chatgpt|auth\/callback|myshopify/i;
const check = (name, ok, detail = "") => { results.push({ name, ok: Boolean(ok), detail }); console.log(`${ok ? "OK  " : "FAIL"} ${name}${detail === "" ? "" : ` · ${detail}`}`); };
async function openHost(browser, runtime, viewport, stubs = {}) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, locale: "de-CH", reducedMotion: "reduce" });
  const page = await context.newPage(), seen = [], problems = []; page.setDefaultTimeout(8_000);
  page.on("pageerror", error => problems.push(error.message));
  await context.route("**/*", async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.hostname === "images.printify.com") return route.fulfill({ contentType: "image/png", body: grey });
    if (url.origin !== ORIGIN) { problems.push(`outside ${url.origin}`); return route.abort(); }
    seen.push(`${request.method()} ${url.pathname}`);
    if (Object.hasOwn(stubs, url.pathname)) return stubs[url.pathname] instanceof Buffer ? route.fulfill({ contentType: "image/png", body: stubs[url.pathname] }) : route.fulfill({ json: stubs[url.pathname] });
    const file = fileURLToPath(new URL(`../dist/client${url.pathname}`, import.meta.url));
    if (/\.[a-z0-9]{2,5}$/i.test(url.pathname) && !url.pathname.endsWith(".rsc") && existsSync(file)) return route.fulfill({ path: file });
    // An intercepted request does not carry its cookies yet; take them from the browser's own cookie jar.
    const cookie = (await context.cookies(ORIGIN)).map(item => `${item.name}=${item.value}`).join("; ");
    const response = await runtime.dispatchFetch(request.url(), { method: request.method(), redirect: "manual", body: request.postDataBuffer() ?? undefined,
      headers: { ...await request.allHeaders(), ...(cookie ? { cookie } : {}), authorization: `Bearer ${PREVIEW}` } });
    const headers = Object.fromEntries(response.headers); delete headers["content-encoding"]; delete headers["content-length"];
    if (response.headers.getSetCookie().length) headers["set-cookie"] = response.headers.getSetCookie().join("\n");
    // Playwright does not intercept the request after a redirect, so the page itself opens the next address.
    if (response.status >= 300 && response.status < 400 && headers.location) {
      const next = new URL(headers.location, url).href; delete headers.location;
      return route.fulfill({ status: 200, headers: { ...headers, "content-type": "text/html" }, body: `<!doctype html><script>location.replace(${JSON.stringify(next).replaceAll("<", "\\u003c")})</script>` });
    }
    await route.fulfill({ status: response.status, headers, body: Buffer.from(await response.arrayBuffer()) });
  });
  return { page, context, seen, problems, links: () => page.evaluate(() => [...document.querySelectorAll("a")].map(link => link.getAttribute("href") || "")),
    async close(name) { check(`${name}: no page error, no outside request`, !problems.length, problems.slice(0, 3).join(" | "));
      check(`${name}: platform sign-in, sign-out and Shopify login never requested`, !seen.some(entry => PLATFORM.test(entry)), seen.filter(entry => PLATFORM.test(entry)).join()); await context.close(); } };
}
const go = async (site, path) => { await site.page.goto(`${ORIGIN}${path}`, { waitUntil: "load" }); await site.page.waitForTimeout(350); await site.page.locator("main").first().waitFor(); };
const SIZES = [[320, 740], [390, 844], [990, 800], [1440, 900]].map(([width, height]) => ({ width, height }));

const closed = host({}), plain = host(OPEN, false), open = host(OPEN), browser = await chromium.launch({ args: ["--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND"] });
try {
  const db = await open.getD1Database("DB");
  for (const target of [db, await plain.getD1Database("DB")]) for (const name of readdirSync("drizzle").filter(item => item.endsWith(".sql")).sort())
    for (const statement of readFileSync(resolve("drizzle", name), "utf8").split("--> statement-breakpoint").filter(item => item.trim())) await target.prepare(statement).run();
  const start = await plain.dispatchFetch(`${ORIGIN}/api/auth/start`, { method: "POST", headers: { origin: ORIGIN, "content-type": "application/json", authorization: `Bearer ${PREVIEW}` },
    body: JSON.stringify({ email: EMAIL, brand: "cappatex", returnTo: "/cappatex" }) });
  check("backend: POST /api/auth/start hands the code to the mail provider inside the Worker", start.status === 202 && mailedCode, `HTTP ${start.status}, mail handed over: ${Boolean(mailedCode)}`);
  mailedCode = "";

  // 1. Sign-in closed (the committed configuration).
  for (const viewport of SIZES) {
    const label = `closed ${viewport.width}`, site = await openHost(browser, closed, viewport);
    await go(site, "/cappatex");
    await site.page.locator(".cappatex-sign-in-note").waitFor();
    const links = await site.links();
    check(`${label}: home and studio offer no sign-in`, !links.some(href => PLATFORM.test(href) || /anmelden/.test(href)));
    check(`${label}: no «Anmelden» on the page`, !(await site.page.locator("body").innerText()).split("\n").some(line => /^(Jetzt |Zuerst )?anmelden/i.test(line.trim())));
    check(`${label}: explained in the studio`, /Die Anmeldung ist noch nicht geöffnet/.test(await site.page.locator(".cappatex-sign-in-note").innerText()));
    for (const path of ["/cappatex/konto", "/cappatex/sammlung", "/cappatex/gestaltungen", "/konto", "/anmelden"]) {
      if (viewport.width !== 390 && path !== "/cappatex/konto") continue;
      await go(site, path);
      check(`${label}: ${path} explains the closed sign-in`, new URL(site.page.url()).pathname === "/cappatex/anmelden"
        && await site.page.locator("h1").textContent() === "Die Anmeldung ist noch nicht geöffnet." && await site.page.locator("form input").count() === 0, new URL(site.page.url()).pathname);
    }
    check(`${label}: no horizontal overflow`, await site.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (viewport.width === 390) await site.page.screenshot({ path: fileURLToPath(new URL("anmeldung-geschlossen-390.png", OUT)) });
    await site.close(label);
  }

  // 2. Own e-mail code login with the real routes and database: protected page → code → back → sign-out.
  const site = await openHost(browser, open, { width: 390, height: 844 });
  await go(site, "/cappatex");
  check("open: header leads to the own sign-in page", (await site.links()).includes("/cappatex/anmelden?return_to=%2Fcappatex%23studio"));
  await go(site, "/cappatex/gestaltungen");
  check("open: a protected page asks for the own sign-in and keeps the way back", site.page.url() === `${ORIGIN}/cappatex/anmelden?return_to=%2Fcappatex%2Fgestaltungen`, site.page.url());
  check("open: no other sign-in on the page", !(await site.links()).some(href => PLATFORM.test(href)) && !/ChatGPT/.test(await site.page.locator("body").innerText()));
  await site.page.locator('input[type="email"]').fill(EMAIL);
  await site.page.getByRole("button", { name: "Code per E-Mail senden" }).click();
  await site.page.locator(".login-code-input").waitFor();
  await site.page.locator(".login-code-input").fill(mailedCode);
  await site.page.locator(".login-form button[type=submit]").click();
  await site.page.waitForURL(`${ORIGIN}/cappatex/gestaltungen`); await site.page.waitForTimeout(500);
  check("open: signed in and back on the protected page", site.page.url() === `${ORIGIN}/cappatex/gestaltungen`, site.page.url());
  await go(site, "/cappatex");
  check("open: header shows the account, not the address", await site.page.locator(".mobile-account-link").textContent() === "Mein Konto" && !(await site.page.locator("header").first().textContent()).includes("example.test"));
  await go(site, "/konto");
  check("open: /konto shows the CAPPATEX account", new URL(site.page.url()).pathname === "/cappatex/konto", new URL(site.page.url()).pathname);
  await site.page.screenshot({ path: fileURLToPath(new URL("konto-390.png", OUT)) });
  await site.page.getByRole("button", { name: "Abmelden" }).click();
  await site.page.waitForURL(`${ORIGIN}/cappatex`);
  check("open: signed out with POST /api/auth/logout", site.seen.includes("POST /api/auth/logout"));
  await go(site, "/cappatex/konto");
  check("open: the account is closed again after the sign-out", new URL(site.page.url()).pathname === "/cappatex/anmelden");
  check("open: the session is revoked in the database", (await db.prepare("SELECT count(*) AS n FROM customer_auth_sessions WHERE revoked_at IS NULL").first("n")) === 0);
  await site.close("open");

  // 3. Product step and order choices, with a synthetic account and catalogue on the same host.
  for (const viewport of SIZES) for (const [kind, catalog] of [["empty", empty], ["orderable", orderable]]) {
    const label = `${kind} ${viewport.width}`, studio = await openHost(browser, open, viewport, { "/api/account": account, "/api/cappatex/catalog": catalog,
      [`/api/cappatex/designs/${ID}`]: motif, [`/api/cappatex/artwork/${ID}`]: art });
    const { page } = studio;
    await go(studio, kind === "empty" ? "/cappatex#studio" : `/cappatex?designId=${ID}&profileId=${PILOT}&variantId=${encodeURIComponent(profile.variants[0].shopifyVariantId)}#studio`);
    await page.locator(`.cappatex-catalog-notice[data-catalog-state="${kind}"]`).waitFor({ state: "attached" });
    await page.waitForFunction(() => !document.querySelector(".cappatex-flow-steps button").disabled);
    const steps = page.locator(".cappatex-flow-steps button");
    // The lowest edge of anything sticky or fixed at the top of the window.
    const covered = () => page.evaluate(() => Math.max(0, ...[...document.querySelectorAll("header, .section-nav, .announcement, .nav-shell")]
      .filter(item => ["sticky", "fixed"].includes(getComputedStyle(item).position)).map(item => item.getBoundingClientRect()).filter(box => box.top <= 1 && box.height).map(box => box.bottom)));
    if (kind === "empty") {
      await steps.nth(0).click();
      await page.locator(".cappatex-create-review > summary").click();
      check(`${label}: cost note before the generation`, /kein Produkt auswählen.*1 Token/.test(await page.locator("#cappatex-token-caution").innerText()));
      await steps.nth(1).click(); await page.waitForTimeout(300);
      const top = await covered(), box = await page.locator("#cappatex-catalog h3").boundingBox(), text = await page.locator("#cappatex-catalog p").boundingBox();
      check(`${label}: explanation below the header and in view`, box.y >= top && text.y + text.height <= viewport.height, `header ${Math.round(top)}, heading ${Math.round(box.y)}, text ends ${Math.round(text.y + text.height)}`);
      // Start range (T-shirt only): the finished articles are hidden, so nothing may lead there.
      check(`${label}: no link to the hidden collection`, await page.locator('a[href*="kollektion"], #kollektion, .cx-categories').count() === 0);
    } else {
      await steps.nth(2).click(); await page.waitForTimeout(300);
      const fields = page.locator(".cappatex-order-config select");
      check(`${label}: quantities 1 and 2, only Switzerland`, (await fields.nth(0).locator("option").allInnerTexts()).join() === "1,2" && (await fields.nth(1).locator("option").allInnerTexts()).join() === "Schweiz");
      await fields.nth(0).selectOption("2");
      const state = page.locator("#cappatex-save [data-order-state]");
      check(`${label}: order state is orderable and announced`, await state.getAttribute("data-order-state") === "orderable" && await state.getAttribute("role") === "status");
      check(`${label}: the customer sees the saving step`, await page.locator("#order-preparation").isVisible());
      check(`${label}: heading below the header`, (await page.locator("#cappatex-save-heading").boundingBox()).y >= await covered());
    }
    check(`${label}: no horizontal overflow`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if ([390, 990].includes(viewport.width)) await page.screenshot({ path: fileURLToPath(new URL(`${kind}-${viewport.width}.png`, OUT)) });
    await studio.close(label);
  }
} finally {
  await browser.close(); await Promise.all([closed.dispose(), plain.dispose(), open.dispose()]);
}
const failed = results.filter(item => !item.ok);
writeFileSync(new URL("bericht.json", OUT), JSON.stringify({ checks: results.length, failed, outside: [...new Set(outside)] }, null, 2));
console.log(`${results.length} checks, ${failed.length} failed; blocked outside hosts: ${[...new Set(outside)].join(", ") || "none"}`);
assert.equal(failed.length, 0);

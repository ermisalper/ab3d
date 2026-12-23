// Schritt 3 · Markenauftritt und Release-Sicht. Eigene Markendomains werden nur simuliert (example.test, reserviert):
// keine produktive Domain, kein Netz, keine Anbieter. Öffentliche Adressen, Navigation und Rückwege beider Marken
// werden gegen die bestehenden Regeln in app/brand-routing.ts geprüft; dazu Tastatur und Namen im Handy-Menü.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { after, test } from "node:test";
import React, { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { closeHarness, emulateFocus, mount } from "./helpers/component-dom.mjs";

// sitemap.ts and robots.ts read the request host through next/headers; only their pure helpers are called here.
const headersHook = registerHooks({ resolve(specifier, context, next) {
  if (specifier === "next/headers") return { url: "data:text/javascript,export async function headers() { return new Headers(); }", shortCircuit: true };
  return next(specifier, context);
} });
after(() => { headersHook.deregister(); closeHarness(); });

const { BRANDS } = await import("../app/brand.ts");
const { resolveBrandRouting, brandOrigin, brandUrl, isSharedPath, SHARED_ORIGIN } = await import("../app/brand-routing.ts");
const { brandSitemap } = await import("../app/sitemap.ts");
const { brandRobots } = await import("../app/robots.ts");
const { legalLinks } = await import("../app/legal-links.ts");
const { brandStructuredData } = await import("../app/structured-data.tsx");
const { default: SiteHeader } = await import("../app/site-header.tsx");
const { default: NotFoundView } = await import("../app/not-found-view.tsx");
const { default: NewTabHint } = await import("../app/new-tab-hint.tsx");

const root = new URL("../", import.meta.url);
const read = path => readFileSync(new URL(path, root), "utf8").replaceAll("\r\n", "\n");
const HOSTS = { ab3d: "ab3d.example.test", cappatex: "cappatex.example.test" };
function withHosts(run) {
  const before = [BRANDS.ab3d.hosts, BRANDS.cappatex.hosts];
  BRANDS.ab3d.hosts = [HOSTS.ab3d]; BRANDS.cappatex.hosts = [HOSTS.cappatex];
  try { return run(); } finally { [BRANDS.ab3d.hosts, BRANDS.cappatex.hosts] = before; }
}
// Platform routes of the hosting (sign-in/out) live outside app/; they are shared paths and never rewritten.
const PLATFORM = new Set(["/signin-with-chatgpt", "/signout-with-chatgpt"]);
const METADATA = { "/sitemap.xml": "app/sitemap.ts", "/robots.txt": "app/robots.ts" };

/** True when an internal path is served by this app: a page (also with a [param] segment), a public file or a metadata route. */
function served(internal) {
  if (METADATA[internal]) return existsSync(new URL(METADATA[internal], root));
  if (/\.[a-z0-9]{2,5}$/i.test(internal)) return existsSync(new URL(`public${internal}`, root));
  const segments = internal.split("/").filter(Boolean);
  let dir = new URL("app/", root);
  for (const segment of segments) {
    const exact = new URL(`${segment}/`, dir);
    if (existsSync(exact)) { dir = exact; continue; }
    const param = readdirSync(dir, { withFileTypes: true }).find(entry => entry.isDirectory() && /^\[[^.\]]+\]$/.test(entry.name));
    if (!param) return false;
    dir = new URL(`${param.name}/`, dir);
  }
  return existsSync(new URL("page.tsx", dir));
}

/** Follows the brand routing like a browser on `host`: at most one redirect, which must stay on the same host. */
function visit(host, path) {
  const url = new URL(path, `https://${host}`);
  let decision = resolveBrandRouting(host, url.pathname, url.search), hops = 0, at = url;
  while (decision.type === "redirect") {
    at = new URL(decision.location);
    assert.equal(at.host, host, `${host}${path} leaves its brand host for ${decision.location}`);
    assert.ok(++hops <= 1, `${host}${path} redirects more than once`);
    decision = resolveBrandRouting(at.host, at.pathname, at.search);
  }
  return { hops, internal: decision.type === "rewrite" ? decision.pathname : at.pathname, shown: at.pathname };
}

test("public URLs of each brand are canonical on its own synthetic host: sitemap, robots, legal links, structured data, preview image", () => {
  withHosts(() => {
    for (const brand of ["ab3d", "cappatex"]) {
      const host = HOSTS[brand], [org, site] = brandStructuredData(brand)["@graph"];
      const urls = [...brandSitemap(brand).map(entry => entry.url), brandRobots(brand).sitemap, ...Object.values(legalLinks(brand)),
        org.url, org.logo, site.url, new URL(BRANDS[brand].ogImage, brandOrigin(brand)).href];
      for (const value of urls) {
        const url = new URL(value);
        assert.equal(url.host, host, `${value} belongs to ${host}`);
        const decision = resolveBrandRouting(host, url.pathname, url.search);
        assert.notEqual(decision.type, "redirect", `${value} is the canonical address (no redirect)`);
        const internal = decision.type === "rewrite" ? decision.pathname : url.pathname;
        assert.ok(served(internal), `${value} → ${internal} exists`);
      }
      // The logo and the preview image are the brand's own files, not the other brand's file of the same name.
      assert.equal(new URL(org.logo).pathname, BRANDS[brand].favicon, `${brand} logo`);
      assert.equal(visit(host, new URL(org.logo).pathname).internal, BRANDS[brand].favicon);
      assert.equal(visit(host, BRANDS[brand].ogImage).internal, BRANDS[brand].ogImage);
    }
    assert.equal(brandUrl("cappatex", "/cappatex/favicon.svg"), "https://cappatex.example.test/cappatex/favicon.svg");
    assert.equal(brandUrl("cappatex", "/cappatex/designs"), "https://cappatex.example.test/designs", "pages still lose the prefix");
  });
  // Without own domains (today) nothing changes: everything stays on the shared address with the /cappatex prefix.
  assert.equal(brandStructuredData("cappatex")["@graph"][0].logo, `${SHARED_ORIGIN}/cappatex/favicon.svg`);
  assert.equal(brandStructuredData("ab3d")["@graph"][0].logo, `${SHARED_ORIGIN}/favicon.svg`);
  assert.equal(brandUrl("cappatex", "/cappatex/recht/agb"), `${SHARED_ORIGIN}/cappatex/recht/agb`);
});

const hrefs = container => [...container.querySelectorAll("a[href]")].map(link => link.getAttribute("href"));
async function navigationOf(area) {
  const brand = area === "cappatex" ? "cappatex" : "ab3d", base = brand === "cappatex" ? "/cappatex" : "/";
  const found = new Set();
  for (const userName of [null, "Kim Muster"]) {
    const ui = await mount(SiteHeader, { area, userName }, { url: `https://shared.example.test${base}` });
    try { hrefs(ui.container).forEach(href => found.add(href)); } finally { await ui.close(); }
  }
  const missing = await mount(NotFoundView, { hostBrand: brand }, { url: `https://${HOSTS[brand]}/gibt-es-nicht` });
  try { hrefs(missing.container).forEach(href => found.add(href)); } finally { await missing.close(); }
  const footer = brand === "cappatex" ? read("app/cappatex/cappatex-studio.tsx").match(/<footer className="cappatex-footer">[\s\S]*?<\/footer>/)[0]
    : read("app/shop-sections.tsx").match(/const footerGroups = \[[\s\S]*?\] as const;/)[0];
  for (const match of footer.matchAll(/href="([^"]+)"|\["[^"]+", "(\/[^"]*)"\]/g)) found.add(match[1] ?? match[2]);
  return [...found];
}

test("signing in from the header leads back to the same brand", async () => {
  for (const [area, base, target] of [["cappatex", "/cappatex", "/cappatex#studio"], ["objects", "/", "/konto"]]) {
    const ui = await mount(SiteHeader, { area }, { url: `https://shared.example.test${base}` });
    try {
      const links = [...ui.container.querySelectorAll(".account-button, .mobile-account-link")].map(link => new URL(link.getAttribute("href"), "https://local.example.test"));
      assert.deepEqual(links.map(link => [link.pathname, link.searchParams.get("return_to")]), Array(2).fill(["/signin-with-chatgpt", target]));
    } finally { await ui.close(); }
  }
});

test("header, footer and 404 navigation keep each brand on its own synthetic host and end on an existing page", async () => {
  const ab3d = await navigationOf("objects"), cappatex = await navigationOf("cappatex");
  assert.ok(ab3d.length >= 15 && cappatex.length >= 15, "the whole navigation is collected");
  withHosts(() => {
    for (const [brand, links] of [["ab3d", ab3d], ["cappatex", cappatex]]) {
      for (const href of links) {
        if (href.startsWith("#")) { assert.equal(brand, "cappatex", `${href} is an anchor of the CAPPATEX home page`); continue; }
        const { pathname } = new URL(href, "https://local.example.test");
        if (brand === "ab3d") assert.doesNotMatch(pathname, /^\/cappatex(?:\/|$)/, `AB3D navigation does not lead to CAPPATEX: ${href}`);
        else assert.ok(isSharedPath(pathname) || /^\/cappatex(?:\/|$)/.test(pathname), `CAPPATEX navigation stays CAPPATEX or shared: ${href}`);
        const result = visit(HOSTS[brand], href);
        if (PLATFORM.has(pathname)) { assert.ok(isSharedPath(pathname)); continue; }
        assert.ok(served(result.internal), `${brand}: ${href} → ${HOSTS[brand]}${result.shown} → ${result.internal} exists`);
        if (brand === "cappatex" && !isSharedPath(pathname)) assert.doesNotMatch(result.shown, /^\/cappatex(?:\/|$)/, `${href} ends on the short address`);
      }
    }
  });
});

test("the way back from the Shopify checkout lands on canonical pages of the right brand, with and without own domains", () => {
  const snippet = read("shopify/redirect-theme/snippets/redirect-target.liquid");
  const paths = [...new Set([...snippet.matchAll(/assign path = '([^']*)'(?: \| append: product\.handle)?/g)]
    .map(match => match[0].includes("product.handle") ? `${match[1]}synthetic-handle` : match[1]))];
  assert.ok(paths.includes("#studio") && paths.includes("/kollektion/synthetic-handle") && paths.includes("/?produkt=synthetic-handle") && paths.includes("/recht/agb"));
  const cappatexOnly = new Set(["#studio", "#kollektion", "/kollektion/synthetic-handle"]), ab3dOnly = new Set(["/#kollektion", "/?produkt=synthetic-handle"]);
  const check = (brand, base, host) => {
    for (const path of paths) {
      if ((brand === "ab3d" && cappatexOnly.has(path)) || (brand === "cappatex" && ab3dOnly.has(path))) continue;
      // The theme appends its path to the configured brand address (theme settings ab3d_url / cappatex_url).
      const url = new URL(`${base}${path}`);
      const decision = resolveBrandRouting(host, url.pathname, url.search);
      assert.notEqual(decision.type, "redirect", `${brand} ${url.href} is canonical`);
      const internal = decision.type === "rewrite" ? decision.pathname : url.pathname;
      assert.ok(served(internal), `${brand} ${url.href} → ${internal} exists`);
      assert.equal(internal === "/cappatex" || internal.startsWith("/cappatex/"), brand === "cappatex" && !isSharedPath(url.pathname), `${url.href} shows ${brand}`);
    }
  };
  // Today: one shared address; the CAPPATEX setting is the CAPPATEX home on it.
  const shared = new URL(SHARED_ORIGIN).host;
  check("ab3d", brandUrl("ab3d", "/"), shared); check("cappatex", brandUrl("cappatex", "/cappatex"), shared);
  assert.equal(brandUrl("cappatex", "/cappatex"), `${SHARED_ORIGIN}/cappatex`);
  // Later: each brand on its own domain; the setting is the bare brand address.
  withHosts(() => {
    assert.equal(brandUrl("cappatex", "/cappatex"), "https://cappatex.example.test");
    check("ab3d", brandUrl("ab3d", "/"), HOSTS.ab3d); check("cappatex", brandUrl("cappatex", "/cappatex"), HOSTS.cappatex);
  });
});

// DOM nodes are compared by identity only: an assertion message that prints LinkeDOM nodes walks the whole document.
// Accessible name of a link as far as text goes: everything except content hidden from assistive technology.
const spoken = element => [...element.childNodes].map(node => node.nodeType === 3 ? node.textContent
  : node.getAttribute?.("aria-hidden") === "true" ? "" : spoken(node)).join("");
async function press(target, key) {
  await act(async () => {
    const event = new window.Event("keydown", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "key", { value: key });
    target.dispatchEvent(event);
  });
}
async function leave(from, to) {
  await act(async () => {
    const event = new window.Event("focusout", { bubbles: true });
    Object.defineProperty(event, "relatedTarget", { value: to });
    from.dispatchEvent(event);
  });
}

test("mobile menu: entries are named without the arrow; Escape closes it and returns to its button; leaving it with Tab closes it", async () => {
  emulateFocus();
  for (const [area, labels] of [["objects", ["Shop", "3D-Studio", "Materialien", "Modellgalerie", "Meine Modelle", "Tokens & Abos"]],
    ["cappatex", ["Motiv gestalten", "Designgalerie", "Meine Motive", "Meine Gestaltungen", "So funktioniert es", "FAQ"]]]) {
    const ui = await mount(SiteHeader, { area }, { url: `https://shared.example.test${area === "cappatex" ? "/cappatex" : "/"}` });
    const outside = document.createElement("button"); outside.textContent = "Seiteninhalt"; document.body.append(outside);
    try {
      const button = ui.container.querySelector(".header-menu-button"), menu = ui.container.querySelector("#mobile-site-navigation");
      const links = () => [...menu.querySelectorAll(".mobile-section-links a")];
      const open = () => button.getAttribute("aria-expanded") === "true" && menu.classList.contains("open");
      assert.deepEqual(links().map(spoken), labels, "screen readers hear the entry, not «↗»");
      assert.ok(links().every(link => link.textContent.endsWith("↗")), "the arrow stays visible");

      await ui.click(button); assert.equal(open(), true);
      links()[1].focus();
      await press(links()[1], "Escape");
      assert.equal(open(), false, "Escape closes the menu");
      assert.ok(document.activeElement === button, "and returns the focus to the menu button");

      await ui.click(button); links().at(-1).focus();
      await leave(links().at(-1), menu.querySelector(".mobile-account-link"));
      assert.equal(open(), true, "moving inside the menu keeps it open");
      await leave(links().at(-1), button);
      assert.equal(open(), true, "the menu button toggles the menu itself");
      await leave(links().at(-1), null);
      assert.equal(open(), true, "a window losing the focus keeps it open");
      await leave(menu.querySelector(".mobile-account-link"), outside);
      assert.equal(open(), false, "Tab past the last entry closes the menu instead of focusing content under it");

      await ui.click(button); button.focus();
      await press(button, "Escape");
      assert.equal(open(), false, "Escape on the button closes the menu");
      assert.ok(document.activeElement === button, "and leaves the focus there");
      await press(button, "Escape");
      assert.equal(open(), false, "Escape on a closed menu changes nothing");

      await ui.click(button); outside.focus();
      await press(outside, "Escape");
      assert.equal(open(), false, "Escape elsewhere on the page closes the menu too");
      assert.ok(document.activeElement === outside, "without taking the focus away from where it is");
    } finally { outside.remove(); await ui.close(); }
  }
});

test("links that open a new tab keep their visible arrow and tell screen readers about the new tab", () => {
  assert.equal(renderToStaticMarkup(React.createElement(NewTabHint)), '<span aria-hidden="true">\u00a0↗</span><span class="sr-only"> (öffnet in neuem Tab)</span>');
  const designer = read("app/cappatex/cappatex-designer.tsx"), studio = read("app/ai-design-studio.tsx"), home = read("app/cappatex/cappatex-studio.tsx");
  for (const [source, label] of [[designer, "Hilfe bei deiner Idee"], [designer, "Persönliche Designhilfe"], [studio, "Persönliche 3D-Hilfe"], [studio, "Datenschutz"]]) {
    assert.match(source, new RegExp(`target="_blank" rel="noopener noreferrer">${label}<NewTabHint /></(?:a|Link)>`), label);
  }
  for (const label of ["Designgalerie", "Meine Motive"]) {
    assert.match(home, new RegExp(`>${label}<span aria-hidden="true">\\{"\\\\u00a0"\\}↗</span></Link>`), `${label}: same tab, the arrow is decoration only`);
  }
  for (const source of [designer, studio, home]) assert.doesNotMatch(source, /(?:Hilfe bei deiner Idee|Designhilfe|3D-Hilfe|Datenschutz|Designgalerie|Meine Motive) ↗/);
});

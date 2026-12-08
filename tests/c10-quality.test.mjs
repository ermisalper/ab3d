import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { closeHarness, mount } from "./helpers/component-dom.mjs";

// Git may check out CRLF on Windows; source assertions must retain the same
// semantics on both platforms without changing the application or assertions.
const read = async path => (await readFile(new URL(`../${path}`, import.meta.url), "utf8")).replaceAll("\r\n", "\n");
const { brandStructuredData } = await import("../app/structured-data.tsx");
after(closeHarness);

test("structured data per brand uses only confirmed brand facts", () => {
  for (const brand of ["ab3d", "cappatex"]) {
    const data = brandStructuredData(brand), [org, site] = data["@graph"];
    assert.equal(data["@context"], "https://schema.org");
    assert.equal(org["@type"], "Organization"); assert.equal(site["@type"], "WebSite");
    assert.equal(site.publisher["@id"], org["@id"]);
    assert.equal(org.name, brand === "ab3d" ? "AB3D Swiss" : "CAPPATEX");
    // No unconfirmed operator data, prices or ratings.
    for (const key of ["address", "legalName", "vatID", "aggregateRating", "offers", "telephone"]) assert.equal(key in org, false, key);
  }
});

test("both home pages render their own structured data; layout preloads the body font", async () => {
  assert.match(await read("app/page.tsx"), /<StructuredData brand="ab3d" \/>/);
  assert.match(await read("app/cappatex/page.tsx"), /<StructuredData brand="cappatex" \/>/);
  assert.match(await read("app/layout.tsx"), /rel="preload" href="\/fonts\/inter-latin-var\.woff2" as="font" type="font\/woff2" crossOrigin="anonymous"/);
});

test("accessible names contain the visible text (WCAG 2.5.3)", async () => {
  assert.match(await read("app/brand-logo.tsx"), /AB<b>3D<\/b><\/span>\{" "\}/);
  const header = await read("app/site-header.tsx");
  assert.match(header, /aria-label=\{`Warenkorb, \$\{cartCount\} Artikel`\}/);
  assert.match(header, /<span className="cart-label">Warenkorb<\/span>\{" "\}<b>/);
  assert.match(await read("app/assistant-chat.tsx"), /"Fragen\? Design-Guide öffnen"/);
  assert.match(await read("app/recht/legal-shell.tsx"), /className="legal-draft-notice" role="note"/);
});

test("3D library loads after first paint and respects reduced motion", async () => {
  const home = await read("app/shop-experience.tsx");
  assert.match(home, /requestIdleCallback\(start, \{ timeout: 2500 \}\)/);
  assert.match(home, /prefers-reduced-motion: reduce/);
  assert.match(home, /removeAttribute\("auto-rotate"\)/);
  assert.match(await read("app/ai-design-studio.tsx"), /requestIdleCallback\(load, \{ timeout: 4000 \}\)/);
});

test("B-15: phones get the rendered still image first; 3D loads only on request", async () => {
  const home = await read("app/shop-experience.tsx");
  // Phones skip the automatic 3D boot entirely; desktop keeps it (idle callback above).
  assert.match(home, /const phone = window\.matchMedia\(HERO_POSTER_QUERY\);\n\s+if \(phone\.matches\) \{/);
  assert.match(home, /phone\.addEventListener\("change", onChange\)/);
  assert.match(home, /const activateHero3d = \(\) => \{\n\s+bootHeroViewer\(heroBoot\.current\);/);
  // Keyboard focus moves into the 3D area when the activate button disappears (no focus loss to <body>).
  assert.match(home, /querySelector<HTMLElement>\("\.hero-product-stage"\)\?\.focus\(\{ preventScroll: true \}\)/);
  // The viewer boots at most once per mount (tap, rotation and idle start share one guard).
  assert.match(home, /if \(boot\.booted\) return;\n\s+boot\.booted = true;/);
  const css = await read("app/ab3d-home.css");
  assert.match(css, /\.hero-poster, \.hero-3d-activate \{ display: none; \}/);
  assert.match(css, /@media \(max-width: 760px\) \{\n  \.hero-product-stage:not\(\.is-3d-live\) \.hero-poster \{ display: block;/);
  assert.match(css, /\.hero-product-stage:not\(\.is-3d-live\) model-viewer, \.hero-product-stage:not\(\.is-3d-live\) \.drag-hint \{ display: none; \}/);

  const { ShopHero, HERO_POSTER_QUERY } = await import("../app/shop-sections.tsx");
  assert.equal(HERO_POSTER_QUERY, "(max-width: 760px)");
  let activations = 0;
  const ui = await mount(ShopHero, { productCount: 3, live3d: false, onActivate3d: () => { activations += 1; } });
  const stage = ui.container.querySelector(".hero-product-stage");
  assert.equal(stage.classList.contains("is-3d-live"), false);
  assert.equal(stage.getAttribute("role"), "group");
  assert.equal(stage.getAttribute("aria-label"), "Interaktive dreidimensionale AB3D Produktvorschau");
  const source = ui.container.querySelector(".hero-poster source");
  assert.equal(source.getAttribute("media"), "(max-width: 760px)");
  assert.equal(source.getAttribute("srcSet"), "/models/ab3d-ribbed-vase-poster.webp"); // HTML getAttribute is case-insensitive in browsers
  const img = ui.container.querySelector(".hero-poster img");
  assert.equal(img.getAttribute("alt"), "Gerippte AB3D-Vase, gerendert aus dem 3D-Modell");
  // Desktop must not download the poster: the fallback src is an inline 1x1 pixel, not the webp.
  assert.match(img.getAttribute("src"), /^data:image\/gif;base64,/);
  // The real 3D model stays in the page, unchanged, for desktop and after activation.
  assert.equal(ui.container.querySelector("model-viewer").getAttribute("src"), "/models/ab3d-ribbed-vase.glb");
  const activate = ui.button("360° In 3D drehen");
  assert.ok(activate, "activate button is rendered while 3D is not live");
  await ui.click(activate);
  assert.equal(activations, 1);
  await ui.render({ productCount: 3, live3d: true, onActivate3d: () => { activations += 1; } });
  assert.equal(ui.container.querySelector(".hero-product-stage").classList.contains("is-3d-live"), true);
  assert.equal(ui.button("360° In 3D drehen"), undefined);
  await ui.close();
});

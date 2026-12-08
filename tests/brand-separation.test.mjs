// Markentrennung AB3D Swiss / CAPPATEX: Konfiguration, Layouts und Querverweise.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import "./helpers/component-dom.mjs";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");
const { BRANDS, brandIdForPath, brandIdForHost } = await import("../app/brand.ts");

test("brand is resolved from the path while no own domains exist", () => {
  assert.equal(brandIdForPath("/"), "ab3d");
  assert.equal(brandIdForPath("/konto"), "ab3d");
  assert.equal(brandIdForPath("/cappatex"), "cappatex");
  assert.equal(brandIdForPath("/cappatex/designs"), "cappatex");
  assert.equal(brandIdForPath("/cappatexfoo"), "ab3d");
  // Keine erfundenen Domains: Hostliste bleibt bis zur Bestätigung leer.
  assert.deepEqual(BRANDS.ab3d.hosts, []);
  assert.deepEqual(BRANDS.cappatex.hosts, []);
  assert.equal(brandIdForHost("ab3d-swiss-design.berk-ermis.chatgpt.site"), null);
  assert.equal(brandIdForHost(null), null);
});

test("CAPPATEX has its own layout, metadata, favicon and preview image", async () => {
  const [layout, page, favicon, og] = await Promise.all([
    read("app/cappatex/layout.tsx"), read("app/cappatex/page.tsx"),
    read("public/cappatex/favicon.svg"), readFile(new URL("public/cappatex/og.png", root)),
  ]);
  assert.match(layout, /className="brand-scope brand-cappatex"/);
  assert.match(layout, /icons: \{ icon: brandIconDataUri\("cappatex"\), shortcut: brandIconDataUri\("cappatex"\) \}/);
  assert.match(layout, /siteName: brand\.name/);
  assert.doesNotMatch(page, /\| AB3D/);
  assert.match(favicon, /^<svg/);
  assert.equal(og.subarray(1, 4).toString("ascii"), "PNG");
  assert.equal(BRANDS.cappatex.favicon, "/cappatex/favicon.svg");
});

test("customers are not routed between the brands by header, footer or homepage", async () => {
  const [shop, sections, studio, contact] = await Promise.all([
    read("app/shop-experience.tsx"), read("app/shop-sections.tsx"),
    read("app/cappatex/cappatex-studio.tsx"), read("app/contact-page.tsx"),
  ]);
  assert.doesNotMatch(shop, /CappatexTeaser/);
  assert.doesNotMatch(sections, /href="\/cappatex|"\/cappatex#/);
  assert.doesNotMatch(studio, /href="\/#studio"|href="\/#top"/);
  assert.doesNotMatch(studio, /© 2026 AB3D/);
  assert.doesNotMatch(contact, /CAPPATEX by AB3D/);
});

test("brand logos render accessible-neutral marks for both brands", async () => {
  const React = (await import("react")).default;
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { default: BrandLogo } = await import("../app/brand-logo.tsx");
  const ab3d = renderToStaticMarkup(React.createElement(BrandLogo, { brand: "ab3d" }));
  const cappatex = renderToStaticMarkup(React.createElement(BrandLogo, { brand: "cappatex" }));
  assert.match(ab3d, /brand-logo-ab3d/);
  assert.match(ab3d, /AB<b>3D<\/b>/);
  assert.match(cappatex, /brand-logo-cappatex/);
  assert.match(cappatex, /CAPPATEX/);
  assert.doesNotMatch(cappatex, /AB3D/);
});

test("fonts are self-hosted with OFL licence and brand tokens are defined", async () => {
  const [css, licences, layout] = await Promise.all([
    read("app/brand-system.css"), read("public/fonts/LICENSES.md"), read("app/layout.tsx"),
  ]);
  for (const file of ["inter-tight-latin-var", "inter-latin-var", "anton-latin-400", "jetbrains-mono-latin-var"]) {
    assert.match(css, new RegExp(`/fonts/${file}\\.woff2`));
    const font = await readFile(new URL(`public/fonts/${file}.woff2`, root));
    assert.equal(font.subarray(0, 4).toString("ascii"), "wOF2");
  }
  assert.doesNotMatch(css, /fonts\.googleapis|fonts\.gstatic/);
  assert.match(licences, /Open Font License/);
  assert.match(css, /--brand-signal: #e1251b/);
  assert.match(css, /--brand-cobalt: #2f4bff/);
  assert.match(layout, /import "\.\/brand-system\.css";/);
  assert.match(layout, /className="brand-scope brand-ab3d"/);
});

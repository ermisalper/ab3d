import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { closeHarness } from "./helpers/component-dom.mjs";

const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");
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
  assert.match(home, /requestIdleCallback\(loadViewer/);
  assert.match(home, /prefers-reduced-motion: reduce/);
  assert.match(home, /removeAttribute\("auto-rotate"\)/);
  assert.match(await read("app/ai-design-studio.tsx"), /requestIdleCallback\(load, \{ timeout: 4000 \}\)/);
});

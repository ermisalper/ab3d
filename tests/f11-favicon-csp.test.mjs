// F11 · Favicons ohne Host (Codex-Antwort 08.12., Punkt 3). Offline: echte vinext-Metadatenausgabe, keine Netzwerkanfrage.
// Hintergrund: Der lokale CSP-Browsertest (Report-Only) zeigte als einzigen Verstoss das Favicon, weil vinext relative
// Icon-Pfade absolut auf `metadataBase` schreibt. Eine data:-Adresse hat keinen Host und fällt unter `img-src data:`.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// App modules import each other without file extension (bundler style), as in tests/brand-routing.test.mjs.
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const candidate = new URL(`${specifier}.ts`, context.parentURL);
    if (existsSync(candidate)) return nextResolve(candidate.href, context);
  }
  return nextResolve(specifier, context);
} });

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");
const { brandIconDataUri } = await import("../app/brand-icons.ts");
const { brandOrigin } = await import("../app/brand-routing.ts");
const { MetadataHead } = await import(new URL("node_modules/vinext/dist/shims/metadata.js", root).href);

const iconLinks = (metadata) => [...renderToStaticMarkup(React.createElement(MetadataHead, { metadata }))
  .matchAll(/<link rel="(?:shortcut )?icon" href="([^"]*)"/g)].map((match) => match[1].replaceAll("&amp;", "&"));

test("F11 inline favicons carry exactly the bytes of the public favicon files", async () => {
  for (const [brand, file] of [["ab3d", "public/favicon.svg"], ["cappatex", "public/cappatex/favicon.svg"]]) {
    const uri = brandIconDataUri(brand);
    assert.match(uri, /^data:image\/svg\+xml,/);
    assert.equal(decodeURIComponent(uri.slice("data:image/svg+xml,".length)), await read(file), `${brand} icon matches ${file}`);
  }
  assert.notEqual(brandIconDataUri("ab3d"), brandIconDataUri("cappatex"), "each brand keeps its own icon");
});

test("F11 vinext keeps the inline favicon host-free, while a relative path becomes an absolute brand-origin URL", () => {
  for (const brand of ["ab3d", "cappatex"]) {
    const metadataBase = new URL(brandOrigin(brand));
    const inline = iconLinks({ metadataBase, icons: { icon: brandIconDataUri(brand), shortcut: brandIconDataUri(brand) } });
    assert.equal(inline.length, 2);
    for (const href of inline) {
      assert.equal(href, brandIconDataUri(brand), "the data URI is rendered unchanged");
      assert.doesNotMatch(href, /^https?:|^\/\//, "no host that an enforced CSP could block on another domain");
    }
    // The previous form, kept here as the reason for the change: it is written against the brand origin.
    assert.deepEqual(iconLinks({ metadataBase, icons: { icon: "/favicon.svg" } }), [new URL("/favicon.svg", metadataBase).href]);
  }
});

test("F11 both layouts use the inline icons and no path-based favicon", async () => {
  const [ab3d, cappatex] = await Promise.all([read("app/layout.tsx"), read("app/cappatex/layout.tsx")]);
  assert.match(ab3d, /icons: \{ icon: brandIconDataUri\("ab3d"\), shortcut: brandIconDataUri\("ab3d"\) \}/);
  assert.match(cappatex, /icons: \{ icon: brandIconDataUri\("cappatex"\), shortcut: brandIconDataUri\("cappatex"\) \}/);
  for (const source of [ab3d, cappatex]) assert.doesNotMatch(source, /icons:[^\n]*favicon\.svg/);
});

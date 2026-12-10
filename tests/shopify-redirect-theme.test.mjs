// Weiterleitungs-Theme (shopify/redirect-theme): Der Shopify-Onlineshop bleibt technisch aktiv, Kundinnen und Kunden
// landen aber in den eigenen Frontends. Statische Prüfung ohne Netzwerk und ohne Shopify-Zugang:
// sicher ausgeschaltet bis zur Konfiguration, keine erfundenen Domains, Ziele existieren in unserer App.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const root = new URL("../", import.meta.url);
const theme = new URL("shopify/redirect-theme/", root);
const read = (path, base = theme) => readFileSync(new URL(path, base), "utf8");
const files = (dir) => readdirSync(new URL(dir, theme)).map(name => `${dir}${name}`);

test("the redirect theme has every file Shopify needs and does nothing until it is configured", () => {
  for (const file of ["layout/theme.liquid", "layout/password.liquid", "config/settings_schema.json", "config/settings_data.json",
    "locales/de.default.json", "snippets/redirect-target.liquid", "snippets/redirect-notice.liquid", "templates/gift_card.liquid",
    ...["index", "product", "collection", "list-collections", "page", "cart", "search", "blog", "article", "404", "password"].map(name => `templates/${name}.liquid`)]) {
    assert.ok(existsSync(new URL(file, theme)), `${file} exists`);
  }
  const data = JSON.parse(read("config/settings_data.json")).current;
  assert.deepEqual(data, { redirect_enabled: false, ab3d_url: "", cappatex_url: "", default_brand: "ab3d" }, "off and without addresses");
  const schema = JSON.parse(read("config/settings_schema.json"));
  const settings = schema.flatMap(section => section.settings || []);
  assert.equal(settings.find(setting => setting.id === "redirect_enabled").default, false);
  for (const id of ["ab3d_url", "cappatex_url"]) assert.equal(settings.find(setting => setting.id === id).default, undefined, `${id} has no invented default`);
});

test("no hostname is hard-coded: targets come only from the theme settings", () => {
  for (const file of [...files("layout/"), ...files("snippets/"), ...files("templates/"), "locales/de.default.json"]) {
    const source = read(file);
    assert.doesNotMatch(source, /https?:\/\/[a-z0-9]/i, `${file} contains no fixed address`);
    assert.doesNotMatch(source, /myshopify\.com|chatgpt\.site|ab3d\.ch|cappatex\.ch/i, `${file} names no domain`);
  }
});

test("the layout redirects safely and never in the theme editor; gift cards are never redirected", () => {
  const snippet = read("snippets/redirect-target.liquid");
  assert.match(snippet, /if settings\.redirect_enabled == true/);
  assert.match(snippet, /if request\.design_mode or request\.visual_preview_mode\s+assign enabled = false/);
  assert.match(snippet, /if scheme != 'https:\/\/'/g, "only https addresses are used");
  assert.match(snippet, /if enabled and base != blank\s+echo base \| append: path/);
  for (const layout of ["layout/theme.liquid", "layout/password.liquid"]) {
    const source = read(layout);
    assert.match(source, /\{\{ content_for_header \}\}/);
    assert.match(source, /\{\{ content_for_layout \}\}/);
    assert.match(source, /<meta name="robots" content="noindex, nofollow">/);
    assert.match(source, /window\.location\.replace\(\{\{ redirect_target \| json \}\}\)/, "the target is JSON-encoded in the script");
    assert.match(source, /content="0; url=\{\{ redirect_target \| escape \}\}"/, "and HTML-escaped in attributes");
  }
  const giftCard = read("templates/gift_card.liquid");
  assert.match(giftCard, /\{%- layout none -%\}/);
  assert.doesNotMatch(giftCard, /redirect|location\.replace|http-equiv/);
  assert.match(read("templates/robots.txt.liquid"), /User-agent: \*\nDisallow: \//);
});

test("brand detection uses the same collections and cart markers as our app", async () => {
  const snippet = read("snippets/redirect-target.liquid");
  const catalog = read("app/shopify-catalog.ts", root);
  for (const handle of ["ab3d-3d-produkte", "cappatex", "cappatex-selbst-gestalten"]) {
    assert.match(catalog, new RegExp(`"${handle}"`), `${handle} is a collection of app/shopify-catalog.ts`);
    assert.match(snippet, new RegExp(`'${handle}'`), `${handle} is mapped in the theme`);
  }
  // Blanks sit in both CAPPATEX collections in Shopify: the blank check must come first.
  assert.ok(snippet.indexOf("handles contains 'cappatex-selbst-gestalten'") < snippet.indexOf("handles contains 'cappatex'\n"));
  assert.match(read("app/api/cappatex/checkout/route.ts", root), /key: "CAPPATEX_ORDER", value: "true"/);
  assert.match(read("app/api/shopify/checkout/route.ts", root), /key: "AB3D_STOREFRONT", value: "true"/);
  assert.match(snippet, /cart\.attributes\.CAPPATEX_ORDER == 'true'/);
  assert.match(snippet, /cart\.attributes\.AB3D_STOREFRONT == 'true'/);
});

test("every redirect target exists in our frontends for both brands", () => {
  const snippet = read("snippets/redirect-target.liquid");
  assert.match(snippet, /assign path = '\/kollektion\/' \| append: product\.handle/);
  assert.ok(existsSync(new URL("app/cappatex/kollektion/[handle]/page.tsx", root)), "CAPPATEX product page exists");
  assert.match(snippet, /assign path = '\/\?produkt=' \| append: product\.handle/);
  assert.match(read("app/page.tsx", root), /\?\.produkt;/, "AB3D opens ?produkt=<handle>");
  for (const id of ["kollektion", "studio"]) {
    assert.match(read("app/cappatex/" + (id === "studio" ? "cappatex-designer.tsx" : "finished-collection.tsx"), root), new RegExp(`id="${id}"`));
  }
  assert.match(read("app/shop-product-ui.tsx", root), /id="kollektion"/);
  const paths = [...snippet.matchAll(/assign path = '(\/(?:recht[^']*|kontakt))'/g)].map(match => match[1]);
  assert.deepEqual([...new Set(paths)].sort(), ["/kontakt", "/recht", "/recht/agb", "/recht/datenschutz", "/recht/impressum", "/recht/versand-rueckgabe"]);
  for (const path of new Set(paths)) {
    for (const prefix of ["app", "app/cappatex"]) assert.ok(existsSync(new URL(`${prefix}${path}/page.tsx`, root)), `${prefix}${path}/page.tsx exists`);
  }
});

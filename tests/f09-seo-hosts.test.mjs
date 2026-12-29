// F09 · Sitemap und Robots je Marke. Ohne eingetragene Domain bleibt die Ausgabe exakt wie bisher;
// erst eine in app/brand.ts bestätigte Markendomain trennt die Einträge. Hosts hier nur simuliert (example.test).
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";

registerHooks({ resolve(specifier, context, nextResolve) {
  // Only the pure helpers are called here; the request host is covered by the source check below.
  if (specifier === "next/headers") return { url: "data:text/javascript,export async function headers() { return new Headers(); }", shortCircuit: true };
  if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const candidate = new URL(`${specifier}.ts`, context.parentURL);
    if (existsSync(candidate)) return nextResolve(candidate.href, context);
  }
  return nextResolve(specifier, context);
} });

const { BRANDS, brandIdForHost } = await import("../app/brand.ts");
const { SHARED_ORIGIN } = await import("../app/brand-routing.ts");
const { brandSitemap } = await import("../app/sitemap.ts");
const { brandRobots } = await import("../app/robots.ts");

function withHosts(ab3d, cappatex, run) {
  const before = [BRANDS.ab3d.hosts, BRANDS.cappatex.hosts];
  BRANDS.ab3d.hosts = ab3d; BRANDS.cappatex.hosts = cappatex;
  try { run(); } finally { [BRANDS.ab3d.hosts, BRANDS.cappatex.hosts] = before; }
}
const legal = ["/recht", "/recht/impressum", "/recht/datenschutz", "/recht/agb", "/recht/versand-rueckgabe", "/recht/ki-produktsicherheit", "/recht/tokenpakete"];
const urls = entries => entries.map(entry => entry.url).sort();

test("F09 without configured domains the shared address keeps both brands and the AB3D sitemap, exactly as before", () => {
  assert.deepEqual(BRANDS.ab3d.hosts, []); assert.deepEqual(BRANDS.cappatex.hosts, []);
  assert.equal(brandIdForHost(new URL(SHARED_ORIGIN).host), null);
  const expected = [SHARED_ORIGIN, `${SHARED_ORIGIN}/studio`, `${SHARED_ORIGIN}/kontakt`, ...legal.map(route => `${SHARED_ORIGIN}${route}`),
    `${SHARED_ORIGIN}/cappatex`, `${SHARED_ORIGIN}/cappatex/kontakt`, ...legal.map(route => `${SHARED_ORIGIN}/cappatex${route}`)].sort();
  assert.deepEqual(urls(brandSitemap(null)), expected);
  assert.deepEqual(brandRobots(null), { rules: { userAgent: "*", allow: ["/", "/cappatex", "/recht/"], disallow: ["/api/", "/konto"] },
    sitemap: `${SHARED_ORIGIN}/sitemap.xml` });
});

test("F09 a confirmed brand domain lists only its own pages and points robots to its own sitemap", () => {
  withHosts(["www.ab3d.example.test"], ["www.cappatex.example.test"], () => {
    assert.equal(brandIdForHost("www.cappatex.example.test"), "cappatex");
    const cappatex = urls(brandSitemap("cappatex"));
    assert.ok(cappatex.length === 2 + legal.length);
    assert.ok(cappatex.every(url => url.startsWith("https://www.cappatex.example.test")), "only CAPPATEX URLs");
    assert.ok(cappatex.includes("https://www.cappatex.example.test/recht/impressum"), "short legal path on the own domain");
    assert.ok(!cappatex.some(url => url.includes("/cappatex/")), "no internal prefix on the own domain");
    const ab3d = urls(brandSitemap("ab3d"));
    assert.ok(ab3d.length === 3 + legal.length);
    assert.ok(ab3d.every(url => url.startsWith("https://www.ab3d.example.test")), "only AB3D URLs");
    assert.equal(brandRobots("cappatex").sitemap, "https://www.cappatex.example.test/sitemap.xml");
    assert.equal(brandRobots("ab3d").sitemap, "https://www.ab3d.example.test/sitemap.xml");
    for (const brand of ["ab3d", "cappatex"]) assert.deepEqual(brandRobots(brand).rules.disallow, ["/api/", "/konto"]);
  });
});

test("F09 CAPPATEX-only launch: search engines get only CAPPATEX pages on the shared address", () => {
  const paused = urls(brandSitemap(null, new Date(), true));
  assert.equal(paused.length, 2 + legal.length);
  assert.ok(paused.every(url => url.startsWith(`${SHARED_ORIGIN}/cappatex`)), "no AB3D page is offered");
  const { rules, sitemap } = brandRobots(null, true);
  assert.equal(sitemap, `${SHARED_ORIGIN}/sitemap.xml`);
  assert.deepEqual(rules.allow, ["/", "/cappatex"]);
  for (const page of ["/api/", "/konto", "/studio", "/modelle", "/recht"]) assert.ok(rules.disallow.includes(page), page);
  assert.ok(!rules.disallow.some(page => page === "/" || "/cappatex".startsWith(page) || "/assets/".startsWith(page)), "CAPPATEX and its files stay readable");
});

test("F09 sitemap and robots read the request host and nothing else", () => {
  for (const file of ["app/sitemap.ts", "app/robots.ts"]) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    assert.match(source, /brandIdForHost\(\(await headers\(\)\)\.get\("host"\)\)/, file);
    assert.doesNotMatch(source, /chatgpt\.site|example/, file);
  }
});

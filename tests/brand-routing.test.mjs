import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";

registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const candidate = new URL(`${specifier}.ts`, context.parentURL);
    if (existsSync(candidate)) return nextResolve(candidate.href, context);
  }
  return nextResolve(specifier, context);
} });

const { BRANDS } = await import("../app/brand.ts");
const routing = await import("../app/brand-routing.ts");
const { resolveBrandRouting, brandUrl, brandOrigin, isSharedPath, SHARED_ORIGIN } = routing;

// Hosts are real configuration; tests only simulate them temporarily (example.test is reserved).
function withHosts(ab3d, cappatex, run) {
  const before = [BRANDS.ab3d.hosts, BRANDS.cappatex.hosts];
  BRANDS.ab3d.hosts = ab3d; BRANDS.cappatex.hosts = cappatex;
  try { run(); } finally { [BRANDS.ab3d.hosts, BRANDS.cappatex.hosts] = before; }
}

test("no domains configured: routing is a no-op and URLs stay on the shared address", () => {
  assert.deepEqual(BRANDS.ab3d.hosts, []);
  assert.deepEqual(BRANDS.cappatex.hosts, []);
  for (const path of ["/", "/cappatex", "/cappatex/designs", "/studio", "/api/account"]) {
    assert.deepEqual(resolveBrandRouting(new URL(SHARED_ORIGIN).host, path), { type: "next" });
  }
  assert.equal(brandOrigin("cappatex"), SHARED_ORIGIN);
  assert.equal(brandUrl("cappatex", "/cappatex/designs"), `${SHARED_ORIGIN}/cappatex/designs`);
  assert.equal(brandUrl("ab3d", "/"), SHARED_ORIGIN);
});

test("cappatex domain: short paths are rewritten, prefixed paths redirect to one canonical URL", () => {
  withHosts(["ab3d.example.test"], ["cappatex.example.test"], () => {
    assert.deepEqual(resolveBrandRouting("cappatex.example.test", "/"), { type: "rewrite", pathname: "/cappatex" });
    assert.deepEqual(resolveBrandRouting("CAPPATEX.example.test:443", "/designs"), { type: "rewrite", pathname: "/cappatex/designs" });
    assert.deepEqual(resolveBrandRouting("cappatex.example.test", "/cappatex/sammlung", "?a=1"), { type: "redirect", location: "https://cappatex.example.test/sammlung?a=1", status: 308 });
    assert.deepEqual(resolveBrandRouting("cappatex.example.test", "/cappatex"), { type: "redirect", location: "https://cappatex.example.test/", status: 308 });
    for (const shared of ["/api/cappatex/designs", "/konto", "/signin-with-chatgpt", "/fonts/inter-latin-var.woff2", "/cappatex/og.png".replace("/cappatex", ""), "/robots.txt"]) {
      assert.deepEqual(resolveBrandRouting("cappatex.example.test", shared), { type: "next" }, shared);
    }
    // Legal pages are brand-specific (same text, CAPPATEX frame): /recht on the CAPPATEX domain is the CAPPATEX legal center.
    assert.deepEqual(resolveBrandRouting("cappatex.example.test", "/recht/agb"), { type: "rewrite", pathname: "/cappatex/recht/agb" });
    assert.deepEqual(resolveBrandRouting("cappatex.example.test", "/cappatex/recht/impressum"), { type: "redirect", location: "https://cappatex.example.test/recht/impressum", status: 308 });
    assert.equal(brandUrl("cappatex", "/cappatex/designs"), "https://cappatex.example.test/designs");
    assert.equal(brandUrl("cappatex", "/cappatex"), "https://cappatex.example.test");
  });
});

test("ab3d domain keeps its own pages and sends CAPPATEX pages to the CAPPATEX domain", () => {
  withHosts(["ab3d.example.test"], ["cappatex.example.test"], () => {
    assert.deepEqual(resolveBrandRouting("ab3d.example.test", "/studio"), { type: "next" });
    assert.deepEqual(resolveBrandRouting("ab3d.example.test", "/cappatex/designs"), { type: "redirect", location: "https://cappatex.example.test/designs", status: 308 });
  });
  withHosts(["ab3d.example.test"], [], () => {
    assert.deepEqual(resolveBrandRouting("ab3d.example.test", "/cappatex"), { type: "next" });
  });
});

test("shared paths and files are never brand-rewritten", () => {
  for (const path of ["/api/x", "/konto", "/konto/abo", "/_next/static/a.js", "/models/a.glb", "/favicon.svg"]) assert.equal(isSharedPath(path), true, path);
  for (const path of ["/", "/designs", "/kontakt", "/kontoauszug", "/rechtliches", "/recht"]) assert.equal(isSharedPath(path), false, path);
});

test("proxy, sitemap and robots use the central brand configuration", () => {
  const proxy = readFileSync(new URL("../proxy.ts", import.meta.url), "utf8");
  assert.match(proxy, /resolveBrandRouting\(/);
  assert.match(proxy, /export default function proxy/);
  for (const file of ["../app/sitemap.ts", "../app/robots.ts", "../app/layout.tsx"]) {
    const source = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.doesNotMatch(source, /chatgpt\.site/, `${file} should not hardcode the shared address`);
  }
});

test("brand files under /cappatex and platform auth paths keep working on both brand domains", () => {
  withHosts(["ab3d.example.test"], ["cappatex.example.test"], () => {
    // CAPPATEX files live in public/cappatex/: the social image and mockups must be served as they are,
    // otherwise /cappatex/og.png would be redirected to /og.png (the AB3D image) and mockups would 404.
    for (const file of ["/cappatex/og.png", "/cappatex/favicon.svg", "/cappatex/mockups/gildan-64000-white.webp"]) {
      assert.deepEqual(resolveBrandRouting("cappatex.example.test", file), { type: "next" }, `cappatex host ${file}`);
      assert.deepEqual(resolveBrandRouting("ab3d.example.test", file), { type: "next" }, `ab3d host ${file}`);
    }
    // Platform sign-in, sign-out and callback must never be rewritten into /cappatex/….
    for (const path of ["/signin-with-chatgpt", "/signout-with-chatgpt", "/callback"]) {
      assert.equal(isSharedPath(path), true, path);
      assert.deepEqual(resolveBrandRouting("cappatex.example.test", path, "?return_to=%2F"), { type: "next" }, path);
    }
    // Brand pages are unaffected by the file rule.
    assert.deepEqual(resolveBrandRouting("cappatex.example.test", "/cappatex/designs"), { type: "redirect", location: "https://cappatex.example.test/designs", status: 308 });
    assert.deepEqual(resolveBrandRouting("cappatex.example.test", "/anmelden"), { type: "rewrite", pathname: "/cappatex/anmelden" });
  });
});

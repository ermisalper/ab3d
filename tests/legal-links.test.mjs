import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
registerHooks({ resolve(specifier, context, next) {
  if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const candidate = new URL(`${specifier}.ts`, context.parentURL);
    if (existsSync(candidate)) return next(candidate.href, context);
  }
  return next(specifier, context);
} });
const { BRANDS } = await import("../app/brand.ts");
const { legalLinks, legalCartAttributes, ACCOUNT_LEGAL_BRAND } = await import("../app/legal-links.ts");
test("checkout and mail legal links keep each brand on shared and separate domains; shared credit keeps AB3D terms", () => {
  assert.match(legalLinks("cappatex").terms, /\/cappatex\/recht\/agb$/);
  const before = [BRANDS.ab3d.hosts, BRANDS.cappatex.hosts];
  try {
    BRANDS.ab3d.hosts = ["ab3d.example.test"]; BRANDS.cappatex.hosts = ["cappatex.example.test"];
    assert.equal(legalLinks("cappatex").privacy, "https://cappatex.example.test/recht/datenschutz");
    assert.equal(legalLinks("cappatex").imprint, "https://cappatex.example.test/recht/impressum");
    assert.equal(legalLinks(ACCOUNT_LEGAL_BRAND).tokenTerms, "https://ab3d.example.test/recht/tokenpakete");
    assert.deepEqual(legalCartAttributes("cappatex"), [
      { key: "LEGAL_TERMS_URL", value: "https://cappatex.example.test/recht/agb" },
      { key: "LEGAL_PRIVACY_URL", value: "https://cappatex.example.test/recht/datenschutz" },
    ]);
  } finally { [BRANDS.ab3d.hosts, BRANDS.cappatex.hosts] = before; }
});

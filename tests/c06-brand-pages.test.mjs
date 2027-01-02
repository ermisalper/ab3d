import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { closeHarness, json, mount, until } from "./helpers/component-dom.mjs";

const { default: CreationGallery } = await import("../app/creation-gallery.tsx");
after(closeHarness);
const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const legalSlugs = ["agb", "datenschutz", "impressum", "ki-produktsicherheit", "versand-rueckgabe", "tokenpakete"];

test("CAPPATEX legal center reuses the shared legal text inside its own brand frame", async () => {
  const shell = await read("app/recht/legal-shell.tsx");
  assert.match(shell, /brand === "cappatex" \? "\/cappatex\/recht" : "\/recht"/);
  assert.match(shell, /area=\{cappatex \? "cappatex" : "objects"\}/);
  for (const slug of ["", ...legalSlugs]) {
    const page = await read(`app/cappatex/recht/${slug ? `${slug}/` : ""}page.tsx`);
    assert.match(page, /brand="cappatex"/, slug || "overview");
    assert.match(page, /\| CAPPATEX"/, slug || "overview");
    assert.match(page, new RegExp(`from "\\.\\./\\.\\.(/\\.\\.)?/recht/${slug ? `${slug}/` : ""}page"`), slug || "overview");
    assert.doesNotMatch(page, /<section>/, "legal text must stay in app/recht, not be copied");
  }
  for (const slug of legalSlugs) {
    const page = await read(`app/recht/${slug}/page.tsx`);
    assert.match(page, /\{ brand = "ab3d" \}: LegalPageProps = \{\}/, slug);
    assert.match(page, /<LegalShell brand=\{brand\}/, slug);
  }
});

test("CAPPATEX surfaces link to CAPPATEX legal pages, AB3D keeps /recht", async () => {
  for (const file of ["app/cappatex/cappatex-studio.tsx", "app/cappatex/vorbereitung/[id]/review.tsx"]) {
    const source = await read(file);
    assert.doesNotMatch(source, /href="\/recht/, file);
    assert.match(source, /href="\/cappatex\/recht\/(agb|impressum)"/, file);
  }
  const login = await read("app/login/email-code-login.tsx");
  assert.match(login, /cappatex: \{[^}]*termsHref: "\/cappatex\/recht\/agb", privacyHref: "\/cappatex\/recht\/datenschutz"/);
  assert.match(login, /ab3d: \{[^}]*termsHref: "\/recht\/agb"/);
  const sitemap = await read("app/sitemap.ts");
  assert.match(sitemap, /brandUrl\("cappatex", `\/cappatex\$\{route\}`\)/);
});

test("gallery load failure offers a retry and hides pagination", async () => {
  let calls = 0;
  const ui = await mount(CreationGallery, { studio: "cappatex", scope: "public" }, { fetch: async () => {
    calls++;
    return calls === 1 ? json({ error: "Die Sammlung konnte nicht geladen werden." }, 503) : json({ items: [], hasMore: false });
  } });
  try {
    await until(() => assert.ok(ui.button("Erneut versuchen")));
    assert.ok(ui.container.querySelector('.gallery-error-state [role="alert"]'));
    assert.equal(ui.container.querySelector(".gallery-pagination"), null);
    await ui.click(ui.button("Erneut versuchen"));
    await until(() => assert.match(ui.text(), /Platz für die ersten Werke/));
    assert.equal(calls, 2);
    assert.equal(ui.container.querySelector(".gallery-pagination"), null);
  } finally { await ui.close(); }
});

test("token pack rules decided on 29.12.2026 are stated completely and the same for both brands", async () => {
  const { default: Conditions } = await import("../app/recht/tokenpakete/page.tsx");
  for (const brand of ["cappatex", "ab3d"]) {
    const ui = await mount(Conditions, { brand });
    try {
      for (const rule of [/Tokens verfallen nicht/, /fehl, erhältst du den Token automatisch zurück/, /Der Token ist verbraucht/,
        /innert 14 Tagen nach dem Kauf zahlen wir dir den Kaufpreis zurück/, /nicht zurückgezahlt, auch nicht anteilig\. Die restlichen Tokens bleiben gültig/,
        /korrigieren wir immer/, /Gesetzliche Rechte bleiben vorbehalten/]) assert.match(ui.text(), rule, brand);
    } finally { await ui.close(); }
  }
});

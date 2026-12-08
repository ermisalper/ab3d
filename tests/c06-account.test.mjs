// C-06 · Konto, Sammlung, Gestaltungen: nur Darstellung. Prüft, dass Zugang, Abmeldung und Betreiberlinks
// unverändert bleiben und der neue Sichtbarkeitsstatus nur zeigt, was der Server liefert.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { closeHarness, json, mount, until } from "./helpers/component-dom.mjs";

const { default: CreationGallery } = await import("../app/creation-gallery.tsx");
after(closeHarness);

const source = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("C-06 Konto keeps the login gate, the document sign-out and operator-only links", () => {
  const page = source("app/konto/page.tsx");
  assert.match(page, /await requireChatGPTUser\("\/konto"\)/);
  assert.match(page, /<SiteHeader area="objects"/);
  assert.match(page, /<nav className="account-tabs" aria-label="Mein Konto">/);
  assert.match(page, /<Link href="\/konto" aria-current="page">Übersicht<\/Link>/);
  for (const href of ["/sammlung", "/cappatex/sammlung", "/cappatex/gestaltungen"]) assert.match(page, new RegExp(`<Link href="${href}">`));
  // ChatGPT sessions keep the plain document request to the existing endpoint; an own customer session (X-07/D.4)
  // signs out via POST. The behaviour of both paths is tested in tests/x07-customer-session-ui.test.mjs.
  assert.match(page, /<SignOutControl className="account-tabs-signout" provider=\{typeof provider === "string" \? provider : null\} legacyHref=\{chatGPTSignOutPath\("\/"\)\} \/>/);
  assert.doesNotMatch(page, /<Link[^>]*chatGPTSignOutPath/);
  assert.match(page, /const isOperator = isOwnerEmail\(user\.email\);/);
  assert.match(page, /const isCappatexOperator = generationAccess\(user\.email, "owner", process\.env\.CAPPATEX_GENERATION_ALLOWED_EMAILS\)\.allowed;/);
  assert.match(page, /\{isOperator && <Link href="\/betrieb">/);
  assert.match(page, /\{isCappatexOperator && <Link href="\/cappatex\/betrieb">/);
  assert.doesNotMatch(page, /style=\{/);
});

const work = (n, visibility, state = "ready") => ({ id: `synthetic-ab3d-${n}`, studio: "ab3d", title: `Synthetisches Werk ${n}`, category: "home",
  createdAt: Date.parse("2026-12-01T10:00:00Z"), thumbnailUrl: null, modelUrl: null, visibility, state, revision: 1, sourceId: null,
  sourceType: null, resultTaskId: null, canRequestPublic: false });

test("C-06 Sammlung marks each work with the visibility the server sent and nothing else", async () => {
  const list = [work(1, "private"), work(2, "pending"), work(3, "published"), work(4, "rejected", "creating")];
  const calls = [];
  const ui = await mount(CreationGallery, { studio: "ab3d", scope: "mine" }, {
    url: "https://x.example.test/sammlung",
    fetch: async (url, init) => { calls.push(init?.method || "GET"); return json({ items: list, hasMore: false, canReview: false }); },
  });
  try {
    await until(() => assert.equal(ui.container.querySelectorAll(".gallery-work-status").length, list.length));
    const status = [...ui.container.querySelectorAll(".gallery-work-status")];
    assert.deepEqual(status.map(node => node.getAttribute("data-visibility")), list.map(item => item.visibility));
    assert.match(status[0].textContent, /^Privat · Gespeichert$/);
    assert.match(status[1].textContent, /^Wartet auf Freigabe · Gespeichert$/);
    assert.match(status[2].textContent, /^In der Galerie · Gespeichert$/);
    assert.match(status[3].textContent, /^Nicht freigegeben · Ergebnis wird vorbereitet$/);
    assert.equal(calls.every(method => method === "GET"), true);
  } finally { await ui.close(); }
});

test("C-06 styles stay presentation-only and scoped", () => {
  const css = source("app/brand-system.css");
  const block = css.slice(css.indexOf("/* C-06 · Konto (AB3D)"));
  assert.ok(block.length > 0);
  assert.doesNotMatch(block, /display:\s*none/, "nothing is hidden by the C-06 styles");
  assert.match(block, /\.brand-ab3d \.gallery-work-image > span \{ color: var\(--muted\); \}/);
});

// Startbereitschaft: unbekannte Adressen zeigen eine eigene Seite je Marke mit Wegen zurück (statt nacktem „Not Found“).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { closeHarness, mount } from "./helpers/component-dom.mjs";

const { default: NotFoundView } = await import("../app/not-found-view.tsx");
after(closeHarness);

const links = ui => [...ui.container.querySelectorAll(".not-found-ways a")].map(link => link.getAttribute("href"));

test("404 on the shared address follows the path: CAPPATEX paths get the CAPPATEX frame and ways back", async () => {
  const ui = await mount(NotFoundView, { hostBrand: null }, { url: "https://shared.example.test/cappatex/gibt-es-nicht" });
  try {
    assert.ok(ui.container.querySelector(".brand-cappatex .not-found-cappatex"));
    assert.equal(ui.container.querySelector("h1").textContent, "Diese Seite gibt es nicht.");
    assert.deepEqual(links(ui), ["/cappatex", "/cappatex#studio", "/cappatex/designs", "/cappatex/kontakt"]);
    assert.equal(ui.container.querySelectorAll("main#main-content").length, 1);
  } finally { await ui.close(); }
});

test("404 elsewhere on the shared address is AB3D", async () => {
  const ui = await mount(NotFoundView, { hostBrand: null }, { url: "https://shared.example.test/gibt-es-nicht" });
  try {
    assert.equal(ui.container.querySelector(".brand-cappatex"), null);
    assert.ok(ui.container.querySelector(".not-found-ab3d"));
    assert.deepEqual(links(ui), ["/", "/#kollektion", "/studio", "/kontakt"]);
  } finally { await ui.close(); }
});

test("404 on the missing local platform sign-in keeps the brand the visitor came from", async () => {
  for (const [returnTo, brand] of [["/cappatex#studio", "cappatex"], ["/cappatex/sammlung", "cappatex"], ["/konto", "ab3d"], ["/cappatexx", "ab3d"]]) {
    const ui = await mount(NotFoundView, { hostBrand: null }, { url: `https://shared.example.test/signin-with-chatgpt?return_to=${encodeURIComponent(returnTo)}` });
    try { assert.ok(ui.container.querySelector(`.not-found-${brand}`), returnTo); } finally { await ui.close(); }
  }
  const ui = await mount(NotFoundView, { hostBrand: null }, { url: "https://shared.example.test/gibt-es-nicht?return_to=%2Fcappatex" });
  try { assert.ok(ui.container.querySelector(".not-found-ab3d"), "other addresses follow their own path"); } finally { await ui.close(); }
});

test("404 on a later own CAPPATEX domain follows the host, not the short path", async () => {
  const ui = await mount(NotFoundView, { hostBrand: "cappatex" }, { url: "https://cappatex.example.test/gibt-es-nicht" });
  try {
    assert.ok(ui.container.querySelector(".brand-cappatex .not-found-cappatex"));
  } finally { await ui.close(); }
});

test("the root not-found page decides the brand from the host and is not indexed", () => {
  const page = readFileSync(new URL("../app/not-found.tsx", import.meta.url), "utf8");
  assert.match(page, /brandIdForHost\(\(await headers\(\)\)\.get\("host"\)\)/);
  assert.match(page, /robots: \{ index: false/);
});

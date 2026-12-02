import assert from "node:assert/strict";
import { after, test } from "node:test";
import { act } from "react";
import { closeHarness, json, mount, until } from "./helpers/component-dom.mjs";

const { default: CappatexDesigner } = await import("../app/cappatex/cappatex-designer.tsx");
after(closeHarness);

const account = { account: { email: "creator@example.test", cappatexGeneration: { enabled: true, pilotOwner: false },
  cappatexUpload: { enabled: true }, capabilities: { canDownloadHd: false } } };
function fixture() {
  const calls = [];
  return { calls, url: "https://ab3d.example.test/cappatex", fetch: async (url, init = {}) => {
    calls.push([url, init.method || "GET"]);
    assert.equal(init.method || "GET", "GET", "stage 1 helpers never generate or upload");
    if (url === "/api/account") return json(account);
    assert.equal(url, "/api/cappatex/catalog"); return json({ products: [] });
  } };
}

test("CAPPATEX stage 1: idea starters fill the prompt and format choice reshapes the preview frame", async () => {
  const fx = fixture(), ui = await mount(CappatexDesigner, {}, fx);
  try {
    await until(() => assert.equal(ui.button("Mit KI gestalten").disabled, false));
    assert.equal(ui.button("Mit KI gestalten").getAttribute("aria-label"), "Mit KI gestalten");
    const starters = ui.container.querySelectorAll(".cappatex-idea-starters button");
    assert.equal(starters.length, 4);
    await ui.click(starters[1]);
    const textarea = ui.container.querySelector("textarea");
    assert.match(textarea.value, /^Eine Retro-Sonne/);
    assert.equal(ui.container.querySelector(".cappatex-idea-starters"), null, "starters hide once the prompt has text");
    assert.match(ui.container.querySelector(".cappatex-motif-frame p").textContent, /«Eine Retro-Sonne/);

    const frame = () => ui.container.querySelector(".cappatex-motif-frame");
    assert.equal(frame().getAttribute("data-canvas"), "portrait");
    await ui.click(ui.button("Querformat"));
    assert.equal(ui.button("Querformat").getAttribute("aria-pressed"), "true");
    assert.equal(frame().getAttribute("data-canvas"), "landscape");
    assert.match(frame().querySelector("small").textContent, /Minimal · Querformat/);
    await ui.click(ui.button("Retro"));
    assert.match(frame().querySelector("small").textContent, /Retro · Querformat/);
    assert.deepEqual(fx.calls.map(([url]) => url).sort(), ["/api/account", "/api/cappatex/catalog"]);
  } finally { await ui.close(); }
});

test("CAPPATEX stage 1: the drop zone shows the chosen file locally, rejects other types and uploads nothing", async () => {
  const fx = fixture(), ui = await mount(CappatexDesigner, {}, fx);
  const created = [], revoked = [];
  const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
  URL.createObjectURL = file => { const url = `blob:local-${created.length}`; created.push([url, file.name]); return url; };
  URL.revokeObjectURL = url => { revoked.push(url); };
  const choose = async file => { const input = ui.container.querySelector('input[type="file"]');
    Object.defineProperty(input, "files", { value: file ? [file] : [], configurable: true });
    await act(async () => input.dispatchEvent(new window.Event("change", { bubbles: true }))); };
  try {
    await until(() => assert.equal(ui.button("Eigenes Bild verwenden").disabled, false));
    await ui.click(ui.button("Eigenes Bild verwenden"));
    assert.match(ui.container.querySelector(".cappatex-dropzone").textContent, /Hierher ziehen oder tippen/);

    await choose(new File(["x"], "notiz.pdf", { type: "application/pdf" }));
    assert.match(ui.text(), /Bitte wähle ein PNG- oder JPG-Bild/);
    assert.equal(created.length, 0);

    await choose(new File([new Uint8Array(2048)], "motiv.png", { type: "image/png" }));
    const zone = ui.container.querySelector(".cappatex-dropzone");
    assert.ok(zone.classList.contains("has-file"));
    assert.match(zone.textContent, /motiv\.png/);
    assert.match(zone.textContent, /2 KB · Noch nicht übernommen/);
    assert.equal(zone.querySelector("img").getAttribute("src"), "blob:local-0");
    assert.equal(ui.text().includes("Bitte wähle ein PNG- oder JPG-Bild"), false, "a valid file clears the type error");

    await choose(new File([new Uint8Array(10)], "zwei.jpg", { type: "image/jpeg" }));
    assert.deepEqual(revoked, ["blob:local-0"], "the previous local preview is released");
    assert.equal(ui.button("Eigenes Bild übernehmen").disabled, true, "rights confirmation is still required");
    assert.ok(fx.calls.every(([, method]) => method === "GET"));
  } finally { await ui.close(); URL.createObjectURL = original.create; URL.revokeObjectURL = original.revoke; }
  assert.ok(revoked.includes("blob:local-1"), "unmount releases the last local preview");
});

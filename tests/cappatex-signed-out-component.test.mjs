// Signed-out visitors learn before they fill anything in that motifs need an account, and get a way to sign in
// instead of a disabled button. Offline: account and catalogue answers are synthetic; nothing is created.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { closeHarness, json, mount, until } from "./helpers/component-dom.mjs";

const { default: CappatexDesigner } = await import("../app/cappatex/cappatex-designer.tsx");
after(closeHarness);

const SIGN_IN = "/signin-with-chatgpt?return_to=%2Fcappatex%23studio";
const open = account => mount(CappatexDesigner, {}, { url: "https://ab3d.example.test/cappatex#studio", fetch: async (url, init = {}) => {
  assert.equal(init.method || "GET", "GET");
  if (String(url).startsWith("/api/account")) return account();
  if (String(url).startsWith("/api/cappatex/catalog")) return json({ products: [], message: "Synthetischer leerer Katalog" });
  throw new Error(`Unexpected offline fetch: ${url}`);
} });
const NOT_RELEASED = /für dein Konto noch nicht freigegeben|angemeldetes Betreiberkonto/;

test("signed out: the note comes before the inputs and both ways offer the sign-in instead of a dead button", async () => {
  const ui = await open(() => json({ error: "Bitte zuerst anmelden." }, 401));
  try {
    const note = await until(() => { const found = ui.container.querySelector(".cappatex-sign-in-note"); assert.ok(found); return found; });
    assert.match(note.textContent, /nicht angemeldet.*brauchst du ein Konto.*gehen dabei verloren/);
    assert.equal(note.querySelector("a").getAttribute("href"), SIGN_IN);
    assert.equal(note.nextElementSibling.querySelector("legend").textContent, "Wie möchtest du starten?");
    for (const [source, hint] of [["Mit KI gestalten", "ein Motiv zu erstellen"], ["Eigenes Bild verwenden", "ein eigenes Bild zu verwenden"]]) {
      await ui.click(ui.container.querySelector(`button[aria-label="${source}"]`));
      const action = ui.container.querySelector(".cappatex-generate");
      assert.equal(action.tagName, "A", source); assert.equal(action.getAttribute("href"), SIGN_IN);
      assert.equal(ui.container.querySelector(".cappatex-create-review .cappatex-action-hint").textContent, `Bitte melde dich an, um ${hint}.`);
      assert.doesNotMatch(ui.text(), NOT_RELEASED);
    }
  } finally { await ui.close(); }
});

test("signed in without a release: no sign-in note, the button stays locked and says why", async () => {
  const ui = await open(() => json({ account: { email: "kundin@example.test", cappatexGeneration: { enabled: false }, cappatexUpload: { enabled: false }, capabilities: {} } }));
  try {
    await until(() => assert.match(ui.container.querySelector(".cappatex-action-hint").textContent, /noch nicht freigegeben/));
    assert.equal(ui.container.querySelector(".cappatex-sign-in-note"), null);
    const action = ui.container.querySelector(".cappatex-generate");
    assert.equal(action.tagName, "BUTTON"); assert.equal(action.disabled, true);
  } finally { await ui.close(); }
});

test("signed in without tokens: the note comes before the inputs and names the way without a token", async () => {
  const account = changes => () => json({ account: { email: "kundin@example.test", unlimited: false, tokenBalance: 0,
    cappatexGeneration: { enabled: true, pilotOwner: false }, cappatexUpload: { enabled: true }, capabilities: {}, ...changes } });
  const ui = await open(account({}));
  try {
    const note = await until(() => { const found = ui.container.querySelector(".cappatex-token-note"); assert.ok(found); return found; });
    assert.match(note.textContent, /brauchst du 1 Design-Token.*Guthaben ist 0.*eigenes Bild kannst du ohne Token/);
    assert.equal(note.querySelector("a").getAttribute("href"), "/cappatex/konto#tokens-kaufen");
    assert.ok(note.nextElementSibling.classList.contains("cappatex-prompt"));
    assert.match(ui.container.querySelector("#cappatex-generation-hint").textContent, /Guthaben ist 0/);
    await ui.click(ui.container.querySelector('button[aria-label="Eigenes Bild verwenden"]'));
    assert.equal(ui.container.querySelector(".cappatex-token-note"), null, "uploads need no token");
  } finally { await ui.close(); }
  for (const changes of [{ tokenBalance: 2 }, { unlimited: true }, { cappatexGeneration: { enabled: true, pilotOwner: true } }, { tokenBalance: undefined }]) {
    const other = await open(account(changes));
    try {
      await until(() => assert.match(other.container.querySelector("#cappatex-generation-hint").textContent, /mindestens 12 Zeichen/));
      assert.equal(other.container.querySelector(".cappatex-token-note"), null, JSON.stringify(changes));
    } finally { await other.close(); }
  }
});

// «Erneut prüfen» in the real CAPPATEX studio while the account changes, and the first load without a confirmed account.
// Same account: motif, placement and unsent input stay. Another account or a sign-out: a new session starts in the tab,
// the previous account's studio details leave the address and its tab draft stays under its own key. Unconfirmed session
// (500, network, unreadable answer): nothing account-bound is read, shown or saved, and a later check restores everything.
// Offline: account, catalogue and motif answers are synthetic stubs. Only reads, except one explicit motif creation (a stub,
// no image service). No provider is contacted and nothing is saved on a server.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { closeHarness, deferred, json, MemoryStorage, mount, until } from "./helpers/component-dom.mjs";

const { default: CappatexDesigner } = await import("../app/cappatex/cappatex-designer.tsx");
const { CAPPATEX_DESIGN_PROFILES } = await import("../app/cappatex-design-profiles.ts");
const { initialPlacement } = await import("../app/cappatex-print-profile.ts");
const { accountDraftKey, studioIdentity } = await import("../app/cappatex-recovery.ts");
after(closeHarness);

// The studio asks for scrolling and focus; the simulator has no viewport (see component-dom.mjs), so the requests are
// only recorded here. Whether the explanation is really visible is checked by cappatex-account-retry-browser-check.mjs.
const viewCalls = [];
// The simulator does not track focus either. Like a browser, focus() only moves it to a focusable element that is shown
// and not inert, and a focused element that is removed, hidden or made inert leaves the focus to the body.
const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]";
let focused = null;
const moveFocus = element => { if (element.matches(FOCUSABLE) && !element.closest("[hidden], [inert]")) focused = element; };
{
  const prototype = window.HTMLElement.prototype, focus = prototype.focus, scroll = prototype.scrollIntoView;
  prototype.focus = function (...args) {
    viewCalls.push({ kind: "focus", element: this });
    moveFocus(this);
    return focus?.apply(this, args);
  };
  prototype.scrollIntoView = function (options) { viewCalls.push({ kind: `scroll:${options?.block}`, element: this }); return scroll.call(this, options); };
}
Object.defineProperty(document, "activeElement", { configurable: true,
  get: () => focused?.isConnected && !focused.closest("[hidden], [inert]") ? focused : document.body });
const viewRequests = (start, element) => viewCalls.slice(start).filter(call => call.element === element).map(call => call.kind);
// Plain text, never DOM nodes: an assertion diff of a node would print the whole simulated document.
const explanationRequests = start => viewCalls.slice(start).filter(call => call.element.matches?.("[data-restart], .cappatex-account-notice"))
  .map(call => `${call.kind} ${call.element.matches("[data-restart]") ? "restart note" : "account notice"}`);
const settle = () => new Promise(resolve => setTimeout(resolve, 20));

const A = "operator@example.test", B = "kundin@example.test";
const MOTIF_ID = "CPX-QUERFORMAT01", NEW_ID = "CPX-NEUESMOTIV01";
const motifOf = id => ({ designId: id, width: 2400, height: 1600, previewWidth: 600, previewHeight: 400,
  previewUrl: `/api/cappatex/artwork/${id}`, source: "upload", canDownloadOriginal: false });
const PROMPT = "Unversendete Idee: eine alpine Blume als ruhige Linienzeichnung";
const DESIGN_ONLY = "Echtes Blanko für deine Gestaltung: Farbe, Grösse und Platzierung sind wählbar. Bestellungen sind noch gesperrt.";
const OUTAGE = "Die Verfügbarkeit der Blanko-Produkte konnte gerade nicht bestätigt werden.";
const STUDIO_PARAMETERS = ["designId", "profileId", "variantId", "quantity", "country", "x", "y", "scale", "side", "products", "preparationId", "resume"];
const UNCONFIRMED_HINT = "Dein Konto konnte gerade nicht bestätigt werden. Prüfe es oben erneut.";

// Server-shaped design catalogue from the registry geometry; no product is purchase-ready.
function catalogProducts() {
  return ["bella-3480-tde-front", "gildan-64000-opt-front"].map(id => CAPPATEX_DESIGN_PROFILES.find(profile => profile.id === id)).map(profile => ({
    id: profile.id, name: profile.name, kind: profile.kind, profileVersion: profile.version, purchaseReady: false, blockedReason: "Offline test; no sales approval",
    mockupReferenceSize: profile.mockupReferenceSize, optionLabel: profile.optionKey === "paper" ? "Papier" : "Farbe",
    variants: profile.variants.map(variant => {
      const back = profile.backVariants?.find(item => item.shopifyVariantId === variant.shopifyVariantId);
      return { ...structuredClone(variant), available: true, price: null, title: `${variant.color} / ${variant.size}`,
        ...(back ? { back: { area: structuredClone(back.area), mockup: structuredClone(back.mockup) } } : {}) };
    }),
  }));
}
const round4 = value => Math.round(value * 1e4) / 1e4;
const TANK = catalogProducts()[0], WHITE_M = TANK.variants.find(item => item.color === "White" && item.size === "M");
const START = initialPlacement(WHITE_M.area, motifOf(MOTIF_ID));
const SAVED = { x: round4(START.x - .04), y: round4(START.y + .03), scale: round4(START.scale * .8) };
const LINK = `https://ab3d.example.test/cappatex?designId=${MOTIF_ID}&profileId=${TANK.id}&variantId=${encodeURIComponent(WHITE_M.shopifyVariantId)}`
  + `&x=${SAVED.x}&y=${SAVED.y}&scale=${SAVED.scale}#studio`;

const accountBody = email => ({ account: { email, cappatexGeneration: { enabled: true, pilotOwner: email === A },
  cappatexUpload: { enabled: email === A }, capabilities: { canDownloadHd: false } } });
// /api/account as the route answers it. "error", "network" and "unreadable" leave the session unconfirmed.
const ACCOUNT = {
  A: () => json(accountBody(A)),
  B: () => json(accountBody(B)),
  "signed-out": () => json({ error: "Bitte zuerst anmelden." }, 401),
  error: () => json({ error: "Das Token-Konto ist momentan nicht erreichbar." }, 500),
  network: () => { throw new TypeError("synthetic network failure"); },
  unreadable: () => new Response("<html>Wartung</html>", { status: 200, headers: { "Content-Type": "text/html" } }),
};

class RecordingStorage extends MemoryStorage {
  reads = []; writes = [];
  getItem(key) { this.reads.push(key); return super.getItem(key); }
  setItem(key, value) { this.writes.push(key); return super.setItem(key, value); }
}

// `account` is what /api/account answers; `session` is whose cookie the motif routes see. An unconfirmed answer keeps
// A's session, so a motif route would still serve A: the studio must not ask it. `gate` and `designGate` hold back the
// account answer and the motif answers until the test resolves them.
function studio({ url = "https://ab3d.example.test/cappatex#studio", storage = new RecordingStorage(), created = null } = {}) {
  const state = { catalogUp: false, account: "A", session: "A", owners: { [MOTIF_ID]: "A", [NEW_ID]: "A" }, gone: new Set(), gate: null, designGate: null };
  const calls = [], unexpected = [];
  return { state, calls, unexpected, url, storage, fetch: async (path, init = {}) => {
    const method = init.method || "GET";
    calls.push({ path, method });
    if (method !== "GET") {
      // Only A's explicit motif creation may write; it is a stub, no image service is contacted.
      assert.ok(created && method === "POST" && path === "/api/cappatex", `unexpected write ${method} ${path}`);
      return typeof created === "function" ? created() : json(created);
    }
    if (path === "/api/cappatex/catalog") return state.catalogUp ? json({ products: catalogProducts(), checkoutEnabled: false, message: DESIGN_ONLY })
      : json({ products: [], checkoutEnabled: false, message: OUTAGE }, 503);
    if (path === "/api/account") {
      if (state.gate) await state.gate.promise;
      if (state.queue?.length) Object.assign(state, state.queue.shift());
      return ACCOUNT[state.account]();
    }
    const design = /^\/api\/cappatex\/designs\/(CPX-[A-Z0-9]{12})$/.exec(path);
    if (design) {
      if (state.designGate) await state.designGate.promise;
      return state.owners[design[1]] === state.session && !state.gone.has(design[1]) ? json(motifOf(design[1]))
        : json({ error: "Dieses Motiv ist nicht verfügbar." }, 404);
    }
    unexpected.push(path); return json({ error: "unexpected" }, 404);
  } };
}

const visible = element => { if (!element) return false; for (let node = element; node; node = node.parentElement) if (node.hasAttribute?.("hidden")) return false; return true; };
const missing = element => element === null || element === undefined;
// On screen and reachable: no hidden ancestor (studio.css hides `[hidden]` with !important) and no inert one (no focus).
const shown = element => Boolean(element) && !element.closest("[hidden], [inert]");
// What Tab reaches in the studio (or in one part of it), as plain text (see explanationRequests).
const reachable = (ui, root = ui.container) => [...root.querySelectorAll("a[href], button, input, select, textarea, summary, [tabindex]")]
  .filter(element => shown(element) && !element.disabled && element.getAttribute("tabindex") !== "-1")
  .map(element => `${element.tagName.toLowerCase()} ${element.getAttribute("href") || element.textContent.trim()}`);
// Where the studio shows an account's motifs, drafts and inputs: product choice, workspace (motif, product, save step) and
// «Gestaltungsstand sicher laden» with its draft decisions and links.
const accountRegions = ui => [...ui.container.querySelectorAll('.cappatex-comparison, .cappatex-workspace, section[aria-labelledby="cappatex-recovery-heading"]')];
const accountCheck = ui => ui.container.querySelector(".cappatex-account-check");
// Every image of a motif anywhere in the studio (preview, editor, artwork view, product cards), hidden or not.
const motifImages = (ui, id = MOTIF_ID) => [...ui.container.querySelectorAll("img")].filter(img => (img.getAttribute("src") || "").includes(id)).length;
// Only the images of a motif a person can see.
const shownMotifImages = (ui, id = MOTIF_ID) => [...ui.container.querySelectorAll("img")].filter(img => (img.getAttribute("src") || "").includes(id) && shown(img)).length;
const editorMotif = ui => ui.container.querySelector('[alt="Dein unverändertes Motiv in der Druckfläche"]');
const prompt = ui => ui.container.querySelector(".cappatex-prompt textarea");
const catalogNotice = ui => ui.container.querySelector(".cappatex-catalog-notice");
const accountNotice = ui => ui.container.querySelector(".cappatex-account-notice");
const recoveryPanel = ui => ui.container.querySelector('section[aria-labelledby="cappatex-recovery-heading"]');
const restartNote = ui => ui.container.querySelector("[data-restart]")?.getAttribute("data-restart") ?? null;
const generationHint = ui => ui.container.querySelector("#cappatex-generation-hint")?.textContent;
const captureStatus = ui => ui.container.querySelector(".cappatex-capture-status")?.textContent || "";
const studioParameters = () => {
  const url = new URL(window.location.href);
  return Object.fromEntries(STUDIO_PARAMETERS.filter(key => url.searchParams.has(key)).map(key => [key, url.searchParams.get(key)]));
};
const idle = ui => !ui.container.querySelector(".cappatex-flow-steps button").disabled;
const callsSince = (fixture, before = 0) => fixture.calls.slice(before);
const accountReads = (fixture, before = 0) => callsSince(fixture, before).filter(call => call.path === "/api/account").length;
// Requests for a motif or a saved state: account-bound reads.
const ownedReads = (fixture, before = 0) => callsSince(fixture, before).filter(call => /^\/api\/cappatex\/(designs|preparations)\//.test(call.path)).map(call => call.path);
const stored = storage => JSON.stringify([...storage.values]);
// Click a «Erneut prüfen» and wait until every check it started (also a new session's first one) has finished.
async function retry(ui, fixture, button) {
  const before = fixture.calls.length;
  await ui.click(button);
  await until(() => assert.ok(accountReads(fixture, before) > 0));
  await until(() => assert.ok(idle(ui)));
  return before;
}
const styleOf = element => Object.fromEntries((element?.getAttribute("style") || "").split(";")
  .map(part => part.split(":").map(value => value.trim())).filter(([key, value]) => key && value !== undefined));
const pct = value => Number.parseFloat(value) / 100;
function shownPlacement(ui) {
  const box = styleOf(editorMotif(ui));
  return { x: pct(box.left) + pct(box.width) / 2, y: pct(box.top) + pct(box.height) / 2, scale: pct(box.width) };
}
function assertSamePlacement(actual, expected, label) {
  for (const key of ["x", "y", "scale"]) assert.ok(Math.abs(actual[key] - expected[key]) < 1e-9, `${label}: ${key} ${actual[key]} statt ${expected[key]}`);
}

// A (pilot owner) places the motif from the link on the tank top and takes over the front: a real tab draft under A's key.
async function draftOfA(storage) {
  const fixture = studio({ url: LINK, storage });
  fixture.state.catalogUp = true;
  const ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.ok(ui.container.querySelector(".cappatex-blank-image") && editorMotif(ui)));
    await ui.image(ui.container.querySelector(".cappatex-blank-image"), WHITE_M.mockup.width, WHITE_M.mockup.height);
    await ui.image(editorMotif(ui), 600, 400);
    for (let i = 0; i < 5; i++) await ui.key(ui.container.querySelector(".cappatex-verified-area.is-editable"), "ArrowRight");
    const placed = shownPlacement(ui);
    await ui.click(ui.button("Vorderseite übernehmen"));
    await until(() => assert.match(captureStatus(ui), /Übernommen ✓/));
    const key = await accountDraftKey(A), draft = storage.getItem(key);
    assert.ok(draft, "A's tab draft with the captured front exists");
    return { placed, link: window.location.href, key, draft };
  } finally { await ui.close(); }
}

const CHANGES = [
  { answer: "B", session: "B", label: "another account (B)", restart: "switched", cleaned: true },
  { answer: "signed-out", session: null, label: "a sign-out (401)", restart: "signed-out", cleaned: true },
  { answer: "error", session: "A", label: "an unconfirmed session (500)", restart: null, cleaned: false },
  { answer: "network", session: "A", label: "an unconfirmed session (network error)", restart: null, cleaned: false },
  { answer: "unreadable", session: "A", label: "an unconfirmed session (unreadable 200)", restart: null, cleaned: false },
];

test("studioIdentity: only a 200 answer with an account e-mail confirms, 401 is signed out, everything else stays unconfirmed", async () => {
  const keyA = await accountDraftKey(A);
  assert.deepEqual(await studioIdentity(200, accountBody(A)), { state: "confirmed", key: keyA });
  assert.deepEqual(await studioIdentity(200, accountBody(" Operator@Example.TEST ")), { state: "confirmed", key: keyA }, "one account however its e-mail is written");
  assert.notDeepEqual(await studioIdentity(200, accountBody(B)), { state: "confirmed", key: keyA });
  assert.doesNotMatch(JSON.stringify(await studioIdentity(200, accountBody(A))), /@/, "the e-mail itself is not kept");
  assert.deepEqual(await studioIdentity(401, null), { state: "signed-out" });
  for (const [status, body] of [[500, null], [503, null], [403, null], [null, null], [200, null], [200, "<html>"], [200, {}], [200, { account: {} }],
    [200, { account: { email: "" } }], [200, { account: { email: "  " } }], [200, { account: { email: 42 } }]])
    assert.deepEqual(await studioIdentity(status, body), { state: "unconfirmed" }, `${status} ${JSON.stringify(body)}`);
});

test("same account answers the retry: motif, exact placement and the unsent idea stay; no new session, only reads", async () => {
  const fixture = studio({ url: LINK });
  const ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.ok(idle(ui) && motifImages(ui) > 0));
    await ui.change(prompt(ui), PROMPT);
    fixture.state.catalogUp = true;
    const viewStart = viewCalls.length, before = await retry(ui, fixture, catalogNotice(ui).querySelector("button"));
    await until(() => assert.ok(editorMotif(ui)));
    await settle();
    assert.deepEqual(explanationRequests(viewStart), [], "nothing to explain: no scrolling, no focus change");
    assertSamePlacement(shownPlacement(ui), SAVED, "link placement after the retry");
    assert.equal(prompt(ui).value, PROMPT);
    assert.equal(restartNote(ui), null);
    assert.ok(missing(accountNotice(ui)));
    assert.ok(!ui.history.includes("reload"));
    assert.deepEqual(callsSince(fixture, before).map(call => `${call.method} ${call.path}`).sort(),
      ["GET /api/account", "GET /api/cappatex/catalog", `GET /api/cappatex/designs/${MOTIF_ID}`]);
    assert.deepEqual(fixture.unexpected, []);
  } finally { await ui.close(); }
});

for (const catalogUp of [true, false]) {
  test(`same account, refused motif (catalogue ${catalogUp ? "back" : "still down"}): it leaves every view, link, tab and idea stay, and it returns once readable`, async () => {
    const fixture = studio({ url: LINK });
    let ui = await mount(CappatexDesigner, {}, fixture);
    try {
      await until(() => assert.ok(idle(ui) && motifImages(ui) > 0));
      await ui.change(prompt(ui), PROMPT);
      const link = window.location.href, tab = stored(fixture.storage);
      fixture.state.gone.add(MOTIF_ID); fixture.state.catalogUp = catalogUp;
      const before = await retry(ui, fixture, catalogNotice(ui).querySelector("button"));
      assert.equal(motifImages(ui), 0, "the refused motif is gone from preview, editor, artwork view and product cards");
      assert.equal(prompt(ui).value, PROMPT, "same account: the unsent idea stays");
      assert.equal(window.location.href, link, "the link keeps the motif and its placement for a later check");
      assert.equal(stored(fixture.storage), tab, "nothing is saved in the tab");
      assert.equal(restartNote(ui), null);
      assert.ok(missing(accountNotice(ui)));
      assert.match(ui.text(), catalogUp ? /Ein gespeichertes Motiv ist für dein Konto nicht verfügbar/ : /Produktkatalog konnte nicht bestätigt werden/);
      assert.ok(callsSince(fixture, before).every(call => call.method === "GET"));
      assert.ok(!ui.history.includes("reload"));

      fixture.state.gone.delete(MOTIF_ID);
      if (!catalogUp) {
        // Still an outage: the same «Erneut prüfen» again in this tab.
        await retry(ui, fixture, catalogNotice(ui).querySelector("button"));
        assert.ok(motifImages(ui) > 0, "readable again: the motif is back");
        assert.equal(window.location.href, link);
      } else {
        // The catalogue answered, so the recovery panel's «Erneut prüfen» reloads the page with the unchanged link.
        await ui.click(recoveryPanel(ui).querySelector("button"));
        assert.ok(ui.history.includes("reload"));
        assert.equal(window.location.href, link);
        await ui.close();
        ui = await mount(CappatexDesigner, {}, { ...fixture, url: window.location.href });
        await until(() => assert.ok(editorMotif(ui)));
        assertSamePlacement(shownPlacement(ui), SAVED, "link placement after the reload");
      }
      assert.ok(fixture.calls.every(call => call.method === "GET"));
      assert.deepEqual(fixture.unexpected, []);
    } finally { await ui.close(); }
  });
}

for (const change of CHANGES) for (const catalogUp of change.cleaned || change.answer === "error" ? [true, false] : [true]) {
  test(`${change.label} answers the retry (catalogue ${catalogUp ? "back" : "still down"}): nothing of A stays in the studio`, async () => {
    const fixture = studio({ url: LINK });
    const ui = await mount(CappatexDesigner, {}, fixture);
    try {
      await until(() => assert.ok(idle(ui) && motifImages(ui) > 0));
      await ui.change(prompt(ui), PROMPT);
      const link = window.location.href, tab = stored(fixture.storage), viewStart = viewCalls.length;
      Object.assign(fixture.state, { account: change.answer, session: change.session, catalogUp });
      const before = await retry(ui, fixture, catalogNotice(ui).querySelector("button"));
      // The button that started the new session left with the old one: its explanation comes into view (not under the
      // sticky header) and takes the focus.
      const explanation = change.cleaned ? ui.container.querySelector("[data-restart]") : accountNotice(ui);
      await until(() => assert.deepEqual(viewRequests(viewStart, explanation), ["scroll:center", "focus"]));
      assert.equal(motifImages(ui), 0, "no image of A in preview, editor, artwork view or product cards");
      assert.equal(prompt(ui).value, "", "A's unsent idea is gone");
      assert.deepEqual(ownedReads(fixture, before), [], "the new session never asks for A's motif");
      assert.equal(restartNote(ui), change.restart);
      if (change.cleaned) assert.deepEqual(studioParameters(), {}, "A's studio details left the address");
      else assert.equal(window.location.href, link, "an unconfirmed session keeps the address, so nothing is lost");
      assert.equal(Boolean(accountNotice(ui)), !change.cleaned, "only an unconfirmed session gets the account notice");
      assert.equal(stored(fixture.storage), tab, "nothing is saved in the tab");
      assert.ok(missing(recoveryPanel(ui)));
      assert.ok(callsSince(fixture, before).every(call => call.method === "GET"));
      assert.ok(!ui.history.includes("reload"), "a new session in the same tab, not a page reload");
      if (change.answer === "signed-out") assert.equal(generationHint(ui), "Bitte melde dich an, um ein Motiv zu erstellen.");
      if (!change.cleaned) {
        assert.ok(visible(accountNotice(ui)));
        assert.equal(accountNotice(ui).querySelector("h3").textContent, "Konto gerade nicht bestätigt");
        assert.equal(generationHint(ui), UNCONFIRMED_HINT);
        // A's check works again: the same link brings back motif and placement, in this tab, only reading.
        Object.assign(fixture.state, { account: "A", session: "A", catalogUp: true });
        const again = await retry(ui, fixture, accountNotice(ui).querySelector("button"));
        await until(() => assert.ok(editorMotif(ui)));
        assertSamePlacement(shownPlacement(ui), SAVED, "A's link placement after a successful check");
        assert.ok(missing(accountNotice(ui)));
        assert.equal(restartNote(ui), null, "the same account again needs no explanation");
        assert.ok(!ui.history.includes("reload"));
        assert.ok(callsSince(fixture, again).every(call => call.method === "GET"));
      }
      if (change.answer === "B" && catalogUp) {
        // B chooses a product: neither B's tab draft nor the address picks up anything of A.
        await ui.click(ui.container.querySelector(".cappatex-product-card"));
        await until(() => assert.ok(idle(ui)));
        assert.doesNotMatch(fixture.storage.getItem(await accountDraftKey(B)) || "", new RegExp(MOTIF_ID));
        assert.doesNotMatch(window.location.href, new RegExp(MOTIF_ID));
        assert.equal(motifImages(ui), 0);
      }
      assert.deepEqual(fixture.unexpected, []);
    } finally { await ui.close(); }
  });
}

for (const change of CHANGES.slice(0, 3)) {
  test(`${change.label} with A's tab draft: it stays byte for byte under A's key, nobody else sees it, and A gets it back exactly`, async () => {
    const storage = new RecordingStorage(), { placed, link, key, draft } = await draftOfA(storage);
    const fixture = studio({ url: link, storage });
    let ui = await mount(CappatexDesigner, {}, fixture);
    try {
      await until(() => assert.ok(idle(ui) && recoveryPanel(ui)));
      storage.writes = [];
      Object.assign(fixture.state, { account: change.answer, session: change.session, catalogUp: true });
      const before = await retry(ui, fixture, catalogNotice(ui).querySelector("button"));
      assert.equal(storage.getItem(key), draft, "A's tab draft stays byte for byte under A's key");
      assert.deepEqual(storage.writes, [], "nothing is saved");
      assert.ok(missing(recoveryPanel(ui)), "A's draft decisions are not offered to anyone else");
      assert.doesNotMatch(captureStatus(ui), /Übernommen/);
      assert.equal(motifImages(ui), 0);
      assert.deepEqual(ownedReads(fixture, before), []);
      if (change.cleaned) assert.deepEqual(studioParameters(), {});
      else assert.equal(window.location.href, link);

      Object.assign(fixture.state, { account: "A", session: "A" });
      if (change.cleaned) {
        // A signs in again: the page loads anew with the address as it is now.
        await ui.close();
        ui = await mount(CappatexDesigner, {}, { ...fixture, url: window.location.href, storage });
        await until(() => assert.ok(idle(ui)));
      } else await retry(ui, fixture, accountNotice(ui).querySelector("button"));
      await until(() => assert.match(captureStatus(ui), /Übernommen ✓/));
      assertSamePlacement(shownPlacement(ui), placed, "A's draft placement");
      await until(() => assert.deepEqual(JSON.parse(storage.getItem(key)), JSON.parse(draft), "the same draft, same request ID"));
      assert.ok(fixture.calls.every(call => call.method === "GET"));
      assert.deepEqual(fixture.unexpected, []);
    } finally { await ui.close(); }
  });
}

for (const answer of ["error", "network", "unreadable"]) {
  test(`first load with an unconfirmed session (${answer}): nothing account-bound is read, shown or saved; «Erneut prüfen» restores everything`, async () => {
    const storage = new RecordingStorage(), { placed, link, key, draft } = await draftOfA(storage);
    storage.reads = []; storage.writes = [];
    const fixture = studio({ url: link, storage });
    Object.assign(fixture.state, { account: answer, session: "A", catalogUp: true });
    const viewStart = viewCalls.length, ui = await mount(CappatexDesigner, {}, fixture);
    try {
      await until(() => assert.ok(idle(ui) && accountNotice(ui)));
      await settle();
      assert.deepEqual(explanationRequests(viewStart), [], "a fresh page is not scrolled and keeps its focus");
      assert.ok(visible(accountNotice(ui)));
      assert.match(accountNotice(ui).textContent, /Dein Link und dein Tab-Entwurf bleiben unverändert erhalten/);
      assert.equal(motifImages(ui), 0);
      assert.deepEqual(ownedReads(fixture), [], "no motif or saved state is requested without a confirmed account");
      assert.deepEqual(storage.reads.filter(item => item.startsWith("cappatex-draft-v1:")), [], "the tab draft is not even read");
      assert.deepEqual(storage.writes, [], "nothing is saved");
      assert.equal(window.location.href, link);
      assert.ok(missing(recoveryPanel(ui)));
      assert.ok(missing(ui.container.querySelector('[role="alert"]')), "one explanation: the account notice");
      assert.equal(generationHint(ui), UNCONFIRMED_HINT);
      assert.equal(storage.getItem(key), draft);

      fixture.state.account = "A";
      const before = await retry(ui, fixture, accountNotice(ui).querySelector("button"));
      await until(() => assert.match(captureStatus(ui), /Übernommen ✓/));
      assertSamePlacement(shownPlacement(ui), placed, "the draft placement after the confirmed check");
      assert.ok(missing(accountNotice(ui)));
      assert.ok(!ui.history.includes("reload"));
      await until(() => assert.deepEqual(JSON.parse(storage.getItem(key)), JSON.parse(draft)));
      assert.ok(callsSince(fixture, before).every(call => call.method === "GET"));
      assert.deepEqual(fixture.unexpected, []);
    } finally { await ui.close(); }
  });
}

for (const [then, session, restart] of [["B", "B", "switched"], ["signed-out", null, "signed-out"]]) {
  test(`unconfirmed answer, then the new session's own check confirms ${then === "B" ? "another account" : "a sign-out"}: A's details leave the address, nothing of A is read`, async () => {
    const fixture = studio({ url: LINK });
    const ui = await mount(CappatexDesigner, {}, fixture);
    try {
      await until(() => assert.ok(idle(ui) && motifImages(ui) > 0));
      await ui.change(prompt(ui), PROMPT);
      // The retry's check gets a 500 (new session, address kept), the new session's first check a confirmed answer.
      Object.assign(fixture.state, { catalogUp: true, queue: [{ account: "error", session: "A" }, { account: then, session }] });
      const viewStart = viewCalls.length, before = await retry(ui, fixture, catalogNotice(ui).querySelector("button"));
      await until(() => assert.ok(accountReads(fixture, before) === 2 && idle(ui)));
      assert.equal(restartNote(ui), restart, "the change is explained although an unconfirmed answer came first");
      assert.deepEqual(studioParameters(), {}, "A's studio details left the address");
      assert.deepEqual(ownedReads(fixture, before), [], "nobody asks for A's motif after the change");
      assert.equal(motifImages(ui), 0);
      assert.equal(prompt(ui).value, "");
      assert.ok(missing(accountNotice(ui)));
      assert.ok(missing(recoveryPanel(ui)));
      await until(() => assert.deepEqual(viewRequests(viewStart, ui.container.querySelector("[data-restart]")), ["scroll:center", "focus"]));
      assert.deepEqual(fixture.storage.writes, []);
      assert.ok(fixture.calls.every(call => call.method === "GET"));
    } finally { await ui.close(); }
  });
}

test("first load unconfirmed, then another account confirms: A's motif from the link stays refused and unseen, nothing is saved", async () => {
  const fixture = studio({ url: LINK });
  Object.assign(fixture.state, { account: "error", session: "A", catalogUp: true });
  const ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.ok(idle(ui) && accountNotice(ui)));
    assert.equal(motifImages(ui), 0);
    assert.deepEqual(ownedReads(fixture), []);
    Object.assign(fixture.state, { account: "B", session: "B" });
    const before = await retry(ui, fixture, accountNotice(ui).querySelector("button"));
    assert.equal(motifImages(ui), 0, "B is refused A's motif");
    assert.deepEqual(ownedReads(fixture, before), [`/api/cappatex/designs/${MOTIF_ID}`], "the one read is checked by the server for B");
    assert.match(ui.text(), /Ein gespeichertes Motiv ist für dein Konto nicht verfügbar/);
    assert.deepEqual(fixture.storage.writes, []);
    assert.ok(fixture.calls.every(call => call.method === "GET"));
  } finally { await ui.close(); }
});

test("a motif A created during the outage is neither shown to B nor kept in the address; B never asks for it", async () => {
  const fresh = motifOf(NEW_ID);
  const created = { image: fresh.previewUrl, designId: NEW_ID, width: fresh.width, height: fresh.height,
    previewWidth: fresh.previewWidth, previewHeight: fresh.previewHeight, sha256: "a".repeat(64), format: "png", quality: "high" };
  const fixture = studio({ created });
  const ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.ok(idle(ui) && catalogNotice(ui).getAttribute("data-catalog-state") === "unavailable"));
    await until(() => assert.equal(ui.button("Mit KI gestalten").disabled, false));
    await ui.change(prompt(ui), "Eine alpine Blume als ruhige Linienzeichnung");
    await ui.check(ui.container.querySelector('input[type="radio"]'));
    await ui.check(ui.container.querySelector('.cappatex-consent input[type="checkbox"]'));
    await ui.click(ui.button("Motiv erstellen"));
    await until(() => assert.ok(motifImages(ui, NEW_ID) > 0));
    assert.equal(fixture.calls.filter(call => call.method !== "GET").length, 1, "A's one explicit creation");

    Object.assign(fixture.state, { account: "B", session: "B", catalogUp: true });
    const before = await retry(ui, fixture, catalogNotice(ui).querySelector("button"));
    assert.equal(motifImages(ui, NEW_ID), 0);
    assert.deepEqual(studioParameters(), {}, "the new motif carried into the retry link left the address again");
    assert.deepEqual(ownedReads(fixture, before), []);
    assert.equal(restartNote(ui), "switched");
    assert.ok(callsSince(fixture, before).every(call => call.method === "GET"));
    assert.equal(fixture.calls.filter(call => call.method !== "GET").length, 1, "no write after the change");
  } finally { await ui.close(); }
});

test("A's saved print-page link: after a change of account the address no longer names it and nobody requests it", async () => {
  const PREPARATION = `CPP-${"b".repeat(32)}`;
  const fixture = studio({ url: `https://ab3d.example.test/cappatex?preparationId=${PREPARATION}&resume=1&designId=${MOTIF_ID}#studio` });
  const ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.ok(idle(ui) && motifImages(ui) > 0));
    Object.assign(fixture.state, { account: "B", session: "B", catalogUp: true });
    const before = await retry(ui, fixture, catalogNotice(ui).querySelector("button"));
    assert.deepEqual(studioParameters(), {});
    assert.equal(motifImages(ui), 0);
    assert.deepEqual(ownedReads(fixture, before), []);
    assert.deepEqual(ownedReads(fixture), [`/api/cappatex/designs/${MOTIF_ID}`], "only A read A's motif, before the change; no saved state was requested");
  } finally { await ui.close(); }
});

test("a second click while the account check runs starts no second check", async () => {
  const fixture = studio({ url: LINK });
  Object.assign(fixture.state, { account: "error", catalogUp: true });
  const ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.ok(idle(ui) && accountNotice(ui)));
    const gate = deferred();
    Object.assign(fixture.state, { account: "A", gate });
    const before = fixture.calls.length, button = accountNotice(ui).querySelector("button");
    await ui.click(button);
    await until(() => assert.equal(accountReads(fixture, before), 1));
    assert.equal(button.disabled, true, "the button waits for the running check");
    assert.ok(missing(accountCheck(ui)) && !ui.container.querySelector(".cappatex-workspace").hasAttribute("inert"),
      "no account was shown in this session: nothing is hidden meanwhile");
    await ui.click(button);
    assert.equal(accountReads(fixture, before), 1);
    fixture.state.gate = null; gate.resolve();
    await until(() => assert.ok(idle(ui) && editorMotif(ui)));
    assert.equal(accountReads(fixture, before), 1, "one check for two clicks");
    assert.ok(fixture.calls.every(call => call.method === "GET"));
  } finally { await ui.close(); }
});

// «Erneut prüfen» while the account answer is still outstanding (held back with deferred()). Meanwhile nothing this
// session showed for A can be seen or reached, and nothing is lost: images, views and inputs stay mounted, hidden and
// inert. The same account gets the valid state back once its pass has finished; any other answer starts a new session.
const firstStep = ui => ui.container.querySelector(".cappatex-flow-steps button");
function assertVeiled(ui, label) {
  assert.equal(shownMotifImages(ui), 0, `${label}: no image of A on screen`);
  assert.ok(!shown(prompt(ui)), `${label}: the unsent idea is out of sight and reach`);
  assert.equal(prompt(ui).value, PROMPT, `${label}: the unsent idea is kept`);
  for (const region of accountRegions(ui)) assert.ok(region.hasAttribute("hidden") && region.hasAttribute("inert"), `${label}: ${region.className} hidden and inert`);
  assert.match(accountCheck(ui)?.textContent || "", /^Dein Konto wird geprüft … Bis es bestätigt ist, blendet das Studio Motive, Entwürfe und Eingaben aus\.$/);
}
function assertUnveiled(ui) {
  for (const region of accountRegions(ui)) assert.ok(!region.hasAttribute("inert"), `${region.className} reachable again`);
  assert.ok(!ui.container.querySelector(".cappatex-workspace").hasAttribute("hidden"));
  assert.ok(missing(accountCheck(ui)));
}

for (const [then, catalogUp] of [["A", true], ["A", false], ["B", true], ["signed-out", true], ["error", false]]) {
  const change = CHANGES.find(item => item.answer === then);
  test(`delayed account answer, then ${change ? change.label : `the same account (catalogue ${catalogUp ? "back" : "still down"})`}: while it is pending nothing of A can be seen or reached, nothing is lost`, async () => {
    const fixture = studio({ url: LINK });
    const ui = await mount(CappatexDesigner, {}, fixture);
    try {
      await until(() => assert.ok(idle(ui) && motifImages(ui) > 0));
      await ui.change(prompt(ui), PROMPT);
      const link = window.location.href, tab = stored(fixture.storage);
      assert.equal(shownMotifImages(ui), 1, "before: A's motif is on screen (artwork view during the outage)");
      assert.ok(reachable(ui).includes("button ← Motiv bearbeiten"), "before: A's product step can be reached");
      const gate = deferred();
      Object.assign(fixture.state, { gate, catalogUp });
      const before = fixture.calls.length;
      await ui.click(catalogNotice(ui).querySelector("button"));
      await until(() => assert.equal(accountReads(fixture, before), 1));
      await settle();
      assertVeiled(ui, "answer pending");
      assert.deepEqual(reachable(ui), [], "Tab reaches nothing of A; the steps wait for the check");
      assert.equal(window.location.href, link);
      assert.equal(stored(fixture.storage), tab);
      assert.deepEqual(ownedReads(fixture, before), [], "no motif is asked for before the account has answered");

      Object.assign(fixture.state, { account: then, session: change ? change.session : "A", gate: null });
      gate.resolve();
      if (!change) {
        await until(() => assert.ok(idle(ui)));
        assertUnveiled(ui);
        assert.equal(accountReads(fixture, before), 1, "the same session, no second check");
        assert.equal(shownMotifImages(ui), 1, "the same account: A's motif is on screen again");
        if (catalogUp) {
          assert.ok(shown(editorMotif(ui)));
          assertSamePlacement(shownPlacement(ui), SAVED, "link placement after the delayed answer");
        } else {
          assert.ok(shown(ui.container.querySelector(".cappatex-artwork-only")));
          assert.equal(window.location.href, link);
          assert.equal(stored(fixture.storage), tab);
        }
        assert.equal(restartNote(ui), null);
        assert.deepEqual(ownedReads(fixture, before), [`/api/cappatex/designs/${MOTIF_ID}`]);
        await ui.click(firstStep(ui));
        assert.ok(shown(prompt(ui)) && !prompt(ui).disabled, "the idea can be reached and edited again");
        assert.equal(prompt(ui).value, PROMPT);
      } else {
        // Unchanged behaviour: a new session in the tab with its own first check.
        await until(() => assert.ok(accountReads(fixture, before) === 2 && idle(ui)));
        assertUnveiled(ui);
        assert.equal(motifImages(ui), 0, "a new session: no image of A, hidden or shown");
        assert.equal(prompt(ui).value, "");
        assert.equal(restartNote(ui), change.restart);
        assert.equal(Boolean(accountNotice(ui)), !change.cleaned);
        if (change.cleaned) assert.deepEqual(studioParameters(), {});
        else assert.equal(window.location.href, link);
        assert.equal(stored(fixture.storage), tab);
        assert.deepEqual(ownedReads(fixture, before), []);
      }
      assert.ok(!ui.history.includes("reload"));
      assert.ok(fixture.calls.every(call => call.method === "GET"));
      assert.deepEqual(fixture.unexpected, []);
    } finally { await ui.close(); }
  });
}

test("delayed answers, same account but A's motif was withdrawn: the confirmed account alone shows nothing, the motif does not come back", async () => {
  const fixture = studio({ url: LINK });
  const ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.ok(idle(ui) && motifImages(ui) > 0));
    await ui.change(prompt(ui), PROMPT);
    const link = window.location.href, tab = stored(fixture.storage);
    const gate = deferred(), designGate = deferred();
    Object.assign(fixture.state, { gate, designGate, catalogUp: true });
    fixture.state.gone.add(MOTIF_ID);
    const before = fixture.calls.length;
    await ui.click(catalogNotice(ui).querySelector("button"));
    await until(() => assert.equal(accountReads(fixture, before), 1));
    fixture.state.gate = null; gate.resolve();
    // A is confirmed and the products are back; only the motif answer is outstanding. Product cards and editor would
    // show A's former motif now.
    await until(() => assert.deepEqual(ownedReads(fixture, before), [`/api/cappatex/designs/${MOTIF_ID}`]));
    await settle();
    assertVeiled(ui, "account confirmed, motif answer pending");
    fixture.state.designGate = null; designGate.resolve();
    await until(() => assert.ok(idle(ui)));
    assertUnveiled(ui);
    assert.equal(motifImages(ui), 0, "the withdrawn motif left every view");
    assert.match(ui.text(), /Ein gespeichertes Motiv ist für dein Konto nicht verfügbar/);
    assert.equal(window.location.href, link, "the link stays for a later check");
    assert.equal(stored(fixture.storage), tab);
    await ui.click(firstStep(ui));
    assert.ok(shown(prompt(ui)));
    assert.equal(prompt(ui).value, PROMPT);
    assert.ok(fixture.calls.every(call => call.method === "GET"));
    assert.deepEqual(fixture.unexpected, []);
  } finally { await ui.close(); }
});

test("A's tab draft during an outage, idea typed in step 1: the recovery panel's delayed check hides the inputs; the same account brings back draft and idea", async () => {
  const storage = new RecordingStorage(), { placed, link, key, draft } = await draftOfA(storage);
  const fixture = studio({ url: link, storage });
  const ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.ok(idle(ui) && recoveryPanel(ui)));
    await ui.change(prompt(ui), PROMPT);
    assert.ok(shown(prompt(ui)), "step 1: the idea is on screen");
    storage.writes = [];
    const gate = deferred();
    Object.assign(fixture.state, { gate, catalogUp: true });
    const before = fixture.calls.length;
    await ui.click(recoveryPanel(ui).querySelector("button"));
    await until(() => assert.equal(accountReads(fixture, before), 1));
    await settle();
    assertVeiled(ui, "answer pending");
    assert.deepEqual(reachable(ui), [], "the recovery panel with its draft actions and links is out of reach as well");
    assert.deepEqual(storage.writes, []);
    assert.equal(storage.getItem(key), draft);
    fixture.state.gate = null; gate.resolve();
    await until(() => assert.ok(idle(ui)));
    await until(() => assert.match(captureStatus(ui), /Übernommen ✓/));
    assertUnveiled(ui);
    assert.ok(shown(editorMotif(ui)));
    assertSamePlacement(shownPlacement(ui), placed, "A's draft placement");
    await until(() => assert.deepEqual(JSON.parse(storage.getItem(key)), JSON.parse(draft), "the same draft, same request ID"));
    await ui.click(firstStep(ui));
    assert.ok(shown(prompt(ui)));
    assert.equal(prompt(ui).value, PROMPT);
    assert.ok(!ui.history.includes("reload"));
    assert.ok(fixture.calls.every(call => call.method === "GET"));
    assert.deepEqual(fixture.unexpected, []);
  } finally { await ui.close(); }
});

test("delayed account answer: A's creation message (no design token) is hidden meanwhile and shown again for A", async () => {
  const TOKENS = "Für ein Motiv brauchst du 1 Design-Token.";
  const fixture = studio({ created: () => json({ code: "insufficient_tokens", error: TOKENS }, 402) });
  const ui = await mount(CappatexDesigner, {}, fixture);
  const tokenMessage = () => [...ui.container.querySelectorAll('[role="alert"]')].some(alert => shown(alert) && alert.textContent === TOKENS);
  try {
    await until(() => assert.ok(idle(ui) && catalogNotice(ui).getAttribute("data-catalog-state") === "unavailable"));
    await ui.change(prompt(ui), PROMPT);
    await ui.check(ui.container.querySelector('input[type="radio"]'));
    await ui.check(ui.container.querySelector('.cappatex-consent input[type="checkbox"]'));
    await ui.click(ui.button("Motiv erstellen"));
    await until(() => assert.ok(idle(ui) && tokenMessage()));
    // Step 2 holds the catalogue notice with its «Erneut prüfen».
    await ui.click(ui.container.querySelectorAll(".cappatex-flow-steps button")[1]);
    const gate = deferred();
    fixture.state.gate = gate;
    const before = fixture.calls.length;
    await ui.click(catalogNotice(ui).querySelector("button"));
    await until(() => assert.equal(accountReads(fixture, before), 1));
    await settle();
    assert.ok(!tokenMessage(), "A's token state is not shown while the answer is pending");
    assertVeiled(ui, "answer pending");
    fixture.state.gate = null; gate.resolve();
    await until(() => assert.ok(idle(ui)));
    assert.ok(tokenMessage(), "the same account: its message is back");
    assertUnveiled(ui);
    assert.equal(fixture.calls.filter(call => call.method !== "GET").length, 1, "the one explicit creation attempt; the retry only reads");
    assert.deepEqual(fixture.unexpected, []);
  } finally { await ui.close(); }
});

test("A's tab draft and its link during an outage: the delayed check hides «Gestaltungsstand sicher laden» with its draft actions and links; the same account gets it back unchanged", async () => {
  const storage = new RecordingStorage(), { link, key, draft } = await draftOfA(storage);
  const fixture = studio({ url: link, storage });
  const ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.ok(idle(ui) && recoveryPanel(ui)));
    const panelText = recoveryPanel(ui).textContent, panelActions = reachable(ui, recoveryPanel(ui));
    assert.deepEqual(panelActions, ["button Erneut prüfen", "button Nur lokalen Tab-Entwurf verwerfen", "a /cappatex/gestaltungen", "a /cappatex/sammlung"]);
    storage.writes = [];
    const gate = deferred();
    fixture.state.gate = gate;
    const before = fixture.calls.length, viewStart = viewCalls.length;
    await ui.click(recoveryPanel(ui).querySelector("button"));
    await until(() => assert.equal(accountReads(fixture, before), 1));
    await settle();
    assert.ok(recoveryPanel(ui).hasAttribute("hidden") && recoveryPanel(ui).hasAttribute("inert"), "the panel with its draft decision and links is hidden and inert");
    assert.deepEqual(reachable(ui), [], "Tab reaches nothing of A");
    assert.deepEqual(viewRequests(viewStart, accountCheck(ui)), ["focus"], "the status line takes the focus from the hidden «Erneut prüfen», without scrolling the page");
    assert.ok(document.activeElement === accountCheck(ui));
    assert.equal(storage.getItem(key), draft, "A's tab draft stays byte for byte");
    assert.equal(window.location.href, link, "the link keeps A's studio details for the check");
    assert.deepEqual(ownedReads(fixture, before), []);

    // The same account answers, the catalogue is still down: the same decision is offered again, nothing was lost.
    fixture.state.gate = null; gate.resolve();
    await until(() => assert.ok(idle(ui)));
    await settle();
    assertUnveiled(ui);
    assert.equal(recoveryPanel(ui).textContent, panelText);
    assert.deepEqual(reachable(ui, recoveryPanel(ui)), panelActions);
    assert.ok(document.activeElement === recoveryPanel(ui).querySelector("[data-retry]"), "the focus is back on «Erneut prüfen»");
    assert.ok(ui.container.querySelectorAll(".cappatex-flow-steps button")[2].disabled, "step 3 stays locked while the tab draft waits for a decision");

    // Another check; this time the person moves on to a link outside the studio while it runs: the focus stays there.
    const elsewhere = document.body.appendChild(document.createElement("a"));
    elsewhere.setAttribute("href", "/cappatex/kontakt");
    try {
      const again = deferred();
      fixture.state.gate = again;
      const second = fixture.calls.length;
      await ui.click(recoveryPanel(ui).querySelector("button"));
      await until(() => assert.equal(accountReads(fixture, second), 1));
      await settle();
      elsewhere.focus();
      fixture.state.gate = null; again.resolve();
      await until(() => assert.ok(idle(ui)));
      await settle();
      assert.ok(document.activeElement === elsewhere, "focus that moved on during the check is not taken back");
    } finally { elsewhere.remove(); }
    assert.equal(storage.getItem(key), draft);
    assert.deepEqual(storage.writes, [], "nothing is saved");
    assert.equal(window.location.href, link);
    assert.ok(fixture.calls.every(call => call.method === "GET"));
    assert.deepEqual(fixture.unexpected, []);
  } finally { await ui.close(); }
});

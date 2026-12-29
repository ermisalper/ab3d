import assert from "node:assert/strict";
import { after, test } from "node:test";
import { closeHarness, json, MemoryStorage, mount, until } from "./helpers/component-dom.mjs";

const { default: AIDesignStudio } = await import("../app/ai-design-studio.tsx");
const { parseStudioDraft, serializeStudioDraft, STUDIO_DRAFT_KEY, STUDIO_DRAFT_MAX_AGE_MS } = await import("../app/ab3d-studio-draft.ts");
const { buildDesignPlan } = await import("../app/design-planner.ts");
after(closeHarness);

const IDEA = "Breite Form mit Untersetzer";
const answers = {};
for (let plan = buildDesignPlan("planter", IDEA, answers); !plan.complete; plan = buildDesignPlan("planter", IDEA, answers)) {
  const question = plan.questions.find(entry => !answers[entry.id]);
  answers[question.id] = question.options[0].value;
}
const draft = (changes = {}) => ({ templateId: "planter", mode: "text", idea: IDEA, answers, planned: true, approved: true, generationMode: "fast",
  imageStrategy: "accurate", style: "Japandi", surface: "Glatt", colorMood: "Graphit", printReady: true, ...changes });
const stored = value => { const storage = new MemoryStorage(); storage.setItem(STUDIO_DRAFT_KEY, value); return storage; };
const account = async url => {
  if (url === "/api/account") return json({ account: { email: "customer@example.test", tokenBalance: 3, unlimited: false, capabilities: {} } });
  throw new Error(`Unexpected offline fetch: ${url}`);
};
const product = ui => ui.container.querySelector(".selected-creation b").textContent;

test("studio draft: only complete, fresh and well-formed drafts are read back", () => {
  const raw = serializeStudioDraft(draft(), 1_000);
  assert.deepEqual(parseStudioDraft(raw, 1_000), draft());
  assert.deepEqual(parseStudioDraft(raw, 1_000 + STUDIO_DRAFT_MAX_AGE_MS), draft());
  assert.equal(parseStudioDraft(raw, 1_001 + STUDIO_DRAFT_MAX_AGE_MS), null, "expired");
  assert.equal(parseStudioDraft(raw, 999), null, "saved in the future");
  for (const bad of [null, "", "{", "null", "[]", JSON.stringify({ version: 2, savedAt: 1_000, draft: draft() }), JSON.stringify({ version: 1, savedAt: 1_000, draft: null })])
    assert.equal(parseStudioDraft(bad, 1_000), null, String(bad));
  for (const change of [{ mode: "video" }, { idea: "x".repeat(241) }, { answers: { a: 1 } }, { answers: [] }, { approved: "yes" }, { templateId: 4 }, { generationMode: "ultra" }])
    assert.equal(parseStudioDraft(serializeStudioDraft(draft(change), 1_000), 1_000), null, JSON.stringify(change));
});

test("signed-in return restores product, idea and approved plan without an AI request and clears the draft", async () => {
  const storage = stored(serializeStudioDraft(draft(), Date.now()));
  const ui = await mount(AIDesignStudio, { signedIn: true, selfServiceOpen: true }, { fetch: account, storage });
  try {
    await until(() => assert.ok(ui.container.querySelector(".approve-plan.approved")));
    assert.equal(product(ui), "Blumentopf");
    assert.equal(ui.container.querySelector("#customer-idea").value, IDEA);
    assert.match(ui.container.querySelector(".studio-draft-note").textContent, /wieder da/);
    assert.equal(ui.container.querySelector(".studio-account-note"), null);
    assert.equal(ui.container.querySelector(".generate-button").disabled, true, "the gallery decision is asked again");
    assert.equal(storage.getItem(STUDIO_DRAFT_KEY), null);
  } finally { await ui.close(); }
});

test("a photo draft restores the template and asks for the photo again", async () => {
  const storage = stored(serializeStudioDraft(draft({ templateId: "pet", mode: "image", idea: "", answers: {}, planned: false, approved: false }), Date.now()));
  const ui = await mount(AIDesignStudio, { signedIn: true }, { fetch: account, storage });
  try {
    await until(() => assert.match(ui.container.querySelector(".studio-draft-note").textContent, /Foto noch einmal/));
    assert.equal(product(ui), "Haustier-Figur");
  } finally { await ui.close(); }
});

test("a signed-out visitor's input is kept for the way back, and an empty studio stores nothing", async () => {
  const ui = await mount(AIDesignStudio, { signedIn: false }, { fetch: account });
  try {
    await until(() => assert.match(ui.container.querySelector(".studio-account-note").textContent, /ohne Konto/));
    assert.equal(ui.storage.getItem(STUDIO_DRAFT_KEY), null);
    await ui.change(ui.container.querySelector("#customer-idea"), "Ein runder Stiftehalter");
    await until(() => assert.equal(parseStudioDraft(ui.storage.getItem(STUDIO_DRAFT_KEY), Date.now())?.idea, "Ein runder Stiftehalter"));
    await ui.change(ui.container.querySelector("#customer-idea"), "");
    await until(() => assert.equal(ui.storage.getItem(STUDIO_DRAFT_KEY), null));
  } finally { await ui.close(); }
});

test("unknown template, expired draft and blocked storage leave a normal empty studio", async () => {
  const blocked = new MemoryStorage(); blocked.blocked = true;
  for (const storage of [stored(serializeStudioDraft(draft({ templateId: "unknown" }), Date.now())), stored(serializeStudioDraft(draft(), 1_000)), blocked]) {
    const ui = await mount(AIDesignStudio, { signedIn: true }, { fetch: account, storage });
    try {
      await until(() => assert.equal(product(ui), "Eigene Idee"));
      assert.equal(ui.container.querySelector(".studio-draft-note").textContent, "");
    } finally { await ui.close(); }
  }
});

// AB3D starts with inquiries by WhatsApp or e-mail. Releasing token packs for CAPPATEX motifs does not change that.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { closeHarness, json, MemoryStorage, mount, until } from "./helpers/component-dom.mjs";

const { default: AIDesignStudio } = await import("../app/ai-design-studio.tsx");
const { directInquiryOnly, directInquiryText, AB3D_SELF_SERVICE_OPEN } = await import("../app/ab3d-direct-inquiry.ts");
const { default: TokenShop } = await import("../app/konto/token-shop.tsx");
const { TOKEN_PACKS } = await import("../app/token-packs.ts");
const { default: TokenPackTeaser } = await import("../app/token-pack-teaser.tsx");
const { PlansSection } = await import("../app/shop-sections.tsx");
const { serializeStudioDraft, STUDIO_DRAFT_KEY } = await import("../app/ab3d-studio-draft.ts");
const { buildDesignPlan } = await import("../app/design-planner.ts");
after(closeHarness);

test("the AB3D start does not depend on token packs", async () => {
  const source = await readFile(new URL("../app/ab3d-direct-inquiry.ts", import.meta.url), "utf8");
  assert.doesNotMatch(source, /import |TOKEN_PACK_RELEASES/);
});

const IDEA = "Breite Form & Untersetzer, 100 % rund", answers = {}, labels = [];
for (let plan = buildDesignPlan("planter", IDEA, answers); !plan.complete; plan = buildDesignPlan("planter", IDEA, answers)) {
  const question = plan.questions.find(entry => !answers[entry.id]);
  answers[question.id] = question.options[0].value; labels.push(question.options[0].label);
}
const storage = (changes = {}) => { const store = new MemoryStorage(); store.setItem(STUDIO_DRAFT_KEY, serializeStudioDraft({ templateId: "planter", mode: "text", idea: IDEA,
  answers, planned: true, approved: true, generationMode: "fast", imageStrategy: "accurate", style: "Japandi", surface: "Glatt", colorMood: "Graphit", printReady: true, ...changes }, Date.now())); return store; };
const studio = (account, draft, props = {}) => mount(AIDesignStudio, { signedIn: Boolean(account), ...props }, { storage: storage(draft), fetch: async (url, init = {}) => {
  assert.equal(init.method || "GET", "GET"); assert.equal(url, "/api/account");
  return json({ account: { email: "customer@example.test", unlimited: false, capabilities: {}, ...account } });
} });
const inquiry = ui => ui.container.querySelector(".studio-direct-inquiry");

test("only accounts that can create a model keep the studio path until the self service is opened", () => {
  assert.equal(AB3D_SELF_SERVICE_OPEN, false);
  const cases = [[{ signedIn: false, unlimited: false, tokenBalance: null }, true], [{ signedIn: true, unlimited: false, tokenBalance: 0 }, true],
    [{ signedIn: true, unlimited: false, tokenBalance: null }, false], [{ signedIn: true, unlimited: false, tokenBalance: 3 }, true], [{ signedIn: true, unlimited: true, tokenBalance: 0 }, false]];
  for (const [account, expected] of cases) {
    assert.equal(directInquiryOnly(account), expected, JSON.stringify(account));
    assert.equal(directInquiryOnly(account, true), false, "an opened self service gives everyone the normal path");
  }
});

test("signed out: the finished plan goes to WhatsApp or e-mail with the same visible text, never automatically", async () => {
  const ui = await studio(null);
  try {
    await until(() => assert.ok(inquiry(ui)));
    const text = inquiry(ui).querySelector("pre").textContent;
    assert.equal(text, directInquiryText({ product: "Blumentopf", idea: IDEA, choices: labels, look: ["Japandi", "Glatt", "Graphit"], photo: false }));
    for (const part of ["Produkt: Blumentopf", `Idee: ${IDEA}`, ...labels, "Gewünschte Grösse: "]) assert.ok(text.includes(part), part);
    const [whatsapp, email, signIn] = [...inquiry(ui).querySelectorAll("a")];
    const chat = new URL(whatsapp.getAttribute("href"));
    assert.equal(chat.origin, "https://wa.me"); assert.equal(chat.searchParams.get("text"), text);
    assert.equal(whatsapp.getAttribute("rel"), "noopener noreferrer");
    const mail = new URL(email.getAttribute("href"));
    assert.equal(mail.protocol, "mailto:"); assert.equal(mail.searchParams.get("body").replace(/\r\n/g, "\n"), text);
    assert.equal(signIn.getAttribute("href"), "/signin-with-chatgpt?return_to=%2Fstudio");
    for (const hidden of [".generate-button", ".gallery-consent", ".generation-mode-picker"]) assert.equal(ui.container.querySelector(hidden), null, hidden);
    assert.ok(text.includes("Stil, Oberfläche und Farbe: Japandi · Glatt · Graphit"));
    assert.doesNotMatch(ui.container.querySelector(".empty-viewer").textContent, /3D-Modell erscheint hier/);
    assert.equal(ui.container.querySelector(".progress-area").hasAttribute("hidden"), true, "no generation progress is shown");
    assert.deepEqual(ui.redirects, []);
  } finally { await ui.close(); }
});

test("tokens do not open the model creation at the start; the launch pass and an opened self service do", async () => {
  for (const tokenBalance of [0, 5]) {
    const closed = await studio({ tokenBalance });
    try {
      await until(() => assert.ok(inquiry(closed)));
      assert.equal(closed.container.querySelector(".generate-button"), null);
      assert.match(inquiry(closed).textContent, /noch nicht offen, auch nicht mit Tokens/);
      assert.doesNotMatch(inquiry(closed).textContent, /Anmelden/);
    } finally { await closed.close(); }
  }
  for (const [account, props] of [[{ tokenBalance: 5 }, { selfServiceOpen: true }], [{ tokenBalance: 0, unlimited: true }, {}]]) {
    const ui = await studio(account, undefined, props);
    try {
      await until(() => assert.ok(ui.container.querySelector(".generate-button")));
      await until(() => assert.match(ui.container.querySelector(".credit-note").textContent, /5 Design-Tokens|Launch-Pass aktiv/));
      assert.equal(inquiry(ui), null);
    } finally { await ui.close(); }
  }
});

test("a photo start reminds the visitor to attach the photo in the message", async () => {
  const ui = await studio(null, { templateId: "pet", mode: "image", idea: "", answers: {}, planned: false, approved: false });
  try {
    await until(() => assert.match(inquiry(ui).querySelector("pre").textContent, /Produkt: Haustier-Figur\nStil, Oberfläche und Farbe: Japandi · Glatt · Graphit\nMein Foto hänge ich an\./));
    assert.match(inquiry(ui).textContent, /Dein Foto fügst du dort selbst an/);
  } finally { await ui.close(); }
});

test("every place that shows or sells tokens says that they are for CAPPATEX motifs", async () => {
  const plans = await mount(PlansSection, { signedIn: false });
  try {
    assert.match(plans.container.querySelector(".ab-section-head").textContent, /nur für KI-Motive bei CAPPATEX.*per WhatsApp oder E-Mail an, ohne Tokens/);
    assert.deepEqual([...plans.container.querySelectorAll(".home-token-guide span")].map(entry => entry.textContent), ["1 TokenKI-Motiv bei CAPPATEX"]);
  } finally { await plans.close(); }
  const teaser = await mount(TokenPackTeaser, { signedIn: true });
  try { assert.match(teaser.text(), /Einmalige Pakete für KI-Motive bei CAPPATEX/); } finally { await teaser.close(); }

  const packs = TOKEN_PACKS.map(pack => ({ ...pack, available: true }));
  const shop = await mount(TokenShop, { email: "customer@example.test", onRefreshBalance: async () => true }, { fetch: async url => {
    assert.equal(url, "/api/token-purchases");
    return json({ checkoutHosts: ["1hagfh-b0.myshopify.com"], enabled: true, message: "Synthetisch", packs, purchases: [] });
  } });
  try {
    assert.match(shop.container.querySelector(".section-heading").textContent, /nur für KI-Motive bei CAPPATEX/);
    await until(() => assert.equal(shop.container.querySelector(".token-pack button").disabled, false));
    await shop.click(shop.container.querySelector(".token-pack button"));
    assert.match(shop.container.querySelector(".token-purchase-review").textContent, /nur für KI-Motive bei CAPPATEX/, "again right before the consent and the payment");
  } finally { await shop.close(); }
});

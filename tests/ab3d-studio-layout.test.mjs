import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { closeHarness, json, mount, until } from "./helpers/component-dom.mjs";

const { default: AIDesignStudio } = await import("../app/ai-design-studio.tsx");
after(closeHarness);

const account = () => json({ account: { email: "customer@example.test", tokenBalance: 0, unlimited: false, capabilities: { canDownload3d: false } } });
const offline = async url => {
  if (url === "/api/account") return account();
  if (url === "/api/meshy?health=1") return json({ ok: true, service: "ab3d-design-engine" });
  throw new Error(`Unexpected offline fetch: ${url}`);
};

test("3D studio shows a four-step progress that follows the customer's input", async () => {
  const ui = await mount(AIDesignStudio, { signedIn: true }, { fetch: offline });
  try {
    const steps = () => [...ui.container.querySelectorAll(".ab-studio-steps li")].map(li => li.dataset.state);
    await until(() => assert.deepEqual(steps(), ["active", "todo", "todo", "todo"]));
    assert.equal(ui.container.querySelector('.ab-studio-steps li[aria-current="step"]').textContent.trim(), "1Vorlage");
    await ui.change(ui.container.querySelector("#customer-idea"), "Ein runder Stiftehalter");
    await until(() => assert.deepEqual(steps(), ["done", "active", "todo", "todo"]));
  } finally { await ui.close(); }
});

test("template rail keeps every template reachable and has labelled scroll controls", async () => {
  const ui = await mount(AIDesignStudio, { signedIn: true }, { fetch: offline });
  try {
    await until(() => assert.equal(ui.container.querySelectorAll(".creation-rail .creation-card").length, 14));
    for (const label of ["Vorherige Vorlagen", "Weitere Vorlagen"]) assert.ok(ui.container.querySelector(`.creation-rail-nav[aria-label="${label}"]`), label);
    await ui.click(ui.container.querySelector('.creation-rail-nav[aria-label="Weitere Vorlagen"]'));
  } finally { await ui.close(); }
});

test("customer-facing studio copy does not expose provider model names", async () => {
  const source = await readFile(new URL("../app/ai-design-studio.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(source, /"[^"]*Meshy (?:7\.1|T2\.5)[^"]*"/);
  assert.doesNotMatch(source, /spezialisierten Meshy-Ablauf/);
});

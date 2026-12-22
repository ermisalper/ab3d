import assert from "node:assert/strict";
import { after, afterEach, beforeEach, test } from "node:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";

// The actual checkout handler and catalogue parser run against local SQLite and fetch fixtures.
const ORIGIN = "https://checkout.example.test", DOMAIN = "checkout-fixture.myshopify.com";
const runtimeKey = "__shopifyCheckoutContractFixture", runtime = { env: {} };
globalThis[runtimeKey] = runtime;
const sources = new Map([
  ["next/navigation", "export function usePathname(){return globalThis.window?.location?.pathname ?? '/';} export function redirect(url){throw new Error('Unexpected redirect '+url);}"],
  ["cloudflare:workers", `export const env = globalThis.${runtimeKey}.env;`],
  ["next/headers", "export async function headers() { return new Headers(); }"],
]);
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (sources.has(specifier)) return { url: `checkout-input:${specifier}`, shortCircuit: true };
    if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
      const file = new URL(`${specifier}.ts`, context.parentURL);
      if (existsSync(file)) return next(file.href, context);
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    return url.startsWith("checkout-input:")
      ? { format: "module", source: sources.get(url.slice("checkout-input:".length)), shortCircuit: true }
      : next(url, context);
  },
});
const { POST } = await import("../app/api/shopify/checkout/route.ts");
const { LEGAL_VERSION } = await import("../app/legal-version.ts");

const CHECKOUT_HOST = "checkout.example.test";
const configured = { AB3D_CHECKOUT_ENABLED: "true", SHOPIFY_STORE_DOMAIN: DOMAIN, SHOPIFY_API_VERSION: "2026-07", SHOPIFY_STOREFRONT_ACCESS_TOKEN: "offline-storefront-fixture", SHOPIFY_CHECKOUT_DOMAIN: CHECKOUT_HOST };
const previousEnv = Object.fromEntries(Object.keys(configured).map(name => [name, process.env[name]]));
const originalFetch = globalThis.fetch;
let sqlite, calls, writes, available, warnings, checkoutUrl, writeResult, changeCart, cartTimeout, cartStatus, uncertainCommit;
beforeEach(() => {
  Object.assign(process.env, configured);
  sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON");
  const folder = new URL("../drizzle/", import.meta.url);
  for (const name of readdirSync(folder).filter(name => name.endsWith(".sql")).sort()) sqlite.exec(readFileSync(new URL(name, folder), "utf8"));
  calls = []; writes = 0; available = true;
  warnings = []; checkoutUrl = `https://${CHECKOUT_HOST}/checkouts/offline`; writeResult = undefined;
  changeCart = undefined; cartTimeout = false; cartStatus = 200; uncertainCommit = false;
  runtime.env.DB = { prepare(sql) { return { bind(...args) { return { async run() {
    writes++; if(writeResult) return writeResult;
    const changes=Number(sqlite.prepare(sql).run(...args).changes);
    return { success: !(uncertainCommit && sql.startsWith("UPDATE checkout_sessions")), meta: { changes } };
  } }; } }; } };
  globalThis.fetch = async (input, init) => {
    assert.equal(String(input), `https://${DOMAIN}/api/2026-07/graphql.json`, "No live provider network is permitted");
    assert.equal(init.method, "POST");
    const request = JSON.parse(init.body); calls.push(request);
    if (request.query.includes("Ab3dCollectionCatalog")) return Response.json({ data: { collection: {
      id: "gid://shopify/Collection/1", handle: "ab3d-3d-produkte", title: "Offline collection",
      products: { pageInfo: { hasNextPage: false }, nodes: [{
        id: "gid://shopify/Product/10", handle: "offline-object", title: "Offline object", description: "Synthetic fixture",
        variants: { pageInfo: { hasNextPage: false }, nodes: [{ id: "gid://shopify/ProductVariant/20", title: "Standard",
          sku: "OFFLINE-OBJECT", availableForSale: available, price: { amount: "20.00", currencyCode: "CHF" },
          selectedOptions: [{ name: "Size", value: "S" }, { name: "Color", value: "White" }] }] },
      }] },
    } } });
    assert.match(request.query, /Ab3dCartCreate/);
    if (cartTimeout) throw new Error("Offline timeout");
    const cartInput = request.variables.input;
    const cart = { id: "gid://shopify/Cart/offline", checkoutUrl, attributes: cartInput.attributes,
      totalQuantity: cartInput.lines.reduce((sum, line) => sum + line.quantity, 0),
      lines: { pageInfo: { hasNextPage: false }, nodes: cartInput.lines.map(line => ({quantity: line.quantity,
        merchandise: { id: line.merchandiseId }, cost: { amountPerQuantity: { amount: "20.00", currencyCode: "CHF" },
          subtotalAmount: {amount: (20 * line.quantity).toFixed(2), currencyCode: "CHF"},
          totalAmount: {amount: (20 * line.quantity).toFixed(2), currencyCode: "CHF"} } })) } };
    changeCart?.(cart);
    return Response.json({ data: { cartCreate: { cart, userErrors: [], warnings } } },{status:cartStatus});
  };
});
afterEach(() => {
  sqlite.close(); globalThis.fetch = originalFetch;
  for (const [name, value] of Object.entries(previousEnv)) {
    if (value === undefined) delete process.env[name]; else process.env[name] = value;
  }
});
after(() => { hooks.deregister(); delete globalThis[runtimeKey]; });

import { mount, until, MemoryStorage, json } from "./helpers/component-dom.mjs";
test("actual storefront request is accepted by the route and the retained attempt becomes pending", async()=>{
  const {default:ShopExperience}=await import("../app/shop-experience.tsx");
  const providerFetch=globalThis.fetch, bodies=[], answers=[];
  window.requestIdleCallback=()=>1; window.cancelIdleCallback=()=>{};
  globalThis.IntersectionObserver=window.IntersectionObserver=class{observe(){}unobserve(){}disconnect(){}};
  window.localStorage=new MemoryStorage();
  const products=[{id:"fixture",shopifyId:"gid://shopify/Product/10",handle:"offline-object",name:"Offline object",category:"Test",vendor:"AB3D",price:20,currency:"CHF",
    image:null,imageAlt:"",description:"Synthetic",leadTime:"",colors:[{name:"White",value:"#fff"}],sizes:["S"],
    variants:[{id:"gid://shopify/ProductVariant/20",sku:"OFFLINE-OBJECT",color:"White",size:"S",price:20,available:true}]}];
  const fetch=async(url,init)=>{
    if(url!=="/api/shopify/checkout")return providerFetch(url,init);
    bodies.push(JSON.parse(init.body));
    const result=await POST(new Request(ORIGIN+url,{...init,headers:{...init.headers,Origin:ORIGIN}}));
    answers.push({status:result.status,body:await result.clone().json()});
    // The server confirmed the cart; its first response was lost in transit.
    return answers.length===1?json({code:"checkout_failed",error:"Offline response lost"},502):result;
  };
  const ui=await mount(ShopExperience,{user:null,products},{storage:new MemoryStorage(),fetch});
  try{
    await ui.click(ui.button(/^In den Warenkorb/));
    await until(()=>assert.ok(ui.button("Sicher zum Checkout")));
    await ui.click(ui.button("Sicher zum Checkout"));
    await ui.check(ui.container.querySelector('.checkout-consent input[type="checkbox"]'));
    await ui.click(ui.button("Zahlung bei Shopify öffnen →"));
    await until(()=>assert.match(ui.text(),/Ein neuer Versuch prüft zuerst/));
    assert.equal(answers[0].status,200,JSON.stringify(answers[0]));assert.equal(answers[0].body.checkoutUrl,`https://${CHECKOUT_HOST}/checkouts/offline`);assert.ok(bodies[0].requestId);
    await ui.click(ui.button("Zahlung bei Shopify öffnen →"));
    await until(()=>assert.match(ui.text(),/ein zweiter wurde nicht angelegt/));
    assert.equal(answers[1].status,409);assert.equal(answers[1].body.state,"checkout_pending");
    assert.equal(bodies[0].requestId,bodies[1].requestId);
    assert.equal(calls.filter(c=>c.query.includes("mutation Ab3dCartCreate")).length,1);
    assert.equal(writes,3,'initial reservation, confirmation and conflict-only repeat');
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM checkout_sessions').get().count,1);
    assert.equal(sqlite.prepare('SELECT legal_version FROM checkout_sessions').get().legal_version,LEGAL_VERSION);
    assert.equal(ui.container.querySelector(".checkout-problem-action").getAttribute("href"),"/kontakt");assert.equal(ui.redirects.length,0);
  }finally{await ui.close();delete window.localStorage;}
});

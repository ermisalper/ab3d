import assert from "node:assert/strict";
import { after, afterEach, beforeEach, test } from "node:test";
import { registerHooks } from "node:module";

const runtime = { assets: [], optimized: 0, network: 0, response: null };
globalThis.__workerImagesOffline = runtime;
const sources = new Map([
  ["vinext/server/app-router-entry", "export default {fetch:async()=>new Response('app')};"],
]);
const hooks = registerHooks({
  resolve(s,c,next) { return sources.has(s) ? {url:`worker-images:${s}`,shortCircuit:true} : next(s,c); },
  load(u,c,next) { return u.startsWith("worker-images:") ? {format:"module",source:sources.get(u.slice(14)),shortCircuit:true} : next(u,c); },
});
const { default: worker } = await import("../worker/index.ts");
const previousFetch = globalThis.fetch;
beforeEach(() => {
  runtime.assets = []; runtime.optimized = 0; runtime.network = 0; runtime.response = new Response(new Uint8Array([1,2,3]), {headers:{"Content-Type":"image/png"}});
  globalThis.fetch = async () => { runtime.network++; throw new Error("Unexpected network fetch"); };
});
afterEach(() => { globalThis.fetch = previousFetch; });
after(() => { hooks.deregister(); delete globalThis.__workerImagesOffline; });
const env = (images = false) => ({ ASSETS: { async fetch(request) { runtime.assets.push(request); return runtime.response; } },
  ...(images ? { IMAGES: {input(stream){runtime.optimized++;return {transform(){return {async output(){
    return {response:()=>new Response(stream,{headers:{"Content-Type":"image/png"}})};
  } };} };} } } : {}) });
function request(source, method = "GET") {
  const url = new URL("https://site.example.test/_vinext/image");
  if (source !== undefined) url.searchParams.set("url", source);
  url.searchParams.set("w","640");url.searchParams.set("q","75");
  return new Request(url, {method,headers:{cookie:"synthetic=private",Authorization:"Bearer synthetic",
    "oai-authenticated-user-email":"synthetic@example.test"}});
}
const call = (source, bindings = env(), method) => worker.fetch(request(source, method), bindings, {waitUntil(){}});

for (const optimized of [false,true]) {
  test(`local images use only the asset binding without authentication headers (optimized=${optimized})`, async () => {
    const response = await call("/products/fixture.png?v=1", env(optimized));
    assert.equal(response.status,200); assert.deepEqual([...new Uint8Array(await response.arrayBuffer())],[1,2,3]);
    assert.equal(runtime.network,0); assert.equal(runtime.assets.length,1);
    assert.equal(runtime.optimized, optimized ? 1 : 0);
    const asset = runtime.assets[0]; assert.equal(asset.url,"https://site.example.test/products/fixture.png?v=1");
    assert.equal(asset.headers.has("cookie"),false); assert.equal(asset.headers.has("authorization"),false);
    assert.equal(asset.headers.has("oai-authenticated-user-email"),false); assert.equal(asset.redirect,"manual");
  });
  test(`unsafe and recursive image paths cannot reach assets or the network (optimized=${optimized})`, async () => {
    for(const source of [undefined,"","//outside.example.test/image","/\\outside.example.test/image",
      "https://outside.example.test/image","/products/fixture.png#fragment","/_vinext/image?url=/products/fixture.png","/\n/products/fixture.png"]){
      assert.equal((await call(source, env(optimized))).status,400);
    }
    assert.equal(runtime.assets.length,0); assert.equal(runtime.network,0);
  });
  test(`asset redirects are not returned or followed (optimized=${optimized})`, async () => {
    runtime.response = new Response(null,{status:302,headers:{Location:"https://outside.example.test/image"}});
    // The actual vinext optimizer maps an unavailable source to 404.
    assert.equal((await call("/products/fixture.png",env(optimized))).status,optimized ? 404 : 502);
    assert.equal(runtime.network,0); assert.equal(runtime.assets.length,1);
  });
}
test("a missing asset binding fails closed without a self-fetch or forwarded identity", async () => {
  assert.equal((await call("/products/fixture.png",{})).status,503);
  assert.equal(runtime.network,0); assert.equal(runtime.assets.length,0);
});
test("image optimization is read-only and unrelated requests still reach the application", async () => {
  assert.equal((await call("/products/fixture.png",env(),"POST")).status,405);
  assert.equal(runtime.assets.length,0);
  const response = await worker.fetch(new Request("https://site.example.test/"),env(),{});
  assert.equal(await response.text(),"app"); assert.equal(response.headers.get("X-Content-Type-Options"),"nosniff");
});
test("HEAD responses have no body while the optimizer still receives image bytes",async()=>{
  for(const optimized of [false,true]){
    runtime.response=new Response(new Uint8Array([1,2,3]),{headers:{"Content-Type":"image/png"}});
    const response=await call("/products/fixture.png",env(optimized),"HEAD");
    assert.equal(response.status,200);assert.equal((await response.arrayBuffer()).byteLength,0);
  }
  assert.equal(runtime.network,0);
});

test("application responses expose an observation-only CSP without a reporting service",async()=>{
  const response=await worker.fetch(new Request("https://site.example.test/"),env(),{});
  const policy=response.headers.get("Content-Security-Policy-Report-Only");
  assert.ok(policy);assert.equal(response.headers.has("Content-Security-Policy"),false);
  for(const directive of ["frame-ancestors 'self' https://chatgpt.com","font-src 'self'","worker-src 'self' blob:",
    "form-action 'self' https://1hagfh-b0.myshopify.com","'wasm-unsafe-eval'","https://cdn.shopify.com","https://assets.meshy.ai"])
    assert.ok(policy.includes(directive),directive);
  assert.doesNotMatch(policy,/report-uri|report-to|'unsafe-eval'/);
  assert.equal(runtime.network,0);assert.equal(await response.text(),"app");
});

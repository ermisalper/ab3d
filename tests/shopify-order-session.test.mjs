import assert from "node:assert/strict";
import { after, afterEach, beforeEach, test } from "node:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { createHmac } from "node:crypto";

const runtime = { env: {} }; globalThis.__orderSessionOffline = runtime;
const hooks = registerHooks({
  resolve(s,c,next) {
    if(s==="cloudflare:workers") return {url:"order-session:env",shortCircuit:true};
    if(s==="next/headers" || s==="next/navigation") return {url:`order-session:${s}`,shortCircuit:true};
    if(s.startsWith(".")&&c.parentURL?.startsWith("file:")) { const file=new URL(`${s}.ts`,c.parentURL); if(existsSync(file)) return next(file.href,c); }
    return next(s,c);
  },
  load(u,c,next) {
    const source={"order-session:env":"export const env=globalThis.__orderSessionOffline.env;",
      "order-session:next/headers":"export async function headers(){return new Headers();}",
      "order-session:next/navigation":"export function redirect(){throw new Error('Unexpected redirect');}"}[u];
    return source ? {format:"module",source,shortCircuit:true} : next(u,c);
  },
});
const { recordPaidShopifyOrder: record } = await import("../db/commerce.ts");
const { POST: webhook } = await import("../app/api/cappatex/webhooks/shopify/route.ts");
const email="owner@example.test", session="CHK-AAAAAAAAAAAAAAAA";
let db, failBatch, unconfirmed;
beforeEach(() => {
  db=new DatabaseSync(":memory:"); db.exec("PRAGMA foreign_keys=ON");
  for(const name of readdirSync(new URL("../drizzle/",import.meta.url)).filter(n=>n.endsWith(".sql")).sort())
    db.exec(readFileSync(new URL(`../drizzle/${name}`,import.meta.url),"utf8"));
  failBatch=false; unconfirmed=false;
  runtime.env.DB={prepare(sql) {
    const statement=(args=[])=>({bind:(...values)=>statement(values),first:async()=>db.prepare(sql).get(...args)??null,
      runSync:()=>({success:true,meta:{changes:Number(db.prepare(sql).run(...args).changes)}}),async run(){return this.runSync();}});
    return statement();
  },async batch(statements){
    db.exec("BEGIN IMMEDIATE");
    try{const results=statements.map((s,i)=>{if(failBatch&&i===1)throw new Error("synthetic write failure");return s.runSync();});
      db.exec("COMMIT");return unconfirmed?results.map(()=>({success:false,meta:{changes:0}})):results;
    }catch(error){db.exec("ROLLBACK");throw error;}
  }};
  db.prepare("INSERT INTO accounts(email,token_balance,plan,subscription_status,created_at,updated_at) VALUES(?,73,'complete','active',1,1)").run(email);
  seed();
});
afterEach(()=>db.close()); after(()=>{hooks.deregister();delete globalThis.__orderSessionOffline;});
const items=()=>[{variantId:"gid://shopify/ProductVariant/20",sku:"OFFLINE",quantity:2,unitPriceCents:2000}];
function seed(id=session,owner=email){
  db.prepare("INSERT INTO checkout_sessions(id,account_email,shopify_cart_id,channel,status,items_json,estimated_total_cents,currency,legal_version,created_at,updated_at) VALUES(?,?,?,'ab3d','checkout_created',?,4900,'CHF','terms-fixture',1,1)")
    .run(id,owner,`cart-${id}`,JSON.stringify(items()));
}
const order=()=>({id:123,financial_status:"paid",email,currency:"CHF",subtotal_price:"40.00",total_price:"49.00",
  total_shipping_price_set:{shop_money:{amount:"9.00",currency_code:"CHF"}},
  note_attributes:[{name:"AB3D_STOREFRONT",value:"true"},{name:"AB3D_CHECKOUT_SESSION",value:session},{name:"LEGAL_TERMS_VERSION",value:"terms-fixture"}],
  shipping_address:{first_name:"Synthetic",last_name:"Customer",address1:"Fixture 1",zip:"0000",city:"Fixture",country_code:"CH"},
  line_items:[{variant_id:20,title:"Offline",sku:"OFFLINE",quantity:2,price:"20.00",properties:[{name:"AB3D_PRODUCT",value:"Offline"}]}]});
const saved=()=>db.prepare("SELECT * FROM checkout_sessions WHERE id=?").get(session);
const count=()=>db.prepare("SELECT COUNT(*) n FROM shopify_orders").get().n;
const assertNoPayment=()=>{assert.equal(count(),0);assert.equal(saved().status,"checkout_created");assert.equal(saved().shopify_order_id,null);};

test("a matching paid receipt binds one session once and retains existing tokens",async()=>{
  await record(order());await record(order());
  assert.equal(count(),1);assert.equal(saved().status,"paid");assert.equal(saved().shopify_order_id,"123");
  assert.equal(db.prepare("SELECT token_balance FROM accounts WHERE email=?").get(email).token_balance,73);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM token_ledger").get().n,0);
});
const invalid=[
  ["unknown session",o=>{o.note_attributes[1].value="CHK-BBBBBBBBBBBBBBBB";}],
  ["foreign account",o=>{o.email="other@example.test";}],
  ["changed contact",o=>{o.contact_email="other@example.test";}],
  ["missing session",o=>{o.note_attributes.splice(1,1);}],
  ["duplicate session",o=>{o.note_attributes.push({...o.note_attributes[1]});}],
  ["consent",o=>{o.note_attributes[2].value="other-terms";}],
  ["currency",o=>{o.currency="EUR";}],
  ["variant",o=>{o.line_items[0].variant_id=999;}],
  ["sku",o=>{o.line_items[0].sku="wrong";}],
  ["quantity",o=>{o.line_items[0].quantity=1;}],
  ["line price",o=>{o.line_items[0].price="0.01";}],
  ["subtotal",o=>{o.subtotal_price="0.02";}],
  ["total",o=>{o.total_price="0.00";}],
  ["missing shipping",o=>{delete o.total_shipping_price_set;}],
  ["shipping currency",o=>{o.total_shipping_price_set.shop_money.currency_code="EUR";}],
  ["duplicate line",o=>{o.line_items.push({...o.line_items[0]});}],
];
for(const [name,change]of invalid)test(`marked receipt rejects ${name} before recording payment`,async()=>{
  const payload=order();change(payload);await assert.rejects(record(payload));assertNoPayment();
});
test("concurrent different orders cannot both claim the same session",async()=>{
  const results=await Promise.allSettled([record(order()),record({...order(),id:124})]);
  assert.equal(results.filter(r=>r.status==="fulfilled").length,1);
  assert.equal(count(),1);assert.equal(saved().status,"paid");
  assert.equal(db.prepare("SELECT order_id FROM shopify_orders").get().order_id,saved().shopify_order_id);
});
test("one order cannot be rebound to a different session",async()=>{
  await record(order());seed("CHK-BBBBBBBBBBBBBBBB");
  const payload=order();payload.note_attributes[1].value="CHK-BBBBBBBBBBBBBBBB";
  await assert.rejects(record(payload));assert.equal(count(),1);
  assert.equal(db.prepare("SELECT status FROM checkout_sessions WHERE id='CHK-BBBBBBBBBBBBBBBB'").get().status,"checkout_created");
});
test("guest session binds the paid email without merging accounts and later identity changes fail",async()=>{
  db.prepare("UPDATE checkout_sessions SET account_email=NULL WHERE id=?").run(session);
  const payload={...order(),email:"guest@example.test"};await record(payload);
  assert.equal(saved().account_email,null);assert.equal(db.prepare("SELECT token_balance FROM accounts WHERE email=?").get(payload.email).token_balance,0);
  await assert.rejects(record({...payload,email:"different@example.test"}));
  assert.equal(db.prepare("SELECT customer_email FROM shopify_orders").get().customer_email,payload.email);
});
test("existing case-sensitive account keys are retained without creating a normalized duplicate",async()=>{
  const legacy="Legacy@example.test";
  db.prepare("INSERT INTO accounts(email,token_balance,plan,subscription_status,created_at,updated_at) VALUES(?,81,'complete','active',1,1)").run(legacy);
  db.prepare("UPDATE checkout_sessions SET account_email=? WHERE id=?").run(legacy,session);
  await record({...order(),email:"legacy@example.test"});
  assert.equal(db.prepare("SELECT token_balance FROM accounts WHERE email=?").get(legacy).token_balance,81);
  assert.equal(db.prepare("SELECT email FROM accounts WHERE email='legacy@example.test'").get(),undefined);
});
test("changed paid receipt cannot overwrite address, totals or immutable contents",async()=>{
  await record(order());const before={...db.prepare("SELECT * FROM shopify_orders").get()};
  for(const change of [o=>{o.total_price="50.00";},o=>{o.shipping_address.address1="Other fixture";},o=>{o.line_items[0].title="Changed title";}]){
    const payload=order();change(payload);await assert.rejects(record(payload));
    assert.deepEqual({...db.prepare("SELECT * FROM shopify_orders").get()},before);
  }
});
test("removing storefront markers cannot overwrite an already bound paid order",async()=>{
  await record(order());const payload=order();payload.note_attributes=[];payload.email="different@example.test";
  await assert.rejects(record(payload));
  assert.equal(db.prepare("SELECT customer_email FROM shopify_orders").get().customer_email,email);
});
test("storage failure rolls back receipt and session together, uncertainty never reports success",async()=>{
  failBatch=true;await assert.rejects(record(order()));assertNoPayment();
  failBatch=false;unconfirmed=true;await assert.rejects(record(order()));
  unconfirmed=false;await record(order());assert.equal(count(),1);assert.equal(saved().status,"paid");
});
test("native unmarked orders retain their import path without claiming a local session",async()=>{
  const payload=order();payload.note_attributes=[];await record(payload);
  assert.equal(count(),1);assert.equal(saved().status,"checkout_created");assert.equal(saved().shopify_order_id,null);
});
test("empty catalogue SKU is matched without inventing a SKU for the paid variant",async()=>{
  db.prepare("UPDATE checkout_sessions SET items_json=? WHERE id=?").run(JSON.stringify([{...items()[0],sku:""}]),session);
  const payload=order();delete payload.line_items[0].sku;await record(payload);assert.equal(saved().status,"paid");
});
test("actual signed webhook rejects a foreign session receipt and acknowledges the matching payment exactly once",async()=>{
  const previous={SHOPIFY_STORE_DOMAIN:process.env.SHOPIFY_STORE_DOMAIN,SHOPIFY_WEBHOOK_SECRET:process.env.SHOPIFY_WEBHOOK_SECRET};
  const secret="synthetic-webhook-fixture";
  Object.assign(process.env,{SHOPIFY_STORE_DOMAIN:"offline.myshopify.com",SHOPIFY_WEBHOOK_SECRET:secret});
  const deliver=async payload=>{
    const raw=JSON.stringify(payload);
    return webhook(new Request("https://site.example.test/api/cappatex/webhooks/shopify",{method:"POST",body:raw,headers:{
      "x-shopify-shop-domain":"offline.myshopify.com","x-shopify-topic":"orders/paid","x-shopify-webhook-id":crypto.randomUUID(),
      "x-shopify-hmac-sha256":createHmac("sha256",secret).update(raw).digest("base64")}}));
  };
  try{
    const rejected=await deliver({...order(),email:"other@example.test"});assert.equal(rejected.status,503);
    assert.doesNotMatch(await rejected.text(),/paid_session|sqlite|owner@example/);assertNoPayment();
    assert.equal((await deliver(order())).status,200);assert.equal((await deliver(order())).status,200);
    assert.equal(count(),1);assert.equal(saved().shopify_order_id,"123");
    assert.equal(db.prepare("SELECT COUNT(*) n FROM cappatex_fulfillments").get().n,0);
  }finally{for(const [key,value]of Object.entries(previous)){if(value===undefined)delete process.env[key];else process.env[key]=value;}}
});

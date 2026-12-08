import assert from "node:assert/strict";
import { test, beforeEach, afterEach, after } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { existsSync, readFileSync, readdirSync } from "node:fs";
const owner="operator@example.test", customer="customer@example.test", runtime={env:{},actor:owner};
globalThis.__reservationFixture=runtime;
const sources={"cloudflare:workers":"export const env=globalThis.__reservationFixture.env;",
  "next/headers":"export async function headers(){return new Headers(globalThis.__reservationFixture.actor?{'oai-authenticated-user-email':globalThis.__reservationFixture.actor}:{});}",
  "next/navigation":"export function redirect(){throw new Error('Unexpected redirect');}"};
const hooks=registerHooks({resolve(specifier,context,next){
  if(sources[specifier])return{url:`reservation:${specifier}`,shortCircuit:true};
  if(specifier.startsWith('.')&&context.parentURL?.startsWith('file:')){const file=new URL(`${specifier}.ts`,context.parentURL);if(existsSync(file))return next(file.href,context);}
  return next(specifier,context);
},load(url,context,next){return url.startsWith('reservation:')?{format:'module',source:sources[url.slice(12)],shortCircuit:true}:next(url,context);}});
const route=await import('../app/api/checkout-reservations/route.ts');
const prior={owners:process.env.AB3D_OWNER_EMAILS,unlimited:process.env.AB3D_UNLIMITED_EMAILS};
let db,reads,fail;
const aid=n=>`CHK-${String(n).padStart(16,'0')}`, cid=n=>`CPS-${String(n).padStart(32,'0')}`;
const item={variantId:'gid://shopify/ProductVariant/20',sku:'OFFLINE',quantity:2};
function ab(n,status='checkout_pending',time=1000){
  db.prepare("INSERT INTO checkout_sessions VALUES(?,?,?,'ab3d',?,?,4000,'CHF','offline',NULL,?,?)")
    .run(aid(n),customer,`gid://shopify/Cart/offline-${n}?key=private-fixture`,status,JSON.stringify([{...item,name:'private name',address:'private address'}]),time,time);
}
function cap(n,payload={variant:{shopifyVariantId:item.variantId,sku:item.sku},quantity:2,artwork:{key:'private-file'},prompt:'private-prompt'}){
  db.prepare("INSERT INTO cappatex_snapshots VALUES(?,?,? ,?,'offline',NULL,'prepared',1000)").run(cid(n),customer,'design',JSON.stringify(payload));
}
const get=query=>route.GET(new Request(`https://offline.example.test/api/checkout-reservations${query||''}`));
beforeEach(()=>{
  db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');reads=0;fail=false;runtime.actor=owner;
  for(const name of readdirSync(new URL('../drizzle/',import.meta.url)).filter(n=>n.endsWith('.sql')).sort())db.exec(readFileSync(new URL(`../drizzle/${name}`,import.meta.url),'utf8'));
  db.prepare("INSERT INTO accounts(email,token_balance,plan,subscription_status,created_at,updated_at) VALUES(?,73,'free','inactive',0,0)").run(customer);
  db.prepare("INSERT INTO cappatex_designs(id,email,prompt,production_prompt,style,product_key,preview_base64,created_at,updated_at) VALUES('design',?,'private','private','test','test','',0,0)").run(customer);
  process.env.AB3D_OWNER_EMAILS=owner;process.env.AB3D_UNLIMITED_EMAILS='';
  runtime.env.DB={prepare(sql){assert.match(sql,/^SELECT /);return{bind(...args){return{async all(){reads++;if(fail)throw Error('private internal details');return{success:true,results:db.prepare(sql).all(...args)};}};}};}};
});
afterEach(()=>{db.close();for(const [key,val]of [['AB3D_OWNER_EMAILS',prior.owners],['AB3D_UNLIMITED_EMAILS',prior.unlimited]]){if(val===undefined)delete process.env[key];else process.env[key]=val;}});
after(()=>{hooks.deregister();delete globalThis.__reservationFixture;});

test('only operator GET can read reservations; no write handler exists',async()=>{
  assert.deepEqual(Object.keys(route),['GET']);
  for(const [actor,status]of [[null,401],[customer,403]]){runtime.actor=actor;assert.equal((await get()).status,status);}
  assert.equal(reads,0);
});
test('both brands return minimal summaries, masked accounts and non-capability cart IDs',async()=>{
  ab(1);cap(1);const response=await get();assert.equal(response.status,200);assert.match(response.headers.get('Cache-Control'),/private, no-store/);
  const value=await response.json();assert.equal(value.reservations.length,2);assert.equal(value.providerVerified,false);assert.equal(value.readOnly,true);
  for(const row of value.reservations){assert.deepEqual(row.items,[item]);assert.equal(row.account,'***@***');assert.ok(row.ageSeconds>0);}
  assert.equal(value.reservations.find(r=>r.brand==='ab3d').shopifyId,'gid://shopify/Cart/offline-1');
  assert.doesNotMatch(JSON.stringify(value),/customer@|private-|private |key=|payload|prompt|artwork/);
  assert.equal(db.prepare('SELECT token_balance FROM accounts').get().token_balance,73);
});
test('stable cursor pages, exact reference and brand filters never mix or duplicate rows',async()=>{
  ab(1);ab(2);cap(1);let cursor='',ids=[];
  do{const result=await(await get(`?limit=1${cursor?`&cursor=${cursor}`:''}`)).json();ids.push(...result.reservations.map(r=>r.sessionId));cursor=result.nextCursor;}while(cursor);
  assert.equal(new Set(ids).size,3);assert.equal(ids.length,3);
  assert.equal((await(await get('?brand=ab3d')).json()).reservations.length,2);
  assert.deepEqual((await(await get(`?sessionId=${cid(1)}`)).json()).reservations.map(r=>r.sessionId),[cid(1)]);
});
test('paid and linked fulfillment cases stay in existing order management',async()=>{
  ab(1,'paid');ab(2);db.prepare("UPDATE checkout_sessions SET shopify_order_id='fixture' WHERE id=?").run(aid(2));cap(1);
  db.exec("INSERT INTO cappatex_fulfillments(id,external_id,input_sha256,state,created_at,updated_at) VALUES('f','order','offline','manual_review',0,0)");
  db.prepare("INSERT INTO cappatex_fulfillment_lines(snapshot_id,fulfillment_id,shopify_line_id) VALUES(?,'f','line')").run(cid(1));
  assert.deepEqual((await(await get()).json()).reservations,[]);
});
test('invalid filters do not query D1 and internal failures stay generic',async()=>{
  for(const query of ['?limit=51','?brand=other','?brand=ab3d&brand=cappatex','?cursor=bad','?sessionId=bad','?email=private'])assert.equal((await get(query)).status,400);
  assert.equal(reads,0);fail=true;const response=await get();assert.equal(response.status,503);assert.doesNotMatch(await response.text(),/private internal/);
  runtime.env.DB={prepare(){return{bind(){return{async all(){return{success:false,results:[]};}};}};}};
  assert.equal((await get()).status,503,'An unconfirmed read is not an empty successful list');
});
test('incomplete stored summaries remain visible for manual review without invented details',async()=>{
  ab(1);cap(1,{quantity:2});db.prepare("UPDATE checkout_sessions SET items_json='broken',shopify_cart_id='pending:fixture',account_email=NULL WHERE id=?").run(aid(1));
  const rows=(await(await get()).json()).reservations;
  assert.ok(rows.every(r=>r.items===null&&r.shopifyId===null));assert.equal(rows.find(r=>r.brand==='ab3d').account,null);
});

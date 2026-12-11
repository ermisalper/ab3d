import assert from 'node:assert/strict';
import {test,afterEach} from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {auditShopifyReadiness,shopifyReadTransport,COUNTRIES_QUERY} from '../scripts/audit-shopify-readiness.mjs';
import {CAPPATEX_FINISHED_CATALOG_EVIDENCE} from '../app/shopify-catalog.ts';
const keys=['SHOPIFY_STORE_DOMAIN','SHOPIFY_API_VERSION','SHOPIFY_STOREFRONT_ACCESS_TOKEN'],prior=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
afterEach(()=>{for(const key of keys){if(prior[key]===undefined)delete process.env[key];else process.env[key]=prior[key];}});
const endpoint='https://1hagfh-b0.myshopify.com/api/2026-07/graphql.json';
function configured(){process.env.SHOPIFY_STORE_DOMAIN='1hagfh-b0.myshopify.com';process.env.SHOPIFY_API_VERSION='2026-07';process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN='offline-token';}
function payload(handle){
  const id=['ab3d-3d-produkte','cappatex','cappatex-selbst-gestalten'].indexOf(handle)+1;
  return{data:{collection:{id:`gid://shopify/Collection/${id}`,title:'Offline',handle,products:{pageInfo:{hasNextPage:false},nodes:[{
    id:`gid://shopify/Product/${id}`,handle:`offline-${id}`,title:'Offline',variants:{pageInfo:{hasNextPage:false},nodes:[{
      id:`gid://shopify/ProductVariant/${id}`,sku:`OFFLINE-${id}`,availableForSale:true,price:{amount:'20.00',currencyCode:'CHF'},selectedOptions:[{name:'Size',value:'S'}]}]}}]}}}};
}
function provider(change=()=>{}){return async(url,init)=>{assert.equal(url,endpoint);assert.equal(init.redirect,'error');const body=JSON.parse(init.body);
  if(body.query===COUNTRIES_QUERY)return Response.json({data:{localization:{country:{isoCode:'CH'},availableCountries:[{isoCode:'CH',currency:{isoCode:'CHF'}}]}}});
  const value=payload(body.variables.handle);change(value);return Response.json(value);
};}
test('read audit checks three real collection handles and distinguishes localization from shipping evidence',async()=>{
  configured();const original=globalThis.fetch;const result=await auditShopifyReadiness({fetchImpl:provider(),now:'2026-12-08T10:00:00.000Z'});
  assert.equal(globalThis.fetch,original);assert.equal(result.checkedAt,'2026-12-08T10:00:00.000Z');
  assert.deepEqual(result.collections.map(c=>c.handle),['ab3d-3d-produkte','cappatex','cappatex-selbst-gestalten']);
  assert.ok(result.collections.every(c=>c.readable&&c.complete&&c.products[0].variants[0].amount==='20.00'));
  assert.deepEqual(result.catalogSeparation,{status:'clear',crossBrandProducts:[]});
  assert.deepEqual(result.markets.countries,[{country:'CH',listed:true,currency:'CHF'},{country:'LI',listed:false,currency:null}]);
  assert.equal(result.markets.adminMarketsVerified,false);assert.equal(result.markets.shippingVerified,false);assert.equal(result.checkoutVerified,false);
  assert.doesNotMatch(JSON.stringify(result),/offline-token/);assert.equal(result.requests.length,4);
});
test('catalog separation flags cross-brand variant SKUs and preserves the reason for an unreadable blank collection',async()=>{
  configured();
  const conflict=await auditShopifyReadiness({fetchImpl:provider(p=>{
    if(p.data.collection.handle==='cappatex')p.data.collection.products.nodes[0].variants.nodes[0].sku='OFFLINE-1';
  })});
  assert.deepEqual(conflict.catalogSeparation,{status:'conflict',crossBrandProducts:['gid://shopify/Product/1']});
  const unavailable=await auditShopifyReadiness({fetchImpl:provider(p=>{
    if(p.data.collection.handle==='cappatex-selbst-gestalten')p.data.collection=null;
  })});
  assert.deepEqual(unavailable.catalogSeparation,{status:'unconfirmed',crossBrandProducts:[]});
  assert.deepEqual(unavailable.requests.find(request=>request.reference==='cappatex-selbst-gestalten'),
    {reference:'cappatex-selbst-gestalten',status:200,outcome:'collection_not_visible'});
});
test('audit reports every finished product missing from the approved list without granting approval',async()=>{
  configured();
  const confirmed = CAPPATEX_FINISHED_CATALOG_EVIDENCE.productIds[0];
  const result = await auditShopifyReadiness({fetchImpl:provider(p=>{
    if(p.data.collection.handle !== 'cappatex') return;
    const products = p.data.collection.products.nodes;
    products.push({...products[0],id:confirmed,handle:'previously-confirmed'});
    products.push({...products[0],id:'gid://shopify/Product/321',handle:'second-unreviewed'});
  })});
  assert.deepEqual(result.finishedCatalogEvidence,{status:'review_required',unreviewedProducts:[
    {productId:'gid://shopify/Product/2',handle:'offline-2'},
    {productId:'gid://shopify/Product/321',handle:'second-unreviewed'},
  ]});
  assert.equal(result.checkoutVerified,false);
});
test('transport blocks arbitrary queries, mutations, other shops and follow-up requests before network',async()=>{
  let calls=0;const transport=shopifyReadTransport(endpoint,async()=>{calls++;throw Error('must not run');},[]);
  for(const [url,body]of [[endpoint,{query:'mutation { cartCreate { id } }',variables:{}}],[endpoint,{query:COUNTRIES_QUERY,variables:{other:true}}],['https://other.myshopify.com/api/2026-07/graphql.json',{query:COUNTRIES_QUERY,variables:{}}]])
    await assert.rejects(transport(url,{method:'POST',body:JSON.stringify(body)}),/non_read_request_blocked/);
  assert.equal(calls,0);assert.throws(()=>shopifyReadTransport('https://other.myshopify.com',()=>{},[]));
});
test('truncated, malformed or failed catalog responses cannot become complete evidence',async()=>{
  configured();for(const change of [p=>{p.data.collection.products.pageInfo.hasNextPage=true;},p=>{delete p.data.collection.products.nodes[0].variants.nodes[0].price;},p=>{p.errors=[{message:'private error'}];}]){
    const result=await auditShopifyReadiness({fetchImpl:provider(change)});assert.ok(result.collections.every(c=>!c.readable&&!c.complete));assert.doesNotMatch(JSON.stringify(result),/private error/);
  }
  const result=await auditShopifyReadiness({fetchImpl:async()=>{throw Error('private token');}});assert.equal(result.markets.status,'unavailable');assert.doesNotMatch(JSON.stringify(result),/private token/);
});
test('CLI requires explicit approval flag before reading configuration or using the network',()=>{
  // Execute the command itself under the offline guard; never provide its live execution flag.
  const run=spawnSync(process.execPath,['--import',new URL('./helpers/offline-network-guard.mjs',import.meta.url).href,
    fileURLToPath(new URL('../scripts/audit-shopify-readiness.mjs',import.meta.url))],{encoding:'utf8'});
  assert.equal(run.status,1);assert.equal(run.stdout,'');assert.match(run.stderr,/Verify B-04 approval/);
});

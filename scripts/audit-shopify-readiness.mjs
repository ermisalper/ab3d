import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseEnv } from "node:util";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { CAPPATEX_FINISHED_CATALOG_EVIDENCE, fetchShopifyCollection, shopifyStorefrontConfig, shopifyStorefrontRequest, SHOPIFY_COLLECTIONS } from "../app/shopify-catalog.ts";

// Only these two reviewed read queries can cross this transport. No Admin credentials are needed.
const CATALOG_SHA="dc159a768697a0bbf82b0aa505208516ef51e6e0e00ab8d18ec4768b68508a8b";
export const COUNTRIES_QUERY="query Ab3dReadCountries { localization { country { isoCode } availableCountries { isoCode currency { isoCode } } } }";
const keys=["SHOPIFY_STORE_DOMAIN","SHOPIFY_STOREFRONT_ACCESS_TOKEN","SHOPIFY_API_VERSION"];
const handles=Object.values(SHOPIFY_COLLECTIONS), sha=value=>createHash('sha256').update(value).digest('hex');
const normalized=value=>path.resolve(value).replaceAll('\\','/').toLowerCase();
const domain='1hagfh-b0.myshopify.com';

export function shopifyReadTransport(endpoint,fetchImpl,requests) {
  if(!/^https:\/\/1hagfh-b0\.myshopify\.com\/api\/20\d{2}-(01|04|07|10)\/graphql\.json$/.test(endpoint))throw Error('invalid_configuration');
  return async(url,init={})=>{
    let body;try{body=JSON.parse(init.body);}catch{throw Error('non_read_request_blocked');}
    const variables=body?.variables;
    const catalog=typeof body?.query==='string'&&sha(body.query)===CATALOG_SHA&&variables&&Object.keys(variables).length===1&&handles.includes(variables.handle);
    const countries=body?.query===COUNTRIES_QUERY&&variables&&Object.keys(variables).length===0;
    if(String(url)!==endpoint||init.method!=='POST'||!body||Object.keys(body).some(k=>!['query','variables'].includes(k))||(!catalog&&!countries))throw Error('non_read_request_blocked');
    const reference=catalog?variables.handle:'localization';
    const receipt={reference,status:null,outcome:'read_failed'};
    requests.push(receipt);
    try{
      const result=await fetchImpl(endpoint,{...init,redirect:'error',signal:AbortSignal.timeout(15000)});
      receipt.status=result.status;
      if(result.status!==200){receipt.outcome='http_error';await result.body?.cancel();throw Error('read_unavailable');}
      const reader=result.body?.getReader();if(!reader)throw Error('read_unavailable');
      const chunks=[];let size=0;
      try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8*1024*1024){await reader.cancel();throw Error('response_too_large');}chunks.push(value);}}
      finally{reader.releaseLock();}
      const bytes=Buffer.concat(chunks,size),payload=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
      if(payload.errors?.length){receipt.outcome='graphql_error';throw Error('read_unavailable');}
      if(catalog){
        const collection=payload.data?.collection,products=collection?.products;
        if(collection===null){receipt.outcome='collection_not_visible';throw Error('read_unavailable');}
        if(collection?.handle!==variables.handle||products?.pageInfo?.hasNextPage!==false||!Array.isArray(products.nodes)
          ||!products.nodes.every(p=>typeof p.title==='string'&&p.title&&/^gid:\/\/shopify\/Product\/\d+$/.test(p.id)&&typeof p.handle==='string'&&p.handle
            &&p.variants?.pageInfo?.hasNextPage===false&&Array.isArray(p.variants.nodes)&&p.variants.nodes.length>0
            &&p.variants.nodes.every(v=>/^gid:\/\/shopify\/ProductVariant\/\d+$/.test(v.id)&&typeof v.sku==='string'
              &&typeof v.availableForSale==='boolean'&&typeof v.price?.amount==='string'&&/^\d+(?:\.\d+)?$/.test(v.price.amount)
              &&Number.isFinite(Number(v.price.amount))&&/^[A-Z]{3}$/.test(v.price.currencyCode)
              &&Array.isArray(v.selectedOptions)&&v.selectedOptions.every(o=>typeof o.name==='string'&&typeof o.value==='string')))){
          receipt.outcome='incomplete_catalog';
          throw Error('incomplete_catalog');
        }
      }
      receipt.outcome='read';
      return new Response(bytes,{status:200,headers:{'Content-Type':'application/json'}});
    }catch{throw Error('read_unavailable');}
  };
}

function catalogSeparation(collections) {
  const ab3d = collections.find(collection => collection.handle === SHOPIFY_COLLECTIONS.ab3d);
  const cappatex = collections.filter(collection => collection.handle !== SHOPIFY_COLLECTIONS.ab3d);
  const cappatexProducts = cappatex.flatMap(collection => collection.products || []);
  const cappatexIds = new Set(cappatexProducts.map(product => product.productId));
  const cappatexVariants = cappatexProducts.flatMap(product => product.variants);
  const cappatexVariantIds = new Set(cappatexVariants.map(variant => variant.variantId));
  const cappatexSkus = new Set(cappatexVariants.map(variant => variant.sku).filter(Boolean));
  const crossBrandProducts = (ab3d?.products || []).filter(product => cappatexIds.has(product.productId)
    || product.variants.some(variant => cappatexVariantIds.has(variant.variantId) || (variant.sku && cappatexSkus.has(variant.sku))))
    .map(product => product.productId);
  return {
    status: crossBrandProducts.length ? 'conflict' : collections.every(collection => collection.complete) ? 'clear' : 'unconfirmed',
    crossBrandProducts,
  };
}

/** Importing this file does not read configuration or contact a provider. Tests inject all I/O. */
export async function auditShopifyReadiness({fetchImpl=globalThis.fetch,now=new Date().toISOString()}={}) {
  const config=shopifyStorefrontConfig(),requests=[],original=globalThis.fetch;
  const report={schemaVersion:1,checkedAt:now,shop:domain,readOnly:true,collections:[],markets:{
    scope:'storefront_localization_only',status:'unchecked',countries:[],adminMarketsVerified:false,shippingVerified:false},
    checkoutVerified:false,paymentsVerified:false,requests};
  globalThis.fetch=shopifyReadTransport(config.endpoint,fetchImpl,requests);
  try{
    for(const handle of handles){
      try{
        const collection=await fetchShopifyCollection(handle);
        report.collections.push({handle,readable:true,complete:true,collectionId:collection.id,products:collection.products.map(p=>({
          productId:p.shopifyId,handle:p.handle,variants:p.variants.map(v=>({variantId:v.id,sku:v.sku,
            available:v.available,amount:v.priceAmount,currency:v.currency,options:v.selectedOptions}))}))});
      }catch{report.collections.push({handle,readable:false,complete:false,issue:'collection_read_unconfirmed'});}
    }
    try{
      const data=await shopifyStorefrontRequest(COUNTRIES_QUERY,{}),loc=data.data?.localization;
      if(!loc||!Array.isArray(loc.availableCountries)||!loc.availableCountries.every(c=>/^[A-Z]{2}$/.test(c?.isoCode)&&/^[A-Z]{3}$/.test(c?.currency?.isoCode))
        ||!/^[A-Z]{2}$/.test(loc.country?.isoCode)||new Set(loc.availableCountries.map(c=>c.isoCode)).size!==loc.availableCountries.length)throw Error('invalid_response');
      report.markets={...report.markets,status:'read',catalogCountry:loc.country.isoCode,
        countries:['CH','LI'].map(country=>({country,listed:loc.availableCountries.some(c=>c.isoCode===country),
          currency:loc.availableCountries.find(c=>c.isoCode===country)?.currency.isoCode??null}))};
    }catch{report.markets.status='unavailable';}
  }finally{globalThis.fetch=original;}
  const finished = report.collections.find(collection => collection.handle === SHOPIFY_COLLECTIONS.cappatex);
  const approved = new Set(CAPPATEX_FINISHED_CATALOG_EVIDENCE.productIds);
  const unreviewedFinishedProducts = (finished?.products || []).filter(product => !approved.has(product.productId))
    .map(({ productId, handle }) => ({ productId, handle }));
  return { ...report, catalogSeparation: catalogSeparation(report.collections), finishedCatalogEvidence: {
    status: !finished?.complete ? "unavailable" : unreviewedFinishedProducts.length ? "review_required" : "confirmed",
    unreviewedProducts: unreviewedFinishedProducts,
  } };
}

async function main(){
  // A flag is an execution guard, not a substitute for the operator's actual B-04 confirmation.
  if(process.argv.slice(2).length!==1||process.argv[2]!=='--approved-read-only')throw Error('operator_read_approval_required');
  const root=fs.realpathSync(process.cwd()),scriptRoot=fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'));
  if(normalized(root)!==normalized('C:/Users/berk1/OneDrive/Desktop/ab3d')||normalized(root)!==normalized(scriptRoot))throw Error('wrong_workspace');
  const remote=execFileSync('git',['remote','get-url','origin'],{encoding:'utf8'}).trim();
  if(remote!=='https://github.com/ermisalper/ab3d.git')throw Error('wrong_repository');
  execFileSync('git',['check-ignore','--quiet','--','.env.local'],{stdio:'ignore'});
  const envFile=path.join(root,'.env.local');
  if(normalized(fs.realpathSync(envFile))!==normalized(envFile)||fs.lstatSync(envFile).isSymbolicLink())throw Error('redirected_configuration');
  const content=fs.readFileSync(envFile,'utf8');
  for(const key of keys)if([...content.matchAll(new RegExp(`^\\s*(?:export\\s+)?${key}\\s*=`,'gm'))].length>1)throw Error('ambiguous_configuration');
  const settings=parseEnv(content.replace(/^\uFEFF/,'')),prior=new Map(keys.map(k=>[k,process.env[k]]));
  let report;
  try{
    for(const key of keys){if(settings[key]===undefined)delete process.env[key];else process.env[key]=settings[key];}
    report=await auditShopifyReadiness();
  }finally{for(const [key,value]of prior){if(value===undefined)delete process.env[key];else process.env[key]=value;}}
  const output=path.join(root,'outputs');fs.mkdirSync(output,{recursive:true});
  if(normalized(fs.realpathSync(output))!==normalized(output))throw Error('redirected_output');
  const relative=`outputs/shopify-readiness-${report.checkedAt.replaceAll(':','-')}.json`;
  execFileSync('git',['check-ignore','--quiet','--',relative],{stdio:'ignore'});
  let json=JSON.stringify(report,null,2);const secret=settings.SHOPIFY_STOREFRONT_ACCESS_TOKEN;
  if(secret)json=json.replaceAll(secret,'[redacted]');
  fs.writeFileSync(path.join(root,relative),json+'\n',{flag:'wx'});
  const complete=report.collections.every(c=>c.readable)&&report.markets.status==='read';
  console.log(JSON.stringify({output:relative,readsComplete:complete,catalogSeparation:report.catalogSeparation.status,
    finishedCatalogEvidence:report.finishedCatalogEvidence,shippingVerified:false,checkoutVerified:false}));
  if(!complete||report.catalogSeparation.status!=='clear')process.exitCode=1;
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url)main().catch(()=>{
  console.error('Read-only audit not completed. Verify B-04 approval, workspace and existing configuration.');process.exitCode=1;
});

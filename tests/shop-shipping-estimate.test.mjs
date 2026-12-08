import assert from 'node:assert/strict';
import {test,after} from 'node:test';
import {registerHooks} from 'node:module';
import {existsSync} from 'node:fs';
import {AB3D_SHIPPING_ESTIMATE,estimateAb3dShippingCents} from '../app/shop-shipping-estimate.ts';
const hooks=registerHooks({resolve(specifier,context,next){if(specifier.startsWith('.')&&context.parentURL?.startsWith('file:')){const file=new URL(`${specifier}.ts`,context.parentURL);if(existsSync(file))return next(file.href,context);}return next(specifier,context);}});
after(()=>hooks.deregister());
test('existing server shipping estimate is exact and explicitly unconfirmed at its boundary',()=>{
  assert.equal(estimateAb3dShippingCents(0),900);assert.equal(estimateAb3dShippingCents(7999),900);
  assert.equal(estimateAb3dShippingCents(8000),0);assert.equal(estimateAb3dShippingCents(8001),0);
  for(const value of [-1,1.1,NaN,Infinity,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>estimateAb3dShippingCents(value));
  assert.equal(AB3D_SHIPPING_ESTIMATE.status,'unconfirmed');assert.equal(AB3D_SHIPPING_ESTIMATE.evidence,'B-09_pending');
});
test('actual catalogue GET exposes the same server estimate without claiming approved delivery',async()=>{
  const {GET}=await import('../app/api/shopify/catalog/route.ts'),original=globalThis.fetch;
  globalThis.fetch=async(url,init)=>{const {query,variables}=JSON.parse(init.body);assert.match(query,/query Ab3dCollectionCatalog/);
    return Response.json({data:{collection:{id:'gid://shopify/Collection/1',handle:variables.handle,title:'Offline',products:{pageInfo:{hasNextPage:false},nodes:[]}}}});};
  try{const response=await GET(new Request('https://offline.example.test/api/shopify/catalog?collection=ab3d'));
    assert.equal(response.status,200);assert.deepEqual((await response.json()).shippingEstimates.ab3d,AB3D_SHIPPING_ESTIMATE);
  }finally{globalThis.fetch=original;}
});

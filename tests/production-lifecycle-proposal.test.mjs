import assert from 'node:assert/strict';
import test from 'node:test';
import {proposedProductionTransition as transition} from '../app/production-lifecycle-proposal.ts';
const steps=[
 ['inquiry','offer','owner','offered',['complete_offer','archived_file','technical_review','legal_delivery_terms']],
 ['offered','accept','customer','accepted',['owned_inquiry','exact_offer_version','confirmed_address','consent','offer_unexpired']],
 ['accepted','checkout','customer','payment_pending',['owned_inquiry','explicit_request','accepted_version']],
 ['payment_pending','confirm_payment','payment_verifier','paid',['signed_payment','exact_amount_currency','unique_payment','accepted_version']],
 ['paid','release','owner','released',['explicit_request','payment_confirmed','exact_file_hash','manufacturing_method','current_inspection']],
 ['released','start','owner','production',['manufacturing_acceptance']],
 ['production','pass_quality','owner','quality_passed',['quality_evidence']],
 ['quality_passed','ship','owner','shipped',['shipment_evidence','accepted_address']],
];
const input=([state,action,actor,,evidence])=>({state,action,actor,evidence,expectedVersion:3,currentVersion:3});
test('proposal follows every confirmed stage and leaves input unchanged without executing side effects',()=>{
 for(const step of steps){const value=input(step),copy=structuredClone(value);assert.deepEqual(transition(value),{ok:true,state:step[3],version:4,requiresAtomicAudit:true});assert.deepEqual(value,copy);}
});
test('each missing piece of evidence and a concurrent version change blocks every stage',()=>{
 for(const step of steps){const value=input(step);assert.equal(transition({...value,expectedVersion:2}).code,'version_conflict');
  for(const missing of value.evidence)assert.deepEqual(transition({...value,evidence:value.evidence.filter(e=>e!==missing)}),{ok:false,code:'evidence_incomplete',missing:[missing]});}
});
test('customer or operator cannot declare payment; inquiry cannot become production; uncertainty never retries',()=>{
 const payment=input(steps[3]);for(const actor of ['customer','owner'])assert.equal(transition({...payment,actor}).code,'forbidden');
 assert.equal(transition({...input(steps[4]),state:'inquiry'}).code,'state_conflict');
 assert.equal(transition({...input(steps[2]),state:'manual_review'}).code,'state_conflict');
 assert.equal(transition({...input(steps[3]),state:'paid'}).code,'state_conflict');
 assert.equal(transition({...input(steps[0]),action:'constructor'}).code,'state_conflict');
});
test('expiration, rework and manual review preserve explicit evidence requirements',()=>{
 for(const step of [
  ['offered','expire','system','expired',['offer_expired']],['offered','withdraw','owner','withdrawn',['reason_recorded']],
  ['production','require_rework','owner','rework',['quality_evidence']],['rework','pass_quality','owner','quality_passed',['quality_evidence']],
  ['paid','review','owner','manual_review',['reason_recorded']],['payment_pending','review','system','manual_review',['reason_recorded']],
 ]){assert.equal(transition(input(step)).state,step[3]);assert.equal(transition({...input(step),evidence:[]}).code,'evidence_incomplete');}
});

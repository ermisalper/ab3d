// X-06 proposal only: no route imports this module, no persistence or provider actions.
// Evidence means server-verified facts bound to one immutable offer/acceptance version, never browser flags.
export type ProductionState = "inquiry" | "offered" | "accepted" | "payment_pending" | "paid" | "released"
  | "production" | "quality_passed" | "rework" | "shipped" | "expired" | "withdrawn" | "manual_review";
export type ProductionAction = "offer" | "accept" | "expire" | "withdraw" | "checkout" | "confirm_payment"
  | "release" | "start" | "pass_quality" | "require_rework" | "ship" | "review";
type Actor = "owner" | "customer" | "payment_verifier" | "system";
type Evidence = "complete_offer" | "archived_file" | "technical_review" | "legal_delivery_terms" | "owned_inquiry"
  | "exact_offer_version" | "confirmed_address" | "consent" | "offer_unexpired" | "offer_expired"
  | "explicit_request" | "accepted_version" | "signed_payment" | "exact_amount_currency" | "unique_payment"
  | "payment_confirmed" | "exact_file_hash" | "manufacturing_method" | "current_inspection"
  | "manufacturing_acceptance" | "quality_evidence" | "shipment_evidence" | "accepted_address" | "reason_recorded";
type Rule = { from: ProductionState[]; to: ProductionState; actors: Actor[]; evidence: Evidence[] };
const rules: Record<ProductionAction, Rule> = {
  offer: { from: ["inquiry"], to: "offered", actors: ["owner"], evidence: ["complete_offer", "archived_file", "technical_review", "legal_delivery_terms"] },
  accept: { from: ["offered"], to: "accepted", actors: ["customer"], evidence: ["owned_inquiry", "exact_offer_version", "confirmed_address", "consent", "offer_unexpired"] },
  expire: { from: ["offered"], to: "expired", actors: ["system"], evidence: ["offer_expired"] },
  withdraw: { from: ["offered"], to: "withdrawn", actors: ["owner"], evidence: ["reason_recorded"] },
  checkout: { from: ["accepted"], to: "payment_pending", actors: ["customer"], evidence: ["owned_inquiry", "explicit_request", "accepted_version"] },
  confirm_payment: { from: ["payment_pending"], to: "paid", actors: ["payment_verifier"], evidence: ["signed_payment", "exact_amount_currency", "unique_payment", "accepted_version"] },
  release: { from: ["paid"], to: "released", actors: ["owner"], evidence: ["explicit_request", "payment_confirmed", "exact_file_hash", "manufacturing_method", "current_inspection"] },
  start: { from: ["released"], to: "production", actors: ["owner"], evidence: ["manufacturing_acceptance"] },
  pass_quality: { from: ["production", "rework"], to: "quality_passed", actors: ["owner"], evidence: ["quality_evidence"] },
  require_rework: { from: ["production", "rework"], to: "rework", actors: ["owner"], evidence: ["quality_evidence"] },
  ship: { from: ["quality_passed"], to: "shipped", actors: ["owner"], evidence: ["shipment_evidence", "accepted_address"] },
  review: { from: ["inquiry", "offered", "accepted", "payment_pending", "paid", "released", "production", "quality_passed", "rework", "shipped", "expired", "withdrawn"],
    to: "manual_review", actors: ["owner", "payment_verifier", "system"], evidence: ["reason_recorded"] },
};

export function proposedProductionTransition(input: { state: ProductionState; action: ProductionAction; actor: Actor;
  expectedVersion: number; currentVersion: number; evidence: readonly Evidence[] }) {
  if (!Number.isSafeInteger(input.currentVersion) || input.currentVersion < 1 || input.currentVersion >= Number.MAX_SAFE_INTEGER
    || input.expectedVersion !== input.currentVersion) return { ok: false, code: "version_conflict" } as const;
  if (!Object.hasOwn(rules, input.action)) return { ok: false, code: "state_conflict" } as const;
  const rule = rules[input.action];
  if (!rule.from.includes(input.state)) return { ok: false, code: "state_conflict" } as const;
  if (!rule.actors.includes(input.actor)) return { ok: false, code: "forbidden" } as const;
  const missing = rule.evidence.filter(item => !input.evidence.includes(item));
  if (missing.length) return { ok: false, code: "evidence_incomplete", missing } as const;
  return { ok: true, state: rule.to, version: input.currentVersion + 1, requiresAtomicAudit: true } as const;
}

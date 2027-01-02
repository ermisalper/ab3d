import type { CappatexDesignProduct } from "../cappatex-design-catalog";
import { productHasOrderOption } from "./order-options";

/**
 * UI-only grouping and status of the products the server design catalogue delivers.
 * Nothing here adds a product, variant, price or approval: a group exists only when
 * the server returned at least one product for it.
 */
export type ProductGroup = { id: string; label: string };
export type ProductStatus = { viewable: boolean; designable: boolean; orderable: boolean };

const GROUPS: Array<ProductGroup & { match: (product: Pick<CappatexDesignProduct, "kind" | "name">) => boolean }> = [
  // Gildan 2400 is registered with kind "tshirt"; its name identifies the long sleeves.
  { id: "longsleeve", label: "Langarmshirts", match: product => /langarm/i.test(product.name) },
  { id: "tshirt", label: "T-Shirts", match: product => product.kind === "tshirt" },
  { id: "tanktop", label: "Tanktops", match: product => product.kind === "tanktop" },
  { id: "hoodie", label: "Hoodies", match: product => product.kind === "hoodie" },
  { id: "sweatshirt", label: "Pullover", match: product => product.kind === "sweatshirt" },
  { id: "poster", label: "Poster", match: product => product.kind === "accessory" && /poster/i.test(product.name) },
  // Prepared for the candidates (wrap-around mug, phone case with camera cut-out). A group only appears once the
  // server delivers such a product with its own measured preview; nothing here makes one designable.
  { id: "mug", label: "Tassen", match: product => product.kind === "accessory" && /tassen?\b|\bmugs?\b/i.test(product.name) },
  { id: "phonecase", label: "Handyhüllen", match: product => product.kind === "accessory" && /(hülle|phone case|tough case)/i.test(product.name) },
  { id: "accessory", label: "Accessoires", match: product => product.kind === "accessory" },
];

export function productGroup(product: Pick<CappatexDesignProduct, "kind" | "name">): ProductGroup {
  const group = GROUPS.find(item => item.match(product));
  return group ? { id: group.id, label: group.label } : { id: `kind-${product.kind}`, label: "Weitere Produkte" };
}

/** Groups in a stable order, each with the number of delivered products. */
export function deliveredGroups(products: Array<Pick<CappatexDesignProduct, "kind" | "name">>) {
  const counts = new Map<string, ProductGroup & { count: number }>();
  for (const product of products) {
    const group = productGroup(product);
    const current = counts.get(group.id);
    counts.set(group.id, { ...group, count: (current?.count || 0) + 1 });
  }
  const order = GROUPS.map(group => group.id);
  return [...counts.values()].sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99));
}

/**
 * «ansehbar», «gestaltbar», «bestellbar» strictly from the server response. «Bestellbar» needs an available variant,
 * the product's purchaseReady and `orderingOpen` (the catalogue's checkoutEnabled in an older answer, the product's own
 * label from catalogLabels otherwise). It only labels the product; whether a checkout opens is decided by the
 * server-checked preparation, never by this status.
 */
export function designProductStatus(product: Pick<CappatexDesignProduct, "purchaseReady" | "variants">, orderingOpen: boolean): ProductStatus {
  const designable = product.variants.some(variant => variant.available === true);
  return { viewable: true, designable, orderable: designable && product.purchaseReady === true && orderingOpen === true };
}

/** What the product step says about the catalogue as a whole; "unavailable" (no readable answer) is decided before. */
export type CatalogView = "empty" | "design-only" | "orderable";
export type CatalogLabels = { contract: "current" | "legacy" | "invalid"; view: CatalogView; orderable: string[] };
// catalogState on the wire for each state of the step.
const CATALOG_STATES: Record<CatalogView, string> = { empty: "empty", "design-only": "design_only", orderable: "orderable" };
type LabelledProduct = Pick<CappatexDesignProduct, "id" | "purchaseReady" | "variants"> & { orderable?: unknown };

/**
 * Ordering labels of a readable catalogue answer (HTTP 200 with a product list): the products labelled «Bestellbar»
 * and the state of the product step. Labels only, never a checkout path or a purchase approval.
 * - Current contract: `catalogState` (empty | design_only | orderable) and a boolean `orderable` on every product,
 *   consistent with each other, with `checkoutEnabled` (at least one product orderable) and, for an orderable product,
 *   with its purchaseReady, an available variant and at least one confirmed order option. Each product keeps its own label; one orderable product makes
 *   the step «orderable», also in a mixed list.
 * - Older complete answer without both new fields: the previous rule (available variant, purchaseReady and
 *   checkoutEnabled per product; the step only counts as orderable when every product is).
 * - Anything partial, invalid or contradictory: no product and no step is labelled orderable.
 */
export function catalogLabels(answer: { products: LabelledProduct[]; catalogState?: unknown; checkoutEnabled?: unknown }): CatalogLabels {
  const { products } = answer;
  const locked: CatalogLabels = { contract: "invalid", view: products.length ? "design-only" : "empty", orderable: [] };
  if (new Set(products.map(product => product.id)).size !== products.length) return locked;
  if (!Object.hasOwn(answer, "catalogState") && !products.some(product => Object.hasOwn(product, "orderable"))) {
    const orderable = products.filter(product => designProductStatus(product, answer.checkoutEnabled === true).orderable).map(product => product.id);
    return { contract: "legacy", orderable, view: !products.length ? "empty" : orderable.length === products.length ? "orderable" : "design-only" };
  }
  if (products.some(product => typeof product.orderable !== "boolean")) return locked;
  const orderable = products.filter(product => product.orderable === true);
  const view: CatalogView = !products.length ? "empty" : orderable.length ? "orderable" : "design-only";
  // catalogState names the same state, checkoutEnabled is exactly its alias, and an orderable product is purchaseReady
  // with an available variant and a confirmed order option (country, quantity, sides). A product with such an option but
  // without the label, or the other way round, is contradictory like anything else.
  if (answer.catalogState !== CATALOG_STATES[view] || answer.checkoutEnabled !== orderable.length > 0
    || orderable.some(product => !designProductStatus(product, true).orderable)
    || products.some(product => product.orderable !== productHasOrderOption(product))) return locked;
  return { contract: "current", view, orderable: orderable.map(product => product.id) };
}

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"];

/** Short factual summary of the delivered, available variants. */
export function variantSummary(product: Pick<CappatexDesignProduct, "variants" | "optionLabel">) {
  const available = product.variants.filter(variant => variant.available === true);
  const options = [...new Set(available.map(variant => variant.color))];
  const sizes = [...new Set(available.map(variant => variant.size))]
    .sort((a, b) => (SIZE_ORDER.indexOf(a) + 1 || 99) - (SIZE_ORDER.indexOf(b) + 1 || 99));
  const garmentSizes = sizes.length > 1 && sizes.every(size => SIZE_ORDER.includes(size));
  const optionName = product.optionLabel === "Papier" ? (options.length === 1 ? "Papier" : "Papiere")
    : product.optionLabel === "Oberfläche" ? (options.length === 1 ? "Oberfläche" : "Oberflächen")
    : options.length === 1 ? "Farbe" : "Farben";
  const sides = available.some(variant => variant.back) ? "Vorder- & Rückseite" : "Vorderseite";
  return { options, sizes, sides,
    text: [`${options.length} ${optionName}`, garmentSizes ? `${sizes[0]}–${sizes.at(-1)}` : `${sizes.length} ${sizes.length === 1 ? "Format" : "Formate"}`, sides].join(" · ") };
}

import type { ShopifyCatalogProduct, ShopifyCatalogVariant, ShopifyCollectionCatalog } from "../shopify-catalog";

/**
 * Fertige CAPPATEX-Artikel für die eigene Produktseite.
 * Kundinnen und Kunden bleiben im CAPPATEX-Frontend; es gibt keinen Link in den Shopify-Onlineshop.
 * Alle Werte (Optionen, Preise, Verfügbarkeit) kommen unverändert aus dem Shopify-Katalog.
 */

/** Interner Pfad der Produktseite. Auf einer eigenen CAPPATEX-Domain entfällt `/cappatex` (app/brand-routing.ts). */
export function finishedProductPath(handle: string) {
  return `/cappatex/kollektion/${encodeURIComponent(handle)}`;
}

/**
 * Blanko-Produkte für „Selbst gestalten“ stehen in Shopify teilweise auch in der Sammlung `cappatex`.
 * Sie sind keine fertigen Artikel und erscheinen deshalb nie in der fertigen Kollektion,
 * auch nicht, wenn sie in Shopify aktiv geschaltet werden.
 */
export function finishedCappatexProducts(finished: ShopifyCollectionCatalog | null, blanks: ShopifyCollectionCatalog | null) {
  const blankHandles = new Set((blanks?.products || []).map(product => product.handle));
  return (finished?.products || []).filter(product => !blankHandles.has(product.handle));
}

const OPTION_LABELS: Array<[RegExp, string]> = [
  [/^(gr[oö]sse|größe|size)$/i, "Grösse"],
  [/^(farbe|color|colour)$/i, "Farbe"],
  [/^(paper|papier)$/i, "Papier"],
  [/^(surface|oberfläche|oberflaeche)$/i, "Oberfläche"],
];

/** Deutsche Beschriftung bekannter Shopify-Optionen; unbekannte Namen bleiben unverändert. */
export function optionLabel(name: string) {
  return OPTION_LABELS.find(([pattern]) => pattern.test(name.trim()))?.[1] || name;
}

export type FinishedProductOption = { name: string; label: string; values: string[] };

/**
 * Alle Optionen eines Produkts in Shopify-Reihenfolge – nicht nur Grösse und Farbe.
 * Sonst gingen z. B. „Surface“ (Handyhülle) oder „Paper“ (Poster) verloren und zwei Varianten
 * wären für Kundinnen und Kunden nicht unterscheidbar.
 */
export function productOptions(product: Pick<ShopifyCatalogProduct, "variants">): FinishedProductOption[] {
  const options = new Map<string, string[]>();
  for (const variant of product.variants) {
    for (const option of variant.selectedOptions) {
      const values = options.get(option.name) || [];
      if (!values.includes(option.value)) values.push(option.value);
      options.set(option.name, values);
    }
  }
  return [...options].map(([name, values]) => ({ name, label: optionLabel(name), values }));
}

export type OptionSelection = Record<string, string>;

/** Exakt passende Variante; nie eine „ähnliche“ Variante als Ersatz. */
export function variantForSelection(product: Pick<ShopifyCatalogProduct, "variants">, selection: OptionSelection): ShopifyCatalogVariant | null {
  return product.variants.find(variant => variant.selectedOptions.length > 0
    && variant.selectedOptions.every(option => selection[option.name] === option.value)) || null;
}

/** Startauswahl: erste verfügbare Variante, sonst die erste Variante. */
export function defaultOptionSelection(product: Pick<ShopifyCatalogProduct, "variants">): OptionSelection {
  const variant = product.variants.find(entry => entry.available) || product.variants[0];
  return Object.fromEntries((variant?.selectedOptions || []).map(option => [option.name, option.value]));
}

/**
 * Wechselt eine Option. Gibt es die neue Kombination nicht, wird die erste vorhandene Variante
 * mit dem neuen Wert gewählt (bevorzugt verfügbar), damit nie eine nicht existierende Kombination angezeigt wird.
 */
export function selectOption(product: Pick<ShopifyCatalogProduct, "variants">, selection: OptionSelection, name: string, value: string): OptionSelection {
  const next = { ...selection, [name]: value };
  if (variantForSelection(product, next)) return next;
  const candidates = product.variants.filter(variant => variant.selectedOptions.some(option => option.name === name && option.value === value));
  const fallback = candidates.find(variant => variant.available) || candidates[0];
  return fallback ? Object.fromEntries(fallback.selectedOptions.map(option => [option.name, option.value])) : selection;
}

/** Wert ist mit den übrigen gewählten Optionen als Variante vorhanden. */
export function optionValueExists(product: Pick<ShopifyCatalogProduct, "variants">, selection: OptionSelection, name: string, value: string) {
  return Boolean(variantForSelection(product, { ...selection, [name]: value }));
}

/** „ab“ nur, wenn die Varianten wirklich unterschiedlich kosten. */
export function hasPriceRange(product: Pick<ShopifyCatalogProduct, "variants">) {
  return new Set(product.variants.map(variant => variant.priceAmount)).size > 1;
}

export function formatProductPrice(amount: number, currency: string) {
  return new Intl.NumberFormat("de-CH", { style: "currency", currency }).format(amount);
}

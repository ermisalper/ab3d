/**
 * Sortiment zum Verkaufsstart (Entscheid des Betreibers vom 31.12.2026): nur das T-Shirt. Fertige Artikel und die übrigen
 * Studio-Produkte werden nicht gezeigt, bleiben aber im Code, in Shopify und in den Serverdaten unverändert.
 * `CAPPATEX_FULL_RANGE_ENABLED=true` zeigt wieder alles. Reine Anzeige: Ob etwas bestellbar ist, entscheidet nur der Server.
 */
export const START_PRODUCT_IDS: readonly string[] = ["gildan-64000-opt-front"];

export function startRangeOnly(value: string | undefined = process.env.CAPPATEX_FULL_RANGE_ENABLED): boolean {
  return value !== "true";
}

type ShownLabels = { view: "empty" | "design-only" | "orderable"; orderable: string[] };

/** Produkte und Kennzeichnung für die Anzeige. Die Serverantwort wird vorher vollständig geprüft und hier nur gekürzt. */
export function shownRange<T extends { id: string }, L extends ShownLabels>(products: T[], labels: L, startRange: boolean): { products: T[]; labels: L } {
  if (!startRange) return { products, labels };
  const shown = products.filter(product => START_PRODUCT_IDS.includes(product.id));
  const orderable = labels.orderable.filter(id => shown.some(product => product.id === id));
  return { products: shown, labels: { ...labels, orderable, view: !shown.length ? "empty" : orderable.length ? "orderable" : "design-only" } };
}

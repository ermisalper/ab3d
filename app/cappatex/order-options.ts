import type { CappatexDesignProduct } from "../cappatex-design-catalog";

/**
 * What the studio may show as orderable, only from the variant's server-confirmed `orderOptions`
 * (country, quantity and complete side sets). Display only: saving, price and checkout are checked again on the server.
 */
export type OrderSide = "front" | "back";
export type OrderOption = { country: "CH" | "LI"; quantity: number; sideSets: OrderSide[][] };
export type OrderCountry = OrderOption["country"];
export const COUNTRY_NAMES: Record<OrderCountry, string> = { CH: "Schweiz", LI: "Liechtenstein" };

const setKey = (sides: readonly string[]) => [...sides].sort().join("+");

/** The confirmed options of a variant. Missing, empty or unreadable means none, so nothing can be ordered. */
export function confirmedOrderOptions(variant: { available?: unknown; orderOptions?: unknown } | undefined): OrderOption[] {
  const options = variant?.available === true ? variant.orderOptions : null;
  if (!Array.isArray(options)) return [];
  const seen = new Set<string>();
  const valid = options.every(option => {
    if (!option || !["CH", "LI"].includes(option.country) || !Number.isInteger(option.quantity) || option.quantity < 1 || option.quantity > 5
      || !Array.isArray(option.sideSets) || !option.sideSets.length) return false;
    const key = `${option.country}:${option.quantity}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return option.sideSets.every((set: unknown) => Array.isArray(set) && set.length > 0 && new Set(set).size === set.length
      && set.every(side => side === "front" || side === "back"));
  });
  return valid ? options as OrderOption[] : [];
}

export const productHasOrderOption = (product: Pick<CappatexDesignProduct, "variants">) =>
  product.variants.some(variant => confirmedOrderOptions(variant).length > 0);

const quantitiesFor = (options: OrderOption[], country: OrderCountry) =>
  options.filter(option => option.country === country).map(option => option.quantity).sort((a, b) => a - b);
const list = (values: Array<string | number>) => values.length < 2 ? String(values[0] ?? "")
  : `${values.slice(0, -1).join(", ")} oder ${values.at(-1)}`;
const sideText = (set: OrderSide[]) => set.length === 2 ? "Vorder- und Rückseite zusammen" : set[0] === "back" ? "nur Rückseite" : "nur Vorderseite";

export type OrderChoice = {
  state: "locked" | "amount" | "sides" | "orderable"; text: string;
  /** Choices of the two fields. An unconfirmed current value stays listed and marked; it is never replaced silently. */
  countries: Array<{ value: OrderCountry; confirmed: boolean }>;
  quantities: Array<{ value: number; confirmed: boolean }>;
};

export function orderChoice(options: OrderOption[], country: OrderCountry, quantity: number, sides: OrderSide[]): OrderChoice {
  if (!options.length) return { state: "locked",
    text: "Noch nicht bestellbar. Du kannst weiter gestalten und deinen Entwurf behalten. Menge und Lieferland sind nur vorgemerkt.",
    // Only Switzerland is offered; an older draft for Liechtenstein keeps its value.
    countries: [...new Set<OrderCountry>(["CH", country])].map(value => ({ value, confirmed: true })),
    quantities: [1, 2, 3, 4, 5].map(value => ({ value, confirmed: true })) };
  const confirmedCountries = new Set(options.map(option => option.country)), confirmed = quantitiesFor(options, country);
  const fields = {
    countries: (["CH", "LI"] as const).filter(value => confirmedCountries.has(value) || value === country)
      .map(value => ({ value, confirmed: confirmedCountries.has(value) })),
    quantities: [...new Set([...confirmed, quantity])].sort((a, b) => a - b).map(value => ({ value, confirmed: confirmed.includes(value) })),
  };
  const option = options.find(item => item.country === country && item.quantity === quantity);
  if (!option) return { ...fields, state: "amount", text: `Diese Auswahl ist nicht bestellbar. Bestellbar: ${[...confirmedCountries]
    .map(value => `${COUNTRY_NAMES[value]} mit ${list(quantitiesFor(options, value))} Stück`).join("; ")}. Deine Gestaltung bleibt erhalten.` };
  const allowed = list(option.sideSets.map(sideText));
  if (sides.length && !option.sideSets.some(set => setKey(set) === setKey(sides))) return { ...fields, state: "sides",
    text: `Mit diesen Druckseiten nicht bestellbar. Bestellbar: ${allowed}. Deine Gestaltung bleibt erhalten.` };
  return { ...fields, state: "orderable",
    text: `Bestellbar: ${quantity} Stück, Lieferland ${COUNTRY_NAMES[country]}, ${sides.length ? sideText(sides) : allowed}. Speichere zuerst deine Druckseiten. Im gespeicherten Stand prüfst du Preis und Bestellung.` };
}

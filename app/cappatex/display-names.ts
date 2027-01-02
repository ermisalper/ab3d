/**
 * What customers read instead of the registered product data. Display only: profile names, Shopify values, saved states
 * and every request keep the original wording. The maker and model of the blank garment ("Gildan 64000") are internal.
 */
const BLANK_MAKER = /^(?:Gildan|B&C|Bella\+Canvas)\b/i;
const COLORS: Record<string, string> = { White: "Weiss", Black: "Schwarz", Matte: "Matt", Glossy: "Glänzend" };

export function customerProductName(name: string): string {
  const [first, ...rest] = name.split(" · ");
  return rest.length && BLANK_MAKER.test(first) ? rest.join(" · ") : name;
}

export const customerColor = (color: string): string => Object.hasOwn(COLORS, color) ? COLORS[color] : color;

/** Product types come from Shopify in English. An unknown type is shown as it is stored. */
const TYPES: Record<string, string> = { "Phone Case": "Handyhülle", Hats: "Cap" };
export const customerProductType = (type: string): string => Object.hasOwn(TYPES, type) ? TYPES[type] : type;

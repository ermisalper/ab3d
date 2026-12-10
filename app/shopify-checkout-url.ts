// Shared URL checks, usable in the browser without access to server configuration.
const DNS_NAME = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export function isShopifyCheckoutHostname(value: unknown): value is string {
  return typeof value === "string" && value.length <= 253 && DNS_NAME.test(value);
}

export function validatedShopifyCheckoutUrl(value: unknown, allowedHosts: readonly string[]): string | null {
  if (typeof value !== "string" || value.length > 2048 || /[\\\s\u0000-\u001f\u007f#]/u.test(value)) return null;
  // Validate the raw authority before URL normalization can remove an explicit :443.
  const authority = /^https:\/\/([a-z0-9.-]+)(?=\/|\?|$)/i.exec(value)?.[1]?.toLowerCase();
  if (!isShopifyCheckoutHostname(authority) || !allowedHosts.includes(authority)) return null;
  try {
    const url = new URL(value);
    if (url.hostname !== authority || !/^\/(?:cart|checkouts)(?:\/|$)/.test(url.pathname)) return null;
    return url.href;
  } catch {
    return null;
  }
}

import type { BrandId } from "./brand";

/**
 * Favicons inline as data URIs (Codex-Antwort 08.12., Punkt 3; CSP F11).
 * vinext resolves relative icon paths against `metadataBase` and writes an absolute brand-origin URL; on any other host
 * (preview, staging, later `/konto` on the CAPPATEX domain) that is a foreign origin and an enforced CSP would block it.
 * A data URI has no host and is covered by `img-src data:`. Same bytes as `public/favicon.svg` and
 * `public/cappatex/favicon.svg` – a test keeps them identical; the files stay for direct requests and schema.org.
 */
const ICON_SVG: Record<BrandId, string> = {
  ab3d: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#141619"/><g fill="none" stroke="#F5F5F2" stroke-linejoin="round"><path d="M16 6.5 25 11.5v9L16 25.5 7 20.5v-9z" stroke-width="1.8"/><path d="M7 11.5l9 5 9-5M16 16.5v9" stroke-width="1.8"/><path d="M16 19.5l9-5M16 22.5l9-5" stroke-width="1.2" stroke-linecap="round" opacity=".7"/></g><circle cx="26" cy="6" r="2.5" fill="#E1251B"/></svg>`,
  cappatex: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0B0B0C"/><path d="M7 8h7M7 8v7M25 24h-7M25 24v-7" stroke="#2F4BFF" stroke-width="2.6" stroke-linecap="square"/><path d="M19.6 12.2a5 5 0 1 0 0 7.6" fill="none" stroke="#F1EEE8" stroke-width="2.6" stroke-linecap="square"/></svg>
`,
};

export function brandIconDataUri(brand: BrandId): string {
  return `data:image/svg+xml,${encodeURIComponent(ICON_SVG[brand])}`;
}

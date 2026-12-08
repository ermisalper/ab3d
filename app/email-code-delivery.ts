import { legalLinks } from "./legal-links";

/** Optional, unconfigured adapter. No import-time network or account creation. */
export function emailDeliveryConfig(brand: "ab3d" | "cappatex") {
  if (process.env.EMAIL_CODE_PROVIDER_APPROVED !== "true" || process.env.EMAIL_CODE_MAIL_PROVIDER !== "brevo") throw new Error("login_unavailable");
  const key = process.env.BREVO_LOGIN_API_KEY || "";
  const sender = process.env[brand === "ab3d" ? "AB3D_LOGIN_FROM_EMAIL" : "CAPPATEX_LOGIN_FROM_EMAIL"] || "";
  if (!key || /[\u0000-\u0020\u007f]/.test(key) || !/^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(sender)
    || /@(gmail|yahoo|icloud|outlook|hotmail)\./i.test(sender)) throw new Error("login_unavailable");
  return { key, sender, name: brand === "ab3d" ? "AB3D Swiss" : "CAPPATEX", links: legalLinks(brand) };
}
export async function deliverEmailCode(config: ReturnType<typeof emailDeliveryConfig>, email: string, code: string) {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(15_000),
    headers: { "Content-Type": "application/json", Accept: "application/json", "api-key": config.key },
    body: JSON.stringify({ sender: { email: config.sender, name: config.name }, to: [{ email }],
      subject: `Dein Anmeldecode für ${config.name}`, textContent: `Dein Anmeldecode: ${code}\n\nEr ist zehn Minuten gültig. Gib ihn nur auf der Website ein, auf der du die Anmeldung begonnen hast.\nWenn du keine Anmeldung angefordert hast, ignoriere diese Nachricht.\n\nDatenschutz: ${config.links.privacy}\nImpressum: ${config.links.imprint}` }),
  });
  if (response.status !== 201 || !response.body) throw new Error("login_unavailable");
  const reader = response.body.getReader(), parts = []; let size = 0;
  try {
    while (true) { const part = await reader.read(); if (part.done) break;
      size += part.value.byteLength; if (size > 8192) { await reader.cancel(); throw new Error("login_unavailable"); } parts.push(part.value); }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const part of parts) { bytes.set(part, offset); offset += part.byteLength; }
  const receipt = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  if (!receipt || typeof receipt.messageId !== "string" || !receipt.messageId.trim() || receipt.messageId.length > 500) throw new Error("login_unavailable");
  // Receipt confirms provider handoff, not delivery to the recipient's inbox.
}

import type { BrandId } from "./brand";

/**
 * Single place for customer sign-in links in the UI.
 *
 * Until the e-mail code login (X-07, ChatGPT/Codex) is live and approved, all links keep pointing
 * to the existing ChatGPT sign-in. Switching EMAIL_CODE_LOGIN_LIVE to true only changes where the
 * links point (to /anmelden or /cappatex/anmelden); it does not change any authentication logic.
 */
export const EMAIL_CODE_LOGIN_LIVE = false;

export const LEGACY_SIGN_IN_PATH = "/signin-with-chatgpt";

/**
 * - platform: the existing Sites deployment, unchanged (see EMAIL_CODE_LOGIN_LIVE).
 * - email-code: separate CAPPATEX host with a configured e-mail code login; only /cappatex/anmelden.
 * - off: separate host without a usable login; the interface offers no sign-in at all.
 */
export type SignInMode = "platform" | "email-code" | "off";

export function signInLink(mode: SignInMode, returnTo: string, brand?: BrandId): string | null {
  if (mode === "platform") return signInHref(returnTo, brand);
  // The separate host belongs to CAPPATEX: AB3D surfaces have no sign-in there.
  const cappatex = brand ? brand === "cappatex" : /^\/cappatex(?:[/?#]|$)/.test(returnTo);
  return mode === "email-code" && cappatex ? signInHref(returnTo, "cappatex", true) : null;
}

export function signInHref(returnTo: string, brand?: BrandId, live = EMAIL_CODE_LOGIN_LIVE): string {
  const target = returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/konto";
  if (!live) return `${LEGACY_SIGN_IN_PATH}?return_to=${encodeURIComponent(target)}`;
  const cappatex = brand ? brand === "cappatex" : /^\/cappatex(?:[/?#]|$)/.test(target);
  const page = cappatex ? "/cappatex/anmelden" : "/anmelden";
  return `${page}?return_to=${encodeURIComponent(target)}`;
}

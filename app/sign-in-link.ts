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

export function signInHref(returnTo: string, brand?: BrandId, live = EMAIL_CODE_LOGIN_LIVE): string {
  const target = returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/konto";
  if (!live) return `${LEGACY_SIGN_IN_PATH}?return_to=${encodeURIComponent(target)}`;
  const cappatex = brand ? brand === "cappatex" : /^\/cappatex(?:[/?#]|$)/.test(target);
  const page = cappatex ? "/cappatex/anmelden" : "/anmelden";
  return `${page}?return_to=${encodeURIComponent(target)}`;
}

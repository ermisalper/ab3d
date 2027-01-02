/**
 * Browser side of the planned e-mail code login (handoff D.4, task X-07).
 *
 * This file only sends requests and maps answers to UI states. All security decisions –
 * code generation, expiry, attempts, rate limits, sessions, account matching – stay on the
 * server (ChatGPT/Codex). Endpoint names follow the proposal in docs/CODEX-BACKEND-LAUNCH-2026-12.md;
 * if Codex settles on different names, only this file changes.
 */
import type { BrandId } from "../brand";

export const AUTH_ENDPOINTS = { start: "/api/auth/start", verify: "/api/auth/verify", logout: "/api/auth/logout" } as const;
export const CODE_LENGTH = 6;

export type StartResult =
  | { kind: "sent"; challengeId: string; expiresInSeconds: number; resendAfterSeconds: number }
  | { kind: "invalid_email" }
  | { kind: "rate_limited"; retryAfterSeconds: number }
  | { kind: "unavailable" }
  | { kind: "error" };

export type VerifyResult =
  | { kind: "verified"; returnTo: string }
  | { kind: "invalid_code"; attemptsRemaining: number | null }
  | { kind: "expired" }
  | { kind: "too_many_attempts"; retryAfterSeconds: number }
  | { kind: "unavailable" }
  | { kind: "error" };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const normalizeEmailInput = (value: string) => value.trim();
export const looksLikeEmail = (value: string) => value.length <= 254 && EMAIL_PATTERN.test(normalizeEmailInput(value));
export const normalizeCodeInput = (value: string) => value.replace(/\D/g, "").slice(0, CODE_LENGTH);

/** Only same-site relative paths are accepted as return targets; anything else falls back. */
export function safeReturnTo(value: string | null | undefined, fallback: string): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  if (/[\u0000-\u001f]/.test(value)) return fallback;
  // Judge the resolved path ("/x/../api" is "/api"), and never return to a sign-in, sign-out or provider address.
  let path = "";
  try { const url = new URL(value, "https://return.invalid"); if (url.origin === "https://return.invalid") path = url.pathname; } catch { /* not a path */ }
  if (!path || path.startsWith("//") || /^\/(api|signout|callback|signin-with-chatgpt|signout-with-chatgpt|anmelden|cappatex\/anmelden)(\/|$)/.test(path)) return fallback;
  return value.slice(0, 512);
}

const seconds = (value: unknown, fallback: number) => typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.min(Math.ceil(value), 86_400) : fallback;
async function body(response: Response): Promise<Record<string, unknown>> {
  try { const data = await response.json(); return data && typeof data === "object" && !Array.isArray(data) ? data as Record<string, unknown> : {}; } catch { return {}; }
}
async function post(url: string, payload: unknown, signal?: AbortSignal) {
  return fetch(url, { method: "POST", credentials: "same-origin", cache: "no-store", signal,
    headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload) });
}
const unavailableStatus = (status: number) => status === 404 || status === 405 || status === 501 || status === 503;

export async function startEmailLogin(input: { email: string; returnTo: string; brand: BrandId }, signal?: AbortSignal): Promise<StartResult> {
  let response: Response;
  try { response = await post(AUTH_ENDPOINTS.start, { email: normalizeEmailInput(input.email), returnTo: input.returnTo, brand: input.brand }, signal); }
  catch { return { kind: "error" }; }
  const data = await body(response);
  if (response.ok && typeof data.challengeId === "string" && data.challengeId)
    return { kind: "sent", challengeId: data.challengeId, expiresInSeconds: seconds(data.expiresInSeconds, 600), resendAfterSeconds: seconds(data.resendAfterSeconds, 60) };
  if (data.error === "invalid_email") return { kind: "invalid_email" };
  if (response.status === 429 || data.error === "rate_limited") return { kind: "rate_limited", retryAfterSeconds: seconds(data.retryAfterSeconds, 60) };
  if (data.error === "login_unavailable" || unavailableStatus(response.status)) return { kind: "unavailable" };
  return { kind: "error" };
}

export async function verifyEmailCode(input: { challengeId: string; code: string }, fallbackReturnTo: string, signal?: AbortSignal): Promise<VerifyResult> {
  let response: Response;
  try { response = await post(AUTH_ENDPOINTS.verify, { challengeId: input.challengeId, code: normalizeCodeInput(input.code) }, signal); }
  catch { return { kind: "error" }; }
  const data = await body(response);
  if (response.ok && data.ok === true) return { kind: "verified", returnTo: safeReturnTo(typeof data.returnTo === "string" ? data.returnTo : null, fallbackReturnTo) };
  if (data.error === "invalid_code") return { kind: "invalid_code", attemptsRemaining: typeof data.attemptsRemaining === "number" ? Math.max(0, Math.floor(data.attemptsRemaining)) : null };
  if (data.error === "code_expired" || response.status === 410) return { kind: "expired" };
  if (data.error === "too_many_attempts" || response.status === 429) return { kind: "too_many_attempts", retryAfterSeconds: seconds(data.retryAfterSeconds, 300) };
  if (data.error === "login_unavailable" || unavailableStatus(response.status)) return { kind: "unavailable" };
  return { kind: "error" };
}

/** Ends an e-mail-code (or later Shopify) session (D.4: `POST /api/auth/logout {}` → 204). ChatGPT sessions keep their own sign-out link. */
export async function signOutCustomer(signal?: AbortSignal): Promise<boolean> {
  try { const response = await post(AUTH_ENDPOINTS.logout, {}, signal); return response.status === 204 || response.ok; }
  catch { return false; }
}

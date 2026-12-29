import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { brandIdForHost } from "./brand";
import { customerSessionConfig, safeAuthReturn, standaloneHost, CUSTOMER_SESSION_COOKIE } from "./customer-auth";
import { emailDeliveryConfig } from "./email-code-delivery";
import { signInHref } from "./sign-in-link";

export type ChatGPTUser = {
  displayName: string;
  email: string;
  fullName: string | null;
  provider?: "chatgpt" | "shopify" | "email-code";
};

const USER_EMAIL_HEADER = "oai-authenticated-user-email";
const USER_FULL_NAME_HEADER = "oai-authenticated-user-full-name";
const USER_FULL_NAME_ENCODING_HEADER =
  "oai-authenticated-user-full-name-encoding";
const PERCENT_ENCODED_UTF8 = "percent-encoded-utf-8";
const SIGN_IN_PATH = "/signin-with-chatgpt";
const SIGN_OUT_PATH = "/signout-with-chatgpt";
const CALLBACK_PATH = "/callback";
const CUSTOMER_PAGES = new Set(["/konto", "/sammlung", "/cappatex/konto", "/cappatex/sammlung", "/cappatex/gestaltungen"]);

export async function getChatGPTUser(): Promise<ChatGPTUser | null> {
  const requestHeaders = await headers();
  if (standaloneHost()) {
    if (process.env.CAPPATEX_HOST_MODE !== "cloudflare" || process.env.CUSTOMER_AUTH_ENABLED !== "true"
      || process.env.EMAIL_CODE_LOGIN_ENABLED !== "true" || requestHeaders.has(USER_EMAIL_HEADER)
      || !(requestHeaders.get("cookie") || "").includes(CUSTOMER_SESSION_COOKIE + "=")) return null;
    const { customerSessionUser } = await import("./customer-auth-runtime");
    const customer = await customerSessionUser(requestHeaders);
    return customer?.provider === "email-code" ? customer : null;
  }
  const email = requestHeaders.get(USER_EMAIL_HEADER);
  // Keep the established platform path unchanged while customer auth is off.
  // Lazy loading also keeps offline platform-only consumers independent of D1.
  if (process.env.CUSTOMER_AUTH_ENABLED === "true" && (requestHeaders.get("cookie") || "").includes("__Host-ab3d-customer=")) {
    const { customerSessionUser } = await import("./customer-auth-runtime");
    const customer = await customerSessionUser(requestHeaders);
    if (!customer || (email && email !== customer.email)) return null;
    return customer;
  }
  if (!email) return null;

  const encodedFullName = requestHeaders.get(USER_FULL_NAME_HEADER);
  const fullName =
    encodedFullName &&
    requestHeaders.get(USER_FULL_NAME_ENCODING_HEADER) === PERCENT_ENCODED_UTF8
      ? safeDecodeURIComponent(encodedFullName)
      : null;

  return {
    displayName: fullName ?? email,
    email,
    fullName,
  };
}

/** New provider-neutral entry point; the old export remains compatible for every existing route. */
export async function getCurrentUser() {
  const user = await getChatGPTUser();
  return user ? { ...user, provider: user.provider || "chatgpt" as const } : null;
}

export async function requireChatGPTUser(
  returnTo: string,
): Promise<ChatGPTUser> {
  const user = await getChatGPTUser();
  if (user) return user;

  if (process.env.CUSTOMER_LOGIN_REDIRECT_ENABLED === "true" && process.env.EMAIL_CODE_LOGIN_ENABLED === "true"
    && process.env.CUSTOMER_AUTH_ENABLED === "true") {
    const target = safeAuthReturn(returnTo);
    const { pathname } = new URL(target, "https://app.local");
    // New protected pages stay on platform sign-in until explicitly classified.
    if (CUSTOMER_PAGES.has(pathname) && (!standaloneHost() || pathname.startsWith("/cappatex/"))) {
      const host = (await headers()).get("host");
      const brand = pathname.startsWith("/cappatex/") || brandIdForHost(host) === "cappatex" ? "cappatex" : "ab3d";
      let customerLoginReady = false;
      try {
        if (!host || !/^[a-z0-9.-]+$/i.test(host)) throw new Error("login_unavailable");
        customerSessionConfig(`https://${host.toLowerCase()}`, process.env);
        emailDeliveryConfig(brand);
        customerLoginReady = true;
      } catch { /* Missing configuration keeps the platform sign-in path. */ }
      if (customerLoginReady) redirect(signInHref(target, brand, true));
    }
    if (!standaloneHost()) redirect(chatGPTSignInPath(target));
  }
  if (standaloneHost()) redirect("/cappatex");
  redirect(chatGPTSignInPath(returnTo));
}

export function chatGPTSignInPath(returnTo: string): string {
  // The login page hides its legacy option when no platform URL exists.
  if (standaloneHost()) return "";
  const safeReturnTo = safeRelativeReturnPath(returnTo);
  return `${SIGN_IN_PATH}?return_to=${encodeURIComponent(safeReturnTo)}`;
}

export function chatGPTSignOutPath(returnTo = "/"): string {
  if (standaloneHost()) return "/cappatex";
  const safeReturnTo = safeRelativeReturnPath(returnTo);
  return `${SIGN_OUT_PATH}?return_to=${encodeURIComponent(safeReturnTo)}`;
}

function safeRelativeReturnPath(value: string): string {
  if (!value.startsWith("/") || value.startsWith("//")) return "/";

  let url: URL;
  try {
    url = new URL(value, "https://app.local");
  } catch {
    return "/";
  }
  if (url.origin !== "https://app.local") return "/";
  if (isReservedAuthPath(url.pathname)) return "/";

  return `${url.pathname}${url.search}${url.hash}`;
}

function isReservedAuthPath(pathname: string): boolean {
  return (
    pathname === SIGN_IN_PATH ||
    pathname === SIGN_OUT_PATH ||
    pathname === CALLBACK_PATH
  );
}

function safeDecodeURIComponent(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

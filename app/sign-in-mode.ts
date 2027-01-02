import { customerSessionConfig, standaloneHost } from "./customer-auth";
import { emailDeliveryConfig } from "./email-code-delivery";
import type { SignInMode } from "./sign-in-link";

/**
 * Which sign-in the interface may offer on this host; server only, handed to client components by the root layout.
 * It only decides what is shown. Every session and every route stays with the server checks in chatgpt-auth.ts.
 * On a separate host an incomplete configuration means "off", so no page offers a sign-in that cannot work.
 */
export function signInMode(): SignInMode {
  if (!standaloneHost()) return "platform";
  if (process.env.CAPPATEX_HOST_MODE !== "cloudflare" || process.env.EMAIL_CODE_LOGIN_ENABLED !== "true") return "off";
  try {
    customerSessionConfig((process.env.CUSTOMER_AUTH_ALLOWED_ORIGINS || "").split(",")[0].trim(), process.env);
    emailDeliveryConfig("cappatex");
    return "email-code";
  } catch { return "off"; }
}

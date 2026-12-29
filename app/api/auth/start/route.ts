import { chatGPTSignInPath } from "../../../chatgpt-auth";
import { safeAuthReturn, standaloneHost } from "../../../customer-auth";
import { readRequestJson, isJsonObject } from "../../../request-json";
import { authReply, customerAuthError, startShopifyLogin } from "../../../customer-auth-runtime";
import { startEmailCode } from "../../../email-code-auth";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return authReply({ code: "invalid_origin", error: "Unzulässige Anfrage." }, 403);
  let body;
  try { body = await readRequestJson(request, 2000); }
  catch { return authReply({ code: "invalid_request", error: "Bitte prüfe deine Anmeldeanfrage." }, 400); }
  if (standaloneHost() && (process.env.CAPPATEX_HOST_MODE !== "cloudflare" || !isJsonObject(body)
    || body.brand !== "cappatex" || Object.hasOwn(body, "provider"))) return customerAuthError(new Error("provider_unavailable"));
  if (isJsonObject(body) && !Object.hasOwn(body, "provider")) return startEmailCode(request, body);
  if (!isJsonObject(body) || Object.keys(body).some(key => !["provider", "returnTo"].includes(key))
    || !["shopify", "chatgpt"].includes(body.provider as string) || typeof body.returnTo !== "string")
    return authReply({ code: "invalid_request", error: "Bitte prüfe deine Anmeldeanfrage." }, 400);
  if (body.provider === "chatgpt") return authReply({ redirectUrl: chatGPTSignInPath(safeAuthReturn(body.returnTo)) });
  try { return await startShopifyLogin(request, body.returnTo); }
  catch (error) { return customerAuthError(error); }
}

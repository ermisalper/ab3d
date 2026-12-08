import { readRequestJson, isJsonObject } from "../../../request-json";
import { emailCodeError, verifyEmailCode } from "../../../email-code-auth";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return emailCodeError("invalid_origin", 403);
  let body;
  try { body = await readRequestJson(request, 2000); } catch { return emailCodeError("invalid_code"); }
  if (!isJsonObject(body)) return emailCodeError("invalid_code");
  return verifyEmailCode(request, body);
}

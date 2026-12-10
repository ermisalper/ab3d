import { authReply, customerAuthError, logoutCustomer } from "../../../customer-auth-runtime";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return authReply({ code: "invalid_origin", error: "Unzulässige Anfrage." }, 403);
  try { return await logoutCustomer(request); }
  catch (error) { return customerAuthError(error); }
}

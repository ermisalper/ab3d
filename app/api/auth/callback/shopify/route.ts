import { completeShopifyLogin, customerAuthError } from "../../../../customer-auth-runtime";
import { standaloneHost } from "../../../../customer-auth";

export async function GET(request: Request) {
  if (standaloneHost()) return customerAuthError(new Error("provider_unavailable"));
  try { return await completeShopifyLogin(request); }
  catch (error) { return customerAuthError(error); }
}

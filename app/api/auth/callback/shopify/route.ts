import { completeShopifyLogin, customerAuthError } from "../../../../customer-auth-runtime";

export async function GET(request: Request) {
  try { return await completeShopifyLogin(request); }
  catch (error) { return customerAuthError(error); }
}

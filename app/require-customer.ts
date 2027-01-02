import { redirect } from "next/navigation";
import { getChatGPTUser, requireChatGPTUser, type ChatGPTUser } from "./chatgpt-auth";
import { standaloneHost } from "./customer-auth";
import { signInHref } from "./sign-in-link";

/**
 * Customer pages that need an account. On the separate CAPPATEX host a visitor without a session lands on the own
 * sign-in page, which also explains a sign-in that is still closed; everywhere else nothing changes.
 */
export async function requireCustomer(returnTo: string): Promise<ChatGPTUser> {
  if (!standaloneHost()) return requireChatGPTUser(returnTo);
  return await getChatGPTUser() ?? redirect(signInHref(returnTo, "cappatex", true));
}

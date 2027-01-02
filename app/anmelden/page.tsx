import { redirect } from "next/navigation";
import { standaloneHost } from "../customer-auth";
import LoginPage, { loginMetadata } from "../login/login-page";

export const dynamic = "force-dynamic";
export const metadata = loginMetadata("ab3d");

export default async function Ab3dLoginPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  // The separate host belongs to CAPPATEX and has one sign-in page. The return target is checked there.
  if (standaloneHost()) {
    const target = (await searchParams)?.return_to;
    redirect(`/cappatex/anmelden${typeof target === "string" ? `?return_to=${encodeURIComponent(target)}` : ""}`);
  }
  return <LoginPage brand="ab3d" searchParams={searchParams} />;
}

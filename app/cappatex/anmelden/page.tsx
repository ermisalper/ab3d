import LoginPage, { loginMetadata } from "../../login/login-page";

export const dynamic = "force-dynamic";
export const metadata = loginMetadata("cappatex");

export default function CappatexLoginPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  return <LoginPage brand="cappatex" searchParams={searchParams} />;
}

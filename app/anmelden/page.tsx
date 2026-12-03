import LoginPage, { loginMetadata } from "../login/login-page";

export const dynamic = "force-dynamic";
export const metadata = loginMetadata("ab3d");

export default function Ab3dLoginPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  return <LoginPage brand="ab3d" searchParams={searchParams} />;
}

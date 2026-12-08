import { getCurrentUser } from "../../../chatgpt-auth";

export async function GET() {
  const user = await getCurrentUser();
  return Response.json(user ? { signedIn: true, email: user.email, displayName: user.displayName, provider: user.provider }
    : { signedIn: false }, { headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}

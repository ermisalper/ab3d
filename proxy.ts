import { NextResponse, type NextRequest } from "next/server";
import { resolveBrandRouting } from "./app/brand-routing";

/**
 * Host-basierte Markentrennung (vorbereitet). Ohne eingetragene Domains in
 * `app/brand.ts` gibt diese Funktion jede Anfrage unverändert weiter.
 */
export default function proxy(request: NextRequest) {
  const decision = resolveBrandRouting(request.headers.get("host"), request.nextUrl.pathname, request.nextUrl.search);
  if (decision.type === "rewrite") {
    const url = request.nextUrl.clone();
    url.pathname = decision.pathname;
    return NextResponse.rewrite(url);
  }
  if (decision.type === "redirect") return NextResponse.redirect(decision.location, decision.status);
  return NextResponse.next();
}

export const config = {
  // Statische Dateien und API-Aufrufe brauchen keine Markenlogik.
  matcher: ["/((?!api/|_next/|assets/|fonts/|models/|products/|creations/|favicon\\.svg|og\\.png).*)"],
};

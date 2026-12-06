import type { Metadata } from "next";
import { headers } from "next/headers";
import { brandIdForHost } from "./brand";
import NotFoundView from "./not-found-view";

export const metadata: Metadata = { title: "Seite nicht gefunden", robots: { index: false, follow: true } };

/** Unknown addresses and notFound() get a branded page with ways back instead of a bare "Not Found". */
export default async function NotFound() {
  // On a later own domain the host decides the brand; on the shared address the path does (see NotFoundView).
  const hostBrand = brandIdForHost((await headers()).get("host"));
  return <NotFoundView hostBrand={hostBrand} />;
}

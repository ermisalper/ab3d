/**
 * Zentrale Markenkonfiguration für AB3D Swiss und CAPPATEX.
 *
 * Beide Websites laufen auf derselben Codebasis, Datenbank und Kontoinfrastruktur.
 * Für Kundinnen und Kunden treten sie als eigenständige Marken auf. Solange keine
 * eigenen Domains bestehen, wird die Marke über den Pfad bestimmt (`/cappatex…`).
 * Domains werden später ausschliesslich hier eingetragen – nicht erfinden.
 */
export type BrandId = "ab3d" | "cappatex";

export type Brand = {
  id: BrandId;
  name: string;
  /** Kurzer Markenclaim für Header/Meta. */
  claim: string;
  description: string;
  /** Startseite der Marke auf der bisherigen gemeinsamen Adresse. */
  homePath: string;
  favicon: string;
  ogImage: string;
  themeColor: string;
  /** Später bestätigte eigene Hostnamen, z. B. ["www.beispiel.ch"]. Leer = noch keine Domain. */
  hosts: readonly string[];
};

export const BRANDS: Record<BrandId, Brand> = {
  ab3d: {
    id: "ab3d",
    name: "AB3D Swiss",
    claim: "Deine Idee. Präzise gefertigt.",
    description: "Individuelle 3D-Objekte aus der Schweiz: im Shop auswählen oder mit KI selbst gestalten, technisch geprüft und auf Bestellung gefertigt.",
    homePath: "/",
    favicon: "/favicon.svg",
    ogImage: "/og.png",
    themeColor: "#141619",
    hosts: [],
  },
  cappatex: {
    id: "cappatex",
    name: "CAPPATEX",
    claim: "Your idea, worn.",
    description: "Gestalte dein eigenes Motiv mit KI oder eigenem Bild, platziere es auf T-Shirt, Tanktop, Langarmshirt oder Poster und bestelle dein Einzelstück.",
    homePath: "/cappatex",
    favicon: "/cappatex/favicon.svg",
    ogImage: "/cappatex/og.png",
    themeColor: "#0B0B0C",
    hosts: [],
  },
};

/** Marke anhand des Pfads auf der gemeinsamen Adresse. */
export function brandIdForPath(pathname: string): BrandId {
  return pathname === "/cappatex" || pathname.startsWith("/cappatex/") ? "cappatex" : "ab3d";
}

/** Marke anhand eines bestätigten Hostnamens; unbekannte Hosts bleiben bei der Pfadlogik. */
export function brandIdForHost(host: string | null | undefined): BrandId | null {
  if (!host) return null;
  const normalized = host.toLowerCase().replace(/:\d+$/, "");
  for (const brand of Object.values(BRANDS)) {
    if (brand.hosts.includes(normalized)) return brand.id;
  }
  return null;
}

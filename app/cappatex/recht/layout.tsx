import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Rechtscenter | CAPPATEX",
  description: "Rechtliche Informationen zu CAPPATEX: Impressum, Datenschutz, AGB, Versand, Rückgabe und Produktsicherheit.",
  robots: { index: true, follow: true },
};

export default function CappatexLegalLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

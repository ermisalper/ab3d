import type { BrandId } from "./brand";

/** AB3D Swiss: Grotesk-Wortmarke, „3D“ als Mono-Block, Würfel-Signet aus Druckschichten. */
function Ab3dLogo() {
  return (
    <span className="brand-logo brand-logo-ab3d">
      <svg className="brand-signet" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill="currentColor" />
        <path d="M16 6.5 25 11.5v9L16 25.5 7 20.5v-9z" fill="none" stroke="var(--brand-paper, #F5F5F2)" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M7 11.5l9 5 9-5M16 16.5v9" fill="none" stroke="var(--brand-paper, #F5F5F2)" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M16 19.5l9-5M16 22.5l9-5" fill="none" stroke="var(--brand-paper, #F5F5F2)" strokeWidth="1.2" strokeLinecap="round" opacity=".7" />
      </svg>
      <span className="brand-word">AB<b>3D</b></span>{" "}
      <small>Swiss</small>
    </span>
  );
}

/** CAPPATEX: kondensierte Versal-Wortmarke zwischen Druckrahmen-Klammern. */
function CappatexLogo() {
  return (
    <span className="brand-logo brand-logo-cappatex">
      <span className="brand-frame" aria-hidden="true">⌐</span>
      <span className="brand-word">CAPPATEX</span>
      <span className="brand-frame brand-frame-end" aria-hidden="true">¬</span>
    </span>
  );
}

export default function BrandLogo({ brand }: { brand: BrandId }) {
  return brand === "cappatex" ? <CappatexLogo /> : <Ab3dLogo />;
}

import type { BrandId } from "./brand";

/** AB3D Swiss: Grotesk-Wortmarke, „3D“ als Mono-Block, Schichtlinien-Signet. */
function Ab3dLogo() {
  return (
    <span className="brand-logo brand-logo-ab3d">
      <svg className="brand-signet" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill="currentColor" />
        <path d="M9 11h14M7 14.5h18M7 18h18M9 21.5h14" stroke="var(--brand-paper, #F5F5F2)" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className="brand-word">AB<b>3D</b></span>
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

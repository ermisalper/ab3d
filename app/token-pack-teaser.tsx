import Link from "next/link";
import { TOKEN_PACKS } from "./token-packs";
import { signInHref } from "./sign-in-link";
import { AB3D_SELF_SERVICE_OPEN } from "./ab3d-direct-inquiry";

export default function TokenPackTeaser({ signedIn }: { signedIn: boolean }) {
  return <div className="token-pack-teaser"><div><p className="eyebrow">Lieber ohne Abo?</p><h3>Tokens auch einzeln nachkaufen.</h3><p>{AB3D_SELF_SERVICE_OPEN ? "Einmalige Pakete für weitere Ideen." : "Einmalige Pakete für KI-Motive bei CAPPATEX."} Die Kaufverfügbarkeit siehst du in deinem Konto.</p></div>
    <ul>{TOKEN_PACKS.map(pack => <li key={pack.id}><strong>{pack.tokens} Tokens</strong><span>CHF {new Intl.NumberFormat("de-CH", { maximumFractionDigits: 2 }).format(pack.priceCents / 100)}</span></li>)}</ul>
    <Link className="button secondary" href={signedIn ? "/konto#tokens-kaufen" : signInHref("/konto#tokens-kaufen")}>Tokenpakete ansehen →</Link>
  </div>;
}

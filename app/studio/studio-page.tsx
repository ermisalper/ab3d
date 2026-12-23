"use client";

import AIDesignStudio from "../ai-design-studio";
import AssistantChat from "../assistant-chat";
import SiteHeader from "../site-header";
import { ShopFooter } from "../shop-sections";

/** Eigene Seite für das AB3D KI-3D-Studio; Logik und Schutzmechanismen bleiben in AIDesignStudio. */
export default function StudioPage({ user }: { user: { displayName: string } | null }) {
  return (
    <main id="main-content" className="ab-studio-page">
      <SiteHeader area="objects" userName={user?.displayName} />
      <header className="ab-page-intro">
        <p className="ab-kicker"><span>KI-3D-Studio</span>Idee → Plan → Anfrage</p>
        <h1>Gestalte dein eigenes Objekt.</h1>
        <p>Beschreibe deine Idee oder lade ein Foto hoch. Du planst dein Objekt Schritt für Schritt und fragst unverbindlich an. Wir prüfen deine Idee persönlich und nennen dir den Preis.</p>
      </header>
      <AIDesignStudio signedIn={Boolean(user)} />
      <ShopFooter />
      <AssistantChat signedIn={Boolean(user)} />
    </main>
  );
}

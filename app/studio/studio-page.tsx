"use client";

import { useEffect } from "react";
import AIDesignStudio from "../ai-design-studio";
import AssistantChat from "../assistant-chat";
import SiteHeader from "../site-header";
import { ShopFooter } from "../shop-sections";

/** Eigene Seite für das AB3D KI-3D-Studio; Logik und Schutzmechanismen bleiben in AIDesignStudio. */
export default function StudioPage({ user }: { user: { displayName: string } | null }) {
  useEffect(() => { void import("@google/model-viewer"); }, []);
  return (
    <main id="main-content" className="ab-studio-page">
      <SiteHeader area="objects" userName={user?.displayName} />
      <header className="ab-page-intro">
        <p className="ab-kicker"><span>KI-3D-Studio</span>Idee → Modell → Angebot</p>
        <h1>Gestalte dein eigenes Objekt.</h1>
        <p>Beschreibe deine Idee oder lade ein Foto hoch. Du siehst das Modell sofort in 3D, wählst Grösse und Material und erhältst nach unserer technischen Prüfung ein verbindliches Angebot.</p>
      </header>
      <AIDesignStudio signedIn={Boolean(user)} />
      <ShopFooter />
      <AssistantChat signedIn={Boolean(user)} />
    </main>
  );
}

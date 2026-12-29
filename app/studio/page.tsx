import type { Metadata } from "next";
import { getChatGPTUser } from "../chatgpt-auth";
import StudioPage from "./studio-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "3D-Studio – eigenes Objekt mit KI gestalten | AB3D Swiss",
  description: "Beschreibe deine Idee oder lade ein Foto hoch. Du planst dein Objekt Schritt für Schritt und fragst unverbindlich an. AB3D prüft deine Idee persönlich und nennt dir den Preis.",
};

export default async function Studio() {
  const user = await getChatGPTUser();
  return <StudioPage user={user ? { displayName: user.displayName } : null} />;
}

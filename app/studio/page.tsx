import type { Metadata } from "next";
import { getChatGPTUser } from "../chatgpt-auth";
import StudioPage from "./studio-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "3D-Studio – eigenes Objekt mit KI gestalten | AB3D Swiss",
  description: "Beschreibe deine Idee oder lade ein Foto hoch. Die KI erstellt ein 3D-Modell, du wählst Grösse und Material und erhältst nach technischer Prüfung ein Angebot.",
};

export default async function Studio() {
  const user = await getChatGPTUser();
  return <StudioPage user={user ? { displayName: user.displayName } : null} />;
}

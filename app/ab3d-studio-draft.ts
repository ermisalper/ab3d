/**
 * Studio-Angaben über die Anmeldung hinweg behalten. Die Anmeldung verlässt die Seite,
 * ohne diesen Entwurf wären Produkt, Idee und Antworten danach verloren.
 * Gespeichert wird nur im selben Browser-Tab und höchstens eine Stunde: keine Fotos,
 * keine Kontodaten und keine Entscheidung zur Galerie.
 */
export const STUDIO_DRAFT_KEY = "ab3d:studio-draft:v1";
export const STUDIO_DRAFT_MAX_AGE_MS = 60 * 60 * 1000;

export type StudioDraft = {
  templateId: string;
  mode: "text" | "image";
  idea: string;
  answers: Record<string, string>;
  planned: boolean;
  approved: boolean;
  generationMode: "fast" | "quality";
  imageStrategy: "accurate" | "creative";
  style: string;
  surface: string;
  colorMood: string;
  printReady: boolean;
};

export function serializeStudioDraft(draft: StudioDraft, now: number): string {
  return JSON.stringify({ version: 1, savedAt: now, draft });
}

const text = (value: unknown, max: number): value is string => typeof value === "string" && value.length <= max;

/** Verwirft alles, was abgelaufen, beschädigt oder unvollständig ist. */
export function parseStudioDraft(raw: string | null, now: number): StudioDraft | null {
  if (!raw || raw.length > 10_000) return null;
  let stored: { version?: unknown; savedAt?: unknown; draft?: Partial<Record<keyof StudioDraft, unknown>> | null } | null;
  try { stored = JSON.parse(raw); } catch { return null; }
  if (!stored || typeof stored !== "object" || stored.version !== 1 || typeof stored.savedAt !== "number") return null;
  if (!(now >= stored.savedAt && now - stored.savedAt <= STUDIO_DRAFT_MAX_AGE_MS)) return null;
  const draft = stored.draft;
  if (!draft || typeof draft !== "object" || !text(draft.templateId, 40) || !text(draft.idea, 240)
    || !text(draft.style, 40) || !text(draft.surface, 40) || !text(draft.colorMood, 40)
    || (draft.mode !== "text" && draft.mode !== "image")
    || (draft.generationMode !== "fast" && draft.generationMode !== "quality")
    || (draft.imageStrategy !== "accurate" && draft.imageStrategy !== "creative")
    || typeof draft.planned !== "boolean" || typeof draft.approved !== "boolean" || typeof draft.printReady !== "boolean"
    || !draft.answers || typeof draft.answers !== "object" || Array.isArray(draft.answers)) return null;
  const answers = Object.entries(draft.answers);
  if (answers.length > 20 || answers.some(([key, value]) => key.length > 60 || !text(value, 80))) return null;
  return { ...draft, answers: Object.fromEntries(answers) } as StudioDraft;
}

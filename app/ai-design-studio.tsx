"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { DesignPlan } from "./design-planner";
import ModelViewer from "./model-viewer";
import NewTabHint from "./new-tab-hint";
import { printReportVerified, type Printability } from "./meshy-policy";
import GalleryConsent from "./gallery-consent";
import { galleryChoiceValid, newGalleryDraft } from "./gallery-policy";
import { productionQuote } from "./production-quote";
import { productionInquiryDetails, type ProductionInquiryDetails } from "./production-inquiry-details";
import { useSignIn } from "./sign-in-context";
import { AB3D_SELF_SERVICE_OPEN, directInquiryOnly, directInquiryText } from "./ab3d-direct-inquiry";
import { contactEmailUrl, contactWhatsAppUrl } from "./contact-details";
import { parseStudioDraft, serializeStudioDraft, STUDIO_DRAFT_KEY } from "./ab3d-studio-draft";

type InputMode = "text" | "image";
type GenerationMode = "fast" | "quality";
type ImageStrategy = "accurate" | "creative";
type CreativeTemplateId = "chibi" | "vinyl" | "brick" | "keychain" | "magnet" | "keycap";
type CreativeTaskType = `creative-${CreativeTemplateId}-${"prototype" | "build"}`;
type TaskType = InputMode | "multi-image" | "image-transform" | CreativeTaskType | "resize" | "convert" | "print-analyze" | "print-repair";
type ModelTaskType = Exclude<TaskType, "image-transform" | "print-analyze" | `creative-${CreativeTemplateId}-prototype`>;
type GenerationState = "idle" | "uploading" | "transforming" | "generating" | "refining" | "resizing" | "analyzing" | "repairing" | "converting" | "complete" | "error";
type ModelUrls = { glb?: string; stl?: string; "3mf"?: string; obj?: string; fbx?: string; usdz?: string };
type MeshyTask = {
  id: string;
  status: "PENDING" | "IN_PROGRESS" | "SUCCEEDED" | "FAILED" | "CANCELED";
  progress?: number;
  model_urls?: ModelUrls;
  image_urls?: string[];
  candidate_ids?: string[];
  thumbnail_url?: string;
  task_error?: { message?: string };
  tokenBalance?: number;
  printability?: Printability | null;
  collectionSaved?: boolean;
};
type Template = {
  id: string;
  name: string;
  category: "Freier Start" | "Figuren" | "Personalisieren" | "Wohnen & Licht" | "Spiel & Hobby";
  description: string;
  prompt: string;
  mode: InputMode;
  complexity: number;
  image: string;
  examples: string[];
  inputHint: string;
  printRule: string;
  defaultHeight: number;
  minHeight: number;
  maxHeight: number;
  badge?: string;
  featured?: boolean;
};

const templates: Template[] = [
  { id: "free-design", name: "Eigene Idee", category: "Freier Start", description: "Beschreibe frei, was du bauen möchtest. Der Produktplaner erkennt die Funktion und stellt passende Rückfragen.", prompt: "A custom functional 3D-printable product based on the customer's freely described idea", mode: "text", complexity: 1.2, image: "/creation-templates.webp", examples: ["Ein Kopfhörerständer in Form eines Berges mit Kabelablage", "Eine Mondlampe auf einem organischen Holzast-Sockel", "Eine kleine Dose in Walform für Schmuck"], inputHint: "Schreibe deine Idee ganz normal – Produktkarten sind nur optionale Abkürzungen", printRule: "Aufbau, Teile, Wandstärken, Passungen und Nutzung werden vor der Generierung im Dialog geklärt.", defaultHeight: 20, minHeight: 5, maxHeight: 50, badge: "Frei", featured: true },
  { id: "chibi", name: "Chibi-Figur", category: "Figuren", description: "Dein Foto als freundliche Sammelfigur.", prompt: "Transform the person in the reference into an original charming chibi collectible with a recognisable face, enlarged head, simplified robust body and a joined round display base", mode: "image", complexity: 1.4, image: "/creations/chibi.webp", examples: ["Freundlicher Ausdruck", "Lieblingsoutfit übernehmen", "Mit rundem Namenssockel"], inputHint: "Ein klares Ganzkörperfoto einer Person", printRule: "Alle Körperteile verbunden, stabiler Sockel, keine dünnen Finger.", defaultHeight: 14, minHeight: 8, maxHeight: 28, badge: "Foto" },
  { id: "vinyl", name: "Vinyl-Figur", category: "Figuren", description: "Markante Sammlerfigur mit glatten Formen.", prompt: "Transform the person in the reference into an original premium vinyl-style collectible, recognisable hairstyle and outfit, clean simplified volumes, slightly oversized head and a stable integrated base", mode: "image", complexity: 1.45, image: "/creations/vinyl.webp", examples: ["Mit Sonnenbrille", "Eleganter Sammler-Look", "Outfit beibehalten"], inputHint: "Ein frontales Foto mit gut sichtbarem Gesicht", printRule: "Kompakte Volumen, verbundene Gliedmassen und sicherer Stand.", defaultHeight: 16, minHeight: 10, maxHeight: 32, badge: "Foto" },
  { id: "brick", name: "Brick-Figur", category: "Figuren", description: "Dein Look als originale Blockfigur.", prompt: "Create an original block-proportioned collectible inspired by the person in the reference, with recognisable face and clothing, simple non-branded toy geometry, connected limbs and a stable display base", mode: "image", complexity: 1.2, image: "/creations/brick.webp", examples: ["Als Abenteurer", "Mit Arbeitskleidung", "Lieblingsfarben nutzen"], inputHint: "Ein Ganzkörper- oder Porträtfoto einer Person", printRule: "Originale, markenfreie Form; kräftige Gelenke und flache Standfläche.", defaultHeight: 12, minHeight: 7, maxHeight: 24, badge: "Foto" },
  { id: "pet", name: "Haustier-Figur", category: "Figuren", description: "Dein Tier als ausdrucksstarke Miniatur.", prompt: "Transform the animal in the reference into a charming original collectible, preserve defining markings and expression, simplify fur into printable sculpted masses and join the pose to a stable oval base", mode: "image", complexity: 1.35, image: "/creations/pet.webp", examples: ["Fellzeichnung beibehalten", "Sitzende Pose", "Mit kleinem Namensschild"], inputHint: "Ein scharfes Foto, auf dem das Tier vollständig sichtbar ist", printRule: "Ohren, Schwanz und Beine werden robust mit Körper oder Sockel verbunden.", defaultHeight: 13, minHeight: 8, maxHeight: 26, badge: "Foto" },
  { id: "keychain", name: "3D-Schlüsselanhänger", category: "Personalisieren", description: "Dein Motiv als robustes Relief für unterwegs.", prompt: "Convert the main subject into a clean simplified bas-relief keychain medallion with a flat back, rounded safe edges, readable layered depth and a reinforced integrated 5 mm top loop", mode: "image", complexity: .75, image: "/creations/keychain.webp", examples: ["Haustier als Relief", "Porträt mit Initialen", "Bergmotiv in Schichten"], inputHint: "Ein kontrastreiches Foto mit einem klaren Hauptmotiv", printRule: "Flache Rückseite, Relief statt Vollfigur und verstärkte 5-mm-Öse.", defaultHeight: 6, minHeight: 4, maxHeight: 10, badge: "Foto" },
  { id: "magnet", name: "3D-Kühlschrankmagnet", category: "Personalisieren", description: "Foto oder Landschaft als plastisches Relief.", prompt: "Turn the reference into an artistic rectangular layered refrigerator magnet bas-relief, with a perfectly flat back, clear foreground and background depth separation, rounded frame and no fragile details", mode: "image", complexity: .7, image: "/creations/magnet.webp", examples: ["Berglandschaft als Relief", "Familienfoto vereinfachen", "Haustier im runden Rahmen"], inputHint: "Ein helles Foto mit klar erkennbarem Motiv", printRule: "Maximal 8 mm Relief, flache Magnetfläche und keine freistehenden Details.", defaultHeight: 7, minHeight: 5, maxHeight: 14, badge: "Foto" },
  { id: "lamp", name: "Skulpturale LED-Lampe", category: "Wohnen & Licht", description: "Deine Idee als sanft leuchtendes Objekt.", prompt: "A sculptural 3D-printable table lamp shade and coordinated stable base for a low-heat LED module, with rhythmic light openings, removable access and a reinforced cable route", mode: "text", complexity: 1.25, image: "/creations/lamp.webp", examples: ["Lampe in Katzenform", "Pilzform mit feinen Lamellen", "Organische Wellen mit warmem Licht"], inputHint: "Ein Satz zu Motiv, Form und gewünschter Lichtwirkung", printRule: "Nur für geprüfte Niedervolt-LED; Wandstärke, Kabelweg und Zugang werden vor Verkauf kontrolliert.", defaultHeight: 22, minHeight: 12, maxHeight: 45, badge: "Idee" },
  { id: "twist-egg", name: "Twist Egg", category: "Wohnen & Licht", description: "Drehbares Designobjekt mit zwei Teilen.", prompt: "An elegant two-part twist egg container with complementary spiral ribs, a broad stable lower half, rounded printable edges and generous assembly clearances", mode: "text", complexity: 1.1, image: "/creations/twist-egg.webp", examples: ["Feine spiralförmige Rillen", "Zwei kontrastierende Hälften", "Als kleine Schmuckdose"], inputHint: "Ein Satz zu Muster, Stil und Verwendungszweck", printRule: "Zweiteiliges Modell; Passung und 0,4–0,6 mm Spiel werden vor Fertigung geprüft.", defaultHeight: 11, minHeight: 7, maxHeight: 20, badge: "Idee" },
  { id: "planter", name: "Blumentopf", category: "Wohnen & Licht", description: "Individuelles Pflanzgefäss mit Untersetzer.", prompt: "A modern sculptural plant pot with a coordinated removable saucer, drainage opening, stable wide proportions, printable wall thickness and a clean original silhouette", mode: "text", complexity: 1.05, image: "/creations/planter.webp", examples: ["Walfisch mit Sukkulente", "Ruhige Japandi-Rillen", "Breite Form mit Untersetzer"], inputHint: "Ein Satz zu Motiv, Pflanze und gewünschtem Stil", printRule: "Geschlossene Wand, Ablaufloch, Untersetzer und breite kippsichere Basis.", defaultHeight: 16, minHeight: 9, maxHeight: 38, badge: "Idee" },
  { id: "keycap", name: "Individuelle Keycap", category: "Personalisieren", description: "Kleine 3D-Kunst für deine Tastatur.", prompt: "A compact original sculptural mechanical keyboard keycap with a robust low-profile decorative motif, clean underside and protected central cross-shaped mounting stem", mode: "image", complexity: .8, image: "/creations/keycap.webp", examples: ["Haustierkopf als Motiv", "Mini-Berglandschaft", "Japanische Wellen"], inputHint: "Ein klares Foto oder Motiv mit einfacher Silhouette", printRule: "MX-kompatible Passform ist Zielwert, wird aber vor Bestellung mit einem Testdruck validiert.", defaultHeight: 2, minHeight: 2, maxHeight: 4, badge: "Foto" },
  { id: "fold-fidget", name: "Einklapp-Fidget", category: "Spiel & Hobby", description: "Faltbares Print-in-Place-Spielobjekt.", prompt: "A satisfying foldable print-in-place fidget made from repeating original geometric segments, rounded hand-safe edges, captured hinges and generous functional joint clearances", mode: "text", complexity: 1.2, image: "/creations/fold-fidget.webp", examples: ["Sternförmige Segmente", "Ruhiges Klickgefühl", "Geometrische Endlosschleife"], inputHint: "Ein Satz zu Form, Bewegung und Muster", printRule: "Gelenkspiel 0,4–0,6 mm, keine Montage und abgerundete Kanten.", defaultHeight: 7, minHeight: 5, maxHeight: 14, badge: "Idee" },
  { id: "pixel-fidget", name: "Pixel-Fidget", category: "Spiel & Hobby", description: "Dein Pixelmotiv als beweglicher Anhänger.", prompt: "Convert the reference into an original pixel-art articulated fidget charm, using chunky readable cells, captured flexible joints, rounded edges and a reinforced attachment loop", mode: "image", complexity: 1, image: "/creations/pixel-fidget.webp", examples: ["Tier als Pixelmotiv", "8-Bit-Fantasiefigur", "Mit stabiler Anhängeröse"], inputHint: "Ein einfaches Motiv oder Pixelbild mit wenig Farben", printRule: "Große Pixelzellen, gefangene Gelenke und verstärkte Öse.", defaultHeight: 8, minHeight: 5, maxHeight: 14, badge: "Foto" },
  { id: "terrain", name: "Tabletop-Terrain", category: "Spiel & Hobby", description: "Modulares Gelände für deine Spielwelt.", prompt: "A modular rocky tabletop terrain tile with clear walkable levels, a perfectly flat underside, robust readable details, compatible straight edges and no unsupported fragile overhangs", mode: "text", complexity: 1.45, image: "/creations/terrain.webp", examples: ["Alpine Ruinenlandschaft", "Modulare Felsklippen", "Fantasy-Wald mit Wegen"], inputHint: "Ein Satz zu Welt, Geländeart und Spielfläche", printRule: "Flache Unterseite, definierte Modulränder und robuste Miniaturdetails.", defaultHeight: 6, minHeight: 3, maxHeight: 15, badge: "Idee" },
  { id: "photo-frame", name: "3D-Fotolicht", category: "Personalisieren", description: "Dein Foto als geschichtetes Lichtrelief.", prompt: "Convert the reference into a refined layered lithophane-style photo light panel inside a stable minimal frame, with simplified tonal depth, flat rear illumination cavity and robust rounded borders", mode: "image", complexity: 1.15, image: "/creations/photo-frame.webp", examples: ["Porträt mit weichem Licht", "Bergpanorama im Rahmen", "Haustier als Lichtrelief"], inputHint: "Ein kontrastreiches Foto im Hoch- oder Querformat", printRule: "Nur für Niedervolt-LED; Reliefdicke und Lichtabstand werden vor Fertigung geprüft.", defaultHeight: 18, minHeight: 10, maxHeight: 35, badge: "Foto" },
];

const creativeTemplates = new Set<CreativeTemplateId>(["chibi", "vinyl", "brick", "keychain", "magnet", "keycap"]);

function isCreativeTemplate(value: string): value is CreativeTemplateId {
  return creativeTemplates.has(value as CreativeTemplateId);
}

const styles = {
  Japandi: "calm Japandi aesthetic with soft natural transitions and restrained detail",
  Organisch: "organic flowing sculptural language with harmonious volumes",
  Minimal: "precise minimalist form language with a clear silhouette and few strong details",
  Verspielt: "charming playful stylization, friendly, expressive and collectible",
  Geometrisch: "bold geometric design language with rhythmic surfaces and clean edges",
};

const surfaces = {
  "Feine Rillen": "fine evenly spaced vertical ribbing with softened peaks",
  Glatt: "smooth matte surface with clean uninterrupted volumes",
  Wellen: "subtle flowing wave relief integrated into the surface",
  Facettiert: "controlled geometric facets with softened printable edges",
};

const colorMoods = {
  "Warm Ivory": "warm ivory and sand",
  Terracotta: "muted terracotta and warm clay",
  Salbeigrün: "muted sage green",
  Graphit: "soft charcoal graphite",
};

const money = new Intl.NumberFormat("de-CH", { style: "currency", currency: "CHF" });
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const formatElapsed = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
const INQUIRY_UNCONFIRMED = "Die unverbindliche Anfrage konnte nicht bestätigt werden. Deine Angaben bleiben hier erhalten. Bitte prüfe zuerst den Status im Konto, bevor du sie erneut sendest.";

function savedInquiryConfirmation(value: unknown): { id: string; message: string } | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>, order = data.order;
  if (data.ok !== true || !order || typeof order !== "object" || Array.isArray(order)) return null;
  const record = order as Record<string, unknown>;
  if (typeof record.id !== "string" || !/^PRINT-[A-Z0-9]{10}$/.test(record.id) || record.status !== "inquiry"
    || record.currency !== "CHF" || !Number.isSafeInteger(record.estimatedTotalCents) || Number(record.estimatedTotalCents) < 0
    || typeof data.message !== "string" || !data.message.trim() || data.message.length > 500) return null;
  return { id: record.id, message: data.message };
}

async function readJson(response: Response) {
  const data = await response.json().catch(() => ({ error: "Unbekannte Serverantwort." }));
  if (!response.ok) throw new Error(data.error || "Die Anfrage konnte nicht verarbeitet werden.");
  return data;
}

function safeMeshyUrl(value?: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !(url.hostname === "meshy.ai" || url.hostname.endsWith(".meshy.ai"))) return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

function proxiedModelUrls(urls: ModelUrls | undefined, taskId: string, taskType: ModelTaskType): ModelUrls {
  if (!urls || !taskId) return {};
  const file = (format: "glb" | "stl" | "3mf") => `/api/meshy?taskId=${encodeURIComponent(taskId)}&type=${encodeURIComponent(taskType)}&format=${format}`;
  return {
    glb: urls.glb ? file("glb") : undefined,
    stl: urls.stl ? file("stl") : undefined,
    "3mf": urls["3mf"] ? file("3mf") : undefined,
  };
}

/** `selfServiceOpen` keeps the token path testable while the operator has it closed; pages never pass it. */
export default function AIDesignStudio({ signedIn, selfServiceOpen = AB3D_SELF_SERVICE_OPEN }: { signedIn: boolean; selfServiceOpen?: boolean }) {
  const { signInHref } = useSignIn();
  const [category, setCategory] = useState("Alle");
  const [selectedTemplate, setSelectedTemplate] = useState(templates[0]);
  const [mode, setMode] = useState<InputMode>(templates[0].mode);
  const [customerWish, setCustomerWish] = useState("");
  const [imageDatas, setImageDatas] = useState<string[]>([]);
  const [imageNames, setImageNames] = useState<string[]>([]);
  const [interpretedPreview, setInterpretedPreview] = useState("");
  const [imageStrategy, setImageStrategy] = useState<ImageStrategy>("accurate");
  const [generationMode, setGenerationMode] = useState<GenerationMode>("quality");
  const [galleryChoice,setGalleryChoice]=useState(newGalleryDraft);
  const [style, setStyle] = useState<keyof typeof styles>("Japandi");
  const [surface, setSurface] = useState<keyof typeof surfaces>("Feine Rillen");
  const [colorMood, setColorMood] = useState<keyof typeof colorMoods>("Warm Ivory");
  const [printReady, setPrintReady] = useState(true);
  const [state, setState] = useState<GenerationState>("idle");
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("Bereit für deine Idee");
  const [taskId, setTaskId] = useState("");
  const [modelTaskId, setModelTaskId] = useState("");
  const [modelTaskType, setModelTaskType] = useState<ModelTaskType>("text");
  const [modelUrls, setModelUrls] = useState<ModelUrls>({});
  const [thumbnail, setThumbnail] = useState("");
  const [error, setError] = useState("");
  const [tokenBalance, setTokenBalance] = useState<number | null>(null);
  const [unlimited, setUnlimited] = useState(false);
  const [canDownload3d, setCanDownload3d] = useState(false);
  const [productionOrderId, setProductionOrderId] = useState("");
  const [orderBusy, setOrderBusy] = useState(false);
  const [orderMessage, setOrderMessage] = useState("");
  const [orderError, setOrderError] = useState("");
  const [inquiryDetails, setInquiryDetails] = useState<ProductionInquiryDetails>({});
  const [heightCm, setHeightCm] = useState(templates[0].defaultHeight);
  const [scaledHeight, setScaledHeight] = useState<number | null>(null);
  const [printability, setPrintability] = useState<Printability | null>(null);
  const [printFilesReady, setPrintFilesReady] = useState(false);
  const [printRepaired, setPrintRepaired] = useState(false);
  const [material, setMaterial] = useState<"PLA" | "PETG">("PLA");
  const [finish, setFinish] = useState<"Roh" | "Premium">("Roh");
  const [quantity, setQuantity] = useState(1);
  const [autoRotate, setAutoRotate] = useState(true);
  const [startedAt, setStartedAt] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [designPlan, setDesignPlan] = useState<DesignPlan | null>(null);
  const [plannerAnswers, setPlannerAnswers] = useState<Record<string, string>>({});
  const [plannerStep, setPlannerStep] = useState(0);
  const [plannerBusy, setPlannerBusy] = useState(false);
  const [plannerError, setPlannerError] = useState("");
  const [plannerApproved, setPlannerApproved] = useState(false);
  const [draftChecked, setDraftChecked] = useState(false);
  const [draftNotice, setDraftNotice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const templateRailRef = useRef<HTMLDivElement>(null);
  const generationRef = useRef(0);
  const pendingRunRef = useRef<number | null>(null);
  const inquiryPendingRef = useRef(false);
  const inquiryRequestIds = useRef(new Map<string, string>());

  const busy = ["uploading", "transforming", "generating", "refining", "resizing", "analyzing", "repairing", "converting"].includes(state);
  const creativeImage = mode === "image" && imageStrategy === "creative";
  const specialPhotoWorkflow = creativeImage && imageDatas.length === 1 && isCreativeTemplate(selectedTemplate.id);
  const textured = generationMode === "quality";
  const imageData = imageDatas[0] || "";
  const imagePreview = interpretedPreview || imageData;
  const freeTemplate = templates[0];
  const specificTemplates = templates.filter((item) => !item.featured);
  const shownTemplates = category === "Alle" ? specificTemplates : specificTemplates.filter((item) => item.category === category);
  const plannerQuestions = (designPlan?.questions || []).filter((question) => !(
    selectedTemplate.id === "lamp" && question.id === "lamp_module" && plannerAnswers.lamp_use === "decor"
  ));
  const finalPrompt = useMemo(() => [
    mode === "text" && designPlan?.complete ? designPlan.technicalBrief : selectedTemplate.prompt,
    styles[style],
    surfaces[surface],
    `Material and color direction: ${colorMoods[colorMood]}.`,
    customerWish.trim() ? `Customer request: ${customerWish.trim().slice(0, 120)}.` : "",
    printReady ? `Manufacturing constraint: ${selectedTemplate.printRule} Watertight manufacturable parts, stable flat base, minimum practical wall thickness, no floating parts, no paper-thin or fragile details.` : "",
    mode === "text" ? "Complete product assembly, centered, no scene, no text, no logo." : "Single complete object, centered, no scene, no text, no logo.",
  ].filter(Boolean).join(". ").slice(0, 1200), [colorMood, customerWish, designPlan, mode, printReady, selectedTemplate, style, surface]);
  const quote = useMemo(() => productionQuote({ templateId: selectedTemplate.id, heightCm, material, finish, quantity }),
    [finish, heightCm, material, quantity, selectedTemplate.id]);

  useEffect(() => {
    // Needed only once a model is shown (minutes after start): load when the browser is idle, not during first paint.
    const load = () => { void import("@google/model-viewer"); };
    const hasIdle = typeof window.requestIdleCallback === "function";
    const handle = hasIdle ? window.requestIdleCallback(load, { timeout: 4000 }) : window.setTimeout(load, 2000);
    return () => { if (hasIdle) window.cancelIdleCallback(handle); else window.clearTimeout(handle); };
  }, []);

  useEffect(() => {
    if (!signedIn) return;
    fetch("/api/account", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        if (typeof data.account?.tokenBalance === "number") setTokenBalance(data.account.tokenBalance);
        setUnlimited(Boolean(data.account?.unlimited));
        setCanDownload3d(Boolean(data.account?.capabilities?.canDownload3d));
      })
      .catch(() => undefined);
  }, [signedIn]);

  useEffect(() => () => {
    generationRef.current += 1;
    pendingRunRef.current = null;
  }, []);

  useEffect(() => {
    // Signing in leaves the page. Bring back what the visitor entered before, without any AI request.
    let active = true;
    const restore = async () => {
      let raw: string | null = null;
      try { raw = window.sessionStorage.getItem(STUDIO_DRAFT_KEY); } catch { /* blocked storage: start empty */ }
      const draft = parseStudioDraft(raw, Date.now());
      const template = draft && templates.find((item) => item.id === draft.templateId);
      const plan = draft?.planned && template && draft.mode === "text"
        ? (await import("./design-planner")).buildDesignPlan(template.id, draft.idea, draft.answers) : null;
      if (!active) return;
      if (draft && template) {
        setSelectedTemplate(template);
        setMode(draft.mode);
        setHeightCm(template.defaultHeight);
        setCustomerWish(draft.idea);
        setGenerationMode(draft.generationMode);
        setImageStrategy(draft.imageStrategy);
        if (Object.hasOwn(styles, draft.style)) setStyle(draft.style as keyof typeof styles);
        if (Object.hasOwn(surfaces, draft.surface)) setSurface(draft.surface as keyof typeof surfaces);
        if (Object.hasOwn(colorMoods, draft.colorMood)) setColorMood(draft.colorMood as keyof typeof colorMoods);
        setPrintReady(draft.printReady);
        if (plan) {
          const open = plan.questions.findIndex((question) => !plan.answers[question.id]);
          setDesignPlan(plan);
          setPlannerAnswers(plan.answers);
          setPlannerStep(open < 0 ? plan.questions.length : open);
          setPlannerApproved(plan.complete && draft.approved);
        }
        setDraftNotice(draft.mode === "image"
          ? "Deine Auswahl ist wieder da. Bitte wähle dein Foto noch einmal aus, es wurde nicht zwischengespeichert."
          : "Deine Angaben sind wieder da. Du kannst direkt weitermachen.");
      }
      if (signedIn || (raw && !draft)) try { window.sessionStorage.removeItem(STUDIO_DRAFT_KEY); } catch { /* nothing stored */ }
      setDraftChecked(true);
    };
    void restore().catch(() => { if (active) setDraftChecked(true); });
    return () => { active = false; };
  }, [signedIn]);

  useEffect(() => {
    if (signedIn || !draftChecked) return;
    try {
      if (selectedTemplate.id === templates[0].id && !customerWish.trim()) window.sessionStorage.removeItem(STUDIO_DRAFT_KEY);
      else window.sessionStorage.setItem(STUDIO_DRAFT_KEY, serializeStudioDraft({ templateId: selectedTemplate.id, mode, idea: customerWish,
        answers: plannerAnswers, planned: Boolean(designPlan), approved: plannerApproved, generationMode, imageStrategy,
        style, surface, colorMood, printReady }, Date.now()));
    } catch { /* Without storage the studio still works; only the return after sign-in starts empty. */ }
  }, [colorMood, customerWish, designPlan, draftChecked, generationMode, imageStrategy, mode, plannerAnswers, plannerApproved,
    printReady, selectedTemplate, signedIn, style, surface]);

  useEffect(() => {
    if (!busy || !startedAt) return;
    const updateElapsed = () => setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    updateElapsed();
    const timer = window.setInterval(updateElapsed, 1000);
    return () => window.clearInterval(timer);
  }, [busy, startedAt]);

  const resetResult = () => {
    generationRef.current += 1;
    pendingRunRef.current = null;
    setState("idle");
    setProgress(0);
    setStatusText("Bereit für deine Idee");
    setTaskId("");
    setModelTaskId("");
    setModelTaskType("text");
    setModelUrls({});
    setThumbnail("");
    setScaledHeight(null);
    setPrintability(null);
    setPrintFilesReady(false);
    setPrintRepaired(false);
    setStartedAt(0);
    setElapsedSeconds(0);
    setError("");
    setProductionOrderId("");
    setOrderMessage("");
    setOrderError("");
    setInquiryDetails({});
  };

  const resetPlanner = () => {
    setDesignPlan(null);
    setPlannerAnswers({});
    setPlannerStep(0);
    setPlannerBusy(false);
    setPlannerError("");
    setPlannerApproved(false);
  };

  const requestDesignPlan = async (answers: Record<string, string>) => {
    setPlannerBusy(true);
    setPlannerError("");
    try {
      const response = await fetch("/api/design-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId: selectedTemplate.id, idea: customerWish, answers }),
      });
      const data = await readJson(response) as { plan: DesignPlan };
      setDesignPlan(data.plan);
      setPlannerAnswers(data.plan.answers);
      setPlannerApproved(false);
      return data.plan;
    } catch (caught) {
      setPlannerError(caught instanceof Error ? caught.message : "Der Produktplan konnte nicht erstellt werden.");
      return null;
    } finally {
      setPlannerBusy(false);
    }
  };

  const startDesignPlanner = async () => {
    if (customerWish.trim().length < 6) {
      setPlannerError("Beschreibe deine Idee zuerst in einem kurzen Satz.");
      return;
    }
    setPlannerStep(0);
    setPlannerAnswers({});
    await requestDesignPlan({});
  };

  const advanceDesignPlanner = async () => {
    const currentQuestionId = plannerQuestions[plannerStep]?.id;
    const plan = await requestDesignPlan(plannerAnswers);
    if (!plan) return;
    if (plan.complete) {
      setPlannerStep(plan.questions.length);
      return;
    }
    const answeredIndex = plan.questions.findIndex((question) => question.id === currentQuestionId);
    setPlannerStep(Math.min(Math.max(0, answeredIndex + 1), Math.max(0, plan.questions.length - 1)));
  };

  const updateCustomerIdea = (value: string) => {
    setCustomerWish(value.slice(0, 240));
    setDraftNotice("");
    resetPlanner();
    resetResult();
  };

  const stopWatching = () => {
    generationRef.current += 1;
    pendingRunRef.current = null;
    setState("idle");
    setProgress(0);
    setStartedAt(0);
    setStatusText("Ansicht angehalten – gestartete Aufträge laufen weiter. Prüfe deine Sammlung, bevor du neu startest.");
    setError("");
  };

  const chooseTemplate = (template: Template) => {
    setSelectedTemplate(template);
    setMode(template.mode);
    setGenerationMode(template.mode === "image" ? "quality" : "fast");
    setImageStrategy("accurate");
    setInterpretedPreview("");
    setHeightCm(template.defaultHeight);
    setCustomerWish("");
    setDraftNotice("");
    resetPlanner();
    resetResult();
    workspaceRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
  };

  const switchMode = (next: InputMode) => {
    setMode(next);
    resetPlanner();
    resetResult();
  };

  const handleImages = async (selection: FileList | File[]) => {
    const files = Array.from(selection).slice(0, 4);
    if (!files.length) return;
    setError("");
    if (files.some((file) => !["image/jpeg", "image/png"].includes(file.type))) {
      setError("Bitte verwende nur JPG- oder PNG-Dateien.");
      return;
    }
    if (files.some((file) => file.size > 8 * 1024 * 1024) || files.reduce((sum, file) => sum + file.size, 0) > 22 * 1024 * 1024) {
      setError("Ein Bild darf maximal 8 MB gross sein, alle Bilder zusammen maximal 22 MB.");
      return;
    }
    try {
      const values = await Promise.all(files.map((file) => new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Bild konnte nicht gelesen werden."));
        reader.readAsDataURL(file);
      })));
      setImageDatas(values);
      setImageNames(files.map((file) => file.name));
      setInterpretedPreview("");
      if (values.length > 1) setImageStrategy("accurate");
      resetResult();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Die Bilder konnten nicht gelesen werden.");
    }
  };

  const assertCurrentRun = (runId: number) => {
    if (generationRef.current !== runId) throw new Error("Generierung abgebrochen.");
  };

  // A stopped view does not cancel an accepted provider task. It must, however,
  // ignore late responses before updating this model or starting another step.
  const readRunJson = async (response: Response, runId: number) => {
    assertCurrentRun(runId);
    const data = await response.json().catch(() => null);
    assertCurrentRun(runId);
    if (response.status !== 200 || !data || typeof data !== "object" || Array.isArray(data) || typeof data.error === "string") {
      throw new Error(!response.ok && typeof data?.error === "string" ? data.error
        : "Die Antwort der Design Engine konnte nicht bestätigt werden. Prüfe deine Sammlung und dein Guthaben, bevor du erneut startest.");
    }
    return data;
  };

  const readTaskStart = async (response: Response, runId: number) => {
    const data = await readRunJson(response, runId);
    if (typeof data.taskId !== "string" || !/^[a-zA-Z0-9-]{8,80}$/.test(data.taskId)) {
      throw new Error("Der Designauftrag konnte nicht bestätigt werden. Prüfe deine Sammlung und dein Guthaben, bevor du erneut startest.");
    }
    return data;
  };

  const pollTask = async (id: string, taskType: TaskType, runId: number): Promise<MeshyTask> => {
    for (let attempt = 0; attempt < 144; attempt += 1) {
      if (generationRef.current !== runId) throw new Error("Generierung abgebrochen.");
      const response = await fetch(`/api/meshy?taskId=${encodeURIComponent(id)}&type=${taskType}`, { cache: "no-store" });
      const task = (await readRunJson(response, runId)) as MeshyTask;
      if (typeof task.tokenBalance === "number") setTokenBalance(task.tokenBalance);
      setProgress(Math.max(2, Math.min(100, Number(task.progress || 0))));
      if (task.status === "SUCCEEDED") return task;
      if (task.status === "FAILED" || task.status === "CANCELED") {
        throw new Error("Die AB3D Design Engine konnte diesen Arbeitsschritt nicht abschliessen. Bitte prüfe deine Eingabe und starte erneut.");
      }
      const labels: Partial<Record<TaskType, string>> = {
        text: "3D-Geometrie wird aufgebaut …",
        image: "Das interpretierte Motiv wird dreidimensional …",
        "multi-image": "Mehrere Ansichten werden zu präziser 3D-Geometrie verbunden …",
        "image-transform": "Das Foto wird als neues Design interpretiert …",
        "creative-chibi-prototype": "Die Chibi-Vorschau wird gestaltet …",
        "creative-vinyl-prototype": "Die Vinyl-Vorschau wird gestaltet …",
        "creative-brick-prototype": "Die Figuren-Vorschau wird gestaltet …",
        "creative-keychain-prototype": "Das Schlüsselanhänger-Relief wird entworfen …",
        "creative-magnet-prototype": "Das Magnet-Relief wird entworfen …",
        "creative-keycap-prototype": "Die Keycap-Vorschau wird gestaltet …",
        resize: "Das Modell wird auf reale Abmessungen skaliert …",
        "print-analyze": "Wasserdichtheit und Geometrie werden geprüft …",
        "print-repair": "Fehlerhafte Druckgeometrie wird repariert …",
        convert: "STL- und 3MF-Dateien werden erstellt …",
      };
      setStatusText(task.status === "PENDING" ? "Auftrag wartet auf einen freien KI-Platz …" : labels[taskType] || "Das finale 3D-Modell wird aufgebaut …");
      await wait(5000);
    }
    throw new Error("Die Generierung dauert ungewöhnlich lange. Bitte versuche es später erneut.");
  };

  const generate = async () => {
    if (pendingRunRef.current !== null) return;
    if(!galleryChoiceValid(galleryChoice,"ab3d")){setError("Bitte entscheide vor der Erstellung, ob dein Ergebnis privat bleiben oder in der Galerie erscheinen soll.");return;}
    if (!signedIn) {
      const href = signInHref("/studio", "ab3d");
      if (href) window.location.href = href; else setError("Die Anmeldung ist hier nicht verfügbar.");
      return;
    }
    if (mode === "image" && !imageData) {
      setError("Lade zuerst ein JPG- oder PNG-Bild hoch.");
      return;
    }
    if (mode === "text" && (!designPlan?.complete || !plannerApproved)) {
      setError("Schliesse zuerst den Produktplaner ab und bestätige den technischen Aufbau.");
      return;
    }
    const requiredTokens = mode === "text" ? (textured ? 2 : 1) : creativeImage ? 3 : generationMode === "quality" ? 2 : 1;
    if (!unlimited && tokenBalance !== null && tokenBalance < requiredTokens) {
      setError(`Für diesen Ablauf brauchst du ${requiredTokens} Tokens. Dein aktuelles Guthaben reicht dafür nicht aus.`);
      return;
    }

    const runId = generationRef.current + 1;
    generationRef.current = runId;
    pendingRunRef.current = runId;
    setState(mode === "image" ? "uploading" : "generating");
    setStatusText("Verbindung zur Design Engine wird geprüft …");
    setProgress(2);
    setStartedAt(Date.now());
    setElapsedSeconds(0);
    setError("");

    try {
      const health = await readRunJson(await fetch("/api/meshy?health=1", { cache: "no-store" }), runId);
      if (health.ok !== true || health.service !== "ab3d-design-engine") {
        throw new Error("Die Verbindung zur Design Engine konnte nicht bestätigt werden. Es wurde kein Designauftrag gestartet.");
      }
      setModelUrls({});
      setThumbnail("");
      setScaledHeight(null);
      let completed: MeshyTask;
      let finalTaskId: string;
      let finalTaskType: ModelTaskType;
      const useSpecialWorkflow = specialPhotoWorkflow;

      if (useSpecialWorkflow) {
        setState("transforming");
        setStatusText(`${selectedTemplate.name} wird im spezialisierten Figuren-Ablauf entworfen …`);
        const prototypeType = `creative-${selectedTemplate.id}-prototype` as TaskType;
        const prototypeResponse = await fetch("/api/meshy", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "creative-prototype", templateId: selectedTemplate.id, imageData,galleryChoice }),
        });
        const prototype = await readTaskStart(prototypeResponse, runId);
        if (typeof prototype.tokenBalance === "number") setTokenBalance(prototype.tokenBalance);
        setTaskId(prototype.taskId);
        const prototypeResult = await pollTask(prototype.taskId, prototypeType, runId);
        const conceptImage = safeMeshyUrl(prototypeResult.image_urls?.[0]);
        if (conceptImage) setInterpretedPreview(conceptImage);

        setState("generating");
        setProgress(5);
        setStatusText("Bestätigter Entwurf wird als spezialisiertes 3D-Modell aufgebaut …");
        const buildType = `creative-${selectedTemplate.id}-build` as ModelTaskType;
        const buildResponse = await fetch("/api/meshy", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "creative-build",
            templateId: selectedTemplate.id,
            prototypeTaskId: prototype.taskId,
            candidateId: prototypeResult.candidate_ids?.[0],
          }),
        });
        const built = await readTaskStart(buildResponse, runId);
        if (typeof built.tokenBalance === "number") setTokenBalance(built.tokenBalance);
        setTaskId(built.taskId);
        completed = await pollTask(built.taskId, buildType, runId);
        finalTaskId = built.taskId;
        finalTaskType = buildType;
      } else {
        let inputTaskId: string | undefined;
        if (mode === "image" && creativeImage) {
          setState("transforming");
          setStatusText("Das Motiv wird kreativ als konsistente Mehransicht vorbereitet …");
          const transformation = [
            "Create a clean product reference for high-quality multi-view 3D reconstruction.",
            selectedTemplate.prompt,
            styles[style],
            surfaces[surface],
            `Use ${colorMoods[colorMood]} as the material and color direction.`,
            "Create one complete centered object with a clean silhouette, neutral background, even lighting, no text and no extra objects.",
            printReady ? `Make the object cohesive and 3D-printable. Product rule: ${selectedTemplate.printRule}` : "",
            customerWish.trim() ? `Customer request: ${customerWish.trim().slice(0, 100)}.` : "",
          ].filter(Boolean).join(" ");
          const transformResponse = await fetch("/api/meshy", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "transform-image", imageData, prompt: transformation.slice(0, 800),galleryChoice }),
          });
          const transformed = await readTaskStart(transformResponse, runId);
          if (typeof transformed.tokenBalance === "number") setTokenBalance(transformed.tokenBalance);
          setTaskId(transformed.taskId);
          const transformedTask = await pollTask(transformed.taskId, "image-transform", runId);
          inputTaskId = transformedTask.id;
          const interpretedImage = safeMeshyUrl(transformedTask.image_urls?.[0]);
          if (interpretedImage) setInterpretedPreview(interpretedImage);
        }

        setState("generating");
        setProgress(2);
        setStatusText(mode === "image" && imageDatas.length > 1 ? "AB3D verbindet deine Ansichten zur präzisen 3D-Form …" : "AB3D baut die echte 3D-Geometrie …");
        const createResponse = await fetch("/api/meshy", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "create",
            galleryChoice,
            type: mode,
            prompt: finalPrompt,
            texturePrompt: finalPrompt,
            designPlan: mode === "text" ? {
              templateId: selectedTemplate.id,
              idea: customerWish,
              answers: plannerAnswers,
              planVersion: designPlan?.planVersion,
            } : undefined,
            visualDirection: mode === "text" ? {
              style: styles[style],
              surface: surfaces[surface],
              colorMood: colorMoods[colorMood],
            } : undefined,
            imageDatas: mode === "image" && !inputTaskId ? imageDatas : undefined,
            inputTaskId,
            printReady,
            quality: generationMode,
            willRefine: mode === "text" && textured,
          }),
        });
        const created = await readTaskStart(createResponse, runId);
        if (typeof created.tokenBalance === "number") setTokenBalance(created.tokenBalance);
        setTaskId(created.taskId);
        const createdType = (created.type || mode) as TaskType;
        completed = await pollTask(created.taskId, createdType, runId);
        finalTaskId = created.taskId;
        finalTaskType = createdType as ModelTaskType;

        if (mode === "text" && textured) {
          setState("refining");
          setProgress(5);
          setStatusText("Geometrie fertig – Material und Farbe werden erzeugt …");
          const refineResponse = await fetch("/api/meshy", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "refine", previewTaskId: created.taskId, texturePrompt: finalPrompt }),
          });
          const refined = await readTaskStart(refineResponse, runId);
          if (typeof refined.tokenBalance === "number") setTokenBalance(refined.tokenBalance);
          setTaskId(refined.taskId);
          finalTaskId = refined.taskId;
          finalTaskType = "text";
          completed = await pollTask(refined.taskId, "text", runId);
        }
      }

      if (generationRef.current !== runId) return;
      if (!completed.model_urls?.glb) throw new Error("Die Design Engine hat keine GLB-Datei geliefert. Bitte starte die Generierung erneut.");
      setModelTaskId(finalTaskId);
      setModelTaskType(finalTaskType);
      setModelUrls(proxiedModelUrls(completed.model_urls, finalTaskId, finalTaskType));
      setThumbnail(safeMeshyUrl(completed.thumbnail_url) || "");
      setProgress(100);
      setState("complete");
      setGalleryChoice(newGalleryDraft());
      setStatusText(completed.collectionSaved===false?"3D-Modell fertig – Speicherung in deiner Sammlung noch prüfen":generationMode === "fast" ? "Schnellvorschau fertig – jetzt Form prüfen" : "Dein finales 3D-Design ist fertig");
    } catch (caught) {
      if (generationRef.current !== runId) return;
      setState("error");
      setError(caught instanceof Error ? caught.message : "Die Generierung ist fehlgeschlagen.");
      setStatusText("Generierung nicht abgeschlossen");
    } finally {
      if (pendingRunRef.current === runId) pendingRunRef.current = null;
    }
  };

  const preparePrintFiles = async () => {
    if (!modelTaskId || pendingRunRef.current !== null) return;
    const runId = generationRef.current + 1;
    generationRef.current = runId;
    pendingRunRef.current = runId;
    setState("resizing");
    setProgress(2);
    setError("");
    setPrintability(null);
    setPrintFilesReady(false);
    setPrintRepaired(false);
    setStatusText(`Reale Modellhöhe wird auf ${heightCm} cm gesetzt …`);
    try {
      const response = await fetch("/api/meshy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "resize", sourceTaskId: modelTaskId, sourceTaskType: modelTaskType, heightCm }),
      });
      const created = await readTaskStart(response, runId);
      if (typeof created.tokenBalance === "number") setTokenBalance(created.tokenBalance);
      setTaskId(created.taskId);
      const resized = await pollTask(created.taskId, "resize", runId);
      if (!resized.model_urls?.glb) throw new Error("Die Design Engine konnte das Modell nicht auf die Zielgrösse skalieren.");
      const resizedUrls = proxiedModelUrls(resized.model_urls, created.taskId, "resize");
      setModelUrls(resizedUrls);
      setModelTaskId(created.taskId);
      setModelTaskType("resize");
      setScaledHeight(heightCm);

      setState("analyzing");
      setProgress(15);
      setStatusText("AB3D prüft Wasserdichtheit und Geometrie …");
      const analyzeResponse = await fetch("/api/meshy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "analyze", sourceTaskId: created.taskId, sourceTaskType: "resize", heightCm }),
      });
      const analyzeCreated = await readTaskStart(analyzeResponse, runId);
      let analyzed = await pollTask(analyzeCreated.taskId, "print-analyze", runId);
      if (!analyzed.printability) throw new Error("Die Design Engine hat keinen Druckbarkeitsbericht geliefert.");
      setPrintability(analyzed.printability);

      let productionSourceId = created.taskId as string;
      let productionSourceType: ModelTaskType = "resize";
      if (!printReportVerified(analyzed.printability, heightCm)) {
        if (!analyzed.printability.thin_walls || !analyzed.printability.intended_print
          || analyzed.printability.status === "unknown" || analyzed.printability.thin_walls.status === "unknown")
          throw new Error("Die Wandstärkenprüfung ist unvollständig. Das Druckpaket wird noch nicht freigegeben.");
        setState("repairing");
        setProgress(35);
        setStatusText("AB3D repariert Löcher und fehlerhafte Kanten …");
        const repairResponse = await fetch("/api/meshy", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "repair", sourceTaskId: productionSourceId, sourceTaskType: productionSourceType, heightCm }),
        });
        const repairCreated = await readTaskStart(repairResponse, runId);
        if (typeof repairCreated.tokenBalance === "number") setTokenBalance(repairCreated.tokenBalance);
        const repaired = await pollTask(repairCreated.taskId, "print-repair", runId);
        if (!repaired.model_urls?.glb) throw new Error("Die Druckreparatur hat keine Modelldatei geliefert.");
        productionSourceId = repairCreated.taskId;
        productionSourceType = "print-repair";
        setPrintRepaired(true);
        setModelUrls(proxiedModelUrls(repaired.model_urls, productionSourceId, productionSourceType));
        setModelTaskId(productionSourceId); setModelTaskType(productionSourceType);
        setState("analyzing"); setStatusText("Repariertes Modell und Wandstärken werden erneut geprüft …");
        const checkResponse = await fetch("/api/meshy", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "analyze", sourceTaskId: productionSourceId, sourceTaskType: productionSourceType, heightCm }),
        });
        const check = await readTaskStart(checkResponse, runId);
        analyzed = await pollTask(check.taskId, "print-analyze", runId);
        setPrintability(analyzed.printability || null);
      }
      if (!printReportVerified(analyzed.printability, heightCm)) throw new Error("Die Druckprüfung bestätigt noch kein fehlerfreies Modell in deiner Zielgrösse. Bitte vor der Fertigung prüfen lassen.");

      setState("converting");
      setProgress(70);
      setStatusText("Exakte STL- und 3MF-Druckdateien werden erstellt …");
      const convertResponse = await fetch("/api/meshy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "convert", sourceTaskId: productionSourceId, sourceTaskType: productionSourceType }),
      });
      const convertCreated = await readTaskStart(convertResponse, runId);
      if (typeof convertCreated.tokenBalance === "number") setTokenBalance(convertCreated.tokenBalance);
      setTaskId(convertCreated.taskId);
      const converted = await pollTask(convertCreated.taskId, "convert", runId);
      const printUrls = proxiedModelUrls(converted.model_urls, convertCreated.taskId, "convert");
      if (!printUrls.stl || !printUrls["3mf"]) throw new Error("STL oder 3MF konnte nicht erstellt werden.");
      setModelUrls((current) => ({ ...current, stl: printUrls.stl, "3mf": printUrls["3mf"] }));
      setPrintFilesReady(true);
      setProgress(100);
      setState("complete");
      setStatusText(`Druckpaket in ${heightCm} cm ist bereit`);
    } catch (caught) {
      if (generationRef.current !== runId) return;
      setState("complete");
      setError(caught instanceof Error ? caught.message : "Das Druckpaket konnte nicht fertiggestellt werden.");
      setStatusText("3D-Modell bleibt verfügbar – Druckpaket nicht abgeschlossen");
    } finally {
      if (pendingRunRef.current === runId) pendingRunRef.current = null;
    }
  };

  const createProductionOrder = async () => {
    if (!printFilesReady || scaledHeight !== heightCm || !taskId || !quote || orderBusy || productionOrderId || inquiryPendingRef.current) return;
    const requestDetails = productionInquiryDetails(inquiryDetails);
    if (!requestDetails) {
      setOrderError("Bitte prüfe deine Kontaktangaben. Für Ort oder Postleitzahl bitte das Land wählen; die Postleitzahl hat vier Ziffern.");
      return;
    }
    const inquiry = { sourceTaskId: taskId, templateId: selectedTemplate.id, heightCm, material, finish, quantity, requestDetails };
    const signature = JSON.stringify(inquiry);
    // Reuse an uncertain attempt only for exactly the same normalized inquiry.
    // Store before fetch; a connection failure must not create another request ID.
    const requestId = inquiryRequestIds.current.get(signature) || crypto.randomUUID();
    inquiryRequestIds.current.set(signature, requestId);
    const submittedGeneration = generationRef.current;
    inquiryPendingRef.current = true;
    setOrderBusy(true);
    setError("");
    setOrderError("");
    setOrderMessage("");
    try {
      const response = await fetch("/api/production-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...inquiry, requestId }),
      });
      const data = await response.json().catch(() => null);
      // A reply belongs to the submitted model, never a later template, mode or
      // newly generated model. The original inquiry can still appear in Konto.
      if (generationRef.current !== submittedGeneration) return;
      if (!response.ok) throw new Error(typeof data?.error === "string" ? data.error : INQUIRY_UNCONFIRMED);
      if (response.status !== 200) throw new Error(INQUIRY_UNCONFIRMED);
      const confirmation = savedInquiryConfirmation(data);
      if (!confirmation) throw new Error(INQUIRY_UNCONFIRMED);
      setProductionOrderId(confirmation.id);
      setOrderMessage(confirmation.message);
    } catch (caught) {
      if (generationRef.current !== submittedGeneration) return;
      setOrderError(caught instanceof TypeError
        ? INQUIRY_UNCONFIRMED
        : caught instanceof Error ? caught.message : "Die unverbindliche Anfrage konnte nicht gespeichert werden. Deine Angaben bleiben hier erhalten.");
    } finally {
      inquiryPendingRef.current = false;
      setOrderBusy(false);
    }
  };

  const tokenCost = mode === "text" ? (textured ? 2 : 1) : creativeImage ? 3 : generationMode === "quality" ? 2 : 1;
  const processStages = mode === "text"
    ? (textured ? ["Auftrag", "Geometrie", "Material", "Fertig"] : ["Auftrag", "Geometrie", "Fertig"])
    : (creativeImage ? ["Upload", "Entwurf", "3D-Modell", "Fertig"] : [imageDatas.length > 1 ? "Ansichten" : "Foto", generationMode === "fast" && imageDatas.length <= 1 ? "Schnellform" : "3D-Form", "Fertig"]);
  const activeStage = state === "complete"
    ? processStages.length - 1
    : state === "refining"
      ? 2
      : state === "transforming"
        ? 1
        : state === "generating"
          ? (mode === "image" && creativeImage ? 2 : 1)
          : 0;
  const printPipeline = ["resizing", "analyzing", "repairing", "converting"].includes(state) || printFilesReady;
  const displayedStages = printPipeline ? ["Skalieren", "Prüfen", "Reparieren", "Export"] : processStages;
  const displayedActiveStage = printPipeline
    ? state === "resizing" ? 0 : state === "analyzing" ? 1 : state === "repairing" ? 2 : state === "converting" ? 3 : 4
    : activeStage;
  const inquiryOnly = state === "idle" && directInquiryOnly({ signedIn, unlimited, tokenBalance }, selfServiceOpen);
  const inquiryText = directInquiryText({ product: selectedTemplate.name, idea: customerWish, photo: mode === "image",
    choices: mode === "text" ? plannerQuestions.flatMap((question) => question.options.find((entry) => entry.value === plannerAnswers[question.id])?.label ?? []) : [],
    // A creative photo template has no style choice, so none is claimed here.
    look: mode === "image" && imageStrategy === "creative" && isCreativeTemplate(selectedTemplate.id) ? [] : [style, surface, colorMood] });
  const studioSteps = inquiryOnly ? ["Vorlage", "Idee oder Foto", "Aufbau planen", "Anfrage senden"] : ["Vorlage", "Idee oder Foto", "3D-Modell", "Grösse & Anfrage"];
  const studioStep = inquiryOnly ? plannerApproved || (mode === "image" && imageData) ? 3 : designPlan ? 2 : customerWish.trim() ? 1 : 0 : state === "complete" ? 3 : busy || state === "error" ? 2 : customerWish.trim() || imageData || designPlan ? 1 : 0;
  const scrollTemplates = (direction: 1 | -1) => {
    const rail = templateRailRef.current;
    if (!rail) return;
    const left = direction * Math.max(220, rail.clientWidth * .8);
    if (typeof rail.scrollBy === "function") rail.scrollBy({ left, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    else rail.scrollLeft += left;
  };

  return (
    <section className="ai-studio section" id="studio">
      <div className="ai-studio-heading">
        <div><p className="eyebrow">AB3D AI Design Studio</p><h2>Deine Idee wird<br /><em>dreidimensional.</em></h2></div>
        <p>{inquiryOnly ? "Wähle dein Produkt und starte mit einem Foto oder einer kurzen Idee. Du planst den Aufbau Schritt für Schritt und schickst deine Anfrage direkt an AB3D."
          : "Wähle dein Produkt und starte mit einem Foto oder einer kurzen Idee. Unsere Design Engine übersetzt deine Auswahl in ein echtes 3D-Modell und führt dich bis zur drehbaren, druckgeprüften Datei."}</p>
      </div>

      <ol className="ab-studio-steps" aria-label="Dein Fortschritt im 3D-Studio">
        {studioSteps.map((label, index) => <li key={label} data-state={index < studioStep ? "done" : index === studioStep ? "active" : "todo"} aria-current={index === studioStep ? "step" : undefined}><i aria-hidden="true">{index < studioStep ? "✓" : index + 1}</i><span>{label}</span></li>)}
      </ol>

      <div className="creation-browser">
        <div className="creation-browser-head"><div><p className="eyebrow">Schritt 1 · Frei starten oder Vorlage wählen</p><h3>Was möchtest du gestalten?</h3><p>Schreibe jede beliebige Idee – die Produkte darunter sind nur praktische Abkürzungen.</p></div><span>{shownTemplates.length} Vorlagen</span></div>
        <button type="button" aria-pressed={selectedTemplate.id === freeTemplate.id} className={`free-idea-start ${selectedTemplate.id === freeTemplate.id ? "selected" : ""}`} onClick={() => chooseTemplate(freeTemplate)}>
          <span className="free-idea-symbol">✦</span>
          <span><small>Freier Start</small><strong>Eigene Idee beschreiben</strong><em>Vom Kopfhörerständer bis zur Mondlampe: Der Planer erkennt Zweck und Aufbau und fragt nur nach fehlenden Angaben.</em></span>
          <b>{selectedTemplate.id === freeTemplate.id ? "Ausgewählt ✓" : "Idee eingeben →"}</b>
        </button>
        <div className="creation-filters">
          {["Alle", "Figuren", "Personalisieren", "Wohnen & Licht", "Spiel & Hobby"].map((item) => (
            <button key={item} aria-pressed={category === item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item}</button>
          ))}
        </div>
        <div className="creation-rail">
        <button type="button" className="creation-rail-nav is-prev" aria-label="Vorherige Vorlagen" onClick={() => scrollTemplates(-1)}><span aria-hidden="true">‹</span></button>
        <div className="creation-grid" ref={templateRailRef} role="group" aria-label="Vorlagen">
          {shownTemplates.map((template) => (
            <button aria-pressed={selectedTemplate.id === template.id} className={`creation-card ${selectedTemplate.id === template.id ? "selected" : ""}`} key={template.id} onClick={() => chooseTemplate(template)}>
              <span className="creation-art">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={template.image} alt="" loading="lazy" />
                <b>{template.badge || (template.mode === "image" ? "Foto" : "Idee")}</b>
                <i>{selectedTemplate.id === template.id ? "Ausgewählt" : "Gestalten"}</i>
              </span>
              <span className="creation-card-copy"><strong>{template.name}</strong><small>{template.description}</small><em>{template.mode === "image" ? "Foto verwenden" : "Idee beschreiben"} →</em></span>
            </button>
          ))}
        </div>
        <button type="button" className="creation-rail-nav is-next" aria-label="Weitere Vorlagen" onClick={() => scrollTemplates(1)}><span aria-hidden="true">›</span></button>
        </div>
      </div>

      <div className="ai-workspace" ref={workspaceRef}>
        <div className="ai-input-panel">
          <div className="selected-creation">
            <span className="selected-creation-image">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={selectedTemplate.image} alt="" />
            </span>
            <div><small>Dein Produkt</small><b>{selectedTemplate.name}</b><span>{selectedTemplate.mode === "image" ? "Start mit Foto" : "Start mit Idee"}</span></div>
            <button type="button" onClick={() => document.querySelector(".creation-browser")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })}>Ändern</button>
          </div>
          <div className="product-guidance"><span>1</span><div><b>{selectedTemplate.inputHint}</b><small>{selectedTemplate.printRule}</small></div></div>
          {!signedIn && <p className="studio-account-note">{inquiryOnly ? <>Planen ist kostenlos und geht ohne Konto. Am Schluss schickst du deinen Plan per WhatsApp oder E-Mail an AB3D.</>
            : <>Planen geht ohne Konto. Für die Erstellung des 3D-Modells meldest du dich am Schluss an. Deine Angaben bleiben dabei erhalten, nur ein Foto wählst du danach neu aus.</>}</p>}
          <p className="studio-draft-note" role="status">{draftNotice}</p>
          <div className="ai-mode-tabs" role="group" aria-label="Eingabeart">
            <button type="button" aria-pressed={mode === "text"} className={mode === "text" ? "active" : ""} onClick={() => switchMode("text")}><span>Aa</span> Idee eingeben</button>
            <button type="button" aria-pressed={mode === "image"} className={mode === "image" ? "active" : ""} onClick={() => switchMode("image")}><span>▧</span> Foto verwenden</button>
          </div>

          {mode === "text" ? (
            <div className="design-agent-flow">
              <div className="simple-idea-input">
                <label htmlFor="customer-idea">Was möchtest du gestalten?</label>
                <p id="ab3d-prompt-help">Beschreibe Objekt, Form und Zweck konkret; die KI erstellt daraus zuerst die 3D-Form. <strong>Beispiel:</strong> «Ein runder Stiftehalter in Eulenform, oben offen, mit breitem flachem Boden und glatter Oberfläche.»</p>
                <textarea id="customer-idea" aria-describedby="ab3d-prompt-help" value={customerWish} onChange={(event) => updateCustomerIdea(event.target.value)} rows={4} placeholder={`Zum Beispiel: ${selectedTemplate.examples[0]}`} disabled={busy || plannerBusy} />
                <div className="wish-examples">{selectedTemplate.examples.map((example) => <button type="button" key={example} onClick={() => updateCustomerIdea(example)} disabled={busy || plannerBusy}>{example}</button>)}</div>
                {!designPlan && <button type="button" className="planner-start" onClick={startDesignPlanner} disabled={busy || plannerBusy || customerWish.trim().length < 6}>{plannerBusy ? <><i className="spinner" /> Produkt wird analysiert …</> : <><span>✦</span> Idee mit KI planen</>}</button>}
              </div>

              {designPlan && (
                <div className="design-agent" aria-live="polite">
                  <div className="agent-head"><span className="agent-mark">AB</span><div><b>AB3D Produktplaner</b><small>Funktion · Aufbau · 3D-Druck</small></div><em>{designPlan.complete ? "Plan bereit" : `${Math.min(plannerStep + 1, plannerQuestions.length)} / ${plannerQuestions.length}`}</em></div>
                  <div className="agent-customer-message">{customerWish}</div>
                  <div className="agent-message"><p>{designPlan.intro}</p>{(selectedTemplate.id === "lamp" || plannerAnswers.product_purpose === "light") && <p>Elektronik wird niemals als Kunststoffteil mitgeneriert. Geplant werden nur Gehäuse, Lichtschale, Zugang und sichere Führung.</p>}</div>

                  {!designPlan.complete && plannerQuestions[plannerStep] && (() => {
                    const question = plannerQuestions[plannerStep];
                    const selectedAnswer = plannerAnswers[question.id];
                    const selectedOption = question.options.find((entry) => entry.value === selectedAnswer);
                    return <div className="agent-question-card">
                      <div className="agent-question-title"><div><span>Frage {plannerStep + 1}</span><h3>{question.title}</h3><p>{question.hint}</p></div><b>{plannerStep + 1} / {plannerQuestions.length}</b></div>
                      <div className="agent-options" role="radiogroup" aria-label={question.title}>
                        {question.options.map((entry) => <button type="button" role="radio" aria-checked={selectedAnswer === entry.value} className={selectedAnswer === entry.value ? "selected" : ""} key={entry.value} onClick={() => setPlannerAnswers((current) => ({ ...current, [question.id]: entry.value }))}><i /><span><b>{entry.label}</b><small>{entry.description}</small></span></button>)}
                      </div>
                      <span className="agent-choice-confirmation" aria-live="polite">{selectedOption ? <>Ausgewählt: <b>{selectedOption.label}</b></> : "Wähle eine Antwort, um fortzufahren."}</span>
                      <div className="agent-nav"><button type="button" onClick={() => setPlannerStep((current) => Math.max(0, current - 1))} disabled={plannerStep === 0 || plannerBusy}>← Zurück</button><button type="button" className="agent-next" disabled={!selectedAnswer || plannerBusy} onClick={advanceDesignPlanner}>{plannerBusy ? "Antwort wird geprüft …" : selectedOption ? `${selectedOption.label} bestätigen →` : "Antwort wählen"}</button></div>
                    </div>;
                  })()}

                  {designPlan.complete && <div className="agent-plan">
                    <div className="agent-plan-title"><span>✓</span><div><b>Technischer Produktplan</b><p>{designPlan.summary}</p></div></div>
                    <div className="agent-plan-grid"><div><span>Druckteile</span><ul>{designPlan.parts.map((part) => <li key={part}>{part}</li>)}</ul></div><div><span>Konstruktionsregeln</span><ul>{designPlan.specifications.map((spec) => <li key={spec}>{spec}</li>)}</ul></div></div>
                    <div className="agent-manufacturing-plan">
                      <div className="manufacturing-head"><span>{designPlan.manufacturing.strategy === "multi-part" ? `${designPlan.manufacturing.printedParts.length} getrennte Druckteile` : designPlan.manufacturing.strategy === "print-in-place" ? "Print-in-Place-Aufbau" : "Einteiliger Aufbau"}</span><b>Einfacher Fertigungsaufbau</b></div>
                      <div className="manufacturing-columns">
                        <section className="not-printed"><span>Nicht drucken · separat einsetzen</span>{designPlan.manufacturing.sourcedComponents.length > 0 ? <ul>{designPlan.manufacturing.sourcedComponents.map((component) => <li key={component}>{component}</li>)}</ul> : <p>Keine zusätzlichen Kaufteile erforderlich.</p>}</section>
                        <section><span>Passungen & Verbindungen</span><ul>{designPlan.manufacturing.interfaces.map((entry) => <li key={entry}>{entry}</li>)}</ul></section>
                      </div>
                      <section className="assembly-sequence"><span>Montage in dieser Reihenfolge</span><ol>{designPlan.manufacturing.assemblySteps.map((step) => <li key={step}>{step}</li>)}</ol></section>
                    </div>
                    {designPlan.safetyNotes.length > 0 && <div className="agent-safety"><b>Vor der Fertigung prüfen</b>{designPlan.safetyNotes.map((note) => <span key={note}>{note}</span>)}</div>}
                    <button type="button" className={`approve-plan ${plannerApproved ? "approved" : ""}`} onClick={() => { setPlannerApproved(true); setError(""); }} disabled={plannerApproved}>{plannerApproved ? "✓ Produktplan übernommen" : "Diesen Aufbau verwenden"}</button>
                    <button type="button" className="restart-plan" onClick={startDesignPlanner} disabled={plannerBusy}>Antworten ändern</button>
                  </div>}
                </div>
              )}
              {plannerError && <div className="planner-error" role="alert">{plannerError}</div>}
            </div>
          ) : (
            <>
              <div className={`upload-zone ${imagePreview ? "has-image" : ""}`} onClick={() => !busy && fileRef.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); if (!busy) void handleImages(event.dataTransfer.files); }} role="button" tabIndex={0} onKeyDown={(event) => { if ((event.key === "Enter" || event.key === " ") && !busy) fileRef.current?.click(); }} aria-label="Bis zu vier Bilder für das 3D-Modell hochladen">
                <input ref={fileRef} type="file" accept="image/jpeg,image/png" multiple onChange={(event) => { if (event.target.files) void handleImages(event.target.files); }} hidden />
                {imagePreview ? (
                  <>
                    <div className={`upload-preview-grid views-${interpretedPreview ? 1 : imageDatas.length}`}>
                      {interpretedPreview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={interpretedPreview} alt="KI-Entwurf für die 3D-Kreation" />
                      ) : imageDatas.map((preview, index) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={preview} alt={index === 0 ? "Frontansicht für das 3D-Modell" : `Zusätzliche Ansicht ${index + 1}`} key={`${imageNames[index]}-${index}`} />
                      ))}
                    </div>
                    <div className="upload-replace"><b>{interpretedPreview ? "KI-Entwurf" : imageDatas.length > 1 ? `${imageDatas.length} Ansichten gewählt` : imageNames[0]}</b><span>Zum Ersetzen klicken</span></div>
                  </>
                ) : (
                  <><span className="upload-icon">＋</span><h3>1 bis 4 Bilder auswählen</h3><p>{selectedTemplate.inputHint}. Das erste Bild ist die Frontansicht. Weitere Winkel verbessern Rückseite und Proportionen deutlich.</p><small>JPG oder PNG · je maximal 8 MB</small></>
                )}
              </div>
              {imageData && <div className="image-strategy" role="radiogroup" aria-label="Bildverarbeitung">
                <button type="button" role="radio" aria-checked={imageStrategy === "accurate"} className={imageStrategy === "accurate" ? "active" : ""} onClick={() => { setImageStrategy("accurate"); setInterpretedPreview(""); resetResult(); }} disabled={busy}><b>Originalgetreu</b><small>{imageDatas.length > 1 ? "Alle Ansichten werden direkt verbunden" : "Dein Foto direkt in 3D umwandeln"}</small></button>
                <button type="button" role="radio" aria-checked={imageStrategy === "creative"} className={imageStrategy === "creative" ? "active" : ""} onClick={() => { setImageStrategy("creative"); setGenerationMode("quality"); setInterpretedPreview(""); resetResult(); }} disabled={busy || imageDatas.length > 1}><b>Kreativ gestalten</b><small>{isCreativeTemplate(selectedTemplate.id) ? `Spezialablauf für ${selectedTemplate.name}` : "Zuerst konsistente Mehransicht gestalten"}</small></button>
                {imageDatas.length > 1 && <p>Mehrere Ansichten werden immer originalgetreu verarbeitet. So entstehen die zuverlässigsten Proportionen.</p>}
              </div>}
              <p className="photo-prompt-help" id="ab3d-photo-prompt-help">{specialPhotoWorkflow
                ? <>Foto und gewählte Vorlage bestimmen hier den 3D-Entwurf. <strong>Beispiel:</strong> Ein scharfes Foto mit vollständig sichtbarem Hauptmotiv vor ruhigem Hintergrund.</>
                : creativeImage
                  ? <>Beschreibe konkret, wie die KI dein Foto vor der 3D-Erstellung verändern soll. <strong>Beispiel:</strong> «Den Hund als sitzende Figur mit runden Formen und breitem Sockel gestalten.»</>
                  : <>Die Fotos bestimmen die Form: Zeige ein einzelnes Objekt vollständig vor ruhigem Hintergrund. <strong>Beispiel:</strong> Dasselbe Objekt von vorn, seitlich und hinten bei ähnlichem Licht.</>}</p>
              {!specialPhotoWorkflow && (creativeImage || generationMode === "quality") && <label className="simple-photo-wish"><span>{creativeImage ? "Was möchtest du verändern?" : "Wünsche zur Farbe oder Oberfläche (optional)"}</span><textarea aria-describedby="ab3d-photo-prompt-help" value={customerWish} onChange={(event) => setCustomerWish(event.target.value.slice(0, 180))} rows={3} placeholder={creativeImage ? "Zum Beispiel: Den Hund als rundliche Figur mit breitem Sockel gestalten" : "Zum Beispiel: Eine matte Oberfläche in dunklem Blau"} disabled={busy} /></label>}
            </>
          )}

          {((mode === "image" && !(imageStrategy === "creative" && isCreativeTemplate(selectedTemplate.id))) || plannerApproved) && <div className="simple-style-picker">
            <h3>Wähle einen Stil</h3>
            <fieldset>
              <div className="visual-choice-grid style-choices">
                {(Object.keys(styles) as Array<keyof typeof styles>).map((item) => (
                  <button type="button" key={item} className={style === item ? "active" : ""} aria-pressed={style === item} onClick={() => setStyle(item)} disabled={busy}><i className={`style-swatch style-${item.toLowerCase()}`} /><span>{item}</span></button>
                ))}
              </div>
            </fieldset>
          </div>}

          {((mode === "image" && !(imageStrategy === "creative" && isCreativeTemplate(selectedTemplate.id))) || plannerApproved) && <details className="advanced-settings">
            <summary>Weitere Einstellungen <span>optional</span></summary>
            <div>
            <fieldset>
              <legend>Oberfläche</legend>
              <div className="visual-choice-grid surface-choices">
                {(Object.keys(surfaces) as Array<keyof typeof surfaces>).map((item) => (
                  <button type="button" key={item} className={surface === item ? "active" : ""} aria-pressed={surface === item} onClick={() => setSurface(item)} disabled={busy}><i className={`surface-swatch surface-${item.toLowerCase().replace(" ", "-")}`} /><span>{item}</span></button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>Farbwelt</legend>
              <div className="color-choice-grid">
                {(Object.keys(colorMoods) as Array<keyof typeof colorMoods>).map((item) => (
                  <button type="button" key={item} className={colorMood === item ? "active" : ""} aria-pressed={colorMood === item} onClick={() => setColorMood(item)} disabled={busy}><i className={`color-dot color-${item.toLowerCase().replace(" ", "-")}`} /><span>{item}</span></button>
                ))}
              </div>
            </fieldset>
            <label className="print-option"><input type="checkbox" checked={printReady} onChange={(event) => setPrintReady(event.target.checked)} disabled={busy} /><span><b>Für 3D-Druck optimieren</b><small>Stabile Basis und robuste Geometrie</small></span></label>
            <p className="advanced-summary">Dein Designauftrag: <b>{selectedTemplate.name}</b>, {style}, {surface}, {colorMood}.</p>
            </div>
          </details>}

          {inquiryOnly && (mode === "image" || plannerApproved) && <section className="studio-direct-inquiry" aria-labelledby="studio-direct-inquiry-heading">
            <h3 id="studio-direct-inquiry-heading">Schick deine Idee an AB3D.</h3>
            <p>Das 3D-Modell hier selbst zu erstellen ist noch nicht offen, auch nicht mit Tokens. Berk prüft deine Idee persönlich und nennt dir den Preis. Deine Anfrage ist unverbindlich.</p>
            <pre aria-label="Vorbereiteter Text deiner Anfrage" tabIndex={0}>{inquiryText}</pre>
            <div><a className="button primary" href={contactWhatsAppUrl("objects", inquiryText)} target="_blank" rel="noopener noreferrer">Per WhatsApp anfragen<NewTabHint /></a>
              <a className="button secondary" href={contactEmailUrl("objects", inquiryText)}>Per E-Mail anfragen</a></div>
            <small>Mit dem Klick geht dieser Text an WhatsApp oder dein E-Mail-Programm. Abgeschickt wird er erst, wenn du dort auf Senden drückst.{mode === "image" ? " Dein Foto fügst du dort selbst an." : ""}</small>
            {!signedIn && signInHref("/studio", "ab3d") && <small>Du hast bereits Zugang zur Modellerstellung? <a href={signInHref("/studio", "ab3d")!}>Anmelden</a></small>}
          </section>}

          {!inquiryOnly && (mode === "image" || plannerApproved) && <div className="generation-mode-picker">
            <div><span>Wie möchtest du starten?</span></div>
            <div>
              <button type="button" aria-pressed={generationMode === "fast"} className={generationMode === "fast" ? "active" : ""} onClick={() => setGenerationMode("fast")} disabled={busy || creativeImage}><b>Schnelle Vorschau</b><small>{creativeImage ? "Im Kreativmodus nicht verfügbar" : mode === "image" && imageDatas.length > 1 ? "Alle Ansichten, ohne Texturen" : "Leichtes Netz, ohne Texturen"}</small></button>
              <button type="button" aria-pressed={generationMode === "quality"} className={generationMode === "quality" ? "active" : ""} onClick={() => setGenerationMode("quality")} disabled={busy}><b>Finales Modell</b><small>{creativeImage && isCreativeTemplate(selectedTemplate.id) ? "Spezialmodell mit Material und Farbe" : "Texturen und feine Details"}</small></button>
            </div>
          </div>}

          {!inquiryOnly&&(mode==="image"||plannerApproved)&&<GalleryConsent studio="ab3d" value={galleryChoice} onChange={setGalleryChoice} disabled={busy}/>}
          {error && <div className="ai-error" role="alert">{error}</div>}
          {!inquiryOnly && (mode === "image" || plannerApproved) && <><div className="generation-actions"><button className="generate-button" onClick={generate} disabled={busy||!galleryChoiceValid(galleryChoice,"ab3d")}>{busy ? <><i className="spinner" /> KI arbeitet · {formatElapsed(elapsedSeconds)}</> : signedIn ? <><span>✦</span> {generationMode === "fast" ? "Schnellvorschau erstellen" : "3D-Design in bester Qualität"}{unlimited ? " · Launch-Pass" : ` · ${tokenCost} Token`}</> : <>Anmelden & Design starten</>}</button>{busy && <button type="button" className="stop-generation" onClick={stopWatching}>Überwachung stoppen</button>}</div>
          <p className="credit-note">{signedIn ? unlimited ? <><b>Launch-Pass aktiv · kein Tokenabzug</b></> : <>Dein Guthaben: <b>{tokenBalance ?? "–"} Design-Tokens</b> · Exakte Grössenskalierung: 1 Token{tokenBalance === 0 && <> · Eigene KI-Designs benötigen Tokens. <Link href="/konto#tokens-kaufen">Tokenpakete im Konto ansehen</Link>.</>}</> : <>Beispiele kannst du kostenlos ansehen. Eigene KI-Designs benötigen Tokens; neue Konten erhalten kein automatisches Gratisguthaben.</>}</p></>}
          <p className="studio-personal-help">Fragen zu deiner Idee oder zum Ergebnis? <a href="/kontakt" target="_blank" rel="noopener noreferrer">Persönliche 3D-Hilfe<NewTabHint /></a><small>Öffnet einen neuen Tab. Dein Studio bleibt hier geöffnet.</small></p>
        </div>

        <div className={`ai-output-panel state-${state}`}>
          <div className="viewer-topbar"><span><i className={busy ? "status-live" : ""} /> {statusText}</span><div>{startedAt > 0 && <b>{formatElapsed(elapsedSeconds)}</b>}{taskId && <small>ID {taskId.slice(0, 8)}</small>}</div></div>
          <div className="model-stage">
            {modelUrls.glb ? (
              <ModelViewer src={modelUrls.glb} poster={thumbnail} autoRotate={autoRotate} setAutoRotate={setAutoRotate} />
            ) : busy ? (
              <div className="generation-visual"><div className="scan-object"><span /><span /><span /><span /><span /></div><div className="scan-line" /><p>{state === "transforming" ? "Eigenständiges Design wird entwickelt" : state === "resizing" ? "Reale Abmessungen werden gesetzt" : "Form wird Schicht für Schicht aufgebaut"}</p></div>
            ) : (
              <div className="empty-viewer"><div className="wire-vase"><i /><i /><i /><i /><i /></div>{inquiryOnly ? <><p>Wir besprechen dein Modell persönlich</p><small>Du planst hier, AB3D prüft deine Anfrage</small></>
                : <><p>Dein echtes 3D-Modell erscheint hier</p><small>Mit der Maus drehen · Scrollen zum Zoomen</small></>}</div>
            )}
          </div>
          <div className="progress-area" hidden={inquiryOnly}><div><span>{statusText}</span><b>{Math.round(progress)}%</b></div><div className="process-stages">{displayedStages.map((stage, index) => <span key={stage} className={index < displayedActiveStage ? "done" : index === displayedActiveStage ? "active" : ""}><i>{index < displayedActiveStage ? "✓" : index + 1}</i>{stage}</span>)}</div><div className="progress-track"><i style={{ width: `${progress}%` }} /></div><small className="progress-note">{printPipeline ? "Die Druckprüfung kontrolliert Wasserdichtheit, Löcher, fehlerhafte Kanten und Wandstärken bei deiner Zielhöhe für FDM-Druck. Die finale Freigabe erfolgt vor der Fertigung." : "Du kannst diesen Tab geöffnet lassen. AB3D baut zuerst die Geometrie und danach – falls gewählt – Material und Farbe."}</small></div>

          {modelUrls.glb && (
            <div className="production-config">
              <div className="size-config">
                <label htmlFor="studio-target-height">Zielhöhe <b>{heightCm} cm</b></label>
                <input id="studio-target-height" aria-valuetext={`${heightCm} Zentimeter`} type="range" min={selectedTemplate.minHeight} max={selectedTemplate.maxHeight} step="1" value={heightCm} onChange={(event) => { if (inquiryPendingRef.current) return; setHeightCm(Number(event.target.value)); setScaledHeight(null); setPrintFilesReady(false); setPrintability(null); setProductionOrderId(""); setOrderMessage(""); }} disabled={busy || orderBusy} />
                <small>{printFilesReady && scaledHeight === heightCm ? "✓ GLB, STL und 3MF sind exakt skaliert und geprüft." : `Empfohlener Bereich für ${selectedTemplate.name}: ${selectedTemplate.minHeight}–${selectedTemplate.maxHeight} cm.`}</small>
                <button onClick={preparePrintFiles} disabled={busy || (printFilesReady && scaledHeight === heightCm)}>{busy && printPipeline ? "Druckpaket wird vorbereitet …" : `Druckpaket für ${heightCm} cm vorbereiten`}{unlimited ? " · Launch-Pass" : " · 2–3 Token"}</button>
              </div>
              <div className="price-config">
                <label>Material<select value={material} disabled={orderBusy} onChange={(event) => { if (inquiryPendingRef.current) return; setMaterial(event.target.value as "PLA" | "PETG"); setProductionOrderId(""); setOrderMessage(""); }}><option>PLA</option><option>PETG</option></select></label>
                <label>Finish<select value={finish} disabled={orderBusy} onChange={(event) => { if (inquiryPendingRef.current) return; setFinish(event.target.value as "Roh" | "Premium"); setProductionOrderId(""); setOrderMessage(""); }}><option>Roh</option><option>Premium</option></select></label>
                <label>Menge<input type="number" min="1" max="20" step="1" value={quantity} disabled={orderBusy} onChange={(event) => { if (inquiryPendingRef.current) return; setQuantity(Math.max(1, Math.min(20, Math.trunc(Number(event.target.value) || 1)))); setProductionOrderId(""); setOrderMessage(""); }} /></label>
                <div className="price-total"><span>Unverbindlicher Richtpreis</span><b>{quote ? money.format(quote.estimatedTotalCents / 100) : "Eingaben prüfen"}</b><small>Modell, Herstellung und endgültigen Preis prüft AB3D persönlich.</small></div>
              </div>
              {printability && <div className={`printability-report status-${printability.status}`}>
                <div><span>{printFilesReady ? "✓" : "!"}</span><p><b>{printFilesReady ? "Druckpaket bereit" : "Geometrie geprüft"}</b><small>{printRepaired ? "Geometrie wurde automatisch repariert." : printability.status === "healthy" ? "Die Geometrie ist sauber und geschlossen." : "Auffälligkeiten werden im Druckpaket repariert."}</small></p></div>
                <dl><div><dt>Wasserdicht</dt><dd>{printability.metrics.is_watertight ? "Ja" : "Nein"}</dd></div><div><dt>Löcher</dt><dd>{printability.metrics.holes}</dd></div><div><dt>Nicht-manifold</dt><dd>{printability.metrics.non_manifold_edges}</dd></div><div><dt>Fehlerflächen</dt><dd>{printability.metrics.degenerate_faces}</dd></div></dl>
                <p>Wandstärken bei {printability.intended_print?.height_mm ?? "–"} mm: {printability.thin_walls?.status === "healthy" ? "nach Anbieterprüfung unauffällig" : "Prüfung offen oder auffällig"} · FDM{printability.intended_print?.wall_thickness_mm ? ` · Prüfgrenze ${printability.intended_print.wall_thickness_mm} mm` : ""}</p>
              </div>}
            </div>
          )}

          {state === "complete" && (
            <><details className="production-inquiry-contact">
              <summary>Angaben für deine Anfrage <span>(optional)</span></summary>
              <p>Hilf AB3D, Rückfragen und eine passende Offerte vorzubereiten. Die Antwort geht an die E-Mail deines angemeldeten Kontos.</p>
              <fieldset disabled={orderBusy || Boolean(productionOrderId)}>
                <legend className="sr-only">Optionale Kontaktangaben für AB3D</legend>
                <label>Name<input name="inquiry-name" autoComplete="name" maxLength={120} value={inquiryDetails.name ?? ""} onChange={event => setInquiryDetails(current => ({ ...current, name: event.target.value }))} /></label>
                <label>Telefon<input name="inquiry-phone" type="tel" autoComplete="tel" maxLength={40} value={inquiryDetails.phone ?? ""} onChange={event => setInquiryDetails(current => ({ ...current, phone: event.target.value }))} /></label>
                <label>Land<select name="inquiry-country" autoComplete="country" value={inquiryDetails.country ?? ""} onChange={event => setInquiryDetails(current => ({ ...current, country: event.target.value === "CH" || event.target.value === "LI" ? event.target.value : undefined }))}><option value="">Bitte wählen (optional)</option><option value="CH">Schweiz</option><option value="LI">Liechtenstein</option></select></label>
                <label>Postleitzahl<input name="inquiry-postal-code" autoComplete="postal-code" inputMode="numeric" maxLength={4} value={inquiryDetails.postalCode ?? ""} onChange={event => setInquiryDetails(current => ({ ...current, postalCode: event.target.value }))} /></label>
                <label>Ort<input name="inquiry-city" autoComplete="address-level2" maxLength={120} value={inquiryDetails.city ?? ""} onChange={event => setInquiryDetails(current => ({ ...current, city: event.target.value }))} /></label>
                <label className="inquiry-note">Wünsche oder Rückfragen<textarea name="inquiry-note" maxLength={1000} rows={3} placeholder="Zum Beispiel Wunschfarbe, Einsatzzweck oder Fragen zum Modell" value={inquiryDetails.customerNote ?? ""} onChange={event => setInquiryDetails(current => ({ ...current, customerNote: event.target.value }))} /></label>
              </fieldset>
              <p>Die vollständige Lieferadresse wird erst vor einer späteren verbindlichen Bestellung benötigt.</p>
            </details>
            <div className="production-inquiry-disclosure">Mit „Unverbindlich bei AB3D anfragen“ sendest du dein Druckpaket und diese Angaben an AB3D zur persönlichen Prüfung. Dein Modell wird dadurch nicht öffentlich. <Link href="/recht/datenschutz" target="_blank" rel="noopener noreferrer">Datenschutz<NewTabHint /></Link></div>
            {orderError && <p className="production-inquiry-error" role="alert">{orderError}</p>}
            <div className="result-actions">
              <div>{modelUrls.glb && <a href={modelUrls.glb} download>{scaledHeight === heightCm ? `GLB · ${heightCm} cm` : "GLB herunterladen"}</a>}{printFilesReady && canDownload3d && modelUrls.stl && <a href={modelUrls.stl} download>STL · {heightCm} cm</a>}{printFilesReady && canDownload3d && modelUrls["3mf"] && <a href={modelUrls["3mf"]} download>3MF · {heightCm} cm</a>}{printFilesReady && !canDownload3d && <Link href="/konto#plaene">STL selbst laden · Abo wählen</Link>}</div>
              <button className="button light" type="button" onClick={createProductionOrder} disabled={!printFilesReady || scaledHeight !== heightCm || !quote || orderBusy || Boolean(productionOrderId)}>{orderBusy ? "Anfrage wird gespeichert …" : productionOrderId ? `Anfrage gespeichert · ${productionOrderId}` : printFilesReady ? "Unverbindlich bei AB3D anfragen" : "Zuerst Druckpaket vorbereiten"}</button>
            </div>{generationMode === "fast" && <div className="quality-upgrade"><div><b>Gefällt dir die Grundform?</b><span>Erstelle jetzt Material, Farben und die druckbaren STL-/3MF-Dateien.</span></div><button type="button" onClick={() => { setGenerationMode("quality"); workspaceRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" }); }}>Beste Qualität vorbereiten</button></div>}</>
          )}
          {state === "complete" && <div className="file-access-note"><b>Erst prüfen lassen, später fertigen.</b><span>Deine Anfrage ist unverbindlich und löst keine Zahlung oder Produktion aus. AB3D prüft zuerst Modell und Richtpreis. Eigene STL-/3MF-Downloads sind im 3D-Studio- oder Complete-Abo enthalten.</span>{/* Present before the inquiry is sent, so screen readers announce the confirmation; empty, it takes no space. */}
            <small role="status">{orderMessage ? `✓ ${orderMessage}` : null}</small></div>}
          {modelTaskId&&<Link className="gallery-collection-link" href="/sammlung">Deine gespeicherten 3D-Modelle ansehen →</Link>}
        </div>
      </div>

    </section>
  );
}

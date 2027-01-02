"use client";
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import CappatexPreparationPanel, { type CaptureSideHandle } from "./cappatex-preparation-panel";
import CappatexPromptHelper from "./cappatex-prompt-helper";
import NewTabHint from "../new-tab-hint";
import GalleryConsent from "../gallery-consent";
import { galleryChoiceValid, newGalleryDraft } from "../gallery-policy";
import { useSignIn } from "../sign-in-context";
import { confirmedOrderOptions, orderChoice, COUNTRY_NAMES, type OrderSide } from "./order-options";
import { initialPlacement, placementGeometry, type ArtworkSize, type Placement } from "../cappatex-print-profile";
import { clampPlacement, formatCm, motifBoxStyle, photoPrintAreaBox, placementSummary, printAreaChanged } from "../cappatex-placement-view";
import { catalogLabels, deliveredGroups, designProductStatus, productGroup, variantSummary, type CatalogView } from "./design-product-groups";
import { maximumPrintSizeCm, printSizeHelp } from "../cappatex-print-size";
import { compositionKey, emptyCompositionDraft, ownedMotif, preparationDesignIds, resumePreparation,
  type CompositionDraft, type OwnedMotif, type WorkingSide } from "../cappatex-resume";
import { hydrateSessionDraft, serializeSessionDraft, sessionDraftDesignIds } from "../cappatex-session-draft";
import { chooseColor, productFrontChoice, type MissingColorChoice } from "../cappatex-designer-choice";
import { knownLegacyMockup, resolveMockupAsset } from "../cappatex-mockup-assets";
import { accountDraftKey, assertDiscardTarget, conflictsWithLocalMotif, inspectLocalDraft, recoveryUrl, studioIdentity } from "../cappatex-recovery";
import { parsePreparationResponse } from "../cappatex-preparation-response";
import type { CappatexBlockedDesignProduct, CappatexDesignProduct } from "../cappatex-design-catalog";
import { prepareCustomerImage } from "../cappatex-upload-client";
import { designStateUrl, readDesignState, retainedPlacement, verifiedDesignSelection, rememberConfiguration, rememberedConfiguration, reconcileConfigurations,
  type ProductConfigurations } from "../cappatex-design-state";

const styles = ["Minimal", "Illustrativ", "Retro", "Streetwear"];
const canvasOptions = [["portrait", "Hochformat", "2048 × 3072 px"], ["square", "Quadratisch", "2048 × 2048 px"], ["landscape", "Querformat", "3072 × 2048 px"]] as const;
const ideaStarters = [
  "Ein Bergpanorama als kräftige Linienzeichnung in Schwarz, mittig, ohne Text",
  "Eine Retro-Sonne mit Wellen in Orange und Creme, rund angeordnet, ohne Text",
  "Abstrakte Formen in Kobaltblau und Schwarz im Streetwear-Stil, ohne Text",
  "Eine kleine Katze mit Sonnenbrille als Illustration, verspielt, ohne Text",
];
const UPLOAD_TYPES = ["image/png", "image/jpeg"];
const fileSize = (bytes: number) => bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
const money = (amount: number, currency: string) => new Intl.NumberFormat("de-CH", { style: "currency", currency }).format(amount);
const centimetres = (value: number) => value < .1 ? "<0.1" : new Intl.NumberFormat("de-CH", { maximumFractionDigits: 1 }).format(Math.floor(value * 10 + 1e-9) / 10);
type DesignVariant = CappatexDesignProduct["variants"][number];

const blockedKinds = { tshirt: "T-Shirt", tanktop: "Tanktop", hoodie: "Hoodie", sweatshirt: "Pullover", accessory: "Accessoire" };
const blockedReasons = {
  profile_expired: "Die Produktprüfung ist abgelaufen und muss erneuert werden.",
  verification_pending: "Verfügbarkeit, Druckfläche oder Produktansicht konnten noch nicht bestätigt werden.",
};
function checkedBlockedProducts(value: unknown, products: CappatexDesignProduct[]): CappatexBlockedDesignProduct[] {
  if (!Array.isArray(value) || value.length > 50) return [];
  const ids = new Set<string>();
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item) || Object.keys(item).length !== 4
      || typeof item.id !== "string" || !/^[a-z0-9][a-z0-9-]{0,99}$/i.test(item.id) || ids.has(item.id)
      || products.some(product => product.id === item.id) || typeof item.name !== "string" || !item.name.trim()
      || item.name.length > 160 || /[\u0000-\u001f\u007f-\u009f]/.test(item.name)
      || typeof item.kind !== "string" || !Object.hasOwn(blockedKinds, item.kind)
      || typeof item.reasonCode !== "string" || !Object.hasOwn(blockedReasons, item.reasonCode)) return [];
    ids.add(item.id);
  }
  return value as CappatexBlockedDesignProduct[];
}
// A product entry the studio can show at all. A list with any other entry is no readable answer (never an empty catalogue).
function readableProduct(item: unknown): item is CappatexDesignProduct {
  if (!item || typeof item !== "object" || Array.isArray(item)) return false;
  const product = item as Record<string, unknown>;
  return typeof product.id === "string" && typeof product.name === "string" && Array.isArray(product.variants)
    && product.variants.every(variant => Boolean(variant) && typeof variant === "object" && !Array.isArray(variant));
}
// Last answer of /api/cappatex/catalog. "unavailable" (no readable answer) is never shown as an empty catalogue. `view` and
// `orderable` (ids labelled «Bestellbar») come from catalogLabels; they only label, ordering stays with the server-checked
// preparation and checkout.
type CatalogNotice = { status: "loading" | "unavailable" | "loaded"; message: string; view: CatalogView; orderable: string[] };
const catalogPending = (status: "loading" | "unavailable"): CatalogNotice => ({ status, message: "", view: "empty", orderable: [] });

async function readOwnMotif(id: string) {
  const response = await fetch(`/api/cappatex/designs/${encodeURIComponent(id)}`, { cache: "no-store", signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error("Ein gespeichertes Motiv ist für dein Konto nicht verfügbar. Es wurde nichts neu erstellt.");
  return ownedMotif(await response.json(), id);
}

async function readCreatedMotif(response: Response, source: "generated" | "upload", canDownloadOriginal: boolean) {
  const data = await response.json().catch(() => { throw new Error("Die Antwort konnte nicht bestätigt werden. Bitte prüfe deine Sammlung vor einem weiteren Versuch."); });
  if (!response.ok) throw new Error(typeof data?.error === "string" ? data.error : "Das Motiv konnte nicht sicher gespeichert werden.");
  if (response.status !== 200) throw new Error("Das gespeicherte Motiv ist noch nicht bestätigt. Bitte prüfe deine Sammlung vor einem weiteren Versuch.");
  if (!data || typeof data !== "object" || Array.isArray(data) || data.format !== "png"
    || typeof data.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(data.sha256))
    throw new Error("Die Motivdatei konnte nicht vollständig bestätigt werden. Bitte prüfe deine Sammlung vor einem weiteren Versuch.");
  return ownedMotif({ ...data, previewUrl: data.image, source, canDownloadOriginal }, data.designId);
}

// The calibrated rectangle and the motif box come from one shared projection
// (app/cappatex-placement-view.ts, based on placementGeometry). No local formula.
const photoPrintArea = (variant: DesignVariant): CSSProperties => photoPrintAreaBox(variant.mockup);

function placedArtwork(variant: DesignVariant, artwork: ArtworkSize, placement: Placement): CSSProperties {
  return { position: "absolute", maxWidth: "none", ...(motifBoxStyle(variant.area, artwork, placement) || { display: "none" }) };
}


function MockupForeground({ variant, src }: { variant: DesignVariant; src: string }) {
  const photo = variant.mockup;
  return <>{photo.foreground?.map((polygon, index) => <img key={index} src={src} alt="" aria-hidden="true"
    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "fill", pointerEvents: "none",
      clipPath: `polygon(${polygon.map(([x, y]) => `${100 * x / photo.width}% ${100 * y / photo.height}%`).join(",")})` }} />)}</>;
}

function ProductComparisonCard({ product, orderingOpen, variant, placement, image, artwork, previewSize, active, disabled, onSelect }: {
  product: CappatexDesignProduct; orderingOpen: boolean; variant: DesignVariant; placement: Placement; image: string | null;
  artwork: ArtworkSize; previewSize: ArtworkSize; active: boolean; disabled: boolean; onSelect: () => void;
}) {
  const [loadedPhoto, setLoadedPhoto] = useState("");
  const [loadedMotif, setLoadedMotif] = useState("");
  const [failedPhoto, setFailedPhoto] = useState("");
  const identity = `${product.profileVersion}:${variant.shopifyVariantId}:${variant.mockup.url}`;
  const asset = resolveMockupAsset(variant.mockup);
  const legacy = knownLegacyMockup(variant.mockup);
  const photoSrc = asset.verified ? asset.src : legacy ? variant.mockup.url : null;
  const geometry = placementGeometry(variant.area, artwork, placement);
  const summary = placementSummary(variant.area, artwork, placement);
  const status = designProductStatus(product, orderingOpen);
  return <button type="button" className={`cappatex-product-card${active ? " active" : ""}`} aria-pressed={active}
    data-group={productGroup(product).id} disabled={disabled} onClick={onSelect}>
    <span className="cappatex-product-card-photo" style={{ aspectRatio: `${variant.mockup.width}/${variant.mockup.height}` }}>
      {photoSrc && <img key={identity} className="cappatex-card-blank" src={photoSrc} alt="" loading="lazy"
        onLoad={event => { if (event.currentTarget.naturalWidth === variant.mockup.width && event.currentTarget.naturalHeight === variant.mockup.height) {
          setLoadedPhoto(identity); setFailedPhoto("");
        } else { setLoadedPhoto(""); setFailedPhoto(identity); } }}
        onError={() => { setLoadedPhoto(""); setFailedPhoto(identity); }} />}
      {photoSrc && image && loadedPhoto === identity && <span className="cappatex-card-print-area" style={photoPrintArea(variant)}>
        <img key={image} src={image} alt="" style={{ ...placedArtwork(variant, artwork, placement), opacity: loadedMotif === image ? 1 : 0 }}
          onLoad={event => setLoadedMotif(event.currentTarget.naturalWidth === previewSize.width && event.currentTarget.naturalHeight === previewSize.height ? image : "")}
          onError={() => setLoadedMotif("")} />
      </span>}
      {photoSrc && loadedPhoto === identity && <MockupForeground variant={variant} src={photoSrc} />}
    </span>
    <span className="cappatex-product-card-name">{product.name}</span>
    <span className="cappatex-product-card-variant">Vorderseite · {variant.color} · {variant.size}</span>
    <span className="cappatex-product-card-range">{variantSummary(product).text}</span>
    {/* No aria-label here: it would replace «Gestaltbar» and «Bestellbar» in the card's accessible name. */}
    <span className="cappatex-product-badges">
      <span data-state={status.designable ? "yes" : "no"}>{status.designable ? "Gestaltbar" : "Nur ansehbar"}</span>
      <span data-state={status.orderable ? "yes" : "no"}>{status.orderable ? "Bestellbar" : "Noch nicht bestellbar"}</span>
    </span>
    <small className={image && !geometry.ok ? "cappatex-card-warning" : "cappatex-card-status"}>
      {!photoSrc ? "Produktfoto noch nicht bestätigt" : failedPhoto === identity ? "Produktfoto nicht verfügbar" : legacy ? "Ältere Anbieteransicht · noch nicht fest bestätigt" : image && !geometry.ok ? "Platzierung prüfen"
        : active ? "Wird angepasst" : "Ansehen & anpassen"}
      {image && summary.motifCm && <> · {summary.motifCm}</>}
      {image && summary.dpi !== null && <> · {summary.dpi} dpi</>}
    </small>
  </button>;
}

/**
 * A studio session belongs to one account. When "Erneut prüfen" is answered by another account, a sign-out or an
 * unconfirmed session, the session is replaced like after a reload in this tab: no motif, draft, selection or unsent
 * input of the previous account stays in memory or on screen. The new session only learns the draft key (never the
 * e-mail) of the account the previous one showed, so it can explain the change.
 */
export default function CappatexDesigner() {
  const [session, setSession] = useState<{ key: number; previousAccount: string | null }>({ key: 0, previousAccount: null });
  const restart = useCallback((previousAccount: string) => setSession(current => ({ key: current.key + 1, previousAccount })), []);
  return <StudioSession key={session.key} previousAccount={session.previousAccount} onRestart={restart} />;
}

function StudioSession({ previousAccount, onRestart }: { previousAccount: string | null; onRestart: (previousAccount: string) => void }) {
  const [stage, setStage] = useState<1 | 2 | 3>(1);
  const productPicker = useRef<HTMLDetailsElement | null>(null);
  const captureSide = useRef<CaptureSideHandle | null>(null);
  const [products, setProducts] = useState<CappatexDesignProduct[]>([]);
  const [blockedProducts, setBlockedProducts] = useState<CappatexBlockedDesignProduct[]>([]);
  // Notes about the restored design state; the catalogue answer is kept apart in `catalog`.
  const [message, setMessage] = useState("");
  const [catalog, setCatalog] = useState<CatalogNotice>(() => catalogPending("loading"));
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  // Account check of the latest pass. "unconfirmed" reads, shows and saves nothing account-bound; a retry loses nothing.
  const [accountState, setAccountState] = useState<"checking" | "confirmed" | "signed-out" | "unconfirmed">("checking");
  // Draft key of the account whose content this session may show. A retry answered by anyone else starts a new session.
  const shownAccount = useRef<string | null>(null);
  // A retry in this session after an account was shown: until its pass has finished for the same account, that account's
  // images, views and inputs stay mounted (nothing is deleted) but are hidden and inert. Any other answer starts a new session.
  const [veiled, setVeiled] = useState(false);
  const veilStatus = useRef<HTMLParagraphElement | null>(null);
  // An in-place «Erneut prüfen» of this session. Its button is disabled or replaced while the pass runs.
  const retried = useRef(false);
  const refocusAfterRestore = useRef(false);
  // After a restart: the explanation this session shows (another account, signed out, or the account notice).
  const explanation = useRef<HTMLElement | null>(null), explained = useRef(false);
  const holdExplanation = useCallback((element: HTMLElement | null) => { explanation.current = element; }, []);
  const [generationEnabled, setGenerationEnabled] = useState(false);
  const [pilotOwner, setPilotOwner] = useState(false);
  const [uploadEnabled, setUploadEnabled] = useState(false);
  // The account answer said: no token left. The server still decides on every request.
  const [noTokens, setNoTokens] = useState(false);
  const [source, setSource] = useState("prompt");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  // Local thumbnail of the chosen file only; nothing is uploaded until "Eigenes Bild übernehmen".
  const [localFilePreview, setLocalFilePreview] = useState("");
  const localFilePreviewRef = useRef("");
  const [dropActive, setDropActive] = useState(false);
  useEffect(() => () => { if (localFilePreviewRef.current) URL.revokeObjectURL(localFilePreviewRef.current); }, []);
  const [imageRights, setImageRights] = useState(false);
  const [uploadedArtwork, setUploadedArtwork] = useState(false);
  const [previewSize, setPreviewSize] = useState<ArtworkSize>({ width: 512, height: 768 });
  const [canDownloadHd, setCanDownloadHd] = useState(false);
  const [accountCanDownloadHd, setAccountCanDownloadHd] = useState(false);
  const [prompt, setPrompt] = useState("");
  const { signInHref } = useSignIn();
  const [style, setStyle] = useState("Minimal");
  const [canvas, setCanvas] = useState("portrait");
  const [confirmed, setConfirmed] = useState(false);
  const [galleryChoice,setGalleryChoice]=useState(newGalleryDraft);
  const [image, setImage] = useState<string | null>(null);
  const [artwork, setArtwork] = useState<ArtworkSize>({ width: 2048, height: 3072 });
  const [designId, setDesignId] = useState("");
  const shownDesignId = useRef("");
  useEffect(() => { shownDesignId.current = designId; }, [designId]);
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [side, setSide] = useState<"front" | "back">("front");
  const [photoUrl, setPhotoUrl] = useState("");
  const [selectedPlacement, setPlacement] = useState<Placement | null>(null);
  const [configurations, setConfigurations] = useState<ProductConfigurations>({});
  const [quantity, setQuantity] = useState(1);
  const [country, setCountry] = useState<"CH" | "LI">("CH");
  const [busy, setBusy] = useState("restore");
  const [error, setError] = useState("");
  const [creationError, setCreationError] = useState<{ source: "prompt" | "upload"; message: string } | null>(null);
  const previewPanel = useRef<HTMLElement | null>(null);
  const productTools = useRef<HTMLDivElement | null>(null);
  const [loadedArtwork, setLoadedArtwork] = useState("");
  const [loadedBlank, setLoadedBlank] = useState("");
  const [restorationComplete, setRestorationComplete] = useState(false);
  const [selectionNeedsReview, setSelectionNeedsReview] = useState(false);
  const [motifs, setMotifs] = useState<Record<string, OwnedMotif>>({});
  const [drafts, setDrafts] = useState<Record<string, CompositionDraft>>({});
  const [sessionKey, setSessionKey] = useState("");
  const [sessionNotice, setSessionNotice] = useState("");
  const [autosaveNotice, setAutosaveNotice] = useState("");
  const [restoreProblem, setRestoreProblem] = useState<{ kind: "load" | "invalid" | "conflict" | "saved"; hasLocalDraft: boolean; pending: boolean;
    preparationId?: string } | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const recoveryRaw = useRef<string | null | undefined>(undefined);
  const [missingColor, setMissingColor] = useState<(MissingColorChoice & { profileId: string; profileVersion: string }) | null>(null);
  const localRecoveryBlocked = Boolean(restoreProblem?.hasLocalDraft);
  const [productFilter, setProductFilter] = useState("all");
  const groups = useMemo(() => deliveredGroups(products), [products]);
  // What the product step tells the customer: unreachable, confirmed empty, design-only (ordering locked) or orderable
  // (see catalogLabels). Badges stay per product; in a mixed list the step says which ones are labelled «Bestellbar».
  const catalogView = catalog.status !== "loaded" ? catalog.status : catalog.view;
  const mixedCatalog = catalogView === "orderable" && products.some(item => !catalog.orderable.includes(item.id));
  // A filter for a group the server no longer delivers falls back to all products.
  const visibleFilter = groups.some(group => group.id === productFilter) ? productFilter : "all";
  // Print area of the variant/side before the last switch; shown until the customer confirms the new placement.
  const [areaNotice, setAreaNotice] = useState<{ key: string; text: string } | null>(null);

  const product = products.find(p => p.id === productId) || (selectionNeedsReview ? undefined : products[0]);
  const baseVariant = product?.variants.find(v => v.shopifyVariantId === variantId) || (selectionNeedsReview ? undefined : product?.variants[0]);
  const variant = useMemo(() => baseVariant && side === "back" && baseVariant.back ? { ...baseVariant, ...baseVariant.back } : baseVariant, [baseVariant, side]);
  const configurationProduct = product ? { ...product, id: side === "back" ? `${product.id}:back` : product.id } : undefined;
  const galleryPhoto = baseVariant?.photos?.find(photo => photo.url === photoUrl);
  const placement = useMemo(() => selectedPlacement || (variant ? initialPlacement(variant.area, artwork) : { x: .5, y: .5, scale: .5 }),
    [selectedPlacement, variant, artwork]);
  const geometry = variant ? placementGeometry(variant.area, artwork, placement) : null;
  const placementInfo = variant ? placementSummary(variant.area, artwork, placement) : null;
  const printHelp = image && variant ? printSizeHelp(artwork, variant.area) : null;
  const uploadExampleDpi = variant?.area.minDpi || 300;
  const uploadExample = maximumPrintSizeCm({ width: 2048, height: 3072 }, uploadExampleDpi)!;
  const blankIdentity = variant ? `${product?.id}:${product?.profileVersion}:${variant.shopifyVariantId}:${variant.mockup.url}` : "";
  const blankAsset = variant ? resolveMockupAsset(variant.mockup) : null;
  const legacyBlank = Boolean(variant && knownLegacyMockup(variant.mockup));
  const blankSrc = blankAsset?.verified ? blankAsset.src : legacyBlank ? variant!.mockup.url : null;
  const previewReady = Boolean(image && loadedArtwork === image && variant && blankSrc && loadedBlank === blankIdentity);
  const draftKey = product && baseVariant ? compositionKey(product.id, product.profileVersion, baseVariant.shopifyVariantId) : "";
  const storedDraft = useMemo(() => drafts[draftKey] || emptyCompositionDraft(), [drafts, draftKey]);
  const currentDraft: CompositionDraft = useMemo(() => designId ? { ...storedDraft,
    working: { ...storedDraft.working, [side]: { designId, placement: { ...placement } } } } : storedDraft, [storedDraft, designId, side, placement]);
  const capturedSide = currentDraft.selections.find(selection => selection.position === side);
  const capturedSideChanged = Boolean(capturedSide && (capturedSide.designId !== designId || capturedSide.placement.x !== placement.x
    || capturedSide.placement.y !== placement.y || capturedSide.placement.scale !== placement.scale));
  // Undo/redo only covers manual placement edits on the current product side; it never touches drafts or server state.
  const historyKey = `${draftKey}:${side}:${designId}`;
  const [placementHistory, setPlacementHistory] = useState<{ key: string; past: Placement[]; future: Placement[] }>({ key: "", past: [], future: [] });
  const history = placementHistory.key === historyKey ? placementHistory : { key: historyKey, past: [], future: [] };
  const lastPlacementEdit = useRef(0);
  const dragStart = useRef<{ pointerId: number; x: number; y: number; placement: Placement; width: number; height: number } | null>(null);
  const editPlacement = (next: Placement, coalesce = false) => {
    if (!variant) return;
    const now = Date.now();
    const merge = coalesce && now - lastPlacementEdit.current < 700 && history.past.length > 0;
    lastPlacementEdit.current = coalesce ? now : 0;
    setPlacementHistory({ key: historyKey, past: merge ? history.past : [...history.past.slice(-29), placement], future: [] });
    setPlacement(clampPlacement(variant.area, artwork, next));
    setAreaNotice(null);
  };
  const undoPlacement = () => { const previous = history.past.at(-1); if (!previous) return;
    setPlacementHistory({ key: historyKey, past: history.past.slice(0, -1), future: [placement, ...history.future] }); setPlacement(previous); };
  const redoPlacement = () => { const next = history.future[0]; if (!next) return;
    setPlacementHistory({ key: historyKey, past: [...history.past, placement], future: history.future.slice(1) }); setPlacement(next); };
  const canEditPlacement = Boolean(image && variant && !busy);
  // Confirmed ways to order this variant. No label or a contradictory catalogue answer means none, whatever the variant says.
  const orderOptions = useMemo(() => product && catalog.orderable.includes(product.id) ? confirmedOrderOptions(baseVariant) : [], [product, baseVariant, catalog.orderable]);
  // Captured sides are what will be saved; before the first capture the side on screen counts.
  const orderSides: OrderSide[] = currentDraft.selections.length ? currentDraft.selections.map(selection => selection.position) : [side];
  const order = orderChoice(orderOptions, country, quantity, orderSides);
  const orderHint = !product || !catalog.orderable.includes(product.id) ? ""
    : !orderOptions.length ? "Diese Variante ist gerade nicht bestellbar. Gestalten kannst du sie trotzdem."
    : side === "back" && !orderOptions.some(option => option.sideSets.some(set => set.includes("back"))) ? "Die Rückseite kannst du gestalten. Bestellbar ist zurzeit nur die Vorderseite." : "";
  // The operator can always save. A customer can save once the server confirms an order option for the product (the
  // checkout only starts from a saved state), and keeps already captured sides in view when that approval is gone.
  const showPreparation = Boolean((pilotOwner || (accountState === "confirmed" && product
    && (catalog.orderable.includes(product.id) || currentDraft.selections.length || currentDraft.receipt)))
    && product && variant && !localRecoveryBlocked);
  const loginHref = signInHref("/cappatex#studio", "cappatex");
  // Before a generation is paid for: say so when the motif cannot be put on an orderable product yet.
  const generationCaution = catalogView === "orderable" ? "" : `${catalogView === "loading" ? "Die Produkte werden noch geprüft."
    : catalogView === "unavailable" ? "Die Produkte sind gerade nicht erreichbar. Ob du dein Motiv auf ein Produkt setzen kannst, ist noch offen."
    : catalogView === "empty" ? "Zurzeit kannst du kein Produkt auswählen. Dein Motiv bleibt in deiner Sammlung, bestellen kannst du es noch nicht."
    : "Du kannst Produkte gestalten, aber noch nicht bestellen."} ${pilotOwner ? "Die Erstellung verursacht trotzdem API-Kosten." : "Die Erstellung kostet trotzdem 1 Design-Token."}`;
  const chooseUploadFile = (file: File | null) => {
    if (file && !UPLOAD_TYPES.includes(file.type)) { setError("Bitte wähle ein PNG- oder JPG-Bild."); return; }
    if (localFilePreviewRef.current) URL.revokeObjectURL(localFilePreviewRef.current);
    const url = file && typeof URL.createObjectURL === "function" ? URL.createObjectURL(file) : "";
    localFilePreviewRef.current = url; setLocalFilePreview(url);
    setUploadFile(file); setImageRights(false); setError(""); setCreationError(null);
  };
  const printQuality = geometry && variant && geometry.dpi !== undefined && Number.isFinite(geometry.dpi)
    ? geometry.dpi >= variant.area.minDpi * 1.5 ? "excellent" : geometry.dpi >= variant.area.minDpi ? "good" : "low" : null;
  const galleryHint = !galleryChoice.visibility ? "Bitte wähle, ob dein Motiv privat bleibt oder für die Galerie vorgeschlagen wird."
    : galleryChoice.visibility === "public" && !galleryChoice.rightsConfirmed ? "Bitte bestätige die Rechte für die Galerie."
    : !galleryChoiceValid(galleryChoice, "cappatex") ? "Bitte vervollständige die Angaben für deine Sammlung." : "";
  // Why this session started afresh, once its own account check has answered: another confirmed account or a sign-out.
  // An unconfirmed answer has the account notice; the same account again needs no explanation.
  const restart = !previousAccount ? null : accountState === "signed-out" ? "signed-out"
    : accountState === "confirmed" && sessionKey && sessionKey !== previousAccount ? "switched" : null;
  const generationHint = busy === "restore" ? "Dein Studio wird geladen …"
    : accountState === "unconfirmed" ? "Dein Konto konnte gerade nicht bestätigt werden. Prüfe es oben erneut."
    : accountState === "signed-out" ? loginHref ? "Bitte melde dich an, um ein Motiv zu erstellen." : "Motive kannst du erstellen, sobald die Anmeldung geöffnet ist."
    : !generationEnabled ? "Die KI-Erstellung ist für dein Konto noch nicht freigegeben."
    : busy === "generation" ? "Dein Motiv entsteht. Bitte lasse diese Seite geöffnet."
    : busy ? "Bitte warte, bis der aktuelle Vorgang abgeschlossen ist."
    : noTokens ? "Dein Guthaben ist 0. Für ein KI-Motiv brauchst du 1 Design-Token."
    : prompt.trim().length < 12 ? "Beschreibe deine Idee mit mindestens 12 Zeichen."
    : galleryHint || (!confirmed ? "Bitte bestätige vor der Erstellung die angezeigten Kosten." : "Alles bereit – du kannst dein Motiv erstellen.");
  const uploadHint = busy === "restore" ? "Dein Studio wird geladen …"
    : accountState === "unconfirmed" ? "Dein Konto konnte gerade nicht bestätigt werden. Prüfe es oben erneut."
    : accountState === "signed-out" ? loginHref ? "Bitte melde dich an, um ein eigenes Bild zu verwenden." : "Eigene Bilder kannst du verwenden, sobald die Anmeldung geöffnet ist."
    : !uploadEnabled ? "Der Bild-Upload ist für dein Konto noch nicht freigegeben."
    : busy === "upload" ? "Dein Bild wird geprüft und gespeichert …"
    : busy ? "Bitte warte, bis der aktuelle Vorgang abgeschlossen ist."
    : !uploadFile ? "Wähle zuerst eine PNG- oder JPG-Datei."
    : !imageRights ? "Bitte bestätige, dass du dein Bild verwenden und bedrucken lassen darfst."
    : galleryHint || "Alles bereit – du kannst dein Bild übernehmen.";

  function showProductPreview() {
    setStage(2);
    window.requestAnimationFrame(() => {
      const panel = previewPanel.current;
      if (!panel) return;
      panel.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
      panel.focus({ preventScroll: true });
    });
  }

  const showMotif = useCallback((motif: OwnedMotif, nextPlacement: Placement | null) => {
    setStage(2);
    setImage(motif.previewUrl); setDesignId(motif.designId); setArtwork({ width: motif.width, height: motif.height });
    setPreviewSize({ width: motif.previewWidth, height: motif.previewHeight }); setUploadedArtwork(motif.source === "upload");
    setCanDownloadHd(motif.canDownloadOriginal); setLoadedArtwork(current => current === motif.previewUrl ? current : "");
    setPlacement(nextPlacement); setPhotoUrl("");
  }, []);

  // Einstieg von der Startseite: übernimmt nur Text bzw. Quelle, startet nichts.
  const busyRef = useRef(busy);
  useEffect(() => { busyRef.current = busy; }, [busy]);
  useEffect(() => {
    const start = (event: Event) => {
      if (busyRef.current) return;
      const detail = (event as CustomEvent<{ prompt?: string; source?: "prompt" | "upload" }>).detail || {};
      if (detail.source === "upload" || detail.source === "prompt") setSource(detail.source);
      if (typeof detail.prompt === "string" && detail.prompt.trim()) setPrompt(detail.prompt.trim().slice(0, 500));
    };
    window.addEventListener("cappatex:start", start);
    return () => window.removeEventListener("cappatex:start", start);
  }, []);

  useEffect(() => {
    let active = true, catalogUnavailable = false, accountUnconfirmed = false, accountHd = false;
    // Motifs this pass could not read for the answering account. A shown motif among them leaves every view.
    const unreadMotifs = new Set<string>();
    const readMotif = (id: string) => readOwnMotif(id).catch((caught: unknown) => { unreadMotifs.add(id); throw caught; });
    async function restore() {
      const [catalogResponse, answer] = await Promise.all([
        fetch("/api/cappatex/catalog", { cache: "no-store", signal: AbortSignal.timeout(30_000) }).catch(() => null),
        fetch("/api/account", { cache: "no-store", signal: AbortSignal.timeout(30_000) })
          .then(async r => ({ status: r.status, body: r.status === 200 ? await r.json().catch(() => null) : null }))
          .catch(() => ({ status: null, body: null })),
      ]);
      if (!active) return;
      const identity = await studioIdentity(answer.status, answer.body);
      if (!active) return;
      // The account whose motif, draft or link this tab showed last: in this session or in the one before a restart.
      // A confirmed change or a sign-out removes its studio details from the address, also when an unconfirmed answer
      // came in between; its tab draft stays under its own key. An unconfirmed answer keeps the address, so a later
      // check restores everything. A fresh page knows no previous account: there the server judges the link.
      const lastAccount = shownAccount.current ?? previousAccount;
      if (lastAccount && identity.state !== "unconfirmed" && !(identity.state === "confirmed" && identity.key === lastAccount))
        window.history.replaceState(window.history.state, "", recoveryUrl(window.location.href, "local"));
      if (shownAccount.current && (identity.state !== "confirmed" || identity.key !== shownAccount.current)) {
        // Another account, a sign-out or an unconfirmed session answered this retry: a new session starts in this tab.
        active = false;
        onRestart(shownAccount.current);
        return;
      }
      const query = new URLSearchParams(window.location.search), restored = readDesignState(window.location.search);
      // Without a confirmed account nothing account-bound is read, shown or saved, also on the first load.
      accountUnconfirmed = identity.state === "unconfirmed";
      const account = identity.state === "confirmed" ? answer.body : null;
      accountHd = account?.account?.capabilities?.canDownloadHd === true;
      setAccountState(identity.state);
      setGenerationEnabled(account?.account?.cappatexGeneration?.enabled === true); setPilotOwner(account?.account?.cappatexGeneration?.pilotOwner === true);
      setNoTokens(account?.account?.cappatexGeneration?.pilotOwner !== true && account?.account?.unlimited !== true && account?.account?.tokenBalance === 0);
      setUploadEnabled(account?.account?.cappatexUpload?.enabled === true); setCanDownloadHd(accountHd); setAccountCanDownloadHd(accountHd);
      let storageKey = "", inspection: ReturnType<typeof inspectLocalDraft> = { kind: "empty", reference: null };
      if (identity.state === "confirmed") {
        shownAccount.current = storageKey = identity.key;
        try { recoveryRaw.current = window.sessionStorage.getItem(storageKey); inspection = inspectLocalDraft(recoveryRaw.current); }
        catch { setSessionNotice("Dein Browser erlaubt keine Sitzungssicherung. Speichere die Druckseiten vor dem Verlassen dieser Seite."); }
        if (!active) return;
        setSessionKey(storageKey);
      }
      const recovery = { kind: "load" as const, hasLocalDraft: inspection.kind !== "empty", pending: Boolean(inspection.reference?.pendingSignature) };
      if (recovery.hasLocalDraft) setRestoreProblem({ ...recovery, kind: inspection.kind === "invalid" ? "invalid" : "load" });
      const data = catalogResponse?.ok ? await catalogResponse.json().catch(() => null) : null;
      if (!active) return;
      if (!data || typeof data !== "object" || !Array.isArray(data.products) || !data.products.every(readableProduct)) {
        // No readable answer is not an empty catalogue. Product choice stays locked; a local tab draft stays untouched
        // until the catalogue answers. An owned motif from the link stays visible (read only, no placement on a product).
        catalogUnavailable = true;
        setProducts([]); setBlockedProducts([]); setCatalog(catalogPending("unavailable"));
        const motif = !accountUnconfirmed && inspection.kind === "empty" && restored.designId ? await readMotif(restored.designId).catch(() => null) : null;
        if (motif && active) { setMotifs({ [motif.designId]: motif }); showMotif(motif, null); }
        throw new Error("Der Produktkatalog konnte nicht bestätigt werden. Bereits freigegebene Motiv-Erstellung und Bildupload bleiben verfügbar; es wird nichts automatisch erstellt.");
      }
      const catalogProducts: CappatexDesignProduct[] = data.products, labels = catalogLabels(data);
      setProducts(catalogProducts);
      setCatalog({ status: "loaded", message: typeof data.message === "string" ? data.message : "", view: labels.view, orderable: labels.orderable });
      setBlockedProducts(catalogResponse?.status === 200 && account?.account?.cappatexGeneration?.pilotOwner === true
        ? checkedBlockedProducts(data.blockedProducts, catalogProducts) : []);
      // The catalogue may be shown; the motif from the link, a tab draft and saved states wait for a confirmed account.
      if (accountUnconfirmed) throw new Error("Dein Konto konnte gerade nicht bestätigt werden.");
      if (inspection.kind === "invalid" && !/^CPP-[a-f0-9]{32}$/.test(query.get("preparationId") || "")) {
        setRestoreProblem({ ...recovery, kind: "invalid" });
        throw new Error("Der lokale Tab-Entwurf ist beschädigt oder verwendet ein älteres Format. Er wird nicht automatisch überschrieben.");
      }
      const reference = inspection.reference;
      const intendedSide = reference && !restored.profileId ? reference.side : restored.side || "front";
      if (reference && !query.has("preparationId") && conflictsWithLocalMotif(reference, restored.designId, intendedSide)) {
        setRestoreProblem({ ...recovery, kind: "conflict" });
        throw new Error("Du hast ein anderes Motiv geöffnet. Im Tab liegt noch ein Entwurf mit eigenen Druckseiten. Wähle zuerst, welchen Stand du weiterbearbeiten möchtest.");
      }
      if (query.get("resume") === "1") {
        const id = query.get("preparationId") || "";
        if (!/^CPP-[a-f0-9]{32}$/.test(id)) throw new Error("Der Verweis auf die gespeicherten Druckseiten ist ungültig.");
        const response = await fetch(`/api/cappatex/preparations/${id}`, { cache: "no-store", signal: AbortSignal.timeout(30_000) });
        if (!response.ok) throw new Error("Dieser gespeicherte Stand ist für dein Konto nicht verfügbar.");
        const preparation = parsePreparationResponse(await response.json(), id);
        const own = await Promise.all(preparationDesignIds(preparation).map(readMotif));
        const verified = Object.fromEntries(own.map(motif => [motif.designId, motif]));
        if (inspection.kind === "invalid") {
          setRestoreProblem({ ...recovery, kind: "saved", preparationId: id });
          throw new Error("Der gespeicherte Stand und seine eigenen Motive wurden gelesen. Bevor du ihn als Kopie öffnest, entscheide bitte über den vorhandenen lokalen Tab-Entwurf. Dieser wird nicht automatisch ersetzt.");
        }
        const copy = resumePreparation(preparation, catalogProducts, verified, crypto.randomUUID());
        if (!active) return;
        setMotifs(verified); setProductId(copy.profileId); setVariantId(copy.variantId); setQuantity(copy.quantity); setCountry(copy.country); setSide(copy.side);
        setDrafts({ [compositionKey(copy.profileId, copy.profileVersion, copy.variantId)]: copy.draft });
        const working = copy.draft.working[copy.side]!; showMotif(verified[working.designId], working.placement);
        setSelectionNeedsReview(false); setMessage("Deine gespeicherten Druckseiten sind als neue Kopie geladen. Das Original bleibt unverändert.");
        const product = catalogProducts.find(p => p.id === copy.profileId)!, variant = product.variants.find(v => v.shopifyVariantId === copy.variantId)!;
        if (storageKey) try { window.sessionStorage.setItem(storageKey, serializeSessionDraft(product, variant, copy.draft, verified, copy.quantity, copy.country, copy.side)); }
        catch { setSessionNotice("Die Kopie ist im offenen Tab geladen. Die Sitzungssicherung ist nicht verfügbar; speichere vor dem Verlassen."); }
        const consumed = new URL(window.location.href); consumed.searchParams.delete("resume"); window.history.replaceState(window.history.state, "", consumed);
      } else if (reference && (!query.has("preparationId") || query.get("preparationId") === reference.receiptId || query.get("preparationId") === reference.copyOf)
        && (!restored.profileId || restored.profileId === reference.profileId)
        && (!restored.variantId || restored.variantId === reference.variantId)) {
        if (conflictsWithLocalMotif(reference, restored.designId, intendedSide)) {
          setRestoreProblem({ ...recovery, kind: "conflict" });
          throw new Error("Du hast ein anderes Motiv geöffnet. Im Tab liegt noch ein Entwurf mit eigenen Druckseiten. Wähle zuerst, welchen Stand du weiterbearbeiten möchtest.");
        }
        const ids = [...new Set([...sessionDraftDesignIds(reference), ...(restored.designId ? [restored.designId] : [])])];
        const own = await Promise.all(ids.map(readMotif)), verified = Object.fromEntries(own.map(motif => [motif.designId, motif]));
        const loaded = hydrateSessionDraft(reference, catalogProducts, verified);
        const activeSide = restored.profileId ? restored.side || "front" : reference.side;
        if (activeSide === "back" && !loaded.variant.back) throw new Error("Die Rückseite dieses Entwurfs ist nicht mehr verfügbar.");
        const working = loaded.draft.working[activeSide];
        if (!working) throw new Error("Die aktive Druckseite des Entwurfs ist unvollständig.");
        if (restored.designId) {
          const motif = verified[restored.designId], area = activeSide === "back" && loaded.variant.back ? loaded.variant.back.area : loaded.variant.area;
          loaded.draft.working[activeSide] = { designId: motif.designId, placement: restored.placement || (motif.designId === working.designId
            ? working.placement : initialPlacement(area, motif)) };
        }
        if (reference.receiptId) {
          const response = await fetch(`/api/cappatex/preparations/${reference.receiptId}`, { cache: "no-store", signal: AbortSignal.timeout(30_000) });
          if (response.ok) {
            const receipt = parsePreparationResponse(await response.json(), reference.receiptId);
            if (receipt.profileId === loaded.product.id && receipt.profileVersion === loaded.product.profileVersion
              && receipt.variant.shopifyVariantId === loaded.variant.shopifyVariantId) {
              loaded.draft.receipt = receipt;
              loaded.draft.savedSignature = JSON.stringify({ profileId: receipt.profileId, profileVersion: receipt.profileVersion,
                shopifyVariantId: receipt.variant.shopifyVariantId, quantity: receipt.quantity, country: receipt.country,
                sides: receipt.sides.map(s => ({ position: s.position, designId: s.designId, placement: s.placement })) });
            }
          }
        }
        if (!active) return;
        setMotifs(verified); setProductId(loaded.product.id); setVariantId(loaded.variant.shopifyVariantId);
        setSide(activeSide); setQuantity(query.has("quantity") ? restored.quantity : reference.quantity); setCountry(query.has("country") ? restored.country : reference.country);
        setDrafts({ [loaded.key]: loaded.draft }); const current = loaded.draft.working[activeSide]!; showMotif(verified[current.designId], current.placement);
        setSelectionNeedsReview(false); setMessage("Dein Tab-Entwurf wurde nach erneuter Konto- und Profilprüfung wiederhergestellt. Dauerhaft gespeichert sind nur ausdrücklich gespeicherte Druckseiten.");
      } else if (query.has("preparationId")) {
        const id = query.get("preparationId") || "";
        if (!/^CPP-[a-f0-9]{32}$/.test(id)) throw new Error("Der Verweis auf den gespeicherten Stand ist ungültig.");
        const response = await fetch(`/api/cappatex/preparations/${id}`, { cache: "no-store", signal: AbortSignal.timeout(30_000) });
        if (!response.ok) throw new Error("Der gespeicherte Stand ist für dein Konto nicht verfügbar.");
        const receipt = parsePreparationResponse(await response.json(), id);
        const own = await Promise.all([...new Set([...preparationDesignIds(receipt), ...(restored.designId ? [restored.designId] : [])])].map(readMotif));
        const verified = Object.fromEntries(own.map(motif => [motif.designId, motif]));
        if (inspection.kind === "invalid") {
          setRestoreProblem({ ...recovery, kind: "saved", preparationId: id });
          throw new Error("Der gespeicherte Stand und seine eigenen Motive wurden gelesen. Der vorhandene lokale Tab-Entwurf bleibt geschützt, bis du entscheidest, welchen Stand du weiterbearbeitest.");
        }
        const copy = resumePreparation(receipt, catalogProducts, verified, crypto.randomUUID());
        copy.draft.receipt = receipt; copy.draft.savedSignature = JSON.stringify({ profileId: receipt.profileId, profileVersion: receipt.profileVersion,
          shopifyVariantId: receipt.variant.shopifyVariantId, quantity: receipt.quantity, country: receipt.country,
          sides: receipt.sides.map(s => ({ position: s.position, designId: s.designId, placement: s.placement })) });
        delete copy.draft.copyOf;
        if (!active) return;
        setMotifs(verified); setProductId(copy.profileId); setVariantId(copy.variantId); setQuantity(copy.quantity); setCountry(copy.country); setSide(copy.side);
        setDrafts({ [compositionKey(copy.profileId, copy.profileVersion, copy.variantId)]: copy.draft });
        const current = copy.draft.working[copy.side]!; showMotif(verified[current.designId], current.placement);
        setMessage("Der gespeicherte Stand ist geladen. Nicht gespeicherte Änderungen waren ohne Sitzungssicherung nicht wiederherstellbar.");
      } else {
        const selection = verifiedDesignSelection(restored, catalogProducts);
        const motif = restored.designId ? await readMotif(restored.designId) : null;
        if (!active) return;
        setQuantity(restored.quantity); setCountry(restored.country); setProductId(selection.profileId); setVariantId(selection.variantId);
        setSide(selection.side); setPlacement(selection.placement || null); setSelectionNeedsReview(selection.requiresSelection);
        setConfigurations(reconcileConfigurations(catalogProducts, restored.configurations || {}));
        if (selection.requiresSelection) setError("Die gespeicherte Produktvariante ist nicht mehr verfügbar oder das Druckprofil wurde geändert. Bitte wähle Produkt und Variante erneut.");
        if (motif) { setMotifs({ [motif.designId]: motif }); showMotif(motif, selection.placement || null); }
      }
      if (active) setRestoreProblem(null);
    }
    // An unreachable catalogue and an unconfirmed account are explained by their own notices with "Erneut prüfen"; the
    // recovery panel stays for local-draft decisions and for sources that failed after the catalogue answered.
    restore().catch(caught => {
      if (!active) return;
      // A motif this pass could not read again leaves every view (preview, editor, product cards). Link and tab draft stay
      // untouched, so a later successful check shows it again.
      if (unreadMotifs.size) {
        setMotifs(current => Object.fromEntries(Object.entries(current).filter(([id]) => !unreadMotifs.has(id))));
        if (unreadMotifs.has(shownDesignId.current)) {
          setImage(null); setDesignId(""); setLoadedArtwork(""); setUploadedArtwork(false); setCanDownloadHd(accountHd); setPlacement(null); setPhotoUrl("");
        }
      }
      if (!catalogUnavailable && !accountUnconfirmed) setRestoreProblem(current => current || { kind: "load", hasLocalDraft: false, pending: false });
      setSelectionNeedsReview(true);
      if (catalogUnavailable || !accountUnconfirmed) setError(caught instanceof Error ? caught.message : "Der Gestaltungsstand konnte nicht sicher geladen werden.");
    })
      .finally(() => {
        if (!active) return;
        // The pass has finished in this session (for the same account after a retry). If the status line still holds the
        // focus, or the focus was lost with the «Erneut prüfen» just used, it goes to a «Erneut prüfen» that is offered
        // again, otherwise to the current step. A focus the person has moved elsewhere stays there.
        const focused = document.activeElement;
        const refocus = (veilStatus.current !== null && focused === veilStatus.current) || (retried.current && (!focused || focused === document.body));
        retried.current = false;
        refocusAfterRestore.current = refocus;
        setBusy(""); setRestorationComplete(true); setVeiled(false);
      });
    return () => { active = false; };
  }, [showMotif, restoreAttempt, onRestart, previousAccount]);

  useEffect(() => {
    // Runs after the finished pass is on the page. A frame timer could fire before that on a busy device, while the
    // offered «Erneut prüfen» is still disabled or missing, and the focus was lost.
    if (busy || !refocusAfterRestore.current) return;
    refocusAfterRestore.current = false;
    const studio = document.getElementById("studio"), stage = studio?.getAttribute("data-stage");
    const retry = Array.from(studio?.querySelectorAll<HTMLButtonElement>("[data-retry]") ?? []).find(button => !button.closest("[hidden]") && !button.disabled);
    (retry ?? document.getElementById(stage === "1" ? "cappatex-motif" : stage === "3" ? "cappatex-save" : "cappatex-product"))?.focus({ preventScroll: true });
  }, [busy]);

  useEffect(() => {
    // The "Erneut prüfen" that started this session left with the previous one. Once this session's first check has
    // answered, its explanation comes into view and takes the focus, also on narrow screens where it would otherwise
    // stay under the sticky header.
    if (!previousAccount || !restorationComplete || explained.current) return;
    explained.current = true;
    window.requestAnimationFrame(() => {
      explanation.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "center" });
      explanation.current?.focus({ preventScroll: true });
    });
  }, [previousAccount, restorationComplete]);

  useEffect(() => {
    if (!restorationComplete || !sessionKey || localRecoveryBlocked || selectionNeedsReview || !product || !baseVariant || !designId) return;
    let notice = "";
    try {
      window.sessionStorage.setItem(sessionKey, serializeSessionDraft(product, baseVariant, currentDraft, motifs, quantity, country, side));
    } catch {
      notice = "Die letzte Änderung konnte nicht im Tab gesichert werden. Lass diese Seite geöffnet und speichere deine übernommenen Druckseiten, bevor du sie verlässt. Bereits gespeicherte Stände bleiben erhalten.";
    }
    let active = true;
    queueMicrotask(() => { if (active) setAutosaveNotice(notice); });
    return () => { active = false; };
  }, [restorationComplete, sessionKey, localRecoveryBlocked, selectionNeedsReview, product, baseVariant, designId, currentDraft, motifs, quantity, country, side]);

  useEffect(() => {
    if (!restorationComplete || !designId || selectionNeedsReview) return;
    const url = designStateUrl(window.location.href, { designId, profileId: product?.id || productId,
      variantId: variant?.shopifyVariantId || variantId, placement, quantity, country, side,
      configurations: product && variant ? rememberConfiguration(configurations, { ...product, id: side === "back" ? `${product.id}:back` : product.id }, variant.shopifyVariantId, placement) : configurations });
    window.history.replaceState(window.history.state, "", url);
  }, [restorationComplete, selectionNeedsReview, designId, product, productId, variant, variantId, placement, quantity, country, configurations, side]);

  function recheckStudio(action: "retry" | "local" = "retry") {
    if (busy) return;
    setBusy("restore");
    const target = recoveryUrl(window.location.href, action, motifs[designId]?.designId || "");
    window.history.replaceState(window.history.state, "", target);
    if (action === "retry" && (catalog.status === "unavailable" || accountState === "unconfirmed")) {
      // Nothing after the catalogue or account check ran. Repeat the same restore in this tab from the same link and the
      // unchanged tab draft. If the same account answers, the motif shown here, the current step and unsent inputs stay;
      // any other answer starts a new session (see CappatexDesigner). Only reads; nothing is created or saved.
      // While the check runs, whatever this session showed for its account is out of sight and focus. The «Erneut prüfen»
      // just used is hidden or replaced, so the status line holds the focus meanwhile.
      retried.current = true;
      if (shownAccount.current !== null) {
        setVeiled(true);
        window.requestAnimationFrame(() => veilStatus.current?.focus({ preventScroll: true }));
      }
      setError(""); setMessage(""); setRestorationComplete(false); setSelectionNeedsReview(false);
      setCatalog(catalogPending("loading"));
      setRestoreAttempt(attempt => attempt + 1);
      return;
    }
    window.location.reload();
  }

  async function discardLocalDraft() {
    if (busy || !confirmDiscard || !sessionKey || !restoreProblem?.hasLocalDraft || recoveryRaw.current === undefined || recoveryRaw.current === null) return;
    setBusy("recovery");
    try {
      const response = await fetch("/api/account", { cache: "no-store", signal: AbortSignal.timeout(30_000) });
      if (!response.ok) throw new Error("Dein aktuelles Konto konnte nicht bestätigt werden. Der lokale Entwurf bleibt erhalten.");
      const account = await response.json();
      assertDiscardTarget(sessionKey, await accountDraftKey(account?.account?.email), recoveryRaw.current, window.sessionStorage.getItem(sessionKey));
      window.sessionStorage.removeItem(sessionKey);
      const target = recoveryUrl(window.location.href, "retry", motifs[designId]?.designId || "");
      window.history.replaceState(window.history.state, "", target);
      window.location.reload();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Der lokale Entwurf konnte nicht verworfen werden. Es wurde nichts gelöscht."); setBusy(""); }
  }

  function rememberDraft() {
    return draftKey && designId ? { ...drafts, [draftKey]: currentDraft } : drafts;
  }

  // After a change that replaces the photo or the print area (side, colour, size, product) bring the
  // shown photo back into view when it is covered (phones: the inspector sheet slides over the sticky
  // photo) or cut off by the window (desktop: after choosing in the long product list), but only when
  // scrolling to the editor can improve that; a photo taller than the window does not make it jump.
  function revealPhoto() {
    window.requestAnimationFrame(() => {
      const tools = productTools.current, canvas = tools?.querySelector<HTMLElement>(".cappatex-canvas");
      const photo = Array.from(canvas?.querySelectorAll<HTMLElement>(".cappatex-blank-photo, .cappatex-provider-photo") || [])
        .find(item => item.getBoundingClientRect().width > 0);
      if (!tools || !canvas || !photo) return;
      const rect = photo.getBoundingClientRect(), x = rect.left + rect.width / 2;
      const covered = [rect.top + 2, rect.top + rect.height / 2, rect.bottom - 2].some(y => {
        if (y < 0 || y > window.innerHeight) return false;
        const hit = document.elementFromPoint(x, y);
        return !hit || !photo.contains(hit);
      });
      if (!covered && rect.top >= 0 && rect.bottom <= window.innerHeight) return;
      // Where the photo sits once the editor is scrolled to its start: below the sticky header, at the canvas's sticky top.
      const settledTop = Math.max(parseFloat(window.getComputedStyle(tools).scrollMarginTop) || 0, parseFloat(window.getComputedStyle(canvas).top) || 0)
        + rect.top - canvas.getBoundingClientRect().top;
      if (!covered && Math.abs(settledTop - rect.top) < 2) return;
      tools.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
    });
  }

  function goToStage(next: 1 | 2 | 3) {
    if (busy || (next === 3 && (!image || !product || !variant || selectionNeedsReview || localRecoveryBlocked))) return;
    setStage(next);
    if (next === 3) setPhotoUrl("");
    window.requestAnimationFrame(() => {
      // Without a product the explanation and its next action come first; the panel below would push them under the header.
      const target = document.getElementById(next === 1 ? "cappatex-motif" : next === 3 ? "cappatex-save" : products.length ? "cappatex-product" : "cappatex-catalog");
      target?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
      target?.focus({ preventScroll: true });
    });
  }

  function selectDraftLink(draft: CompositionDraft) {
    const url = new URL(window.location.href), id = draft.receipt?.id || draft.copyOf;
    if (id) url.searchParams.set("preparationId", id); else url.searchParams.delete("preparationId");
    url.searchParams.delete("resume"); window.history.replaceState(window.history.state, "", url);
  }

  function selectProduct(nextProduct: CappatexDesignProduct) {
    if (localRecoveryBlocked) { setError("Bitte entscheide zuerst, ob du den lokalen Tab-Entwurf erneut prüfst oder verwirfst."); return; }
    const updated = product && variant && !selectionNeedsReview
      ? rememberConfiguration(configurations, configurationProduct!, variant.shopifyVariantId, placement) : configurations;
    const saved = rememberedConfiguration(nextProduct, updated);
    const remembered = rememberDraft();
    const choice = productFrontChoice(nextProduct, nextProduct.id === product?.id ? baseVariant?.shopifyVariantId : saved?.variantId,
      remembered, motifs, { motif: motifs[designId] || null, artwork, placement: saved?.placement });
    if (!choice.ok) { setError(choice.reason); return; }
    const next = choice.variant, key = compositionKey(nextProduct.id, nextProduct.profileVersion, next.shopifyVariantId);
    const target = remembered[key] || emptyCompositionDraft();
    const working = choice.motif ? { designId: choice.motif.designId, placement: choice.placement } : undefined;
    setDrafts({ ...remembered, [key]: { ...target, working: { ...target.working, ...(working ? { front: working } : {}) } } });
    selectDraftLink(target);
    setConfigurations(updated); setProductId(nextProduct.id); setVariantId(next.shopifyVariantId); setSide("front"); setPhotoUrl("");
    if (working) showMotif(motifs[working.designId], working.placement); else setPlacement(saved?.placement || null);
    setSelectionNeedsReview(false); setMissingColor(null); setError("");
    // Another product has its own print area: a placement is never carried over silently.
    setAreaNotice(working && !choice.remembered && !saved?.placement ? { key: `${key}:front`,
      text: `Eigene Druckfläche für ${nextProduct.name} (${next.size}): ${formatCm(next.area.widthMm)} × ${formatCm(next.area.heightMm)} cm. Dein Motiv wurde passend und zentriert eingefügt.` } : null);
    revealPhoto();
  }

  function selectVariant(nextProduct: CappatexDesignProduct, nextId: string) {
    if (localRecoveryBlocked) return;
    const matches = nextProduct.variants.filter(v => v.shopifyVariantId === nextId), next = matches[0];
    if (matches.length !== 1 || !next || next.available !== true) { setError("Die gewählte Variante ist nicht eindeutig verfügbar. Deine bisherige Auswahl bleibt erhalten."); return; }
    setMissingColor(null);
    const remembered = rememberDraft(), key = compositionKey(nextProduct.id, nextProduct.profileVersion, next.shopifyVariantId);
    const nextSide = side === "back" && !next.back ? "front" : side;
    const target = remembered[key] || { ...emptyCompositionDraft(), working: next.back ? { ...currentDraft.working }
      : { ...(currentDraft.working.front ? { front: currentDraft.working.front } : {}) } };
    const nextArea = nextSide === "back" && next.back ? next.back.area : next.area;
    // Only the same product side keeps its relative placement (Printify scales per size).
    // A back placement is never moved onto a front print area.
    const working = target.working[nextSide] || (designId ? { designId,
      placement: (nextSide === side ? retainedPlacement(product?.id, nextProduct.id, placement) : null) || initialPlacement(nextArea, artwork) } : undefined);
    if (working && !motifs[working.designId]) { setError("Das Motiv dieses Entwurfs muss erneut für dein Konto geladen werden."); return; }
    setDrafts({ ...remembered, [key]: { ...target, working: { ...target.working, ...(working ? { [nextSide]: working } : {}) } } });
    selectDraftLink(target);
    setProductId(nextProduct.id); setVariantId(next.shopifyVariantId); setPhotoUrl("");
    setSide(nextSide);
    const nextPlacement = working?.placement || null;
    setPlacement(nextPlacement);
    if (working) showMotif(motifs[working.designId], working.placement);
    setConfigurations(current => rememberConfiguration(current, { ...nextProduct, id: nextSide === "back" ? `${nextProduct.id}:back` : nextProduct.id }, next.shopifyVariantId,
      nextPlacement || initialPlacement(nextArea, artwork)));
    setSelectionNeedsReview(false); setError("");
    const previousArea = variant?.area;
    setAreaNotice({ key: `${compositionKey(nextProduct.id, nextProduct.profileVersion, next.shopifyVariantId)}:${nextSide}`,
      text: nextSide !== side ? "Für diese Variante ist nur die Vorderseite geprüft. Der Entwurf mit Rückseite bleibt bei seiner bisherigen Variante erhalten."
        : printAreaChanged(previousArea, nextArea) ? `Neue Druckfläche für ${next.size}: ${formatCm(nextArea.widthMm)} × ${formatCm(nextArea.heightMm)} cm statt ${formatCm(previousArea!.widthMm)} × ${formatCm(previousArea!.heightMm)} cm. Position und relative Grösse bleiben gleich. Bitte prüfen und die Seite erneut übernehmen.`
        : `${next.color} · ${next.size}: gleiche Druckfläche, Position und Grösse bleiben erhalten. Bitte die Seite erneut übernehmen.` });
    revealPhoto();
  }
  function selectSide(nextSide: "front" | "back") {
    if (!product || !baseVariant || !variant || (nextSide === "back" && !baseVariant.back)) return;
    const updated = rememberConfiguration(configurations, configurationProduct!, variant.shopifyVariantId, placement);
    const target = { ...product, id: nextSide === "back" ? `${product.id}:back` : product.id };
    const saved = rememberedConfiguration(target, updated);
    const remembered = rememberDraft(), targetDraft = remembered[draftKey] || emptyCompositionDraft();
    const area = nextSide === "back" && baseVariant.back ? baseVariant.back.area : baseVariant.area;
    const working: WorkingSide | undefined = targetDraft.working[nextSide] || (designId ? { designId,
      placement: saved?.variantId === variant.shopifyVariantId ? saved.placement : initialPlacement(area, artwork) } : undefined);
    if (working && !motifs[working.designId]) { setError("Das Motiv dieser Druckseite ist für dein Konto noch nicht bestätigt."); return; }
    setDrafts({ ...remembered, [draftKey]: { ...targetDraft, working: { ...targetDraft.working, ...(working ? { [nextSide]: working } : {}) } } });
    setConfigurations(updated); setSide(nextSide); setPhotoUrl("");
    if (working) showMotif(motifs[working.designId], working.placement);
    else setPlacement(saved?.variantId === variant.shopifyVariantId ? saved.placement : null);
    setError("");
    revealPhoto();
  }
  async function generate() {
    if (!confirmed || !generationEnabled || busy || !galleryChoiceValid(galleryChoice,"cappatex")) return;
    setBusy("generation"); setError(""); setCreationError(null);
    try {
      const response = await fetch("/api/cappatex", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, style, canvas, confirmGeneration: confirmed,galleryChoice }) });
      const motif = await readCreatedMotif(response, "generated", accountCanDownloadHd);
      setMotifs(current => ({ ...current, [motif.designId]: motif }));
      const nextPlacement = variant ? initialPlacement(variant.area, motif) : null;
      showMotif(motif, nextPlacement);
      if (draftKey && nextPlacement) setDrafts({ ...rememberDraft(), [draftKey]: { ...currentDraft,
        working: { ...currentDraft.working, [side]: { designId: motif.designId, placement: nextPlacement } } } });
      setGalleryChoice(newGalleryDraft());setConfirmed(false);
      setPreviewSize({ width: motif.previewWidth, height: motif.previewHeight });
      setUploadedArtwork(false); setLoadedArtwork(""); setPhotoUrl("");
      showProductPreview();
    } catch (caught) { setCreationError({ source: "prompt", message: caught instanceof Error ? caught.message : "Bilddienst nicht erreichbar." }); }
    finally { setBusy(""); }
  }
  async function upload() {
    if (!uploadFile || !imageRights || !uploadEnabled || busy || !galleryChoiceValid(galleryChoice,"cappatex")) return;
    setBusy("upload"); setError(""); setCreationError(null);
    try {
      const file = await prepareCustomerImage(uploadFile);
      const response = await fetch("/api/cappatex/upload", { method: "POST", headers: { "Content-Type": "image/png", "X-Cappatex-Image-Rights": "confirmed","X-Gallery-Choice":encodeURIComponent(JSON.stringify(galleryChoice)) }, body: file });
      const motif = await readCreatedMotif(response, "upload", true);
      setMotifs(current => ({ ...current, [motif.designId]: motif }));
      const nextPlacement = variant ? initialPlacement(variant.area, motif) : null;
      showMotif(motif, nextPlacement);
      if (draftKey && nextPlacement) setDrafts({ ...rememberDraft(), [draftKey]: { ...currentDraft,
        working: { ...currentDraft.working, [side]: { designId: motif.designId, placement: nextPlacement } } } });
      setGalleryChoice(newGalleryDraft());
      setPreviewSize({ width: motif.previewWidth, height: motif.previewHeight });
      setUploadedArtwork(true); setLoadedArtwork(""); setPhotoUrl("");
      showProductPreview();
    } catch (caught) { setCreationError({ source: "upload", message: caught instanceof Error ? caught.message : "Das Bild konnte nicht verarbeitet werden." }); }
    finally { setBusy(""); }
  }
  const editSide = (position: "front" | "back") => { selectSide(position); goToStage(2); };
  const reviewSummary = <div className="cappatex-review-summary">
        <div className="cappatex-review-product"><strong>{product?.name}</strong><span>{variant?.color} · {variant?.size}</span><button type="button" disabled={Boolean(busy)} onClick={() => goToStage(2)}>Produkt ändern</button></div>
        {variant && <p className="cappatex-reference-note">Druckfläche {variant.size}: {formatCm(baseVariant!.area.widthMm)} × {formatCm(baseVariant!.area.heightMm)} cm vorne
          {baseVariant?.back ? <>, {formatCm(baseVariant.back.area.widthMm)} × {formatCm(baseVariant.back.area.heightMm)} cm hinten</> : null}
          {product?.mockupReferenceSize ? <> · Produktfotos in Referenzgrösse {product.mockupReferenceSize}</> : null}</p>}
        {image && geometry && !geometry.ok && <p className="cappatex-error" role="alert">{geometry.reason} Öffne „Produkt ändern“, um die Platzierung zu korrigieren.</p>}
        {legacyBlank && <p className="cappatex-profile-note">Ältere Anbieteransicht · Verkauf bis zur Bestätigung gesperrt.</p>}
        {variant && <div className="cappatex-order-config">
            <label>Menge<select disabled={Boolean(busy)} value={quantity} onChange={e => { setQuantity(Number(e.target.value)); }}>{order.quantities.map(item => <option key={item.value} value={item.value}>{item.value}{item.confirmed ? "" : " · nicht bestellbar"}</option>)}</select></label>
            <label>Lieferland<select disabled={Boolean(busy)} value={country} onChange={e => { setCountry(e.target.value === "LI" ? "LI" : "CH"); }}>{order.countries.map(item => <option key={item.value} value={item.value}>{COUNTRY_NAMES[item.value]}{item.confirmed ? "" : " · nicht bestellbar"}</option>)}</select></label>
            <div><small>{variant.price ? "Artikelpreis · zzgl. Versand" : "Gestaltungsvorschau"}</small><strong>{variant.price ? money(Number(variant.price.amount) * quantity, variant.price.currencyCode) : `${quantity} Artikel ausgewählt`}</strong></div>
          </div>
        }
        {variant && <p className="cappatex-order-state" data-order-state={order.state} role="status">{order.text}</p>}
        </div>;

  return <section className="cappatex-flow cappatex-guided" id="studio" data-stage={stage}>
    <div className="cappatex-flow-intro"><p className="eyebrow">Dein Designstudio</p><h2>Von deiner Idee<br />zu deinem Produkt.</h2>
      <p>Ein Schritt nach dem anderen. Du behältst die Kontrolle.</p></div>
    <ol className="cappatex-flow-steps" aria-label="Deine Gestaltung in drei Schritten">
      <li><button type="button" disabled={Boolean(busy)} aria-current={stage === 1 ? "step" : undefined} onClick={() => goToStage(1)}><span>1</span><b>Motiv</b><small>Deine Idee gestalten</small></button></li>
      <li><button type="button" disabled={Boolean(busy)} aria-current={stage === 2 ? "step" : undefined} onClick={() => goToStage(2)}><span>2</span><b>Produkt</b><small>Auswählen & platzieren</small></button></li>
      <li><button type="button" disabled={Boolean(busy) || !image || !product || !variant || selectionNeedsReview || localRecoveryBlocked} aria-current={stage === 3 ? "step" : undefined} onClick={() => goToStage(3)}><span>3</span><b>Prüfen</b><small>Druckseiten speichern</small></button></li>
    </ol>
    {restoreProblem && <section className="cappatex-profile-note" aria-labelledby="cappatex-recovery-heading" hidden={veiled} inert={veiled}>
      <h3 id="cappatex-recovery-heading">Deinen Gestaltungsstand sicher laden</h3>
      <p>{restoreProblem.kind === "invalid" ? "Der lokale Tab-Entwurf ist beschädigt oder stammt aus einem älteren Format. Sein Inhalt bleibt bis zu deiner Entscheidung unverändert."
        : restoreProblem.kind === "conflict" ? "Ein anderes Motiv wurde geöffnet. Dein bisheriger lokaler Entwurf mit seinen Druckseiten wird nicht automatisch ersetzt."
        : restoreProblem.kind === "saved" ? "Dein gespeicherter Stand und seine Motive sind für dieses Konto lesbar. Die lokale Sicherung ist beschädigt oder stammt aus einem älteren Format; sie wird nicht automatisch ersetzt."
        : "Katalog, Konto oder gespeicherte Quellen konnten nicht vollständig geprüft werden. Du kannst die Ladeprüfung wiederholen."}</p>
      <p>„Erneut prüfen“ lädt Katalog, Konto und Quellen neu. Es erstellt kein Motiv und sendet keine Speicheranfrage.</p>
      {restoreProblem.pending && <p role="status"><strong>Der Ausgang einer früheren Speicherung ist möglicherweise noch unklar.</strong> Die bisherige Anfrage-ID bleibt bei „Erneut prüfen“ erhalten.
        Eine unveränderte Speicherung wird erst mit deinem ausdrücklichen Klick auf „Druckseiten & Dateien speichern“ erneut angefragt.</p>}
      <button type="button" className="button secondary" data-retry disabled={Boolean(busy)} onClick={() => recheckStudio()}>Erneut prüfen</button>
      {restoreProblem.kind === "conflict" && <button type="button" className="button secondary" disabled={Boolean(busy)} onClick={() => recheckStudio("local")}>Bisherigen Tab-Entwurf öffnen</button>}
      {restoreProblem.preparationId && <p><Link className="text-link" href={`/cappatex/vorbereitung/${restoreProblem.preparationId}`}>Diesen gespeicherten Stand ansehen →</Link></p>}
      {restoreProblem.hasLocalDraft && sessionKey && !confirmDiscard && <button type="button" className="button secondary" disabled={Boolean(busy)} onClick={() => setConfirmDiscard(true)}>Nur lokalen Tab-Entwurf verwerfen</button>}
      {confirmDiscard && <div role="group" aria-label="Lokales Verwerfen bestätigen">
        <p>Wirklich nur diesen lokalen Tab-Entwurf verwerfen? Nicht gespeicherte Druckseiten und Platzierungen gehen dabei verloren.
          Deine dauerhaft gespeicherten Motive und Druckvorbereitungen bleiben erhalten.</p>
        {restoreProblem.pending && <p>Eine möglicherweise bereits gespeicherte Druckvorbereitung bleibt bestehen. Prüfe deine gespeicherten Stände, bevor du dieselben Seiten als neue Zusammenstellung speicherst.</p>}
        <button type="button" className="button secondary" disabled={Boolean(busy)} onClick={discardLocalDraft}>Ja, nur lokalen Tab-Entwurf verwerfen</button>
        <button type="button" className="button secondary" disabled={Boolean(busy)} onClick={() => setConfirmDiscard(false)}>Abbrechen und Entwurf behalten</button>
      </div>}
      <p><Link className="text-link" href="/cappatex/gestaltungen">Gespeicherte Druckvorbereitungen ansehen →</Link>{" "}
        <Link className="text-link" href="/cappatex/sammlung">Gespeicherte Motive ansehen →</Link></p>
    </section>}
    {accountState === "unconfirmed" && <section className="cappatex-account-notice" data-account-state="unconfirmed" aria-labelledby="cappatex-account-heading"
      tabIndex={-1} ref={holdExplanation}>
      <h3 id="cappatex-account-heading">Konto gerade nicht bestätigt</h3>
      <p role="status">Dein Konto konnte gerade nicht geprüft werden. Bis dahin zeigt das Studio keine Motive und Entwürfe und speichert nichts.
        Dein Link und dein Tab-Entwurf bleiben unverändert erhalten.</p>
      <button type="button" className="button secondary" data-retry disabled={Boolean(busy)} onClick={() => recheckStudio()}>Erneut prüfen</button>
      <small>Lädt nur Konto, Produkte und gespeicherte Quellen neu. Es wird kein Motiv erstellt und nichts gespeichert.</small>
    </section>}
    {restart && <p className="cappatex-action-hint" role="status" data-restart={restart} tabIndex={-1} ref={holdExplanation}>{restart === "switched"
        ? "Du bist jetzt mit einem anderen Konto angemeldet. Motive und Entwürfe des vorherigen Kontos werden hier nicht angezeigt; sie bleiben für jenes Konto erhalten."
        : "Du bist abgemeldet. Motive und Entwürfe erscheinen erst nach der Anmeldung wieder; sie bleiben für dein Konto erhalten."}</p>}
    {error && <p className="cappatex-error" role="alert">{error}</p>}
    {creationError && !veiled && <p className="cappatex-error" role="alert">{creationError.message}</p>}
    {["generation", "upload", "preparation"].includes(busy) && <p className="cappatex-operation" role="status">{busy === "generation" ? "Dein Motiv wird erstellt …" : busy === "upload" ? "Dein Bild wird geprüft …" : "Deine Druckdateien werden gespeichert …"} Bitte lasse diese Seite geöffnet.</p>}
    {sessionNotice && <p className="cappatex-action-hint" role="status">{sessionNotice}</p>}
    {autosaveNotice && <p className="cappatex-action-hint" role="status">{autosaveNotice}</p>}
    <section className="cappatex-catalog-notice" id="cappatex-catalog" tabIndex={-1} data-catalog-state={catalogView} hidden={stage !== 2}
      aria-labelledby={catalogView === "loading" || catalogView === "orderable" ? undefined : "cappatex-catalog-heading"}>
      {catalogView === "loading" ? <p role="status">Blanko-Produkte werden geprüft …</p>
        : catalogView === "unavailable" ? <>
          <h3 id="cappatex-catalog-heading">Produkte gerade nicht erreichbar</h3>
          <p role="status">Die Blanko-Produkte konnten gerade nicht geladen werden. Bis sie bestätigt sind, bleiben Produktwahl und Druckvorbereitung gesperrt.
            Bereits erstellte Motive und dein Tab-Entwurf bleiben erhalten.</p>
          <button type="button" className="button secondary" data-retry disabled={Boolean(busy)} onClick={() => recheckStudio()}>Erneut prüfen</button>
          <small>Lädt nur Produkte, Konto und gespeicherte Quellen neu. Es wird kein Motiv erstellt und nichts gespeichert.</small>
        </>
        : catalogView === "empty" ? <>
          <h3 id="cappatex-catalog-heading">Noch keine Blanko-Produkte freigegeben</h3>
          <p role="status">{catalog.message || "Selbst gestaltete Artikel sind derzeit nicht verfügbar."}{designId ? " Dein Motiv bleibt in deiner Sammlung gespeichert." : ""}</p>
          <a className="text-link" href="#kollektion">Fertige Motive im Katalog ansehen →</a>
        </>
        : catalogView === "design-only" ? <>
          <h3 id="cappatex-catalog-heading">Gestalten möglich · Bestellen noch gesperrt</h3>
          {catalog.message && <p role="status">{catalog.message}</p>}
        </>
        : <>
          <p role="status">{catalog.message}</p>
          {mixedCatalog && <p>Bestellbar sind nur Produkte mit dem Hinweis «Bestellbar». Die übrigen kannst du schon gestalten.</p>}
        </>}
    </section>
    {veiled && <p className="cappatex-account-check" role="status" tabIndex={-1} ref={veilStatus}>Dein Konto wird geprüft … Bis es bestätigt ist, blendet das Studio Motive, Entwürfe und Eingaben aus.</p>}
    <details className="cappatex-comparison" ref={productPicker} hidden={veiled || stage !== 2 || (!products.length && !blockedProducts.length)}
      inert={veiled} open={!product}>
      <summary><span><small>Dein Produkt</small><b id="cappatex-compare-heading">{product?.name || "Produkt auswählen"}</b></span><span className="cappatex-picker-action">Produkt wechseln <span aria-hidden="true">＋</span></span></summary>
      {message && <p className="cappatex-catalog-state" role="status">{message}</p>}
      {groups.length > 1 && <div className="cappatex-product-filter" role="group" aria-label="Produktart">
        <button type="button" aria-pressed={visibleFilter === "all"} onClick={() => setProductFilter("all")}>Alle <span>{products.length}</span></button>
        {groups.map(group => <button type="button" key={group.id} aria-pressed={visibleFilter === group.id}
          onClick={() => setProductFilter(group.id)}>{group.label} <span>{group.count}</span></button>)}
      </div>}
      <div className="cappatex-products">{products.filter(item => visibleFilter === "all" || productGroup(item).id === visibleFilter).map(item => {
        const saved = rememberedConfiguration(item, configurations);
        const choice = productFrontChoice(item, item.id === product?.id ? baseVariant?.shopifyVariantId : saved?.variantId,
          draftKey && designId ? { ...drafts, [draftKey]: currentDraft } : drafts, motifs,
          { motif: motifs[designId] || null, artwork, placement: saved?.placement });
        if (!choice.ok) return <p className="cappatex-action-hint" key={item.id}>{item.name}: {choice.reason}</p>;
        const cardMotif = choice.motif;
        const isActive = product?.id === item.id && side === "front" && baseVariant?.shopifyVariantId === choice.variant.shopifyVariantId;
        return <ProductComparisonCard key={item.id} product={item} orderingOpen={catalog.orderable.includes(item.id)} variant={choice.variant} placement={choice.placement}
          image={cardMotif?.previewUrl || null} artwork={cardMotif ? { width: cardMotif.width, height: cardMotif.height } : artwork}
          previewSize={cardMotif ? { width: cardMotif.previewWidth, height: cardMotif.previewHeight } : previewSize}
          active={isActive} disabled={Boolean(busy) || localRecoveryBlocked} onSelect={() => { selectProduct(item); if (productPicker.current) productPicker.current.open = false; }} />;
      })}</div>
      {!!blockedProducts.length && <section className="cappatex-blocked-products" aria-labelledby="cappatex-blocked-heading">
        <h3 id="cappatex-blocked-heading">Noch nicht auswählbar</h3>
        <p>Diese Produkte sind registriert. Sie bleiben bis zur erneuten Prüfung gesperrt.</p>
        <div className="cappatex-products">{blockedProducts.map(item => <button type="button" key={item.id}
          className="cappatex-unavailable-card" disabled aria-describedby={`cappatex-blocked-${item.id}`}>
          <span className="cappatex-blocked-kind">{blockedKinds[item.kind]}</span>
          <strong>{item.name}</strong><span>Auswahl gesperrt</span>
          <small id={`cappatex-blocked-${item.id}`}>{blockedReasons[item.reasonCode]}</small>
        </button>)}</div>
      </section>}
    </details>
    <div className={`cappatex-workspace${image ? " has-artwork" : ""}`} hidden={veiled} inert={veiled}>
      <div className="cappatex-controls" hidden={stage !== 1}>
        <section className="cappatex-step" id="cappatex-motif" tabIndex={-1} aria-labelledby="cappatex-motif-heading">
          <div className="cappatex-step-heading"><div><h3 id="cappatex-motif-heading">Was ist deine Idee?</h3></div></div>
          {accountState === "signed-out" && <div className="cappatex-sign-in-note">
            {loginHref ? <><p><b>Du bist nicht angemeldet.</b> Für KI-Motive und eigene Bilder brauchst du ein Konto. Melde dich am besten zuerst an, denn Eingaben auf dieser Seite gehen dabei verloren.</p>
              <a className="button secondary" href={loginHref}>Jetzt anmelden</a></>
              : <p><b>Die Anmeldung ist noch nicht geöffnet.</b> KI-Motive und eigene Bilder kannst du nutzen, sobald wir sie freigeben. Bis dahin kannst du dir das Studio und die <Link className="text-link" href="/cappatex/designs">Designgalerie</Link> ansehen.</p>}
          </div>}
          <fieldset className="cappatex-styles cappatex-source"><legend>Wie möchtest du starten?</legend>
            <button type="button" aria-pressed={source === "prompt"} className={source === "prompt" ? "active" : ""} aria-label="Mit KI gestalten" data-hint="Idee beschreiben, KI erstellt das Motiv" data-icon="✦" disabled={Boolean(busy)} onClick={() => setSource("prompt")}>Mit KI gestalten</button>
            <button type="button" aria-pressed={source === "upload"} className={source === "upload" ? "active" : ""} aria-label="Eigenes Bild verwenden" data-hint="PNG oder JPG hochladen, ohne KI" data-icon="↑" disabled={Boolean(busy)} onClick={() => setSource("upload")}>Eigenes Bild verwenden</button>
          </fieldset>
          {source === "prompt" && noTokens && generationEnabled && <div className="cappatex-sign-in-note cappatex-token-note">
            <p><b>Für ein KI-Motiv brauchst du 1 Design-Token.</b> Dein Guthaben ist 0.{uploadEnabled ? " Ein eigenes Bild kannst du ohne Token verwenden." : ""}</p>
            <a className="button secondary" href="/cappatex/konto#tokens-kaufen">Tokenpakete ansehen</a>
          </div>}
          {source === "prompt" ? <>
          <label className="cappatex-prompt"><span>Idee beschreiben</span><textarea aria-describedby="cappatex-prompt-help" value={prompt} maxLength={500} disabled={Boolean(busy)}
            onChange={e => setPrompt(e.target.value)} placeholder="Zum Beispiel: Eine alpine Blume als ruhige Linienzeichnung in Terracotta und Creme, ohne Text" />
            <small>{prompt.length}/500 Zeichen</small></label>
          {!prompt.trim() && <div className="cappatex-idea-starters" role="group" aria-label="Ideen zum Start">
            <span>Ideen zum Start:</span>
            {ideaStarters.map(idea => <button type="button" key={idea} disabled={Boolean(busy)} onClick={() => setPrompt(idea)}>{idea.split(",")[0]}</button>)}
          </div>}
          <p className="cappatex-prompt-help" id="cappatex-prompt-help">Die KI setzt deine Angaben zu Motiv, Farben, Anordnung und Schriftzug in ein Bild um. <strong>Beispiel:</strong> «Eine alpine Blume in Terracotta und Creme, mittig, kräftige Linien, ohne Text.»</p>
          <CappatexPromptHelper value={prompt} onApply={setPrompt} disabled={Boolean(busy)} />
          <fieldset className="cappatex-styles"><legend>Bildstil</legend>{styles.map(value => <button type="button" key={value} aria-pressed={style === value}
            disabled={Boolean(busy)} className={style === value ? "active" : ""} onClick={() => setStyle(value)}>{value}</button>)}</fieldset>
          <fieldset className="cappatex-styles cappatex-canvas-options"><legend>Motivformat</legend>{canvasOptions.map(([value, label, size]) => <button type="button" key={value}
            aria-pressed={canvas === value} className={canvas === value ? "active" : ""} data-canvas={value} disabled={Boolean(busy)} onClick={() => setCanvas(value)}
            title={size}><i aria-hidden="true" />{label}</button>)}</fieldset>
          <details className="cappatex-create-review"><summary>Weiter zur Erstellung <span aria-hidden="true">→</span></summary>
          <GalleryConsent studio="cappatex" compact value={galleryChoice} onChange={setGalleryChoice} disabled={Boolean(busy)}/>
          {generationEnabled && generationCaution && <p className="cappatex-token-caution" id="cappatex-token-caution" role="note"><b>Vor der Erstellung:</b> {generationCaution}</p>}
          <label className="legal-consent cappatex-consent"><input type="checkbox" checked={confirmed} aria-describedby={generationEnabled && generationCaution ? "cappatex-token-caution" : undefined} disabled={!generationEnabled || Boolean(busy)} onChange={e => setConfirmed(e.target.checked)} />
            <span>{pilotOwner ? "Testmotiv erstellen · OpenAI-API-Kosten, kein Design-Token." : "Motiv erstellen · 1 Design-Token."}</span></label>
          <p className="cappatex-action-hint" id="cappatex-generation-hint" role="status">{generationHint}</p>
          {accountState === "signed-out" ? loginHref && <a className="button primary cappatex-generate" href={loginHref}>Zuerst anmelden</a> : <>
          <button className="button primary cappatex-generate" aria-describedby="cappatex-generation-hint" onClick={generate} disabled={!confirmed || !generationEnabled || prompt.trim().length < 12 || Boolean(busy) || !galleryChoiceValid(galleryChoice,"cappatex")}>
            {busy === "generation" ? "Motiv wird erstellt …" : "Motiv erstellen"}</button>
          <p className="cappatex-wait-note">{generationEnabled ? "Erst das Motiv prüfen, danach dein Produkt gestalten."
            : "Die Erstellung ist für dein Konto noch nicht freigegeben."}</p>
          </>}
          </details>
          </> : <div className="cappatex-upload">
            <label className={`cappatex-dropzone${dropActive ? " is-active" : ""}${uploadFile ? " has-file" : ""}`}
              onDragOver={e => { if (busy) return; e.preventDefault(); setDropActive(true); }} onDragLeave={() => setDropActive(false)}
              onDrop={e => { e.preventDefault(); setDropActive(false); if (!busy) chooseUploadFile(e.dataTransfer?.files?.[0] || null); }}>
              <input type="file" accept="image/png,image/jpeg" disabled={Boolean(busy)} onChange={e => chooseUploadFile(e.target.files?.[0] || null)} />
              {uploadFile && localFilePreview ? <img src={localFilePreview} alt="" /> : <span className="cappatex-dropzone-icon" aria-hidden="true">↑</span>}
              <span className="cappatex-dropzone-text"><b>{uploadFile ? uploadFile.name : "Bild auswählen"}</b>
                <small>{uploadFile ? `${fileSize(uploadFile.size)} · Noch nicht übernommen · Tippen zum Ändern` : "Hierher ziehen oder tippen zum Auswählen"}</small></span>
            </label>
            <p>PNG oder JPG · maximal 12 MB und 6,29 Megapixel. Ohne KI-Bearbeitung.</p>
            <details className="cappatex-detail"><summary>Welche Bildgrösse brauche ich?</summary><p>2048 × 3072 Pixel reichen bei {uploadExampleDpi} dpi für höchstens {centimetres(uploadExample.maxWidthCm)} × {centimetres(uploadExample.maxHeightCm)} cm Motivgrösse.
              Grosse Druckflächen können damit nur teilweise bedeckt werden. Nach der Übernahme siehst du die Druckgrössen-Hilfe für deine Datei.
              Dein Bild wird ohne Verkleinerung als PNG-Druckdatei gespeichert.</p></details>
            <details className="cappatex-create-review"><summary>Bildübernahme vorbereiten <span aria-hidden="true">→</span></summary>
            <label className="legal-consent cappatex-consent"><input type="checkbox" checked={imageRights} disabled={Boolean(busy)} onChange={e => setImageRights(e.target.checked)} />
              <span>Ich darf dieses Bild verwenden und bedrucken lassen.</span></label>
            <GalleryConsent studio="cappatex" compact value={galleryChoice} onChange={setGalleryChoice} disabled={Boolean(busy)}/>
            <p className="cappatex-action-hint" id="cappatex-upload-hint" role="status">{uploadHint}</p>
            {accountState === "signed-out" ? loginHref && <a className="button primary cappatex-generate" href={loginHref}>Zuerst anmelden</a> : <>
            <button className="button primary cappatex-generate" aria-describedby="cappatex-upload-hint" onClick={upload} disabled={!uploadFile || !imageRights || !uploadEnabled || Boolean(busy) || !galleryChoiceValid(galleryChoice,"cappatex")}>{busy === "upload" ? "Bild wird geprüft …" : "Eigenes Bild übernehmen"}</button>
            <p className="cappatex-wait-note">{uploadEnabled ? "Keine KI-Kosten und kein Design-Token. Bis zu zehn Upload-Versuche innerhalb von 24 Stunden."
              : "Der Upload ist noch nicht freigegeben. Für den Test ist ein angemeldetes Betreiberkonto erforderlich."}</p>
            </>}
            </details>
          </div>}
          {image && <button type="button" className="button secondary cappatex-stage-next" disabled={Boolean(busy)} onClick={() => goToStage(2)}>Mit meinem Motiv weiter →</button>}
          <a className="cappatex-subtle-link" href="/cappatex/kontakt" target="_blank" rel="noopener noreferrer">Hilfe bei deiner Idee<NewTabHint /></a>
        </section>
      </div>
      <section className="cappatex-preview-panel" id="cappatex-product" ref={previewPanel} tabIndex={-1} aria-labelledby="cappatex-product-heading">
        <div className="cappatex-preview-head" hidden={stage === 3}><div><small>{stage === 1 ? "Deine Vorschau" : "2 · Produkt gestalten"}</small><h3 id="cappatex-product-heading">{stage === 1 ? "Dein Motiv" : product?.name || "Dein Motiv"}</h3></div>
          {stage === 2 && variant && <b>{variant.price ? money(Number(variant.price.amount), variant.price.currencyCode) : "Gestaltungsvorschau"}</b>}</div>
        <div className="cappatex-motif-preview" hidden={stage !== 1}>
          {image ? <img src={image} alt="Dein aktuelles Motiv" /> : <div className="cappatex-motif-frame" data-canvas={source === "upload" ? "upload" : canvas}>
            <span aria-hidden="true">✦</span><h4>Hier beginnt dein Design.</h4>
            <p>{source === "prompt" && prompt.trim() ? `«${prompt.trim().length > 140 ? `${prompt.trim().slice(0, 140)} …` : prompt.trim()}»` : "Deine Idee wird zum Motiv. Danach wählst du dein Produkt."}</p>
            {source === "prompt" && <small>{style} · {canvasOptions.find(([value]) => value === canvas)?.[1]}</small>}
          </div>}
          {image && <button type="button" className="button primary" disabled={Boolean(busy)} onClick={() => goToStage(2)}>Produkt dazu auswählen →</button>}
        </div>
        <div className="cappatex-product-tools" ref={productTools} hidden={stage !== 2}>
        <div className="cappatex-canvas">
          <div className="cappatex-canvas-bar">
            {baseVariant && <fieldset className="cappatex-photo-options cappatex-view-mode"><legend>Ansicht</legend>
          <button type="button" disabled={Boolean(busy)} aria-pressed={!galleryPhoto} onClick={() => setPhotoUrl("")}>Dein Design</button>
          {!!baseVariant.photos?.length && <button type="button" disabled={Boolean(busy)} aria-pressed={Boolean(galleryPhoto)} onClick={() => setPhotoUrl(baseVariant.photos![0].url)}>Weitere Fotos</button>}
        </fieldset>}
            {variant && image && <div className="cappatex-history" role="group" aria-label="Platzierung">
              <button type="button" disabled={!history.past.length || Boolean(busy) || Boolean(galleryPhoto)} onClick={undoPlacement} title="Rückgängig">↶<span>Rückgängig</span></button>
              <button type="button" disabled={!history.future.length || Boolean(busy) || Boolean(galleryPhoto)} onClick={redoPlacement} title="Wiederholen">↷<span>Wiederholen</span></button>
            </div>}
          </div>
          {galleryPhoto && <div className="cappatex-photo-strip" role="group" aria-label="Weitere Produktfotos ohne Motiv auswählen">{baseVariant?.photos?.map(photo => <button type="button" disabled={Boolean(busy)} key={photo.url} aria-pressed={galleryPhoto.url === photo.url} onClick={() => setPhotoUrl(photo.url)}><img src={photo.url} alt="" loading="lazy" /><span>{photo.label}</span></button>)}</div>}
          {galleryPhoto && <figure className="cappatex-provider-photo"><span className="cappatex-photo-badge">Ohne Motiv · Zusatzansicht</span>
          <img src={galleryPhoto.url} alt={`${product?.name}, ${baseVariant?.color} – ${galleryPhoto.label}, unbedrucktes Anbieterfoto`} />
          <figcaption>{galleryPhoto.label}: unbedrucktes Anbieterfoto. Für dieses Foto ist keine Druckfläche vermessen, darum zeigen wir dein Motiv hier nicht.
            Platzieren und prüfen kannst du unter „Dein Design“ auf dem vermessenen Produktfoto.</figcaption></figure>}
          <div hidden={Boolean(galleryPhoto)} className={`cappatex-placement-workbench${variant ? " has-product" : ""}`}>
          <div className="cappatex-verified-preview">
          {variant ? <div className="cappatex-blank-photo" style={{ aspectRatio: `${variant.mockup.width}/${variant.mockup.height}` }}>
            {blankSrc ? <img key={blankIdentity} className="cappatex-blank-image" src={blankSrc} alt={`${product?.name || "Blanko"}, ${variant.color}, ${variant.size}, unbedruckt`}
              onLoad={e => { if (e.currentTarget.naturalWidth === variant.mockup.width && e.currentTarget.naturalHeight === variant.mockup.height) {
                setLoadedBlank(blankIdentity);
                setError(current => ["Die Produktansicht stimmt nicht mit der geprüften Vorlage überein.", "Die Produktansicht konnte nicht geladen werden."].includes(current) ? "" : current);
              } else { setLoadedBlank(""); setError("Die Produktansicht stimmt nicht mit der geprüften Vorlage überein."); } }}
              onError={() => { setLoadedBlank(""); setError("Die Produktansicht konnte nicht geladen werden."); }} />
              : <p className="cappatex-error" role="alert">Diese Produktansicht ist noch nicht als feste Referenz bestätigt. Vorschau und Seitenübernahme bleiben gesperrt.</p>}
            <div className={`cappatex-verified-area${canEditPlacement ? " is-editable" : ""}`} style={photoPrintArea(variant)}
              tabIndex={canEditPlacement ? 0 : undefined} role={canEditPlacement ? "group" : undefined} aria-roledescription={canEditPlacement ? "Druckfläche" : undefined}
              aria-label={canEditPlacement ? "Motiv platzieren: ziehen oder mit den Pfeiltasten verschieben, Plus und Minus ändern die Grösse" : undefined}
              onPointerDown={e => { if (!canEditPlacement || e.button !== 0) return; const rect = e.currentTarget.getBoundingClientRect();
                if (!rect.width || !rect.height) return; e.currentTarget.setPointerCapture?.(e.pointerId); lastPlacementEdit.current = 0;
                dragStart.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, placement, width: rect.width, height: rect.height }; }}
              onPointerMove={e => { const drag = dragStart.current; if (!drag || drag.pointerId !== e.pointerId) return;
                editPlacement({ ...drag.placement, x: drag.placement.x + (e.clientX - drag.x) / drag.width, y: drag.placement.y + (e.clientY - drag.y) / drag.height }, true); }}
              onPointerUp={() => { dragStart.current = null; }} onPointerCancel={() => { dragStart.current = null; }}
              onKeyDown={e => { if (!canEditPlacement) return; const step = e.shiftKey ? .05 : .01;
                const moves: Record<string, Partial<Placement>> = { ArrowLeft: { x: placement.x - step }, ArrowRight: { x: placement.x + step },
                  ArrowUp: { y: placement.y - step }, ArrowDown: { y: placement.y + step }, "+": { scale: placement.scale + .02 }, "=": { scale: placement.scale + .02 }, "-": { scale: placement.scale - .02 } };
                const move = moves[e.key]; if (!move) return; e.preventDefault(); editPlacement({ ...placement, ...move }, true); }}>
              {image && <img key={image} src={image} alt="Dein unverändertes Motiv in der Druckfläche"
                onLoad={e => { if (e.currentTarget.naturalWidth === previewSize.width && e.currentTarget.naturalHeight === previewSize.height) {
                  setLoadedArtwork(image);
                  setError(current => ["Die Motivdatei stimmt nicht mit der Druckdatei überein.", "Das Motiv konnte nicht geladen werden. Die Bestellung bleibt gesperrt."].includes(current) ? "" : current);
                } else { setLoadedArtwork(""); setError("Die Motivdatei stimmt nicht mit der Druckdatei überein."); } }}
                onError={() => { setLoadedArtwork(""); setError("Das Motiv konnte nicht geladen werden. Die Bestellung bleibt gesperrt."); }}
                style={{ ...placedArtwork(variant, artwork, placement), opacity: blankSrc && loadedBlank === blankIdentity && loadedArtwork === image ? 1 : 0 }} />}
            </div>
            {blankSrc && loadedBlank === blankIdentity && <MockupForeground variant={variant} src={blankSrc} />}
          </div> : image ? <div style={{ width: "100%", maxWidth: 460 * artwork.width / artwork.height, aspectRatio: `${artwork.width}/${artwork.height}`, margin: "auto" }}>
            <img className="cappatex-artwork-only" src={image} style={{ width: "100%", height: "100%", objectFit: "fill" }} alt="Dein fertiges Motiv" /></div> :
            <div className="cappatex-preview-placeholder"><span aria-hidden="true">✦</span><b>Hier beginnt dein Einzelstück</b><p>Beschreibe deine Idee oder wähle ein eigenes Bild. Dein Motiv erscheint hier.</p></div>}
        </div>
        {legacyBlank && <p className="cappatex-profile-note" role="note">Ältere Rückseitenansicht: Dieses Anbieterfoto ist noch nicht als feste Referenz bestätigt.
          Die Gestaltung bleibt für deinen Entwurf nutzbar; der Verkauf bleibt bis zur Freigabe gesperrt.</p>}
          </div>
          {variant && !galleryPhoto && <p className="cappatex-reference-note">{variant.area.position === "back" ? "Rückseite" : "Vorderseite"} · Druckfläche {variant.size}: {formatCm(variant.area.widthMm)} × {formatCm(variant.area.heightMm)} cm
            {product?.mockupReferenceSize && product.mockupReferenceSize !== variant.size ? <> · Foto zeigt Referenzgrösse {product.mockupReferenceSize}</> : null}</p>}
          {image && variant && !galleryPhoto && <p className="cappatex-canvas-hint">Motiv in der gestrichelten Fläche ziehen, um es zu verschieben.</p>}
          {image && variant && !galleryPhoto && areaNotice && areaNotice.key === `${draftKey}:${side}` && <div className="cappatex-area-notice" role="status">
            <p>{areaNotice.text}</p>
            <div><button type="button" disabled={!canEditPlacement} onClick={() => editPlacement(initialPlacement(variant.area, artwork))}>Passend einfügen</button>
              <button type="button" disabled={!canEditPlacement} onClick={() => editPlacement({ ...placement, x: .5, y: .5 })}>Zentrieren</button>
              <button type="button" disabled={Boolean(busy)} onClick={() => setAreaNotice(null)}>Passt so</button></div>
          </div>}
          {image && geometry && placementInfo && <div className={`cappatex-quality ${geometry.ok ? "cappatex-quality-ok" : "cappatex-error"}`} role="status">
          {printQuality && <span className={`cappatex-quality-meter is-${printQuality}`} aria-hidden="true"><i /><i /><i /></span>}
          <p><b>{!placementInfo.boundsOk ? "Ausserhalb der Druckfläche" : printQuality === "excellent" ? "Druckqualität: sehr gut" : printQuality === "good" ? "Druckqualität: gut"
            : printQuality === "low" ? `Zu wenig Auflösung: ${placementInfo.dpi} dpi` : "Druckprüfung"}</b>
            <span>{placementInfo.motifCm && <>Motiv {placementInfo.motifCm}</>}{placementInfo.dpi !== null && <> · {placementInfo.dpi} dpi</>}
              {!placementInfo.boundsOk ? <> · Verkleinere oder verschiebe das Motiv.</> : !placementInfo.resolutionOk ? <> · Mindestens {placementInfo.minDpi} dpi nötig: Motiv verkleinern.</> : null}</span></p>
          {!geometry.ok && <div className="cappatex-quality-fix"><button type="button" disabled={!canEditPlacement} onClick={() => editPlacement(initialPlacement(variant!.area, artwork))}>Passend einfügen</button>
            <button type="button" disabled={!canEditPlacement} onClick={() => editPlacement({ ...placement, x: .5, y: .5 })}>Zentrieren</button></div>}</div>}
        </div>
        <div className="cappatex-inspector">
          <div className="cappatex-tool-group">
          {product && variant && <div className="cappatex-variant-fields">
          <label className="cappatex-field">{product.optionLabel || "Farbe"}<select disabled={Boolean(busy)} value={variant.color} onChange={e => {
            const choice = chooseColor(product, e.target.value, variant.size);
            if (!choice.ok) { setMissingColor({ ...choice, profileId: product.id, profileVersion: product.profileVersion }); setError(choice.reason); return; }
            selectVariant(product, choice.variant.shopifyVariantId);
          }}>{[...new Set(product.variants.map(v => v.color))].map(color => <option key={color}>{color}</option>)}</select></label>
          <label className="cappatex-field">Grösse<select disabled={Boolean(busy)} value={variant.shopifyVariantId} onChange={e => selectVariant(product, e.target.value)}>
            {product.variants.filter(v => v.color === variant.color).map(v => <option key={v.shopifyVariantId} value={v.shopifyVariantId}>{v.size}</option>)}</select></label>
        </div>}
          {product && missingColor && missingColor.profileId === product.id && missingColor.profileVersion === product.profileVersion && <fieldset className="cappatex-photo-options">
          <legend>{missingColor.color}: verfügbare Grössen ausdrücklich wählen</legend>
          <p className="cappatex-action-hint">{missingColor.reason}</p>
          {missingColor.options.map(option => <button type="button" disabled={Boolean(busy)} key={option.variantId}
            onClick={() => selectVariant(product, option.variantId)}>{missingColor.color} · {option.size}</button>)}
        </fieldset>}
          {variant && <fieldset className="cappatex-styles cappatex-print-sides"><legend>Druckseite</legend>
          <button type="button" aria-pressed={side === "front"} className={side === "front" ? "active" : ""} disabled={Boolean(busy)} onClick={() => selectSide("front")}>Vorderseite</button>
          {baseVariant?.back && <button type="button" aria-pressed={side === "back"} className={side === "back" ? "active" : ""} disabled={Boolean(busy)} onClick={() => selectSide("back")}>Rückseite</button>}
        </fieldset>}
          {variant && orderHint && <p className="cappatex-order-state" data-order-state="hint" role="status">{orderHint}</p>}
          </div>
          {variant && <div className="cappatex-customize" hidden={Boolean(galleryPhoto)}>
          <div className="cappatex-scale-buttons" role="group" aria-label="Motivgrösse">
            <button type="button" aria-label="Motiv verkleinern" disabled={!canEditPlacement || placement.scale <= variant.area.minScale + 1e-9} onClick={() => editPlacement({ ...placement, scale: placement.scale - .05 })}>−</button>
            <output aria-live="polite">{Math.round(placement.scale * 100)} %</output>
            <button type="button" aria-label="Motiv vergrössern" disabled={!canEditPlacement || placement.scale >= variant.area.maxScale - 1e-9} onClick={() => editPlacement({ ...placement, scale: placement.scale + .05 })}>+</button>
          </div>
          <button type="button" disabled={!image || Boolean(busy)} onClick={() => editPlacement(initialPlacement(variant.area, artwork))}>Passend einfügen</button>
          <button type="button" disabled={!image || Boolean(busy)} onClick={() => editPlacement({ ...placement, x: .5, y: .5 })}>Zentrieren</button>
          <details className="cappatex-detail cappatex-precise"><summary>Position genau einstellen</summary>
          <label>Motivbreite <b>{Math.round(placement.scale * 100)} %</b><input type="range" disabled={!image || Boolean(busy)} min={variant.area.minScale} max={variant.area.maxScale} step="0.01" value={placement.scale} onChange={e => editPlacement({ ...placement, scale: Number(e.target.value) }, true)} /></label>
          <label>Horizontal <b>{Math.round(placement.x * 100)} %</b><input type="range" disabled={!image || Boolean(busy)} min="0" max="1" step="0.01" value={placement.x} onChange={e => editPlacement({ ...placement, x: Number(e.target.value) }, true)} /></label>
          <label>Vertikal <b>{Math.round(placement.y * 100)} %</b><input type="range" disabled={!image || Boolean(busy)} min="0" max="1" step="0.01" value={placement.y} onChange={e => editPlacement({ ...placement, y: Number(e.target.value) }, true)} /></label>
          </details>
        </div>}
          <details className="cappatex-detail cappatex-print-details"><summary>Druckdetails & Datei</summary>
        {printHelp && <div className="cappatex-profile-note" role="note" aria-label="Druckgrösse deiner Datei">
          <p><strong>Druckgrösse deiner Datei:</strong> Bei mindestens {printHelp.minDpi} dpi reicht die Originalauflösung für höchstens {centimetres(printHelp.maxWidthCm)} × {centimetres(printHelp.maxHeightCm)} cm Motivgrösse.
            Zusätzlich gilt die geprüfte Druckfläche des Produkts.</p>
          {printHelp.insufficientResolutionForFullArea && <p>{printHelp.canPlaceAtMinimumDpi
            ? "Dieses Motiv eignet sich für einen Teilbereich; randfüllend ist mit dieser Auflösung nicht möglich."
            : "Die Auflösung reicht auf diesem Produkt auch bei der kleinsten erlaubten Motivgrösse nicht aus."}</p>}
          {!printHelp.aspectMatches && <p>Motiv und Druckfläche haben unterschiedliche Seitenverhältnisse. Beim proportionalen Einpassen bleiben Ränder.</p>}
        </div>}
        {image && (canDownloadHd || uploadedArtwork) && <a className="text-link" href={`${image}?download=1`}>Freigegebene PNG-Druckdatei herunterladen →</a>}
        {variant && <>
          {product?.mockupReferenceSize && <p className="cappatex-profile-note">Produktansicht: Referenzgrösse {product.mockupReferenceSize}. Druckmasse für deine gewählte Grösse.</p>}
          <p className="cappatex-profile-note">Druckfläche: {variant.area.position === "front" ? "Vorderseite" : variant.area.position === "back" ? "Rückseite" : variant.area.position} · {Math.round(variant.area.widthMm)} × {Math.round(variant.area.heightMm)} mm · {variant.area.widthPx} × {variant.area.heightPx} px · Qualitätsziel: mindestens {variant.area.minDpi} dpi.
              Die gestrichelte Linie markiert die erlaubte Fläche. Die Fotovorschau zeigt Position und Grösse.
              {product?.kind === "accessory" ? " Oberfläche und Bildschirmfarben können vom Druck abweichen. Fotohalterungen gehören nicht zum Lieferumfang."
                : " Stofffalten werden vereinfacht dargestellt. Stoffstruktur und Bildschirmfarben können vom Druck abweichen."}</p>
        </>}
        </details>
          {!image && products.length > 0 && <p className="cappatex-stage-hint">Wähle dein Produkt schon jetzt. Dein Motiv erstellst du in Schritt 1.</p>}
        {image && <div className="cappatex-capture-status" role="status"><strong>{side === "front" ? "Vorderseite" : "Rückseite"}</strong><span>{capturedSide ? capturedSideChanged ? "Geändert · erneut übernehmen" : "Übernommen ✓" : "Noch nicht übernommen"}</span></div>}
        <div className="cappatex-stage-actions"><button type="button" className="button secondary" disabled={Boolean(busy)} onClick={() => goToStage(1)}>← Motiv bearbeiten</button>
          {showPreparation && <button type="button" className="button secondary" disabled={!previewReady || !geometry?.ok || Boolean(busy) || Boolean(galleryPhoto) || localRecoveryBlocked} onClick={() => { captureSide.current?.capture(); setAreaNotice(null); }}>{side === "front" ? "Vorderseite" : "Rückseite"} {capturedSide ? "erneut übernehmen" : "übernehmen"}</button>}
          <button type="button" className="button primary" disabled={Boolean(busy) || !image || !product || !variant || selectionNeedsReview || localRecoveryBlocked} onClick={() => goToStage(3)}>Druckseiten prüfen →</button></div>
        <a className="cappatex-subtle-link" href="/cappatex/kontakt" target="_blank" rel="noopener noreferrer">Persönliche Designhilfe<NewTabHint /></a>
        </div>
        </div>
        <section className="cappatex-save-step" id="cappatex-save" hidden={stage !== 3} tabIndex={-1} aria-labelledby="cappatex-save-heading">
        <div className="cappatex-step-heading"><div><h3 id="cappatex-save-heading">Dein Produkt prüfen.</h3><p>Sieh dir deine Druckseiten an, wähle Menge und Lieferland und speichere deine Zusammenstellung.</p></div></div>
        {showPreparation ? <>
            {product && variant && <CappatexPreparationPanel key={`${product.id}:${product.profileVersion}:${variant.shopifyVariantId}`}
          captureRef={captureSide}
          product={product} variant={variant} side={side} designId={designId} artwork={artwork} placement={placement}
          ready={previewReady && Boolean(geometry?.ok) && !busy} quantity={quantity} country={country}
          draft={currentDraft} onDraftChange={update => setDrafts(current => ({ ...current,
            [draftKey]: update({ ...(current[draftKey] || emptyCompositionDraft()), working: currentDraft.working }) }))}
          onPersist={value => { if (sessionKey && product && baseVariant) try {
            window.sessionStorage.setItem(sessionKey, serializeSessionDraft(product, baseVariant, value, motifs, quantity, country, side));
          } catch { setSessionNotice("Die Sitzungssicherung ist nicht verfügbar. Bei unklarem Speicherstatus bleibe auf dieser Seite und wiederhole dieselbe Anfrage."); } }}
          onSaving={saving => setBusy(saving ? "preparation" : "")} summary={reviewSummary} onEditSide={editSide} />}
          </> : <div className="cappatex-review-layout">{reviewSummary}
        <div className="cappatex-review-edit" role="group" aria-label="Druckseite bearbeiten"><button type="button" disabled={Boolean(busy)} onClick={() => { selectSide("front"); goToStage(2); }}>Vorderseite bearbeiten</button>{baseVariant?.back && <button type="button" disabled={Boolean(busy)} onClick={() => { selectSide("back"); goToStage(2); }}>Rückseite gestalten</button>}</div>
          </div>}
        <div className="cappatex-ready">
          {designId&&<Link className="text-link" href="/cappatex/sammlung">Deine gespeicherten CAPPATEX-Motive ansehen →</Link>}
          {!orderOptions.length && <p>Testphase · Bestellungen sind noch nicht freigegeben.</p>}
          <details className="cappatex-detail"><summary>Wie geht es danach weiter?</summary>{orderOptions.length ? <p>Speichere deine Druckseiten und öffne den gespeicherten Stand. Dort prüfst du alles noch einmal und wechselst zu Shopify. Bestellt ist erst, wenn du dort bezahlst.</p>
            : <><p>Öffne deinen gespeicherten Stand. Nach der Verkaufsfreigabe kannst du von dort zu Shopify wechseln.</p><p>{product?.blockedReason || "Produkt, Versand und Checkout müssen vor dem Verkauf geprüft sein."}</p></>}</details>
        </div>
        </section>
      </section>
    </div>
  </section>;
}

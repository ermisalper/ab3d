"use client";
import { useCallback, useEffect, useImperativeHandle, useState, type ReactNode, type Ref } from "react";
import type { CappatexDesignProduct } from "../cappatex-design-catalog";
import type { ArtworkSize, Placement } from "../cappatex-print-profile";
import type { PreparationInput, PreparationSummary, PrintSide } from "../cappatex-preparation";
import { preparationRequestId, type CompositionDraft } from "../cappatex-resume";
import PreparationPreview, { preparationPreviewIdentity } from "../cappatex-preparation-preview";
import { parseSavedPreparationResponse } from "../cappatex-preparation-response";
import { customerColor, customerProductName } from "./display-names";

const sideName = (side: PrintSide) => side === "front" ? "Vorderseite" : "Rückseite";
export type CaptureSideHandle = { capture: () => void };

export function PreparedReceipt({ receipt, onPreviewReady, headingLevel = 4 }: {
  receipt: PreparationSummary; onPreviewReady?: (ready: boolean) => void;
  /** 2 on its own page (title h2, sides h3) so the outline has no gaps; 4 inside the studio and lists (unchanged). */
  headingLevel?: 2 | 4;
}) {
  const Title = headingLevel === 2 ? "h2" : "h4", Side = headingLevel === 2 ? "h3" : "h4";
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  const report = useCallback((identity: string, ready: boolean) => {
    setLoaded(current => current[identity] === ready ? current : { ...current, [identity]: ready });
  }, []);
  const ready = receipt.sides.length > 0 && receipt.sides.every(side => loaded[preparationPreviewIdentity(side, side.printPreview ?? null)] === true);
  useEffect(() => { onPreviewReady?.(ready); }, [ready, onPreviewReady]);
  const several = receipt.sides.length > 1;
  return <div className="cappatex-preparation-receipt"><Title className={headingLevel === 2 ? "sr-only" : undefined}>{headingLevel === 2 ? "Dein Design" : customerProductName(receipt.name)}</Title>
    {headingLevel === 4 && <p>{customerColor(receipt.variant.color)}, {receipt.variant.size} · {receipt.quantity} Stück</p>}
    <div className="cappatex-preparation-sides" data-sides={receipt.sides.length}>{receipt.sides.map(s => <article key={s.position}><Side className={several ? undefined : "sr-only"}>{sideName(s.position)}</Side>
      <PreparationPreview key={preparationPreviewIdentity(s, s.printPreview ?? null)} selection={s} printPreview={s.printPreview ?? null} onReadyChange={report} />
      {s.downloadUrl && <a className="text-link" href={s.downloadUrl}>{several ? `${sideName(s.position)}: Druckdatei` : "Druckdatei"} herunterladen</a>}
    </article>)}</div>
    {headingLevel === 4 && <a className="text-link" href={`/cappatex/vorbereitung/${receipt.id}`}>Ansehen und bestellen →</a>}
  </div>;
}

export default function CappatexPreparationPanel({ product, variant, side, designId, artwork, placement, ready, quantity, country, onSaving, draft, onDraftChange, onPersist, captureRef, summary, onEditSide }: {
  product: CappatexDesignProduct; variant: CappatexDesignProduct["variants"][number]; side: PrintSide; designId: string;
  artwork: ArtworkSize; placement: Placement; ready: boolean; quantity: number; country: "CH" | "LI"; onSaving: (saving: boolean) => void;
  draft: CompositionDraft; onDraftChange: (update: (current: CompositionDraft) => CompositionDraft) => void;
  onPersist: (value: CompositionDraft) => void;
  captureRef?: Ref<CaptureSideHandle>;
  /** Product/quantity/country block shown at the top of the order summary (layout only). */
  summary?: ReactNode;
  /** Opens the designer on a print side (layout only; no draft change). */
  onEditSide?: (side: PrintSide) => void;
}) {
  const { selections, receipt } = draft;
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const availableSides: PrintSide[] = variant.back ? ["front", "back"] : ["front"];
  const several = availableSides.length > 1;
  const activeSelection = selections.find(selection => selection.position === side);
  const activeSelectionChanged = Boolean(activeSelection && (activeSelection.designId !== designId
    || activeSelection.placement.x !== placement.x || activeSelection.placement.y !== placement.y
    || activeSelection.placement.scale !== placement.scale));
  const currentSignature = JSON.stringify({ profileId: product.id, profileVersion: product.profileVersion,
    shopifyVariantId: variant.shopifyVariantId, quantity, country,
    sides: selections.map(selection => ({ position: selection.position, designId: selection.designId, placement: selection.placement })) });
  const hasUnsavedSelections = selections.length > 0 && currentSignature !== draft.savedSignature;
  function capture() {
    if (!ready || !designId || saving) return;
    const selected = { position: side, designId, placement: { ...placement }, artwork: { ...artwork }, area: variant.area, mockup: variant.mockup };
    onDraftChange(current => ({ ...current,
      selections: [...current.selections.filter(s => s.position !== side), selected].sort((a,b) => a.position === b.position ? 0 : a.position === "front" ? -1 : 1),
      working: { ...current.working, [side]: { designId, placement: { ...placement } } } }));
    setMessage(several ? `${sideName(side)} übernommen.` : "");
  }
  useImperativeHandle(captureRef, () => ({ capture }));
  async function save() {
    if (!selections.length || saving) return;
    const data = { profileId: product.id, profileVersion: product.profileVersion, shopifyVariantId: variant.shopifyVariantId, quantity, country,
      sides: selections.map(s => ({ position: s.position, designId: s.designId, placement: s.placement })) };
    const signature = JSON.stringify(data);
    const requestId = preparationRequestId(draft, signature, crypto.randomUUID());
    const body: PreparationInput = { ...data, requestId };
    onPersist({ ...draft, requestId, pendingSignature: signature });
    onDraftChange(current => ({ ...current, requestId, pendingSignature: signature }));
    setSaving(true); onSaving(true); setMessage("Dein Design wird gespeichert …");
    try {
      const response = await fetch("/api/cappatex/preparations", { method: "POST", headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(30_000), body: JSON.stringify(body) });
      const result = await response.json().catch(() => { throw new Error("Es ist unklar, ob dein Design gespeichert wurde. Bitte versuche es unverändert noch einmal."); });
      if (response.status === 202) { setMessage(typeof result?.error === "string" ? result.error : "Es ist noch unklar, ob dein Design gespeichert wurde. Bitte versuche es unverändert noch einmal."); return; }
      // Keep the request ID after an ambiguous server/network failure; only a confirmed
      // failed reservation permits a new attempt. A completed save must never be duplicated.
      if (!response.ok) { if ([409, 422].includes(response.status) && result?.code === "failed") onDraftChange(current => ({ ...current, requestId: "", pendingSignature: null }));
        throw new Error(typeof result?.error === "string" ? result.error : "Das Speichern konnte nicht bestätigt werden. Bitte versuche es unverändert noch einmal."); }
      if (![200, 201].includes(response.status)) throw new Error("Das Speichern ist noch nicht bestätigt. Bitte versuche es unverändert noch einmal.");
      const saved = parseSavedPreparationResponse(result, body);
      onDraftChange(current => ({ ...current, receipt: saved, savedSignature: signature }));
      onPersist({ ...draft, requestId, pendingSignature: signature, receipt: saved, savedSignature: signature });
      const url = new URL(window.location.href); url.searchParams.set("preparationId", saved.id); url.hash = "order-preparation";
      window.history.replaceState(window.history.state, "", url);
      setMessage("Dein Design ist gespeichert. Die Bestellseite wird geöffnet …");
      window.location.assign(`/cappatex/vorbereitung/${saved.id}`);
    } catch (error) { setMessage(error instanceof TypeError ? "Die Verbindung ist unterbrochen. Es ist unklar, ob dein Design gespeichert wurde. Bitte versuche es unverändert noch einmal."
      : error instanceof Error && error.name === "TimeoutError" ? "Das Speichern dauert zu lange. Es ist unklar, ob es geklappt hat. Bitte versuche es unverändert noch einmal."
      : error instanceof Error ? error.message : "Es ist unklar, ob dein Design gespeichert wurde. Bitte versuche es unverändert noch einmal."); }
    finally { setSaving(false); onSaving(false); }
  }
  return <section className="cappatex-preparation" id="order-preparation" aria-labelledby="preparation-heading">
    <div className="cappatex-preparation-main">
    <h3 id="preparation-heading" className={several ? undefined : "sr-only"}>Dein Design</h3>
    {draft.copyOf && <p className="cappatex-action-hint">Du bearbeitest eine Kopie. <a className="text-link" href={`/cappatex/vorbereitung/${draft.copyOf}`}>Original ansehen</a></p>}
    {several && <ul className="cappatex-side-status" aria-label="Übernommene Druckseiten">{availableSides.map(position => {
      const selected = selections.some(selection => selection.position === position);
      return <li key={position} data-state={selected ? position === side && activeSelectionChanged ? "changed" : "captured" : "empty"}>
        <b>{sideName(position)}</b><span>{selected ? position === side && activeSelectionChanged ? "Übernommen · neue Änderungen noch offen" : "Übernommen" : "Noch nicht übernommen"}</span>
      </li>;
    })}</ul>}
    {activeSelectionChanged && <p className="cappatex-preparation-warning" role="status">Du hast die {sideName(side)} geändert. Übernimm sie noch einmal, damit die Änderung mitkommt.</p>}
    {!ready && !saving && <p className="cappatex-action-hint">{!designId ? "Erstelle oder lade zuerst dein Motiv." : "Bitte prüfe zuerst Position und Grösse deines Motivs im Schritt «Produkt»."}</p>}
    <div className="cappatex-preparation-sides" data-sides={availableSides.length}>{availableSides.map(position => {
      const s = selections.find(selection => selection.position === position);
      if (!s) return <article key={position} data-state="empty">
        <h4>{sideName(position)}</h4>
        <div className="cappatex-side-placeholder"><span aria-hidden="true">＋</span><p>{several ? "Optional" : "Noch kein Motiv"}</p></div>
        {onEditSide && <button type="button" disabled={saving} onClick={() => onEditSide(position)}>{sideName(position)} gestalten</button>}
      </article>;
      return <article key={position} data-state="captured">
        <h4 className={several ? undefined : "sr-only"}>{sideName(position)}</h4><PreparationPreview key={preparationPreviewIdentity(s)} selection={s} />
        <div className="cappatex-side-actions">
          {onEditSide && <button type="button" disabled={saving} onClick={() => onEditSide(position)}>{several ? `${sideName(position)} bearbeiten` : "Design ändern"}</button>}
          {several && <button type="button" disabled={saving} onClick={() => onDraftChange(current => ({ ...current,
            selections: current.selections.filter(item => item.position !== s.position) }))}>{sideName(s.position)} entfernen</button>}
        </div>
      </article>;
    })}</div>
    {(!activeSelection || activeSelectionChanged) && <button type="button" className="button secondary cappatex-capture-current" disabled={!ready || saving} onClick={capture}>{sideName(side)} {activeSelection ? "erneut übernehmen" : "übernehmen"}</button>}
    </div>
    <aside className="cappatex-preparation-summary" aria-label="Zusammenfassung">
    {summary}
    <p className={selections.length ? "sr-only" : "cappatex-preparation-save-state"} data-save-state={hasUnsavedSelections ? "unsaved" : selections.length ? "saved" : "empty"} role="status">
      {saving ? "Dein Design wird gespeichert …" : hasUnsavedSelections ? "Noch nicht gespeichert." : selections.length || receipt ? "Gespeichert." : "Übernimm zuerst dein Motiv."}
    </p>
    {receipt && !hasUnsavedSelections ? <a className="button primary" href={`/cappatex/vorbereitung/${receipt.id}`}>Weiter zur Bestellung</a>
      : <button type="button" className="button primary" disabled={!selections.length || saving} onClick={save}>{saving ? "Wird gespeichert …" : "Weiter zur Bestellung"}</button>}
    {message && <p role="status">{message}</p>}
    </aside>
  </section>;
}

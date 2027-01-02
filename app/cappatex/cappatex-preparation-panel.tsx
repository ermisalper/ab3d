"use client";
import { useCallback, useEffect, useImperativeHandle, useState, type ReactNode, type Ref } from "react";
import type { CappatexDesignProduct } from "../cappatex-design-catalog";
import type { ArtworkSize, Placement } from "../cappatex-print-profile";
import type { PreparationInput, PreparationSummary, PrintSide } from "../cappatex-preparation";
import { preparationRequestId, type CompositionDraft } from "../cappatex-resume";
import PreparationPreview, { preparationPreviewIdentity } from "../cappatex-preparation-preview";
import { parseSavedPreparationResponse } from "../cappatex-preparation-response";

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
  return <div className="cappatex-preparation-receipt"><Title>Gespeicherter Stand</Title>
    <p>{receipt.name} · {receipt.variant.color} / {receipt.variant.size} · {receipt.quantity} Stück · {receipt.country}</p>
    <p>Dieser Stand bleibt unverändert, auch wenn du im Designer weiterarbeitest.</p>
    <div className="cappatex-preparation-sides">{receipt.sides.map(s => <article key={s.position}><Side>{sideName(s.position)}</Side>
      <PreparationPreview key={preparationPreviewIdentity(s, s.printPreview ?? null)} selection={s} printPreview={s.printPreview ?? null} onReadyChange={report} /><p>{s.file.width} × {s.file.height} px · Motiv: {Math.floor(s.dpi)} dpi</p>
      {s.downloadUrl ? <a className="text-link" href={s.downloadUrl}>{sideName(s.position)} als Druck-PNG herunterladen</a> : <p>Original-Download für dein Konto noch nicht freigegeben.</p>}
    </article>)}</div>
    <a className="text-link" href={`/cappatex/vorbereitung/${receipt.id}`}>Gespeicherten Stand öffnen →</a>
    <p>Nur für dein Konto sichtbar. {receipt.checkout?.enabled ? "Eine Bestellung wird erst im Shopify-Checkout abgeschlossen."
      : "Preis, Checkout und Produktion sind noch nicht freigegeben."}</p>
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
    setMessage(`${sideName(side)} übernommen. Änderungen im Designer werden erst durch erneutes Übernehmen eingetragen.`);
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
    setSaving(true); onSaving(true); setMessage("Druckdateien werden erstellt und gemeinsam gespeichert …");
    try {
      const response = await fetch("/api/cappatex/preparations", { method: "POST", headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(30_000), body: JSON.stringify(body) });
      const result = await response.json().catch(() => { throw new Error("Die Speicherantwort ist nicht lesbar. Der Speicherstatus bleibt unklar. Bitte prüfe dieselbe Speicherung erneut."); });
      if (response.status === 202) { setMessage(typeof result?.error === "string" ? result.error : "Speicherstatus noch offen. Bitte mit derselben Auswahl erneut prüfen."); return; }
      // Keep the request ID after an ambiguous server/network failure; only a confirmed
      // failed reservation permits a new attempt. A completed save must never be duplicated.
      if (!response.ok) { if ([409, 422].includes(response.status) && result?.code === "failed") onDraftChange(current => ({ ...current, requestId: "", pendingSignature: null }));
        throw new Error(typeof result?.error === "string" ? result.error : "Speichern konnte nicht bestätigt werden. Bitte prüfe dieselbe Speicherung erneut."); }
      if (![200, 201].includes(response.status)) throw new Error("Der Speicherstatus ist noch nicht bestätigt. Bitte prüfe dieselbe Speicherung erneut.");
      const saved = parseSavedPreparationResponse(result, body);
      onDraftChange(current => ({ ...current, receipt: saved, savedSignature: signature }));
      onPersist({ ...draft, requestId, pendingSignature: signature, receipt: saved, savedSignature: signature });
      const url = new URL(window.location.href); url.searchParams.set("preparationId", saved.id); url.hash = "order-preparation";
      window.history.replaceState(window.history.state, "", url);
      setMessage("Alle ausgewählten Druckseiten sind unveränderlich gespeichert. Es wurde keine Bestellung ausgelöst.");
    } catch (error) { setMessage(error instanceof TypeError ? "Die Verbindung ist unterbrochen. Der Speicherstatus bleibt unklar. Bitte prüfe dieselbe Speicherung erneut."
      : error instanceof Error && error.name === "TimeoutError" ? "Die Speicherung hat zu lange gedauert. Der Speicherstatus bleibt unklar. Bitte prüfe dieselbe Speicherung erneut."
      : error instanceof Error ? error.message : "Speicherstatus unklar. Bitte mit derselben Auswahl erneut prüfen."); }
    finally { setSaving(false); onSaving(false); }
  }
  return <section className="cappatex-preparation" id="order-preparation" aria-labelledby="preparation-heading">
    <div className="cappatex-preparation-main">
    <h3 id="preparation-heading">Druckseiten zusammenstellen</h3>
    <p>{availableSides.length > 1 ? "Wähle vorne, hinten oder beide Seiten." : "Dieses Produkt wird vorne bedruckt."} Nur übernommene Seiten werden gespeichert.</p>
    <details className="cappatex-detail"><summary>Was wird gespeichert?</summary><p className="cappatex-preparation-note">Jede Produktvariante behält ihren eigenen Entwurf. Auf einer neuen Farbe oder Grösse prüfst und übernimmst du die Seiten erneut. Gespeicherte Stände bleiben unverändert.</p></details>
    {draft.copyOf && <p className="cappatex-action-hint">Du bearbeitest eine neue Kopie. <a className="text-link" href={`/cappatex/vorbereitung/${draft.copyOf}`}>Der ursprüngliche Stand bleibt erhalten.</a></p>}
    <ul className="cappatex-side-status" aria-label="Übernommene Druckseiten">{availableSides.map(position => {
      const selected = selections.some(selection => selection.position === position);
      return <li key={position} data-state={selected ? position === side && activeSelectionChanged ? "changed" : "captured" : "empty"}>
        <b>{sideName(position)}</b><span>{selected ? position === side && activeSelectionChanged ? "Übernommen · neue Änderungen noch offen" : "Übernommen" : "Noch nicht übernommen"}</span>
      </li>;
    })}</ul>
    {activeSelectionChanged && <p className="cappatex-preparation-warning" role="status">Die aktuelle {sideName(side)} wurde seit dem Übernehmen geändert. Übernimm sie erneut, damit das neue Motiv oder die neue Platzierung mitgespeichert wird.</p>}
    {!ready && !saving && <p className="cappatex-action-hint">{!designId ? "Erstelle oder lade zuerst dein Motiv und prüfe es auf dem Produkt." : "Prüfe die Produktvorschau, Druckfläche und Auflösung, bevor du diese Seite übernimmst."}</p>}
    <div className="cappatex-preparation-sides">{availableSides.map(position => {
      const s = selections.find(selection => selection.position === position);
      if (!s) return <article key={position} data-state="empty">
        <h4>{sideName(position)}</h4>
        <div className="cappatex-side-placeholder"><span aria-hidden="true">＋</span><p>Noch nicht übernommen</p></div>
        {onEditSide && <button type="button" disabled={saving} onClick={() => onEditSide(position)}>{sideName(position)} gestalten</button>}
      </article>;
      return <article key={position} data-state="captured">
        <h4>{sideName(position)}</h4><PreparationPreview key={preparationPreviewIdentity(s)} selection={s} /><p>{s.designId} · {Math.round(s.placement.scale * 100)} % Breite</p>
        <div className="cappatex-side-actions">
          {onEditSide && <button type="button" disabled={saving} onClick={() => onEditSide(position)}>{sideName(position)} bearbeiten</button>}
          <button type="button" disabled={saving} onClick={() => onDraftChange(current => ({ ...current,
            selections: current.selections.filter(item => item.position !== s.position) }))}>{sideName(s.position)} entfernen</button>
        </div>
      </article>;
    })}</div>
    <button type="button" className="button secondary cappatex-capture-current" disabled={!ready || saving} onClick={capture}>Aktuelle {sideName(side)} {activeSelection ? "erneut übernehmen" : "übernehmen"}</button>
    </div>
    <aside className="cappatex-preparation-summary" aria-label="Zusammenfassung">
    {summary}
    {!!selections.length && <p className="cappatex-preparation-line">{product.name} · {variant.color} / {variant.size} · {quantity} Stück · {country} · {selections.length} Druckseite{selections.length === 1 ? "" : "n"}</p>}
    <p className="cappatex-preparation-save-state" data-state={hasUnsavedSelections ? "unsaved" : selections.length ? "saved" : "empty"} role="status">
      {saving ? "Die übernommenen Druckseiten werden gespeichert …" : hasUnsavedSelections ? "Diese Zusammenstellung ist noch nicht gespeichert."
        : selections.length ? "Diese Zusammenstellung ist gespeichert. Weitere Änderungen erzeugen beim Speichern einen neuen Stand."
        : receipt ? "Deinen gespeicherten Stand siehst du unten. Für eine neue Zusammenstellung übernimm zuerst eine Druckseite." : "Übernimm mindestens eine Druckseite, um deine Zusammenstellung zu speichern."}
    </p>
    <button type="button" className="button primary" disabled={!selections.length || saving || (!hasUnsavedSelections && Boolean(receipt))} onClick={save}>{saving ? "Dateien werden vorbereitet …" : "Druckseiten & Dateien speichern"}</button>
    {message && <p role="status">{message}</p>}
    {receipt && <PreparedReceipt receipt={receipt} />}
    </aside>
  </section>;
}

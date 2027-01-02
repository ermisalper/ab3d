"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PreparationListItem } from "../../cappatex-preparation-list";
import type { PreparationSummary } from "../../cappatex-preparation";
import { parsePreparationListResponse, parsePreparationResponse } from "../../cappatex-preparation-response";
import { PreparedReceipt } from "../cappatex-preparation-panel";
import { customerColor, customerProductName } from "../display-names";

export type PreparationHistoryFilters = { q: string; sides: "all" | "front" | "back" | "both" };
const SEARCH_FROM = 6;
const emptyFilters: PreparationHistoryFilters = { q: "", sides: "all" };
function listAddress(filters: PreparationHistoryFilters, cursor?: string | null) {
  const query = new URLSearchParams();
  if (filters.q) query.set("q", filters.q);
  if (filters.sides !== "all") query.set("sides", filters.sides);
  if (cursor) query.set("cursor", cursor);
  return `/api/cappatex/preparations${query.size ? `?${query}` : ""}`;
}
function writeFilters(filters: PreparationHistoryFilters) {
  const url = new URL(window.location.href);
  if (filters.q) url.searchParams.set("q", filters.q); else url.searchParams.delete("q");
  if (filters.sides !== "all") url.searchParams.set("sides", filters.sides); else url.searchParams.delete("sides");
  url.hash = "";
  window.history.replaceState(window.history.state, "", url);
}

const sideName = (position: "front" | "back") => position === "front" ? "Vorderseite" : "Rückseite";
const date = (timestamp: number) => new Intl.DateTimeFormat("de-CH", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Zurich" }).format(timestamp);
const loadError = (caught: unknown) => caught instanceof Error && caught.name === "TimeoutError"
  ? "Das Laden dauert zu lange. Bitte versuche es erneut."
  : caught instanceof TypeError ? "Die Verbindung ist unterbrochen. Bitte versuche es erneut."
  : caught instanceof Error ? caught.message : "Der gespeicherte Stand konnte nicht geladen werden.";

async function read(response: Response): Promise<unknown> {
  const data = await response.json().catch(() => { throw new Error("Die Antwort konnte nicht gelesen werden. Bitte lade die Ansicht erneut."); });
  if (!response.ok) throw new Error(typeof data?.error === "string" ? data.error : "Der gespeicherte Stand konnte nicht geladen werden.");
  return data;
}

function ComparedStand({ id }: { id: string }) {
  const [receipt, setReceipt] = useState<PreparationSummary | null>(null);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/cappatex/preparations/${id}`, { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30_000)]) })
      .then(read).then(value => {
        const result = parsePreparationResponse(value, id);
        if (!controller.signal.aborted) setReceipt(result);
      }).catch(caught => {
        if (!controller.signal.aborted) setError(loadError(caught));
      });
    return () => controller.abort();
  }, [id, refresh]);
  return <article className="cappatex-saved-compare-item">
    {error ? <><p role="alert" className="gallery-error">{error}</p><button type="button" className="button secondary" onClick={() => { setError(""); setRefresh(value => value + 1); }}>Ansicht erneut laden</button></> : receipt ? <>
      <p className="cappatex-saved-date">{date(receipt.createdAt)}</p>
      <PreparedReceipt receipt={receipt} />
      <Link className="button secondary" href={`/cappatex?preparationId=${id}&resume=1#studio`}>Ändern</Link>
    </> : <p role="status">Produktansichten werden geladen …</p>}
  </article>;
}

export default function Preparations({ initialFilters = emptyFilters, initialError = "" }: {
  initialFilters?: PreparationHistoryFilters; initialError?: string;
}) {
  const [items, setItems] = useState<PreparationListItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(!initialError);
  const [error, setError] = useState(initialError);
  const [query, setQuery] = useState(initialFilters.q);
  const [sideFilter, setSideFilter] = useState(initialFilters.sides);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);
  const [selected, setSelected] = useState<string[]>([]);
  const controller = useRef<AbortController | null>(null);
  const inFlight = useRef(false);

  async function load(filters: PreparationHistoryFilters, next: string | null, append: boolean) {
    if (append && inFlight.current) return;
    controller.current?.abort();
    inFlight.current = true;
    const request = new AbortController(); controller.current = request;
    setLoading(true); setError("");
    if (!append) { setItems([]); setCursor(null); setSelected([]); setAppliedFilters(filters); }
    try {
      const result = parsePreparationListResponse(await read(await fetch(listAddress(filters, next), { cache: "no-store", signal: AbortSignal.any([request.signal, AbortSignal.timeout(30_000)]) })));
      if (request.signal.aborted || controller.current !== request) return;
      setItems(current => append ? [...current, ...result.items.filter(item => !current.some(known => known.id === item.id))] : result.items);
      setCursor(result.nextCursor);
    } catch (caught) {
      if (!request.signal.aborted && controller.current === request) setError(loadError(caught));
    } finally {
      if (controller.current === request) { inFlight.current = false; if (!request.signal.aborted) setLoading(false); }
    }
  }
  useEffect(() => {
    if (initialError) return;
    const request = new AbortController(); controller.current = request; inFlight.current = true;
    fetch(listAddress(initialFilters), { cache: "no-store", signal: AbortSignal.any([request.signal, AbortSignal.timeout(30_000)]) }).then(read).then(parsePreparationListResponse).then(result => {
      if (!request.signal.aborted && controller.current === request) { setItems(result.items); setCursor(result.nextCursor); }
    }).catch(caught => {
      if (!request.signal.aborted) setError(loadError(caught));
    }).finally(() => {
      if (controller.current === request) { inFlight.current = false; if (!request.signal.aborted) setLoading(false); }
    });
    return () => { request.abort(); controller.current?.abort(); inFlight.current = false; };
  }, [initialFilters, initialError]);

  function apply(filters: PreparationHistoryFilters) {
    setQuery(filters.q); setSideFilter(filters.sides); writeFilters(filters);
    void load(filters, null, false);
  }
  const filtered = Boolean(appliedFilters.q || appliedFilters.sides !== "all");
  // Search and comparison appear once they help: a short list needs neither.
  const searchable = filtered || Boolean(initialError) || Boolean(cursor) || items.length > SEARCH_FROM;
  const comparable = items.filter(item => item.integrity !== "unavailable").length > 1;

  function compare(id: string) {
    setSelected(current => current.includes(id) ? current.filter(value => value !== id) : current.length < 2 ? [...current, id] : current);
  }
  return <>
    <header className="gallery-intro">
      <h1>Deine Gestaltungen.</h1>
    </header>
    <div className="cappatex-saved-toolbar">
      {error && <button type="button" className="button secondary" disabled={loading} onClick={() => void load(appliedFilters, null, false)}>Erneut laden</button>}
      {selected.length > 0 && <a className="text-link" href="#saved-comparison">Vergleich ansehen ({selected.length}/2) ↓</a>}</div>
    {searchable && <form className="cappatex-saved-search" role="search" aria-label="Eigene Gestaltungen durchsuchen" onSubmit={event => {
      event.preventDefault(); apply({ q: query.trim(), sides: sideFilter });
    }}>
      <label>Suchen<input type="search" name="q" maxLength={80} value={query} onChange={event => setQuery(event.target.value)} placeholder="Produkt, Farbe oder Grösse" /></label>
      <label>Druckseiten<select name="sides" value={sideFilter} onChange={event => setSideFilter(event.target.value as PreparationHistoryFilters["sides"])}>
        <option value="all">Alle Druckseiten</option><option value="front">Nur Vorderseite</option><option value="back">Nur Rückseite</option><option value="both">Vorder- und Rückseite</option>
      </select></label>
      <button type="submit" className="button primary">Suchen</button>
      {(filtered || query || sideFilter !== "all" || initialError) && <button type="button" className="button secondary" onClick={() => apply(emptyFilters)}>Zurücksetzen</button>}
    </form>}
    <p className="cappatex-saved-help" role="status" aria-live="polite">{loading ? "Deine Gestaltungen werden geladen …" : error ? "Deine Gestaltungen bleiben gespeichert."
      : `${items.length} ${filtered ? "passende " : ""}Gestaltung${items.length === 1 ? "" : "en"}`}</p>
    {error && <p role="alert" className="gallery-error">{error}</p>}
    {!loading && !error && items.length === 0 && <div className="gallery-empty"><h2>{cursor ? "Noch nichts gefunden." : filtered ? "Keine passende Gestaltung gefunden." : "Noch keine Gestaltung."}</h2>
      <p>{cursor ? "Lade weitere Gestaltungen oder ändere deine Suche."
        : filtered ? "Versuche einen kürzeren Suchbegriff."
        : "Gestalte dein erstes Produkt. Danach findest du es hier."}</p>
      {filtered ? <button type="button" className="button secondary" onClick={() => apply(emptyFilters)}>Alle Gestaltungen anzeigen</button> : <Link className="button primary" href="/cappatex#studio">Jetzt gestalten</Link>}</div>}
    {items.length > 0 && <>
      {comparable && <p className="sr-only" id="saved-compare-help">Du kannst zwei Gestaltungen vergleichen.</p>}
      <div className="cappatex-saved-grid">{items.map(item => <article key={item.id} className="cappatex-saved-card">
        <p className="cappatex-saved-date"><time dateTime={new Date(item.createdAt).toISOString()}>{date(item.createdAt)}</time></p>
        {item.integrity === "unavailable" ? <><h2>Nicht lesbar</h2><p>Diese Gestaltung kann nicht bearbeitet oder bestellt werden. Melde dich bei uns mit der Nummer:</p><code>{item.id}</code></> : <>
          <div className="cappatex-saved-motifs">{item.sides.map(side => <figure key={side.position}><div><img src={side.previewUrl} alt={`Motiv für die ${sideName(side.position)}`} loading="lazy" /></div>{item.sides.length > 1 && <figcaption>{sideName(side.position)}</figcaption>}</figure>)}</div>
          <h2>{customerProductName(item.name)}</h2><p>{customerColor(item.variant.color)}, {item.variant.size} · {item.quantity} Stück</p>
          <div className="cappatex-saved-actions"><Link className="button primary" href={`/cappatex/vorbereitung/${item.id}`}>Ansehen</Link><Link className="button secondary" href={`/cappatex?preparationId=${item.id}&resume=1#studio`}>Ändern</Link></div>
          {comparable && <label className="cappatex-saved-select"><input type="checkbox" checked={selected.includes(item.id)} disabled={!selected.includes(item.id) && selected.length >= 2} onChange={() => compare(item.id)} aria-describedby="saved-compare-help" />Vergleichen<span className="cappatex-saved-accessible">: {customerProductName(item.name)}, {date(item.createdAt)}, {customerColor(item.variant.color)}, {item.variant.size}</span></label>}
        </>}
      </article>)}</div>
      {selected.length > 0 && <section className="cappatex-saved-comparison" id="saved-comparison" aria-labelledby="saved-comparison-heading">
        <div className="cappatex-saved-toolbar"><h2 id="saved-comparison-heading">Vergleich</h2><button type="button" className="button secondary" onClick={() => setSelected([])}>Vergleich schliessen</button></div>
        <div className="cappatex-saved-compare-grid">{selected.map(id => <ComparedStand key={id} id={id} />)}</div>
      </section>}
    </>}
    {cursor && <div className="gallery-pagination"><button type="button" disabled={loading} onClick={() => void load(appliedFilters, cursor, true)}>{loading ? "Weitere Gestaltungen werden geladen …" : "Weitere Gestaltungen laden"}</button></div>}
  </>;
}

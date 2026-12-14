/**
 * Ending for a link that opens a new tab: the visible arrow stays, screen readers hear the words instead of the arrow
 * (same wording as the legal links in the CAPPATEX review). The non-breaking space keeps the arrow at its word.
 */
export default function NewTabHint() {
  return <><span aria-hidden="true">{"\u00a0"}↗</span><span className="sr-only"> (öffnet in neuem Tab)</span></>;
}

import { placementGeometry, type ArtworkSize, type Placement, type ProfileVariant } from "./cappatex-print-profile";

/**
 * One browser projection for every CAPPATEX product view (editor, product cards,
 * stage-3 draft cards). Every motif box is taken from `placementGeometry`, the
 * same function the server raster (`printRaster`) uses. There is no second
 * formula for width, height or position in the UI.
 *
 * Coordinate contract (also used by the print-mark tests):
 * - Placement x/y is the motif centre, scale the motif width, all relative to
 *   the provider print area (Printify convention), origin top-left, y downwards.
 * - The print area is shown on the calibrated rectangle of the unmodified
 *   blank photo (`mockup.left/top/printWidth/printHeight`, photo pixels).
 * - The server file is the full print area in `area.widthPx × area.heightPx`;
 *   `printRaster` rounds the motif size to whole pixels and then the left/top
 *   edge of the re-centred box. The browser keeps the unrounded box. Size and
 *   centre differ by at most ½ print pixel, each edge by at most ¾ print pixel
 *   (the print-mark tests allow 1 print pixel).
 * - Stored placements keep this meaning in every format; nothing is migrated.
 *   A known older provider photo (`knownLegacyMockup`) uses the same calibrated
 *   rectangle and is marked as not yet confirmed: designing stays possible,
 *   selling stays locked. An unknown photo is not shown and placement stays
 *   locked. The browser never re-measures a photo.
 */

type Area = ProfileVariant["area"];
type PhotoRect = Pick<ProfileVariant["mockup"], "width" | "height" | "left" | "top" | "printWidth" | "printHeight">;
export type BoxStyle = { left: string; top: string; width: string; height: string };
export type MotifBox = { left: number; top: number; width: number; height: number };

const percent = (value: number) => `${100 * value}%`;

/** Calibrated print rectangle inside the blank photo, in percent of the photo. */
export function photoPrintAreaBox(photo: PhotoRect): BoxStyle {
  return { left: percent(photo.left / photo.width), top: percent(photo.top / photo.height),
    width: percent(photo.printWidth / photo.width), height: percent(photo.printHeight / photo.height) };
}

/** Unrounded motif box relative to the print area, or null for unusable input. */
export function motifBox(area: Area, artwork: ArtworkSize, placement: Placement): MotifBox | null {
  const geometry = placementGeometry(area, artwork, placement);
  if (geometry.left === undefined || geometry.top === undefined || geometry.width === undefined || geometry.height === undefined) return null;
  return { left: geometry.left, top: geometry.top, width: geometry.width, height: geometry.height };
}

/** Motif box as CSS percentages of the print area. Keeps the image aspect: no stretching, mirroring or cropping. */
export function motifBoxStyle(area: Area, artwork: ArtworkSize, placement: Placement): BoxStyle | null {
  const box = motifBox(area, artwork, placement);
  return box && { left: percent(box.left), top: percent(box.top), width: percent(box.width), height: percent(box.height) };
}

/** Keeps a manual move inside the print area. Scale stays within the profile limits. */
export function clampPlacement(area: Area, artwork: ArtworkSize, next: Placement): Placement {
  const scale = Math.min(area.maxScale, Math.max(area.minScale, next.scale));
  const box = motifBox(area, artwork, { x: .5, y: .5, scale });
  if (!box) return { x: .5, y: .5, scale };
  const clamp = (value: number, size: number) => size >= 1 ? .5 : Math.min(1 - size / 2, Math.max(size / 2, value));
  return { x: clamp(next.x, box.width), y: clamp(next.y, box.height), scale };
}

/** A point of the motif (u/v from 0 to 1, top-left origin) in photo pixels, as the preview draws it. */
export function motifPointInPhoto(area: Area, artwork: ArtworkSize, placement: Placement, photo: PhotoRect, u: number, v: number) {
  const box = motifBox(area, artwork, placement);
  if (!box) return null;
  return { x: photo.left + (box.left + u * box.width) * photo.printWidth, y: photo.top + (box.top + v * box.height) * photo.printHeight };
}

/** A pixel position of the server print file in photo pixels, through the same calibrated rectangle. */
export function printPixelInPhoto(area: Pick<Area, "widthPx" | "heightPx">, photo: PhotoRect, x: number, y: number) {
  return { x: photo.left + x / area.widthPx * photo.printWidth, y: photo.top + y / area.heightPx * photo.printHeight };
}

const decimal = new Intl.NumberFormat("de-CH", { maximumFractionDigits: 1 });
/**
 * A measured size (print area, placed motif) in centimetres, rounded to the nearest
 * millimetre, in the same de-CH style as the studio's other cm values. Upper-limit
 * claims («reicht für höchstens …») keep the designer's rounded-down `centimetres`.
 */
export const formatCm = (mm: number) => Number.isFinite(mm) && mm > 0 ? decimal.format(Math.round(mm) / 10) : "–";

/** Print size of the motif and of the whole print area in cm, plus a short DPI state for the UI. */
export function placementSummary(area: Area, artwork: ArtworkSize, placement: Placement) {
  const geometry = placementGeometry(area, artwork, placement);
  const dpi = geometry.dpi !== undefined && Number.isFinite(geometry.dpi) ? Math.floor(geometry.dpi) : null;
  return {
    ok: geometry.ok, boundsOk: geometry.boundsOk === true, resolutionOk: geometry.resolutionOk === true,
    motifCm: geometry.widthMm !== undefined && geometry.heightMm !== undefined ? `${formatCm(geometry.widthMm)} × ${formatCm(geometry.heightMm)} cm` : null,
    areaCm: `${formatCm(area.widthMm)} × ${formatCm(area.heightMm)} cm`,
    dpi, minDpi: area.minDpi, reason: geometry.reason,
  };
}

/** True when two variants/sides print on differently sized areas (e.g. size S versus L). */
export function printAreaChanged(previous: Pick<Area, "widthPx" | "heightPx" | "position"> | undefined, next: Pick<Area, "widthPx" | "heightPx" | "position">) {
  return Boolean(previous && (previous.widthPx !== next.widthPx || previous.heightPx !== next.heightPx || previous.position !== next.position));
}

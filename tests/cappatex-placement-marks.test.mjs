// Print-mark comparison: browser projection versus the real server print file.
// Offline only. Synthetic asymmetric motifs, registry print areas and calibrated
// photo rectangles; no image download, provider call or approval.
import assert from "node:assert/strict";
import { test } from "node:test";
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { decode, encode } from "fast-png";

registerHooks({ resolve(specifier, context, next) {
  if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const candidate = new URL(`${specifier}.ts`, context.parentURL);
    if (existsSync(candidate)) return next(candidate.href, context);
  }
  return next(specifier, context);
} });
const { renderPrintFile } = await import("../app/cappatex-print-file.ts");
const { printFileProof } = await import("../app/cappatex-print-proof.ts");
const { printRaster, assertPreparedRaster } = await import("../app/cappatex-print-raster.ts");
const { initialPlacement } = await import("../app/cappatex-print-profile.ts");
const { CAPPATEX_DESIGN_PROFILES } = await import("../app/cappatex-design-profiles.ts");
const { clampPlacement, motifBox, motifBoxStyle, motifPointInPhoto, photoPrintAreaBox, placementSummary, printPixelInPhoto }
  = await import("../app/cappatex-placement-view.ts");

// Every marker has its own colour on a transparent background. A mirrored, rotated,
// swapped or shifted print therefore moves at least one colour centroid.
const COLOURS = {
  red: [228, 32, 40, 255], green: [24, 168, 64, 255], blue: [32, 64, 224, 255],
  magenta: [214, 0, 196, 255], yellow: [250, 196, 0, 255], orange: [255, 120, 0, 128],
};
// Relative rectangles [x0, y0, x1, y1] of the motif, origin top-left.
const MOTIFS = {
  // «Farbecke»: red top-left, green top-right, blue bottom-left, nothing bottom-right,
  // plus a half-transparent patch whose alpha must survive.
  corners: [["red", [.04, .04, .26, .26]], ["green", [.80, .06, .94, .20]], ["blue", [.06, .80, .20, .94]],
    ["orange", [.62, .44, .76, .58]]],
  // «Asymmetrisches Kreuz»: long arms to the right and downwards, yellow dot bottom-right.
  cross: [["magenta", [.18, .30, .86, .38]], ["magenta", [.30, .10, .38, .92]], ["yellow", [.70, .66, .82, .78]]],
};
const SHAPES = { square: [1500, 1500], portrait: [1000, 1500], landscape: [1500, 1000], small: [360, 240] };

function syntheticMotif(kind, shape) {
  const [width, height] = SHAPES[shape], data = new Uint8Array(width * height * 4);
  for (const [colour, [x0, y0, x1, y1]] of MOTIFS[kind])
    for (let y = Math.floor(y0 * height); y < Math.floor(y1 * height); y++)
      for (let x = Math.floor(x0 * width); x < Math.floor(x1 * width); x++) data.set(COLOURS[colour], (y * width + x) * 4);
  const marks = {};
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    if (!data[i + 3]) continue;
    const colour = Object.keys(COLOURS).find(name => COLOURS[name].every((value, c) => value === data[i + c]));
    const mark = marks[colour] ||= { count: 0, x: 0, y: 0 };
    mark.count++; mark.x += x + .5; mark.y += y + .5;
  }
  for (const mark of Object.values(marks)) { mark.u = mark.x / mark.count / width; mark.v = mark.y / mark.count / height; }
  return { kind, shape, width, height, marks, bytes: () => encode({ width, height, data, channels: 4, depth: 8 }) };
}

// Registry sides with their own calibrated photo rectangle. Expired profiles stay in the
// math matrix: the projection contract must not depend on the sales state.
function registrySides() {
  return CAPPATEX_DESIGN_PROFILES.flatMap(profile => [["front", profile.variants], ["back", profile.backVariants || []]]
    .filter(([, variants]) => variants.length)
    .map(([side, variants]) => {
      const unique = new Map();
      for (const variant of variants) unique.set(JSON.stringify([variant.area, variant.mockup.left, variant.mockup.top,
        variant.mockup.printWidth, variant.mockup.printHeight]), variant);
      return { profile, side, variants: [...unique.values()] };
    }));
}
const at = {
  centre: (area, art) => initialPlacement(area, art),
  upperLeft: (area, art) => {
    const scale = Math.max(area.minScale, initialPlacement(area, art).scale * .75), box = motifBox(area, art, { x: .5, y: .5, scale });
    return { x: box.width / 2 + .04, y: box.height / 2 + .04, scale };
  },
  edgeTopLeft: (area, art) => {
    const scale = initialPlacement(area, art).scale, box = motifBox(area, art, { x: .5, y: .5, scale });
    return { x: box.width / 2, y: box.height / 2, scale };
  },
  edgeBottomRight: (area, art) => {
    const scale = initialPlacement(area, art).scale, box = motifBox(area, art, { x: .5, y: .5, scale });
    return { x: 1 - box.width / 2, y: 1 - box.height / 2, scale };
  },
  outside: (area, art) => {
    const scale = initialPlacement(area, art).scale, box = motifBox(area, art, { x: .5, y: .5, scale });
    return { x: 1 - box.width / 2 + .15, y: .5, scale };
  },
  tooLarge: (area) => ({ x: .5, y: .5, scale: area.maxScale }),
};
const serverAccepts = (area, art, placement) => {
  try { return printRaster(area, art, placement); } catch (error) { assert.equal(error.message, "invalid_placement"); return null; }
};
const near = (actual, expected, tolerance, label) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual.toFixed(3)} statt ${expected.toFixed(3)} (Toleranz ${tolerance})`);

test("browser projection and server raster give the same verdict and the same marks for every registry side, size and position", () => {
  const sides = registrySides();
  assert.ok(sides.length >= 8, "front and back sides of the registry are covered");
  let accepted = 0, rejected = 0, worst = 0;
  for (const { profile, side, variants } of sides) for (const variant of variants) for (const shape of Object.keys(SHAPES)) {
    const art = { width: SHAPES[shape][0], height: SHAPES[shape][1] }, { area, mockup } = variant;
    const label = `${profile.id} ${side} ${variant.color}/${variant.size} ${shape}`;
    // No stretching: the calibrated rectangle keeps the aspect of the print area.
    near((mockup.printWidth / mockup.printHeight) / (area.widthPx / area.heightPx), 1, .01, `${label} Fotorechteck-Seitenverhältnis`);
    for (const [position, place] of Object.entries(at)) {
      const placement = place(area, art), summary = placementSummary(area, art, placement), raster = serverAccepts(area, art, placement);
      const where = `${label} ${position}`;
      assert.equal(summary.ok, Boolean(raster), `${where}: Browser und Server entscheiden gleich`);
      if (position === "outside") assert.equal(summary.boundsOk, false, `${where}: deutlich ausserhalb wird abgelehnt`);
      if (["centre", "edgeTopLeft", "edgeBottomRight", "upperLeft"].includes(position) && summary.resolutionOk)
        assert.equal(summary.boundsOk, true, `${where}: am Rand und in der Mitte bleibt das Motiv innerhalb`);
      if (shape !== "small" && position === "centre") assert.equal(summary.ok, true, `${where}: «Passend einfügen» ergibt eine druckbare Platzierung`);
      if (!raster) { rejected++; continue; }
      accepted++;
      const box = motifBox(area, art, placement);
      near((box.height * mockup.printHeight) / (box.width * mockup.printWidth), art.height / art.width, .01 * art.height / art.width, `${where} Motiv-Seitenverhältnis im Foto`);
      for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1], [.5, .5], [.2, .7]]) {
        const browser = motifPointInPhoto(area, art, placement, mockup, u, v);
        const server = printPixelInPhoto(area, mockup, raster.left + u * raster.width, raster.top + v * raster.height);
        // printRaster rounds each edge to whole print pixels: at most one print pixel per point.
        const tolerance = Math.max(mockup.printWidth / area.widthPx, mockup.printHeight / area.heightPx);
        near(server.x, browser.x, tolerance, `${where} Punkt ${u}/${v} x`); near(server.y, browser.y, tolerance, `${where} Punkt ${u}/${v} y`);
        worst = Math.max(worst, Math.abs(server.x - browser.x), Math.abs(server.y - browser.y));
      }
    }
  }
  assert.ok(accepted > 300 && rejected > 100, `accepted ${accepted}, rejected ${rejected}: both outcomes are exercised`);
  assert.ok(worst < .25, `largest browser/server deviation ${worst.toFixed(3)} photo px`);
});

test("a small image fits size S but fails the 300 dpi check on size L, in the browser and on the server alike", () => {
  const art = { width: SHAPES.small[0], height: SHAPES.small[1] };
  const tshirt = CAPPATEX_DESIGN_PROFILES.find(profile => profile.id === "gildan-64000-opt-front");
  const large = tshirt.variants.find(variant => variant.size === "L"), small = tshirt.variants.find(variant => variant.size === "S");
  // 360 px on 4200 print px: even the smallest permitted motif (10 % of the width) is below 300 dpi.
  const tooLow = initialPlacement(large.area, art), summary = placementSummary(large.area, art, tooLow);
  assert.equal(summary.resolutionOk, false);
  assert.ok(summary.dpi < 300 && summary.dpi > 200, `L: ${summary.dpi} dpi`);
  assert.equal(serverAccepts(large.area, art, tooLow), null);
  // The smaller S print area still allows the minimum motif width at 300 dpi.
  const fits = initialPlacement(small.area, art);
  assert.equal(placementSummary(small.area, art, fits).ok, true);
  assert.ok(placementSummary(small.area, art, fits).dpi >= 300);
  assert.ok(serverAccepts(small.area, art, fits));
  // Switching S → L with the same relative placement must therefore show the DPI warning.
  assert.equal(placementSummary(large.area, art, fits).resolutionOk, false);
  assert.equal(serverAccepts(large.area, art, fits), null);
  const back = CAPPATEX_DESIGN_PROFILES.find(profile => profile.id === "bella-3480-tde-front").backVariants.find(variant => variant.size === "S");
  const placement = initialPlacement(back.area, art);
  assert.equal(placementSummary(back.area, art, placement).ok, true, "the same small image fits the small tank-top back");
  assert.ok(serverAccepts(back.area, art, placement));
});

test("the same relative placement on S and L hits the same photo point but prints at a different size", () => {
  const art = { width: 1500, height: 1500 };
  for (const { profile, side, variants } of registrySides()) {
    const byColour = Map.groupBy(variants, variant => `${variant.color}:${variant.mockup.url}`);
    for (const group of byColour.values()) {
      if (group.length < 2) continue;
      const sorted = group.toSorted((a, b) => a.area.widthPx - b.area.widthPx), smallest = sorted[0], largest = sorted.at(-1);
      if (smallest.area.widthPx === largest.area.widthPx) continue;
      const placement = at.upperLeft(largest.area, art);
      for (const [u, v] of [[0, 0], [1, 1], [.2, .7]]) {
        const s = motifPointInPhoto(smallest.area, art, placement, smallest.mockup, u, v), l = motifPointInPhoto(largest.area, art, placement, largest.mockup, u, v);
        near(s.x, l.x, .5, `${profile.id} ${side} ${smallest.size}/${largest.size} x`);
        near(s.y, l.y, .5, `${profile.id} ${side} ${smallest.size}/${largest.size} y`);
      }
      const cmSmall = placementSummary(smallest.area, art, placement), cmLarge = placementSummary(largest.area, art, placement);
      assert.notEqual(cmSmall.motifCm, cmLarge.motifCm, `${profile.id} ${side}: the printed size differs between ${smallest.size} and ${largest.size}`);
      assert.ok(cmSmall.dpi > cmLarge.dpi, "the smaller print area has the higher resolution");
    }
  }
});

test("a saved placement is reproduced exactly on reopen and never silently fits another print area", () => {
  const art = { width: 1500, height: 1000 };
  const tshirt = CAPPATEX_DESIGN_PROFILES.find(profile => profile.id === "gildan-64000-opt-front").variants.find(variant => variant.size === "L");
  const tank = CAPPATEX_DESIGN_PROFILES.find(profile => profile.id === "bella-3480-tde-front").variants.find(variant => variant.size === "L");
  const placement = at.upperLeft(tshirt.area, art), raster = printRaster(tshirt.area, art, placement);
  const reopened = JSON.parse(JSON.stringify({ placement, raster: { left: raster.left, top: raster.top, width: raster.width, height: raster.height }, dpi: raster.dpi }));
  assert.deepEqual(motifBoxStyle(tshirt.area, art, reopened.placement), motifBoxStyle(tshirt.area, art, placement));
  assert.doesNotThrow(() => assertPreparedRaster({ area: tshirt.area, artwork: art, ...reopened }));
  assert.throws(() => assertPreparedRaster({ area: tank.area, artwork: art, ...reopened }), /prepared_raster_changed|invalid_placement/,
    "another product's print area needs a new placement and a new print file");
  // «Passend einfügen» on the other product: centred, inside and printable.
  const fitted = initialPlacement(tank.area, art);
  assert.deepEqual([fitted.x, fitted.y], [.5, .5]);
  assert.equal(placementSummary(tank.area, art, fitted).ok, true);
  // Moving by hand never leaves the print area and keeps the scale limits.
  const clamped = clampPlacement(tank.area, art, { x: 2, y: -1, scale: 5 });
  assert.equal(clamped.scale, tank.area.maxScale);
  const box = motifBox(tank.area, art, clamped);
  assert.ok(box.left >= -1e-9 && box.top >= -1e-9 && box.left + box.width <= 1 + 1e-9 && box.top + Math.min(box.height, 1) <= 1 + 1e-9);
});

// Streams the real rgba-area-v1 file once and keeps only per-colour sums.
async function measurePrintFile(bytes, area, raster) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), parts = [];
  let offset = 8, width = 0, height = 0;
  while (offset < bytes.length) {
    const length = view.getUint32(offset), type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    if (type === "IHDR") { width = view.getUint32(offset + 8); height = view.getUint32(offset + 12); }
    if (type === "IDAT") parts.push(bytes.subarray(offset + 8, offset + 8 + length));
    offset += length + 12;
  }
  assert.deepEqual([width, height], [area.widthPx, area.heightPx], "the print file always covers the full provider print area");
  const marks = {}, row = new Uint8Array(width * 4 + 1);
  let filled = 0, y = 0, strayOutside = 0, unknownColour = 0;
  const reader = new Blob(parts).stream().pipeThrough(new DecompressionStream("deflate")).getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    for (let index = 0; index < value.length;) {
      const take = Math.min(row.length - filled, value.length - index);
      row.set(value.subarray(index, index + take), filled); filled += take; index += take;
      if (filled !== row.length) continue;
      assert.equal(row[0], 0);
      for (let x = 0; x < width; x++) {
        const i = 1 + x * 4, alpha = row[i + 3];
        if (!alpha) continue;
        if (x < raster.left || x >= raster.left + raster.width || y < raster.top || y >= raster.top + raster.height) strayOutside++;
        const colour = Object.keys(COLOURS).find(name => [0, 1, 2].every(c => Math.abs(COLOURS[name][c] - row[i + c]) <= 1));
        if (!colour) { unknownColour++; continue; }
        const mark = marks[colour] ||= { mass: 0, x: 0, y: 0, maxAlpha: 0 };
        mark.mass += alpha; mark.x += alpha * (x + .5); mark.y += alpha * (y + .5); mark.maxAlpha = Math.max(mark.maxAlpha, alpha);
      }
      filled = 0; y++;
    }
  }
  assert.equal(y, height);
  for (const mark of Object.values(marks)) { mark.cx = mark.x / mark.mass; mark.cy = mark.y / mark.mass; }
  return { marks, strayOutside, unknownColour };
}
function measureProof(proof) {
  const image = decode(proof.bytes), marks = {};
  for (let y = 0; y < image.height; y++) for (let x = 0; x < image.width; x++) {
    const i = (y * image.width + x) * 4, alpha = image.data[i + 3];
    if (!alpha) continue;
    const colour = Object.keys(COLOURS).find(name => [0, 1, 2].every(c => Math.abs(COLOURS[name][c] - image.data[i + c]) <= 1));
    if (!colour) continue;
    const mark = marks[colour] ||= { mass: 0, x: 0, y: 0 };
    mark.mass += alpha; mark.x += alpha * (x + .5); mark.y += alpha * (y + .5);
  }
  for (const mark of Object.values(marks)) { mark.cx = mark.x / mark.mass; mark.cy = mark.y / mark.mass; }
  return { marks, width: image.width, height: image.height };
}

const sideOf = (profileId, side) => {
  const profile = CAPPATEX_DESIGN_PROFILES.find(item => item.id === profileId);
  assert.ok(profile, `${profileId} is registered`);
  const variants = side === "back" ? profile.backVariants : profile.variants;
  assert.ok(variants?.length, `${profileId} has a ${side}`);
  const sorted = variants.toSorted((a, b) => a.area.widthPx - b.area.widthPx);
  return { smallest: sorted[0], largest: sorted.at(-1) };
};
// Representative full-size renders: every checked product and side, smallest and largest area.
const RENDERS = [
  ["gildan-64000-opt-front", "front", "smallest", "corners", "portrait", "upperLeft"],
  ["gildan-64000-opt-front", "front", "smallest", "cross", "landscape", "edgeBottomRight"],
  ["gildan-64000-opt-front", "front", "largest", "corners", "portrait", "upperLeft"],
  ["gildan-64000-opt-front", "front", "largest", "cross", "landscape", "edgeBottomRight"],
  ["gildan-2400-opt-front", "front", "largest", "cross", "square", "centre"],
  ["bella-3480-tde-front", "front", "smallest", "corners", "square", "edgeTopLeft"],
  ["bella-3480-tde-front", "front", "largest", "cross", "portrait", "upperLeft"],
  ["bella-3480-tde-front", "back", "smallest", "cross", "small", "centre"],
  ["bella-3480-tde-front", "back", "largest", "corners", "landscape", "edgeBottomRight"],
  ["poster-eu-opt-front", "front", "smallest", "corners", "portrait", "upperLeft"],
  ["poster-eu-opt-front", "front", "largest", "cross", "square", "centre"],
];

test("the real print file and its stage-3 proof show every mark where the browser draws it: not mirrored, cut or moved", async () => {
  const motifs = new Map();
  for (const [profileId, side, which, kind, shape, position] of RENDERS) {
    const variant = sideOf(profileId, side)[which], { area, mockup } = variant;
    const key = `${kind}:${shape}`;
    if (!motifs.has(key)) { const motif = syntheticMotif(kind, shape); motifs.set(key, { motif, bytes: motif.bytes() }); }
    const { motif, bytes } = motifs.get(key), art = { width: motif.width, height: motif.height };
    const placement = at[position](area, art), label = `${profileId} ${side} ${variant.size} ${kind}/${shape} ${position}`;
    assert.equal(placementSummary(area, art, placement).ok, true, `${label}: the test placement is printable`);
    const file = await renderPrintFile(bytes, area, placement);
    const measured = await measurePrintFile(file.bytes, area, file.raster);
    assert.equal(measured.strayOutside, 0, `${label}: nothing outside the placed motif box`);
    assert.equal(measured.unknownColour, 0, `${label}: transparent edges keep pure colours`);
    const sx = file.raster.width / motif.width, sy = file.raster.height / motif.height;
    for (const [colour, source] of Object.entries(motif.marks)) {
      const mark = measured.marks[colour];
      assert.ok(mark, `${label}: ${colour} mark is printed`);
      const expectedMass = source.count * sx * sy * COLOURS[colour][3];
      near(mark.mass / expectedMass, 1, .01, `${label} ${colour} printed area (not cut)`);
      near(mark.cx, file.raster.left + source.u * file.raster.width, .6, `${label} ${colour} print x`);
      near(mark.cy, file.raster.top + source.v * file.raster.height, .6, `${label} ${colour} print y`);
      // The same mark in the calibrated product photo: browser projection versus server file.
      const browser = motifPointInPhoto(area, art, placement, mockup, source.u, source.v);
      const server = printPixelInPhoto(area, mockup, mark.cx, mark.cy);
      near(server.x, browser.x, .5, `${label} ${colour} photo x`); near(server.y, browser.y, .5, `${label} ${colour} photo y`);
    }
    if (kind === "corners") {
      const { red, green, blue, orange } = measured.marks;
      assert.ok(red.cx < green.cx && Math.abs(red.cy - green.cy) < Math.abs(red.cx - green.cx), `${label}: not mirrored horizontally`);
      assert.ok(red.cy < blue.cy && Math.abs(red.cx - blue.cx) < Math.abs(red.cy - blue.cy), `${label}: not flipped vertically or rotated`);
      assert.equal(orange.maxAlpha, 128, `${label}: half transparency survives`);
    } else {
      const { magenta, yellow } = measured.marks, centre = { x: file.raster.left + .34 * file.raster.width, y: file.raster.top + .34 * file.raster.height };
      assert.ok(magenta.cx > centre.x && magenta.cy > centre.y, `${label}: long cross arms stay right and down`);
      assert.ok(yellow.cx > magenta.cx && yellow.cy > magenta.cy, `${label}: yellow dot stays bottom right`);
    }
    // Stage 3 draws this proof over the whole calibrated rectangle (inset: 0).
    const proof = measureProof(await printFileProof(file.bytes));
    for (const [colour, source] of Object.entries(motif.marks)) {
      const mark = proof.marks[colour];
      assert.ok(mark, `${label}: ${colour} mark is visible in the proof`);
      const browser = motifPointInPhoto(area, art, placement, mockup, source.u, source.v);
      near(mockup.left + mark.cx / proof.width * mockup.printWidth, browser.x, 1.5, `${label} ${colour} proof x`);
      near(mockup.top + mark.cy / proof.height * mockup.printHeight, browser.y, 1.5, `${label} ${colour} proof y`);
    }
    // The editor's CSS box is the same box in percent of the calibrated rectangle.
    const style = motifBoxStyle(area, art, placement), rect = photoPrintAreaBox(mockup);
    near(parseFloat(rect.left) / 100 * mockup.width, mockup.left, 1e-9, `${label} rectangle left`);
    near(mockup.left + parseFloat(style.left) / 100 * mockup.printWidth, printPixelInPhoto(area, mockup, file.raster.left, 0).x,
      Math.max(.5, mockup.printWidth / area.widthPx), `${label} CSS left`);
  }
});

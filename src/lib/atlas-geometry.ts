/**
 * Geometry for the statewide river map: reading and writing the path data in
 * `src/data/river-maps.json`, and finding which river a tap or a pointer is on.
 *
 * Everything here works in the shared map frame of that file (Michigan fitted
 * to 100 units wide), and is pure so the server can prepare the data and the
 * browser can hit-test it with the same code.
 */

export type Pt = [number, number];
/** x0, y0, x1, y1 in map units. */
export type Box = [number, number, number, number];

/**
 * The pieces of a path written with M, m, L, l and Z, including the implicit
 * linetos that follow a moveto, multiplied by `scale`. Enough for the paths
 * this site writes; curves are not read.
 */
export function parsePath(d: string, scale = 1): Pt[][] {
  const lines: Pt[][] = [];
  const tokens = d.match(/[MmLlZz]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? [];
  let cmd = "M";
  let x = 0;
  let y = 0;
  let line: Pt[] = [];
  let i = 0;
  while (i < tokens.length) {
    const t = tokens[i];
    if (/^[MmLlZz]$/.test(t)) {
      cmd = t;
      i++;
      if (cmd === "Z" || cmd === "z") {
        if (line.length) lines.push(line);
        line = [];
      }
      continue;
    }
    const a = Number(t);
    const b = Number(tokens[i + 1]);
    i += 2;
    if (Number.isNaN(b)) break;
    const relative = cmd === "m" || cmd === "l";
    x = relative ? x + a : a;
    y = relative ? y + b : b;
    if (cmd === "M" || cmd === "m") {
      if (line.length) lines.push(line);
      line = [];
      // Pairs after a moveto are linetos of the same kind.
      cmd = cmd === "M" ? "L" : "l";
    }
    line.push([x * scale, y * scale]);
  }
  if (line.length) lines.push(line);
  return lines;
}

/**
 * Path data on an integer grid of 1/q map units, each piece an absolute moveto
 * then relative linetos ("M3533 2260l2 22-1 3"). Drawn inside a
 * `scale(1/q)` group it is ordinary SVG, and it is about half the size of
 * two-decimal absolute coordinates.
 */
export function encodeRelative(lines: Pt[][], q: number, closed = false): string {
  let out = "";
  for (const l of lines) {
    if (!l.length) continue;
    let px = Math.round(l[0][0] * q);
    let py = Math.round(l[0][1] * q);
    out += `M${px} ${py}`;
    const deltas: number[] = [];
    for (let k = 1; k < l.length; k++) {
      const nx = Math.round(l[k][0] * q);
      const ny = Math.round(l[k][1] * q);
      if (nx === px && ny === py) continue;
      deltas.push(nx - px, ny - py);
      px = nx;
      py = ny;
    }
    if (deltas.length) out += "l" + deltas.map((n, k) => (k === 0 || n < 0 ? String(n) : ` ${n}`)).join("");
    if (closed) out += "Z";
  }
  return out;
}

/** Squared distance from p to the segment a–b. */
export function segDist2(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len)) : 0;
  const x = ax + t * dx - px;
  const y = ay + t * dy - py;
  return x * x + y * y;
}

export interface HitShape {
  id: string;
  /** Each piece of the drawn line as flat x,y pairs. */
  lines: Float64Array[];
  dot: Pt;
  bbox: Box;
  /** Drawn heavier on the map (a reach profiled by hand), so it wins a near tie. */
  major: boolean;
  /** The lines are a lake's shores, islands included: anywhere on the water is on it. */
  area?: boolean;
}

/** `d` is path data on the 1/q grid of `encodeRelative`. */
export function buildHitShape(id: string, d: string, dot: Pt, major: boolean, q = 1, area = false): HitShape {
  const lines = parsePath(d, 1 / q).map((l) => Float64Array.from(l.flat()));
  let [x0, y0, x1, y1] = [dot[0], dot[1], dot[0], dot[1]];
  for (const l of lines) {
    for (let i = 0; i < l.length; i += 2) {
      x0 = Math.min(x0, l[i]);
      x1 = Math.max(x1, l[i]);
      y0 = Math.min(y0, l[i + 1]);
      y1 = Math.max(y1, l[i + 1]);
    }
  }
  return { id, lines, dot, bbox: [x0, y0, x1, y1], major, ...(area ? { area } : {}) };
}

export interface Hit {
  id: string;
  /** Distance in map units from the point to the river's line or its dot, whichever is nearer. */
  dist: number;
}

/** Whether p is on the water: inside a shore and not on an island, by the even-odd rule. */
function onWater([px, py]: Pt, lines: Float64Array[]): boolean {
  let inside = false;
  for (const l of lines)
    for (let i = 0, j = l.length - 2; i < l.length; j = i, i += 2)
      if (l[i + 1] > py !== l[j + 1] > py && px < ((l[j] - l[i]) * (py - l[i + 1])) / (l[j + 1] - l[i + 1]) + l[i]) inside = !inside;
  return inside;
}

/**
 * Every river within `tol` map units of `p`, nearest first. A river whose
 * drawn dot is within `dotTol` of the point comes before any line, since the
 * dot is the mark a reader aims at (two reaches of one river can share water,
 * and only the dot tells them apart). Among lines, a reach profiled by hand
 * beats a DNR-records stream drawn on the same water when the two are within a
 * fifth of the tolerance of each other, since its heavier line is the one the
 * eye lands on.
 */
export function hitTest(shapes: HitShape[], p: Pt, tol: number, dotTol = 0): Hit[] {
  const tol2 = tol * tol;
  const hits: (Hit & { major: boolean; dotDist: number })[] = [];
  for (const s of shapes) {
    const [x0, y0, x1, y1] = s.bbox;
    if (p[0] < x0 - tol || p[0] > x1 + tol || p[1] < y0 - tol || p[1] > y1 + tol) continue;
    const dot2 = (p[0] - s.dot[0]) ** 2 + (p[1] - s.dot[1]) ** 2;
    let best = dot2;
    for (const l of s.lines) {
      if (l.length === 2) {
        best = Math.min(best, (p[0] - l[0]) ** 2 + (p[1] - l[1]) ** 2);
        continue;
      }
      for (let i = 0; i + 3 < l.length; i += 2) {
        const d2 = segDist2(p[0], p[1], l[i], l[i + 1], l[i + 2], l[i + 3]);
        if (d2 < best) best = d2;
      }
    }
    if (s.area && best > 0 && onWater(p, s.lines)) best = 0;
    if (best <= tol2) hits.push({ id: s.id, dist: Math.sqrt(best), major: s.major, dotDist: Math.sqrt(dot2) });
  }
  const slack = tol * 0.2;
  hits.sort((a, b) => {
    const aDot = a.dotDist <= dotTol;
    const bDot = b.dotDist <= dotTol;
    if (aDot || bDot) return aDot && bDot ? a.dotDist - b.dotDist : aDot ? -1 : 1;
    if (Math.abs(a.dist - b.dist) <= slack && a.major !== b.major) return a.major ? -1 : 1;
    return a.dist - b.dist;
  });
  return hits.map(({ id, dist }) => ({ id, dist }));
}

/** The union of boxes, or null for none. */
export function unionBox(boxes: Box[]): Box | null {
  if (!boxes.length) return null;
  return boxes.reduce<Box>((u, b) => [Math.min(u[0], b[0]), Math.min(u[1], b[1]), Math.max(u[2], b[2]), Math.max(u[3], b[3])], [...boxes[0]]);
}

/* ------------------------------------------------------------------ */
/* The view: where the map is centered and how far it is zoomed         */
/* ------------------------------------------------------------------ */

/** Center in map units and scale in screen pixels per map unit. */
export interface View {
  cx: number;
  cy: number;
  s: number;
}

/** Screen pixels the overlay card covers on each side of the plate. */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}
export const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

/** The view that fits `box` into the part of a W by H plate the card leaves free, with `pad` pixels to spare. */
export function fitBox(box: Box, W: number, H: number, insets: Insets = NO_INSETS, pad = 24): View {
  const freeW = Math.max(40, W - insets.left - insets.right - 2 * pad);
  const freeH = Math.max(40, H - insets.top - insets.bottom - 2 * pad);
  const bw = Math.max(box[2] - box[0], 0.5);
  const bh = Math.max(box[3] - box[1], 0.5);
  const s = Math.min(freeW / bw, freeH / bh);
  return centerIn([(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], s, W, H, insets);
}

/** The view at scale s that puts map point p at the middle of the free part of the plate. */
export function centerIn(p: Pt, s: number, W: number, H: number, insets: Insets = NO_INSETS): View {
  const freeCx = (insets.left + (W - insets.right)) / 2;
  const freeCy = (insets.top + (H - insets.bottom)) / 2;
  return { cx: p[0] - (freeCx - W / 2) / s, cy: p[1] - (freeCy - H / 2) / s, s };
}

export function toScreen(p: Pt, v: View, W: number, H: number): Pt {
  return [(p[0] - v.cx) * v.s + W / 2, (p[1] - v.cy) * v.s + H / 2];
}

export function toMap(px: number, py: number, v: View, W: number, H: number): Pt {
  return [v.cx + (px - W / 2) / v.s, v.cy + (py - H / 2) / v.s];
}

/** Zoom by `factor` keeping the map point under screen point (px, py) where it is. */
export function zoomAround(v: View, factor: number, px: number, py: number, W: number, H: number): View {
  const anchor = toMap(px, py, v, W, H);
  const s = v.s * factor;
  return { cx: anchor[0] - (px - W / 2) / s, cy: anchor[1] - (py - H / 2) / s, s };
}

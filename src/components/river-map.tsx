import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import maps from "@/data/river-maps.json";
import type { Region } from "@/data";
import { CARD_FRAME, PROFILE_FRAME, describePlace, googleMapsUrl, plateToLatLon, plateWindow, type PlaceRef, type PlateWindow } from "@/lib/river-plate";
import { cn } from "@/lib/utils";

/**
 * River plates: each river's main stem drawn large, zoomed to its own extent,
 * over Michigan engraved in the ink-2 of the home page map, with a
 * locator inset of the whole state. Geometry is Census and USGS public-domain
 * data built by `scripts/build-river-maps.ts`.
 *
 * The state outline is heavy, so it is defined once per page by
 * <RiverMapDefs /> and every plate references it with <use>.
 *
 * <RiverMap /> is the small plate on a river card. <RiverProfilePlate /> is
 * the one on a river's own page: the same engraving closer in, with the ends
 * of the river marked, the nearest towns named and a scale bar, over a key
 * that says in words where the river begins and ends.
 */

type Point = [number, number];
type RiverShape = {
  d: string;
  dot: Point;
  box: [number, number, number, number];
  /** Source and mouth of the drawn line, where the build could tell them apart by elevation. */
  ends?: { source: Point; mouth: Point; dropM: number };
  near?: { source?: PlaceRef; mouth?: PlaceRef; dot?: PlaceRef };
  towns?: { name: string; p: Point; pop: number }[];
};
const RIVERS = maps.rivers as unknown as Record<string, RiverShape>;
const LAND_ID = "mi-land";

export function RiverMapDefs() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <defs>
        <path id={LAND_ID} d={maps.outline} vectorEffect="non-scaling-stroke" />
      </defs>
    </svg>
  );
}

const CORNERS = {
  "bottom-right": "right-2 bottom-2",
  "bottom-left": "left-2 bottom-2",
  "top-right": "right-2 top-2",
  "top-left": "left-2 top-2",
} as const;
type Corner = keyof typeof CORNERS;

/** The corner where the locator covers the fewest river points (and not the dot), bottom right on a tie. */
function quietCorner({ d, dot }: RiverShape, view: PlateWindow): Corner {
  const nums = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const pts: [number, number][] = [];
  for (let i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
  // Locator footprint: 22% of the width, and the state's aspect in height, plus its margin.
  const fw = view.w * 0.27;
  const fh = fw * (maps.height / maps.width) * 1.05;
  let best: Corner = "bottom-right";
  let fewest = Infinity;
  for (const corner of Object.keys(CORNERS) as Corner[]) {
    const x0 = corner.endsWith("right") ? view.x + view.w - fw : view.x;
    const y0 = corner.startsWith("bottom") ? view.y + view.h - fh : view.y;
    const inside = ([x, y]: [number, number]) => x >= x0 && x <= x0 + fw && y >= y0 && y <= y0 + fh;
    const hits = pts.filter(inside).length + (inside(dot) ? 1000 : 0);
    if (hits < fewest) [best, fewest] = [corner, hits];
  }
  return best;
}

export function RiverMap({ riverId, region, className }: { riverId: string; region: Region; className?: string }) {
  const river = RIVERS[riverId];
  if (!river) return null;
  const view = plateWindow(river.box, CARD_FRAME);
  const hatch = `hatch-${riverId}`;
  // Keep hatch spacing and the dot a constant size on screen whatever the zoom.
  const unit = view.w / 100;
  return (
    <div aria-hidden className={cn("relative aspect-[16/10] overflow-hidden", className)}>
      <svg viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} preserveAspectRatio="xMidYMid slice" className="block size-full">
        <defs>
          <pattern id={hatch} width={unit * 1.4} height={unit * 1.4} patternUnits="userSpaceOnUse" patternTransform="rotate(-32)">
            <rect width={unit * 1.4} height={unit * 0.28} fill="var(--ink-2)" opacity="0.2" />
          </pattern>
        </defs>
        <rect x={view.x} y={view.y} width={view.w} height={view.h} style={{ fill: "color-mix(in oklch, var(--marine) 18%, var(--card))" }} />
        <use href={`#${LAND_ID}`} className="fill-card" />
        <use href={`#${LAND_ID}`} fill={`url(#${hatch})`} />
        <use href={`#${LAND_ID}`} fill="none" stroke="var(--ink-2)" strokeWidth={1.25} strokeLinejoin="round" />
        {river.d ? (
          <>
            <path d={river.d} fill="none" className="stroke-card" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            <path d={river.d} fill="none" stroke="var(--marine)" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </>
        ) : null}
        {/* A cream halo keeps the dot apart from the line, including the U.P.'s steel dot on a steel river. */}
        <circle cx={river.dot[0]} cy={river.dot[1]} r={unit * 3.6} className="fill-card" />
        <circle cx={river.dot[0]} cy={river.dot[1]} r={unit * 2.7} className={`map-dot map-dot-${region}`} style={{ strokeWidth: 2 }} vectorEffect="non-scaling-stroke" />
      </svg>
      <Locator view={view} dot={river.dot} region={region} corner={quietCorner(river, view)} />
    </div>
  );
}

/** The whole state, small, with the plate's window outlined. */
function Locator({ view, dot, region, corner }: { view: PlateWindow; dot: Point; region: Region; corner: Corner }) {
  return (
    <svg
      viewBox={`-3 -3 ${maps.width + 6} ${maps.height + 6}`}
      className={cn("absolute w-[22%] min-w-14 rounded-md border border-ink/40 bg-card p-1", CORNERS[corner], " shadow-[0_4px_8px_-4px_oklch(0.2_0.045_206/0.5)]")}
    >
      <use href={`#${LAND_ID}`} fill="var(--ink-2)" opacity="0.35" />
      <rect x={view.x} y={view.y} width={view.w} height={view.h} fill="none" className="stroke-ink" strokeWidth={1.25} vectorEffect="non-scaling-stroke" />
      <circle cx={dot[0]} cy={dot[1]} r={3.2} className={`map-dot map-dot-${region}`} style={{ strokeWidth: 1 }} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* The plate on a river's own page                                     */
/* ------------------------------------------------------------------ */

/** The page plate is drawn on a 400 by 300 sheet so its lettering is set in whole units; the river sits in a scaled group. */
const SHEET = { w: 400, h: 400 / PROFILE_FRAME.aspect };
/** Lettering size on the sheet: 14 units is about 12 px at the plate's 340 px, the smallest size the site sets. */
const LETTER = 14;
const MILES_PER_KM = 0.6214;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

interface PlacedLabel {
  key: string;
  text: string;
  x: number;
  y: number;
  anchor: "start" | "end" | "middle";
  caps: boolean;
}

/**
 * Set a name beside its point: right, left, above or below, whichever fits on
 * the sheet, clears everything already placed and covers the least river.
 * Returns nothing when no side works, and the name is left off the plate.
 */
function placeLabel(key: string, text: string, at: Point, caps: boolean, gap: number, taken: Box[], line: Point[]): PlacedLabel | null {
  const width = text.length * LETTER * (caps ? 0.74 : 0.55) + 4;
  const height = LETTER * 1.25;
  const sides: { anchor: PlacedLabel["anchor"]; x: number; y: number; box: Box }[] = [
    { anchor: "start", x: at[0] + gap, y: at[1] + LETTER * 0.36, box: { x: at[0] + gap, y: at[1] - height / 2, w: width, h: height } },
    { anchor: "end", x: at[0] - gap, y: at[1] + LETTER * 0.36, box: { x: at[0] - gap - width, y: at[1] - height / 2, w: width, h: height } },
    { anchor: "middle", x: at[0], y: at[1] - gap - LETTER * 0.2, box: { x: at[0] - width / 2, y: at[1] - gap - height, w: width, h: height } },
    { anchor: "middle", x: at[0], y: at[1] + gap + LETTER * 0.86, box: { x: at[0] - width / 2, y: at[1] + gap, w: width, h: height } },
  ];
  const edge = 6;
  const fits = sides
    .filter(({ box }) => box.x >= edge && box.y >= edge && box.x + box.w <= SHEET.w - edge && box.y + box.h <= SHEET.h - edge && !taken.some((t) => overlaps(box, t)))
    .map((side) => ({ side, covered: line.filter(([x, y]) => x >= side.box.x && x <= side.box.x + side.box.w && y >= side.box.y && y <= side.box.y + side.box.h).length }))
    .sort((a, b) => a.covered - b.covered);
  if (!fits.length) return null;
  const { side } = fits[0];
  taken.push(side.box);
  return { key, text, x: side.x, y: side.y, anchor: side.anchor, caps };
}

/** A round number of miles that makes a bar about a fifth of the sheet wide. */
function scaleBar(unitsPerSheetUnit: number): { miles: number; length: number } {
  const milesPerSheetUnit = unitsPerSheetUnit * maps.kmPerUnit * MILES_PER_KM;
  const miles = [100, 50, 20, 10, 5, 2, 1].find((m) => m / milesPerSheetUnit <= SHEET.w * 0.24) ?? 1;
  return { miles, length: miles / milesPerSheetUnit };
}

/** The marks the plate and its key share, drawn in a 12-unit box. */
function KeyMark({ kind, region }: { kind: "source" | "mouth" | "dot"; region: Region }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden className="mt-[0.3em] size-3 shrink-0">
      {kind === "source" ? <circle cx="6" cy="6" r="3.9" className="fill-card stroke-ink" strokeWidth="1.8" /> : null}
      {kind === "mouth" ? <circle cx="6" cy="6" r="4.6" className="fill-ink" /> : null}
      {kind === "dot" ? <circle cx="6" cy="6" r="4.6" className={`map-dot map-dot-${region}`} style={{ strokeWidth: 1 }} /> : null}
    </svg>
  );
}

/**
 * A river's own plate: where it runs, where it begins and ends, the towns
 * around it and how far apart they are, with the state inset for bearings.
 * The key underneath carries the same facts in words, so the drawing itself
 * is hidden from screen readers.
 */
export function RiverProfilePlate({ riverId, region, dotLabel, className }: { riverId: string; region: Region; dotLabel: string; className?: string }) {
  const river = RIVERS[riverId];
  if (!river) return null;
  const view = plateWindow(river.box, PROFILE_FRAME);
  const scale = SHEET.w / view.w;
  const toSheet = ([x, y]: Point): Point => [(x - view.x) * scale, (y - view.y) * scale];
  const hatch = `profile-hatch-${riverId}`;
  const corner = quietCorner(river, view);

  // What the lettering has to keep clear of: the state inset, the scale bar, and the marks themselves.
  const inset = { w: SHEET.w * 0.22 + 8, h: SHEET.w * 0.22 * ((maps.height + 6) / (maps.width + 6)) + 14, margin: 6 };
  const insetBox: Box = {
    x: corner.endsWith("right") ? SHEET.w - inset.w - inset.margin : inset.margin,
    y: corner.startsWith("bottom") ? SHEET.h - inset.h - inset.margin : inset.margin,
    w: inset.w,
    h: inset.h,
  };
  const bar = scaleBar(1 / scale);
  const barRight = corner === "bottom-left";
  const barBox: Box = { x: barRight ? SHEET.w - bar.length - 14 : 14, y: SHEET.h - 14 - LETTER * 1.5, w: bar.length, h: LETTER * 1.5 + 4 };
  const dot = toSheet(river.dot);
  const source = river.ends ? toSheet(river.ends.source) : null;
  const mouth = river.ends ? toSheet(river.ends.mouth) : null;
  const around = (p: Point, r: number): Box => ({ x: p[0] - r, y: p[1] - r, w: 2 * r, h: 2 * r });
  const barClear: Box = { x: barBox.x - 8, y: barBox.y - 4, w: barBox.w + 16, h: barBox.h + 8 };
  const taken: Box[] = [insetBox, barClear, around(dot, 11), ...(source ? [around(source, 7)] : []), ...(mouth ? [around(mouth, 7)] : [])];

  const line = (river.d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number).reduce<Point[]>((pts, n, i, all) => (i % 2 ? pts : [...pts, toSheet([n, all[i + 1]])]), []);
  const labels: PlacedLabel[] = [];
  const add = (label: PlacedLabel | null) => {
    if (label) labels.push(label);
  };
  if (mouth) add(placeLabel("mouth", "Ends", mouth, true, 11, taken, line));
  if (source) add(placeLabel("source", "Begins", source, true, 11, taken, line));
  // Towns the key names come first, then the largest; five names is what the plate holds without crowding.
  const inKey = new Set([river.near?.source?.name, river.near?.mouth?.name, river.near?.dot?.name]);
  const towns = (river.towns ?? [])
    .map((t) => ({ ...t, at: toSheet(t.p) }))
    .filter((t) => t.at[0] > 10 && t.at[0] < SHEET.w - 10 && t.at[1] > 10 && t.at[1] < SHEET.h - 10 && !overlaps(around(t.at, 3), insetBox) && !overlaps(around(t.at, 3), barClear));
  const shown: typeof towns = [];
  for (const town of [...towns.filter((t) => inKey.has(t.name)), ...towns.filter((t) => !inKey.has(t.name))]) {
    if (shown.length >= 5) break;
    const label = placeLabel(`town-${town.name}`, town.name, town.at, false, 7, taken, line);
    if (!label) continue;
    labels.push(label);
    shown.push(town);
  }

  const rows: { kind: "source" | "mouth" | "dot"; term: string; text: string }[] = [
    ...(river.near?.source ? [{ kind: "source" as const, term: "Begins", text: describePlace(river.near.source) }] : []),
    ...(river.near?.mouth ? [{ kind: "mouth" as const, term: "Ends", text: describePlace(river.near.mouth) }] : []),
    { kind: "dot", term: dotLabel, text: river.near?.dot ? describePlace(river.near.dot) : "" },
  ];

  return (
    <figure data-slot="river-plate" className={cn("overflow-hidden rounded-xl bg-card text-sm text-card-foreground ring-1 ring-foreground/10", className)}>
      <div aria-hidden className="relative overflow-hidden border-b border-ink/15" style={{ aspectRatio: `${SHEET.w} / ${SHEET.h}` }}>
        <svg viewBox={`0 0 ${SHEET.w} ${SHEET.h}`} className="block size-full">
          <defs>
            <pattern id={hatch} width={5.6 / scale} height={5.6 / scale} patternUnits="userSpaceOnUse" patternTransform="rotate(-32)">
              <rect width={5.6 / scale} height={1.1 / scale} fill="var(--ink-2)" opacity="0.2" />
            </pattern>
          </defs>
          <rect width={SHEET.w} height={SHEET.h} style={{ fill: "color-mix(in oklch, var(--marine) 18%, var(--card))" }} />
          <g transform={`scale(${scale}) translate(${-view.x} ${-view.y})`}>
            <use href={`#${LAND_ID}`} className="fill-card" />
            <use href={`#${LAND_ID}`} fill={`url(#${hatch})`} />
            <use href={`#${LAND_ID}`} fill="none" stroke="var(--ink-2)" strokeWidth={1.25} strokeLinejoin="round" />
            {river.d ? (
              <>
                <path d={river.d} fill="none" className="stroke-card" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                <path d={river.d} fill="none" stroke="var(--marine)" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </>
            ) : null}
          </g>
          {shown.map((t) => (
            <circle key={t.name} cx={t.at[0]} cy={t.at[1]} r={2.6} className="fill-card stroke-ink" strokeWidth={1.4} />
          ))}
          {/* The page's own reach or plant site, in the region's color as on every other plate. */}
          <circle cx={dot[0]} cy={dot[1]} r={11} className="fill-card" />
          <circle cx={dot[0]} cy={dot[1]} r={8} className={`map-dot map-dot-${region}`} style={{ strokeWidth: 1.6 }} />
          {source ? <circle cx={source[0]} cy={source[1]} r={5.2} className="fill-card stroke-ink" strokeWidth={2.2} /> : null}
          {mouth ? <circle cx={mouth[0]} cy={mouth[1]} r={6} className="fill-ink stroke-card" strokeWidth={1.4} /> : null}
          <g className="fill-ink" style={{ fontSize: LETTER, paintOrder: "stroke", stroke: "var(--card)", strokeWidth: 3.5, strokeLinejoin: "round" }}>
            {labels.map((l) => (
              <text
                key={l.key}
                x={l.x}
                y={l.y}
                textAnchor={l.anchor}
                style={l.caps ? { fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" } : { fontWeight: 500 }}
              >
                {l.text}
              </text>
            ))}
            <text x={barBox.x + bar.length / 2} y={barBox.y + LETTER} textAnchor="middle" style={{ fontWeight: 500 }}>
              {bar.miles} mi
            </text>
          </g>
          <path
            d={`M${barBox.x} ${SHEET.h - 20}v6h${bar.length}v-6`}
            fill="none"
            className="stroke-ink"
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
        </svg>
        <Locator view={view} dot={river.dot} region={region} corner={corner} />
      </div>
      <figcaption className="px-4 py-3">
        <span className="sr-only">Where the river runs. </span>
        <dl className="space-y-1 text-xs">
          {rows.map((row) => (
            <div key={row.kind} className="flex items-start gap-2">
              <KeyMark kind={row.kind} region={region} />
              <dt className="shrink-0 font-medium">{row.term}</dt>
              <dd className="min-w-0 text-pretty text-muted-foreground">{row.text}</dd>
            </div>
          ))}
        </dl>
        {/* The pin lands on the plate's own dot, not the river's looser centroid. */}
        <Button asChild variant="outline" className="mt-3 w-full">
          <a href={googleMapsUrl(plateToLatLon(river.dot, maps))} target="_blank" rel="noreferrer">
            Open in Google Maps
            <ExternalLink aria-hidden data-icon="inline-end" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </Button>
      </figcaption>
    </figure>
  );
}

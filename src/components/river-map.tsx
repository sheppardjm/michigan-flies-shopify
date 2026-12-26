import Image, { getImageProps } from "next/image";
import { ExternalLink } from "lucide-react";
import { RiverPlateStage } from "@/components/river-plate-stage";
import { Button } from "@/components/ui/button";
import atlasPlaces from "@/data/atlas-places.json";
import riverLines from "@/data/river-lines.json";
import maps from "@/data/river-maps.json";
import type { Region } from "@/data";
import { reachDetails } from "@/components/river-regs";
import { REACH_CORE_WIDTH, REACH_STYLE, type MapReach } from "@/lib/reach-style";
import { describeToday, reachToday, type RiverRegs } from "@/lib/river-regs";
import { CARD_FRAME, PROFILE_FRAME, WIDE_FRAME, describePlace, googleMapsUrl, plateToLatLon, plateWindow, type PlaceRef, type PlateFrame, type PlateWindow } from "@/lib/river-plate";
import { cn } from "@/lib/utils";

/**
 * River plates: each river's main stem drawn large, zoomed to its own extent,
 * over a terrain photograph of the same ground
 * (`scripts/build-river-terrain.ts`), with a locator inset of the whole state.
 * Geometry is Census and USGS public-domain
 * data built by `scripts/build-river-maps.ts`.
 *
 * The state outline is heavy, so it is defined once per page by
 * <RiverMapDefs /> and every plate references it with <use>.
 *
 * <RiverMap /> is the small plate on a river card. <RiverProfilePlate /> is
 * the centerpiece of a river's own page: the full width of the page, with the
 * ends of the river marked, the nearest towns named and a scale bar, over a
 * key that says in words where the river begins and ends.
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
/** The custom property behind each region's `.map-dot` color. */
const REGION_COLOR: Record<Region, string> = {
  "upper-peninsula": "--region-up",
  "northwest-lp": "--region-nw",
  "northeast-lp": "--region-ne",
  "southwest-lp": "--region-sw",
  "southeast-lp": "--region-se",
};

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
function quietCorner({ d, dot }: RiverShape, view: PlateWindow, share = 0.27): Corner {
  const nums = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const pts: [number, number][] = [];
  for (let i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
  // Locator footprint: its share of the width with its margin, and the state's aspect in height.
  const fw = view.w * share;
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

/** `first`: the page's first card, whose photograph a phone shows at once; the rest wait until they are scrolled near. */
export function RiverMap({ riverId, region, className, first = false }: { riverId: string; region: Region; className?: string; first?: boolean }) {
  const river = RIVERS[riverId];
  if (!river) return null;
  const view = plateWindow(river.box, CARD_FRAME);
  // Keep the dot a constant size on screen whatever the zoom.
  const unit = view.w / 100;
  return (
    // The ground's own green until the photograph is in.
    <div aria-hidden className={cn("relative aspect-[16/10] overflow-hidden bg-[oklch(0.72_0.035_140)]", className)}>
      {/* Built at the card's size already, so it skips the image optimizer. */}
      <Image src={`/photos/terrain/${riverId}.webp`} alt="" fill unoptimized loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : undefined} className="object-cover" />
      <svg viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 block size-full">
        {river.d ? (
          <>
            <path d={river.d} fill="none" className="stroke-card" strokeWidth={7.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            <path d={river.d} fill="none" stroke="var(--marine)" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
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
function Locator({ view, dot, region, corner, className }: { view: PlateWindow; dot: Point; region: Region; corner: Corner; className?: string }) {
  return (
    <svg
      viewBox={`-3 -3 ${maps.width + 6} ${maps.height + 6}`}
      className={cn("absolute w-[22%] min-w-14 rounded-md border border-ink/40 bg-card p-1", CORNERS[corner], "shadow-[0_4px_8px_-4px_oklch(0.2_0.045_206/0.5)]", className)}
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

/**
 * The page plate is drawn on a sheet of whole units so its lettering keeps its
 * size; the river sits in a scaled group. Phones get a 400 by 300 sheet close
 * in on the river, wider screens one the width of the page.
 */
interface Sheet {
  frame: PlateFrame;
  w: number;
  h: number;
  /** Lettering size: about 12 px at the narrowest the sheet is shown, the smallest size the site sets. */
  letter: number;
  /** Size of the marks, against the phone sheet's. */
  mark: number;
  /** The state inset's share of the width. */
  inset: number;
  /** How many towns the sheet holds without crowding. */
  towns: number;
}
const PHONE_SHEET: Sheet = { frame: PROFILE_FRAME, w: 400, h: 400 / PROFILE_FRAME.aspect, letter: 14, mark: 1, inset: 0.22, towns: 5 };
const WIDE_SHEET: Sheet = { frame: WIDE_FRAME, w: 1120, h: 1120 / WIDE_FRAME.aspect, letter: 18, mark: 1.3, inset: 0.12, towns: 9 };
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
  /** A rule type, set heavier than a town. */
  strong?: boolean;
}

/**
 * Set a name beside its point: right, left, above or below, whichever fits on
 * the sheet, clears everything already placed and covers the least river.
 * Returns nothing when no side works, and the name is left off the plate.
 */
function placeLabel(sheet: Sheet, key: string, text: string, at: Point, caps: boolean, gap: number, taken: Box[], line: Point[]): PlacedLabel | null {
  const width = text.length * sheet.letter * (caps ? 0.74 : 0.55) + 4;
  const height = sheet.letter * 1.25;
  const sides: { anchor: PlacedLabel["anchor"]; x: number; y: number; box: Box }[] = [
    { anchor: "start", x: at[0] + gap, y: at[1] + sheet.letter * 0.36, box: { x: at[0] + gap, y: at[1] - height / 2, w: width, h: height } },
    { anchor: "end", x: at[0] - gap, y: at[1] + sheet.letter * 0.36, box: { x: at[0] - gap - width, y: at[1] - height / 2, w: width, h: height } },
    { anchor: "middle", x: at[0], y: at[1] - gap - sheet.letter * 0.2, box: { x: at[0] - width / 2, y: at[1] - gap - height, w: width, h: height } },
    { anchor: "middle", x: at[0], y: at[1] + gap + sheet.letter * 0.86, box: { x: at[0] - width / 2, y: at[1] + gap, w: width, h: height } },
  ];
  const edge = 6;
  const fits = sides
    .filter(({ box }) => box.x >= edge && box.y >= edge && box.x + box.w <= sheet.w - edge && box.y + box.h <= sheet.h - edge && !taken.some((t) => overlaps(box, t)))
    .map((side) => ({ side, covered: line.filter(([x, y]) => x >= side.box.x && x <= side.box.x + side.box.w && y >= side.box.y && y <= side.box.y + side.box.h).length }))
    .sort((a, b) => a.covered - b.covered);
  if (!fits.length) return null;
  const { side } = fits[0];
  taken.push(side.box);
  return { key, text, x: side.x, y: side.y, anchor: side.anchor, caps };
}

/** A round number of miles that makes a bar a modest part of the sheet wide. */
function scaleBar(sheet: Sheet, unitsPerSheetUnit: number): { miles: number; length: number } {
  const milesPerSheetUnit = unitsPerSheetUnit * maps.kmPerUnit * MILES_PER_KM;
  const miles = [100, 50, 20, 10, 5, 2, 1].find((m) => m / milesPerSheetUnit <= sheet.w * (sheet === WIDE_SHEET ? 0.14 : 0.24)) ?? 1;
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

/** A stretch in its status's color and pattern. */
function StatusLine({ lineId, status, width }: { lineId: string; status: MapReach["status"]; width: number }) {
  const { color, dash, core } = REACH_STYLE[status];
  const inner = width * REACH_CORE_WIDTH;
  return (
    <>
      <use href={`#${lineId}`} stroke={`var(${color})`} strokeWidth={width} strokeLinecap="butt" strokeDasharray={dash?.map((n) => n * width).join(" ")} />
      {core ? <use href={`#${lineId}`} stroke={`var(${core.color})`} strokeWidth={inner} strokeLinecap="butt" strokeDasharray={core.dash.map((n) => n * inner).join(" ")} /> : null}
    </>
  );
}

/** One drawing of the plate on its sheet, laid over the photograph. `lineId` is the river's path, defined once for both sheets. */
function PlateDrawing({ river, region, sheet, lineId, reaches, className }: { river: RiverShape; region: Region; sheet: Sheet; lineId: string; reaches: MapReach[]; className: string }) {
  const { letter, mark } = sheet;
  const view = plateWindow(river.box, sheet.frame);
  const scale = sheet.w / view.w;
  const toSheet = ([x, y]: Point): Point => [(x - view.x) * scale, (y - view.y) * scale];
  const corner = quietCorner(river, view, sheet.inset + 0.05);

  // What the lettering has to keep clear of: the state inset, the scale bar, and the marks themselves.
  const inset = { w: sheet.w * sheet.inset + 8, h: sheet.w * sheet.inset * ((maps.height + 6) / (maps.width + 6)) + 14, margin: 6 * mark };
  const insetBox: Box = {
    x: corner.endsWith("right") ? sheet.w - inset.w - inset.margin : inset.margin,
    y: corner.startsWith("bottom") ? sheet.h - inset.h - inset.margin : inset.margin,
    w: inset.w,
    h: inset.h,
  };
  const bar = scaleBar(sheet, 1 / scale);
  const barRight = corner === "bottom-left";
  const barInset = 14 * mark;
  const barBox: Box = { x: barRight ? sheet.w - bar.length - barInset : barInset, y: sheet.h - barInset - letter * 1.5, w: bar.length, h: letter * 1.5 + 4 };
  const dot = toSheet(river.dot);
  const source = river.ends ? toSheet(river.ends.source) : null;
  const mouth = river.ends ? toSheet(river.ends.mouth) : null;
  const around = (p: Point, r: number): Box => ({ x: p[0] - r, y: p[1] - r, w: 2 * r, h: 2 * r });
  const barClear: Box = { x: barBox.x - 8, y: barBox.y - 4, w: barBox.w + 16, h: barBox.h + 8 };
  const taken: Box[] = [insetBox, barClear, around(dot, 11 * mark), ...(source ? [around(source, 7 * mark)] : []), ...(mouth ? [around(mouth, 7 * mark)] : [])];

  const line = (river.d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number).reduce<Point[]>((pts, n, i, all) => (i % 2 ? pts : [...pts, toSheet([n, all[i + 1]])]), []);
  const labels: PlacedLabel[] = [];
  const add = (label: PlacedLabel | null) => {
    if (label) labels.push(label);
  };
  if (mouth) add(placeLabel(sheet, "mouth", "Ends", mouth, true, 11 * mark, taken, line));
  if (source) add(placeLabel(sheet, "source", "Begins", source, true, 11 * mark, taken, line));
  // Numbered as in the list under the map. The page's own water is lettered first; a stretch that finds no room is still in the list.
  const fromDot = (r: MapReach) => Math.hypot(r.mid[0] - river.dot[0], r.mid[1] - river.dot[1]);
  for (const reach of reaches.filter((r) => !r.short && r.type !== "Lake").sort((a, b) => fromDot(a) - fromDot(b))) {
    const label = placeLabel(sheet, reach.lineId, `${reach.n}. ${reach.type}`, toSheet(reach.mid), false, 9 * mark, taken, line);
    if (label) labels.push({ ...label, strong: true });
  }
  // Towns the key names come first, then the largest. The river's own list stops at the phone's window, so the wide sheet adds the state's.
  const inKey = new Set([river.near?.source?.name, river.near?.mouth?.name, river.near?.dot?.name]);
  const own = river.towns ?? [];
  const known = new Set(own.map((t) => t.name));
  const all = sheet === WIDE_SHEET ? [...own, ...(atlasPlaces.towns as unknown as typeof own).filter((t) => !known.has(t.name))].sort((a, b) => b.pop - a.pop) : own;
  const margin = 10 * mark;
  const towns = all
    .map((t) => ({ ...t, at: toSheet(t.p) }))
    .filter((t) => t.at[0] > margin && t.at[0] < sheet.w - margin && t.at[1] > margin && t.at[1] < sheet.h - margin && !overlaps(around(t.at, 3 * mark), insetBox) && !overlaps(around(t.at, 3 * mark), barClear));
  const shown: typeof towns = [];
  for (const town of [...towns.filter((t) => inKey.has(t.name)), ...towns.filter((t) => !inKey.has(t.name))]) {
    if (shown.length >= sheet.towns) break;
    const label = placeLabel(sheet, `town-${town.name} ${town.p}`, town.name, town.at, false, 7 * mark, taken, line);
    if (!label) continue;
    labels.push(label);
    shown.push(town);
  }

  return (
    <div className={cn("absolute inset-0", className)}>
      <svg viewBox={`0 0 ${sheet.w} ${sheet.h}`} className="block size-full">
        {river.d ? (
          <g transform={`scale(${scale}) translate(${-view.x} ${-view.y})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <use href={`#${lineId}`} className="stroke-card" strokeWidth={8 * mark} />
            {/* With rules to show, river that has none is drawn as unknown. */}
            {reaches.length ? <StatusLine lineId={lineId} status="check" width={4 * mark} /> : <use href={`#${lineId}`} stroke="var(--marine)" strokeWidth={4 * mark} />}
            {reaches.map((r) => (
              <use key={r.lineId} href={`#${r.lineId}`} className="stroke-card" strokeWidth={8 * mark} strokeLinecap="butt" />
            ))}
            {reaches.map((r) => (
              <StatusLine key={r.lineId} lineId={r.lineId} status={r.status} width={4.6 * mark} />
            ))}
          </g>
        ) : null}
        {shown.map((t) => (
          <circle key={`${t.name} ${t.p}`} cx={t.at[0]} cy={t.at[1]} r={2.8 * mark} className="fill-card stroke-ink" strokeWidth={1.4 * mark} />
        ))}
        {/* The page's own reach or plant site, in the region's color as on every other plate. */}
        <circle cx={dot[0]} cy={dot[1]} r={11 * mark} className="fill-card" />
        <circle cx={dot[0]} cy={dot[1]} r={8 * mark} className={`map-dot map-dot-${region}`} style={{ strokeWidth: 1.6 * mark }} />
        {source ? <circle cx={source[0]} cy={source[1]} r={5.2 * mark} className="fill-card stroke-ink" strokeWidth={2.2 * mark} /> : null}
        {mouth ? <circle cx={mouth[0]} cy={mouth[1]} r={6 * mark} className="fill-ink stroke-card" strokeWidth={1.4 * mark} /> : null}
        {/* The halo is what makes ink lettering hold over fields and forest alike. */}
        <g className="fill-ink" style={{ fontSize: letter, paintOrder: "stroke", stroke: "var(--card)", strokeWidth: letter * 0.28, strokeLinejoin: "round" }}>
          {labels.map((l) => (
            <text
              key={l.key}
              x={l.x}
              y={l.y}
              textAnchor={l.anchor}
              style={l.caps ? { fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" } : { fontWeight: l.strong ? 700 : 500 }}
            >
              {l.text}
            </text>
          ))}
          <text x={barBox.x + bar.length / 2} y={barBox.y + letter} textAnchor="middle" style={{ fontWeight: 500 }}>
            {bar.miles} mi
          </text>
        </g>
        {[
          { stroke: "stroke-card", width: 4.5 * mark },
          { stroke: "stroke-ink", width: 1.5 * mark },
        ].map(({ stroke, width }) => (
          <path key={stroke} d={`M${barBox.x} ${sheet.h - barInset - 6}v6h${bar.length}v-6`} fill="none" className={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </svg>
      <Locator view={view} dot={river.dot} region={region} corner={corner} className={sheet === WIDE_SHEET ? "w-[12%]" : undefined} />
    </div>
  );
}

/** The photograph under the plate: one file for phones, one for wider screens, and a browser fetches only its own. */
function PlateGround({ riverId }: { riverId: string }) {
  // Built at the plate's size already, so both skip the image optimizer.
  const common = { alt: "", unoptimized: true, loading: "lazy" as const };
  const wide = getImageProps({ ...common, src: `/photos/terrain/plates/${riverId}.avif`, width: 1280, height: 571 }).props;
  const phone = getImageProps({ ...common, src: `/photos/terrain/plates/${riverId}-phone.avif`, width: 800, height: 600 }).props;
  return (
    <picture>
      <source media="(min-width: 768px)" srcSet={wide.src} />
      <img {...phone} alt="" className="absolute inset-0 size-full object-cover" />
    </picture>
  );
}

/**
 * A river's own plate, the full width of its page: where it runs, where it
 * begins and ends, the towns around it and how far apart they are, with the
 * state inset for bearings. The key underneath carries the same facts in
 * words, so the drawing itself is hidden from screen readers. Pressing it
 * opens the live map of the same ground.
 */
export function RiverProfilePlate({ riverId, name, region, dotLabel, regs, day, className }: { riverId: string; name: string; region: Region; dotLabel: string; regs?: RiverRegs; day: Date; className?: string }) {
  const plate = RIVERS[riverId];
  if (!plate) return null;
  // The cards' line is true to about 190 meters, which shows at this size; the page has its own, true to about 20.
  const river: RiverShape = { ...plate, d: (riverLines.lines as Record<string, string>)[riverId] ?? plate.d };
  const lineId = `river-line-${riverId}`;
  const rows: { kind: "source" | "mouth" | "dot"; term: string; text: string }[] = [
    ...(river.near?.source ? [{ kind: "source" as const, term: "Begins", text: describePlace(river.near.source) }] : []),
    ...(river.near?.mouth ? [{ kind: "mouth" as const, term: "Ends", text: describePlace(river.near.mouth) }] : []),
    { kind: "dot", term: dotLabel, text: river.near?.dot ? describePlace(river.near.dot) : "" },
  ];

  const view = plateWindow(river.box, WIDE_FRAME);
  const reaches = (regs?.reaches ?? []).map((reach, i): MapReach & { d: string } => {
    const today = reachToday(reach, day);
    return { lineId: `${lineId}-${i}`, n: i + 1, type: reach.type, name: reach.name, status: today.status, today: describeToday(today), details: reachDetails(reach), mid: reach.mid, short: reach.miles < 0.75, d: reach.d };
  });
  const mapReaches = reaches.map(({ d: _d, ...r }) => r);

  return (
    <figure data-slot="river-plate" className={cn("overflow-hidden rounded-md bg-card text-sm text-card-foreground ring-1 ring-foreground/10", className)}>
      {/* The river's points, once: both sheets draw them and the live map reads them. */}
      <svg aria-hidden width="0" height="0" className="absolute">
        <defs>
          <path id={lineId} d={river.d} vectorEffect="non-scaling-stroke" />
          {reaches.map((r) => (
            <path key={r.lineId} id={r.lineId} d={r.d} vectorEffect="non-scaling-stroke" />
          ))}
        </defs>
      </svg>
      <RiverPlateStage
        still={
          <>
            <PlateGround riverId={riverId} />
            <PlateDrawing river={river} region={region} sheet={PHONE_SHEET} lineId={lineId} reaches={mapReaches} className="md:hidden" />
            <PlateDrawing river={river} region={region} sheet={WIDE_SHEET} lineId={lineId} reaches={mapReaches} className="max-md:hidden" />
          </>
        }
        legend={
          <div>
            <span className="sr-only">Where the river runs. </span>
            <dl className="flex flex-col gap-1 md:flex-row md:flex-wrap md:gap-x-6">
              {rows.map((row) => (
                <div key={row.kind} className="flex items-start gap-2">
                  <KeyMark kind={row.kind} region={region} />
                  <dt className="shrink-0 font-medium">{row.term}</dt>
                  <dd className="min-w-0 text-pretty text-muted-foreground">{row.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        }
        link={
          // The pin lands on the plate's own dot, not the river's looser centroid.
          <Button asChild variant="outline">
            <a href={googleMapsUrl(plateToLatLon(river.dot, maps))} target="_blank" rel="noreferrer">
              Open in Google Maps
              <ExternalLink aria-hidden data-icon="inline-end" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </Button>
        }
        map={{ name, lineId, reaches: mapReaches, view, ground: { kmPerUnit: maps.kmPerUnit, origin: maps.origin }, dot: river.dot, dotColor: REGION_COLOR[region], dotLabel, ends: river.ends && { source: river.ends.source, mouth: river.ends.mouth } }}
      />
    </figure>
  );
}

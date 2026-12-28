"use client";

import Link from "next/link";
import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Minus, Plus, X } from "lucide-react";
import { MonthGrid } from "@/components/month-grid";
import { SearchSelect } from "@/components/ui/search-select";
import { filterParams, isFiltered, matches, monthCounts, NO_FILTER, readFilter, type AtlasFilter } from "@/lib/atlas-filter";
import { buildHitShape, centerIn, fitBox, hitTest, NO_INSETS, toMap, toScreen, unionBox, zoomAround, type Box, type Insets, type Pt, type View } from "@/lib/atlas-geometry";
import { MONTH_NAMES } from "@/lib/season";
import type { AtlasData, AtlasLabel, AtlasLake, AtlasRiver } from "@/lib/river-atlas-data";
import { REGULATION_LABELS, type Region, type RegulationType } from "@/data/schema";

/**
 * The statewide river map: Michigan engraved in the plates' ink-2, the
 * Great Lakes water-lined in lake steel against the far shores, and every
 * river on the site drawn in lake steel with a region-colored dot at each
 * river page's reach. Pan by dragging, zoom by pinching, scrolling or the
 * buttons; tap or click a river and the map frames it while its card opens
 * beside it, and the map stays live, so the next tap swaps it. The fish and
 * month buttons above the map leave only the rivers that hold that fish (in
 * that month) drawn in full. The river list above the map is the keyboard
 * and screen-reader way in to the same cards.
 *
 * With `data.water` set to "lakes" it is the lake map (/lakes/map): the waters
 * are filled shores, the fish buttons mean planted lately, there is no month
 * strip, and the card tells what went in.
 *
 * The view is a center and a scale (screen pixels per map unit); the SVG's
 * viewBox follows it. Lines and dots are drawn with non-scaling strokes, so
 * zooming changes one attribute and the line work keeps its weight. Names are
 * set over the map in screen pixels, clear of each other and of the plate's
 * own furniture (the zoom buttons, the region key, the scale, the card).
 */

const NORTH_TO_SOUTH: Region[] = ["upper-peninsula", "northwest-lp", "northeast-lp", "southwest-lp", "southeast-lp"];

/** The region colors of the home page plate's `.map-dot` classes, as strokes. */
const REGION_INK: Record<Region, string> = {
  "upper-peninsula": "var(--region-up)",
  "northwest-lp": "var(--region-nw)",
  "northeast-lp": "var(--region-ne)",
  "southwest-lp": "var(--region-sw)",
  "southeast-lp": "var(--region-se)",
};

const TACKLE: Record<RegulationType, string> = REGULATION_LABELS;

const CONFIDENCE: Record<"A" | "B" | "C", string> = {
  A: "A: DNR weir or stocking data",
  B: "B: several angler sources, or our own photographed catches",
  C: "C: inferred",
};

/** How far in past the whole-state fit a reader can zoom. */
const MAX_ZOOM = 22.4;
/** How far in a framed river may pull the view; a reader already deeper keeps their zoom. */
const FRAME_ZOOM = 8;
/** A lake is small and stands alone, so it may be framed closer. */
const LAKE_FRAME_ZOOM = 14;
/** Pixels a press may wander before it becomes a drag. */
const TAP_SLOP = 7;
/** How close, in screen pixels, a tap or a pointer must come to a river to pick it. */
const HIT_TOUCH = 18;
const HIT_MOUSE = 10;
/** Map units over which the far shores fade into the plate's paper, inside the edge their land was cut at. */
const SHORE_FADE = 18;
/** The fade starts this far inside the cut edge, past the reach of the widest water line at the smallest zoom. */
const SHORE_INSET = 6;
/** Lake and state names show from this scale (screen pixels per map unit), once the lakes are wide enough on screen to hold them. */
const NAME_SCALE = 4.2;
/** County lines show from this scale, and their names from the next: at the whole state they would only be a net over the rivers. */
const COUNTY_SCALE = 9;
const COUNTY_NAME_SCALE = 14;
/** Rivers are named beside their dots from this scale, where a view holds a handful of them. */
const RIVER_NAME_SCALE = 24;
/** Zoomed in this far, smaller towns fill in until a view has at least this many. */
const TOWN_FILL = 10;

/** Lake water and its lines: lake steel laid into the plate's card paper. */
const steel = (pct: number) => `color-mix(in oklch, var(--marine) ${pct}%, var(--card))`;
const WATER = steel(15);
/**
 * Engraved water-lining: three lines following every shore at 5, 9.5 and 15
 * screen pixels out, fainter as they go. Each is a wide stroke of the shore in
 * line color with a narrower one in water color over it, outermost first; the
 * land drawn on top hides the inland half.
 */
const WATERLINES: [number, string][] = [
  [30.7, steel(28)],
  [29.3, WATER],
  [19.8, steel(34)],
  [18.2, WATER],
  [10.9, steel(42)],
  [9.1, WATER],
];

const months = (bits: number) => Array.from({ length: 12 }, (_, i) => i + 1).filter((m) => bits & (1 << (m - 1)));

/** A fish's name inside a sentence: lower case, except the two named for a people and a place. */
const inSentence = (name: string) => (/^(Chinook|Atlantic)/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));

/** A string of zero-length round-capped segments: one dot per point, drawn by the stroke. */
function dotPath(points: Pt[], q: number): string {
  return points.map(([x, y]) => `M${Math.round(x * q)} ${Math.round(y * q)}h0.01`).join("");
}

/** Arrow keys, Home and End move focus along a row of buttons, so a row is one stop for the Tab key. */
function rovingKeys(e: ReactKeyboardEvent<HTMLElement>) {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
  const items = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
  const i = items.indexOf(document.activeElement as HTMLButtonElement);
  if (i < 0) return;
  e.preventDefault();
  const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length;
  items[next].focus();
  items[next].scrollIntoView({ block: "nearest", inline: "nearest" });
}

const noSubscribe = () => () => {};

/** A screen rectangle: left, top, right, bottom. */
type Rect = [number, number, number, number];
const sameRects = (a: Rect[], b: Rect[]) => a.length === b.length && a.every((r, i) => r.every((n, j) => Math.abs(n - b[i][j]) < 0.5));

/** `embedded`: the map sits in a longer page, so a plain scroll moves the page and only a pinch, or the wheel with Ctrl or Command held, zooms. */
export function RiverAtlas({ data, intro, embedded = false }: { data: AtlasData; intro: React.ReactNode; embedded?: boolean }) {
  const q = data.grid;
  const lakes = data.water === "lakes";
  const [one, many] = lakes ? ["lake", "lakes"] : ["river", "rivers"];
  /** The waters' own paths can be on a finer grid than the state's. */
  const sq = data.shapeGrid ?? q;
  const byId = useMemo(() => new Map(data.rivers.map((r) => [r.id, r])), [data.rivers]);
  const shapes = useMemo(() => data.rivers.map((r) => buildHitShape(r.id, r.d, r.dot, r.basis === "researched", sq, lakes)), [data.rivers, sq, lakes]);
  /** All of Michigan, Isle Royale included. */
  const stateBox = data.stateBox;
  /** The water and far shores drawn in full: inside it the view never meets the fade at the cut edge of the land. */
  const solid: Box = useMemo(() => {
    const [x0, y0, x1, y1] = data.shores.clip;
    const m = SHORE_INSET + SHORE_FADE;
    return [x0 + m, y0 + m, x1 - m, y1 - m];
  }, [data.shores.clip]);
  const knownSpecies = useMemo(() => new Set<string>(data.speciesOrder), [data.speciesOrder]);
  /** The month it is where the reader is; null on the server, which prerenders this page once for weeks. */
  const thisMonth = useSyncExternalStore(
    noSubscribe,
    () => new Date().getMonth() + 1,
    () => null,
  );

  const plateRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const regionsRef = useRef<HTMLElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const scaleRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  const [size, setSize] = useState<{ W: number; H: number } | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [nearby, setNearby] = useState<string[]>([]);
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [filter, setFilter] = useState<AtlasFilter>(NO_FILTER);
  /** Where the plate's own furniture sits, in plate pixels, so names are never set under it. */
  const [furniture, setFurniture] = useState<Rect[]>([]);

  /** The rivers the filter leaves drawn in full, or null when nothing is filtered. */
  const active = useMemo(() => (isFiltered(filter) ? new Set(data.rivers.filter((r) => matches(r.fish, filter)).map((r) => r.id)) : null), [data.rivers, filter]);
  /** A river the filter has faded can't be picked on the map, except the one whose card is open. */
  const pickable = useMemo(() => (active ? shapes.filter((s) => active.has(s.id) || s.id === selectedId) : shapes), [shapes, active, selectedId]);
  const runs = useMemo(() => monthCounts(data.rivers, filter.fish), [data.rivers, filter.fish]);

  const minScale = useMemo(() => (size ? fitBox(stateBox, size.W, size.H, NO_INSETS, 16).s : 1), [size, stateBox]);
  /** Until the reader moves the map, the view is the whole state fitted to the plate. */
  const shown = useMemo(() => view ?? (size ? fitBox(stateBox, size.W, size.H, NO_INSETS, 16) : null), [view, size, stateBox]);

  // Handlers read the latest view and size through refs, synced after every render and before the effects below.
  const viewRef = useRef<View | null>(null);
  const sizeRef = useRef<{ W: number; H: number } | null>(null);
  const minScaleRef = useRef(1);
  useLayoutEffect(() => {
    viewRef.current = shown;
    sizeRef.current = size;
    minScaleRef.current = minScale;
  });

  /**
   * The center may wander as far as Isle Royale and the open lakes, and the
   * view's edges stay inside the water drawn in full, so the margin where the
   * far shores fade out is seen only on a plate wider than all of it.
   */
  const clampView = useCallback(
    (v: View): View => {
      const sMin = minScaleRef.current;
      const sz = sizeRef.current;
      const s = Math.min(Math.max(v.s, sMin), sMin * MAX_ZOOM);
      let cx = Math.min(Math.max(v.cx, -12), data.width + 18);
      let cy = Math.min(Math.max(v.cy, -14), data.height + 8);
      if (sz) {
        const keepIn = (c: number, lo: number, hi: number) => (lo <= hi ? Math.min(Math.max(c, lo), hi) : (lo + hi) / 2);
        cx = keepIn(cx, solid[0] + sz.W / 2 / s, solid[2] - sz.W / 2 / s);
        cy = keepIn(cy, solid[1] + sz.H / 2 / s, solid[3] - sz.H / 2 / s);
      }
      return { s, cx, cy };
    },
    [data.width, data.height, solid],
  );

  /* ---------------- motion: one glide, used by every jump ---------------- */
  const anim = useRef<number | null>(null);
  const cancelGlide = () => {
    if (anim.current !== null) cancelAnimationFrame(anim.current);
    anim.current = null;
  };
  const glideTo = useCallback(
    (target: View) => {
      cancelGlide();
      const from = viewRef.current;
      const still = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!from || still) {
        setView(clampView(target));
        return;
      }
      const to = clampView(target);
      const t0 = performance.now();
      const duration = 560;
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / duration);
        const e = 1 - Math.pow(1 - t, 4);
        setView({ cx: from.cx + (to.cx - from.cx) * e, cy: from.cy + (to.cy - from.cy) * e, s: from.s * Math.pow(to.s / from.s, e) });
        anim.current = t < 1 ? requestAnimationFrame(step) : null;
      };
      anim.current = requestAnimationFrame(step);
    },
    [clampView],
  );
  useEffect(() => cancelGlide, []);

  /**
   * Screen pixels the plate's own furniture covers: the card on the right edge
   * (the bottom on phones, where it is a sheet) and, on wide plates, the region
   * key on the left. Framing centers in what is left.
   */
  const freeInsets = useCallback((withKey = true): Insets => {
    const plate = plateRef.current;
    if (!plate) return NO_INSETS;
    const p = plate.getBoundingClientRect();
    const insets = { ...NO_INSETS };
    const key = regionsRef.current;
    if (withKey && key && key.offsetParent) insets.left = Math.max(0, key.getBoundingClientRect().right - p.left + 8);
    const card = cardRef.current;
    if (card) {
      const c = card.getBoundingClientRect();
      if (c.width > p.width * 0.7) insets.bottom = Math.max(0, p.bottom - c.top + 8);
      else insets.right = Math.max(0, p.right - c.left + 8);
    }
    return insets;
  }, []);

  /**
   * Glide to show `box` whole in the part of the plate the card leaves free,
   * pulling in no further than FRAME_ZOOM over the whole-state fit (short
   * reaches keep their surroundings) unless the reader is already deeper and
   * the box fits at their zoom.
   */
  const frame = useCallback(
    (box: Box, insets: Insets) => {
      const v = viewRef.current;
      const sz = sizeRef.current;
      if (!v || !sz) return;
      const sMin = minScaleRef.current;
      const fit = fitBox(box, sz.W, sz.H, insets, 36);
      const s = Math.max(Math.min(fit.s, Math.max(sMin * (lakes ? LAKE_FRAME_ZOOM : FRAME_ZOOM), v.s)), sMin * 1.15);
      glideTo(centerIn([(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], s, sz.W, sz.H, insets));
    },
    [glideTo, lakes],
  );

  /* ---------------- the address bar: ?river=, ?fish= and ?month= ---------------- */
  const writeParams = (entries: Record<string, string | null>) => {
    const url = new URL(window.location.href);
    for (const [k, v] of Object.entries(entries)) {
      if (v) url.searchParams.set(k, v);
      else url.searchParams.delete(k);
    }
    window.history.replaceState(window.history.state, "", url);
  };

  /* ---------------- size, first view, and a link's river and filter ---------------- */
  /** Set when a river is picked, so the effect below frames it once its card is on screen. */
  const pendingFrame = useRef(false);
  /** Set when a river is chosen from the list, so its card takes focus; a tap or a link leaves focus where it was. */
  const focusCard = useRef(false);

  const linkRead = useRef(false);
  useLayoutEffect(() => {
    const el = plateRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      // A plate this small is a transient layout (Chromium reports a zero-width plate for a frame while it takes a
      // full-page capture), never a real one; fitting the state to it would draw Michigan a few pixels wide.
      if (r.width < 120 || r.height < 120) return;
      setSize((old) => (old && old.W === r.width && old.H === r.height ? old : { W: r.width, H: r.height }));
      // A link to /rivers/map (or, on a wide screen, /rivers) with ?river=<id>&fish=<id>&month=<mon> opens on that river and filter once the plate has a size.
      if (!linkRead.current) {
        linkRead.current = true;
        const params = new URLSearchParams(window.location.search);
        const read = readFilter(params, knownSpecies);
        const linked = lakes ? { ...read, month: null } : read;
        if (isFiltered(linked)) setFilter(linked);
        const wanted = params.get(one);
        if (wanted && byId.has(wanted)) {
          pendingFrame.current = true;
          setSelectedId(wanted);
        }
      }
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [byId, knownSpecies, lakes, one]);

  /* ---------------- selection ---------------- */
  const select = useCallback((id: string, near: string[] = []) => {
    pendingFrame.current = true;
    setSelectedId(id);
    setNearby(near);
    writeParams({ [one]: id });
  }, [one]);

  const close = useCallback(() => {
    const hadFocus = cardRef.current?.contains(document.activeElement);
    setSelectedId(null);
    setNearby([]);
    writeParams({ [one]: null });
    if (hadFocus) surfaceRef.current?.focus({ preventScroll: true });
  }, [one]);

  /**
   * Scroll the page the least it takes to bring the whole plate on screen, so
   * an opened card's actions are never under the fold (a laptop's short window
   * can leave the plate's foot below it). A plate taller than the window keeps
   * its top, where the card's name is, clear of the site's sticky header.
   */
  const revealPlate = useCallback(() => {
    const plate = plateRef.current;
    if (!plate) return;
    const r = plate.getBoundingClientRect();
    const vh = window.visualViewport?.height ?? window.innerHeight;
    const margin = 6;
    const top = Math.max(0, document.querySelector("header.sticky")?.getBoundingClientRect().bottom ?? 0) + margin;
    let dy = r.bottom > vh - margin ? r.bottom - (vh - margin) : 0;
    if (r.top - dy < top) dy = r.top - top;
    if (Math.abs(dy) < 2) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollBy({ top: dy, behavior: still ? "auto" : "smooth" });
  }, []);

  // Once the card is on screen, frame the river in the space it leaves, and bring the card's actions into view.
  useLayoutEffect(() => {
    if (!pendingFrame.current) return;
    pendingFrame.current = false;
    const river = selectedId ? byId.get(selectedId) : null;
    if (!river || !viewRef.current || !sizeRef.current) return;
    frame(river.box, freeInsets());
    revealPlate();
    if (focusCard.current) titleRef.current?.focus({ preventScroll: true });
    focusCard.current = false;
  }, [selectedId, byId, freeInsets, frame, revealPlate]);

  useEffect(() => {
    if (!selectedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId, close]);

  /* ---------------- the filter ---------------- */
  const applyFilter = (next: AtlasFilter) => {
    setFilter(next);
    writeParams(filterParams(next));
    // When none of the rivers left is in view (a reader zoomed into the Thumb asks for pink salmon), go to them.
    const v = viewRef.current;
    const sz = sizeRef.current;
    const left = data.rivers.filter((r) => matches(r.fish, next));
    if (!isFiltered(next) || !left.length || !v || !sz) return;
    const insets = freeInsets();
    const inView = left.some((r) => {
      const [x, y] = toScreen(r.dot, v, sz.W, sz.H);
      return x >= insets.left && x <= sz.W - insets.right && y >= insets.top && y <= sz.H - insets.bottom;
    });
    if (!inView) glideTo(fitBox(unionBox(left.map((r) => r.box))!, sz.W, sz.H, insets, 36));
  };

  /* ---------------- gestures ---------------- */
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<
    | { kind: "press"; x0: number; y0: number; v0: View; moved: boolean; type: string }
    | { kind: "pinch"; d0: number; mid0: { x: number; y: number }; v0: View }
    | null
  >(null);
  const hoverFrame = useRef<number | null>(null);

  const local = (e: { clientX: number; clientY: number }) => {
    const r = surfaceRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const hitsAt = useCallback(
    (x: number, y: number, px: number) => {
      const v = viewRef.current;
      const sz = sizeRef.current;
      if (!v || !sz) return [];
      return hitTest(pickable, toMap(x, y, v, sz.W, sz.H), px / v.s, (px * 0.6) / v.s);
    },
    [pickable],
  );

  const onTap = (x: number, y: number, type: string) => {
    const v = viewRef.current;
    if (!v) return;
    const hits = hitsAt(x, y, type === "mouse" ? HIT_MOUSE : HIT_TOUCH);
    if (hits.length) {
      // "Also here" is water within a few pixels of the river picked, not everything the generous touch target reached.
      const sameSpot = hits.filter((h) => h.dist <= hits[0].dist + 5 / v.s);
      select(
        hits[0].id,
        sameSpot.slice(0, 4).map((h) => h.id),
      );
    } else if (selectedId) {
      close();
    }
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const v = viewRef.current;
    if (!v) return;
    cancelGlide();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    if (pointers.current.size === 1) {
      gesture.current = { kind: "press", x0: p.x, y0: p.y, v0: v, moved: false, type: e.pointerType };
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = { kind: "pinch", d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, mid0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, v0: v };
      setDragging(true);
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = local(e);
    const sz = sizeRef.current;
    if (!pointers.current.has(e.pointerId)) {
      if (e.pointerType !== "mouse" || !sz) return;
      if (hoverFrame.current !== null) cancelAnimationFrame(hoverFrame.current);
      hoverFrame.current = requestAnimationFrame(() => {
        hoverFrame.current = null;
        const hit = hitsAt(p.x, p.y, HIT_MOUSE)[0];
        setHover(hit ? { id: hit.id, x: p.x, y: p.y } : null);
      });
      return;
    }
    pointers.current.set(e.pointerId, p);
    const g = gesture.current;
    if (!g || !sz) return;
    if (g.kind === "press") {
      const dx = p.x - g.x0;
      const dy = p.y - g.y0;
      if (!g.moved && Math.hypot(dx, dy) < TAP_SLOP) return;
      if (!g.moved) {
        g.moved = true;
        setDragging(true);
        setHover(null);
      }
      setView(clampView({ ...g.v0, cx: g.v0.cx - dx / g.v0.s, cy: g.v0.cy - dy / g.v0.s }));
    } else if (pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const anchor = toMap(g.mid0.x, g.mid0.y, g.v0, sz.W, sz.H);
      const s = clampView({ ...g.v0, s: (g.v0.s * d) / g.d0 }).s;
      setView(clampView({ s, cx: anchor[0] - (mid.x - sz.W / 2) / s, cy: anchor[1] - (mid.y - sz.H / 2) / s }));
    }
  };

  const endPointer = (e: ReactPointerEvent<HTMLDivElement>, canceled: boolean) => {
    if (!pointers.current.has(e.pointerId)) return;
    const g = gesture.current;
    pointers.current.delete(e.pointerId);
    if (!canceled && g?.kind === "press" && !g.moved) onTap(g.x0, g.y0, g.type);
    if (pointers.current.size === 1 && g?.kind === "pinch") {
      // The lifted finger ends the pinch; the one still down carries on as a drag, never a tap.
      const [rest] = [...pointers.current.values()];
      gesture.current = { kind: "press", x0: rest.x, y0: rest.y, v0: viewRef.current!, moved: true, type: "touch" };
    } else if (pointers.current.size === 0) {
      gesture.current = null;
      setDragging(false);
    }
  };

  // Wheel and trackpad zoom need a listener that may cancel the page scroll.
  useEffect(() => {
    const el = surfaceRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const v = viewRef.current;
      const sz = sizeRef.current;
      if (!v || !sz || (embedded && !e.ctrlKey && !e.metaKey)) return;
      e.preventDefault();
      cancelGlide();
      const r = el.getBoundingClientRect();
      const lines = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? sz.H : 1;
      const factor = Math.exp(-e.deltaY * lines * (e.ctrlKey ? 0.012 : 0.0022));
      setView(clampView(zoomAround(v, factor, e.clientX - r.left, e.clientY - r.top, sz.W, sz.H)));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [clampView, embedded]);

  const zoomBy = (factor: number) => {
    const v = viewRef.current;
    const sz = sizeRef.current;
    if (v && sz) glideTo(zoomAround(v, factor, sz.W / 2, sz.H / 2, sz.W, sz.H));
  };

  const frameBox = (box: Box) => {
    const sz = sizeRef.current;
    if (sz) glideTo(fitBox(box, sz.W, sz.H, freeInsets(), 28));
  };
  /** The opening view again, beside the card if one is open; the whole state clears the region key on any plate wide enough to show it. */
  const frameState = () => {
    const sz = sizeRef.current;
    if (sz) glideTo(fitBox(stateBox, sz.W, sz.H, freeInsets(false), 16));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const v = viewRef.current;
    if (!v) return;
    const step = 80 / v.s;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) {
      e.preventDefault();
      glideTo({ ...v, cx: v.cx + moves[e.key][0], cy: v.cy + moves[e.key][1] });
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      zoomBy(1.6);
    } else if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      zoomBy(1 / 1.6);
    } else if (e.key === "0") {
      e.preventDefault();
      frameState();
    }
  };

  /* ---------------- drawing ---------------- */
  const selected = selectedId ? byId.get(selectedId) ?? null : null;
  const scale = shown ? scaleBar(data.kmPerUnit, shown.s) : null;

  // The furniture's boxes, from layout (not transforms, so the card's entrance doesn't skew them), with a little air,
  // measured again whenever a piece of it or the plate changes size, and when the card comes or goes.
  const hasScale = scale !== null;
  useLayoutEffect(() => {
    const plate = plateRef.current;
    if (!plate) return;
    const pieces = [controlsRef.current, scaleRef.current, cardRef.current].filter((el): el is HTMLDivElement | HTMLElement => el !== null);
    const measure = () => {
      const rects: Rect[] = [];
      for (const el of pieces) {
        if (!el.isConnected || !el.offsetParent) continue;
        rects.push([el.offsetLeft - 6, el.offsetTop - 6, el.offsetLeft + el.offsetWidth + 6, el.offsetTop + el.offsetHeight + 6]);
      }
      setFurniture((old) => (sameRects(old, rects) ? old : rects));
    };
    const ro = new ResizeObserver(measure);
    for (const el of [plate, ...pieces]) ro.observe(el);
    return () => ro.disconnect();
  }, [selectedId, hasScale]);
  const hovered = hover && hover.id !== selectedId ? byId.get(hover.id) ?? null : null;
  const unit = shown ? 1 / shown.s : 1 / 6; // map units per screen pixel
  const viewBox =
    shown && size
      ? `${shown.cx - size.W / 2 / shown.s} ${shown.cy - size.H / 2 / shown.s} ${size.W / shown.s} ${size.H / shown.s}`
      : `-3 -3 ${data.width + 6} ${data.height + 6}`;

  /** The rivers drawn in full, which are the ones named; the hand-profiled go first. */
  const named = useMemo(
    () => data.rivers.filter((r) => !active || active.has(r.id)).sort((a, b) => Number(b.basis === "researched") - Number(a.basis === "researched")),
    [data.rivers, active],
  );
  const lettering = useMemo(
    () => (shown && size ? placeLettering(data.lakeLabels, data.landLabels, data.towns, data.counties.names, named, shown, size.W, size.H, furniture) : null),
    [data.lakeLabels, data.landLabels, data.towns, data.counties.names, named, shown, size, furniture],
  );
  const zoomedOut = shown ? shown.s <= minScale * 1.01 : false;
  const atMost = shown ? shown.s >= minScale * MAX_ZOOM * 0.98 : false;

  const fishName = (id: string) => data.speciesNames[id].replace(" (resident)", "");
  /*
   * A river's months for a fish are the months it is there to be fished for:
   * its run on the river, or the open season at the plant sites. "In season"
   * says both.
   */
  const fishWord = filter.fish ? inSentence(fishName(filter.fish)) : "fish";
  const status = (() => {
    const n = data.rivers.length;
    const c = active?.size ?? n;
    const month = filter.month ? MONTH_NAMES[filter.month - 1] : null;
    if (!filter.fish && !month) return `Showing all ${n} ${many}.`;
    if (lakes) return `${c} of ${n} lakes ${c === 1 ? "has" : "have"} been planted with ${fishWord} since ${data.recentFrom}.`;
    if (!month) return `${c} of ${n} rivers have ${fishWord}.`;
    if (c === 0) return `None of the ${n} rivers has ${fishWord} in season in ${month} on our records.`;
    return `${c} of ${n} rivers have ${fishWord} in season in ${month}.`;
  })();
  /** What the strip's shading and its dash mean, in words, for eyes only (the buttons' names carry the counts). */
  const legend = (() => {
    const dash = thisMonth && thisMonth !== filter.month ? `the dash marks ${MONTH_NAMES[thisMonth - 1]}` : null;
    if (filter.month) return dash ? `${dash.charAt(0).toUpperCase()}${dash.slice(1)}.` : "";
    const shading = filter.fish ? "Shading shows its season" : "Shading shows how many have fish in season";
    return `${shading}${dash ? `; ${dash}` : ""}.`;
  })();

  /** Zoom-to-region buttons, whose dots are also the key to the region colors: a row above the map on phones and tablets, a panel on the plate on wide screens. */
  const regionButtons = (className: string) => (
    <>
      <button type="button" onClick={frameState} className={className}>
        Whole state
      </button>
      {NORTH_TO_SOUTH.map((region) =>
        data.regionBoxes[region] ? (
          <button key={region} type="button" onClick={() => frameBox(data.regionBoxes[region])} className={className} aria-label={`Zoom to the ${data.regionLabels[region]}`}>
            <svg viewBox="0 0 10 10" className="size-2.5 shrink-0" aria-hidden="true" focusable="false">
              <circle cx="5" cy="5" r="4" className={`map-dot map-dot-${region}`} style={{ strokeWidth: 0.8 }} />
            </svg>
            {data.regionShort[region]}
          </button>
        ) : null,
      )}
    </>
  );

  const listed = (region: Region) =>
    data.rivers.filter((r) => r.region === region && (!active || active.has(r.id) || r.id === selectedId)).sort((a, b) => a.name.localeCompare(b.name));

  const picker = (
    <SearchSelect
      aria-label={`Find a ${one} on the map`}
      value={selectedId ?? ""}
      onValueChange={(id) => {
        focusCard.current = true;
        select(id);
      }}
      placeholder={active ? (active.size ? `Find one of ${active.size} ${many}` : `No ${one} matches`) : `Find a ${one}`}
      searchLabel={`Type a ${one}`}
      emptyText={active ? `No ${one} by that name with the fish${lakes ? "" : " and month"} you picked.` : `No ${one} by that name.`}
      className="h-11 shrink-0 border-ink/60 bg-card lg:w-80"
      options={NORTH_TO_SOUTH.flatMap((region) => listed(region).map((r) => ({ value: r.id, label: r.name, group: data.regionLabels[region] })))}
    />
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
        <div className="min-w-0">{intro}</div>
        {picker}
      </div>

      <div
        role="group"
        aria-label="Zoom to a region"
        className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 lg:hidden"
      >
        {regionButtons("atlas-chip")}
      </div>

      <div className="atlas-filter">
        <div className="flex items-start gap-2">
          <span className="field-label atlas-filter-label hidden sm:flex" aria-hidden="true">
            Fish
          </span>
          <div
            role="toolbar"
            aria-label={lakes ? "Show the lakes planted with one fish lately" : "Show the rivers that hold one fish"}
            onKeyDown={rovingKeys}
            // Set a little closer from 1024 to 1279 pixels, so every fish fits one line beside the label.
            className="-mx-4 flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 lg:gap-1 xl:gap-1.5"
          >
            <button
              type="button"
              aria-pressed={filter.fish === null}
              tabIndex={filter.fish === null ? 0 : -1}
              onClick={() => applyFilter({ ...filter, fish: null })}
              className="atlas-chip lg:px-2.5 xl:px-3"
            >
              Any fish
            </button>
            {data.speciesOrder.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter.fish === id}
                tabIndex={filter.fish === id ? 0 : -1}
                onClick={() => applyFilter({ ...filter, fish: filter.fish === id ? null : id })}
                className="atlas-chip lg:px-2.5 xl:px-3"
              >
                {fishName(id)}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5 lg:flex-row lg:items-center lg:gap-4">
          {lakes ? null : (
          <div className="flex items-center gap-2">
            <span className="field-label atlas-filter-label hidden sm:flex" aria-hidden="true">
              Month
            </span>
            <div
              role="toolbar"
              aria-label={`Show the rivers with ${fishWord} in season in one month`}
              onKeyDown={rovingKeys}
              className="grid flex-1 grid-cols-12 gap-[3px] sm:flex sm:flex-none"
            >
              {MONTH_NAMES.map((name, i) => {
                const m = i + 1;
                const count = runs.counts[i];
                const share = runs.of ? count / runs.of : 0;
                const pressed = filter.month === m;
                const tabbable = pressed || (filter.month === null && i === 0);
                const said = `${name}: ${fishWord} in season on ${count} of ${runs.of} rivers${thisMonth === m ? ", this month" : ""}`;
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={pressed}
                    tabIndex={tabbable ? 0 : -1}
                    aria-label={said}
                    title={said}
                    onClick={() => applyFilter({ ...filter, month: pressed ? null : m })}
                    className="atlas-month"
                    data-now={thisMonth === m ? "" : undefined}
                    style={{ "--share": share.toFixed(3) } as CSSProperties}
                  >
                    <span aria-hidden="true" className="sm:hidden">
                      {name[0]}
                    </span>
                    <span aria-hidden="true" className="hidden sm:inline">
                      {name.slice(0, 3)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          )}
          <p className="min-h-[2.5em] text-pretty text-xs leading-snug text-muted-foreground lg:min-h-0">
            <span aria-live="polite">{status}</span> {legend && !lakes ? <span aria-hidden="true">{legend}</span> : null}{" "}
            {isFiltered(filter) ? (
              <button type="button" onClick={() => applyFilter(NO_FILTER)} className="cursor-pointer font-medium text-ink underline decoration-ink/40 underline-offset-[3px] hover:decoration-ink">
                Show every {one}
              </button>
            ) : null}
          </p>
        </div>
      </div>

      <div ref={plateRef} className="atlas-plate relative overflow-hidden">
        <div
          ref={surfaceRef}
          role="region"
          aria-label={`Map of Michigan's ${many}`}
          aria-describedby="atlas-help"
          tabIndex={0}
          className="atlas-surface absolute inset-0 touch-none select-none outline-offset-[-4px]"
          style={{ cursor: dragging ? "grabbing" : hover ? "pointer" : "grab" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => endPointer(e, false)}
          onPointerCancel={(e) => endPointer(e, true)}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") setHover(null);
          }}
          onDoubleClick={(e) => {
            const v = viewRef.current;
            const sz = sizeRef.current;
            if (!v || !sz) return;
            const p = local(e);
            glideTo(zoomAround(v, 2, p.x, p.y, sz.W, sz.H));
          }}
          onKeyDown={onKeyDown}
        >
          <svg viewBox={viewBox} preserveAspectRatio="xMidYMid meet" className="block size-full" aria-hidden="true" focusable="false">
            <defs>
              {/* The hatch is drawn inside the grid-unit group, so its spacing is in grid units: six screen pixels apart at any zoom. */}
              <pattern id="atlas-hatch" width={unit * q * 6} height={unit * q * 6} patternUnits="userSpaceOnUse" patternTransform="rotate(-32)">
                <rect width={unit * q * 6} height={unit * q * 1.2} fill="var(--ink-2)" opacity="0.26" />
              </pattern>
            </defs>
            <Shores shores={data.shores} outline={data.outline} q={q} />
            <Land outline={data.outline} isleRoyale={data.shores.isleRoyale} q={q} />
            <Channels d={data.shores.channels} q={q} />
            {shown && shown.s >= COUNTY_SCALE ? <CountyLines d={data.counties.lines} q={q} /> : null}
            {lakes ? <LakeShapes lakes={data.rivers} q={sq} active={active} /> : <RiverLines rivers={data.rivers} q={sq} active={active} />}
            {hovered ? <Highlight river={hovered} q={sq} kind="hover" /> : null}
            {selected ? <Highlight river={selected} q={sq} kind="selected" /> : null}
            <Dots rivers={data.rivers} q={q} small={(size?.W ?? 1000) < 640} active={active} />
            {selected ? <SelectedDot river={selected} q={q} /> : null}
          </svg>
          {lettering && size ? <Lettering placed={lettering} W={size.W} H={size.H} /> : null}
          <p id="atlas-help" className="sr-only">
            Choose a {one} from the list above the map to open its card;{" "}
            {lakes ? "the fish buttons narrow the list and the map to the lakes planted with that fish lately." : "the fish and month buttons narrow the list and the map to the rivers with that fish in season."} With the map focused, the plus and minus keys zoom, the arrow keys pan, and zero shows the whole state.
          </p>
        </div>

        {hover && hover.id !== selectedId && !dragging ? (
          <div
            className="pointer-events-none absolute z-10 max-w-56 rounded-[2px] border border-ink/50 bg-card px-2 py-1 text-xs font-medium leading-tight text-ink shadow-[0_6px_12px_-8px_oklch(0.2_0.045_206/0.6)]"
            // Right of the pointer on the map's left half, left of it on the right half, where the card hangs.
            style={
              hover.x < (size?.W ?? 0) / 2
                ? { left: hover.x + 14, top: hover.y + 16 }
                : { right: (size?.W ?? 0) - hover.x + 14, top: hover.y + 16 }
            }
          >
            {byId.get(hover.id)?.name}
          </div>
        ) : null}

        <div ref={controlsRef} className="pointer-events-none absolute left-3 top-3 z-10 flex flex-col items-start gap-1.5">
          <button type="button" className="atlas-zoom pointer-events-auto" onClick={() => zoomBy(1.6)} disabled={atMost} aria-label="Zoom in">
            <Plus className="size-4" aria-hidden="true" />
          </button>
          <button type="button" className="atlas-zoom pointer-events-auto" onClick={() => zoomBy(1 / 1.6)} disabled={zoomedOut} aria-label="Zoom out">
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <nav ref={regionsRef} aria-label="Zoom to a region" className="atlas-regions pointer-events-auto mt-1.5 hidden lg:flex">
            {regionButtons("atlas-region")}
          </nav>
        </div>

        {scale ? (
          <div ref={scaleRef} className="pointer-events-none absolute bottom-3 left-3 z-10 text-[0.75rem] font-medium leading-none text-ink" aria-hidden="true">
            <div className="mb-1">{scale.miles} mi</div>
            <div className="h-1.5 border-x-[1.5px] border-b-[1.5px] border-ink" style={{ width: scale.px }} />
          </div>
        ) : null}

        {selected ? (
          <RiverCard
            ref={cardRef}
            titleRef={titleRef}
            river={selected}
            data={data}
            ringed={filter.month ?? thisMonth ?? undefined}
            ringedIsFilter={filter.month !== null}
            fish={filter.fish}
            nearby={nearby.filter((id) => id !== selected.id).map((id) => byId.get(id)!).filter(Boolean)}
            onPick={(id) => select(id, nearby)}
            onClose={close}
          />
        ) : null}
        <p className="sr-only" aria-live="polite">
          {selected ? `${selected.name} selected.` : ""}
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Layers                                                               */
/* ------------------------------------------------------------------ */

/**
 * The lakes and the land across them: a water wash over the window the far
 * shores were cut to, three engraved lines following every shore, the
 * neighboring states and provinces in plain paper with a faint ink-2 edge,
 * and a margin where all of it fades into the plate's paper, so the cut edge
 * of the land is never seen (the view is kept clear of that margin on every
 * plate narrower than the window). Michigan is drawn over this by `Land`.
 */
const Shores = memo(function Shores({ shores, outline, q }: { shores: AtlasData["shores"]; outline: string; q: number }) {
  const [x0, y0, x1, y1] = shores.clip;
  // Solid paper starts a little inside the cut edge, past the reach of the widest water line at the smallest zoom.
  const o: Box = [x0 + SHORE_INSET, y0 + SHORE_INSET, x1 - SHORE_INSET, y1 - SHORE_INSET];
  const f = SHORE_FADE;
  const paper = { fill: "var(--card)" };
  const far = 1000;
  return (
    <g>
      <defs>
        {(
          [
            ["left", o[0], 0, o[0] + f, 0],
            ["right", o[2], 0, o[2] - f, 0],
            ["top", 0, o[1], 0, o[1] + f],
            ["bottom", 0, o[3], 0, o[3] - f],
          ] as const
        ).map(([id, ax, ay, bx, by]) => (
          <linearGradient key={id} id={`atlas-fade-${id}`} gradientUnits="userSpaceOnUse" x1={ax} y1={ay} x2={bx} y2={by}>
            <stop offset="0" style={{ stopColor: "var(--card)", stopOpacity: 1 }} />
            <stop offset="1" style={{ stopColor: "var(--card)", stopOpacity: 0 }} />
          </linearGradient>
        ))}
      </defs>
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} style={{ fill: WATER }} />
      <g transform={`scale(${1 / q})`} fill="none" strokeLinejoin="round">
        <defs>
          <path id="atlas-shore" d={`${outline}${shores.isleRoyale}${shores.land}`} vectorEffect="non-scaling-stroke" />
          <path id="atlas-far" d={shores.land} vectorEffect="non-scaling-stroke" />
        </defs>
        {WATERLINES.map(([w, color], i) => (
          <use key={i} href="#atlas-shore" style={{ stroke: color }} strokeWidth={w} />
        ))}
        {/* The paper-colored stroke closes the hairline seams where two border datasets meet. */}
        <use href="#atlas-far" style={{ fill: "var(--card)", stroke: "var(--card)" }} strokeWidth={2} />
        <use href="#atlas-far" stroke="var(--ink-2)" strokeWidth={0.8} opacity={0.5} />
      </g>
      <rect x={o[0]} y={-far} width={f} height={2 * far} fill="url(#atlas-fade-left)" />
      <rect x={o[2] - f} y={-far} width={f} height={2 * far} fill="url(#atlas-fade-right)" />
      <rect x={-far} y={o[1]} width={2 * far} height={f} fill="url(#atlas-fade-top)" />
      <rect x={-far} y={o[3] - f} width={2 * far} height={f} fill="url(#atlas-fade-bottom)" />
      <rect x={-far} y={-far} width={far + o[0]} height={2 * far} style={paper} />
      <rect x={o[2]} y={-far} width={far} height={2 * far} style={paper} />
      <rect x={-far} y={-far} width={2 * far} height={far + o[1]} style={paper} />
      <rect x={-far} y={o[3]} width={2 * far} height={far} style={paper} />
    </g>
  );
});

/** Michigan: a wash-tinted fill, the ink-2 hatch, and the ink-2 shore line, all from one outline (its paint comes from each use). */
const Land = memo(function Land({ outline, isleRoyale, q }: { outline: string; isleRoyale: string; q: number }) {
  return (
    <g transform={`scale(${1 / q})`}>
      <defs>
        <path id="atlas-land" d={`${outline}${isleRoyale}`} vectorEffect="non-scaling-stroke" />
      </defs>
      <use href="#atlas-land" style={{ fill: "color-mix(in oklch, var(--wash) 45%, var(--card))" }} />
      <use href="#atlas-land" fill="url(#atlas-hatch)" />
      <use href="#atlas-land" fill="none" stroke="var(--ink-2)" strokeWidth={1.25} strokeLinejoin="round" />
    </g>
  );
});

/**
 * The boundary rivers (St. Marys, St. Clair, Detroit) as water over the land:
 * both shores' outlines run out to the international line in mid-river, so
 * without this the hatched shore would meet Ontario's paper along a bare line.
 * Unstroked, so no line is drawn across a mouth where a river meets its lake.
 */
const Channels = memo(function Channels({ d, q }: { d: string; q: number }) {
  return (
    <g transform={`scale(${1 / q})`}>
      <path d={d} fillRule="evenodd" style={{ fill: WATER }} />
    </g>
  );
});

/** Rivers in lake steel: hand-profiled reaches heavy over a card halo, DNR streams as hairlines, and, under a filter, the rest faded to a ghost. */
/** The lines between counties, dashed and faint under the rivers, so ground without a river still says where it is. */
const CountyLines = memo(function CountyLines({ d, q }: { d: string; q: number }) {
  return (
    <g transform={`scale(${1 / q})`}>
      <path d={d} fill="none" stroke="var(--ink-2)" strokeWidth={1} strokeDasharray="5 4" opacity={0.5} vectorEffect="non-scaling-stroke" />
    </g>
  );
});

const RiverLines = memo(function RiverLines({ rivers, q, active }: { rivers: AtlasRiver[]; q: number; active: Set<string> | null }) {
  const on = (r: AtlasRiver) => !active || active.has(r.id);
  const ghost = active ? rivers.filter((r) => r.d && !active.has(r.id)) : [];
  const minor = rivers.filter((r) => r.basis === "dnr-records" && r.d && on(r));
  const major = rivers.filter((r) => r.basis === "researched" && r.d && on(r));
  return (
    <g transform={`scale(${1 / q})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g stroke="var(--marine)" strokeWidth={1} opacity={0.3}>
        {ghost.map((r) => (
          <path key={r.id} d={r.d} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      <g stroke="var(--marine)" strokeWidth={1.3} opacity={0.8}>
        {minor.map((r) => (
          <path key={r.id} d={r.d} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      <g stroke="var(--card)" strokeWidth={5}>
        {major.map((r) => (
          <path key={r.id} d={r.d} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      <g stroke="var(--marine)" strokeWidth={2.4}>
        {major.map((r) => (
          <path key={r.id} d={r.d} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
    </g>
  );
});

/** Lakes as filled shores, islands left open, the ones a filter drops faded to a ghost. */
const LakeShapes = memo(function LakeShapes({ lakes, q, active }: { lakes: AtlasRiver[]; q: number; active: Set<string> | null }) {
  const on = (r: AtlasRiver) => !active || active.has(r.id);
  return (
    <g transform={`scale(${1 / q})`} fill="var(--marine)" fillRule="evenodd" stroke="var(--marine)" strokeWidth={0.8} strokeLinejoin="round">
      <path d={lakes.filter((r) => !on(r)).map((r) => r.d).join("")} opacity={0.3} vectorEffect="non-scaling-stroke" />
      <path d={lakes.filter(on).map((r) => r.d).join("")} opacity={0.85} vectorEffect="non-scaling-stroke" />
    </g>
  );
});

function Highlight({ river, q, kind }: { river: AtlasRiver; q: number; kind: "hover" | "selected" }) {
  if (!river.d) return null;
  if (river.lake) {
    return (
      <g transform={`scale(${1 / q})`} fillRule="evenodd" strokeLinejoin="round">
        <path d={river.d} fill="none" stroke="var(--card)" strokeWidth={kind === "selected" ? 6.5 : 5} vectorEffect="non-scaling-stroke" />
        <path d={river.d} fill="var(--marine)" stroke="var(--ink)" strokeWidth={kind === "selected" ? 2.6 : 1.6} vectorEffect="non-scaling-stroke" />
      </g>
    );
  }
  const [halo, line] = kind === "selected" ? [9, 4.4] : [6.5, 2.8];
  return (
    <g transform={`scale(${1 / q})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={river.d} stroke="var(--card)" strokeWidth={halo} vectorEffect="non-scaling-stroke" />
      <path d={river.d} stroke="var(--ink)" strokeWidth={line} vectorEffect="non-scaling-stroke" />
    </g>
  );
}

const Dots = memo(function Dots({ rivers, q, small, active }: { rivers: AtlasRiver[]; q: number; small: boolean; active: Set<string> | null }) {
  const ghost = active ? rivers.filter((r) => !active.has(r.id)).map((r) => r.dot) : [];
  return (
    <g transform={`scale(${1 / q})`} fill="none" strokeLinecap="round">
      {ghost.length ? <path d={dotPath(ghost, q)} stroke="var(--ink-2)" strokeWidth={small ? 3.5 : 4.5} opacity={0.35} vectorEffect="non-scaling-stroke" /> : null}
      {(["dnr-records", "researched"] as const).map((basis) => {
        const size = basis === "researched" ? (small ? 7 : 9) : small ? 4.5 : 6;
        return NORTH_TO_SOUTH.map((region) => {
          const pts = rivers.filter((r) => r.basis === basis && r.region === region && (!active || active.has(r.id))).map((r) => r.dot);
          if (!pts.length) return null;
          const d = dotPath(pts, q);
          return (
            <g key={`${basis}-${region}`}>
              <path d={d} stroke="var(--ink)" strokeWidth={size + 2.2} vectorEffect="non-scaling-stroke" />
              <path d={d} stroke={REGION_INK[region]} strokeWidth={size} vectorEffect="non-scaling-stroke" />
            </g>
          );
        });
      })}
    </g>
  );
});

function SelectedDot({ river, q }: { river: AtlasRiver; q: number }) {
  const d = dotPath([river.dot], q);
  return (
    <g transform={`scale(${1 / q})`} fill="none" strokeLinecap="round">
      <path d={d} stroke="var(--card)" strokeWidth={19} vectorEffect="non-scaling-stroke" />
      <path d={d} stroke="var(--ink)" strokeWidth={16} vectorEffect="non-scaling-stroke" />
      <path d={d} stroke="var(--card)" strokeWidth={12} vectorEffect="non-scaling-stroke" />
      <path d={d} stroke={REGION_INK[river.region]} strokeWidth={9.5} vectorEffect="non-scaling-stroke" />
    </g>
  );
}

interface PlacedTown {
  /** The name with its spot on the map: Michigan has two Sand Lakes and two Bear Lakes. */
  id: string;
  name: string;
  /** Screen position. */
  x: number;
  y: number;
  anchor: "start" | "end";
}

interface PlacedName {
  name: string;
  /** Screen position of the baseline's middle. */
  x: number;
  y: number;
  rotate: number;
  size: number;
}

interface Placed {
  lakes: PlacedName[];
  lands: PlacedName[];
  counties: PlacedName[];
  rivers: PlacedTown[];
  towns: PlacedTown[];
}

/** Tracking of the lake and state names, in ems; their width is estimated from it to keep towns off them. */
const LAKE_TRACK = 0.32;
const LAND_TRACK = 0.42;
const COUNTY_TRACK = 0.16;
/** Archivo's capitals at 112.5% width run 0.70 to 0.75 em a letter in the map's names (measured); the upper end keeps the boxes covering them. */
const CAP_WIDTH = 0.75;

/**
 * Names set in screen pixels over the map so they stay crisp and readable at
 * every zoom: towns in Archivo at 12.5px with a card halo; lakes in tracked
 * caps in a deep marine, between 12 and 18px; the states and provinces
 * across the water in the same caps in ink-2, quieter.
 */
function Lettering({ placed, W, H }: { placed: Placed; W: number; H: number }) {
  const rotate = (n: PlacedName) => (n.rotate ? `rotate(${n.rotate} ${n.x} ${n.y})` : undefined);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 size-full" aria-hidden="true" focusable="false">
      <g className="label-caps" textAnchor="middle" style={{ letterSpacing: `${LAND_TRACK}em`, fill: "var(--ink-2)", opacity: 0.62 }}>
        {placed.lands.map((n) => (
          <text key={n.name} x={n.x} y={n.y} transform={rotate(n)} style={{ fontSize: n.size }}>
            {n.name}
          </text>
        ))}
      </g>
      <g className="label-caps" textAnchor="middle" style={{ letterSpacing: `${LAKE_TRACK}em`, fill: "color-mix(in oklch, var(--marine) 62%, var(--ink))" }}>
        {placed.lakes.map((n) => (
          <text key={n.name} x={n.x} y={n.y} transform={rotate(n)} style={{ fontSize: n.size }}>
            {n.name}
          </text>
        ))}
      </g>
      <g className="label-caps" textAnchor="middle" style={{ letterSpacing: `${COUNTY_TRACK}em`, fill: "var(--ink-2)", paintOrder: "stroke", stroke: "var(--card)", strokeWidth: 3, strokeLinejoin: "round" }}>
        {placed.counties.map((n) => (
          <text key={n.name} x={n.x} y={n.y} style={{ fontSize: n.size }}>
            {n.name}
          </text>
        ))}
      </g>
      <g style={{ fontSize: 12.5, fontWeight: 600, fill: "color-mix(in oklch, var(--marine) 72%, var(--ink))", paintOrder: "stroke", stroke: "var(--card)", strokeWidth: 3.2, strokeLinejoin: "round" }}>
        {placed.rivers.map((r) => (
          <text key={r.id} x={r.x + (r.anchor === "start" ? 9 : -9)} y={r.y + 4.2} textAnchor={r.anchor}>
            {r.name}
          </text>
        ))}
      </g>
      {placed.towns.map((t) => (
        <circle key={`dot-${t.id}`} cx={t.x} cy={t.y} r={2.4} fill="var(--card)" stroke="var(--ink)" strokeWidth={1.2} />
      ))}
      <g style={{ fontSize: 12.5, fontWeight: 500, fill: "var(--ink)", paintOrder: "stroke", stroke: "var(--card)", strokeWidth: 3.2, strokeLinejoin: "round" }}>
        {placed.towns.map((t) => (
          <text key={t.id} x={t.x + (t.anchor === "start" ? 5.5 : -5.5)} y={t.y + 4.2} textAnchor={t.anchor}>
            {t.name}
          </text>
        ))}
      </g>
    </svg>
  );
}

/**
 * Where every name goes for this view. The plate's furniture is taken first,
 * then the lakes (bays only once zoomed in), then the states and provinces,
 * then, zoomed in, the rivers at their dots, then the towns: the more screen a map unit gets, the smaller the towns
 * allowed (a phone's whole-state map names only cities; zoomed in to a county,
 * every village), placed largest first, right of the dot or left of it. Where
 * a zoomed-in view holds few of that size, smaller ones fill it. County names
 * go last, each at the first of its points with room, so no ground is blank.
 * Nothing is set over a name already placed, and nothing hangs off the plate.
 */
function placeLettering(lakes: AtlasLabel[], lands: AtlasLabel[], towns: AtlasData["towns"], counties: AtlasData["counties"]["names"], rivers: AtlasRiver[], view: View, W: number, H: number, furniture: Rect[]): Placed {
  const taken: Rect[] = [...furniture];
  const clear = (b: Rect) => !taken.some((t) => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]);
  const onPlate = (b: Rect) => b[0] >= 4 && b[1] >= 4 && b[2] <= W - 4 && b[3] <= H - 4;

  /** The box a tracked caps name covers, turned with it, with a few pixels of air. */
  const nameBox = (x: number, y: number, text: string, size: number, track: number, rotate: number): Rect => {
    const w = text.length * (CAP_WIDTH + track) * size;
    const h = 0.8 * size;
    const a = (rotate * Math.PI) / 180;
    const [cos, sin] = [Math.abs(Math.cos(a)), Math.abs(Math.sin(a))];
    // The caps stand on the baseline: their middle is 0.35em above it, turned about the baseline point.
    const cx = x + 0.35 * size * Math.sin(a);
    const cy = y - 0.35 * size * Math.cos(a);
    const hw = (w / 2) * cos + (h / 2) * sin + 4;
    const hh = (w / 2) * sin + (h / 2) * cos + 4;
    return [cx - hw, cy - hh, cx + hw, cy + hh];
  };

  const setNames = (labels: AtlasLabel[], size: (l: AtlasLabel) => number, track: number): PlacedName[] => {
    const out: PlacedName[] = [];
    for (const l of labels) {
      const [x, y] = toScreen(l.at, view, W, H);
      const px = size(l);
      const box = nameBox(x, y, l.name, px, track, l.rotate ?? 0);
      if (!onPlate(box) || !clear(box)) continue;
      taken.push(box);
      out.push({ name: l.name, x, y, rotate: l.rotate ?? 0, size: px });
    }
    return out;
  };

  // Below NAME_SCALE the lakes are too narrow on screen for their names; they come back as the reader zooms in. Bays wait longer.
  // Never under the site's 0.7rem floor (11.9px on the 17px root).
  const lake = Math.min(Math.max(12, 2.1 * view.s), 18);
  const land = Math.min(Math.max(12, 1.7 * view.s), 15);
  const named = view.s >= NAME_SCALE ? [...lakes.filter((l) => !l.minor), ...lakes.filter((l) => l.minor && view.s >= 9)] : [];
  const placedLakes = setNames(named, (l) => (l.minor ? Math.max(12, lake * 0.78) : lake), LAKE_TRACK);
  const placedLands = view.s >= NAME_SCALE ? setNames(lands, () => land, LAND_TRACK) : [];

  const minPop = view.s < 4.5 ? 15000 : view.s < 9 ? 6000 : view.s < 16 ? 2500 : view.s < 28 ? 1300 : 0;
  const placedRivers: PlacedTown[] = [];
  for (const r of view.s >= RIVER_NAME_SCALE ? rivers : []) {
    const [x, y] = toScreen(r.dot, view, W, H);
    if (x < 8 || x > W - 8 || y < 8 || y > H - 8) continue;
    // The reach in parentheses is the card's to give.
    const name = r.name.replace(/\s*\(.*\)$/, "");
    const w = name.length * 7 + 4;
    const right: Rect = [x + 7, y - 8, x + 9 + w, y + 8];
    const left: Rect = [x - 9 - w, y - 8, x - 7, y + 8];
    const side = right[2] < W - 4 && clear(right) ? right : left[0] > 4 && clear(left) ? left : null;
    if (!side) continue;
    taken.push([x - 7, y - 7, x + 7, y + 7], side);
    placedRivers.push({ id: r.id, name, x, y, anchor: side === right ? "start" : "end" });
  }

  const placedTowns: PlacedTown[] = [];
  for (const t of towns) {
    // Largest first, so past the cutoff every town left is smaller too.
    if (t.pop < minPop && (view.s < COUNTY_SCALE || placedTowns.length >= TOWN_FILL)) break;
    const [x, y] = toScreen(t.p, view, W, H);
    if (x < 8 || x > W - 8 || y < 8 || y > H - 8) continue;
    const w = t.name.length * 6.6 + 4;
    const dot: Rect = [x - 4, y - 4, x + 4, y + 4];
    if (!clear(dot)) continue;
    const right: Rect = [x + 4, y - 8, x + 6 + w, y + 8];
    const left: Rect = [x - 6 - w, y - 8, x - 4, y + 8];
    const side = right[2] < W - 4 && clear(right) ? right : left[0] > 4 && clear(left) ? left : null;
    if (!side) continue;
    taken.push(dot, side);
    placedTowns.push({ id: `${t.name}-${t.p.join()}`, name: t.name, x, y, anchor: side === right ? "start" : "end" });
    if (placedTowns.length >= 48) break;
  }
  const placedCounties: PlacedName[] = [];
  for (const c of view.s >= COUNTY_NAME_SCALE ? counties : []) {
    for (const p of c.at) {
      const [x, y] = toScreen(p, view, W, H);
      if (x < 0 || x > W || y < 0 || y > H) continue;
      const box = nameBox(x, y, c.name, 12, COUNTY_TRACK, 0);
      if (!onPlate(box) || !clear(box)) continue;
      taken.push(box);
      placedCounties.push({ name: c.name, x, y, rotate: 0, size: 12 });
      break;
    }
  }
  return { lakes: placedLakes, lands: placedLands, counties: placedCounties, rivers: placedRivers, towns: placedTowns };
}

/** A round number of miles drawn between 48 and 120 screen pixels. */
function scaleBar(kmPerUnit: number, s: number): { miles: number; px: number } {
  const pxPerMile = s / (kmPerUnit * 0.6214);
  const miles = [100, 50, 25, 20, 10, 5, 2, 1].find((m) => m * pxPerMile <= 120) ?? 1;
  return { miles, px: Math.round(miles * pxPerMile) };
}

/* ------------------------------------------------------------------ */
/* The card                                                             */
/* ------------------------------------------------------------------ */

function RiverCard({
  ref,
  titleRef,
  river,
  data,
  ringed,
  ringedIsFilter,
  fish,
  nearby,
  onPick,
  onClose,
}: {
  ref: React.Ref<HTMLElement>;
  titleRef: React.Ref<HTMLHeadingElement>;
  river: AtlasRiver;
  data: AtlasData;
  /** The month ringed on each fish's strip: the filter's month, else this one. */
  ringed?: number;
  ringedIsFilter: boolean;
  /** The fish the map is filtered to, listed first. */
  fish: string | null;
  nearby: AtlasRiver[];
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  const fromRecords = river.basis === "dnr-records";
  const list = fish ? [...river.fish].sort((a, b) => Number(b.species === fish) - Number(a.species === fish)) : river.fish;
  return (
    <section ref={ref} role="dialog" aria-modal="false" aria-labelledby="atlas-card-title" className="atlas-card z-20">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="atlas-card-title" ref={titleRef} tabIndex={-1} className="headline text-balance text-xl outline-none">
            {river.name}
          </h2>
          <p className="mt-1.5 text-pretty text-xs leading-relaxed text-muted-foreground">
            <svg viewBox="0 0 10 10" className="mr-1.5 inline-block size-2.5 align-[-0.05em]" aria-hidden="true" focusable="false">
              <circle cx="5" cy="5" r="4" className={`map-dot map-dot-${river.region}`} style={{ strokeWidth: 0.8 }} />
            </svg>
            {data.regionLabels[river.region]} · {river.locale}
            {river.lake?.size ? ` · ${river.lake.size}` : ""}
          </p>
        </div>
        <button type="button" onClick={onClose} className="atlas-zoom -mr-1 -mt-1 shrink-0" aria-label={`Close ${river.lake ? "lake" : "river"} card`}>
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-2.5">
        <span className="inline-block rounded-[2px] border border-ink/45 bg-card px-1.5 py-0.5 text-[0.75rem] font-medium leading-tight text-ink">
          {fromRecords ? "Built from DNR records" : river.lake ? "Written up by hand" : "Profiled by hand"}
        </span>
      </p>

      {nearby.length ? (
        <p className="mt-3 text-pretty text-xs leading-relaxed text-muted-foreground">
          Also here:{" "}
          {nearby.map((r, i) => (
            <span key={r.id}>
              <button type="button" onClick={() => onPick(r.id)} className="cursor-pointer rounded-sm text-left font-medium text-ink underline decoration-ink/40 underline-offset-[3px] hover:decoration-ink">
                {r.name}
              </button>
              {i < nearby.length - 1 ? "; " : ""}
            </span>
          ))}
        </p>
      ) : null}

      {river.lake ? (
        <LakeCardBody lake={river.lake} name={river.name} id={river.id} fish={fish ? data.speciesNames[fish] : null} recentFrom={data.recentFrom} />
      ) : (
      <>
      <section aria-labelledby="atlas-fish" className="mt-4 border-t border-ink/15 pt-3">
        <h3 id="atlas-fish" className="label-caps text-[0.76rem]">
          Fish by month
        </h3>
        {list.length ? (
          <ul className="mt-2.5 space-y-2">
            {list.map((f) => (
              <li key={f.species} className="grid grid-cols-[minmax(0,6.75rem)_minmax(0,1fr)] items-center gap-x-2.5">
                <div className={`flex items-baseline gap-1.5 text-[0.8125rem] leading-tight ${f.species === fish ? "font-semibold" : "font-medium"}`}>
                  <span className="min-w-0">{data.speciesNames[f.species] ?? f.species}</span>
                  <span title={CONFIDENCE[f.confidence]} className="shrink-0 rounded-[2px] border border-ink/40 px-1 text-[0.75rem] font-medium leading-snug text-muted-foreground">
                    <span className="sr-only">Evidence </span>
                    {f.confidence}
                  </span>
                </div>
                <MonthGrid active={months(f.months)} peak={months(f.peak)} highlight={ringed} compact />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">We have no fish recorded for this water yet.</p>
        )}
        <p className="mt-2.5 text-pretty text-[0.75rem] leading-snug text-muted-foreground">
          Solid months are the peak; the ringed month is {ringedIsFilter && ringed ? MONTH_NAMES[ringed - 1] : "this one"}. The letter is the evidence, not your odds today. {CONFIDENCE.A};{" "}
          {CONFIDENCE.B.slice(3)} (B); {CONFIDENCE.C.slice(3)} (C).
        </p>
      </section>

      <section aria-labelledby="atlas-rules" className="mt-4 border-t border-ink/15 pt-3">
        <h3 id="atlas-rules" className="label-caps text-[0.76rem]">
          Gear rules
        </h3>
        {river.rules.length ? (
          <ul className="mt-2 space-y-2">
            {river.rules.map((rule) => (
              <li key={`${rule.reach}|${rule.season ?? ""}`} className="text-sm">
                <div className="font-medium leading-snug">{rule.reach}</div>
                <div className="text-xs text-muted-foreground">
                  {[TACKLE[rule.tackle], rule.season ?? (rule.allYear ? "Open all year" : "Trout season"), rule.catchAndRelease ? "Catch and release" : null].filter(Boolean).join(" · ")}
                  {rule.verify ? (
                    <span className="ml-1.5 rounded-[2px] border border-destructive/50 px-1 text-[0.75rem] font-medium text-destructive">Sources disagree</span>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">No reach rules are recorded here yet. The statewide rules in the DNR guide apply.</p>
        )}
        <p className="mt-2.5 text-pretty text-[0.75rem] leading-snug text-muted-foreground">
          {fromRecords
            ? `Read at the plant sites from the DNR's regulation-type map${data.regulationLayerEdited ? `, last edited ${data.regulationLayerEdited}` : ""}. Other reaches can differ.`
            : "From the 2026 Michigan Fishing Regulations digest."}{" "}
          Confirm with the DNR before you fish.
        </p>
      </section>

      <div className="atlas-card-foot">
        {/* Short enough that both actions share one row on a phone sheet, leaving room for the fish above them. */}
        <Link href={`/quiz?river=${river.id}`} className="atlas-action atlas-action-primary" aria-label={`Find flies for the ${river.name}`}>
          Find flies
        </Link>
        <Link href={`/rivers/${river.id}`} className="atlas-action" aria-label={`River page for the ${river.name}`}>
          River page
        </Link>
      </div>
      </>
      )}
    </section>
  );
}

/** What went into a lake and when, whether there is a launch, and the way to its page. */
function LakeCardBody({ lake, name, id, fish, recentFrom }: { lake: AtlasLake; name: string; id: string; fish: string | null; recentFrom?: number }) {
  const plants = [...lake.plants].sort((a, b) => Number(b.fish === fish) - Number(a.fish === fish));
  return (
    <>
      <section aria-labelledby="atlas-plants" className="mt-4 border-t border-ink/15 pt-3">
        <h3 id="atlas-plants" className="label-caps text-[0.76rem]">
          What went in
        </h3>
        {plants.length ? (
          <>
            <ul className="mt-2.5 space-y-1.5">
              {plants.map((p) => (
                <li key={p.fish} className="flex items-baseline justify-between gap-3 text-[0.8125rem] leading-tight">
                  <span className={p.fish === fish ? "font-semibold" : p.recent ? "font-medium" : "text-muted-foreground"}>{p.fish}</span>
                  <span className={p.recent ? "tabular-nums" : "tabular-nums text-muted-foreground"}>{p.years}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2.5 text-pretty text-[0.75rem] leading-snug text-muted-foreground">
              First and last year on file, not every year between. Gray means none since {recentFrom}. Planted is not the same as there now.
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">We found no plants for this lake.</p>
        )}
      </section>
      <section aria-labelledby="atlas-launch" className="mt-4 border-t border-ink/15 pt-3">
        <h3 id="atlas-launch" className="label-caps text-[0.76rem]">
          Boat launches
        </h3>
        <p className="mt-2 text-sm">{lake.launches ? `${lake.launches} on the DNR's map.` : "None on the DNR's map."}</p>
      </section>
      <div className="atlas-card-foot">
        <Link href={`/lakes/${id}`} className="atlas-action atlas-action-primary" aria-label={`Lake page for ${name}`}>
          Map and rules
        </Link>
      </div>
    </>
  );
}

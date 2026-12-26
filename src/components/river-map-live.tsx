"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import { useEffect, useRef } from "react";
import atlasPlaces from "@/data/atlas-places.json";
import shores from "@/data/atlas-shores.json";
import { REACH_CORE_WIDTH, REACH_STYLE, type MapReach } from "@/lib/reach-style";
import { plateToLatLon, type PlateGround, type PlateWindow } from "@/lib/river-plate";
import { cn } from "@/lib/utils";

/**
 * The live map a river's plate opens into: the same ground as the still
 * photograph (`scripts/build-river-terrain.ts`), drawn from the same public
 * sources as you move. Loaded only when a visitor opens it.
 *
 * Far out it matches the still: hills shaded, water one blue. Close in the
 * paint comes off, and the photograph shows the water as it is. The river line
 * goes with it: it is good to some tens of meters, and close in the river
 * itself is the better guide.
 *
 * Roads and the names of streams come from OpenStreetMap through OpenFreeMap,
 * which asks for no key and sets no limits, but must be credited. If it is
 * down the rest of the map still opens. Its tiles hold highways far out,
 * county roads from zoom 11 or so, and forest roads and two-tracks from 13.
 */

const PHOTO = "basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}";
const WATER =
  "tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Hydro/MapServer/export?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=256,256&format=png32&transparent=true&layers=show:1&f=image";
const GROUND = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
const ROADS = "https://tiles.openfreemap.org/planet";
const LAKE = [139, 180, 200] as const;
const BARE = "rgb(176, 186, 160)";

export interface RiverMapLiveProps {
  name: string;
  /** Id of the page's own <path> for the river, so its points are sent once. */
  lineId: string;
  /** Stretches under their own rules, if we have read them; without any, the river is one plain line. */
  reaches: MapReach[];
  view: PlateWindow;
  ground: PlateGround;
  dot: readonly [number, number];
  /** CSS custom property holding the region's color. */
  dotColor: string;
  dotLabel: string;
  ends?: { source: readonly [number, number]; mouth: readonly [number, number] };
  onReady: () => void;
  onFail: () => void;
  className?: string;
}

/** Fetch a tile and rework its pixels. */
async function repaint(url: string, signal: AbortSignal, paint: (px: Uint8ClampedArray, w: number, h: number) => void): Promise<ImageBitmap> {
  const res = await fetch(url, { signal });
  // No picture of this ground: a clear tile, so what lies under it shows.
  if (res.status === 404) return createImageBitmap(new ImageData(1, 1));
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const image = await createImageBitmap(await res.blob());
  const canvas = new OffscreenCanvas(image.width, image.height);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, image.width, image.height);
  paint(pixels.data, image.width, image.height);
  ctx.putImageData(pixels, 0, 0);
  return createImageBitmap(canvas);
}

/**
 * The photographs stop off the shore and at the border in solid white, with a
 * pale fringe. Even white cells go clear, and so does everything pale that
 * touches them; a beach or a roof is never that even.
 */
function clearBlank(px: Uint8ClampedArray, w: number, h: number) {
  const CELL = 6;
  const darkest = (i: number) => Math.min(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
  const queue: number[] = [];
  const clear = (i: number) => {
    if (!px[i * 4 + 3]) return;
    px[i * 4 + 3] = 0;
    queue.push(i);
  };
  const even = (x: number, y: number) => {
    for (let v = y; v < y + CELL; v++) for (let u = x; u < x + CELL; u++) if (darkest(v * w + u) < 252) return false;
    return true;
  };
  for (let y = 0; y + CELL <= h; y += CELL - 1)
    for (let x = 0; x + CELL <= w; x += CELL - 1) {
      if (!even(x, y)) continue;
      for (let v = y; v < y + CELL; v++) for (let u = x; u < x + CELL; u++) clear(v * w + u);
    }
  while (queue.length) {
    const i = queue.pop()!;
    const x = i % w;
    if (x > 0 && darkest(i - 1) > 205) clear(i - 1);
    if (x < w - 1 && darkest(i + 1) > 205) clear(i + 1);
    if (i >= w && darkest(i - w) > 205) clear(i - w);
    if (i < w * (h - 1) && darkest(i + w) > 205) clear(i + w);
  }
}

/** The Census draws its water half clear, in its own blue. */
function paintWater(px: Uint8ClampedArray) {
  for (let i = 0; i < px.length; i += 4) if (px[i + 3]) [px[i], px[i + 1], px[i + 2], px[i + 3]] = [...LAKE, Math.min(255, px[i + 3] * 2)];
}

type Expr = maplibregl.ExpressionSpecification;
const HIGHWAY: Expr = ["match", ["get", "class"], ["motorway", "trunk", "primary"], true, false];
const TRACK: Expr = ["match", ["get", "class"], ["track", "path"], true, false];
const ROAD: Expr = ["match", ["get", "class"], ["motorway", "trunk", "primary", "secondary", "tertiary", "minor", "service"], true, false];
/** A road's number as people here say it: I-75, US-2, M-28. */
const NUMBER: Expr = [
  "match",
  ["coalesce", ["get", "network"], ""],
  "us-interstate", ["concat", "I-", ["get", "ref"]],
  "us-highway", ["concat", "US-", ["get", "ref"]],
  "us-state", ["concat", "M-", ["get", "ref"]],
  ["coalesce", ["get", "ref"], ""],
];
/** A back road's name with its number, "33rd Road (442)", or whichever of the two it has. */
const ROAD_NAME: Expr = ["case", ["all", ["has", "name"], ["has", "ref"]], ["concat", ["get", "name"], " (", ["get", "ref"], ")"], ["coalesce", ["get", "name"], ["get", "ref"], ""]];

const REACH_WIDTH = (scale: number): Expr => ["interpolate", ["linear"], ["zoom"], 13, 5 * scale, 15, 3.5 * scale];
const REACH_FADE: Expr = ["interpolate", ["linear"], ["zoom"], 13, 1, 15, 0.8];

let ready = false;
function setUp() {
  if (ready) return;
  ready = true;
  maplibregl.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
  maplibregl.addProtocol("mi-photo", async ({ url }, abort) => ({ data: await repaint(url.replace("mi-photo:", "https:"), abort.signal, clearBlank) }));
  maplibregl.addProtocol("mi-water", async ({ url }, abort) => ({ data: await repaint(url.replace("mi-water:", "https:"), abort.signal, paintWater) }));
}

/** A site color as the rgb() the map's own parser reads. */
function siteColor(name: string): string {
  const ctx = new OffscreenCanvas(1, 1).getContext("2d")!;
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#104D54";
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return `rgb(${r}, ${g}, ${b})`;
}

export default function RiverMapLive({ name, lineId, reaches, view, ground, dot, dotColor, dotLabel, ends, onReady, onFail, className }: RiverMapLiveProps) {
  const box = useRef<HTMLDivElement>(null);
  const latest = useRef({ onReady, onFail });
  useEffect(() => {
    latest.current = { onReady, onFail };
  });

  useEffect(() => {
    if (!box.current) return;
    const at = (p: readonly number[]): [number, number] => {
      const { lat, lon } = plateToLatLon([p[0], p[1]], ground);
      return [lon, lat];
    };
    /** Every subpath of an M/L path, as map coordinates. */
    const trace = (d: string) =>
      d
        .split("M")
        .slice(1)
        .map((part) => (part.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number).reduce<[number, number][]>((pts, n, i, all) => (i % 2 ? pts : [...pts, at([n, all[i + 1]])]), []))
        .filter((line) => line.length > 1);
    const point = (p: readonly number[], properties: Record<string, unknown>) => ({ type: "Feature" as const, properties, geometry: { type: "Point" as const, coordinates: at(p) } });
    const collection = <T,>(features: T[]) => ({ type: "FeatureCollection" as const, features });

    const [ink, card, marine, region] = ["--ink", "--paper", "--marine", dotColor].map(siteColor);
    const riverColor = reaches.length ? siteColor("--ink-2") : marine;
    const lettering = { "text-color": ink, "text-halo-color": card, "text-halo-width": 1.8 };

    let map: maplibregl.Map;
    try {
      setUp();
      map = new maplibregl.Map({
        container: box.current,
        bounds: [at([view.x, view.y + view.h]), at([view.x + view.w, view.y])],
        maxBounds: [-93.5, 40.5, -79.5, 49],
        maxZoom: 17,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        attributionControl: { compact: true },
        locale: { "Map.Title": `Map of the ${name}. Arrow keys move it, plus and minus zoom.` },
        style: {
          version: 8,
          sources: {
            photo: { type: "raster", tiles: [`mi-photo://${PHOTO}`], tileSize: 256, maxzoom: 16, attribution: "Photographs: USGS, USDA" },
            ground: { type: "raster-dem", tiles: [GROUND], encoding: "terrarium", tileSize: 256, maxzoom: 13, attribution: "Elevation: USGS 3DEP, Mapzen terrain tiles" },
            water: { type: "raster", tiles: [`mi-water://${WATER}`], tileSize: 256, maxzoom: 13, attribution: "Water and towns: US Census Bureau" },
            osm: { type: "vector", url: ROADS },
            shores: { type: "geojson", data: collection([...shores.land.map((l) => l.d), shores.isleRoyale].flatMap(trace).map((ring) => ({ type: "Feature" as const, properties: {}, geometry: { type: "Polygon" as const, coordinates: [[...ring, ring[0]]] } }))) },
            river: { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: trace(document.getElementById(lineId)?.getAttribute("d") ?? "") } } },
            reaches: {
              type: "geojson",
              data: collection(
                reaches.map((r, i) => ({
                  type: "Feature" as const,
                  properties: { i, status: r.status },
                  geometry: { type: "MultiLineString" as const, coordinates: trace(document.getElementById(r.lineId)?.getAttribute("d") ?? "") },
                })),
              ),
            },
            "reach-names": { type: "geojson", data: collection(reaches.filter((r) => r.type !== "Lake").map((r) => point(r.mid, { label: `${r.n}. ${r.type}`, short: r.short }))) },
            towns: { type: "geojson", data: collection(atlasPlaces.towns.map((t) => point(t.p, { name: t.name, pop: t.pop }))) },
            marks: {
              type: "geojson",
              data: collection([
                ...(ends ? [point(ends.source, { kind: "source", label: "BEGINS" }), point(ends.mouth, { kind: "mouth", label: "ENDS" })] : []),
                point(dot, { kind: "dot", label: dotLabel }),
              ]),
            },
          },
          layers: [
            { id: "lake", type: "background", paint: { "background-color": `rgb(${LAKE.join(", ")})` } },
            { id: "bare", type: "fill", source: "shores", paint: { "fill-color": BARE } },
            {
              id: "photo",
              type: "raster",
              source: "photo",
              paint: { "raster-brightness-min": ["interpolate", ["linear"], ["zoom"], 11, 0.24, 14, 0.06], "raster-saturation": ["interpolate", ["linear"], ["zoom"], 11, -0.12, 14, 0] },
            },
            {
              id: "hills",
              type: "hillshade",
              source: "ground",
              paint: {
                "hillshade-exaggeration": ["interpolate", ["linear"], ["zoom"], 8, 0.75, 12, 0.6, 15, 0.2],
                "hillshade-shadow-color": "rgb(30, 48, 44)",
                "hillshade-highlight-color": "rgb(250, 248, 236)",
                "hillshade-accent-color": "rgb(60, 78, 66)",
              },
            },
            { id: "water", type: "raster", source: "water", paint: { "raster-opacity": ["interpolate", ["linear"], ["zoom"], 12, 1, 13.5, 0] } },
            {
              id: "tracks",
              type: "line",
              source: "osm",
              "source-layer": "transportation",
              minzoom: 12.5,
              filter: TRACK,
              paint: { "line-color": card, "line-width": ["interpolate", ["linear"], ["zoom"], 12.5, 1, 17, 2.5], "line-dasharray": [3, 2], "line-opacity": 0.85 },
            },
            ...[
              { id: "road-edge", color: ink, more: 2 },
              { id: "road", color: card, more: 0 },
            ].map(({ id, color, more }) => ({
              id,
              type: "line" as const,
              source: "osm",
              "source-layer": "transportation",
              filter: ROAD,
              layout: { "line-cap": "round" as const, "line-join": "round" as const },
              paint: {
                "line-color": color,
                "line-opacity": 0.85,
                "line-width": ["interpolate", ["linear"], ["zoom"], 7, ["case", HIGHWAY, 1 + more, 0.4 + more / 2], 12, ["case", HIGHWAY, 2.4 + more, 1.4 + more], 17, ["case", HIGHWAY, 6 + more, 4 + more]] as Expr,
              },
            })),
            ...[
              { id: "river-edge", color: card, wide: 9 },
              { id: "river-line", color: riverColor, wide: 4.5 },
            ].map(({ id, color, wide }) => ({
              id,
              type: "line" as const,
              source: "river",
              layout: { "line-cap": "round" as const, "line-join": "round" as const },
              paint: { "line-color": color, "line-width": wide, "line-opacity": ["interpolate", ["linear"], ["zoom"], 13, 1, 14.5, 0] as maplibregl.ExpressionSpecification },
            })),
            // The rules stay on when the river line fades, thinner, so the ends of a short closure can be seen.
            ...(reaches.length
              ? [
                  { id: "reach-edge", type: "line" as const, source: "reaches", paint: { "line-color": card, "line-width": REACH_WIDTH(2), "line-opacity": REACH_FADE } },
                  ...(Object.keys(REACH_STYLE) as (keyof typeof REACH_STYLE)[]).flatMap((status) => {
                    const { color, dash, core } = REACH_STYLE[status];
                    const layer = (id: string, line: string, scale: number, dashes?: [number, number]) => ({
                      id,
                      type: "line" as const,
                      source: "reaches",
                      filter: ["==", ["get", "status"], status] as Expr,
                      paint: { "line-color": siteColor(line), "line-width": REACH_WIDTH(scale), "line-opacity": REACH_FADE, ...(dashes ? { "line-dasharray": dashes } : {}) },
                    });
                    return [layer(`reach-${status}`, color, 1, dash), ...(core ? [layer(`reach-${status}-core`, core.color, REACH_CORE_WIDTH, core.dash)] : [])];
                  }),
                  // A finger's width to press on.
                  { id: "reach-press", type: "line" as const, source: "reaches", paint: { "line-color": card, "line-width": 26, "line-opacity": 0 } },
                ]
              : []),
            // Level, not bent along the water: a trout stream turns too sharply for lettering to follow.
            {
              id: "stream-names",
              type: "symbol",
              source: "osm",
              "source-layer": "waterway",
              minzoom: 9.5,
              filter: ["has", "name"],
              layout: { "symbol-placement": "line", "symbol-spacing": 130, "text-rotation-alignment": "viewport", "text-max-angle": 360, "text-field": ["get", "name"], "text-font": ["Archivo Medium"], "text-size": 13.5, "text-letter-spacing": 0.03, "text-max-width": 9 },
              paint: { "text-color": marine, "text-halo-color": card, "text-halo-width": 1.8 },
            },
            {
              id: "road-names",
              type: "symbol",
              source: "osm",
              "source-layer": "transportation_name",
              minzoom: 11,
              filter: ["all", ["!", HIGHWAY], ["any", ["has", "name"], ["has", "ref"]]],
              layout: { "symbol-placement": "line", "symbol-spacing": 190, "text-max-angle": 75, "text-field": ROAD_NAME, "text-font": ["Archivo Medium"], "text-size": ["interpolate", ["linear"], ["zoom"], 11, 12, 15, 14] },
              paint: lettering,
            },
            {
              id: "highway-numbers",
              type: "symbol",
              source: "osm",
              "source-layer": "transportation_name",
              minzoom: 6,
              filter: ["all", HIGHWAY, ["has", "ref"]],
              layout: { "symbol-placement": "line", "symbol-spacing": 160, "text-rotation-alignment": "viewport", "text-field": NUMBER, "text-font": ["Archivo Bold"], "text-size": 13 },
              paint: { ...lettering, "text-halo-width": 2.4 },
            },
            {
              id: "reach-names",
              type: "symbol",
              source: "reach-names",
              filter: ["any", ["!", ["get", "short"]], [">=", ["zoom"], 13]],
              layout: { "text-field": ["get", "label"], "text-font": ["Archivo Bold"], "text-size": 15, "text-variable-anchor": ["left", "right", "top", "bottom"], "text-radial-offset": 0.8, "text-justify": "auto" },
              paint: { ...lettering, "text-halo-width": 2.4 },
            },
            { id: "town-dots", type: "circle", source: "towns", filter: [">=", ["get", "pop"], ["step", ["zoom"], 8000, 8.5, 1500, 10, 0]], paint: { "circle-radius": 3.2, "circle-color": card, "circle-stroke-color": ink, "circle-stroke-width": 1.6 } },
            {
              id: "town-names",
              type: "symbol",
              source: "towns",
              filter: [">=", ["get", "pop"], ["step", ["zoom"], 8000, 8.5, 1500, 10, 0]],
              layout: {
                "text-field": ["get", "name"],
                "text-font": ["Archivo Medium"],
                "text-size": 15,
                "text-variable-anchor": ["left", "right", "top", "bottom"],
                "text-radial-offset": 0.55,
                "text-justify": "auto",
                "symbol-sort-key": ["-", 0, ["get", "pop"]],
              },
              paint: lettering,
            },
            {
              id: "marks",
              type: "circle",
              source: "marks",
              paint: {
                "circle-radius": ["match", ["get", "kind"], "dot", 9, "mouth", 6.5, 5.5],
                "circle-color": ["match", ["get", "kind"], "dot", region, "mouth", ink, card],
                "circle-stroke-color": ["match", ["get", "kind"], "source", ink, card],
                "circle-stroke-width": ["match", ["get", "kind"], "dot", 3.5, 2.5],
              },
            },
            {
              id: "mark-names",
              type: "symbol",
              source: "marks",
              filter: ["!=", ["get", "kind"], "dot"],
              layout: { "text-field": ["get", "label"], "text-font": ["Archivo Bold"], "text-size": 14, "text-letter-spacing": 0.08, "text-variable-anchor": ["left", "right", "top", "bottom"], "text-radial-offset": 0.85, "text-justify": "auto" },
              paint: lettering,
            },
          ],
        },
      });
    } catch {
      // No WebGL, or it is switched off.
      latest.current.onFail();
      return;
    }
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-left");
    map.addControl(new maplibregl.FullscreenControl(), "top-left");
    map.addControl(new maplibregl.ScaleControl({ unit: "imperial" }), "bottom-left");
    if (reaches.length) {
      map.on("click", "reach-press", (e) => {
        const reach = reaches[Number(e.features?.[0]?.properties?.i)];
        if (!reach) return;
        const card = document.createElement("div");
        const line = (tag: string, text: string, className: string) => {
          const el = document.createElement(tag);
          el.textContent = text;
          el.className = className;
          card.append(el);
        };
        card.className = "space-y-1 overflow-y-auto pr-6 text-sm";
        // Half the map less the card's own edges, so it fits above or below any point.
        card.style.maxHeight = `${Math.max(190, map.getContainer().clientHeight / 2 - 50)}px`;
        line("p", `${reach.n}. ${reach.type}: ${reach.name}`, "font-semibold");
        line("p", reach.today, "font-medium");
        // A phone's map has no room for the whole rule.
        for (const t of map.getContainer().clientWidth < 640 ? ["The full rule is in the list under the map."] : reach.details) line("p", t, "text-xs");
        const popup = new maplibregl.Popup({ maxWidth: "300px" }).setLngLat(e.lngLat).setDOMContent(card).addTo(map);
        // Slide the map until the whole card is on it.
        const [frame, at] = [map.getContainer().getBoundingClientRect(), popup.getElement().getBoundingClientRect()];
        const past = (start: number, end: number, from: number, to: number) => (start < from + 8 ? start - from - 8 : end > to - 8 ? end - to + 8 : 0);
        const by: [number, number] = [past(at.left, at.right, frame.left, frame.right), past(at.top, at.bottom, frame.top, frame.bottom)];
        if (by[0] || by[1]) map.panBy(by, { duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 250 });
      });
      map.on("mouseenter", "reach-press", () => void (map.getCanvas().style.cursor = "pointer"));
      map.on("mouseleave", "reach-press", () => void (map.getCanvas().style.cursor = ""));
    }
    // The first full drawing, or six seconds of a slow tile server, whichever comes first: a part-drawn map beats a still that ignores you.
    let shown = false;
    const show = () => {
      if (shown) return;
      shown = true;
      // On a phone the open credits cover a quarter of the map; they stay one tap away.
      if (map.getContainer().clientWidth < 640) {
        const credits = map.getContainer().querySelector(".maplibregl-ctrl-attrib");
        credits?.classList.remove("maplibregl-compact-show");
        credits?.removeAttribute("open");
      }
      latest.current.onReady();
      map.getCanvas().focus({ preventScroll: true });
    };
    map.once("idle", show);
    const wait = window.setTimeout(show, 6000);
    return () => {
      window.clearTimeout(wait);
      map.remove();
    };
    // Opened fresh each time; a river's page never changes its river.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={box} data-slot="river-map-live" className={cn("absolute inset-0 [&_.maplibregl-popup-content]:bg-card [&_.maplibregl-popup-content]:text-card-foreground [&_.maplibregl-popup-close-button]:size-8 [&_.maplibregl-popup-close-button]:text-xl [&_.maplibregl-ctrl-attrib]:text-xs [&_.maplibregl-ctrl-scale]:text-xs", className)} />;
}

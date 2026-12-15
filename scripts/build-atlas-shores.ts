/**
 * Build the far shores for the statewide river map (/rivers/map).
 *
 *   pnpm exec tsx scripts/build-atlas-shores.ts
 *
 * The river map draws Michigan from `src/data/river-maps.json`. Around it this
 * script adds the land across the water (Wisconsin, Minnesota, Illinois,
 * Indiana, Ohio and the other states near the lakes, plus Ontario and Quebec)
 * so the map can paint the Great Lakes as water without painting a
 * neighboring state as lake. It also returns Isle Royale, which the river
 * plates leave out, and the label points for the lakes and the neighbors.
 *
 * Sources, all public domain:
 *   - US states: Census Bureau cartographic boundaries (1:500,000,
 *     shoreline-clipped) from TIGERweb, the same layer the Michigan outline
 *     comes from, so the land borders with Michigan meet exactly.
 *   - Canadian provinces: Natural Earth 1:10m admin-1 boundaries with the
 *     lakes cut out (naturalearthdata.com).
 *   - The connecting channels: the Census outline runs Michigan out to the
 *     international boundary in the St. Marys, St. Clair and Detroit rivers,
 *     so those rivers are drawn over it as water from USGS NHD small-scale
 *     river areas (and, for the lakes of the lower St. Marys, waterbodies).
 *
 * Everything is put into the river plates' own frame: the same projection
 * (equirectangular at 45°N) fitted the same way to the same Michigan outline,
 * which the script checks against `river-maps.json` before writing anything.
 * Land is clipped to a window a little larger than any view of the map can
 * show, keeping outer rings only (inland lakes are land here, as they are in
 * the Michigan outline).
 */
import { readFileSync, writeFileSync } from "node:fs";

type Pt = [number, number];
type Box = [number, number, number, number];

const OUT = "src/data/atlas-shores.json";
const STATE_URL = "https://tigerweb.geo.census.gov/arcgis/rest/services/Generalized_ACS2024/State_County/MapServer/7/query";
const NHD_URL = "https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer";
const NE_URL = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces_lakes.geojson";
const UA = "river-map-build";

/** States and provinces whose land can come into any view of the map. */
const STATES = ["WI", "MN", "IA", "IL", "IN", "OH", "MO", "PA", "NY", "WV", "KY", "VA", "MD", "DE", "DC", "NJ", "CT", "MA", "VT", "ND", "SD", "NE", "KS"];
const PROVINCES = ["CA-ON", "CA-QC", "CA-MB"];
/** Shores inside this box, the ones a reader zooms in on around Michigan, keep fine detail; land farther out is drawn coarser. */
const NEAR: Box = [-40, -45, 150, 135];

/**
 * Where land is kept, in map units (Michigan is 0 to 100 wide, 0 to 103 tall):
 * wide enough that the whole-state view of the widest desktop plate (1190 by
 * 544 pixels, 270 units across) and the tallest phone plate sit inside it.
 * The map keeps the view inside it where it can and fades it into the plate's
 * paper over its last 24 units otherwise.
 */
const CLIP: Box = [-112, -75, 214, 170];
const TOLERANCE = { near: 0.06, far: 0.2, channel: 0.012 };

/** The connecting rivers, from NHD: river areas (layer 7) and, for the St. Marys' lower lakes, large waterbodies (layer 10). */
const CHANNELS: { name: string; layer: number; box: [number, number, number, number]; where: string; minArea: number }[] = [
  { name: "upper St. Marys River", layer: 7, box: [-84.75, 46.3, -84.3, 46.6], where: "1=1", minArea: 0.1 },
  { name: "lower St. Marys River", layer: 10, box: [-84.45, 45.95, -83.75, 46.42], where: "AREASQKM > 50 AND AREASQKM < 5000", minArea: 0.1 },
  { name: "St. Clair River", layer: 7, box: [-82.75, 42.45, -82.38, 43.05], where: "1=1", minArea: 0.1 },
  { name: "Detroit River", layer: 7, box: [-83.3, 41.95, -82.85, 42.4], where: "1=1", minArea: 0.1 },
];

interface Feature {
  properties: Record<string, unknown>;
  geometry: { type: string; coordinates: unknown } | null;
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url.slice(0, 120)}`);
  return (await res.json()) as T;
}

async function nhdAreas(c: (typeof CHANNELS)[number]): Promise<Feature[]> {
  const params = new URLSearchParams({
    f: "geojson",
    outSR: "4326",
    inSR: "4326",
    where: c.where,
    geometry: c.box.join(","),
    geometryType: "esriGeometryEnvelope",
    outFields: "FTYPE",
  });
  const features = (await getJson<{ features: Feature[] }>(`${NHD_URL}/${c.layer}/query?${params}`)).features;
  // River areas only: the locks and canals at the Soo are not the river.
  return c.layer === 7 ? features.filter((f) => /StreamRiver|^460$/.test(String(f.properties.FTYPE))) : features;
}

/** Every ring of a Polygon or MultiPolygon, holes included (islands in a channel). */
function allRings(g: Feature["geometry"]): Pt[][] {
  if (!g) return [];
  if (g.type === "Polygon") return g.coordinates as Pt[][];
  if (g.type === "MultiPolygon") return (g.coordinates as Pt[][][]).flat();
  return [];
}

async function states(where: string): Promise<Feature[]> {
  const params = new URLSearchParams({ f: "geojson", outSR: "4326", where, outFields: "STUSAB,NAME" });
  return (await getJson<{ features: Feature[] }>(`${STATE_URL}?${params}`)).features;
}

/** Outer rings of a Polygon or MultiPolygon. */
function outerRings(g: Feature["geometry"]): Pt[][] {
  if (!g) return [];
  if (g.type === "Polygon") return [(g.coordinates as Pt[][])[0]];
  if (g.type === "MultiPolygon") return (g.coordinates as Pt[][][]).map((p) => p[0]);
  return [];
}

// The river plates' projection: equirectangular scaled for Michigan's latitude.
const COS = Math.cos((45 * Math.PI) / 180);
const raw = ([lon, lat]: Pt): Pt => [lon * COS, -lat];

function ringArea(r: Pt[]): number {
  let a = 0;
  for (let i = 0; i < r.length; i++) {
    const [x1, y1] = r[i];
    const [x2, y2] = r[(i + 1) % r.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a / 2);
}

function perpDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len)) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

/** Douglas-Peucker, iterative so long shores do not overflow the stack; the tolerance may vary with place. */
function simplify(pts: Pt[], tol: number | ((p: Pt) => number)): Pt[] {
  const tolAt = typeof tol === "number" ? () => tol : tol;
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let worst = -1;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = perpDist(pts[i], pts[a], pts[b]);
      if (d > worst) [worst, at] = [d, i];
    }
    if (at >= 0 && worst > tolAt(pts[at])) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/** Sutherland-Hodgman against an axis-aligned box: a closed ring stays a closed ring (cut edges run along the box). */
function clipRing(ring: Pt[], [x0, y0, x1, y1]: Box): Pt[] {
  const edges: { inside: (p: Pt) => boolean; cut: (a: Pt, b: Pt) => Pt }[] = [
    { inside: (p) => p[0] >= x0, cut: (a, b) => [x0, a[1] + ((b[1] - a[1]) * (x0 - a[0])) / (b[0] - a[0])] },
    { inside: (p) => p[0] <= x1, cut: (a, b) => [x1, a[1] + ((b[1] - a[1]) * (x1 - a[0])) / (b[0] - a[0])] },
    { inside: (p) => p[1] >= y0, cut: (a, b) => [a[0] + ((b[0] - a[0]) * (y0 - a[1])) / (b[1] - a[1]), y0] },
    { inside: (p) => p[1] <= y1, cut: (a, b) => [a[0] + ((b[0] - a[0]) * (y1 - a[1])) / (b[1] - a[1]), y1] },
  ];
  let out = ring;
  for (const e of edges) {
    if (!out.length) break;
    const input = out;
    out = [];
    for (let i = 0; i < input.length; i++) {
      const cur = input[i];
      const prev = input[(i + input.length - 1) % input.length];
      if (e.inside(cur)) {
        if (!e.inside(prev)) out.push(e.cut(prev, cur));
        out.push(cur);
      } else if (e.inside(prev)) {
        out.push(e.cut(prev, cur));
      }
    }
  }
  return out;
}

const fmt = (p: Pt) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`;
const toPath = (rings: Pt[][]) => rings.map((r) => `M${r.map(fmt).join("L")}Z`).join("");

async function main() {
  const plates = JSON.parse(readFileSync("src/data/river-maps.json", "utf8")) as { width: number; height: number; kmPerUnit: number; outline: string };

  // Michigan, fitted exactly as scripts/build-river-maps.ts fits it.
  const [mi] = await states("STUSAB='MI'");
  const miRings = (mi.geometry!.coordinates as Pt[][][]).map((p) => p[0].map(raw)).filter((r) => ringArea(r) > 0.004);
  const isIsleRoyale = (r: Pt[]) => Math.min(...r.map((p) => -p[1])) > 47.7 && Math.max(...r.map((p) => p[0] / COS)) < -88;
  const mainland = miRings.filter((r) => !isIsleRoyale(r));
  const xs = mainland.flat().map((p) => p[0]);
  const ys = mainland.flat().map((p) => p[1]);
  const [minX, minY] = [Math.min(...xs), Math.min(...ys)];
  const k = 100 / (Math.max(...xs) - minX);
  const fit = (p: Pt): Pt => [(p[0] - minX) * k, (p[1] - minY) * k];
  const at = (lon: number, lat: number): Pt => fit(raw([lon, lat])).map((n) => Number(n.toFixed(2))) as Pt;

  // The frame must be the plates' frame, or every shore lands in the wrong place.
  const height = Math.ceil((Math.max(...ys) - minY) * k);
  const kmPerUnit = Number((111.2 / k).toFixed(4));
  const firstPlate = plates.outline.match(/^M(-?[\d.]+) (-?[\d.]+)/)!.slice(1).map(Number);
  const firstHere = mainland.map((r) => fit(r[0]));
  const closest = Math.min(...firstHere.map((p) => Math.hypot(p[0] - firstPlate[0], p[1] - firstPlate[1])));
  if (height !== plates.height || kmPerUnit !== plates.kmPerUnit || closest > 0.02) {
    throw new Error(`Frame mismatch: height ${height} vs ${plates.height}, km/unit ${kmPerUnit} vs ${plates.kmPerUnit}, first point off by ${closest.toFixed(3)}`);
  }
  console.log(`frame matches river-maps.json (height ${height}, ${kmPerUnit} km per unit)`);

  const landTol = ([x, y]: Pt) => (x >= NEAR[0] && x <= NEAR[2] && y >= NEAR[1] && y <= NEAR[3] ? TOLERANCE.near : TOLERANCE.far);
  const shape = (rings: Pt[][], minArea: number, tol: number | ((p: Pt) => number)): Pt[][] =>
    rings
      .map((r) => clipRing(r.map(fit), CLIP))
      .filter((r) => r.length > 2 && ringArea(r) > minArea)
      .map((r) => simplify([...r, r[0]], tol).slice(0, -1))
      .filter((r) => r.length > 2);

  const isleRoyale = shape(miRings.filter(isIsleRoyale), 0, TOLERANCE.near);

  const land: { name: string; d: string }[] = [];
  const neighbors = await states(`STUSAB IN (${STATES.map((s) => `'${s}'`).join(",")})`);
  for (const f of neighbors) {
    const rings = shape(outerRings(f.geometry).map((r) => r.map(raw)), 0.02, landTol);
    if (rings.length) land.push({ name: String(f.properties.NAME), d: toPath(rings) });
  }

  console.log("fetching Natural Earth admin-1 (about 40 MB)…");
  const ne = await getJson<{ features: Feature[] }>(NE_URL);
  for (const f of ne.features.filter((f) => PROVINCES.includes(String(f.properties.iso_3166_2)))) {
    const rings = shape(outerRings(f.geometry).map((r) => r.map(raw)), 0.02, landTol);
    if (rings.length) land.push({ name: String(f.properties.name).normalize("NFC"), d: toPath(rings) });
  }
  land.sort((a, b) => a.name.localeCompare(b.name));

  // Rings of a channel's polygons keep their holes (Sugar and Neebish islands), drawn even-odd.
  const channels: string[] = [];
  for (const c of CHANNELS) {
    const features = await nhdAreas(c);
    const rings = features.flatMap((f) => {
      const all = allRings(f.geometry).map((r) => r.map(raw));
      // Measure each polygon by its outer ring, then keep its islands with it.
      return ringArea(all[0].map(fit)) > c.minArea ? shape(all, 0.002, TOLERANCE.channel) : [];
    });
    console.log(`${c.name}: ${features.length} areas, ${rings.length} rings kept`);
    if (!rings.length) throw new Error(`No water areas for the ${c.name}; the NHD service may be down.`);
    channels.push(toPath(rings));
  }

  const out = {
    source:
      "US Census Bureau cartographic boundaries (1:500,000) for the neighboring states and Isle Royale; Natural Earth 1:10m admin-1 boundaries for the Canadian provinces; USGS National Hydrography Dataset (small scale) for the St. Marys, St. Clair and Detroit rivers. All public domain.",
    builtAt: new Date().toISOString(),
    /** Land is kept inside this box; the map fades it into the paper over its last 24 units. */
    clip: CLIP,
    isleRoyale: toPath(isleRoyale),
    /** Isle Royale's bounds, so the whole-state view can take in all of Michigan. */
    isleBox: (() => {
      const pts = isleRoyale.flat();
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map((n) => Number(n.toFixed(2)));
    })(),
    /** Even-odd: holes are islands. */
    channels: channels.join(""),
    land,
    labels: {
      // Set where each lake is open on the map, along its long axis.
      lakes: [
        { name: "Lake Superior", at: at(-86.4, 47.11), rotate: 0 },
        { name: "Lake Michigan", at: at(-87.1, 43.55), rotate: -90 },
        { name: "Lake Huron", at: at(-82.25, 44.75), rotate: -90 },
        { name: "Lake Erie", at: at(-81.35, 42.2), rotate: -17 },
        { name: "Georgian Bay", at: at(-80.75, 45.3), rotate: -50, minor: true },
        { name: "Green Bay", at: at(-87.72, 44.92), rotate: -55, minor: true },
        { name: "Lake St. Clair", at: at(-82.68, 42.42), rotate: 0, minor: true },
      ],
      lands: [
        { name: "Wisconsin", at: at(-89.75, 44.55) },
        // Inland of Duluth, so the name stays on land.
        { name: "Minnesota", at: at(-93.4, 47.1) },
        { name: "Illinois", at: at(-88.75, 41.55) },
        { name: "Indiana", at: at(-86.15, 40.95) },
        { name: "Ohio", at: at(-83.0, 40.85) },
        { name: "Ontario", at: at(-80.95, 43.35) },
      ],
    },
  };
  writeFileSync(OUT, `${JSON.stringify(out)}\n`);
  const size = (JSON.stringify(out).length / 1024).toFixed(1);
  for (const l of land) console.log(`  ${l.name.padEnd(16)} ${(l.d.length / 1024).toFixed(1)} KB`);
  console.log(`wrote ${OUT}: ${land.map((l) => l.name).join(", ")}, Isle Royale (${isleRoyale.length} ring), ${size} KB`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

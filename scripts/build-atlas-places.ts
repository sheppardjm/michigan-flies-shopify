/**
 * Build the towns and county lines for the statewide river map.
 *
 *   pnpm exec tsx scripts/build-atlas-places.ts
 *
 * The river plates carry only the towns beside our rivers, so a reader who
 * zoomed in anywhere else found bare hatch. This writes every Michigan city,
 * village and census-designated place with its 2020 count, and the lines
 * between counties with points to set each county's name at, to
 * `src/data/atlas-places.json`.
 *
 * Source, public domain: Census Bureau TIGERweb (2020 census places; 1:500,000
 * county boundaries).
 *
 * Everything is put into the river plates' frame from `river-maps.json`. The
 * towns the plates already carry must land where the plates put them (nearly
 * all: the Census revises a few), or nothing is written.
 */
import { readFileSync, writeFileSync } from "node:fs";

type Pt = [number, number];

const OUT = "src/data/atlas-places.json";
const TIGER = "https://tigerweb.geo.census.gov/arcgis/rest/services";
/** Incorporated places, and census-designated places, in the Census 2020 layers. */
const PLACE_LAYERS = [25, 26];
const COUNTIES = `${TIGER}/Generalized_ACS2024/State_County/MapServer/11/query`;
const UA = "river-map-build";
/** Map units a county line may stray when simplified; about 125 m. */
const TOLERANCE = 0.02;
/** Spacing of the points a county's name may be set at, in map units: close enough that a zoomed-in view holds one. */
const NAME_GRID = 1.8;

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url.slice(0, 120)}`);
  const json = (await res.json()) as T & { error?: { message: string } };
  if (json.error) throw new Error(json.error.message);
  return json;
}

const plates = JSON.parse(readFileSync("src/data/river-maps.json", "utf8")) as {
  kmPerUnit: number;
  origin: { lat: number; lon: number };
  rivers: Record<string, { towns?: { name: string; p: Pt; pop: number }[] }>;
};

const COS = Math.cos((45 * Math.PI) / 180);
const round = (n: number, d = 2) => Number(n.toFixed(d));

function perpDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len)) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

function simplify(pts: Pt[]): Pt[] {
  if (pts.length < 3) return pts;
  let worst = 0;
  let at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = perpDist(pts[i], pts[0], pts[pts.length - 1]);
    if (d > worst) [worst, at] = [d, i];
  }
  if (worst <= TOLERANCE) return [pts[0], pts[pts.length - 1]];
  return [...simplify(pts.slice(0, at + 1)).slice(0, -1), ...simplify(pts.slice(at))];
}

function inside([x, y]: Pt, ring: Pt[]): boolean {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

const edgeDist = (p: Pt, ring: Pt[]) => ring.reduce((m, a, i) => Math.min(m, perpDist(p, a, ring[(i + 1) % ring.length])), Infinity);

function ringArea(r: Pt[]): number {
  return Math.abs(r.reduce((a, [x1, y1], i) => a + x1 * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * y1, 0) / 2);
}

/** Chain the segments two counties share into lines, breaking where three counties meet. */
function sharedLines(rings: Pt[][]): Pt[][] {
  const key = (p: Pt) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`;
  const at = new Map<string, Pt>();
  const count = new Map<string, number>();
  for (const ring of rings) {
    for (let i = 0; i < ring.length - 1; i++) {
      const [a, b] = [key(ring[i]), key(ring[i + 1])];
      if (a === b) continue;
      at.set(a, ring[i]).set(b, ring[i + 1]);
      const seg = a < b ? `${a}|${b}` : `${b}|${a}`;
      count.set(seg, (count.get(seg) ?? 0) + 1);
    }
  }
  const next = new Map<string, Set<string>>();
  const link = (a: string, b: string) => next.set(a, (next.get(a) ?? new Set()).add(b));
  for (const [seg, n] of count) {
    if (n < 2) continue;
    const [a, b] = seg.split("|");
    link(a, b);
    link(b, a);
  }
  const lines: Pt[][] = [];
  const walk = (start: string) => {
    while (next.get(start)?.size) {
      const line = [start];
      let cur = start;
      do {
        const to = [...next.get(cur)!][0];
        next.get(cur)!.delete(to);
        next.get(to)!.delete(cur);
        line.push(to);
        cur = to;
      } while (next.get(cur)!.size === 1);
      lines.push(line.map((k) => at.get(k)!));
    }
  };
  for (const [k, s] of next) if (s.size !== 2 && s.size > 0) walk(k);
  for (const k of next.keys()) walk(k);
  return lines;
}

async function main() {
  // 111.2 km to a degree, as scripts/build-river-maps.ts has it.
  const scale = 111.2 / plates.kmPerUnit;
  const project = ([lon, lat]: Pt): Pt => [(lon - plates.origin.lon) * COS * scale, (plates.origin.lat - lat) * scale];

  type Place = { attributes: { BASENAME: string; POP100: number | null; INTPTLAT: string; INTPTLON: string } };
  type County = { properties: { BASENAME?: string; NAME: string }; geometry: { type: string; coordinates: unknown } };
  const [layers, counties] = await Promise.all([
    Promise.all(
      PLACE_LAYERS.map((l) =>
        getJson<{ features: Place[]; exceededTransferLimit?: boolean }>(
          `${TIGER}/TIGERweb/Places_CouSub_ConCity_SubMCD/MapServer/${l}/query?${new URLSearchParams({ f: "json", where: "STATE = '26'", outFields: "BASENAME,POP100,INTPTLAT,INTPTLON", returnGeometry: "false", resultRecordCount: "2000" })}`,
        ),
      ),
    ),
    getJson<{ features: County[] }>(`${COUNTIES}?${new URLSearchParams({ f: "geojson", outSR: "4326", where: "STATE = '26'", outFields: "BASENAME,NAME" })}`),
  ]);
  if (layers.some((l) => l.exceededTransferLimit)) throw new Error("Census places came back cut short");

  const towns = layers
    .flatMap((l) => l.features)
    .map(({ attributes: a }) => ({ name: a.BASENAME, p: project([Number(a.INTPTLON), Number(a.INTPTLAT)]).map((n) => round(n)) as Pt, pop: a.POP100 ?? 0 }))
    .sort((a, b) => b.pop - a.pop || a.name.localeCompare(b.name));
  if (towns.length < 700) throw new Error(`Only ${towns.length} places came back; expected about 745`);
  if (counties.features.length !== 83) throw new Error(`${counties.features.length} counties came back; Michigan has 83`);

  // The frame check: the plates' own towns must land where the plates have them. The Census moves a few places' center
  // points between visits (Ishpeming by 1.2 km in 2026), so nearly all must match, not every one.
  const known = new Map(Object.values(plates.rivers).flatMap((r) => r.towns ?? []).map((t) => [`${t.name}|${t.p.join()}`, t]));
  const matched = [...known.values()].filter((t) => towns.some((x) => x.name === t.name && Math.hypot(x.p[0] - t.p[0], x.p[1] - t.p[1]) < 0.02)).length;
  if (matched < known.size * 0.95) throw new Error(`Only ${matched} of the plates' ${known.size} towns land where the plates have them`);

  const outer = counties.features.map((f) => ({
    name: (f.properties.BASENAME ?? f.properties.NAME).replace(/ County$/, ""),
    rings: (f.geometry.type === "Polygon" ? [(f.geometry.coordinates as Pt[][])[0]] : (f.geometry.coordinates as Pt[][][]).map((p) => p[0])).map((r) => r.map(project)),
  }));
  const lines = sharedLines(outer.flatMap((c) => c.rings)).map(simplify);

  // A county's name goes at the roomiest point of its mainland, or, zoomed in past that, at whichever other point is in view.
  const names = outer
    .map(({ name, rings }) => {
      const ring = rings.reduce((a, b) => (ringArea(b) > ringArea(a) ? b : a));
      const xs = ring.map((p) => p[0]);
      const ys = ring.map((p) => p[1]);
      const pts: { p: Pt; room: number }[] = [];
      for (let x = Math.min(...xs) + NAME_GRID / 2; x < Math.max(...xs); x += NAME_GRID)
        for (let y = Math.min(...ys) + NAME_GRID / 2; y < Math.max(...ys); y += NAME_GRID) if (inside([x, y], ring)) pts.push({ p: [round(x, 1), round(y, 1)], room: edgeDist([x, y], ring) });
      if (!pts.length) throw new Error(`No room for ${name} County's name`);
      return { name: `${name} County`, at: pts.sort((a, b) => b.room - a.room).map((q) => q.p) };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const out = {
    source: "US Census Bureau TIGERweb: 2020 census places and populations, and 1:500k county boundaries. Public domain.",
    builtAt: new Date().toISOString().slice(0, 10),
    towns,
    counties: { lines: lines.map((l) => `M${l.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join("L")}`).join(""), names },
  };
  writeFileSync(OUT, `${JSON.stringify(out)}\n`);
  console.log(`wrote ${OUT}: ${towns.length} towns (${matched} of the plates' ${known.size} match), ${lines.length} county lines, ${(JSON.stringify(out).length / 1024).toFixed(0)} KB`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

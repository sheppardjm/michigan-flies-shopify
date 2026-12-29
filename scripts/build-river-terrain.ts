/**
 * Build the terrain photographs behind the river and lake maps.
 *
 *   pnpm exec tsx scripts/build-river-terrain.ts [river or lake ids] [--force] [--cards | --plates]
 *
 * For the cards on /rivers, one 640 by 400 WebP per river in
 * `public/photos/terrain/`. For the plate on a river's own page, two AVIFs in
 * `public/photos/terrain/plates/`: `<id>.avif` for wide screens and
 * `<id>-phone.avif`. Each is framed exactly as its map (`plateWindow` with
 * CARD_FRAME, WIDE_FRAME or PROFILE_FRAME), so the river line the page draws
 * over it lands on its own valley. A lake's page gets the same pair, in
 * `public/photos/terrain/lakes/`, framed with the LAKE frames; its card has
 * none. Files already built are skipped unless the water is named or forced.
 *
 * Each is a satellite and aerial photograph lightened toward the site's paper,
 * with its hills brought out by shading (Michigan is flat: relief is
 * exaggerated) and every lake painted in one lake blue. The photographs stop
 * in ragged blocks a few miles off the Great Lakes shore, so open water is
 * painted from the shoreline the plates use.
 *
 * Sources, all public domain: USGS/USDA National Map orthoimagery, USGS 3DEP
 * elevation, and Census Bureau TIGERweb areal hydrography.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { LAKE_PHONE_FRAME, LAKE_WIDE_FRAME } from "../src/lib/lake-map";
import { CARD_FRAME, PROFILE_FRAME, WIDE_FRAME, plateToLatLon, plateWindow, type PlateFrame, type PlateWindow } from "../src/lib/river-plate";

/** The little of sharp used here. It is Next's own copy: the site has no direct dependency on it, so no types either. */
interface Img {
  ensureAlpha(): Img;
  resize(w: number, h: number, o: { fit: "fill" }): Img;
  extractChannel(n: number): Img;
  raw(o: { depth: "float" }): Img;
  png(): Img;
  extract(o: { left: number; top: number; width: number; height: number }): Img;
  webp(o: { quality: number; effort: number }): Img;
  avif(o: { quality: number; effort: number }): Img;
  toBuffer(): Promise<Buffer>;
  toFile(file: string): Promise<{ size: number }>;
}
const sharp = createRequire(createRequire(import.meta.url).resolve("next/package.json"))("sharp") as (input: Buffer, o?: { raw: { width: number; height: number; channels: number } }) => Img;

const OUT = "public/photos/terrain";
const CACHE = path.join(tmpdir(), "michigan-flies-terrain");
const UA = "river-map-build";
const CARD = { w: 640, h: 400 };
const WIDE = { w: 1280, h: Math.round(1280 / WIDE_FRAME.aspect) };
const PHONE = { w: 800, h: 600 };
const AT_ONCE = 5;

const IMAGERY = "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export";
const ELEVATION = "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage";
const WATER = "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Hydro/MapServer/export";

/** Lake water; ground no photograph covers (Ontario); and the site's paper, which the photograph is lightened toward. */
const LAKE = [139, 180, 200];
const BARE = [176, 186, 160];
const PAPER = [246, 247, 240];

const maps = JSON.parse(readFileSync("src/data/river-maps.json", "utf8")) as {
  kmPerUnit: number;
  origin: { lat: number; lon: number };
  outline: string;
  rivers: Record<string, { box: [number, number, number, number]; photoBox?: [number, number, number, number] }>;
};
const lakes = (JSON.parse(readFileSync("src/data/lake-maps.json", "utf8")) as { lakes: Record<string, { box: [number, number, number, number] }> }).lakes;
const shores = JSON.parse(readFileSync("src/data/atlas-shores.json", "utf8")) as { land: { d: string }[]; isleRoyale: string };

async function download(url: string, params: Record<string, string>, file: string): Promise<Buffer> {
  if (existsSync(file)) return readFileSync(file);
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(`${url}?${new URLSearchParams({ f: "image", bboxSR: "4326", imageSR: "4326", ...params })}`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(40_000) });
      if (!res.ok || !res.headers.get("content-type")?.startsWith("image/")) throw new Error(`${res.status} ${res.headers.get("content-type")}`);
      const body = Buffer.from(await res.arrayBuffer());
      writeFileSync(file, body);
      return body;
    } catch (e) {
      if (attempt === 4) throw new Error(`${path.basename(file)}: ${(e as Error).message}`);
      await new Promise((r) => setTimeout(r, attempt * 2000));
    }
  }
}

/** One channel of an image, stretched to the card: 0 to 1 for a mask, meters for elevation. */
async function channel(image: Buffer, which: number, W: number, H: number): Promise<Float32Array> {
  const data = await sharp(image).ensureAlpha().resize(W, H, { fit: "fill" }).extractChannel(which).raw({ depth: "float" }).toBuffer();
  return new Float32Array(data.buffer, data.byteOffset, W * H);
}

/**
 * Where the plates have land, as coverage from 0 to 1. `slack` (map units)
 * widens it past the plates' shoreline, which is drawn for the whole state:
 * close in, the Census water's finer edge is the shore.
 */
async function landMask(v: PlateWindow, W: number, H: number, slack: number): Promise<Float32Array> {
  const d = [maps.outline, shores.isleRoyale, ...shores.land.map((l) => l.d)].map((p) => `<path d="${p}"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${v.x} ${v.y} ${v.w} ${v.h}"><g fill="#fff" stroke="#fff" stroke-width="${slack}">${d}</g></svg>`;
  return (await channel(await sharp(Buffer.from(svg)).png().toBuffer(), 3, W, H)).map((a) => a / 255);
}

/** The finished ground for a window, `W` by `H`, as raw RGB. */
async function render(id: string, v: PlateWindow, W: number, H: number, close: boolean): Promise<Buffer> {
  const tag = close ? `${id}-near` : id;
  const nw = plateToLatLon([v.x, v.y], maps);
  const se = plateToLatLon([v.x + v.w, v.y + v.h], maps);
  // Asked for in the shape the window has in degrees, so the server does not widen it; stretched to the card afterward.
  const over = close ? 1.25 : 2;
  const size = `${Math.round(W * over)},${Math.round((W * over * (nw.lat - se.lat)) / (se.lon - nw.lon))}`;
  const frame = { bbox: [nw.lon, se.lat, se.lon, nw.lat].join(","), size };
  const [photo, dem, lakes, land] = await Promise.all([
    download(IMAGERY, { ...frame, format: "png32", transparent: "true" }, path.join(CACHE, `${tag}-photo.png`)),
    download(ELEVATION, { ...frame, size: size.split(",").map((n) => Math.round(Number(n) / 2)).join(","), format: "tiff", pixelType: "F32", interpolation: "RSP_BilinearInterpolation" }, path.join(CACHE, `${tag}-ground.tif`)),
    download(WATER, { ...frame, format: "png32", transparent: "true", layers: "show:1" }, path.join(CACHE, `${tag}-water.png`)),
    landMask(v, W, H, close ? 0.1 : 0),
  ]);
  const [r, g, b, a, water, ground] = await Promise.all([channel(photo, 0, W, H), channel(photo, 1, W, H), channel(photo, 2, W, H), channel(photo, 3, W, H), channel(lakes, 3, W, H), channel(dem, 0, W, H)]);
  const wettest = Math.max(1, water.reduce((m, n) => Math.max(m, n), 0));

  // Shading from the northwest, exaggerated until the ground's steeper tenth reads whatever the river's scale.
  const slope = new Float32Array(W * H);
  const steep: number[] = [];
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      const s = ground[i + 1] - ground[i - 1] + (ground[i + W] - ground[i - W]);
      if (Math.abs(s) > 1000 || land[i] < 0.99) continue;
      slope[i] = s;
      steep.push(Math.abs(s));
    }
  // Closer in, a pixel is less ground and climbs less of it.
  const least = close ? (9 * ((v.w * maps.kmPerUnit) / W)) / 0.108 : 9;
  const reach = Math.max(least, steep.sort((p, q) => p - q)[Math.floor(steep.length * 0.93)] ?? least);

  // The photograph's ragged edge carries a pale fringe a pixel or two wide, so ground counts as covered only clear of it.
  const blank = (i: number) => a[i] < 250 || (r[i] > 250 && g[i] > 250 && b[i] > 250);
  const fringe = close ? 9 : 2;
  // Some of the empty ground comes back solid white: a block of it, where a beach or a roof is a speck.
  const white = (x: number, y: number) => {
    const i = Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x));
    return r[i] > 250 && g[i] > 250 && b[i] > 250;
  };
  const whiteBlock = (x: number, y: number) => white(x, y) && [-6, -3, 3, 6].every((d) => white(x + d, y)) && [-6, -3, 3, 6].every((d) => white(x, y + d));
  const near = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (a[y * W + x] >= 250 && !whiteBlock(x, y)) continue;
      for (let v2 = Math.max(0, y - fringe); v2 <= Math.min(H - 1, y + fringe); v2++) for (let u = Math.max(0, x - fringe); u <= Math.min(W - 1, x + fringe); u++) near[v2 * W + u] = 1;
    }

  const out = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    const covered = !near[i] && !blank(i);
    const shade = Math.max(-1, Math.min(1, slope[i] / reach));
    const wet = Math.max(1 - land[i], Math.min(1, (water[i] / wettest) * 1.7));
    const px = covered ? [r[i], g[i], b[i]] : BARE;
    for (let c = 0; c < 3; c++) {
      // Lift the dark photograph, then lay it into the paper.
      let n = covered ? 255 * Math.pow(px[c] / 255, 0.7) : px[c];
      n = n * 0.86 + PAPER[c] * 0.14;
      n *= 1 + shade * (shade > 0 ? 0.2 : 0.3);
      out[i * 3 + c] = Math.max(0, Math.min(255, Math.round(n * (1 - wet) + LAKE[c] * wet)));
    }
  }
  return out;
}

async function buildCard(id: string): Promise<number> {
  const { w, h } = CARD;
  const ground = await render(id, plateWindow(maps.rivers[id].box, CARD_FRAME), w, h, false);
  return (await sharp(ground, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 62, effort: 6 }).toFile(cardFile(id))).size;
}

/** Both plates come out of one rendering of the window that holds the two of them, so a water is asked for once. */
async function buildPlates(tag: string, box: [number, number, number, number], [wideFrame, phoneFrame]: [PlateFrame, PlateFrame], files: string[]): Promise<number> {
  const wide = plateWindow(box, wideFrame);
  const phone = plateWindow(box, phoneFrame);
  const x = Math.min(wide.x, phone.x);
  const y = Math.min(wide.y, phone.y);
  const all = { x, y, w: Math.max(wide.x + wide.w, phone.x + phone.w) - x, h: Math.max(wide.y + wide.h, phone.y + phone.h) - y };
  const perUnit = WIDE.w / wide.w;
  const [w, h] = [Math.round(all.w * perUnit), Math.round(all.h * perUnit)];
  const ground = await render(tag, all, w, h, true);
  let bytes = 0;
  for (const [win, size, file] of [
    [wide, WIDE, files[0]],
    [phone, PHONE, files[1]],
  ] as const) {
    const left = Math.max(0, Math.round((win.x - x) * perUnit));
    const top = Math.max(0, Math.round((win.y - y) * perUnit));
    const cut = { left, top, width: Math.min(w - left, Math.round(win.w * perUnit)), height: Math.min(h - top, Math.round(win.h * perUnit)) };
    bytes += (await sharp(ground, { raw: { width: w, height: h, channels: 3 } }).extract(cut).resize(size.w, size.h, { fit: "fill" }).avif({ quality: 48, effort: 5 }).toFile(file)).size;
  }
  return bytes;
}

const cardFile = (id: string) => path.join(OUT, `${id}.webp`);
const plateFiles = (id: string) => [path.join(OUT, "plates", `${id}.avif`), path.join(OUT, "plates", `${id}-phone.avif`)];
const lakeFiles = (id: string) => [path.join(OUT, "lakes", `${id}.avif`), path.join(OUT, "lakes", `${id}-phone.avif`)];
const buildRiver = (id: string) => buildPlates(id, maps.rivers[id].box, [WIDE_FRAME, PROFILE_FRAME], plateFiles(id));
const buildLake = (id: string) => buildPlates(`lake-${id}`, lakes[id].box, [LAKE_WIDE_FRAME, LAKE_PHONE_FRAME], lakeFiles(id));

async function main() {
  const args = process.argv.slice(2);
  const named = args.filter((x) => !x.startsWith("--"));
  const unknown = named.filter((id) => !maps.rivers[id] && !lakes[id]);
  if (unknown.length) throw new Error(`No river or lake ${unknown.join(", ")} in river-maps.json or lake-maps.json`);
  mkdirSync(path.join(OUT, "plates"), { recursive: true });
  mkdirSync(path.join(OUT, "lakes"), { recursive: true });
  mkdirSync(CACHE, { recursive: true });
  const ids = named.length ? named.filter((id) => maps.rivers[id]) : Object.keys(maps.rivers);
  const lakeIds = named.length ? named.filter((id) => lakes[id]) : Object.keys(lakes);
  const again = named.length > 0 || args.includes("--force");
  const todo = [
    ...(args.includes("--plates") ? [] : ids.filter((id) => again || !existsSync(cardFile(id))).map((id) => ({ id, build: buildCard }))),
    ...(args.includes("--cards") ? [] : ids.filter((id) => again || !plateFiles(id).every((f) => existsSync(f))).map((id) => ({ id, build: buildRiver }))),
    ...(args.includes("--cards") ? [] : lakeIds.filter((id) => again || !lakeFiles(id).every((f) => existsSync(f))).map((id) => ({ id, build: buildLake }))),
  ];
  let bytes = 0;
  const failed: string[] = [];
  const queue = [...todo];
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        try {
          const size = await job.build(job.id);
          bytes += size;
        } catch (e) {
          failed.push(`${job.id} (${(e as Error).message})`);
        }
      }
    }),
  );
  console.log(`${todo.length - failed.length} of ${todo.length} built, ${(bytes / 1024 / Math.max(1, todo.length - failed.length)).toFixed(0)} KB each`);
  // A card and a plate built just now are framed to the line as it is, so an older frame kept for the last ones is done with.
  const reframed = args.includes("--cards") || args.includes("--plates") ? [] : ids.filter((id) => maps.rivers[id].photoBox && again && !failed.some((f) => f.startsWith(`${id} (`)));
  if (reframed.length) {
    for (const id of reframed) delete maps.rivers[id].photoBox;
    writeFileSync("src/data/river-maps.json", JSON.stringify(maps, null, 1) + "\n");
  }
  if (failed.length) throw new Error(`Run again for: ${failed.join("; ")}`);
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});

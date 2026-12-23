/**
 * Build the terrain photograph behind each river card's map (/rivers).
 *
 *   pnpm exec tsx scripts/build-river-terrain.ts [river ids] [--force]
 *
 * One 640 by 400 WebP per river in `public/photos/terrain/`, framed exactly as
 * the card's plate (`plateWindow` with CARD_FRAME), so the river line the page
 * draws over it lands on its own valley. Rivers already built are skipped
 * unless named or forced.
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
import { CARD_FRAME, plateToLatLon, plateWindow, type PlateWindow } from "../src/lib/river-plate";

/** The little of sharp used here. It is Next's own copy: the site has no direct dependency on it, so no types either. */
interface Img {
  ensureAlpha(): Img;
  resize(w: number, h: number, o: { fit: "fill" }): Img;
  extractChannel(n: number): Img;
  raw(o: { depth: "float" }): Img;
  png(): Img;
  webp(o: { quality: number; effort: number }): Img;
  toBuffer(): Promise<Buffer>;
  toFile(file: string): Promise<{ size: number }>;
}
const sharp = createRequire(createRequire(import.meta.url).resolve("next/package.json"))("sharp") as (input: Buffer, o?: { raw: { width: number; height: number; channels: number } }) => Img;

const OUT = "public/photos/terrain";
const CACHE = path.join(tmpdir(), "michigan-flies-terrain");
const UA = "river-map-build";
const [W, H] = [640, 400];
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
  rivers: Record<string, { box: [number, number, number, number] }>;
};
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
async function channel(image: Buffer, which: number): Promise<Float32Array> {
  const data = await sharp(image).ensureAlpha().resize(W, H, { fit: "fill" }).extractChannel(which).raw({ depth: "float" }).toBuffer();
  return new Float32Array(data.buffer, data.byteOffset, W * H);
}

/** Where the plates have land, as coverage from 0 to 1. */
async function landMask(v: PlateWindow): Promise<Float32Array> {
  const d = [maps.outline, shores.isleRoyale, ...shores.land.map((l) => l.d)].map((p) => `<path d="${p}"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${v.x} ${v.y} ${v.w} ${v.h}"><g fill="#fff">${d}</g></svg>`;
  return (await channel(await sharp(Buffer.from(svg)).png().toBuffer(), 3)).map((a) => a / 255);
}

async function build(id: string): Promise<number> {
  const v = plateWindow(maps.rivers[id].box, CARD_FRAME);
  const nw = plateToLatLon([v.x, v.y], maps);
  const se = plateToLatLon([v.x + v.w, v.y + v.h], maps);
  // Asked for in the shape the window has in degrees, so the server does not widen it; stretched to the card afterward.
  const size = `${W * 2},${Math.round((W * 2 * (nw.lat - se.lat)) / (se.lon - nw.lon))}`;
  const frame = { bbox: [nw.lon, se.lat, se.lon, nw.lat].join(","), size };
  const [photo, dem, lakes, land] = await Promise.all([
    download(IMAGERY, { ...frame, format: "png32", transparent: "true" }, path.join(CACHE, `${id}-photo.png`)),
    download(ELEVATION, { ...frame, size: `${W},${Math.round(Number(size.split(",")[1]) / 2)}`, format: "tiff", pixelType: "F32", interpolation: "RSP_BilinearInterpolation" }, path.join(CACHE, `${id}-ground.tif`)),
    download(WATER, { ...frame, format: "png32", transparent: "true", layers: "show:1" }, path.join(CACHE, `${id}-water.png`)),
    landMask(v),
  ]);
  const [r, g, b, a, water, ground] = await Promise.all([channel(photo, 0), channel(photo, 1), channel(photo, 2), channel(photo, 3), channel(lakes, 3), channel(dem, 0)]);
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
  const reach = Math.max(9, steep.sort((p, q) => p - q)[Math.floor(steep.length * 0.93)] ?? 9);

  // The photograph's ragged edge carries a pale fringe a pixel or two wide, so ground counts as covered only clear of it.
  const blank = (i: number) => a[i] < 250 || (r[i] > 250 && g[i] > 250 && b[i] > 250);
  const near = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (a[y * W + x] >= 250) continue;
      for (let v2 = Math.max(0, y - 2); v2 <= Math.min(H - 1, y + 2); v2++) for (let u = Math.max(0, x - 2); u <= Math.min(W - 1, x + 2); u++) near[v2 * W + u] = 1;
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
  const info = await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 62, effort: 6 }).toFile(path.join(OUT, `${id}.webp`));
  return info.size;
}

async function main() {
  const args = process.argv.slice(2);
  const named = args.filter((x) => !x.startsWith("--"));
  const unknown = named.filter((id) => !maps.rivers[id]);
  if (unknown.length) throw new Error(`No river ${unknown.join(", ")} in river-maps.json`);
  mkdirSync(OUT, { recursive: true });
  mkdirSync(CACHE, { recursive: true });
  const todo = named.length ? named : Object.keys(maps.rivers).filter((id) => args.includes("--force") || !existsSync(path.join(OUT, `${id}.webp`)));
  let bytes = 0;
  const failed: string[] = [];
  const queue = [...todo];
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let id = queue.shift(); id; id = queue.shift()) {
        try {
          const size = await build(id);
          bytes += size;
        } catch (e) {
          failed.push(`${id} (${(e as Error).message})`);
        }
      }
    }),
  );
  console.log(`${todo.length - failed.length} of ${todo.length} built, ${(bytes / 1024 / Math.max(1, todo.length - failed.length)).toFixed(0)} KB each`);
  if (failed.length) throw new Error(`Run again for: ${failed.join("; ")}`);
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});

/**
 * Framing shared by the river plates and the script that builds their data
 * (`scripts/build-river-maps.ts`), so the towns the script keeps for a river
 * are the ones that fall inside the window the page draws.
 *
 * Map units are those of `src/data/river-maps.json`: the state fitted to 100
 * units of width, about 6.3 km to the unit.
 */

export interface PlateFrame {
  /** Width over height. */
  aspect: number;
  /** Narrowest window, in map units, so a short creek still shows its surroundings. */
  minWidth: number;
  /** Margin around the river, as a fraction of its longer side. */
  pad: number;
}

/** The small plate on a river card: the river in its region. */
export const CARD_FRAME: PlateFrame = { aspect: 16 / 10, minWidth: 11, pad: 0.16 };

/** The plate across a river's own page, from 768 pixels: the river in the middle and the country on both sides (about 40 km at its narrowest). */
export const WIDE_FRAME: PlateFrame = { aspect: 1120 / 500, minWidth: 6.5, pad: 0.16 };

/** The plate on a river's own page on a phone: closer in, with room for town names (about 25 km at its narrowest). */
export const PROFILE_FRAME: PlateFrame = { aspect: 4 / 3, minWidth: 4, pad: 0.26 };

export interface PlateWindow {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The window that frames a river's bounding box `[x0, y0, x1, y1]`. */
export function plateWindow(box: readonly [number, number, number, number], frame: PlateFrame): PlateWindow {
  const [x0, y0, x1, y1] = box;
  const pad = Math.max(x1 - x0, y1 - y0) * frame.pad;
  const w = Math.max(x1 - x0 + 2 * pad, (y1 - y0 + 2 * pad) * frame.aspect, frame.minWidth);
  const h = w / frame.aspect;
  return { x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h / 2, w, h };
}

/** Where a point lies from a named place, as the plate's key words it. */
export interface PlaceRef {
  name: string;
  /** Miles from the place's center. */
  mi: number;
  /** Eight-point compass direction from the place to the point. */
  dir: "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";
}

const DIRECTION_WORDS: Record<PlaceRef["dir"], string> = {
  N: "north",
  NE: "northeast",
  E: "east",
  SE: "southeast",
  S: "south",
  SW: "southwest",
  W: "west",
  NW: "northwest",
};

/** "near Augusta" inside two and a half miles, "6 mi north of Augusta" beyond. */
export function describePlace(ref: PlaceRef): string {
  return ref.mi < 2.5 ? `near ${ref.name}` : `${Math.round(ref.mi)} mi ${DIRECTION_WORDS[ref.dir]} of ${ref.name}`;
}

/** The parts of `river-maps.json` that tie map units to the ground. */
export interface PlateGround {
  kmPerUnit: number;
  /** Where map point 0, 0 lies. */
  origin: { lat: number; lon: number };
}

/** The build script's own figures: 111.2 km to a degree of latitude, longitude narrowed as at 45° N. */
const KM_PER_DEGREE = 111.2;
const LON_SCALE = Math.cos((45 * Math.PI) / 180);

/** A map point back as coordinates, good to about 100 m (points are stored to a hundredth of a unit). */
export function plateToLatLon([x, y]: readonly [number, number], { kmPerUnit, origin }: PlateGround): { lat: number; lon: number } {
  const degrees = kmPerUnit / KM_PER_DEGREE;
  return { lat: origin.lat - y * degrees, lon: origin.lon + (x * degrees) / LON_SCALE };
}

/** Google Maps with a pin on the point; phones open it in the app. By coordinates, since Michigan has several rivers to a name. */
export function googleMapsUrl({ lat, lon }: { lat: number; lon: number }): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat.toFixed(5)},${lon.toFixed(5)}`)}`;
}

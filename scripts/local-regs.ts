import { readFileSync } from "node:fs";
import type { RegReach, RiverRegs } from "../src/lib/river-regs";

/**
 * Rules the DNR's layer does not carry, because a county made them. Each cuts
 * a stretch the layer gives whole, at landmarks the rule names.
 */
type Pt = [number, number];
interface Part {
  name: string;
  /** Where it ends going down, as [lon, lat]. The last part runs to the end of the line. */
  until?: Pt;
  rule?: Partial<RegReach>;
}

const GRASS_RIVER = "Antrim County Ordinance No. 1 of 1988";
const HOURS = "The natural area is closed from dusk to dawn.";

/**
 * Finch Creek in the Grass River Natural Area. The ordinance puts "approximately
 * 2000 feet" of creek between the trestle and the footbridge; the two bridges
 * here, from OpenStreetMap, are 2,062 feet apart along it.
 */
const LOCAL: Record<string, Part[]> = {
  "finch-creek": [
    { name: "Upstream of the old railroad trestle", until: [-85.21611, 44.90793] },
    {
      name: "Old railroad trestle to the wood footbridge east of the parking lot",
      until: [-85.21915, 44.91274],
      rule: { local: `Grass River Natural Area. Anyone may fish here, under state rules (${GRASS_RIVER}). ${HOURS}` },
    },
    {
      name: "Wood footbridge to the Grass River",
      rule: {
        type: "Boardwalks only",
        only: "Open only to children 10 and under, people 65 and older, and people with disabilities, and only from the boardwalks and bridges.",
        local: `Grass River Natural Area. In the state season, only children 10 and under, people 65 and older, and people with disabilities may fish here, and only from the boardwalks and bridges (${GRASS_RIVER}). ${HOURS}`,
      },
    },
  ],
};

const maps = JSON.parse(readFileSync("src/data/river-maps.json", "utf8")) as { kmPerUnit: number; origin: { lat: number; lon: number } };
const perDegree = 111.2 / maps.kmPerUnit;
const fit = ([lon, lat]: Pt): Pt => [(lon - maps.origin.lon) * Math.SQRT1_2 * perDegree, (maps.origin.lat - lat) * perDegree];
const round = (n: number) => Number(n.toFixed(3));
const gap = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The nearest point on a line, and the segment it is on. */
function nearest(line: Pt[], p: Pt): { at: Pt; seg: number; off: number } {
  let best = { at: line[0], seg: 0, off: Infinity };
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    const at: Pt = [a[0] + t * dx, a[1] + t * dy];
    if (gap(at, p) < best.off) best = { at, seg: i, off: gap(at, p) };
  }
  return best;
}

export function withLocalRules(id: string, regs: RiverRegs): RiverRegs {
  const parts = LOCAL[id];
  if (!parts) return regs;
  const [whole] = regs.reaches;
  if (regs.reaches.length !== 1 || whole.d.lastIndexOf("M") !== 0) throw new Error(`${id}: the layer no longer gives one unbroken stretch, so its local rules need another look`);
  let line = whole.d.slice(1).split("L").map((p) => p.split(" ").map(Number) as Pt);
  // Some lines are drawn from the mouth up. The landmarks, listed going down, say which way this one runs.
  const cuts = parts.flatMap((p) => (p.until ? [nearest(line, fit(p.until)).seg] : []));
  if (cuts[0] > cuts[cuts.length - 1]) line.reverse();
  const reaches = parts.map(({ name, until, rule }): RegReach => {
    let piece = line;
    if (until) {
      const { at, seg, off } = nearest(line, fit(until));
      if (off * maps.kmPerUnit > 0.05) throw new Error(`${id}: "${name}" ends ${Math.round(off * maps.kmPerUnit * 1000)} m off the line`);
      piece = [...line.slice(0, seg + 1), at];
      line = [at, ...line.slice(seg + 1)];
    }
    const length = piece.slice(1).reduce((t, p, i) => t + gap(piece[i], p), 0);
    let left = length / 2;
    const k = piece.slice(1).findIndex((p, i) => (left -= gap(piece[i], p)) <= 0);
    const back = 1 + left / (gap(piece[k], piece[k + 1]) || 1);
    const mid = [0, 1].map((n) => round(piece[k][n] + (piece[k + 1][n] - piece[k][n]) * back)) as Pt;
    const km = length * maps.kmPerUnit;
    return { ...whole, ...rule, name, miles: Number((km / 1.609344).toFixed(km < 1 ? 2 : 1)), d: `M${piece.map((p) => p.map(round).join(" ")).join("L")}`, mid };
  });
  return { ...regs, reaches };
}

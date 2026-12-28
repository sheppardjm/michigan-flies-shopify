/**
 * Validates every seed table against the Zod schema and checks cross-references.
 * Run with `pnpm validate-data`.
 */
import { eggSourceById, flies, flyById, forageById, hatchById, rivers, speciesById, eggSources, forage, hatches, lakes, species, stockedStreamRivers, tyingSheets } from "../src/data";
import dnrLakes from "../src/data/dnr-lakes.json";
import lakeManifest from "../src/data/lake-manifest.json";
import riverMaps from "../src/data/river-maps.json";
import { HAND_STOCKING_WATERS, STOCKING_WATERS } from "../src/data/stocking-waters";
import stocking from "../src/data/stocking.json";

const problems: string[] = [];

for (const fly of flies) {
  for (const id of fly.hatchIds) if (!hatchById.has(id)) problems.push(`fly ${fly.id}: unknown hatch ${id}`);
  for (const id of fly.eggSourceIds) if (!eggSourceById.has(id)) problems.push(`fly ${fly.id}: unknown egg source ${id}`);
  for (const id of fly.forageIds) if (!forageById.has(id)) problems.push(`fly ${fly.id}: unknown forage ${id}`);
}
for (const river of rivers) {
  for (const id of river.signatureHatches) if (!hatchById.has(id)) problems.push(`river ${river.id}: unknown signature hatch ${id}`);
  for (const o of river.hatchOverrides) if (!hatchById.has(o.hatchId)) problems.push(`river ${river.id}: unknown override hatch ${o.hatchId}`);
  for (const id of river.absentHatches) if (!hatchById.has(id)) problems.push(`river ${river.id}: unknown absent hatch ${id}`);
  for (const id of river.absentEggs) if (!eggSourceById.has(id)) problems.push(`river ${river.id}: unknown absent egg source ${id}`);
  for (const s of river.species) if (!speciesById.has(s.speciesId)) problems.push(`river ${river.id}: unknown species ${s.speciesId}`);
}
const riverIds = new Set(rivers.map((r) => r.id));
for (const lake of lakes) for (const id of lake.riverIds) if (!riverIds.has(id)) problems.push(`lake ${lake.id}: unknown river ${id}`);
for (const l of lakeManifest.lakes) if (!dnrLakes.lakes.some((d) => d.id === l.id)) problems.push(`lake ${l.id}: in the manifest but not compiled; run pnpm build-lakes`);
for (const d of dnrLakes.lakes) if (!lakeManifest.lakes.some((l) => l.id === d.id)) problems.push(`lake ${d.id}: compiled but not in the manifest; run pnpm build-lakes`);
const dupes = (ids: string[]) => ids.filter((id, i) => ids.indexOf(id) !== i);
for (const [name, list] of Object.entries({ flies, rivers, lakes, hatches, eggSources, forage, species })) {
  for (const d of dupes(list.map((x) => x.id))) problems.push(`${name}: duplicate id ${d}`);
}

// Every river has its DNR waters mapped (an empty list is a decision, a missing key is an oversight),
// a stocking snapshot and a map plate; every generated stream has at least one water of its own.
{
  const snapshot = (stocking as unknown as { rivers: Record<string, { waters: unknown[] }> }).rivers;
  const plates = (riverMaps as unknown as { rivers: Record<string, unknown> }).rivers;
  for (const river of rivers) {
    if (!(river.id in STOCKING_WATERS)) problems.push(`river ${river.id}: no entry in STOCKING_WATERS`);
    if (!(river.id in snapshot)) problems.push(`river ${river.id}: not in stocking.json; run pnpm fetch-stocking`);
    else if (snapshot[river.id].waters.length !== STOCKING_WATERS[river.id]?.length) problems.push(`river ${river.id}: stocking.json is stale; run pnpm fetch-stocking`);
    if (!(river.id in plates)) problems.push(`river ${river.id}: no map plate; run pnpm exec tsx scripts/build-river-maps.ts ${river.id}`);
    else if (!(plates[river.id] as { towns?: unknown }).towns) problems.push(`river ${river.id}: map plate has no towns or ends; run pnpm exec tsx scripts/build-river-maps.ts --context`);
  }
  const handIds = new Set(Object.values(HAND_STOCKING_WATERS).flatMap((ws) => ws.filter((w) => !w.counties?.length).map((w) => w.watersId)));
  for (const river of stockedStreamRivers) {
    const waters = STOCKING_WATERS[river.id] ?? [];
    if (!waters.length) problems.push(`stream ${river.id}: generated without a DNR water`);
    if (river.basis !== "dnr-records") problems.push(`stream ${river.id}: generated record not marked dnr-records`);
    for (const w of waters) if (handIds.has(w.watersId)) problems.push(`stream ${river.id}: water ${w.watersId} is already mapped whole to a hand-written river`);
  }
  for (const id of Object.keys(snapshot)) if (!rivers.some((r) => r.id === id)) problems.push(`stocking.json: ${id} is not a river; run pnpm fetch-stocking`);
}

console.log(`hatches ${hatches.length}, species ${species.length}, eggSources ${eggSources.length}, forage ${forage.length}, flies ${flies.length}, rivers ${rivers.length} (${stockedStreamRivers.length} from DNR records), lakes ${lakes.length}`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("Data valid.");

// Tying sheets point at real flies, one sheet per fly.
{
  const seen = new Set<string>();
  for (const t of tyingSheets) {
    if (!flyById.has(t.flyId)) throw new Error(`Tying sheet for unknown fly: ${t.flyId}`);
    if (seen.has(t.flyId)) throw new Error(`Duplicate tying sheet for ${t.flyId}`);
    seen.add(t.flyId);
    const parts = new Set(t.materials.map((m) => m.part));
    for (const b of t.bill) for (const part of b.usedFor) if (!parts.has(part)) throw new Error(`Bill item "${b.item}" on ${t.flyId} references unknown part "${part}"`);
  }
  console.log(`tying sheets ${tyingSheets.length}`);
}

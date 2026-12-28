import Link from "next/link";
import { RowTable } from "@/components/row-table";
import { lakeById, riverById, type Species } from "@/data";
import { MASTER_FISH, MASTER_SOURCE, MASTER_YEARS, masterDay, masterLongest, masterState, masterWaters, type MasterWater } from "@/lib/master-angler";

/** Waters shown before the rest are folded away. */
const OPEN = 10;
const LONGEST = 20;

const nameOf = ({ kind, id }: Pick<MasterWater, "kind" | "id">) => (kind === "rivers" ? riverById.get(id)?.name : lakeById.get(id)?.name) ?? id;

function WaterLink({ water }: { water: Pick<MasterWater, "kind" | "id"> }) {
  return (
    <Link href={`/${water.kind}/${water.id}`} className="font-medium underline-offset-4 hover:underline">
      {nameOf(water)}
    </Link>
  );
}

function Waters({ waters }: { waters: MasterWater[] }) {
  const fact = "align-top font-mono text-xs tabular-nums";
  return (
    <RowTable
      titleLabel="Water"
      factLabels={["On the list", "On a fly", "Longest", "Latest"]}
      titleClassName="min-w-40 [td&]:align-top"
      rows={waters.map((w) => ({
        key: `${w.kind}/${w.id}`,
        title: <WaterLink water={w} />,
        facts: [
          { label: "On the list", value: w.count, cellClassName: fact },
          { label: "On a fly", value: w.onFly, cellClassName: fact },
          { label: "Longest", value: `${w.longest.inches} in, ${masterDay(w.longest.date)}`, cellClassName: fact },
          { label: "Latest", value: `${w.latest.inches} in, ${masterDay(w.latest.date)}`, cellClassName: fact },
        ],
      }))}
    />
  );
}

/** For a fish's page: where the DNR's Master Angler entries came from and how long they were. Nothing is drawn where there are none. */
export function MasterAnglerFish({ species }: { species: Species }) {
  const fish = MASTER_FISH[species.id];
  const state = masterState(fish);
  const waters = masterWaters(fish);
  if (!state || !waters.length) return null;
  const here = waters.reduce((n, w) => n + w.count, 0);
  const longest = masterLongest(fish, LONGEST);
  return (
    <section id="master-angler" className="scroll-mt-20 space-y-3">
      <h2 className="display display-sm">Big fish on record</h2>
      <p className="text-sm text-muted-foreground">
        The{" "}
        <a href={MASTER_SOURCE.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">
          DNR&apos;s Master Angler list
        </a>{" "}
        has {state.count} of these from {MASTER_YEARS.from} through {MASTER_YEARS.through}. We could match {here} to a river or lake on this site, and those are below. The rest came from the Great Lakes, from water we have no page for,
        or from a spot we couldn&apos;t be sure of. The longest from anywhere was {state.longest.inches} inches, {state.longest.water}, {masterDay(state.longest.date)}.
      </p>
      {species.id === "rainbow-trout" || species.id === "steelhead" ? (
        <p className="text-sm text-muted-foreground">
          The DNR keeps rainbows and steelhead as one fish on this list, so both of our pages show the same numbers. Most of these rivers run to the Great Lakes. Figure most of the fish were steelhead.
        </p>
      ) : null}
      <Waters waters={waters.slice(0, OPEN)} />
      {waters.length > OPEN ? (
        <details className="rounded-lg border border-border p-3 text-sm">
          <summary className="cursor-pointer font-medium">The other {waters.length - OPEN} waters</summary>
          <div className="mt-3">
            <Waters waters={waters.slice(OPEN)} />
          </div>
        </details>
      ) : null}
      {here > 1 ? (
        <details className="rounded-lg border border-border p-3 text-sm">
          <summary className="cursor-pointer font-medium">{here > LONGEST ? `The ${LONGEST} longest of ${here}` : `All ${here}, longest first`}</summary>
          <ul className="mt-2 divide-y divide-border">
            {longest.map((c, i) => (
              <li key={`${c.id}-${c.date}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-1.5">
                <span>
                  <span className="font-mono tabular-nums">{c.inches} in</span> · <WaterLink water={c} />
                </span>
                <span className="text-xs text-muted-foreground">
                  {c.how} · <span className="font-mono">{masterDay(c.date)}</span>
                </span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      <p className="max-w-prose text-xs text-muted-foreground">Lengths and waters are as the angler gave them. Most people never send in the form, so a short list doesn&apos;t mean a water has no big ones.</p>
    </section>
  );
}

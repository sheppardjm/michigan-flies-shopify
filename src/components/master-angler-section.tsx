import { RiverSection } from "@/components/river-section";
import { RowTable } from "@/components/row-table";
import { MASTER_SOURCE, MASTER_YEARS, masterByFish, type MasterCatch } from "@/lib/master-angler";

/** The big rivers have a hundred or more; the table counts them all and the list stops here. */
const LISTED = 20;

const day = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
};

/** Trout and salmon from this water big enough for the DNR's Master Angler list. Nothing is drawn where there are none. */
export function MasterAnglerSection({ catches }: { catches: MasterCatch[] }) {
  if (!catches.length) return null;
  const fact = "align-top font-mono text-xs tabular-nums";
  const listed = catches.slice(0, LISTED);
  return (
    <RiverSection
      id="master-angler"
      title="Big fish on record"
      lead={
        <p>
          Trout and salmon from here on the{" "}
          <a href={MASTER_SOURCE.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">
            DNR&apos;s Master Angler list
          </a>
          , {MASTER_YEARS.from} through {MASTER_YEARS.through}. Somebody caught it, measured it and sent in the form. Most people don&apos;t, so read this as what the water can grow
          or draw, and not how often you will see one.
        </p>
      }
    >
      <RowTable
        titleLabel="Fish"
        factLabels={["On the list", "On a fly", "Longest", "Latest"]}
        titleClassName="min-w-40 [td&]:align-top"
        rows={masterByFish(catches).map((f) => ({
          key: f.fish,
          title: <span className="font-medium">{f.fish}</span>,
          facts: [
            { label: "On the list", value: f.count, cellClassName: fact },
            { label: "On a fly", value: f.onFly, cellClassName: fact },
            { label: "Longest", value: `${f.longest.inches} in, ${day(f.longest.date)}`, cellClassName: fact },
            { label: "Latest", value: `${f.latest.inches} in, ${day(f.latest.date)}`, cellClassName: fact },
          ],
        }))}
      />
      {catches.length > 1 ? (
        <details className="rounded-lg border border-border p-3 text-sm">
          <summary className="cursor-pointer font-medium">{catches.length > LISTED ? `The latest ${LISTED} of ${catches.length}, by date` : `All ${catches.length}, by date`}</summary>
          <ul className="mt-2 divide-y divide-border">
            {listed.map((c, i) => (
              <li key={`${c.date}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-1.5">
                <span>
                  <span className="font-medium">{c.fish}</span>, {c.inches} in{c.at ? <span className="text-muted-foreground"> · {c.at}</span> : null}
                </span>
                <span className="text-xs text-muted-foreground">
                  {c.how} · <span className="font-mono">{day(c.date)}</span>
                </span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      <p className="max-w-prose text-xs text-muted-foreground">
        Lengths and waters are as the angler gave them. We matched each entry to this page by the water&apos;s name and the spot on the DNR&apos;s map.
      </p>
    </RiverSection>
  );
}

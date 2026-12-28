import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FlyCard } from "@/components/fly-card";
import { MasterAnglerSection } from "@/components/master-angler-section";
import { PlantSiteList } from "@/components/plant-site-list";
import { LakeProfilePlate, RiverMapDefs, lakePlants } from "@/components/river-map";
import { RiverSection } from "@/components/river-section";
import { RowTable } from "@/components/row-table";
import { SourceList } from "@/components/source-list";
import { REGION_LABELS, flyById, lakeById, lakes, riverById } from "@/data";
import { lakeMasterCatches } from "@/lib/master-angler";

const fmt = new Intl.NumberFormat("en-US");

export function generateStaticParams() {
  return lakes.map((l) => ({ id: l.id }));
}

export async function generateMetadata({ params }: PageProps<"/lakes/[id]">): Promise<Metadata> {
  const { id } = await params;
  const lake = lakeById.get(id);
  if (!lake) return {};
  return { title: lake.name, description: `${lake.name}, ${lake.locale}: what the DNR planted${lake.coldwaterFish.length ? ", what was caught" : ""}, and the current rules.` };
}

export default async function LakePage({ params }: PageProps<"/lakes/[id]">) {
  const { id } = await params;
  const lake = lakeById.get(id);
  if (!lake) notFound();
  const connected = lake.riverIds.map((r) => riverById.get(r)).filter((r) => r !== undefined);
  // Lakes named by hand come first, then the rest of the chain from the manifest.
  const connectedLakes = [...new Set([...lake.lakeIds, ...lakes.filter((l) => lake.system && l.system?.id === lake.system.id).map((l) => l.id)])]
    .filter((l) => l !== lake.id)
    .map((l) => lakeById.get(l))
    .filter((l) => l !== undefined);
  const flies = (lake.flies?.flyIds ?? []).map((f) => flyById.get(f)).filter((f) => f !== undefined);

  return (
    <div className="river-page">
      <RiverMapDefs />
      <div className="band pt-8 sm:pt-12">
        <div className="page-head space-y-3">
          <p className="text-sm text-muted-foreground">
            <Link href="/lakes" className="hover:underline">
              Lakes
            </Link>{" "}
            / {REGION_LABELS[lake.region]}
          </p>
          <h1 className="display display-page">{lake.name}</h1>
          <p className="text-sm text-muted-foreground">{lake.locale}</p>
          <p className="max-w-3xl">{lake.character}</p>
          <dl className="grid max-w-3xl gap-x-8 gap-y-2 pt-2 text-sm sm:grid-cols-2">
            {lake.facts.map((f) => (
              <div key={f.label} className="flex gap-3">
                <dt className="w-20 shrink-0 text-muted-foreground">{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
          {lake.basis === "dnr-records" ? (
            <p className="max-w-3xl border-t border-rule pt-3 text-sm text-muted-foreground">
              This page is built from public records and nothing else. We haven&apos;t written this lake up by hand, and a fish that was planted is not a fish that is there today.
            </p>
          ) : null}
        </div>
      </div>

      <LakeProfilePlate lakeId={lake.id} name={lake.name} region={lake.region} names={lakeById} />

      <div className="band space-y-12 py-12">

      {lake.coldwaterFish.length ? (
        <RiverSection id="coldwater" title="Trout and salmon" lead={<p>Planted is not the same as here. This is what the records show for each fish, and where they stop.</p>}>
          <RowTable
            titleLabel="Fish"
            factLabels={["Planted", "Last record", "Today"]}
            titleClassName="min-w-32 [td&]:align-top"
            rows={lake.coldwaterFish.map((f) => ({
              key: f.name,
              title: f.speciesId ? (
                <Link href={`/species/${f.speciesId}`} className="font-medium underline-offset-4 hover:underline">
                  {f.name}
                </Link>
              ) : (
                <span className="font-medium">{f.name}</span>
              ),
              facts: [
                { label: "Planted", value: f.planted, cellClassName: "align-top" },
                { label: "Last record", value: f.lastSeen, cellClassName: "align-top" },
                { label: "Today", value: f.today, cellClassName: "align-top" },
              ],
            }))}
          />
        </RiverSection>
      ) : null}

      <MasterAnglerSection catches={lakeMasterCatches(lake.id)} />

      <RiverSection id="planted" title="What went in" lead={<p>{lake.basis === "researched" ? "Fish planted by the state, all years we could find." : "Fish in the state's stocking file, 1979 on."}</p>}>
        {lake.plantings.length ? (
          <RowTable
            titleLabel="Fish"
            factLabels={["Years", "Total counted", "Last plant"]}
            titleClassName="min-w-40 [td&]:align-top"
            rows={lake.plantings.map((p) => {
              const years = Object.keys(p.byYear).map(Number).sort((a, b) => a - b);
              const last = years[years.length - 1];
              const total = Object.values(p.byYear).reduce((a, b) => a + b, 0);
              const mono = "align-top font-mono text-xs tabular-nums";
              return {
                key: p.species,
                title: (
                  <div className="max-w-64">
                    <p className="font-medium">{p.species}</p>
                    {p.uncounted ? <p className="text-xs text-muted-foreground">{p.uncounted}</p> : null}
                  </div>
                ),
                facts: [
                  { label: "Years", value: years[0] === last ? String(last) : `${years[0]}–${last}`, cellClassName: mono },
                  { label: "Total counted", value: fmt.format(total), cellClassName: mono },
                  { label: "Last plant", value: `${fmt.format(p.byYear[String(last)])} in ${last}`, cellClassName: mono },
                ],
              };
            })}
          />
        ) : (
          <p className="max-w-prose">We found no plants for this lake.</p>
        )}
        <PlantSiteList plants={lakePlants(lake.id)} />
        <p className="max-w-prose text-sm text-muted-foreground">{lake.plantingsNote}</p>
      </RiverSection>

      {lake.notes.map((n, i) => (
        <RiverSection key={n.title} id={`note-${i}`} title={n.title}>
          <div className="max-w-prose space-y-3">
            {n.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <SourceList sources={n.sources} />
        </RiverSection>
      ))}

      {lake.flies && flies.length ? (
        <RiverSection id="flies" title="Flies to try" lead={<p>{lake.flies.note}</p>}>
          <div className="grid gap-3 sm:grid-cols-2">
            {flies.map((f) => (
              <FlyCard key={f.id} fly={f} />
            ))}
          </div>
        </RiverSection>
      ) : null}

      <RiverSection id="rules" title="Rules and access" lead={<p>From the 2026 digest, good through {lake.rules.validThrough}. Rules can change in season, and the DNR&apos;s own decide.</p>}>
        <ul className="max-w-prose list-disc space-y-2 pl-5">
          {lake.rules.items.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <p className="max-w-prose">{lake.access}</p>
        <SourceList sources={lake.rules.sources} />
      </RiverSection>

      {lake.eating ? (
        <RiverSection id="eating" title="Eating the fish" lead={<p>From the state health department&apos;s 2026 guide. It counts a serving by your weight, so read it before you fill a freezer.</p>}>
          <ul className="max-w-prose list-disc space-y-2 pl-5">
            {lake.eating.items.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
          <SourceList sources={lake.eating.sources} />
        </RiverSection>
      ) : null}

      {connected.length || connectedLakes.length ? (
        <RiverSection id="connected" title="In the same chain">
          <ul className="space-y-2">
            {connectedLakes.map((l) => (
              <li key={l.id}>
                <Link href={`/lakes/${l.id}`} className="font-medium underline underline-offset-4">
                  {l.name}
                </Link>
                <span className="text-muted-foreground"> · {l.locale}</span>
              </li>
            ))}
            {connected.map((r) => (
              <li key={r.id}>
                <Link href={`/rivers/${r.id}`} className="font-medium underline underline-offset-4">
                  {r.name}
                </Link>
                <span className="text-muted-foreground"> · {r.locale}</span>
              </li>
            ))}
          </ul>
        </RiverSection>
      ) : null}

      <SourceList sources={lake.sources} title="All sources" />
      </div>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { SearchSelect } from "@/components/ui/search-select";
import { ANY_FISH, OTHER_SETUP } from "@/lib/recommend";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Region, SpeciesId, Technique } from "@/data/schema";
import { cn } from "@/lib/utils";

export interface CounterRiver {
  id: string;
  name: string;
  region: Region;
  speciesIds: SpeciesId[];
}
export interface CounterOption<T extends string> {
  id: T;
  label: string;
}

/**
 * The fly finder in the home page's hero: a river, a date and a button. Fish and
 * setup start at "whatever's biting" and "any setup" and open underneath.
 */
export function CounterCard({
  rivers,
  species,
  techniques,
  regionLabels,
  today,
}: {
  rivers: CounterRiver[];
  species: CounterOption<SpeciesId>[];
  techniques: CounterOption<Technique>[];
  regionLabels: Record<Region, string>;
  today: string;
}) {
  const router = useRouter();
  const [riverId, setRiverId] = useState("");
  const [date, setDate] = useState(today);
  const [fish, setFish] = useState<string[]>([ANY_FISH]);
  const [setup, setSetup] = useState<string[]>([OTHER_SETUP]);

  const byRegion = useMemo(() => {
    const order: Region[] = ["southeast-lp", "southwest-lp", "northeast-lp", "northwest-lp", "upper-peninsula"];
    return order.map((r) => [r, rivers.filter((x) => x.region === r)] as const).filter(([, list]) => list.length);
  }, [rivers]);
  const river = rivers.find((r) => r.id === riverId);
  const here = new Set(river?.speciesIds ?? []);
  const ready = Boolean(riverId) && /^\d{4}-\d{2}-\d{2}$/.test(date);
  // The button stays live; pressing it early names what is missing and moves to the first gap.
  const [tried, setTried] = useState(false);
  const missing = [
    !riverId && { label: "a river", focus: "#counter-river" },
    !/^\d{4}-\d{2}-\d{2}$/.test(date) && { label: "a date", focus: "#counter-date" },
  ].filter((m): m is { label: string; focus: string } => Boolean(m));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) {
      setTried(true);
      if (missing[0]) document.querySelector<HTMLElement>(missing[0].focus)?.focus();
      return;
    }
    const params = new URLSearchParams({ river: riverId, date, species: fish.join(","), setup: setup.join(",") });
    router.push(`/quiz/results?${params}`);
  }

  const fishWords = fish.includes(ANY_FISH) || !fish.length ? "whatever's biting" : listWords(species.filter((x) => fish.includes(x.id)).map((x) => x.label.toLowerCase()));
  const setupLabels = techniques.filter((t) => setup.includes(t.id)).map((t) => t.label.toLowerCase());
  const setupWords = setupLabels.length ? listWords(setupLabels) : "any setup";

  return (
    <form onSubmit={submit} className="finder" aria-label="Fly finder">
      <div className="finder-row">
        <div className="finder-field">
          <label htmlFor="counter-river">River</label>
          <SearchSelect
            id="counter-river"
            value={riverId}
            onValueChange={setRiverId}
            placeholder="Choose a river"
            searchLabel="Type a river"
            emptyText="No river by that name."
            className="h-13 border-0 bg-card text-base text-ink"
            options={byRegion.flatMap(([region, list]) => list.map((r) => ({ value: r.id, label: r.name, group: regionLabels[region] })))}
          />
        </div>
        <div className="finder-field">
          <label htmlFor="counter-date">Date</label>
          <Input id="counter-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-13 border-0 bg-card font-mono text-ink" />
        </div>
        <button type="submit" className="finder-submit">
          Find my flies
          <ArrowRight className="size-5" aria-hidden />
        </button>
      </div>
      <p role="status" className="finder-missing">
        {tried && missing.length ? `Still needed: ${listWords(missing.map((m) => m.label))}.` : null}
      </p>

      <details className="finder-more">
        <summary>
          <span>
            For {fishWords}, {setupWords}.
          </span>{" "}
          <span className="finder-change">Change</span>
        </summary>
        <fieldset>
          <legend>Fish</legend>
          <ToggleGroup
            type="multiple"
            value={fish}
            onValueChange={(next) => {
              // "Whatever" stands alone: choosing it clears the fish, choosing a fish clears it, and clearing the fish brings it back.
              const addedAny = next.includes(ANY_FISH) && !fish.includes(ANY_FISH);
              const named = next.filter((v) => v !== ANY_FISH);
              setFish(addedAny || !named.length ? [ANY_FISH] : named);
            }}
            className="finder-chips"
            aria-label="Target fish"
          >
            <ToggleGroupItem value={ANY_FISH} className="finder-chip" title="Every fish documented in the river on that date">
              Whatever&apos;s biting
            </ToggleGroupItem>
            {species.map((s) => {
              const present = !river || here.has(s.id);
              return (
                <ToggleGroupItem key={s.id} value={s.id} className={cn("finder-chip", !present && "finder-chip-absent")} title={present ? undefined : `Not documented in the ${river?.name}`}>
                  {s.label}
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
        </fieldset>
        <fieldset>
          <legend>Setup</legend>
          <ToggleGroup
            type="multiple"
            value={setup}
            onValueChange={(next) => {
              const addedOther = next.includes(OTHER_SETUP) && !setup.includes(OTHER_SETUP);
              const named = next.filter((v) => v !== OTHER_SETUP);
              setSetup(addedOther || !named.length ? [OTHER_SETUP] : named);
            }}
            className="finder-chips"
            aria-label="How you're rigged; pick every rig you're carrying"
          >
            <ToggleGroupItem value={OTHER_SETUP} className="finder-chip" title="Ranks by timing alone">
              Any setup
            </ToggleGroupItem>
            {techniques.map((t) => (
              <ToggleGroupItem key={t.id} value={t.id} className="finder-chip">
                {t.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <p className="finder-note">
            Pick every rig you&apos;re carrying. &ldquo;Any setup&rdquo; ranks by timing alone.{" "}
            <Link href="/faq#setups">What do these mean?</Link>
          </p>
        </fieldset>
      </details>
    </form>
  );
}

/** "a, b and c" */
function listWords(words: string[]): string {
  return words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

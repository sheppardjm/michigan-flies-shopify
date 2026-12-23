"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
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
 * The fly finder's key card: river, date, fish, setup, one button.
 * Submits into the existing results page. Fish is multi-select.
 */
export function CounterCard({
  rivers,
  species,
  techniques,
  regionLabels,
  today,
  children,
}: {
  rivers: CounterRiver[];
  species: CounterOption<SpeciesId>[];
  techniques: CounterOption<Technique>[];
  regionLabels: Record<Region, string>;
  today: string;
  /** Optional key rendered at the foot of the card, below the button. */
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const [riverId, setRiverId] = useState("");
  const [date, setDate] = useState(today);
  const [fish, setFish] = useState<string[]>([]);
  const [setup, setSetup] = useState<string[]>([]);

  const byRegion = useMemo(() => {
    const order: Region[] = ["southeast-lp", "southwest-lp", "northeast-lp", "northwest-lp", "upper-peninsula"];
    return order.map((r) => [r, rivers.filter((x) => x.region === r)] as const).filter(([, list]) => list.length);
  }, [rivers]);
  const river = rivers.find((r) => r.id === riverId);
  const here = new Set(river?.speciesIds ?? []);
  const ready = Boolean(riverId) && /^\d{4}-\d{2}-\d{2}$/.test(date) && fish.length > 0 && setup.length > 0;
  // The button stays live; pressing it early names what is missing and moves to the first gap.
  const [tried, setTried] = useState(false);
  const missing = [
    !riverId && { label: "a river", focus: "#counter-river" },
    !/^\d{4}-\d{2}-\d{2}$/.test(date) && { label: "a date", focus: "#counter-date" },
    !fish.length && { label: "the fish", focus: "#counter-fish button" },
    !setup.length && { label: "your setup", focus: "#counter-setup button" },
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

  return (
    <form onSubmit={submit} className="key-card flex h-full flex-col justify-between p-5 sm:p-8" aria-labelledby="counter-title">
      <h2 id="counter-title" className="headline text-[1.6rem] sm:text-[2rem]">
        What should be on the end of my line?
      </h2>
      <p className="mt-2.5 max-w-prose text-[0.9375rem] text-muted-foreground">Four questions. You get a ranked box for that river on that date, and the reasons. The fish may see it differently.</p>

      <div className="mt-6 grid gap-5">
        <div className="grid gap-1.5">
          <label htmlFor="counter-river" className="field-label">
            River
          </label>
          <Select value={riverId} onValueChange={setRiverId}>
            <SelectTrigger id="counter-river" className="h-11 w-full bg-card">
              <SelectValue placeholder="Choose a river" />
            </SelectTrigger>
            <SelectContent className="max-h-80">
              {byRegion.map(([region, list]) => (
                <SelectGroup key={region}>
                  <SelectLabel>{regionLabels[region]}</SelectLabel>
                  {list.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5 sm:max-w-xs">
          <label htmlFor="counter-date" className="field-label">
            Date
          </label>
          <Input id="counter-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-11 bg-card font-mono" />
        </div>
      </div>

      <fieldset className="mt-5">
        <legend className="field-label">Fish</legend>
        <ToggleGroup
          id="counter-fish"
          type="multiple"
          value={fish}
          onValueChange={(next) => {
            // "Whatever" stands alone: choosing it clears the fish, choosing a fish clears it.
            const addedAny = next.includes(ANY_FISH) && !fish.includes(ANY_FISH);
            setFish(addedAny ? [ANY_FISH] : next.filter((v) => v !== ANY_FISH));
          }}
          className="mt-1.5 flex flex-wrap justify-start gap-1.5"
          aria-label="Target fish"
        >
          <ToggleGroupItem
            value={ANY_FISH}
            variant="outline"
            size="sm"
            className="h-9 rounded-full border-input bg-card px-3.5 text-[0.875rem] font-medium hover:border-teal hover:bg-wash data-[state=on]:border-teal data-[state=on]:bg-teal data-[state=on]:text-cream data-[state=on]:hover:bg-teal-deep"
            title="Every fish documented in the river on that date"
          >
            Whatever&apos;s biting
          </ToggleGroupItem>
          {species.map((s) => {
            const present = !river || here.has(s.id);
            return (
              <ToggleGroupItem
                key={s.id}
                value={s.id}
                variant="outline"
                size="sm"
                className={cn(
                  "h-9 rounded-full border-input bg-card px-3.5 text-[0.875rem] font-medium hover:border-teal hover:bg-wash data-[state=on]:border-teal data-[state=on]:bg-teal data-[state=on]:text-cream data-[state=on]:hover:bg-teal-deep",
                  !present && "opacity-45",
                )}
                title={present ? undefined : `Not documented in the ${river?.name}`}
              >
                {s.label}
              </ToggleGroupItem>
            );
          })}
        </ToggleGroup>
      </fieldset>

      <fieldset className="mt-5">
        <div className="flex items-baseline justify-between gap-3">
          <legend className="field-label">Setup</legend>
          <Link href="/faq#setups" className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground">
            What do these mean?
          </Link>
        </div>
        <ToggleGroup id="counter-setup" type="multiple" value={setup} onValueChange={setSetup} className="mt-1.5 flex flex-wrap justify-start gap-1.5" aria-label="How you're rigged; pick every rig you're carrying">
          {[...techniques.map((t) => ({ id: t.id as string, label: t.label })), { id: OTHER_SETUP, label: "Other" }].map((t) => (
            <ToggleGroupItem
              key={t.id}
              value={t.id}
              variant="outline"
              size="sm"
              className="h-9 rounded-full border-input bg-card px-3.5 text-[0.875rem] font-medium hover:border-teal hover:bg-wash data-[state=on]:border-teal data-[state=on]:bg-teal data-[state=on]:text-cream data-[state=on]:hover:bg-teal-deep"
              title={t.id === OTHER_SETUP ? "Something not listed; ranks by timing alone" : undefined}
            >
              {t.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <p className="mt-1.5 text-xs text-muted-foreground">Pick every rig you&apos;re carrying. &ldquo;Other&rdquo; ranks by timing alone.</p>
      </fieldset>

      <div className="mt-5 flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
        <p role="status" className="text-sm font-medium text-destructive">
          {tried && missing.length ? `Still needed: ${listWords(missing.map((m) => m.label))}.` : null}
        </p>
        <button type="submit" className="key-submit inline-flex items-center justify-center gap-2.5">
          Find my flies
          <ArrowRight className="size-4" aria-hidden />
        </button>
      </div>
      {children ? <div className="pt-7">{children}</div> : null}
    </form>
  );
}

/** "a, b and c" */
function listWords(words: string[]): string {
  return words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

import { RiverSection } from "@/components/river-section";
import { RowTable } from "@/components/row-table";
import { SourceList } from "@/components/source-list";
import type { EatingBlock, EatingRow, RiverEating } from "@/lib/eat-safe";
import { cn } from "@/lib/utils";

/** What the state's Eat Safe Fish guide says about this river's fish. Health advice: plain words, none of the house voice. */
export function EatingSection({ eating, river }: { eating: RiverEating | null; river: string }) {
  if (!eating) return null;
  const { blocks, statewideBrown, browns, noNumber, note, caution, sources } = eating;
  const shown = blocks.flatMap((b) => [...b.rows, ...b.others]);
  const has = (v: EatingRow["verdict"]) => shown.some((r) => r.verdict === v);
  return (
    <RiverSection
      id="eating"
      title="Eating the fish"
      lead={<p>From the state health department&apos;s 2026 Eat Safe Fish guide. This is health advice. How many you may keep is a DNR rule, and separate.</p>}
    >
      {blocks.map((b) => (
        <Block key={b.key} block={b} river={river} />
      ))}

      {caution ? (
        <p className="max-w-prose">
          This river&apos;s own table says Do Not Eat for {joinAnd(caution.fish.map(lower))}. It has no line for {joinOr(caution.silent.map(lower))}. We would be careful with those from here too. That is our view, not the guide&apos;s.
        </p>
      ) : null}
      {note ? <p className="max-w-prose">{note}</p> : null}

      {statewideBrown ? (
        <div className="max-w-prose space-y-2">
          <h3 className="font-medium">{blocks.length ? "Brown trout elsewhere" : "Brown trout"}</h3>
          <p>
            {statewideBrown === "above-dam" ? "Above the first dam, if there is one, the" : statewideBrown === "cut-off" ? "Where a dam keeps the two waters apart, the" : "The"} statewide number for brown trout applies: <strong>4 servings a month</strong>, for mercury.
            {browns ? ` If no dam stands between here and ${browns.lake}, the guide's number for that lake applies instead. For brown trout it is ${browns.servings === "Limited" ? "“Limited”" : browns.servings}.` : ""}
          </p>
        </div>
      ) : null}

      {noNumber.length ? (
        <p className="max-w-prose">
          The guide has no number here for {joinOr(noNumber.map(lower))}. That means none is given for this water. It does not mean the fish were tested and found clean.
        </p>
      ) : null}

      <ul className="max-w-prose list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
        <li>A serving is 8 ounces for someone who weighs 180 pounds, 4 ounces at 90 pounds and 2 ounces at 45.</li>
        {shown.some((r) => r.cleaned) ? (
          <li>“If trimmed and grilled” means the fat, skin and organs come off, and the fish is grilled or broiled on a grate so the fat drips away. It does not work for mercury or PFOS, which are in the filet.</li>
        ) : null}
        {has("limited") || /“Limited”/.test(note ?? "") || browns?.servings === "Limited" ? (
          <li>“Limited”: the state suggests avoiding these if you are under 15, have health problems such as cancer or diabetes, are pregnant or breastfeeding, or might have children in the next several years. For anyone else, once or twice a year is usually OK.</li>
        ) : null}
        {has("do-not-eat") ? <li>“Do Not Eat” is for everyone, whatever their age or health.</li> : null}
      </ul>
      <SourceList sources={sources} />
    </RiverSection>
  );
}

function Block({ block, river }: { block: EatingBlock; river: string }) {
  const { kind, name, reach, rows, others, overlap } = block;
  return (
    <div className="space-y-3">
      <div className="max-w-prose space-y-1">
        <h3 className="font-medium">{kind === "lake" ? `${name}’s numbers, up to the first dam` : name}</h3>
        {reach ? <p className="text-sm text-muted-foreground">{reach.charAt(0).toUpperCase() + reach.slice(1)}</p> : null}
        {kind === "lake" ? (
          <p className="text-sm text-muted-foreground">
            The guide uses these for rivers that flow into the lake, up to the first dam.
            {overlap?.rule === "upstream" ? ` The stretches listed above have their own numbers for ${joinAnd(overlap.fish.map(lower))}. On those stretches use those, even for a fish that came up from the lake.` : " For a fish that climbed a ladder past one, we would use the same numbers. That part is ours, not the guide's."}
            {overlap?.rule === "near" ? ` The river's own table has a number for ${joinAnd(overlap.fish.map(lower))} too. Near the lake, use the one here.` : ""}
          </p>
        ) : null}
        {kind === "larger" ? (
          <p className="text-sm text-muted-foreground">
            {river} runs into this water. The guide says that where fish can pass between a stream and a larger river, the larger river&apos;s numbers apply.
          </p>
        ) : null}
      </div>
      {rows.length ? <Rows rows={rows} /> : null}
      {others.length ? (
        <details className="rounded-lg border border-border p-3 text-sm">
          <summary className="cursor-pointer font-medium">
            {rows.length ? "Other fish in this water" : "The guide tested other fish here"} ({new Set(others.map((r) => r.fish)).size}){others.some((r) => r.verdict === "do-not-eat") ? ", some marked Do Not Eat" : ""}
          </summary>
          <div className="mt-3">
            <Rows rows={others} />
          </div>
        </details>
      ) : null}
    </div>
  );
}

function Rows({ rows }: { rows: EatingRow[] }) {
  return (
    <RowTable
      titleLabel="Fish"
      factLabels={["Length", "Servings", "Because of"]}
      rows={rows.map((r) => ({
        key: `${r.fish} ${r.size}`,
        title: (
          <>
            <span className="font-medium">{r.fish}</span>
            {r.asOther ? <span className="block text-xs text-muted-foreground">Not named. Covered by “all other species”</span> : null}
          </>
        ),
        facts: [
          { label: "Length", value: r.size, cellClassName: "text-xs whitespace-nowrap" },
          {
            label: "Servings",
            value: (
              <>
                <span className={cn(r.verdict !== "count" && "font-semibold")}>{r.servings}</span>
                {r.cleaned ? <span className="block text-muted-foreground">{r.cleaned} if trimmed and grilled</span> : null}
              </>
            ),
            cellClassName: "text-xs",
          },
          { label: "Because of", value: r.chemicals, cellClassName: "text-xs" },
        ],
      }))}
    />
  );
}

const join = (word: string) => (names: string[]) => (names.length < 3 ? names.join(` ${word} `) : `${names.slice(0, -1).join(", ")} ${word} ${names[names.length - 1]}`);
const joinOr = join("or");
const joinAnd = join("and");
const lower = (fish: string) => (/^(Chinook|Atlantic)/.test(fish) ? fish : fish.charAt(0).toLowerCase() + fish.slice(1));

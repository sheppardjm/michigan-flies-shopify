import { REACH_CORE_WIDTH, REACH_STYLE } from "@/lib/reach-style";
import { RIVER_REGS, STATUS_WORDS, describeToday, reachToday, type ReachStatus, type RegReach, type RiverRegs } from "@/lib/river-regs";

const LONG_DAY = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const DAY = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const isoDay = (iso: string) => DAY.format(new Date(`${iso}T00:00:00Z`));
const GUIDE = "https://www.michigan.gov/dnr/managing-resources/laws/regulations/fishing";

/** The rule behind today's status, a line to a fact. */
export function reachDetails(reach: RegReach): string[] {
  if (reach.type === "Lake") return ["Lakes and ponds have their own rules, which this map does not carry."];
  const season = reach.closureText ? reach.season.replace("Open to fishing all year.", "Open to fishing all year, except for the closure below.") : reach.season;
  return [season, reach.closureText, reach.sizes && `${reach.sizes}.`, reach.limit && `Daily limit: ${reach.limit}`, reach.tackle && `Tackle: ${reach.tackle}`].filter((t): t is string => !!t).map((t) => t.replace(/\.\.$/, "."));
}

/** A piece of the line as the map draws it. */
function ReachMark({ status }: { status: ReachStatus }) {
  const { color, dash, core } = REACH_STYLE[status];
  const w = 6;
  const dashes = (d: [number, number] | undefined) => d?.map((n) => n * w).join(" ");
  return (
    <svg viewBox="0 0 44 12" aria-hidden className="mt-1.5 h-3 w-11 shrink-0">
      <path d="M3 6H41" stroke={`var(${color})`} strokeWidth={w} strokeDasharray={dashes(dash)} />
      {core ? <path d="M3 6H41" stroke={`var(${core.color})`} strokeWidth={w * REACH_CORE_WIDTH} strokeDasharray={core.dash.map((n) => n * w * REACH_CORE_WIDTH).join(" ")} /> : null}
    </svg>
  );
}

function miles(n: number): string {
  return n < 0.75 ? "under a mile" : `about ${Math.round(n)} mi`;
}

/** Under the river's map: every stretch on it, down the river, with what it allows today. The map's own key, and all of it in words. */
export function RiverRegsToday({ regs, day }: { regs: RiverRegs; day: Date }) {
  return (
    <section aria-labelledby="open-today" className="space-y-3">
      <div className="space-y-1">
        <h2 id="open-today" className="text-xl font-semibold tracking-tight">
          What’s open today
        </h2>
        <p className="max-w-prose text-sm text-muted-foreground">
          {LONG_DAY.format(day)}, listed from upstream down and numbered as on the map. These are the trout and salmon rules only. Bass, pike, walleye and other fish have their own seasons.
        </p>
      </div>
      <ul className="divide-y divide-ink/15 rounded-md bg-card text-sm text-card-foreground ring-1 ring-foreground/10">
        {regs.reaches.map((reach, i) => {
          const today = reachToday(reach, day);
          return (
            <li key={`${reach.type} ${reach.name}`} className="flex gap-3 px-4 py-3 lg:px-5">
              <ReachMark status={today.status} />
              <div className="min-w-0 flex-1 space-y-1">
                <p>
                  <span className="font-semibold">
                    {i + 1}. {reach.type}:
                  </span>{" "}
                  <span className="font-medium">{reach.name}</span> {reach.miles ? <span className="text-muted-foreground">({miles(reach.miles)})</span> : null}
                </p>
                <p>{describeToday(today)}</p>
                {reach.type === "Lake" ? (
                  <p className="text-muted-foreground">{reachDetails(reach)[0]}</p>
                ) : (
                  <details>
                    <summary className="w-fit cursor-pointer py-1 text-muted-foreground underline underline-offset-2">
                      Full rule<span className="sr-only"> for {reach.name}</span>
                    </summary>
                    <ul className="max-w-prose space-y-1 pt-1 text-muted-foreground">
                      {reachDetails(reach).map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            </li>
          );
        })}
        {regs.bareMiles ? (
          <li className="flex gap-3 px-4 py-3 lg:px-5">
            <ReachMark status="check" />
            <p className="min-w-0 flex-1">
              <span className="font-medium">The rest of the line</span> <span className="text-muted-foreground">({miles(regs.bareMiles)})</span>
              <br />
              {regs.bareNote ?? "We could not tie a rule to it."} {STATUS_WORDS.check}.
            </p>
          </li>
        ) : null}
      </ul>
      <p className="max-w-prose text-xs text-muted-foreground">
        Read from the{" "}
        <a href={RIVER_REGS.source.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
          DNR’s regulation map layer
        </a>
        {RIVER_REGS.layerEdited ? `, last edited ${isoDay(RIVER_REGS.layerEdited)},` : ""} and checked against the 2026 digest, which runs through {isoDay(RIVER_REGS.validThrough)}. Orders can change in season, and the ends of a stretch on this map are approximate. The{" "}
        <a href={GUIDE} target="_blank" rel="noreferrer" className="underline underline-offset-2">
          DNR’s fishing regulations
        </a>{" "}
        decide. Read them before you fish.
      </p>
    </section>
  );
}

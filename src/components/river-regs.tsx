import { REACH_CORE_WIDTH, REACH_STYLE } from "@/lib/reach-style";
import { RIVER_REGS, describeToday, reachToday, type ReachStatus, type RegReach, type RiverRegs } from "@/lib/river-regs";

const LONG_DAY = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const DAY = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const isoDay = (iso: string) => DAY.format(new Date(`${iso}T00:00:00Z`));
const GUIDE = "https://www.michigan.gov/dnr/managing-resources/laws/regulations/fishing";

/** The rule behind today's status, a line to a fact. */
export function reachDetails(reach: RegReach): string[] {
  if (reach.type === "Lake") return ["Lakes and ponds have their own rules. This map covers the river."];
  const season = reach.closureText ? reach.season.replace("Open to fishing all year.", "Open to fishing all year, except for the closure below.") : reach.season;
  return [reach.local, season, reach.closureText, reach.sizes && `${reach.sizes}.`, reach.limit && `Daily limit: ${reach.limit}`, reach.tackle && `Tackle: ${reach.tackle}`].filter((t): t is string => !!t).map((t) => t.replace(/\.\.$/, "."));
}

/** A piece of the line as the map draws it. */
function ReachMark({ status }: { status: ReachStatus }) {
  const { color, dash, core } = REACH_STYLE[status];
  const w = 6;
  const dashes = (d: [number, number] | undefined) => d?.map((n) => n * w).join(" ");
  return (
    <svg viewBox="0 0 44 12" aria-hidden className="mt-2 h-3 w-11">
      {/* White under the line, as on the map, so it holds on the gold. */}
      <path d="M0 6H44" stroke="var(--card)" strokeWidth={12} />
      <path d="M3 6H41" stroke={`var(${color})`} strokeWidth={w} strokeDasharray={dashes(dash)} />
      {core ? <path d="M3 6H41" stroke={`var(${core.color})`} strokeWidth={w * REACH_CORE_WIDTH} strokeDasharray={core.dash.map((n) => n * w * REACH_CORE_WIDTH).join(" ")} /> : null}
    </svg>
  );
}

function miles(n: number): string {
  return n < 0.75 ? "under a mile" : `about ${Math.round(n)} mi`;
}

/** Under the river's map: every stretch on it, down the river, with what it allows today. The map's own key, and all of it in words. */
export function RiverRegsToday({ regs, day, verdict }: { regs: RiverRegs; day: Date; verdict: string }) {
  return (
    <section aria-labelledby="open-today" className="rules-band">
      <div className="band rules-grid">
        <div className="rules-head">
          <h2 id="open-today" className="display display-lg">
            What’s open today
          </h2>
          <p className="text-xl font-bold leading-snug">{verdict}.</p>
          <p>
            {LONG_DAY.format(day)}. Trout and salmon rules only. Bass, pike, walleye and other fish have their own seasons.
          </p>
          <p className="text-sm">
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
        </div>
        <div className="min-w-0">
          <p className="pb-3 text-sm">From upstream down, numbered as on the map.</p>
          <ul className="rules-list">
            {regs.reaches.map((reach, i) => {
              const today = reachToday(reach, day);
              return (
                <li key={`${reach.type} ${reach.name}`}>
                  <span className="rules-n display">{i + 1}</span>
                  <div className="min-w-0">
                    <h3 className="font-bold leading-snug">{reach.name}</h3>
                    <p className="text-sm">
                      {reach.type}
                      {reach.miles ? `, ${miles(reach.miles)}` : ""}
                    </p>
                    <ReachMark status={today.status} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold leading-snug">{describeToday(today)}</p>
                    {reach.type === "Lake" ? (
                      <p className="text-sm">{reachDetails(reach)[0]}</p>
                    ) : (
                      <details className="text-sm">
                        <summary className="w-fit cursor-pointer py-1 underline underline-offset-2">
                          Full rule<span className="sr-only"> for {reach.name}</span>
                        </summary>
                        <ul className="max-w-prose space-y-1 pt-1">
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
              <li>
                <span />
                <div className="min-w-0">
                  <h3 className="font-bold leading-snug">The rest of the line</h3>
                  <p className="text-sm">{regs.bareMiles < 0.75 ? "Under a mile" : `About ${Math.round(regs.bareMiles)} mi`}</p>
                  <ReachMark status="check" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold leading-snug">No rule shown.</p>
                  <p className="text-sm">{regs.bareNote ?? "The DNR’s regulation map shows no rule on this part of the line."}</p>
                </div>
              </li>
            ) : null}
          </ul>
        </div>
      </div>
    </section>
  );
}

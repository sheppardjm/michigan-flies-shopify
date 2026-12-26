import Link from "next/link";
import { Region, hatches, regionOffsetByRegion } from "@/data";
import { evaluateWindow, formatDate, type WindowStatus } from "@/lib/season";
import { fetchLatestConditions } from "@/lib/usgs";

/**
 * The hatch board: what is hatching now by region in the four-state
 * vocabulary (peak, hatching, approaching, finished), set by weight and scale
 * before color, and today's live water temperatures beneath. Server
 * component; gauge reads are cached for 30 minutes.
 */

const REGIONS: Region[] = ["southeast-lp", "southwest-lp", "northeast-lp", "northwest-lp", "upper-peninsula"];
/** Shorthand for the DNR fishing-report regions; the full names sit on the shelf below. */
const BOARD_LABELS: Record<Region, string> = {
  "southeast-lp": "Southeast Lower",
  "southwest-lp": "Southwest Lower",
  "northeast-lp": "Northeast Lower",
  "northwest-lp": "Northwest Lower",
  "upper-peninsula": "Upper Peninsula",
};

/** A few gauged rivers a planner recognizes, north to south; labels sized to the board. */
const BOARD_GAUGES: { siteId: string; label: string; riverId: string }[] = [
  { siteId: "04059000", label: "Escanaba", riverId: "escanaba" },
  { siteId: "04136500", label: "Au Sable, Mio", riverId: "au-sable-below-mio" },
  { siteId: "04124000", label: "Manistee", riverId: "manistee-upper" },
  { siteId: "04126195", label: "L. Manistee", riverId: "little-manistee" },
  { siteId: "04121970", label: "Muskegon", riverId: "muskegon-below-croton" },
  { siteId: "04101500", label: "St. Joseph", riverId: "st-joseph-berrien-springs" },
];

const STATE_ORDER: WindowStatus[] = ["peak", "active", "approaching", "off"];
const STATE_CLASS: Record<WindowStatus, string> = {
  peak: "state state-peak",
  active: "state state-hatching",
  approaching: "state state-approaching",
  off: "state state-finished",
};
const STATE_WORD: Record<WindowStatus, string> = {
  peak: "peak",
  active: "hatching",
  approaching: "approaching",
  off: "finished",
};
/** A hatch that ended within this many days is still listed, struck through. */
const FINISHED_GRACE_DAYS = 14;
const PER_REGION = 4;

export async function HatchBoard({ today }: { today: Date }) {
  const rows = REGIONS.map((region) => {
    const offset = regionOffsetByRegion.get(region)?.offsetDays ?? 0;
    const evaluated = hatches
      .filter((h) => !h.regions.length || h.regions.includes(region))
      .map((h) => {
        const e = evaluateWindow(h.window, today, offset);
        return { hatch: h, status: e.status, daysToEnd: e.daysToEnd };
      });
    const live = evaluated.filter((x) => x.status !== "off").sort((a, b) => STATE_ORDER.indexOf(a.status) - STATE_ORDER.indexOf(b.status)).slice(0, PER_REGION);
    // The most recently finished hatch, struck through, so the board shows what just ended.
    const finished = evaluated
      .filter((x) => x.status === "off" && x.daysToEnd < 0 && x.daysToEnd >= -FINISHED_GRACE_DAYS)
      .sort((a, b) => b.daysToEnd - a.daysToEnd)
      .slice(0, 1);
    return { region, offset, items: [...live, ...finished] };
  });

  let gauges: Awaited<ReturnType<typeof fetchLatestConditions>> | null = null;
  try {
    gauges = await fetchLatestConditions(BOARD_GAUGES.map((g) => g.siteId));
  } catch {
    gauges = null;
  }

  return (
    <section className="hatch-band" aria-labelledby="board-title">
      <div className="band">
        <div className="band-head">
          <h2 id="board-title" className="display display-lg">
            Hatching now
          </h2>
          <time dateTime={today.toISOString().slice(0, 10)} className="live text-lg">
            {formatDate(today)}
          </time>
        </div>

        <ul className="hatch-regions">
          {rows.map(({ region, offset, items }, i) => (
            <li key={region} className="plate-row" style={{ "--i": i } as React.CSSProperties}>
              <h3 className="font-semibold">{BOARD_LABELS[region]}</h3>
              <p className="font-mono text-xs text-cream-dim">{offset === 0 ? "Au Sable baseline" : `${offset > 0 ? "+" : ""}${offset} days`}</p>
              {items.length ? (
                <ul className="mt-4 grid justify-items-start gap-2.5">
                  {items.map(({ hatch, status }) => (
                    <li key={hatch.id}>
                      <Link href={`/hatches/${hatch.id}`} className="plate-link">
                        <span className={STATE_CLASS[status]}>{hatch.commonName}</span>
                        <span className="sr-only"> ({STATE_WORD[status]})</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="state mt-4 text-cream-dim">Quiet. Eggs, streamers, midges.</p>
              )}
            </li>
          ))}
        </ul>
        <dl className="hatch-key">
          <div>
            <dt className="state state-peak">peak</dt>
            <dd>best days</dd>
          </div>
          <div>
            <dt className="state state-hatching">hatching</dt>
            <dd>in the window</dd>
          </div>
          <div>
            <dt className="state state-approaching">approaching</dt>
            <dd>within two weeks</dd>
          </div>
          <div>
            <dt className="state state-finished">finished</dt>
            <dd>ended in the last two weeks</dd>
          </div>
        </dl>

        <div className="mt-12 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h3 className="display display-sm">Water today</h3>
          <p className="text-sm text-cream-dim">USGS gauges, provisional, in °F</p>
        </div>
        <ul className="water-today">
          {BOARD_GAUGES.map((g, i) => {
            const c = gauges?.get(g.siteId);
            const tempF = c?.waterTempF ?? null;
            const at = c?.observedAt ? new Date(c.observedAt) : null;
            return (
              <li key={g.siteId} className="plate-row" style={{ "--i": i + 5 } as React.CSSProperties}>
                <Link href={`/rivers/${g.riverId}`} className="plate-link">
                  {g.label}
                </Link>
                <span className="live">{tempF !== null ? `${tempF.toFixed(0)}°` : "—"}</span>
                <span className="font-mono text-xs text-cream-dim">
                  {tempF === null ? "no reading" : at ? at.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Detroit" }) : ""}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

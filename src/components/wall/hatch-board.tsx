import Link from "next/link";
import { Region, hatches, regionOffsetByRegion } from "@/data";
import { evaluateWindow, formatDate, type WindowStatus } from "@/lib/season";
import { fetchLatestConditions } from "@/lib/usgs";

/**
 * Plate 1, the hatch board: what is hatching now by region in the four-state
 * vocabulary (peak, hatching, approaching, finished), set by weight and scale
 * before color, and today's live water temperatures beneath. Server
 * component; gauge reads are cached for 30 minutes.
 */

const REGIONS: Region[] = ["southeast-lp", "southwest-lp", "northeast-lp", "northwest-lp", "upper-peninsula"];
/** Shorthand for the DNR fishing-report regions; the full names sit on the shelf below. */
const BOARD_LABELS: Record<Region, string> = {
  "southeast-lp": "SE Lower",
  "southwest-lp": "SW Lower",
  "northeast-lp": "NE Lower",
  "northwest-lp": "NW Lower",
  "upper-peninsula": "Upper Pen.",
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
    <section className="plate p-6 sm:p-7" aria-labelledby="board-title">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="board-title" className="plate-title text-xl sm:text-[1.4rem]">
          Hatching now
        </h2>
        <time dateTime={today.toISOString().slice(0, 10)} className="live text-[0.8125rem]">
          {formatDate(today)}
        </time>
      </div>
      <hr className="plate-rule mt-4 mb-4" />

      <ul className="space-y-3">
        {rows.map(({ region, offset, items }, i) => (
          <li key={region} className="plate-row grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3" style={{ "--i": i } as React.CSSProperties}>
            <div className="pt-0.5">
              <span className="plate-label block leading-tight">{BOARD_LABELS[region]}</span>
              <span className="mt-0.5 block font-mono text-[0.75rem] text-cream-dim">{offset === 0 ? "baseline" : `${offset > 0 ? "+" : ""}${offset} d`}</span>
            </div>
            {items.length ? (
              <ul className="flex flex-wrap gap-x-3 gap-y-2">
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
              <p className="state text-cream-dim">Quiet. Eggs, streamers, midges.</p>
            )}
          </li>
        ))}
      </ul>

      <hr className="plate-rule my-4" />
      <div className="flex items-baseline justify-between">
        <p className="plate-label">Water today</p>
        <p className="text-[0.8125rem] text-cream-dim">USGS, provisional</p>
      </div>
      <ul className="mt-2 grid grid-cols-1 gap-x-5 gap-y-1.5 min-[420px]:grid-cols-2">
        {BOARD_GAUGES.map((g, i) => {
          const c = gauges?.get(g.siteId);
          const tempF = c?.waterTempF ?? null;
          const at = c?.observedAt ? new Date(c.observedAt) : null;
          return (
            <li key={g.siteId} className="plate-row flex items-baseline justify-between gap-2 text-sm" style={{ "--i": i + 5 } as React.CSSProperties}>
              <Link href={`/rivers/${g.riverId}`} className="plate-link whitespace-nowrap text-[0.9375rem]">
                {g.label}
              </Link>
              <span className="live whitespace-nowrap text-[0.9375rem] leading-none">
                {tempF !== null ? `${tempF.toFixed(0)}°` : "—"}
                {at ? (
                  <span className="ml-1.5 text-[0.75rem] text-cream-dim">{at.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Detroit" }).replace(" ", "")}</span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>

      <hr className="plate-rule my-4" />
      <div className="flex items-end justify-between gap-4">
        <dl className="flex flex-wrap items-center gap-x-4 gap-y-2.5 text-[0.8125rem]">
          <div className="flex items-center gap-1.5">
            <dt className="state state-peak text-[0.8125rem]">peak</dt>
            <dd className="text-cream-dim">best days</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <dt className="state state-hatching text-[0.8125rem]">hatching</dt>
            <dd className="text-cream-dim">in the window</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <dt className="state state-approaching text-[0.8125rem]">approaching</dt>
            <dd className="text-cream-dim">within two weeks</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <dt className="state state-finished text-[0.8125rem]">finished</dt>
            <dd className="text-cream-dim">ended in the last two weeks</dd>
          </div>
        </dl>
        <p className="plate-folio shrink-0" aria-hidden="true">
          Plate 1
        </p>
      </div>
    </section>
  );
}

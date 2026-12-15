import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendChart } from "@/components/trend-chart";
import { STEADY_BAND, TREND_DAYS, type GaugeTrend, type RiverTrends, type SeriesView } from "@/lib/river-trends";

const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
const shortDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

function amount(v: number, unit: SeriesView["unit"]): string {
  return unit === "cfs" ? `${Math.round(v).toLocaleString("en-US")} cfs` : `${v.toFixed(1)} °F`;
}

/** A percent that never reads "10%" beside the word steady: one decimal near the band's edge. */
function percent(p: number): string {
  const a = Math.abs(p);
  return `${a >= 9.5 && a < 10.5 ? a.toFixed(1) : Math.round(a)}%`;
}

/** The reading in words: the last full day, its change over three days, and the window's high and low. */
function SeriesReading({ view, name }: { view: SeriesView; name: string }) {
  const t = view.trend;
  if (!t.latest) return null;
  const change = (() => {
    if (!t.change || !t.before) return "No reading three days before, so no change is given.";
    const { abs, pct } = t.change;
    if (abs === 0) return `Unchanged from three days before.`;
    const size = view.unit === "cfs" ? (pct === null ? amount(Math.abs(abs), "cfs") : percent(pct)) : `${Math.abs(abs).toFixed(1)} °F`;
    return `${abs > 0 ? "Up" : "Down"} ${size} from ${amount(t.before.value, view.unit)} three days before.`;
  })();
  const range =
    t.high && t.low && t.high.value !== t.low.value
      ? ` ${TREND_DAYS}-day high ${amount(t.high.value, view.unit)} on ${shortDate(t.high.date)}, low ${amount(t.low.value, view.unit)} on ${shortDate(t.low.date)}.`
      : "";
  return (
    <div className="space-y-1">
      <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
        <span className="font-medium">{name}</span>
        <span className="font-mono text-base tabular-nums">{amount(t.latest.value, view.unit)}</span>
        <span className="text-muted-foreground">
          {shortDate(t.latest.date)}
          {t.direction ? `, ${t.direction}` : ""}
        </span>
      </p>
      <p className="text-pretty text-xs leading-relaxed text-muted-foreground">
        {change}
        {range}
        {t.missing ? ` USGS has no value for ${t.missing} of these days.` : ""}
        {view.estimated.length ? ` USGS marks ${view.estimated.length} of them as estimated.` : ""}
      </p>
    </div>
  );
}

function GaugeBlock({ gauge }: { gauge: GaugeTrend }) {
  const series = [
    gauge.flow ? { key: "flow", view: gauge.flow, name: "Flow", label: `Daily mean flow at ${gauge.siteName}, cubic feet per second` } : null,
    gauge.temp
      ? {
          key: "temp",
          view: gauge.temp,
          name: gauge.relation === "proxy" ? "Water (proxy)" : "Water",
          label: `Daily mean water temperature at ${gauge.siteName}, degrees Fahrenheit`,
        }
      : null,
  ].filter((s) => s !== null);
  const rows = (gauge.flow ?? gauge.temp)!.points.map((p, i) => ({ date: p.date, flow: gauge.flow?.points[i]?.value ?? null, temp: gauge.temp?.points[i]?.value ?? null }));
  return (
    <section className="space-y-3" aria-label={gauge.siteName}>
      <h3 className="text-sm font-medium leading-snug">
        <a href={gauge.url} target="_blank" rel="noreferrer" className="underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
          {gauge.siteName}
        </a>
        {gauge.relation === "proxy" ? (
          <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
            A proxy for water temperature only: no gauge on this river reads it.
          </span>
        ) : null}
      </h3>
      {series.map((s) => (
        <div key={s.key} className="space-y-2">
          <SeriesReading view={s.view} name={s.name} />
          <TrendChart points={s.view.points} unit={s.view.unit} label={s.label} />
        </div>
      ))}
      <details className="trend-table text-xs">
        <summary className="cursor-pointer font-medium underline decoration-ink/30 underline-offset-4 hover:decoration-ink">Daily values</summary>
        <table className="mt-2 w-full tabular-nums">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th scope="col" className="py-1 pr-3 font-medium">
                Day
              </th>
              {gauge.flow ? (
                <th scope="col" className="py-1 pr-3 text-right font-medium">
                  Flow (cfs)
                </th>
              ) : null}
              {gauge.temp ? (
                <th scope="col" className="py-1 text-right font-medium">
                  Water (°F)
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody className="font-mono">
            {[...rows].reverse().map((r) => (
              <tr key={r.date} className="border-t border-ink/10">
                <th scope="row" className="py-1 pr-3 text-left font-sans font-normal">
                  {shortDate(r.date)}
                </th>
                {gauge.flow ? <td className="py-1 pr-3 text-right">{r.flow === null ? "—" : Math.round(r.flow).toLocaleString("en-US")}</td> : null}
                {gauge.temp ? <td className="py-1 text-right">{r.temp === null ? "—" : r.temp.toFixed(1)}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

/**
 * The river's last 30 days at its USGS gauges, beside the live readings: what
 * the water has been doing before the trip, in daily means. The page leaves it
 * out for a river with no gauge; the live panel already says so.
 */
export function RiverTrendsPanel({ trends }: { trends: RiverTrends }) {
  const provisional = trends.gauges.some((g) => g.flow?.provisional || g.temp?.provisional);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">The last {TREND_DAYS} days</CardTitle>
        <CardDescription>
          Daily means from USGS gauges, {longDate(trends.start)} to {longDate(trends.through)}
          {provisional ? ". Provisional: USGS may still revise them." : "."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {trends.gauges.map((g) => (
          <GaugeBlock key={`${g.relation}-${g.siteId}`} gauge={g} />
        ))}
        {trends.quiet.map((g) => (
          <p key={g.siteId} className="text-pretty text-sm leading-relaxed text-muted-foreground">
            <a href={g.url} target="_blank" rel="noreferrer" className="font-medium text-foreground underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
              {g.siteName}
            </a>{" "}
            has sent USGS no daily values in these {TREND_DAYS} days.
          </p>
        ))}
        {trends.errors.length ? <p className="text-xs text-muted-foreground">{trends.errors.join(" ")}</p> : null}
        {trends.gauges.length ? (
          <p className="border-t border-ink/10 pt-3 text-pretty text-xs leading-relaxed text-muted-foreground">
          Rising or falling means flow changed by {STEADY_BAND.flowPct}% or more, or water by {STEADY_BAND.tempF} °F or more, over three days; less reads as
          steady. That is our own reading rule, not a USGS category. Today&apos;s running value is left off until the day is over.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

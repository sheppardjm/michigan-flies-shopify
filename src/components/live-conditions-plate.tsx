import type { River } from "@/data";
import type { RiverConditions } from "@/lib/conditions";
import { GDD_BASES_F } from "@/lib/gdd";
import type { GaugeConditions } from "@/lib/usgs";

/**
 * The river page's live readings as a plate beside the lead: water temperature
 * and flow in gold numerals (gold is only for live readings, on teal), air
 * degree days beneath in cream, then every gauge on the river when there is
 * more than one. Reading times are Michigan time; a reading not from today
 * names its date, so a gauge that stopped reporting shows as stale.
 */

const TZ = "America/Detroit";

const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ });
const clock = (d: Date) =>
  d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: TZ,
  });
const shortDay = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

/** "4:30 PM" for a reading from today, else "last reading Dec 14, 4:30 PM", or the year when it is older than this one. */
function readingWhen(iso: string | null, now: Date): string | null {
  if (!iso) return null;
  const at = new Date(iso);
  if (dayKey(at) === dayKey(now)) return clock(at);
  const sameYear = dayKey(at).slice(0, 4) === dayKey(now).slice(0, 4);
  const date = at.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
    timeZone: TZ,
  });
  return `last reading ${sameYear ? `${date}, ${clock(at)}` : date}`;
}

function Reading({
  label,
  value,
  unit,
  source,
  when,
  href,
}: {
  label: string;
  value: string | null;
  unit: string;
  source?: string;
  when?: string | null;
  href?: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="plate-label">{label}</dt>
      <dd className="mt-2">
        {value !== null ? (
          <span className="live text-[1.75rem] leading-none">
            {value}
            <span className="ml-1 text-[0.8125rem] text-cream-dim">{unit}</span>
          </span>
        ) : (
          <span className="font-mono text-[1.75rem] leading-none text-cream-dim" aria-label="No reading">
            —
          </span>
        )}
      </dd>
      {source ? (
        <dd className="mt-2">
          <SourceLine source={source} href={href} when={when ?? null} />
        </dd>
      ) : null}
    </div>
  );
}

/** Where a reading came from, linked to its USGS gauge page, and when it was read. */
function SourceLine({ source, href, when }: { source: string; href?: string; when: string | null }) {
  return (
    <span className="block text-[0.8125rem] leading-snug text-cream-dim">
      {href ? (
        <a href={href} target="_blank" rel="noreferrer" className="plate-link text-cream-dim">
          {source}
        </a>
      ) : (
        source
      )}
      {when ? <span className="block font-mono text-[0.75rem]">{when}</span> : null}
    </span>
  );
}

export function LiveConditionsPlate({ conditions, river }: { conditions: RiverConditions; river: River }) {
  const { gdd, gauges, waterTempF, waterTempSource, errors } = conditions;
  const now = new Date(conditions.asOf);
  const nameOf = (siteId: string, fallback: string) =>
    river.gauges.find((g) => g.siteId === siteId)?.name ?? (siteId === river.proxyTempSiteId ? river.proxyTempSiteName : undefined) ?? fallback;
  const gaugeUrl = (siteId: string) => `https://waterdata.usgs.gov/monitoring-location/USGS-${siteId}/`;

  // Flow follows the water temperature's rule: the first gauge on the river that reports it.
  const flowGauge: GaugeConditions | undefined = gauges.find((g) => g.dischargeCfs !== null);
  const gauged = river.gauges.length > 0 || Boolean(river.proxyTempSiteId);
  const forecastThrough = gdd?.forecastEnd ? gdd.days.at(-1)?.date : undefined;
  const waterSource = waterTempSource
    ? {
        source: `${waterTempSource.proxy ? "Proxy: " : ""}${nameOf(waterTempSource.siteId, waterTempSource.siteName)}`,
        href: gaugeUrl(waterTempSource.siteId),
        when: readingWhen(waterTempSource.observedAt, now),
      }
    : { source: "No temperature gauge", href: undefined, when: null };
  const flowSource = flowGauge
    ? { source: nameOf(flowGauge.siteId, flowGauge.siteName), href: gaugeUrl(flowGauge.siteId), when: readingWhen(flowGauge.observedAt, now) }
    : { source: "No flow gauge", href: undefined, when: null };
  // One gauge read at one time gives both readings: name it once, under both.
  const shared = Boolean(waterTempSource && flowGauge && waterSource.href === flowSource.href && waterSource.when === flowSource.when);

  return (
    <section className="@container plate p-6 sm:p-7" aria-labelledby="live-title">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="live-title" className="plate-title text-xl">
          Live conditions
        </h2>
        <time dateTime={dayKey(now)} className="live text-[0.8125rem]">
          {now.toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
            timeZone: TZ,
          })}
        </time>
      </div>
      <hr className="plate-rule my-4" />

      <div className="grid gap-y-4 @2xl:grid-cols-2 @2xl:gap-x-10">
        {gauged ? (
          <div>
            <dl className="grid grid-cols-2 gap-x-5">
              <Reading label="Water" value={waterTempF !== null ? waterTempF.toFixed(0) : null} unit="°F" {...(shared ? {} : waterSource)} />
              <Reading label="Flow" value={flowGauge ? flowGauge.dischargeCfs!.toLocaleString("en-US") : null} unit="cfs" {...(shared ? {} : flowSource)} />
            </dl>
            {shared ? (
              <p className="mt-2">
                <SourceLine {...waterSource} />
              </p>
            ) : null}
          </div>
        ) : (
          <p className="text-pretty text-[0.9375rem] leading-relaxed">No USGS gauge reads this river&apos;s water temperature or flow.</p>
        )}

        <hr className="plate-rule @2xl:hidden" />

        <div>
          <p className="plate-label">Air degree days since Jan 1</p>
          <table className="mt-2 w-full table-fixed border-collapse">
            <caption className="sr-only">Air degree days accumulated since January 1 at three base temperatures, observed and forecast</caption>
            <thead>
              <tr className="text-[0.75rem] text-cream-dim">
                <th scope="col" className="w-[30%] pb-1 text-left font-normal">
                  Base
                </th>
                {GDD_BASES_F.map((base) => (
                  <th key={base} scope="col" className="pb-1 text-right font-mono font-normal">
                    {base}°F
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row" className="text-left text-[0.75rem] font-normal text-cream-dim">
                  {gdd?.observedThrough ? shortDay(gdd.observedThrough) : "Observed"}
                </th>
                {GDD_BASES_F.map((base) => (
                  <td key={base} className="text-right font-mono text-[1.0625rem] leading-snug">
                    {gdd ? Math.round(gdd.current[base]).toLocaleString("en-US") : "—"}
                  </td>
                ))}
              </tr>
              {gdd?.forecastEnd && forecastThrough ? (
                <tr className="text-cream-dim">
                  <th scope="row" className="pt-1 text-left text-[0.75rem] font-normal leading-tight">
                    {shortDay(forecastThrough)}
                    <span className="block">forecast</span>
                  </th>
                  {GDD_BASES_F.map((base) => (
                    <td key={base} className="pt-1 text-right align-top font-mono text-[0.8125rem]">
                      {Math.round(gdd.forecastEnd![base]).toLocaleString("en-US")}
                    </td>
                  ))}
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      {gauges.length > 1 ? (
        <>
          <hr className="plate-rule my-4" />
          <p className="plate-label">Gauges on this river</p>
          <ul className="mt-2.5 grid gap-x-8 gap-y-2.5 @2xl:grid-cols-2">
            {gauges.map((g) => {
              const when = readingWhen(g.observedAt, now);
              const stale = when?.startsWith("last reading");
              return (
                <li key={g.siteId} className="min-w-0 text-[0.875rem] leading-snug">
                  <a href={g.url} target="_blank" rel="noreferrer" className="plate-link">
                    {nameOf(g.siteId, g.siteName)}
                  </a>
                  <span className="mt-0.5 flex flex-wrap gap-x-2 text-[0.8125rem]">
                    <span className={stale ? "font-mono text-cream-dim" : "live"}>
                      {g.waterTempF !== null ? `${g.waterTempF.toFixed(1)} °F` : "no temp"}
                      {" · "}
                      {g.dischargeCfs !== null ? `${g.dischargeCfs.toLocaleString("en-US")} cfs` : "no flow"}
                    </span>
                    {stale ? <span className="font-mono text-[0.75rem] text-cream-dim">{when}</span> : null}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}

      <hr className="plate-rule my-4" />
      <p className="text-pretty text-[0.75rem] leading-relaxed text-cream-dim">
        Water and flow from USGS gauges; air degree days from gridMET at the river centroid, with the NWS forecast. Provisional data.
      </p>
      {errors.length ? (
        <div className="mt-3 text-[0.75rem] leading-relaxed" role="note">
          <p className="font-semibold">Some sources were unavailable</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-cream-dim">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

/** The plate's shape while the readings load, so the page does not jump when they arrive. */
export function LiveConditionsPlateSkeleton() {
  const bar = "rounded-sm bg-cream/10 motion-safe:animate-pulse";
  return (
    <section className="plate p-6 sm:p-7" aria-busy="true" aria-labelledby="live-title-loading">
      <h2 id="live-title-loading" className="plate-title text-xl">
        Live conditions
      </h2>
      <hr className="plate-rule my-4" />
      <div className="grid grid-cols-2 gap-x-5">
        {[0, 1].map((i) => (
          <div key={i} className="space-y-2">
            <div className={`${bar} h-3 w-12`} />
            <div className={`${bar} h-7 w-20`} />
            <div className={`${bar} h-3 w-28`} />
          </div>
        ))}
      </div>
      <hr className="plate-rule my-4" />
      <div className={`${bar} h-3 w-40`} />
      <div className="mt-3 grid grid-cols-3 gap-x-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`${bar} h-5`} />
        ))}
      </div>
      <hr className="plate-rule my-4" />
      <div className={`${bar} h-3 w-full`} />
    </section>
  );
}

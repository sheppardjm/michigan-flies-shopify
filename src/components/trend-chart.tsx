"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { TrendPoint } from "@/lib/river-trends";

/**
 * Thirty days of one daily reading at one gauge: a 2px Lake Steel line over
 * hairline rules, the last full day as a dot, missing days left as gaps (no
 * line is drawn across them). Pointer or arrow keys move a crosshair that
 * reads out the day; the table under the panel carries every value without it.
 *
 * The plot stretches to its box, so lines and dots are drawn with
 * non-scaling strokes and every label is HTML set by percentage.
 */

const H = 100;

/** Round steps of 1, 2, 2.5 or 5 times a power of ten, at most `max` rules across the range. */
function ticks(lo: number, hi: number, max = 4): number[] {
  const span = Math.max(hi - lo, Math.abs(hi) * 0.02, 1e-9);
  const raw = span / (max - 1);
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => Math.ceil(hi / s) - Math.floor(lo / s) + 1 <= max) ?? 10 * pow;
  const out: number[] = [];
  for (let v = Math.floor(lo / step) * step; v <= Math.ceil(hi / step) * step + step / 2; v += step) out.push(Number(v.toFixed(6)));
  return out;
}

const shortDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

function Dot({ at, small = false }: { at: string; small?: boolean }) {
  return (
    <>
      <path d={`${at}h0.001`} className={small ? "trend-ring trend-ring-small" : "trend-ring"} vectorEffect="non-scaling-stroke" />
      <path d={`${at}h0.001`} className={small ? "trend-dot trend-dot-small" : "trend-dot"} vectorEffect="non-scaling-stroke" />
    </>
  );
}

export function TrendChart({ points, unit, label }: { points: TrendPoint[]; unit: string; label: string }) {
  const known = points.filter((p): p is { date: string; value: number } => p.value !== null);
  const values = known.map((p) => p.value);
  // A floor under the plotted range, so a degree's wiggle or a few cfs never fills the plot like a flood:
  // at least 4 °F of water, or a quarter of the flow.
  const [lo, hi] = (() => {
    const [a, b] = [Math.min(...values), Math.max(...values)];
    const floor = unit === "cfs" ? b * 0.25 : 4;
    if (b - a >= floor) return [a, b];
    const mid = (a + b) / 2;
    const bottom = Math.max(unit === "cfs" ? 0 : -Infinity, mid - floor / 2);
    return [bottom, bottom + floor];
  })();
  const rules = useMemo(() => ticks(lo, hi), [lo, hi]);
  const [y0, y1] = [rules[0], rules.at(-1)!];
  const n = points.length;
  const W = Math.max(n - 1, 1);
  const x = (i: number) => i;
  const y = (v: number) => H - ((v - y0) / (y1 - y0 || 1)) * H;
  const fmt = (v: number) => (unit === "cfs" ? `${Math.round(v).toLocaleString("en-US")} cfs` : `${v.toFixed(1)} ${unit}`);
  const tick = (v: number) => (unit === "cfs" ? v.toLocaleString("en-US") : `${v}°`);

  // Runs of consecutive days with values; a lone day between gaps is drawn as a dot.
  const runs: { i: number; v: number }[][] = [];
  points.forEach((p, i) => {
    if (p.value === null) return;
    const last = runs.at(-1);
    if (last && last.at(-1)!.i === i - 1) last.push({ i, v: p.value });
    else runs.push([{ i, v: p.value }]);
  });
  const line = runs
    .filter((r) => r.length > 1)
    .map((r) => r.map((p, k) => `${k ? "L" : "M"}${x(p.i)} ${y(p.v).toFixed(2)}`).join(""))
    .join("");
  const lone = runs.filter((r) => r.length === 1).map((r) => r[0]);
  const lastIndex = points.findLastIndex((p) => p.value !== null);

  const [at, setAt] = useState<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const readout = useId();
  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const r = boxRef.current?.getBoundingClientRect();
    if (!r || r.width === 0) return;
    setAt(Math.min(n - 1, Math.max(0, Math.round(((e.clientX - r.left) / r.width) * W))));
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, (i: number) => number> = {
      ArrowLeft: (i) => i - 1,
      ArrowRight: (i) => i + 1,
      Home: () => 0,
      End: () => n - 1,
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    setAt((i) => Math.min(n - 1, Math.max(0, move(i ?? lastIndex))));
  };
  const shown = at === null ? null : points[at];
  const pct = (i: number) => `${(x(i) / W) * 100}%`;

  return (
    <figure className="trend-chart" data-reading={shown ? "" : undefined}>
      <div
        ref={boxRef}
        className="trend-plot"
        tabIndex={0}
        role="group"
        aria-label={`${label}, ${shortDate(points[0].date)} to ${shortDate(points[n - 1].date)}. Arrow keys read one day at a time.`}
        aria-describedby={readout}
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}
        onKeyDown={onKey}
        onBlur={() => setAt(null)}
      >
        {rules.map((v) => (
          <span key={v} className="trend-tick" style={{ top: `${y(v)}%` }} aria-hidden="true">
            {tick(v)}
          </span>
        ))}
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="trend-svg" aria-hidden="true" focusable="false">
          {rules.map((v) => (
            <path key={v} d={`M0 ${y(v)}H${W}`} className="trend-rule" vectorEffect="non-scaling-stroke" />
          ))}
          {shown ? <path d={`M${x(at!)} 0V${H}`} className="trend-cross" vectorEffect="non-scaling-stroke" /> : null}
          <path d={line} className="trend-line" vectorEffect="non-scaling-stroke" />
          {/* Dots are zero-length round-capped strokes, so they stay round however the plot is stretched; each sits in a card-colored ring. */}
          {lone.map((p) => (
            <Dot key={p.i} at={`M${x(p.i)} ${y(p.v)}`} small />
          ))}
          {lastIndex >= 0 ? <Dot at={`M${x(lastIndex)} ${y(points[lastIndex].value!)}`} /> : null}
          {shown?.value != null ? <Dot at={`M${x(at!)} ${y(shown.value)}`} /> : null}
        </svg>
        {shown ? (
          <div className="trend-tip" style={at! > W * 0.6 ? { right: `calc(100% - ${pct(at!)} + 8px)` } : { left: `calc(${pct(at!)} + 8px)` }}>
            <strong className="font-mono">{shown.value === null ? "No value" : fmt(shown.value)}</strong>
            <span>{shortDate(shown.date)}</span>
          </div>
        ) : null}
      </div>
      <figcaption className="trend-axis" aria-hidden="true">
        <span>{shortDate(points[0].date)}</span>
        <span>{shortDate(points[n - 1].date)}</span>
      </figcaption>
      <p id={readout} className="sr-only" aria-live="polite">
        {shown ? `${longDate(shown.date)}: ${shown.value === null ? "no value" : fmt(shown.value)}` : ""}
      </p>
    </figure>
  );
}

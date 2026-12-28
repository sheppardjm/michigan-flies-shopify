import { REACH_CORE_WIDTH, REACH_STYLE } from "@/lib/reach-style";
import { stateMap, type RiverToday } from "@/lib/open-today";
import type { ReachStatus } from "@/lib/river-regs";

const ORDER: ReachStatus[] = ["check", "closed", "release", "open"];
const WIDTH = 0.72;
const dashes = (d: [number, number] | undefined, w: number) => d?.map((n) => +(n * w).toFixed(2)).join(" ");

/** Michigan drawn by its rivers, each stretch in the same line the river pages use for what it allows today. */
export function OpenStateMap({ day, title }: { day: Date; title: string }) {
  const { width, height, land, lines } = stateMap(day);
  return (
    <svg viewBox={`-1 -1 ${width + 2} ${height + 2}`} role="img" aria-label={title} className="open-map">
      <path d={land} className="open-map-land" />
      {ORDER.filter((s) => lines[s]).map((s) => {
        const { color, dash, core } = REACH_STYLE[s];
        return (
          <g key={s} fill="none" strokeLinejoin="round">
            <path d={lines[s]} stroke={`var(${color})`} strokeWidth={WIDTH} strokeDasharray={dashes(dash, WIDTH)} />
            {core ? <path d={lines[s]} stroke={`var(${core.color})`} strokeWidth={WIDTH * REACH_CORE_WIDTH} strokeDasharray={dashes(core.dash, WIDTH * REACH_CORE_WIDTH)} /> : null}
          </g>
        );
      })}
    </svg>
  );
}

/** A river's word for today as a shape: full, half, empty, or a question. */
export function TodayMark({ word }: { word: RiverToday }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className={`today-mark today-mark-${word}`}>
      {word === "check" ? <path d="M5 5.5a3 3 0 1 1 4.300 2.700C8.400 8.700 8 9.200 8 10.400M8 13v1" /> : <circle cx="8" cy="8" r="5.800" />}
      {word === "special" ? <circle cx="8" cy="8" r="1.500" /> : null}
      {word === "part" ? <path d="M8 2.200a5.800 5.800 0 0 0 0 11.600z" className="today-mark-half" /> : null}
      {word === "closed" ? <path d="M4.200 11.800L11.800 4.200" /> : null}
    </svg>
  );
}

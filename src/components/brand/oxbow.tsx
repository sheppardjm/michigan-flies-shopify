import { cn } from "@/lib/utils";

/**
 * The shop's mark: a river that bends into an M, cut through a solid block.
 * One color, taken from the text color. The river is a hole, so whatever is
 * behind the badge shows through it. The same artwork is in public/brand and
 * src/app/icon.svg.
 */
export function OxbowBadge({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true" className={cn("block", className)}>
      <path d="M20 0H80A20 20 0 0 1 100 20V75H91A8 8 0 0 1 83 67V33.5A16.5 16.5 0 0 0 50 33.5A16.5 16.5 0 0 0 17 33.5V67A8 8 0 0 1 9 75H0V20A20 20 0 0 1 20 0ZM.64 85H9A18 18 0 0 0 27 67V33.5A6.5 6.5 0 0 1 40 33.5V53A10 10 0 0 0 60 53V33.5A6.5 6.5 0 0 1 73 33.5V67A18 18 0 0 0 91 85H99.36A20 20 0 0 1 80 100H20A20 20 0 0 1 .64 85Z" />
    </svg>
  );
}

/** The Oxbow's river let out of its badge, four bends of it, running off both edges of whatever holds it. */
export function OxbowRiver({ className }: { className?: string }) {
  const bend = "M0 87H4A13 13 0 0 0 17 74V28.5A13.75 13.75 0 0 1 44.5 28.5V54A5.5 5.5 0 0 0 55.5 54V28.5A13.75 13.75 0 0 1 83 28.5V74A13 13 0 0 0 96 87H100";
  return (
    <svg viewBox="0 0 400 100" aria-hidden="true" focusable="false" className={cn("block", className)} fill="none" stroke="currentColor" strokeWidth="11">
      {[0, 100, 200, 300].map((x, i) => (
        <path key={x} d={bend} transform={`translate(${x})`} pathLength={1} style={{ "--i": i } as React.CSSProperties} />
      ))}
    </svg>
  );
}

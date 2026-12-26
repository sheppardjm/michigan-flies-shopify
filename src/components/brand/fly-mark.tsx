import type { ReactNode } from "react";
import type { FlyCategory } from "@/data";
import { cn } from "@/lib/utils";

/**
 * One bold mark for each kind of fly, drawn to sit beside the Oxbow: solid
 * shapes and one heavy line, in a single color taken from the text. Every fly
 * is tied on the same hook, eye to the right. Decorative: the name of the
 * category is always in words beside it.
 */
const line = { fill: "none", stroke: "currentColor", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

const HOOK = (
  <>
    <path d="M97 42H40C18 42 18 76 40 76C49 76 53 70 53 62" {...line} strokeWidth="5" />
    <path d="M53 55L61 67H50Z" fill="currentColor" />
    <circle cx="102" cy="42" r="4.5" {...line} strokeWidth="3.5" />
  </>
);

/** Body rings with open water between them. */
const RINGS = <path d="M40 38H46V46H40ZM49 36.5H55V47.5H49ZM58 35H64V49H58ZM67 34H73V50H67Z" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />;

const MARKS: Record<FlyCategory, ReactNode> = {
  // Upright wing, hackle and a long split tail: a Hex dun on the water.
  dry: (
    <>
      <path d="M38 40L8 26M38 42L7 40" {...line} strokeWidth="3" />
      <path d="M38 38L76 34V50L38 45Z" fill="currentColor" />
      <path d="M70 38C59 26 58 10 66 3C78 8 85 22 80 38Z" fill="currentColor" />
      <path d="M84 40L80 60M86 40L89 61M88 40L97 57M85 40L91 20M87 40L100 25" {...line} strokeWidth="3" />
    </>
  ),
  // Shuck trailing below, a tuft of wing held above the film.
  emerger: (
    <>
      <path d="M36 46C26 48 16 56 12 66M36 49C30 54 26 62 25 70" {...line} strokeWidth="3" />
      <path d="M34 42C44 36 60 34 76 35V50C60 51 46 51 34 48Z" fill="currentColor" />
      <path d="M78 34C72 24 72 12 76 5M82 34C82 22 83 12 86 4M86 35C90 26 94 17 98 11" {...line} strokeWidth="5" />
      <path d="M76 36H90V50H76Z" fill="currentColor" />
    </>
  ),
  nymph: (
    <>
      <path d="M38 40L13 28M38 43L11 42" {...line} strokeWidth="3" />
      {RINGS}
      <path d="M74 32C80 26 88 28 91 34V49C86 54 78 54 74 51Z" fill="currentColor" />
      <path d="M77 50L70 63M83 51L82 66M88 49L95 62" {...line} strokeWidth="3.5" />
    </>
  ),
  // A caddis worm, curled round the bend.
  larva: (
    <>
      <path d="M88 38C68 24 38 26 27 45C22 55 26 66 34 72" {...line} strokeWidth="15" strokeLinecap="butt" strokeDasharray="10 3" />
      <circle cx="91" cy="41" r="9" fill="currentColor" />
    </>
  ),
  // Soft hackle and wing, swept back by the swing.
  wet: (
    <>
      <path d="M40 38L78 35V49L40 46Z" fill="currentColor" />
      <path d="M86 34C66 10 36 8 16 18C36 22 56 28 78 36Z" fill="currentColor" />
      <path d="M86 47C78 55 72 60 64 63M89 47C84 57 80 63 74 69M91 46C90 57 89 63 86 71" {...line} strokeWidth="3.5" />
    </>
  ),
  // A baitfish: one long body past the hook, with an eye.
  streamer: (
    <path
      fillRule="evenodd"
      fill="currentColor"
      d="M99 40C84 18 56 16 30 28L4 14C10 26 11 38 6 52L32 44C52 54 82 56 99 40ZM80.5 33A4.5 4.5 0 1 0 89.5 33A4.5 4.5 0 1 0 80.5 33Z"
    />
  ),
  // The Glo Bug, with its blood dot.
  egg: <path fillRule="evenodd" fill="currentColor" d="M45 38A27 27 0 1 0 99 38A27 27 0 1 0 45 38ZM72 27A8 8 0 1 0 88 27A8 8 0 1 0 72 27Z" />,
  // A hopper: head, folded wing, and the kicker leg.
  terrestrial: (
    <>
      <path d="M94 34C90 26 78 25 72 30L16 38C14 44 18 49 26 49H84C93 49 97 42 94 34Z" fill="currentColor" />
      <path d="M68 44L50 12L28 62M82 48L86 64M74 48L70 63" {...line} strokeWidth="5" />
      <path d="M89 29C94 20 101 14 109 13" {...line} strokeWidth="2.8" />
    </>
  ),
  mouse: (
    <>
      <path d="M32 40C16 38 8 47 10 59C11 66 8 71 4 74" {...line} strokeWidth="4.5" />
      <path fillRule="evenodd" fill="currentColor" d="M103 45C97 34 90 28 82 26C82 16 70 13 65 21C48 14 28 24 27 43C27 51 32 54 39 54H88C95 54 101 51 103 45ZM83.8 37A3.2 3.2 0 1 0 90.2 37A3.2 3.2 0 1 0 83.8 37Z" />
    </>
  ),
  worm: <path d="M110 60C100 63 96 54 90 42C84 30 74 32 68 42C62 52 50 52 44 42C38 30 24 30 18 42C15 49 12 53 7 52" {...line} strokeWidth="9" />,
  // The marabou jig: a ball of lead and feathers that will not hold still.
  attractor: (
    <>
      <circle cx="87" cy="42" r="12.5" fill="currentColor" />
      <path d="M78 31C56 16 34 28 4 14C14 26 22 30 34 33C22 36 12 36 2 32C12 44 22 46 36 44C28 49 20 52 10 52C30 60 58 60 78 53Z" fill="currentColor" />
    </>
  ),
};

export function FlyMark({ category, className }: { category: FlyCategory; className?: string }) {
  return (
    <svg viewBox="0 0 120 80" aria-hidden="true" focusable="false" className={cn("block", className)}>
      {HOOK}
      {MARKS[category]}
    </svg>
  );
}

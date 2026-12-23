"use client";

import dynamic from "next/dynamic";
import { Maximize2, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { RiverMapLiveProps } from "@/components/river-map-live";

const LiveMap = dynamic<RiverMapLiveProps>(() => import("@/components/river-map-live").catch(() => ({ default: Failed })), { ssr: false });

/** Stands in when the map's code will not load. */
function Failed({ onFail }: RiverMapLiveProps) {
  return <span ref={(el) => void (el && onFail())} />;
}

type Phase = "still" | "opening" | "open" | "failed";

/**
 * A river plate's picture and the key under it. The still is all a page loads;
 * pressing it, or the button in the key, lays the live map over it in place.
 * The still stays put until the map has drawn, so nothing blinks or moves.
 */
export function RiverPlateStage({
  still,
  legend,
  link,
  map,
}: {
  still: React.ReactNode;
  legend: React.ReactNode;
  link: React.ReactNode;
  map: Omit<RiverMapLiveProps, "onReady" | "onFail" | "className">;
}) {
  const [phase, setPhase] = useState<Phase>("still");
  const button = useRef<HTMLButtonElement>(null);
  const active = phase === "opening" || phase === "open";
  const toggle = () => {
    setPhase(active ? "still" : "opening");
    if (active) button.current?.focus({ preventScroll: true });
  };

  return (
    <>
      <div className="relative aspect-[4/3] overflow-hidden bg-[oklch(0.72_0.035_140)] md:aspect-[1120/500]">
        <div aria-hidden className={phase === "open" ? "invisible" : undefined}>
          {still}
        </div>
        {phase === "open" ? null : (
          // A pointer's shortcut to the button below, which is the one the keyboard and screen readers get.
          <button type="button" tabIndex={-1} aria-hidden onClick={() => phase !== "opening" && toggle()} className="absolute inset-0 cursor-zoom-in" />
        )}
        {active ? (
          <LiveMap
            {...map}
            onReady={() => setPhase("open")}
            onFail={() => setPhase("failed")}
            className={phase === "open" ? "opacity-100 transition-opacity duration-300" : "pointer-events-none opacity-0"}
          />
        ) : null}
      </div>
      <figcaption className="flex flex-col gap-3 border-t border-ink/15 px-4 py-3 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:px-5">
        {legend}
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <Button ref={button} type="button" onClick={toggle} aria-busy={phase === "opening"}>
            {active ? <X aria-hidden data-icon="inline-start" /> : <Maximize2 aria-hidden data-icon="inline-start" />}
            {phase === "opening" ? "Opening the map" : phase === "open" ? "Close the map" : "Explore the map"}
          </Button>
          {link}
        </div>
      </figcaption>
      <p role="status" className={phase === "failed" ? "px-4 pb-3 text-sm lg:px-5" : "sr-only"}>
        {phase === "failed" ? "The map didn’t load. Try again, or open the spot in Google Maps." : phase === "open" ? "The map is open." : ""}
      </p>
    </>
  );
}

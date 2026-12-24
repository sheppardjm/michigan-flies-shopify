"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import type { AtlasData } from "@/lib/river-atlas-data";

/** Tailwind's lg: where the plate has room for its region key and a card beside the map. */
const WIDE = "(min-width: 1024px)";

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** The map's code and its data, fetched together and only when a wide screen draws it. */
const LazyAtlas = dynamic(
  async () => {
    try {
      const [{ RiverAtlas }, data] = await Promise.all([
        import("@/components/river-atlas"),
        fetch("/rivers/map/atlas.json").then((res) => {
          if (!res.ok) throw new Error(`River map data: ${res.status}`);
          return res.json() as Promise<AtlasData>;
        }),
      ]);
      return function Atlas({ intro }: { intro: React.ReactNode }) {
        return <RiverAtlas data={data} intro={intro} embedded />;
      };
    } catch {
      return Unavailable;
    }
  },
  { ssr: false, loading: () => <Frame>Unfolding the map.</Frame> },
);

/**
 * The river map on the Rivers page. Wide screens get it in place; below 1024
 * pixels nothing is drawn or fetched, and the page's button leads to the map's
 * own page. The frame holds the map's room from the first paint, so the river
 * list never jumps when the map arrives.
 */
export function RiverAtlasInline({ intro }: { intro: React.ReactNode }) {
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
  return wide ? <LazyAtlas intro={intro} /> : <Frame>Unfolding the map.</Frame>;
}

/** The map's own rows, empty: the title and river list, the fish, the months, the plate. */
function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <div className="h-12" />
      <div className="h-[82.5px]" />
      <div className="atlas-plate grid place-items-center text-sm text-muted-foreground">
        <p>{children}</p>
      </div>
    </div>
  );
}

function Unavailable() {
  return (
    <Frame>
      The map didn&apos;t load. The rivers are still listed below, or{" "}
      <Link href="/rivers/map" className="font-medium text-ink underline underline-offset-4">
        try the map on its own page
      </Link>
      .
    </Frame>
  );
}

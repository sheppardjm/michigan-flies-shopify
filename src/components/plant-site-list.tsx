import { fishList, plantYears, type PlantSites } from "@/lib/plant-sites";

/** The map's plant sites in words, for anyone who can't press the marks. */
export function PlantSiteList({ plants }: { plants: PlantSites }) {
  if (!plants.sites.length) return null;
  const loose = plants.sites.filter((s) => !s.p).length;
  return (
    <details className="rounded-lg border border-border p-3 text-sm">
      <summary className="cursor-pointer font-medium">Where fish were planted ({plants.sites.length})</summary>
      <p className="mt-2 max-w-prose text-muted-foreground">These are places the DNR put fish in, not access sites. {loose === plants.sites.length ? "None is marked on the map" : loose ? "Each is marked on the map, good to about a mile, unless it says otherwise" : "Each is marked on the map, good to about a mile"}. The DNR files a plant by survey section, not by the exact spot, and its file starts in 1979.</p>
      <ul className="mt-2 divide-y divide-border">
        {plants.sites.map((s) => (
          <li key={`${s.name} ${s.p ?? s.first}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-1.5">
            <span>
              <span className="font-medium">{s.name}</span> <span className="text-muted-foreground">{fishList(s.fish)}{s.p ? "" : " (not on the map)"}</span>
            </span>
            <span className="font-mono text-xs text-muted-foreground">{plantYears(s)}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

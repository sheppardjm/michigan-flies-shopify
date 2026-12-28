import { Award } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MASTER_YEARS, masterByFish, type MasterCatch } from "@/lib/master-angler";

/** For a river or lake card: one badge per fish on the DNR's Master Angler list, with the longest. Nothing where there are none. */
export function MasterAnglerBadges({ catches }: { catches: MasterCatch[] }) {
  if (!catches.length) return null;
  return (
    <div className="space-y-1.5">
      <p className="text-sm text-muted-foreground">
        Master Angler fish since {MASTER_YEARS.from}, longest
      </p>
      <div className="flex flex-wrap gap-1">
        {masterByFish(catches).map((f) => (
          <Badge key={f.fish} className="text-[0.75rem]">
            <Award aria-hidden="true" />
            {f.fish} {f.longest.inches} in
          </Badge>
        ))}
      </div>
    </div>
  );
}

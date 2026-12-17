import { Badge } from "@/components/ui/badge";
import type { WindowStatus } from "@/lib/season";
import { cn } from "@/lib/utils";

const LABELS: Record<WindowStatus, string> = {
  peak: "Peak",
  active: "Hatching",
  approaching: "Starting soon",
  off: "Out of season",
};

/**
 * Weight and scale carry the state before color: peak is boldest on coral
 * (coral is reserved for in season now), hatching semibold on olive,
 * starting soon medium on a keyline, out of season regular and quiet.
 */
const STYLES: Record<WindowStatus, string> = {
  peak: "border-coral bg-coral font-bold text-ink",
  active: "border-olive/60 bg-olive-soft font-semibold text-olive-ink",
  approaching: "border-input bg-paper font-medium text-ink",
  off: "border-transparent bg-wash font-normal text-ink-2",
};

export function StatusBadge({ status, className }: { status: WindowStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn(STYLES[status], className)}>
      {LABELS[status]}
    </Badge>
  );
}

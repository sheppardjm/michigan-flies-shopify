import type { FlyCategory } from "@/data";
import { FlyMark } from "@/components/brand/fly-mark";
import { cn } from "@/lib/utils";

/**
 * Stands in for a pattern photograph we do not have yet: the bold mark for
 * the fly's category on the page wash. Honest about what it is, and better
 * than an empty box or someone else's photograph. Replaced the moment a bench
 * photo lands.
 */
export function FlyPlaceholder({ category, name, className, compact = false }: { category: FlyCategory; name: string; className?: string; compact?: boolean }) {
  return (
    <div className={cn("fly-placeholder", compact && "fly-placeholder-compact", className)} role="img" aria-label={`${name}: no photograph yet`}>
      <FlyMark category={category} className="fly-placeholder-art" />
      {!compact ? <p className="fly-placeholder-label">Bench photo coming</p> : null}
    </div>
  );
}

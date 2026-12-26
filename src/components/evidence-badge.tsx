import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { EVIDENCE_LABELS, type Evidence } from "@/data";
import { cn } from "@/lib/utils";

/**
 * The grade is set in the type itself: S solid (a filled teal square, the
 * heaviest letter), A regular (a teal keyline, a regular letter), I hairline
 * (a dashed hairline, a light italic letter). Weight carries it before color.
 */
const STYLES: Record<Evidence, string> = {
  S: "border-teal bg-teal font-extrabold text-cream in-[.page-head]:border-cream in-[.page-head]:bg-cream in-[.page-head]:text-ink",
  A: "border-teal bg-paper font-normal text-teal",
  I: "border-dashed border-ink-2/70 bg-paper font-light italic text-ink-2",
};

export function EvidenceBadge({ evidence, className }: { evidence: Evidence; className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant="outline" className={cn("size-6 min-h-0 rounded-[3px] px-0 py-0 text-[0.8125rem] leading-none [font-stretch:112.5%]", STYLES[evidence], className)} aria-label={EVIDENCE_LABELS[evidence]}>
          {evidence}
        </Badge>
      </TooltipTrigger>
      <TooltipContent>{EVIDENCE_LABELS[evidence]}</TooltipContent>
    </Tooltip>
  );
}

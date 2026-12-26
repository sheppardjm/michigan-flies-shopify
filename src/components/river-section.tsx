import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A section of a river page: its title and lead in the left column, what it holds in the wide one. One column on phones. */
export function RiverSection({ id, title, lead, children, className }: { id: string; title: ReactNode; lead?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={cn("river-section", className)}>
      <div className="river-section-head">
        <h2 id={id} className="display display-md">
          {title}
        </h2>
        {lead ? <div className="river-section-lead">{lead}</div> : null}
      </div>
      <div className="min-w-0 space-y-4">{children}</div>
    </section>
  );
}

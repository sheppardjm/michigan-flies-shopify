"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/nav";


/** The primary links, marking the section the reader is in. */
export function SiteNav({ className, label }: { className?: string; label: string }) {
  const pathname = usePathname();
  return (
    <nav className={className} aria-label={label}>
      {NAV.map((item) => {
        const here = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link key={item.href} href={item.href} aria-current={here ? "page" : undefined}>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

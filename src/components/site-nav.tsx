"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const NAV = [
  { href: "/quiz", label: "Fly finder" },
  { href: "/calendar", label: "Hatch calendar" },
  { href: "/rivers", label: "Rivers" },
  { href: "/hatches", label: "Hatches" },
  { href: "/flies", label: "Flies" },
  { href: "/species", label: "Fish" },
  { href: "/shop", label: "Shop" },
  { href: "/faq", label: "FAQ" },
] as const;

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

import Link from "next/link";
import { Menu, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SiteSearch } from "@/components/site-search";
import { SiteNav } from "@/components/site-nav";
import { OxbowBadge } from "@/components/brand/oxbow";

/** The marine header: the Oxbow badge and the name, the sections, search and cart. */
export function SiteHeader() {
  return (
    <header className="site-header sticky top-0 z-40">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-2 px-4 lg:px-8 lg:gap-4">
        <Link href="/" className="site-brand shrink-0 pr-2" aria-label="Michigan Flies home">
          <OxbowBadge className="site-brand-mark" />
          <span className="wordmark md:max-lg:hidden" aria-hidden="true">
            Michigan Flies
          </span>
        </Link>
        <SiteNav className="site-nav ml-auto hidden items-center md:flex" label="Primary" />
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <SiteSearch />
          <Button asChild variant="ghost" size="icon-sm" aria-label="Cart" className="text-cream hover:bg-cream/15 hover:text-cream">
            <Link href="/cart">
              <ShoppingBag />
            </Link>
          </Button>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Open menu" className="text-cream hover:bg-cream/15 hover:text-cream md:hidden">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 bg-paper text-ink">
              <SheetTitle className="flex items-center gap-2.5 px-5 pt-5 text-teal">
                <OxbowBadge className="size-7 text-marine" />
                <span className="wordmark text-[0.95rem]">Michigan Flies</span>
              </SheetTitle>
              <SiteNav className="site-nav-mobile flex flex-col px-5 pb-6" label="Mobile" />
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

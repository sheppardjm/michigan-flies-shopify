import Link from "next/link";
import { NAV } from "@/lib/nav";
import { OxbowRiver } from "@/components/brand/oxbow";

/** The foot of every page: the river running out, the name from edge to edge, how the timing works, and where the numbers come from. */
export function SiteFooter() {
  return (
    <footer className="site-footer mt-auto">
      <OxbowRiver className="footer-river" />
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-10 px-4 lg:px-8 pt-14 pb-12 text-sm md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <p className="display display-sm max-w-[18rem]">Hand-tied for Michigan rivers. The fish have the final say.</p>
          <nav aria-label="Footer">
            <ul className="grid max-w-xs grid-cols-2 gap-x-6 gap-y-2 text-base font-medium">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="min-w-0 space-y-2.5">
          <p className="label-caps">How the timing works</p>
          <p className="leading-relaxed md:max-w-prose">
            Hatch windows start from Au Sable and Manistee charts and shift by river, then adjust to live USGS water temperature and growing degree days from gridMET. Every claim carries a tag: S for scientific, A for angler consensus, I for our inference. The bugs are not bound by any of it.{" "}
            <Link href="/about-the-data" className="underline">
              Read about the data
            </Link>
            .
          </p>
        </div>
        <div className="min-w-0 space-y-2.5">
          <p className="label-caps">Regulations and credits</p>
          <p className="leading-relaxed md:max-w-prose">
            Gear rules quoted here come from the 2026 Michigan Fishing Regulations digest and can change; confirm with the current DNR guide before you
            fish.{" "}
            <Link href="/spawn" className="underline">
              Where spawn is legal bait
            </Link>
            . Insect photographs are Creative Commons from iNaturalist observers, credited on each page. Stocking history is from the Michigan DNR
            Fish Stocking Database.
          </p>
          <p>
            <Link href="/privacy" className="underline">
              Privacy
            </Link>
            {" · "}
            <Link href="/terms" className="underline">
              Terms
            </Link>
          </p>
        </div>
      </div>
      <p className="footer-name" aria-hidden="true">
        <svg viewBox="0 0 1000 78" focusable="false">
          <text x="500" y="76" textAnchor="middle" textLength="1000" lengthAdjust="spacingAndGlyphs">
            MICHIGAN FLIES
          </text>
        </svg>
      </p>
    </footer>
  );
}

import Link from "next/link";
import { TroutLogo } from "@/components/brand/trout-logo";

/** The deep-teal foot of every page: the trout and the name, how the timing works, and where the numbers come from. */
export function SiteFooter() {
  return (
    <footer className="site-footer mt-auto">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-10 px-4 pt-14 pb-12 text-sm md:grid-cols-[240px_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <TroutLogo className="max-w-[180px]" />
          <p className="wordmark text-[1.35rem]">Michigan Flies</p>
          <p className="max-w-[16rem] leading-snug text-cream-dim">Hand-tied for Michigan rivers. The fish have the final say.</p>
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
        </div>
      </div>
    </footer>
  );
}

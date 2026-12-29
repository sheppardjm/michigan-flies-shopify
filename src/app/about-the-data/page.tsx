import type { Metadata } from "next";
import Link from "next/link";
import { EvidenceBadge } from "@/components/evidence-badge";
import { STOCKED_STREAMS_META, researchedRivers, stockedStreamRivers } from "@/data";

export const metadata: Metadata = {
  title: "About the data",
  description: "Where the hatch windows, egg calendars, species ranges, and degree-day model come from, and how much to trust each piece.",
};

export default function AboutDataPage() {
  return (
    <article className="prose prose-neutral mx-auto w-full max-w-3xl px-4 py-8 dark:prose-invert sm:py-12">
      <div className="page-head not-prose mb-10 space-y-3">
      <h1 className="display display-page">About the data</h1>
      <p className="lead text-muted-foreground">
        Bugs, eggs, and bait all run on water temperature. So this site models Michigan&apos;s fly calendar as three thermal processes, insect emergence, egg availability, and forage, and doesn&apos;t use one date table. Here is what each rests on. Some of it is solid. Some of it is a man in a fly shop who is usually right.
      </p>
      </div>

      <h2>Evidence tags</h2>
      <ul>
        <li className="flex items-start gap-2">
          <EvidenceBadge evidence="S" className="mt-1" />
          <span>Scientific or agency: peer-reviewed papers, Michigan DNR reports and weir data, university checklists, USGS.</span>
        </li>
        <li className="flex items-start gap-2">
          <EvidenceBadge evidence="A" className="mt-1" />
          <span>Angler: fly shop hatch charts, guides, magazine articles. Most Michigan-specific dates come from here.</span>
        </li>
        <li className="flex items-start gap-2">
          <EvidenceBadge evidence="I" className="mt-1" />
          <span>Inference: no source spoke directly to Michigan, so we extended what we had as far as seemed reasonable.</span>
        </li>
      </ul>

      <h2>Hatch timing</h2>
      <p>
        Baseline windows are for the Au Sable and Manistee. We group rivers by the Michigan DNR weekly fishing report&apos;s five regions
        (Southeast, Southwest, Northeast, and Northwest Lower Peninsula, and the Upper Peninsula). Southwest rivers run about one to two weeks
        ahead, the southeast a little more, the Tip of the Mitt rivers in the two northern regions one to two weeks behind, and the Upper
        Peninsula two to four weeks behind. Each river carries its own offset; where a river&apos;s own chart gives a window, we use it instead. The scientific layer is thin: <em>Hexagenia limbata</em> has a real degree-day model (emergence at or above 20 °C water after roughly 1,800 to 2,030 degree days above 10 °C), and Michigan caddis are date-driven rather than temperature-driven. Everything else is guide consensus. That is less than we would like, and we won&apos;t pretend otherwise.
      </p>

      <h2>Growing degree days</h2>
      <p>
        Air temperatures come from <a href="https://www.climatologylab.org/gridmet.html">gridMET</a>, a 4 km daily grid released CC0 and updated
        through yesterday, sampled at each river&apos;s centroid. We accumulate from January 1 at bases 32, 42, and 50 °F with the simple-average
        method and extend the series six to seven days with the <a href="https://www.weather.gov/documentation/services-web-api">National Weather
        Service forecast</a>. Water temperature comes from <a href="https://waterdata.usgs.gov/state/michigan/">USGS gauges</a> where a river has
        one. Groundwater-fed rivers like the Au Sable and Pere Marquette respond slowly to air temperature, so we treat air degree days as a guide
        and let live water temperature override it. Calibrated degree-day thresholds per river do not exist yet for any Michigan hatch; building
        that record from seasons of local reports is the long-term project.
      </p>

      <h2>Eggs</h2>
      <p>
        Spawn timing and egg sizes come from Michigan DNR egg-take dates, Great Lakes fisheries literature, and Detroit River spawning studies.
        Suckers spawn near 43 to 45 °F with a peak around the second week of May; Chinook drop 7 mm orange eggs in late September and October;
        most steelhead spawn in March and April, but Lake Michigan&rsquo;s Skamania strain starts in mid-December, so steelhead eggs drift from
        December everywhere but Lake Superior, where the fall fish hold green until spring. Egg fly colors and sizes follow what Michigan shops recommend for each.
      </p>
      <p>
        Each river page lists only the eggs that river can carry. Salmon and trout eggs appear where that fish is documented on the river. Walleye
        and redhorse come up from the Great Lakes, so their eggs appear only on reaches open to the lake, which we take to mean any reach with a
        steelhead or salmon run. Lake trout eggs are left out. Most lake trout spawn on lake shoals and reefs. Some come up the rivers in fall, but we found no study of them spawning in a Michigan one. Eggs keep drifting for weeks after the spawners are gone, going pale as they age, so for those months we list the washed-out
        colors instead of the fresh ones.
      </p>

      <h2>Fish presence</h2>
      <p>
        Species-by-river-by-month tables rest on DNR weir counts and stocking records and say what each row&apos;s evidence is. DNR data means weir or stocking records. Angler reports means several angler sources, or fish we caught there and photographed ourselves. Inferred means nobody has written it down and we worked it out. It grades the record, not your odds today. The river map uses letters for the same three: A, B and C. Runs shift with the year&apos;s weather. Use the months as a guide, and don&apos;t bet the vacation on one of them.
      </p>

      <h2>Stocking</h2>
      <p>
        Each river page shows Michigan DNR Fish Stocking Database records since 1979 for the water bodies that feed that reach, pulled from the
        table behind the <a href="https://www.michigandnr.com/fishstock/">DNR stocking dashboard</a> and snapshotted into the site a few times a
        year. Counts are fish planted, not fish surviving. &ldquo;Rainbow trout&rdquo; plants in Great Lakes tributaries are steelhead strains
        unless the strain says otherwise. Average lengths are converted from the DNR&apos;s centimeters.
      </p>

      <h2>Streams built from DNR records</h2>
      <p>
        We profiled {researchedRivers.length} river reaches by hand. The other {stockedStreamRivers.length} river pages cover every other stream
        where the Michigan DNR itself has planted brown, rainbow or brook trout since {STOCKED_STREAMS_META.recentFromYear}; plants made by
        private parties under permit do not count. Those pages are generated from agency records, and each one says so. The plants and plant
        sites come from the DNR Fish Stocking Database. The regulation type and season are read at the plant sites from the DNR&apos;s trout
        and salmon regulation map layer, the river class from the DNR Institute for Fisheries Research river classification, the region from
        the DNR fishing report zones, and the subbasin from the USGS Watershed Boundary Dataset.
      </p>
      <p>
        Three things on those pages are our inference, not data. The hatch offset follows latitude bands fitted to the hand-profiled rivers.
        The months shown for steelhead and salmon are the months that at least two thirds of the profiled rivers in the same region and on
        the same Great Lake share, and they are marked Inferred. And the hatch calendar is the statewide baseline, because nobody has read a
        local chart or guide report for these streams. The fish table lists only what the DNR plants there; wild trout may be present too.
      </p>

      <h2>Lakes</h2>
      <p>
        Most lake pages are compiled from state records, and each one says so. Size, outline and trout rules come from the Michigan DNR&apos;s inland lake
        regulation layer, plants from its stocking database since 1979, and launches from its boat launch map. Private plants under permit are left out of
        the counts. Depth comes from the source named on the page. Where all we have is the deepest line on the DNR&apos;s lake map, we say
        &ldquo;at least,&rdquo; because the lake can be a good deal deeper than its deepest line.
      </p>

      <h2>River maps</h2>
      <p>
        The plate on each river page is drawn from public data: the state outline from the Census Bureau, river lines from the USGS National
        Hydrography Dataset for the reaches we profiled and from the Michigan DNR&apos;s own stream lines for the streams built from its
        records, and town names with their 2020 populations from the Census Bureau. Where a plate marks the two ends of a river, we ranked
        the ends of the drawn line by USGS ground elevation and called the lowest the mouth and the highest the source; where they sit within
        two meters of each other the ends are left unmarked. &ldquo;Begins&rdquo; and &ldquo;Ends&rdquo; describe the line as drawn, which
        follows the river&apos;s main stem or, on the DNR stream pages, the stream as far as its name carries. Distances in the key are
        straight lines to the center of the nearest city, village or census place.
      </p>
      <p>
        The ground behind the river maps is a photograph, taken from the air and from space, by way of the USGS National Map.
        We lightened it, shaded the hills from USGS elevation, and painted the lakes one blue from Census Bureau water maps. Michigan is flat.
        The hills are drawn steeper than they are, or you would not see them at all.
      </p>
      <p>
        Open the map on a river page and it draws the same ground live, as far in as the USGS photographs go. Your browser then asks the USGS,
        the Census Bureau and the public Mapzen terrain tiles for the pieces it needs. Nothing goes to them until you open it. Close in, the
        river line fades out. It can be off by a hundred yards, and rivers move. The river in the photograph is the better guide.
      </p>

      <h2>Insect photos</h2>
      <p>
        Insect photographs come from <a href="https://www.inaturalist.org">iNaturalist</a> observers who released them under CC0, CC BY, or CC BY-SA
        licenses. We prefer research-grade Michigan observations and widen the search only when Michigan has none. Each photo carries the
        observer&apos;s name, the license, and a link to the observation. If you see one of your photos here and want it removed or credited
        differently, <a href="mailto:orders@michiganflies.com">email us</a> and we will fix it.
      </p>
      <p>
        Until our own bench photos are shot, some pattern pages show Creative Commons reference photos of the same pattern tied by others, sourced
        from Wikimedia Commons and Flickr via Openverse, or shared directly by their photographer (Quinn, whose work appears on Fly Deal Flies), and
        labeled &ldquo;reference photo.&rdquo; They show what the pattern looks like, not the fly you will receive, and they never appear as
        product images in the shop.
      </p>

      <h2>Regulations</h2>
      <p>
        Gear rules are transcribed from the 2026 Michigan Fishing Regulations digest. Two reaches have conflicting sources and are flagged. On
        the stream pages built from DNR records, the rules are read from the DNR&apos;s regulation-type map layer at the plant sites instead, and
        other reaches of the same stream can differ. Always confirm with the current DNR guide.
      </p>

      <p>
        If we have something wrong, tell us. We would rather hear it than keep it. Start with the <Link href="/rivers">river</Link> or <Link href="/hatches">hatch</Link> page in
        question; every record lists its sources.
      </p>
    </article>
  );
}

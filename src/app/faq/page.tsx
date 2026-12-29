import type { Metadata } from "next";
import Link from "next/link";
import { TECHNIQUE_DESCRIPTIONS, TECHNIQUE_LABELS, Technique } from "@/data";

export const metadata: Metadata = {
  title: "FAQ and glossary",
  description: "Common questions about the fly finder and hatch calendar, and a glossary of fly fishing terms: setups, rigging, water, bugs, and fish.",
};

const LINK = "underline underline-offset-2 hover:text-primary";

interface Term {
  id: string;
  term: string;
  definition: React.ReactNode;
}

/** When each setup on the fly finder card earns its place. Keyed to Technique so a new setup needs an entry here. */
const SETUP_WHEN: Record<Technique, string> = {
  "dry-fly": "Pick it when fish are rising. A hatch is on, or spinners are falling at dusk, or it is late summer and the wind is putting hoppers in the water, which is the only good thing wind does.",
  "nymph-indicator": "The one to pick when nothing is rising, which is most of the time. Most of what trout eat is under the surface, and the indicator shows you the take.",
  "euro-nymph": "Best in pocket water and fast runs you can wade close to. There is no indicator. You feel the take, or you see it in the sighter.",
  streamer: "For big browns and fish in a bad mood. Best in high or stained water, on cloudy days, and at first and last light.",
  "swing-spey": "The old way to cover big water for steelhead and salmon. Cast across, let the current swing the fly, take a step, do it again. Do it all day. Some days that is all that happens.",
  "chuck-and-duck": "A Michigan method for steelhead and salmon in deep, fast runs with a single-hand rod. It is not pretty and it works. Check the gear rules for the water you fish.",
  float: "For steelhead and salmon in slow, deep runs and river-mouth water, where a long float drift covers more than a fly line can. It fishes the same eggs and nymphs as indicator nymphing.",
  mousing: "Summer nights, for the biggest brown trout, which feed after dark. Learn the pool in daylight first. The log you didn't see will still be there.",
};

const SETUPS: Term[] = Technique.options.map((t) => ({
  id: t,
  term: TECHNIQUE_LABELS[t],
  definition: (
    <>
      {TECHNIQUE_DESCRIPTIONS[t]} {SETUP_WHEN[t]}
    </>
  ),
}));

const ON_THE_LINE: Term[] = [
  { id: "fly-line", term: "Fly line", definition: "The heavy, coated line that carries the cast. A fly rod throws the weight of the line. The fly just goes along." },
  {
    id: "weight",
    term: "Weight (rod and line)",
    definition: "A number from 1 to 14 that matches rod to line. 3 to 5 weight for trout dries and nymphs, 6 to 8 for streamers and salmon, 7 to 9 for steelhead.",
  },
  { id: "floating-line", term: "Floating line", definition: "Line that rides on the surface. For dries, indicator nymphing, and mousing." },
  {
    id: "sink-tip",
    term: "Sink-tip and sinking line",
    definition: "Line that sinks, either the front section or the whole length, so a streamer or swung fly gets down where the fish are.",
  },
  {
    id: "skagit-scandi",
    term: "Skagit and Scandi heads",
    definition: "Short shooting heads for two-hand rods. A Skagit head is short and heavy for sink-tips and big flies; a Scandi head is longer and lighter for floating lines and smaller flies.",
  },
  {
    id: "running-line",
    term: "Running line",
    definition: "Thin line behind a shooting head, or the monofilament main line in chuck and duck, that lets the cast travel further.",
  },
  { id: "backing", term: "Backing", definition: "Thin, strong line under the fly line on the reel. It is there for the fish that runs further than your fly line is long. You will want it to be there." },
  { id: "leader", term: "Leader", definition: "The clear, tapered monofilament between fly line and fly. It turns the fly over on the cast and keeps the thick line away from the fish." },
  {
    id: "tippet",
    term: "Tippet and X sizes",
    definition: "The last and thinnest section of leader, the part you tie the fly to and the part that breaks. It is sized in X: the higher the number, the finer the line. 5X to 7X for small trout flies, 3X to 4X for streamers, 0X to 2X for steelhead and salmon.",
  },
  {
    id: "sighter",
    term: "Sighter",
    definition: "A section of brightly colored monofilament in a Euro nymphing leader. You watch it for the pause or twitch that means a fish. Often it means a rock.",
  },
  {
    id: "strike-indicator",
    term: "Strike indicator",
    definition: "A small float on the leader that holds nymphs at a set depth and dips or stops when a fish takes. It is a bobber. Nobody likes to say so.",
  },
  {
    id: "spawn-sac",
    term: "Spawn sac and skein",
    definition: (
      <>
        Real salmon or trout eggs used as bait. A spawn sac (or spawn bag) is a small cluster of loose eggs tied in nylon netting; skein is eggs left in
        their membrane and cut into chunks. Both are bait, not flies, so they are banned on flies-only water.{" "}
        <Link href="/spawn" className={LINK}>
          How spawn is fished, where it is legal, and how to tie a sac
        </Link>
        .
      </>
    ),
  },
  { id: "split-shot", term: "Split shot", definition: "Small weights pinched onto the leader above the flies to get them down." },
  {
    id: "slinky",
    term: "Slinky and pencil lead",
    definition: "Chuck-and-duck weights. A slinky is lead shot in a sleeve of parachute cord. Pencil lead is lead wire in rubber tubing. Both bounce along the bottom and snag less often. They still snag.",
  },
  {
    id: "dropper",
    term: "Dropper",
    definition: "A second fly tied off the first, usually on a short length of tippet from the hook bend. A dry-dropper hangs a nymph under a floating dry, and the dry does the indicator's job. A small fly 18 inches behind a big streamer catches the trout that won't eat the big one.",
  },
  {
    id: "tungsten-bead",
    term: "Beadhead and tungsten",
    definition: "A metal bead at the head of a fly that adds weight. Tungsten is much denser than brass, so the fly sinks faster at the same size.",
  },
  { id: "hook-size", term: "Hook size (#)", definition: "Written as #14 or size 14. The bigger the number, the smaller the hook, for reasons nobody will explain to you. A #20 midge is tiny. A #4 streamer is large." },
];

const ON_THE_WATER: Term[] = [
  {
    id: "tailwater",
    term: "Tailwater",
    definition: (
      <>
        The river below a dam. Water let out of the reservoir runs cooler in summer and warmer in winter than a free-flowing river, so fish feed and bugs hatch year-round. Michigan&apos;s best known are the Muskegon below Croton Dam and the Big Manistee below Tippy Dam. Midges, scuds, and blue-winged olives carry the trout there through the winter.
      </>
    ),
  },
  {
    id: "groundwater-river",
    term: "Groundwater river and spring creek",
    definition: "A river fed mostly by springs, so its temperature and flow stay steady through the year. The Au Sable and Pere Marquette are Michigan's classic examples. A warm week or a cold week takes its time getting to them.",
  },
  {
    id: "freestone",
    term: "Freestone or runoff river",
    definition: "A river fed mostly by rain and snowmelt. It rises, falls, warms, and cools fast, and it does this the day before your trip.",
  },
  { id: "riffle", term: "Riffle", definition: "Shallow, fast water with a broken surface over gravel. Bugs are made here. Trout feed here in the morning and evening." },
  { id: "run", term: "Run", definition: "Deeper, steady water below a riffle. It holds fish most of the day and is the usual water for nymphing and swinging." },
  { id: "pool", term: "Pool", definition: "The deep, slow section of a river. Big fish rest here, and it is where you mouse at night." },
  { id: "pocket-water", term: "Pocket water", definition: "Fast water broken up by boulders, with a small slow pocket behind each rock. The fish sit in the pockets." },
  { id: "seam", term: "Seam", definition: "The line where fast and slow current meet. Fish sit in the slow side and eat what the fast side brings them. It is a good arrangement and they know it." },
  { id: "tailout", term: "Tailout", definition: "Where a pool shallows and speeds up before the next riffle. Steelhead and trout often spawn here, so watch where you put your feet." },
  {
    id: "dead-drift",
    term: "Dead drift",
    definition: "Letting a fly float or sink at exactly the speed of the current, with no pull from the line, the way a real insect drifts. It sounds easy.",
  },
  { id: "mend", term: "Mend", definition: "Flipping the line upstream or downstream after the cast so the current doesn't drag the fly." },
  { id: "drag", term: "Drag", definition: "The wrong kind of skating, when the line pulls the fly. Trout notice it before you do. Also the brake on your reel." },
  { id: "swing", term: "Swing", definition: "Casting across the current and letting the line carry the fly in an arc across the river. It is the heart of spey fishing." },
  { id: "strip", term: "Strip", definition: "Pulling line in by hand in short tugs so a streamer darts like a baitfish." },
];

const BUGS_AND_FLIES: Term[] = [
  { id: "hatch", term: "Hatch", definition: "When aquatic insects rise from the river bottom and come off as winged adults, often in numbers that set fish feeding." },
  { id: "mayfly", term: "Mayfly", definition: "Upright-winged insect with two or three long tails. Hendricksons, sulphurs, blue-winged olives, and the Hex are all mayflies." },
  { id: "caddis", term: "Caddis", definition: "Moth-like insect with tent-shaped wings. The larvae build cases out of pebbles or plant bits on the river bottom." },
  { id: "stonefly", term: "Stonefly", definition: "A flat, two-tailed insect that crawls to the bank to hatch. Small black stones are Michigan's first bugs of the year, in late winter, when you had about given up." },
  { id: "midge", term: "Midge", definition: "Tiny two-winged flies, often #20 and smaller. Winter food on the tailwaters, and hard on the eyes." },
  {
    id: "hex",
    term: "Hex",
    definition: (
      <>
        <em>Hexagenia limbata</em>, Michigan&apos;s giant mayfly. It hatches after dark in June and early July and brings up the largest brown trout of the year. It also brings up everybody you know.
      </>
    ),
  },
  { id: "nymph", term: "Nymph", definition: "The underwater stage of a mayfly or stonefly, and the flies tied to imitate it." },
  { id: "larva-pupa", term: "Larva and pupa", definition: "The underwater stages of caddis and midges. The pupa swims to the surface to hatch." },
  { id: "emerger", term: "Emerger", definition: "An insect caught in the surface film as it breaks out of its nymphal skin, and the flies that imitate that moment. It is a bad moment for the bug." },
  { id: "dun", term: "Dun", definition: "A newly hatched mayfly adult, drying its wings on the surface." },
  { id: "spinner-fall", term: "Spinner and spinner fall", definition: "The mature mayfly adult. After mating, spinners fall spent onto the water, usually at dusk, and trout sip them." },
  { id: "dry-fly-term", term: "Dry fly", definition: "A fly that floats on the surface and imitates an adult insect." },
  { id: "wet-fly", term: "Wet fly", definition: "An old kind of fly, fished just under the surface and often swung, imitating drowned or emerging insects." },
  { id: "streamer-term", term: "Streamer", definition: "A larger fly that imitates a baitfish, sculpin, or leech, fished by stripping or swinging." },
  { id: "terrestrial", term: "Terrestrial", definition: "Land insects that fall in: hoppers, ants, and beetles. Mid to late summer food." },
  { id: "egg-fly", term: "Egg fly", definition: "A fly imitating a single fish egg, drifted below spawning salmon, steelhead, or suckers." },
  { id: "attractor", term: "Attractor", definition: "A fly that looks like nothing in particular and gets hit anyway, for its color, flash, or silhouette." },
  { id: "scud-sowbug", term: "Scud and sowbug", definition: "Small freshwater crustaceans that live in weed beds. Year-round trout food on the tailwaters." },
  { id: "sculpin", term: "Sculpin", definition: "A small, big-headed bottom fish that big brown trout eat, and a classic streamer pattern." },
];

const FISH_AND_SEASONS: Term[] = [
  { id: "steelhead", term: "Steelhead", definition: "A rainbow trout that lives in the Great Lakes and runs up rivers to spawn, mostly from fall through spring." },
  { id: "salmon-run", term: "Run", definition: "The seasonal migration of steelhead, salmon, or suckers from the lakes into the rivers to spawn." },
  { id: "redd", term: "Redd", definition: "A spawning bed of cleaned gravel, usually in a tailout. Don't wade through redds. Don't fish to the fish sitting on them. They are busy." },
  {
    id: "degree-days",
    term: "Degree days",
    definition: (
      <>
        A running total of warmth since January 1. Insects develop when water and air are warm enough, so degree days predict hatches better than dates.{" "}
        <Link href="/about-the-data" className={LINK}>
          How we use them
        </Link>.
      </>
    ),
  },
  { id: "catch-and-release", term: "Catch and release", definition: "Landing a fish quickly, keeping it wet, and letting it go. Barbless hooks make it easier on both of you." },
];

const GROUPS = [
  { id: "setups", title: "Setups on the fly finder", intro: "The choices under Setup on the \"What should be on the end of my line?\" card.", terms: SETUPS },
  { id: "on-the-line", title: "Rods, line, and rigging", intro: "What goes between the reel and the fly.", terms: ON_THE_LINE },
  { id: "on-the-water", title: "Water and presentation", intro: "Kinds of rivers, parts of a river, and how the fly moves in it.", terms: ON_THE_WATER },
  { id: "bugs-and-flies", title: "Bugs and flies", intro: "What trout eat, and the flies that imitate it.", terms: BUGS_AND_FLIES },
  { id: "fish-and-seasons", title: "Fish and seasons", intro: null, terms: FISH_AND_SEASONS },
];

const QUESTIONS: { q: string; a: React.ReactNode }[] = [
  {
    q: "How does the fly finder pick flies?",
    a: "It starts with what is likely hatching, spawning, or swimming on that river on that date. It keeps what suits the fish you chose, then ranks the flies that suit the way you are rigged. Each fly in the box comes with the reason it is there.",
  },
  {
    q: "Which setup should I choose?",
    a: (
      <>
        The one that matches the rod and line you are carrying that day. If you aren&apos;t sure, indicator nymphing works on more days and more rivers than anything else. It won&apos;t make you look good. The{" "}
        <a href="#setups" className={LINK}>
          setups in the glossary
        </a>{" "}
        describe each one.
      </>
    ),
  },
  {
    q: "Which streamer should I start with?",
    a: (
      <>
        A{" "}
        <Link href="/flies/woolly-bugger" className={LINK}>
          Woolly Bugger
        </Link>{" "}
        with a bead head and some flash. Olive #8 for browns, black #10 for brook trout, black #8 for rainbows. After that, a{" "}
        <Link href="/flies/mickey-finn" className={LINK}>
          Mickey Finn
        </Link>{" "}
        for big browns, or a{" "}
        <Link href="/flies/black-dace" className={LINK}>
          Black Dace
        </Link>{" "}
        when the water is clear or the fish have seen too many people. A{" "}
        <Link href="/flies/matuka" className={LINK}>
          Matuka
        </Link>{" "}
        is good where brook trout live, #10 for them and #8 for everything else. Fish a{" "}
        <Link href="/flies/muddler-minnow" className={LINK}>
          Muddler
        </Link>{" "}
        near the bottom where there are sculpins. For large trout, a #6{" "}
        <Link href="/flies/zonker" className={LINK}>
          Zonker
        </Link>{" "}
        in black or olive.
      </>
    ),
  },
  {
    q: "What size streamer should I use?",
    a: "Size it to the trout. #14 to #10 for fish of 6 to 12 inches, #8 for 10 to 15, #6 for 12 to 18, and #4 for 14 to 20 and up. There are exceptions. Big trout also like a meal they recognize, so if the river is full of small dark baitfish, fish something small and dark.",
  },
  {
    q: "When should I fish a streamer?",
    a: "When trout are out hunting. That is early morning, late evening, and days of cloud or rain. After a heavy rain the current pushes baitfish into the small eddies along the bank. High water is hard to wade and hard to fish, and it is a good time to catch a large trout.",
  },
  {
    q: "Can I fish streamers on a spinning rod?",
    a: (
      <>
        Yes. Tie the streamer behind a small spinner or spoon and swim it like a minnow. Let the lure take it down, and leave the heavily weighted flies at home. In moderate to fast current you can also drift a Woolly Bugger under a floating crankbait. A spinner is not a fly, so keep that rig off flies-only water, and check the gear rules everywhere else. This and most of our streamer advice comes from{" "}
        <a href="https://www.youtube.com/watch?v=ELO8-M1fKhg" className={LINK}>
          Dan Coppersmith&apos;s video on streamers
        </a>
        , which is worth your seven minutes.
      </>
    ),
  },
  {
    q: "What size nymph should I use?",
    a: (
      <>
        Bigger in spring, smaller in fall. Many nymphs are at their largest in spring, just before they hatch. Then the adults lay their eggs and die, and the river is full of small ones. Fish a{" "}
        <Link href="/flies/pheasant-tail-nymph" className={LINK}>
          Pheasant Tail
        </Link>{" "}
        in #14 in spring and #18 in fall. Not every bug keeps that schedule, and some stoneflies take two years to grow up. Midges are always small. Start with a #18 and fish it slowly.
      </>
    ),
  },
  {
    q: "How do I fish nymphs on a spinning rod?",
    a: (
      <>
        Drift them near the bottom under a floating crankbait. Use two different nymphs with the heavier one first. A{" "}
        <Link href="/flies/copper-john" className={LINK}>
          Copper John
        </Link>{" "}
        is heavy enough to do a sinker&apos;s work. In slow water it is often better to trail a nymph behind a slow-sinking spoon. You cover more water, and the speed seems to make trout eat. Use a nymph they can see at that speed: a #10{" "}
        <Link href="/flies/red-squirrel-nymph" className={LINK}>
          Red Squirrel
        </Link>
        , a #12{" "}
        <Link href="/flies/pink-squirrel" className={LINK}>
          Pink Squirrel
        </Link>{" "}
        or a #12 beadhead{" "}
        <Link href="/flies/prince-nymph" className={LINK}>
          Prince
        </Link>
        . Copper Johns, Pheasant Tails, Hare&apos;s Ears and midges are too thin for it. A lure is not a fly, so keep these rigs off flies-only water, and check the gear rules everywhere else. This comes from{" "}
        <a href="https://www.youtube.com/watch?v=j3EfTmh7M74" className={LINK}>
          Dan Coppersmith&apos;s video on nymphs
        </a>
        .
      </>
    ),
  },
  {
    q: "Where do I look for trout on a river I don't know?",
    a: (
      <>
        Start with the wood. Fish both above and below every beaver dam, and do the same at a log jam. Brook trout often sit tight to the wood, so put the fly right against it. In rocky rivers, fish the rapids and the water just below them. When you come to a long slow stretch, walk past it to the next rapids. Carry a map that shows the public land, so you know where you can walk. A road bridge is an easy place to get in, and sometimes you can catch fish without leaving it. The land beside it may be private, so do not cross a fence or pass a No Trespassing sign. Stay off railroad bridges and tracks. They are private property. In a small creek, look for the one deep spot. If it is brushy, bring a short rod and learn to roll cast. Watercress is a good sign, because it grows where springs come in. For a big brown, find deep water with shade and wood in it and cast to it more than once. Then keep the fish out from under the log. If the river is too high to wade, stay by the bank and fish close to it. On a big river, drift and cast, and when a spot looks good, anchor and wade it. The river advice here and in the next answer comes mostly from Dan Coppersmith&apos;s videos. The{" "}
        <Link href="/rivers/iron-river" className={LINK}>
          Iron
        </Link>
        ,{" "}
        <Link href="/rivers/fence-river" className={LINK}>
          Fence
        </Link>
        ,{" "}
        <Link href="/rivers/otter-river" className={LINK}>
          Otter
        </Link>{" "}
        and{" "}
        <Link href="/rivers/black-river-gogebic" className={LINK}>
          Black
        </Link>{" "}
        pages link to them.
      </>
    ),
  },
  {
    q: "Where do brook trout go in summer?",
    a: (
      <>
        To cold water. When a river warms up, they move into the headwaters and the small tributaries. Look for a tributary they can swim into, with no waterfall in the way. On the{" "}
        <Link href="/rivers/black-river-gogebic" className={LINK}>
          Black River
        </Link>{" "}
        in Gogebic County that means creeks like{" "}
        <Link href="/rivers/powder-mill-creek" className={LINK}>
          Powder Mill
        </Link>
        . Fish the warm rivers in spring and fall. In June, stay for the evening. On the{" "}
        <Link href="/rivers/ford-river" className={LINK}>
          Ford
        </Link>{" "}
        the trout turned on at 6 p.m. and the caddis came at 7.
      </>
    ),
  },
  {
    q: "How accurate are the hatch dates?",
    a: (
      <>
        They are windows, not appointments, and the bugs have not read them. They start from Au Sable and Manistee charts, shift by river, and adjust to this year&apos;s water temperature and degree days. Every claim is tagged by how well it is sourced.{" "}
        <Link href="/about-the-data" className={LINK}>
          About the data
        </Link>{" "}
        has the details.
      </>
    ),
  },
  {
    q: "Why is a fish faded out for my river?",
    a: "Because no DNR weir count, stocking record, or reliable angler source puts that fish in that river. You can still pick it. We just have less to go on, and so do you.",
  },
  {
    q: "Where do I check the fishing rules?",
    a: (
      <>
        Michigan&apos;s gear rules, seasons, and flies-only stretches change by river and by year. Confirm with the current{" "}
        <a
          href="https://www.michigan.gov/dnr/-/media/Project/Websites/dnr/Documents/LED/digests/2026-Michigan-Fishing-Regulations_web_accessible.pdf"
          className={LINK}
        >
          Michigan Fishing Regulations digest
        </a>{" "}
        before you fish.
      </>
    ),
  },
];

export default function FaqPage() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-12 px-4 py-8 sm:py-12">
      <div className="page-head space-y-2">
        <h1 className="display display-page">FAQ and glossary</h1>
        <p className="max-w-2xl text-muted-foreground">How the site works, and what the words mean. Every fly fisherman had to ask once.</p>
      </div>

      <section aria-labelledby="questions" className="space-y-5">
        <h2 id="questions" className="display display-sm">
          Questions
        </h2>
        {QUESTIONS.map(({ q, a }) => (
          <div key={q} className="space-y-1.5">
            <h3 className="text-lg font-semibold">{q}</h3>
            <p className="leading-relaxed">{a}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="glossary" className="space-y-8">
        <div className="space-y-3">
          <h2 id="glossary" className="display display-sm">
            Glossary
          </h2>
          <nav aria-label="Glossary sections" className="flex flex-wrap gap-2">
            {GROUPS.map((g) => (
              <a key={g.id} href={`#${g.id}`} className="rounded-full border border-ink/40 bg-card px-3 py-1 text-sm hover:border-ink">
                {g.title}
              </a>
            ))}
          </nav>
        </div>

        {GROUPS.map((g) => (
          <section key={g.id} aria-labelledby={g.id} className="space-y-3">
            <div className="space-y-1 border-b border-ink/20 pb-2">
              <h3 id={g.id} className="scroll-mt-24 text-xl font-semibold tracking-tight">
                {g.title}
              </h3>
              {g.intro ? <p className="text-sm text-muted-foreground">{g.intro}</p> : null}
            </div>
            <dl className="divide-y divide-ink/10">
              {g.terms.map((t) => (
                <div key={t.id} id={t.id} className="grid scroll-mt-24 gap-1 py-3 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6">
                  <dt className="font-semibold">{t.term}</dt>
                  <dd className="leading-relaxed">{t.definition}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </section>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { EvidenceBadge } from "@/components/evidence-badge";
import { RowTable } from "@/components/row-table";
import { SourceList } from "@/components/source-list";
import { FieldPrint } from "@/components/field-print";
import { TyingSheet } from "@/components/tying-sheet";
import { riverById, spawnSacSheet, spawnSources, spawnWaters, type SpawnWater } from "@/data";
import { fieldPhotosFor } from "@/data/field-photos";
import { SPAWN_SRC as SRC } from "@/data/spawn";

export const metadata: Metadata = {
  title: "Spawn sacs and skein",
  description:
    "How real salmon and steelhead eggs are fished under a float and on the bottom in Michigan, where bait is legal and where it is not, and how to tie a spawn sac.",
};

const LINK = "underline underline-offset-2 hover:text-primary";

function Cite({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={LINK}>
      {children}
    </a>
  );
}

const BAIT_BADGE: Record<SpawnWater["bait"], { label: string; className: string }> = {
  allowed: { label: "Spawn legal", className: "border-emerald-600/40 bg-emerald-600/10 text-emerald-800 dark:text-emerald-300" },
  seasonal: { label: "Part of the year", className: "border-amber-600/40 bg-amber-600/10 text-amber-800 dark:text-amber-300" },
  banned: { label: "No spawn", className: "border-destructive/40 bg-destructive/10 text-destructive" },
};

const FLOAT_RIG: { part: string; spec: string; who: React.ReactNode }[] = [
  {
    part: "Main line",
    spec: "8 to 12 lb monofilament",
    who: (
      <>
        <Cite href={SRC.strawFloat.url}>Matt Straw</Cite> runs 8 to 10 lb; <Cite href={SRC.mccRig.url}>Kyle McClelland</Cite> runs 12 lb on a spinning rod or a
        centerpin.
      </>
    ),
  },
  {
    part: "Leader",
    spec: "4 to 8 lb fluorocarbon, 2 to 3 feet",
    who: (
      <>
        Straw uses 4 to 6 lb. <Cite href={SRC.robson.url}>Dan Robson</Cite> goes no lighter than 6 lb, even in clear water. McClelland ties on 2 to 3 feet of 8 lb
        below a small barrel swivel.
      </>
    ),
  },
  {
    part: "Hook",
    spec: "One single hook, size 6 down to 16",
    who: (
      <>
        Straw fishes bags on size 6 and 8. <Cite href={SRC.swearingenTrout.url}>James Swearingen</Cite> drops to 14 or 16 in low, clear water and uses 10 or 12 when
        the water is up.
      </>
    ),
  },
  {
    part: "Float",
    spec: "5.5 to 15 grams",
    who: <>McClelland uses 11 to 15 g on larger rivers and 5.5 to 8 g on smaller streams.</>,
  },
  {
    part: "Shot",
    spec: "Enough to sink the float to its colored top",
    who: <>Robson&apos;s rule: weighted properly, the bright top of the float sits level with the water.</>,
  },
  {
    part: "Rod",
    spec: "12 to 15 feet from the bank, 9 to 10 feet from a boat",
    who: <>Straw.</>,
  },
];

export default function SpawnPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-12 px-4 py-8 sm:py-12">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">Spawn sacs and skein</h1>
        <p className="max-w-3xl text-muted-foreground">
          Real salmon and trout eggs are the most common steelhead bait in Michigan. We sell flies, not bait, so there is nothing in this for us. The page is here because anglers ask: how spawn is fished, where it is legal, where it will get you a ticket, and how to tie a sac. On flies-only water the answer is always an{" "}
          <Link href="/flies?category=egg" className={LINK}>
            egg fly
          </Link>
          .
        </p>
        <p className="max-w-3xl text-sm text-muted-foreground">
          The rules below are from the 2026 Michigan Fishing Regulations and can change. Check the current DNR guide for the water you fish before you go.
        </p>
      </header>

      <section aria-labelledby="fished" className="space-y-4">
        <h2 id="fished" className="text-xl font-semibold tracking-tight">
          How spawn is fished
        </h2>
        <p className="max-w-3xl leading-relaxed">
          A spawn sac is a small cluster of loose eggs tied in nylon netting. It is fished two ways: drifted under a float, or bounced along the bottom. The Michigan
          DNR calls spawn bags <Cite href={SRC.dnrTip.url}>a popular method of fishing for steelhead</Cite>, drifted through runs and holes or below dams where fish
          stack up, and its weekly reports credit <Cite href={SRC.dnrReport.url}>floating spawn</Cite> for steelhead on the Muskegon.
        </p>

        <h3 className="text-base font-semibold">Under a float</h3>
        <p className="max-w-3xl leading-relaxed">
          The rig is the same whether the reel is a centerpin or a spinning reel: a river float on the main line, split shot, a small swivel, a fluorocarbon leader,
          and one small hook pushed once through the netting on the side opposite the thread. McClelland float fishes holes with medium to slow current, 4 to 10 feet
          deep. If you chose{" "}
          <Link href="/faq#float" className={LINK}>
            float fishing
          </Link>{" "}
          on the fly finder, this is the same drift with a sac in place of the egg fly.
        </p>
        <RowTable
          titleLabel="Part"
          factLabels={["What to use", "Who says"]}
          titleClassName="min-w-24"
          rows={FLOAT_RIG.map((r) => ({
            key: r.part,
            title: <span className="font-medium">{r.part}</span>,
            facts: [
              { label: "What to use", value: r.spec, cellClassName: "text-sm" },
              { label: "Who says", value: r.who, cellClassName: "text-xs text-muted-foreground" },
            ],
          }))}
        />

        {fieldPhotosFor({ role: "spawn" }).map((p) => (
          <FieldPrint
            key={p.id}
            photo={p}
            className="max-w-[16rem]"
            sizes="256px"
            detail={
              <>
                {p.tackle ? `${p.tackle}, ` : ""}
                {(riverById.get(p.riverId)?.name ?? p.riverId).replace(/\s*\(.*\)$/, "")}.
              </>
            }
          />
        ))}

        <h3 className="text-base font-semibold">On the bottom</h3>
        <p className="max-w-3xl leading-relaxed">
          Where a hole is too deep or too fast for a float, the sac goes down on a sinker, and foam floaters inside the netting lift it just off the bottom.{" "}
          <Cite href={SRC.betts.url}>Betts Guide Service</Cite> of Newaygo back-bounces for winter and early spring steelhead with a drift sinker of an ounce or more
          and quarter-size sacs carrying four or five orange floaters. <Cite href={SRC.mccPrespawn.url}>McClelland</Cite> carries both a float rod and a bottom rod and
          lets the water decide.
        </p>

        <h3 className="text-base font-semibold">Skein</h3>
        <p className="max-w-3xl leading-relaxed">
          Skein is eggs left in their membrane and cut into chunks, and it is mostly a king salmon bait. Muskegon guide Kyle Buck puts it this way:{" "}
          <q>Most guides in the Great Lakes use skein for salmon, but prefer loose eggs tied in sacs for steelhead.</q> (<Cite href={SRC.buckSkein.url}>Buck</Cite>,
          writing on a cure maker&apos;s blog.) On the Big Manistee, <Cite href={SRC.strawSkein.url}>Matt Straw</Cite> fished skein chunks with guide Mark Chmura
          under a float, held in an egg-loop knot on a 1/0 single hook with 15 lb fluorocarbon. Use a single hook for skein: from August 1 to November 15, the heart
          of king season, a treble is legal on the salmon rivers only on an artificial lure.
        </p>
      </section>

      <section aria-labelledby="or-a-fly" className="space-y-4">
        <h2 id="or-a-fly" className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          Spawn or a fly? <EvidenceBadge evidence="A" />
        </h2>
        <p className="max-w-3xl leading-relaxed">
          Nobody has published catch numbers comparing the two in Michigan. This is guide experience, not data, and it is worth what you think a guide is worth. The writers who favor spawn point to scent: Buck adds more cure and scent for dirty water because, with less visibility, fish key on smell. The best evidence that flies hold their own comes from a guide service that fishes both. In an October 2010 steelhead report, Betts wrote: <q>Fly fishing has also been great, keeping up with bait fishing
          numbers.</q> (<Cite href={SRC.betts.url}>Betts Guide Service</Cite>.)
        </p>
        <p className="max-w-3xl leading-relaxed">
          Our reading <EvidenceBadge evidence="I" className="mx-0.5 align-middle" /> is that spawn earns its place in stained, high or very cold water and for fish
          that have seen a lot of pressure, and that in clear water an egg fly, yarn or a bead fishes as well without a bait supply to keep cold.
        </p>
        <p className="max-w-3xl leading-relaxed">
          Spawn on a fly rod is not fly fishing under Michigan&apos;s rules. The guide says an artificial fly may not have bait attached, so a hook carrying eggs is
          bait whatever rod it is cast with. In our research we found no Michigan
          guide or shop describing spawn on a fly rod.
        </p>
      </section>

      <section aria-labelledby="legal" className="space-y-4">
        <h2 id="legal" className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          Where it is legal <EvidenceBadge evidence="S" />
        </h2>
        <p className="max-w-3xl leading-relaxed">
          Spawn on a hook is legal on most Michigan rivers. The trout stream order allows <q>artificial lures and all types of natural bait</q> on Type 1 through 4
          streams (<Cite href={SRC.fo200.url}>Fisheries Order 200.25</Cite>). The exceptions are the flies-only and lures-only reaches, and a handful of rules about
          hooks, chumming and where eggs come from. These are quoted or summarized from the{" "}
          <Cite href={SRC.guide.url}>2026 Michigan Fishing Regulations</Cite> and the fisheries orders it rests on.
        </p>
        <ul className="max-w-3xl list-disc space-y-2.5 pl-5 leading-relaxed">
          <li>
            <span className="font-medium">Flies-only and lures-only water: do not carry it.</span> On gear-restricted streams it is{" "}
            <q>
              unlawful to use or possess live bait, dead or preserved bait or organic or processed food on any of the waters or on shore
            </q>
            . A jar of spawn in your vest is a violation before you bait a hook. Flies-only reaches also ban scented material, and the guide adds:{" "}
            <q>A bead is not a fly and is not allowed in flies only gear restricted waters.</q>
          </li>
          <li>
            <span className="font-medium">Hook size is measured, not numbered.</span> From August 1 to May 31 on streams, a single hook may measure no more than 1/2
            inch from point to shank and a treble no more than 3/8 inch (<Cite href={SRC.fo218.url}>Fisheries Order 218.26</Cite>). Hook size numbers vary by maker,
            so measure the gap.
          </li>
          <li>
            <span className="font-medium">Salmon rivers, August 1 to November 15: spawn goes on a single hook.</span> On the rivers marked below, a treble is legal
            only when attached to an artificial lure, meaning a body bait, plug, spinner or spoon (<Cite href={SRC.fo202.url}>Fisheries Order 202.26</Cite>).
          </li>
          <li>
            <span className="font-medium">No chumming on trout streams.</span>{" "}
            <q>Chumming with organic materials shall be prohibited on all Type 1, 2, 3, 4 and Brook Trout Restoration Area streams</q>, and the guide extends that to
            gear-restricted streams. Scattering loose eggs or squeezing a sac into a run counts. Eggs on your hook do not.
          </li>
          <li>
            <span className="font-medium">Keep the weight above the hook.</span> On rivers a weight may hang below a hook only if the hook is on its own unweighted
            line at least 3 inches long. A fish not hooked in the mouth has to go back at once.
          </li>
          <li>
            <span className="font-medium">Eggs come from a fish you are keeping anyway.</span> It is unlawful to <q>take fish for the sole purpose of removing the
            eggs</q>, and to buy or sell fish or parts of fish taken under a sport license.
          </li>
          <li>
            <span className="font-medium">Fish eggs on the river they came from.</span> The guide says bait you collect yourself{" "}
            <q>shall only be used for fishing purposes in the original waters of collection and must be used on a hook</q>. That sentence names baitfish and fish, not
            eggs, and we could not find a rule that settles it for roe, so we treat roe the same way <EvidenceBadge evidence="I" className="mx-0.5 align-middle" />:
            eggs from a Manistee fish get fished on the Manistee.
          </li>
        </ul>

        <RowTable
          titleLabel="Water"
          factLabels={["Spawn on the hook", "Rule"]}
          titleClassName="min-w-56"
          rows={spawnWaters.map((w) => {
            const river = w.riverId ? riverById.get(w.riverId) : undefined;
            const badge = BAIT_BADGE[w.bait];
            return {
              key: w.key,
              title: river ? (
                <Link href={`/rivers/${river.id}`} className="font-medium hover:underline">
                  {w.reach}
                </Link>
              ) : (
                <span className="font-medium">{w.reach}</span>
              ),
              facts: [
                {
                  label: "Spawn on the hook",
                  value: (
                    <Badge variant="outline" className={badge.className}>
                      {badge.label}
                    </Badge>
                  ),
                  cellClassName: "whitespace-nowrap",
                },
                {
                  label: "Rule",
                  value: (
                    <>
                      {w.rule}
                      {w.rule.endsWith(".") ? "" : "."}
                      {w.salmonHookRule && w.bait !== "banned" ? " Single hook only for bait, August 1 to November 15." : ""}
                      {w.note ? ` ${w.note}` : ""}
                    </>
                  ),
                  cellClassName: "text-xs",
                },
              ],
            };
          })}
        />
        <p className="max-w-3xl text-sm text-muted-foreground">
          The table covers the reaches named, on rivers this site covers. Other reaches of the same river can carry different rules, and dam and weir closures
          change with the season. We did not check state park, national forest or tribal rules, or Ontario&apos;s rules on the St. Marys.
        </p>
      </section>

      <section aria-labelledby="tie" className="space-y-4">
        <h2 id="tie" className="text-xl font-semibold tracking-tight">
          How to tie a spawn sac
        </h2>
        <p className="max-w-3xl leading-relaxed">
          The writers agree on the shape of the job and argue about the numbers: how long to cure, how many eggs, how many wraps. Where they differ, each step gives the figure and the name of the person who uses it. Clean, cold eggs, a light dusting of cure and a snug twist matter more than any one number.
        </p>
        <TyingSheet sheet={spawnSacSheet} flyName="Spawn sac" labels={{ heading: "Tying a spawn sac", comments: "Tips and variations", credit: "Closest published recipe:" }} />
      </section>

      <section aria-labelledby="sources" className="space-y-4">
        <h2 id="sources" className="text-xl font-semibold tracking-tight">
          Sources
        </h2>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Rules are from the regulation text. Technique comes from magazine writers and guides. Much of the sac-tying detail was written by guides for a cure
          maker&apos;s blog, so those recipes name that maker&apos;s products; we list them separately. <Link href="/about-the-data" className={LINK}>About the evidence tags</Link>.
        </p>
        <div className="grid gap-6 sm:grid-cols-2">
          <SourceList sources={spawnSources.regulations} title="Regulations and Michigan DNR" />
          <SourceList sources={spawnSources.independent} title="Magazines and guides" />
          <SourceList sources={spawnSources.vendor} title="Guides writing on a cure maker's blog" />
        </div>
      </section>
    </div>
  );
}

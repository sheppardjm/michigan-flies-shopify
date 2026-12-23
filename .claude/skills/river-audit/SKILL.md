---
name: river-audit
description: Check the Michigan Flies river pages for fish that were overlooked, then find Michigan trout rivers the site is missing. Use it whenever the user asks whether a river's fish list is complete ("doesn't X run up the Y?", "why isn't Z on the page?"), wants species checked across river pages, asks which rivers were left out or should come next, or wants research on whether a river deserves a page, even if they name only one river and never say "audit".
---
# River audit

Two jobs, in this order: first the pages that exist, then the rivers that have none. A wrong fish list on a live page misleads someone now; a missing river can wait.

This came out of a day of the owner catching gaps by hand. The Elk River page listed only steelhead when DNR reports also had lake trout, salmon and browns there. The Rapid River page buried its Atlantics in a note. The aim is to find such gaps first, without swapping in guesses.

## Gather leads

Work in a scratch folder outside the repo. The script only reads.

```bash
A=.claude/skills/river-audit/scripts/audit.ts
pnpm exec tsx $A pages   --out DIR              # all pages; add river ids to narrow it
pnpm exec tsx $A missing --out DIR --top 60
pnpm exec tsx $A bulletin "Elk River" 430c1d6 3f30d9c   # what DNR weekly reports say about one river
```

The first run downloads about 2 MB of public DNR data and takes under a minute; later runs use `DIR/cache`. `references/sources.md` says what each source can and cannot show. Read it before judging a lead.

Every line the script prints is a lead. Plants show what went in, not what survived. Most Fish Atlas surveys predate 1990. The DNR's list names a river, not which side of a dam.

## Part 1: overlooked fish

Read `pages.md`, strongest first. For each lead, open the river's record and settle four things:

1. **Is it the same water?** Check the dam, the branch and the county. A page for the reach above a dam should not gain the salmon below it, or the reverse. Names repeat: Michigan has several Rapid, Black, Pine and Carp Rivers.
2. **Is it there now?** Look for a recent DNR survey, a current plant or a weekly fishing report. An old plant with nothing since is history, not a fish to list.
3. **When?** Take months from an agency source. If the source gives only a season, use it and say in the notes that the months are our estimate. Never borrow another river's months silently.
4. **Did we leave it off on purpose?** The `[named in the page's text]` tag and `references/decisions.json` say so. Don't reopen a decision without new evidence.

The script cannot see fish that run up on their own and were never planted, surveyed or listed. That is how the Elk's lake trout and Chinook were missed. So for every river open to a Great Lake, and for any page listing one lake-run fish alone, also search the DNR weekly fishing reports by river name and read the hits with `bulletin`.

Give each lead one verdict: **add**, **mention in the text** (real but rare, wrong reach, or a fish with no species page, such as lake trout), **leave off**, or **ask the owner**. The owner fishes these rivers; where records are thin, their knowledge beats an inference, so ask.

## Part 2: missing rivers

A river qualifies on either count:

- a history of trout stocking **and** a record of fly fishing there, or
- brook or brown trout that reproduce naturally.

Read `missing.md`, including the section on shared names. Then check the shortlist, since the script cannot prove either count:

- **Fly fishing:** a former Blue Ribbon listing or a flies-only rule is good evidence. Otherwise find a fly shop, guide, Trout Unlimited chapter or DNR report that describes it.
- **Natural reproduction:** look for a DNR status report, stream survey or state water-quality survey that says so, or reports young trout where none are planted. "Surveyed there, never planted since 1979" is only a hint.
- **Enough to say:** a page needs fish, reach, rules and something particular to the river. When there is less, suggest a note on a neighboring page, as was done for the Green on the Jordan's page.

Check about ten rivers well instead of sixty poorly, and say how far down the list you got.

## Evidence rules

- The owner wants corrections backed by an agency report or a peer-reviewed study. Guide blogs, forums and Facebook posts can start a search but not settle it.
- Cite only pages you opened. A search summary is not a source; if a page will not open, say so.
- Keep three things apart: what a source says, what you computed, and what you infer.
- Record what you looked for and did not find. "No report names coho here" is useful; silence is not.

## Report before building

Stop after the research and give the owner the findings:

1. Fish to add, by river, with months, confidence and source.
2. Fish to mention or leave off, with the reason in a few words.
3. Questions only they can answer.
4. Rivers worth a page, best first, with what qualifies each and what is missing.
5. How much of each list you checked.

Build what they approve. When they rule something out, add it to `references/decisions.json` with the date and their reason, so it does not come back next time.

## Making the changes

Read `AGENTS.md`, run `git status` first (other sessions edit this repo), and commit or push only when asked.

- **Hand-written pages** are in `src/data/rivers.ts`. Sources go in `S` at the top; check that the key is new.
- **Baldwin and Pere Marquette**: the owner names https://fishbaldwin.com/category/fishing-reports/ as the main source. `https://fishbaldwin.com/wp-json/wp/v2/posts` returns every report as JSON.
- **Wild-trout rivers the state no longer plants** are hand-written in `src/data/wild-trout-rivers.ts`; add new ones there.
- **Generated pages** (`basis: "dnr-records"`) come from `scripts/build-stocked-streams.ts`. Do not edit `stocked-streams.json` to add a fish: the next build erases it. Add the fish to `src/data/dnr-additions.ts`, which is merged in when the site loads. When there is a story to tell, move the river to a hand-written record with the same id instead: map its waters in `HAND_STOCKING_WATERS`, take it out of `stocked-streams.json` and `dnr-additions.ts`, and add it to `FROM_DNR` in `scripts/build-river-maps.ts`.
- **New pages** also need `pnpm exec tsx scripts/fetch-stocking.ts ID` and `pnpm exec tsx scripts/build-river-maps.ts ID`.
- **Eggs follow the fish list.** Adding a species adds its eggs, so look at the egg table every time. Use `absentEggs` for a fish that strays in but is not known to spawn, `inlandLakeRun` where the run comes from an inland lake behind a dam, and check the egg source's `regions`, which once hid Atlantic eggs outside the Upper Peninsula.
- **Fish without a species page** go in a `notes` entry, and the note should say why they are not in the table.

Then run, in parallel: `pnpm typecheck`, `pnpm validate-data`, `pnpm test`, `pnpm lint`, `pnpm build`. Look at the page itself at desktop and phone width, in a month when the new fish is present.

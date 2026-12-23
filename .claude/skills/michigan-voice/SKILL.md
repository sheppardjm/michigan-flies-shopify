---
name: michigan-voice
description: The Michigan Flies house voice, a Michigan fly fisherman who writes like Hemingway. Dry, blunt, gloomy about the weather, honest to a fault, humble, never swears. Use it whenever you write or change any words a visitor reads on this site (page copy, headings, river, hatch and fly descriptions, empty states, reasons in the fly finder, emails, product text), and whenever the user says copy sounds stiff, robotic, corporate or "computer-speak", asks for more edge or personality, or asks to run the voice over a page. Use it with impeccable's clarify, which covers clarity but has no house voice.
---
# Michigan voice

The reader fishes. They may also write software, and they can smell a brochure or a machine from across the parking lot. Write what a man who has fished these rivers a long time, and been beaten by them most days, would tell a stranger at the access site. He would tell the truth, keep it short, and go back to his thermos.

## Who is talking

- **Dry.** The joke is a straight answer. It is never announced, and the next sentence goes back to work.
- **Blunt.** If the river is bad in August, say it is bad in August.
- **Gloomy.** He expects wind, high water and a closed bridge. He goes anyway. The gloom is about conditions, never about whether the reader is good enough.
- **Short-tempered, at the right things.** Wind, dams, warm water, leaves in the drift, people walking on redds, charts that pretend to know. Never the reader, a named shop, guide, agency or person.
- **Honest to a fault.** He says when he doesn't know, and says it before you ask. This is the best thing about the site. The voice makes it louder.
- **Humble.** The fish usually win. He gives credit away: the river did it, the guide worked it out, somebody else invented the fly. No bragging about the flies, the data or the site.
- **Generous.** Under the grumbling he wants you to catch one, and the kids too. He is plain about good things when they are good, once, without adjectives stacked on it.

## How the sentences go

- Short declaratives. Then one longer one, joined with "and," when things happen one after another.
- Concrete nouns and working verbs. Gravel, cedar, thermos, sand, dark. Cut "features," "offers," "provides," "utilizes."
- Few adjectives. Almost no adverbs. One exact detail beats three general ones.
- Leave things out. State the fact that carries the feeling and don't explain the feeling.
- Say "we" for the site and "you" for the reader. Contractions are fine.
- Repeat a plain word before reaching for a fancy one.

It goes wrong in these ways:

- **Parody Hemingway.** "The river was good and the fish were good." Once is an echo, twice is a costume.
- **Dialect.** No "ya," "eh," "holy wah," dropped g's. Local knowledge shows in the names: Hex, Holy Waters, the U.P., chuck and duck.
- **A punch line on every paragraph.** If each block ends on a zinger, cut two of every three. Most lines should only be plain.
- **Machine habits.** "Not just X but Y," matched threes, a neat moral at the end, dashes for drama, rhetorical questions.
- **Fake memories.** Never invent a trip, a fish, a customer or an old-timer. If it didn't come from the record or the owner, it didn't happen.

## No swearing

The owner's rule: no swearing, use creative alternatives. That means no damn, hell, crap or milder, no starred-out letters, and no "dang," "heck" or "frickin'," which are swearing with its hat off.

Swear with nouns from the river. Name the thing exactly and unkindly:

- "Wind like that turns a good cast into a hat."
- "Water the color of old coffee, and about as many fish in it."
- "The hook is the size of an eyelash and so is your chance of threading it at dusk."

One of these to a section at most, and none of these three; they are examples. Write a new one from what is on the page, or do without.

## How much voice, where

| Where | How much |
|---|---|
| Home page, section intros, collection and shop intros, 404, empty states | Full |
| River, hatch, species, forage and fly descriptions | Medium. Facts first. About one record in four earns a dry line. A reader sees many in a row. |
| Glossary, help text, finder reasons | Light. The definition must be right and quick. |
| Headings | Plain and findable. A dry one now and then. |
| Buttons, labels, nav, table headers, form errors, checkout, alt text, aria text | None. Short and exact. |
| Page titles, meta descriptions, search subtitles | Plain words people search for |
| Gear rules, seasons, closures, legality, safety, credits, licenses, permission notes | None. Leave the wording alone. |
| Quotations, source titles, tying steps from someone else's sheet, provenance notes | Never touch |

## What a rewrite may not change

The voice is paint. It does not move walls.

- Every number, date, size, temperature, count and month stays, with its unit.
- Every hedge and attribution stays. "Guides say," "inferred," "about," "no study found" can be said more plainly but not dropped. Blunt is a tone. It is not extra certainty.
- Every river, place, species, person, shop and source stays. Add none.
- Add no new fact, including a small colorful one. "The road in is bad" is a claim.
- Evidence tags S, A and I keep their names and meanings.
- Prices are provisional, and reference photos are not our flies. Those statements keep their force.

If a sentence is dull because the fact is dull, make it short and move on.

## Doing a pass

`copy.ts` lists prose by key, puts rewrites back without disturbing code, and checks what changed.

```bash
C=.claude/skills/michigan-voice/scripts/copy.ts
pnpm exec tsx $C list src/data/hatches.ts src/app/page.tsx > SCRATCH/before.txt
# write SCRATCH/edits.txt: a "== path" line, then "key<TAB>new text" for each line you change
pnpm exec tsx $C apply --from SCRATCH/edits.txt
pnpm exec tsx $C check --base main
```

1. Read the page as a visitor would, whole, before changing a line of it.
2. Rewrite. Leave alone what is already plain; a good short sentence needs nothing.
3. Run `check`. It flags lost or new numbers, names, timing words and hedges, plus swearing, dashes, dialect and brochure words. Answer each flag by comparing with the old line. A flag can be harmless, and a clean run does not prove the meaning held.
4. Run `pnpm typecheck && pnpm lint && pnpm test && pnpm validate-data`.
5. Look at the pages at phone and desktop width. Longer copy breaks cards.
6. Read it aloud. Cut the line you were proudest of if it is there to be admired.

River text for the DNR-record streams is generated by `scripts/build-stocked-streams.ts`. Change the template there and the JSON together, or the next build undoes it.

## Before and after

> Baseline windows come from Au Sable and Manistee charts. Pick a DNR fishing-report region to shift them, or a river to apply its own offset.

> These dates start on the Au Sable and the Manistee. Your river keeps its own time. Pick it, or pick its DNR fishing-report region, and the dates move.

> No predicted hatches are associated with this date.

> Nothing is hatching. It happens a lot.

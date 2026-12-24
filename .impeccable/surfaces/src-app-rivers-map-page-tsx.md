---
version: 1
slug: "src-app-rivers-map-page-tsx"
primary_target: "src/app/rivers/map/page.tsx"
related_targets: ["src/components/river-atlas.tsx","src/lib/river-atlas-data.ts","src/lib/atlas-geometry.ts"]
---

# River map surface brief

Scope: the statewide river map at `/rivers/map` (`src/app/rivers/map/page.tsx`, `src/components/river-atlas.tsx`), plus its two entry links (under the Michigan plate on the home page, under the intro on `/rivers`). Visitor mode: Operate.

Audience and job: the traveling angler (and the owner) finding a river by where it is, or by what is running in it. Task: see every river on the site at its real place, narrow the map to one fish and one month, tap a river, and read its fish by month and gear rules without leaving the map; then go to the fly finder or the river page.

Owner decisions (November 20, 2026): its own page, linked from the Rivers page and the home plate; the card floats over a map that stays live (tap another river to swap; tap open water or the close button to dismiss), as a bottom sheet on phones; the card carries fish and run months (with the A/B/C confidence) and gear rules, plus name, region, nearest town, how the record was made, and links to the fly finder and the river page. Not chosen for the card: hatch timing, where the river begins and ends.

Owner decisions (December 14, 2026), answering the November list of open questions: a tap frames the river (zooms in on short reaches) instead of holding the view; the map filters by fish and by month. Left to Claude: whether DESIGN.md canonizes the map's component classes (yes, as a section of its own) and whether to draw the far shores (yes: the neighboring states and provinces as paper land, the Great Lakes water-lined, the St. Marys, St. Clair and Detroit rivers as water, Isle Royale returned and inside the whole-state view).

Owner decision (December 23, 2026): the map also shows by default on `/rivers` on desktop, and stays behind the button on small screens. From 1024px `src/components/river-atlas-inline.tsx` draws it above the river list, fetching the code and `/rivers/map/atlas.json` after the page is up; below 1024px neither is fetched and the button leads to `/rivers/map`. There a plain scroll moves the page, and only a pinch, or the wheel with Ctrl or Command held, zooms. The one-payload constraint below still holds: nothing is fetched on a tap.

Owner decision (December 23, 2026): one more step of zoom (22.4 times the whole-state fit, up from 14), and no blank ground when zoomed in. Every 2020 census place in Michigan (745) is on the map, smaller ones filling in where a zoomed-in view holds fewer than ten; county lines show from scale 9, dashed and faint under the rivers, and county names from scale 14, each set wherever in the county there is room. Rivers are named beside their dots from scale 24 (Claude's call). Built by `scripts/build-atlas-places.ts` into `src/data/atlas-places.json`.

Proof: river lines from USGS NHDPlus and DNR Reference Hydro, Census outline and places, all already in `river-maps.json`; the far shores from the same Census layer (neighboring states) and Natural Earth 1:10m (Canadian provinces), the boundary rivers from USGS NHD small-scale water areas, built by `scripts/build-atlas-shores.ts` into `src/data/atlas-shores.json` in the plates' own frame; species months ("realistically present and targetable": a run on the river, or the open season at the plant sites, shown as "in season") and confidence and section rules from the typed river records. No live data on this page.

Constraints: one inlined payload (no fetch on tap, for poor signal at access sites); the river list (Select) is the keyboard and screen-reader way in; rules text must say where it came from and to confirm with the DNR.

Open: whether a month and fish filter should also mark the rivers at their peak (the records carry peak months). Green Bay, Georgian Bay and Lake St. Clair are named from scale 9, where there is room.

## Direction contract

THESIS: Michigan as one engraved plate you can work: every river at its true place, the shop's own card answering what swims there and under what rules. It refuses the web-map default (a slippy tile map with pins and a popup bubble).

OWN-WORLD: inherited from the Shop Wall. Card-paper plate with a 2px Ink edge and the counter pad's cast; Michigan in a plank tint with the Dirt hatch and a Dirt shore line; the lakes a pale Lake Steel wash with three engraved water lines following every shore; the land across the water left as plain paper with a faint Dirt edge, cut wide enough that no ordinary view reaches the margin where it fades into the paper (the view is held inside it); the boundary rivers as unstroked water; rivers in Lake Steel (heavy with a card halo for the 44 profiled reaches, hairline for the 96 DNR streams); region dots in the plate's region colors; Rose Band only for the picked and hovered river; town names in Jost with a card halo, lake names in tracked woodtype caps in a deep Lake Steel, neighbor names in the same caps in Dirt, quieter; rivers outside the fish and month filter fall to a 30% steel hairline and a faint Dirt dot; the fish chips are the fly finder's chips; the month strip is the card's month cells as buttons, each filled from its foot in Lake Steel to the share of that fish's rivers with it in season that month, this month marked by a short dash in the cell's lettering color (Ink, Cream when pressed), both said in words beside the strip; the card is a plain wall card in Ink with woodtype title, woodtype-caps section labels, the month strip, and olive and outline action buttons.

STORY: The planner opens the map, picks steelhead and March (or finds their water by eye or from the list), sees which rivers hold them, taps one, reads which fish are in which months and how sure we are, reads the gear rules and their source, and goes to the fly finder for that river.

FIRST VIEWPORT: Title and instruction left, the river list right (stacked on phones); a row of fish chips; a row with the month strip and a count ("47 of 140 rivers have steelhead in season in March", with a way back to every river) that also says what the shading and the dash mean (under the strip below 1024px); the plate fills the rest of the viewport (between 32rem and 58rem from 1024px; on phones it leaves a strip of page below so the page still scrolls) with the whole state fitted among the lakes, zoom buttons top-left with the region key under them on wide screens (a row of region chips above the map below 1024px), scale bar bottom-left. A picked river turns Rose and its card hangs at the plate's right edge (a sheet from the bottom on phones). Tapped, chosen from the list or opened from a link, the river is framed in the space the card and the key leave, pulling in no further than eight times the whole-state fit, and the page scrolls the least it takes to bring the whole plate (and the card's actions) on screen; a filter that leaves nothing in view glides to what it left. Names never sit over the zoom buttons, the key, the scale or the card, or over each other.

FORM: an extension of the Shop Wall (home surface seed b262ba5f); a narrow, owner-specified request, so no concept roll. Code-led. Signature interaction: tap-to-nearest-river with a dot-first rule that frames the river, the month strip that reads as the run before it is pressed, and one 560ms glide (quartic ease-out, geometric zoom) for every framed jump; the card rises 10px over 260ms; both off under reduced motion.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.

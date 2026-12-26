---
name: Michigan Flies
description: Edge-to-edge fields of marine and gold, poster-size condensed capitals, our own fish in full color, and a river that runs across the page.
colors:
  marine: "#105C88"
  marine-deep: "oklch(0.31 0.075 241)"
  marine-line: "oklch(0.51 0.108 241)"
  gold: "#F4B42F"
  gold-line: "oklch(0.86 0.135 85)"
  teal: "#104D54"
  teal-line: "oklch(0.45 0.065 206.5)"
  cream: "#FCEAC8"
  coral: "#FF806C"
  olive: "#9A9F51"
  ink: "oklch(0.24 0.03 205)"
  ink-2: "oklch(0.45 0.03 205)"
  paper: "oklch(1 0 0)"
  danger: "oklch(0.53 0.17 27)"
typography:
  display:
    fontFamily: "Archivo, sans-serif"
    fontSize: "clamp(3rem, 6.4vw, 6rem)"
    fontWeight: 850
    lineHeight: 0.88
    fontVariation: "'wdth' 62"
  body:
    fontFamily: "Archivo, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  numeral:
    fontFamily: "Martian Mono, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
rounded:
  md: "0.375rem"
spacing:
  band: "4rem"
  band-wide: "6rem"
  container: "80rem"
components:
  button-primary:
    backgroundColor: "{colors.marine}"
    textColor: "{colors.cream}"
    rounded: "{rounded.md}"
  button-on-marine:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
---

# Design System: Michigan Flies

## Overview

**Creative North Star: "Big Water"**

Since December 25, 2026. The page is built from flat fields of color that run edge to edge, with the river from the Oxbow mark let out to run across them. Titles are poster-size condensed capitals. Photographs are the owner's own fish in their own color. Reading, forms and tables sit on plain white between the fields. It replaces "Field Guide Plates" (white pages, boxed teal plates, wide titles, photographs under a teal grade), whose layouts the owner has released.

## Colors

- **Marine** leads: the header, the home hero, and the head of the finder, river, FAQ and data pages. Primary buttons, links and focus on white.
- **Gold** is the second field: today's rules and the fly kinds on the home page; the head of the shop, flies and box pages. On marine and teal it is the action. Lettering on gold is ink, never white or cream.
- **Teal** is the field for hatches, the calendar and fish, and the plates that hold live readings and ranked answers.
- **Cream** is lettering on marine and teal, and land on the state map.

**The Coral Is Now Rule.** Coral marks only what is in season now, at peak. Olive marks the hatching state. Region dots on maps are the one exception.

**The Live Gold Rule.** On teal, gold numerals are live readings: gauge temperatures and today's date.

**The Rules Line.** Open water is a solid marine line, open with fish to go back has a broken gold core, closed is red dashes (`src/lib/reach-style.ts`). The home map, the river maps and their keys all use it. The pattern has to say it without the color.

## Typography

Archivo's width axis does the work. `.display` is width 62, weight 850, capitals, tight leading; sizes `-xl`, `-lg`, `-page`, `-sm`, `-xs`. The name alone is width 125. Everything read is regular width in sentence case. Martian Mono is only for measured numbers and dates. No small tracked label above a title.

## Layout

Fields run the full window; content sits in an 80rem column (`.band`). `.page-head` opens every inside page: it lives in the page's own column, paints out to both edges, and re-points the theme tokens so buttons, badges and links inside it follow the field. Variants: `-gold`, `-teal`. The home page alternates marine, gold, teal, photographs, white, gold, white. On a phone the river lists fold.

## Photographs

Shown in full color, square-cornered when they run edge to edge. Captions sit at the foot over a short dark fade. People must be in sunglasses. Reference photographs of flies are cropped 4:3 and labeled "Reference photo, not our tie".

## Motion

One authored moment: the river draws itself across the hero on load. Hatch rows draw on once when they enter view. A fly mark tugs on hover. All of it stops for reduced motion.

## Do's and Don'ts

- Do let one field own the whole width. Don't box a section inside a card.
- Do use the river line large, cropped and tone on tone. Don't shrink it into a border or a bullet.
- Don't grade, tint or wash the photographs.
- Don't put gold text on white or white text on gold.
- Don't bring back rows of identical river tiles.

## River pages

A river page is fields in the order an angler asks: marine names the river and says how many stretches are open, the map runs edge to edge under it, gold lists every stretch with today's rule, teal carries the live readings, and a marine band with the month picker opens the year. Between fields, `RiverSection` puts the title and lead in a 17rem left column and the table or prose in the wide one. Stretch numbers match the map. Unread stretches are never counted as open or closed.

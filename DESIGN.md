---
name: Michigan Flies
description: The field guide to a Michigan fly box. Answers come back as deep-teal plates beside clean white account pages, in the six colors of the owner's flat rainbow trout.
colors:
  teal: "#104D54"
  marine: "#105C88"
  olive: "#9A9F51"
  coral: "#FF806C"
  cream: "#FCEAC8"
  gold: "#F4B42F"
  ink: "oklch(0.24 0.03 205)"
  ink-2: "oklch(0.45 0.03 205)"
  teal-deep: "oklch(0.33 0.055 206)"
  teal-night: "oklch(0.255 0.04 206)"
  olive-ink: "oklch(0.47 0.07 112)"
  olive-soft: "oklch(0.945 0.035 112)"
  coral-soft: "oklch(0.94 0.04 30)"
  cream-dim: "oklch(0.943 0.049 83.4 / 0.78)"
  paper: "oklch(1 0 0)"
  wash: "oklch(0.975 0.006 205)"
  rule: "oklch(0.89 0.015 205)"
  field-edge: "oklch(0.68 0.025 205)"
  danger: "oklch(0.53 0.17 27)"
typography:
  display:
    fontFamily: "Archivo, Archivo Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.1rem, 5.6vw, 4.25rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.03em"
    fontVariation: "'wdth' 125"
  headline:
    fontFamily: "Archivo, Archivo Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.875rem, 4vw, 3rem)"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.01em"
    fontVariation: "'wdth' 125"
  title:
    fontFamily: "Archivo, Archivo Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.4rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.005em"
    fontVariation: "'wdth' 125"
  body:
    fontFamily: "Archivo, Archivo Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: "Archivo, Archivo Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Archivo, Archivo Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.08em"
    fontVariation: "'wdth' 112.5"
  product:
    fontFamily: "Archivo, Archivo Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "0.035em"
    fontVariation: "'wdth' 112.5"
  numeral:
    fontFamily: "Martian Mono, Martian Mono Fallback, ui-monospace, SF Mono, Menlo, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.2
    fontFeature: "'tnum'"
    fontVariation: "'wdth' 87.5"
rounded:
  keyline: "0.2rem"
  sm: "0.25rem"
  input: "0.3rem"
  md: "0.375rem"
  card: "0.525rem"
  pill: "9999px"
spacing:
  gutter: "1rem"
  card-pad: "1.25rem"
  plate-pad: "1.5rem"
  key-pad: "2rem"
  section: "4rem"
  container: "72rem"
components:
  button-primary:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.cream}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 1rem"
    height: "2.5rem"
  button-primary-hover:
    backgroundColor: "{colors.teal-deep}"
  key-submit:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.cream}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 1.75rem"
    height: "3.25rem"
  button-outline:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 1rem"
    height: "2.5rem"
  product-action:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.teal}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: "2rem"
  product-action-hover:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.cream}"
  chip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 0.875rem"
    height: "2.25rem"
  chip-selected:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.cream}"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.input}"
    padding: "0 0.75rem"
    height: "2.75rem"
  plate:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.cream}"
    rounded: "{rounded.md}"
    padding: "{spacing.plate-pad}"
  key-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "{spacing.key-pad}"
  river-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0.65rem 0.9rem 0.65rem 0.7rem"
    height: "4.25rem"
  fly-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "1rem"
  state-peak:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.keyline}"
    padding: "0.05rem 0.45rem 0.1rem"
  status-hatching:
    backgroundColor: "{colors.olive-soft}"
    textColor: "{colors.olive-ink}"
    rounded: "{rounded.pill}"
  evidence-solid:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.cream}"
    rounded: "3px"
    size: "1.5rem"
  evidence-angler:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.teal}"
    rounded: "3px"
    size: "1.5rem"
  evidence-inferred:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-2}"
    rounded: "3px"
    size: "1.5rem"
  plate-key:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.cream}"
    typography: "{typography.numeral}"
    rounded: "{rounded.keyline}"
    height: "1.85rem"
  site-footer:
    backgroundColor: "{colors.teal-night}"
    textColor: "{colors.cream}"
---

# Design System: Michigan Flies

## Overview

**Creative North Star: "Field Guide Plates"**

Michigan Flies is set like a Peterson or Sibley field guide to a Michigan fly box. Every answer comes back as a plate: a deep-teal field with cream lettering and a faint inset keyline, its contents numbered or keyed, and the account on a clean white page beside it. The hatch board is Plate 1 on the home page; a fly finder answer is a plate of numbered fly cards whose reasons hang on hairline leader lines; the shop sells from the same cards. White pages carry text, tables and forms; teal plates carry the answer and the live readings. The owner's field photographs carry one grade in the plate's teal at two strengths, by use: a print you look at keeps its color, matte and cool; a ground with lettering over it is pushed further and laid under teal.

The palette is the owner's mark, the flat rainbow trout at `public/photos/logo.svg`, used everywhere: whole in the footer, home lockup and link-preview card, and as its head on a marine tile (`public/photos/logo-head.svg`, `src/app/icon.svg`) in the header and favicon. Its six colors are the whole palette, and each has a job: teal is the plate and the primary action, marine is water, links and focus, olive is the hatching state, coral is only what is in season now, gold is only a live reading on teal, cream is lettering on plates. Everything else is a tonal step of those six. Type is one family, Archivo, used across its width axis: wide for the name and titles, regular for text; Martian Mono, narrowed, only for numbers that were measured.

Density is a reference book's, not a forum's: generous white margins, one dominant plate per view, states carried by weight and scale before color. The page layouts were kept deliberately from the previous site at the owner's request (December 15, 2026); the rebrand changed surfaces, type, color and components, not page structure. The retired "shop wall" world (shiplap and plank, chalkboard, enamel sign, wood rails, script wordmark, outfitter-patch badges, the leaping trout, Jost, Zilla Slab, Mr Dafoe, Courier Prime) is gone and must not come back.

**Key Characteristics:**
- White account pages, deep-teal plates with a 1px cream inset keyline.
- Six logo colors with fixed jobs; every other color is a tonal step of one of them.
- Archivo across its width axis: 125% wide for the name and titles, 112.5% wide capitals for labels and actions, regular width for text.
- Martian Mono at 87.5% width only for measured numbers.
- State reads by weight and scale first, color second; evidence grades are set in the type.
- One authored motion per plate: rows and leader lines draw on once as the plate enters view.

## Colors

The six colors of the flat trout, each with one job, plus a small family of tonal steps that make them usable as text, grounds and rules.

### Primary
- **Plate Teal** (#104D54): the plate field, the primary button, the key card's submit, selected chips, the solid evidence grade, the plate key, the engraved map ink, the active nav underline. As text on white it reads 9.5:1. Cream on teal is 8.0:1.
- **Teal Deep** (oklch(0.33 0.055 206), about #033D43): hover and pressed fill for anything teal (buttons, chips, submit).
- **Teal Night** (oklch(0.255 0.04 206), about #04282C): the footer, the ground under photograph bands and the lightbox. Cream on it reads 13.2:1 (computed for this file).

### Secondary
- **Marine Water** (#105C88): water, links and the focus ring (`--focus`). The 30-day gauge trend line, filled month cells on the statewide map, caret color. On white it reads 7.2:1.

### Tertiary (the state and live colors, each reserved)
- **Coral** (#FF806C): only what is in season now, at peak. The peak state on plates and the Peak status badge, always as a fill with ink lettering (ink on coral 6.65:1). Coral on white is 2.45:1 and is never a text color.
- **Coral Soft** (oklch(0.94 0.04 30), about #FFE2DC): the pale coral step; defined as a token, defined as a token but not used by any component yet; if used, only as a pale ground for peak on white.
- **Olive** (#9A9F51): the hatching state, as a 2px underline on plates and a badge edge on white. Olive on white is 2.82:1; it is never text on white.
- **Olive Ink** (oklch(0.47 0.07 112), about #5C5F2E): olive's legible step; Hatching badge lettering (5.8:1 on Olive Soft, computed) (6.7:1 on white).
- **Olive Soft** (oklch(0.945 0.035 112), about #EDF0D5): the Hatching badge ground.
- **Gold** (#F4B42F): only live readings, and only on teal: today's date on Plate 1, gauge water temperatures, photograph dates in the lightbox, and the focus ring inside plates, bands, the footer and the lightbox. Gold on teal is 5.16:1; gold on white is 1.84:1 and is forbidden.

### Neutral
- **Cream** (#FCEAC8): all lettering on plates, bands and the footer; primary-button text.
- **Cream Dim** (cream at 78%): secondary lettering on plates (labels, folios, legends, captions). 5.55:1 on teal.
- **Ink** (oklch(0.24 0.03 205), about #0B2326): body text on white (16.4:1, computed) and lettering on coral.
- **Ink 2** (oklch(0.45 0.03 205), about #425A5D): secondary text, muted foreground, the inferred evidence grade. 7.34:1 on white.
- **Paper** (oklch(1 0 0)): the page, cards, the key card, the header.
- **Wash** (oklch(0.975 0.006 205), about #F2F8F9): hover grounds, secondary and muted fills, photo and placeholder grounds.
- **Rule** (oklch(0.89 0.015 205), about #D0DEDF): borders, dividers, the header's bottom rule, river-card edges.
- **Field Edge** (oklch(0.68 0.025 205), about #879DA0): input, select and chip borders (`--input`).
- **Danger** (oklch(0.53 0.17 27), about #BA3630): errors and the "Still needed" line. 5.75:1 on white.

### Region inks
The five DNR regions on maps and keys use the logo's five hues at full strength, so they read apart at a glance: Upper Peninsula blue (oklch(0.6 0.14 241)), Northwest Lower olive (oklch(0.72 0.13 118)), Northeast Lower teal (oklch(0.64 0.1 192)), Southwest Lower gold (the logo gold), Southeast Lower coral (the logo coral). The owner asked for these on December 15, 2026, after dark steps of the same hues ran together. Region dots carry a thin teal-night edge (`.map-dot`) so the light fills hold on white paper; the statewide map draws its dots over an ink casing. They are categorical and always sit beside a legend or a region heading. On a map, coral and gold name a region, not a state; that is the one place they leave their jobs.

### Named Rules
**The Coral Is Now Rule.** Coral marks only what is in season now, at peak. Not a hover, not a badge for "new", not a decoration, not a category, except the Southeast Lower region on maps (see Region inks).

**The Gold Is Live Rule.** Gold marks only a live reading (today's date, a gauge temperature, a photograph's date) and only on teal. A static number is not gold; gold on white is never used, except as the edged Southwest Lower region dot on maps (see Region inks).

**The Marine Is Water Rule.** Marine is water, links and focus. On teal grounds, where marine would vanish, focus switches to gold.

**The Weight Before Color Rule.** A state must be readable in grayscale: peak is largest and boldest, hatching semibold and underlined, approaching regular and dimmer with a dotted underline, finished struck through. Color confirms; it never carries the state alone.

## Typography

**Display Font:** Archivo (variable, wdth axis), with "Archivo Fallback", ui-sans-serif, system-ui
**Body Font:** Archivo at regular width
**Label/Mono Font:** Martian Mono (variable, wdth axis, narrowed to 87.5%), with ui-monospace, SF Mono, Menlo

**Character:** One grotesque used across its width axis. Wide and heavy it is the name and the titles, a catalog's confident capitals; at regular width it is a plain, readable reference text. Martian Mono is the instrument's voice, kept to numbers someone measured. Chosen by the owner from rendered specimens on December 15, 2026, replacing Jost. Both families load through `next/font/google` with the wdth axis.

### Hierarchy
- **Display / the name** (800, 125% wide, capitals, clamp(2.1rem, 5.6vw, 4.25rem) in the hero lockup, 0.875 to 1.0625rem in the header, line-height 1, tracking 0.03 to 0.04em): "Michigan Flies" only. There is no separate lettered wordmark; the name is always set in type.
- **Headline** (700, 125% wide, sentence case, 1.5 to 3rem by section, line-height 1.08, tracking -0.01em): h1 and h2 on every page, section titles. All h1 and h2 elements are set 125% wide by the base layer.
- **Title / plate title** (700, 125% wide, sentence case, 1.25 to 1.75rem, line-height 1.1): the heading on a plate ("Hatching now", "Top flies"), in cream.
- **Body** (400, regular width, 1rem, line-height 1.55): running text. Secondary text 0.9375rem (15px); captions 0.8125rem (13px, the `text-xs` token). Measure is held by `max-w-prose` on long text.
- **Label** (600, 112.5% wide, capitals, 0.75rem, tracking 0.08em): field labels on the key card (teal), plate labels and folios (cream dim), region headings and footer column heads.
- **Product name** (700, 112.5% wide, capitals, 0.9375rem on cards, tracking 0.035em): a fly's name where it is sold.
- **Action** (600 to 700, 112.5% wide, capitals, tracking 0.06em): full-size primary buttons, the key card submit, the card's Buy or Reserve.
- **Numeral** (Martian Mono 400 to 600, 87.5% wide, tabular, 0.75 to 0.9375rem): temperatures, degree days, regional offsets, hook sizes, match scores, dates on prints and plates, the plate key.

### Named Rules
**The Twelve Pixel Floor Rule.** Root size is 16px and no text anywhere is set below 0.75rem (12px).

**The Measured Numbers Rule.** Martian Mono is only for numbers that were measured or counted (temperatures, degree days, offsets, hook sizes, dates). Prices and running text stay in Archivo with tabular figures.

**The Width Carries Rank Rule.** 125% wide is the name and titles; 112.5% wide capitals are labels, primary actions and product names; regular width is everything a person reads at length. Do not set paragraphs wide or titles at regular width.

## Layout

Page layouts are the previous site's, kept by owner decision; new pages should follow the existing ones rather than invent new structure. Content sits in a centered 72rem container (`max-w-6xl`) with 1rem side gutters; sections are separated by about 4rem (`pb-16`). The home page's first viewport lays the valley photograph behind the header line, in the ground grade through the name and the top of the cards and masked to white below; the hero lockup centers the flat trout (14 to 25rem wide) over the name and its line. Beneath it, from 1024px, a two-column split at 7fr to 5fr: the key card on the left, Plate 1 on the right, stretched to equal height; below that they stack, key card first.

Photograph bands ("Caught on our flies", the river band) run full bleed on teal night under a teal wash heavy enough for cream lettering. River shelves are region headings followed by river cards: a sideways snap-scrolling row on phones, then a grid two, three and four across at 640, 768 and 1024px. Breakpoints in use: 420px (header and gauge grid), 640px, 768px (desktop nav appears), 1024px (the hero split and wide grids). Pages never scroll sideways; anything wider than the viewport is clipped.

## Elevation & Depth

Mostly flat, with one lifted layer. White pages and rules are flat. Plates and the key card sit one step up on a long, soft, teal-tinted drop shadow, as if laid over the page, never hung. Cards lift a pixel or two on hover. All shadows are tinted with dark teal (oklch(0.2 0.045 206)), never neutral black, and never hard or offset.

### Shadow Vocabulary
- **Plate lift** (`box-shadow: 0 28px 48px -28px oklch(0.2 0.045 206 / 0.65)`): plates.
- **Key card lift** (`box-shadow: 0 1px 2px oklch(0.2 0.045 206 / 0.08), 0 28px 48px -28px oklch(0.2 0.045 206 / 0.55)`): the fly finder's white card over the valley.
- **Action lift** (`box-shadow: 0 10px 18px -12px oklch(0.2 0.045 206 / 0.7)`; full-size primary buttons use `0 8px 16px -12px` at 0.7): primary actions.
- **Card hover** (`box-shadow: 0 0 0 1px color-mix(in oklch, var(--teal) 55%, var(--paper)), 0 16px 28px -18px oklch(0.2 0.045 206 / 0.5)` with `translateY(-2px)`): linked fly cards; river cards use `0 12px 22px -16px` at 0.5 with `translateY(-1px)`.
- **Plate key** (`box-shadow: 0 4px 10px -6px oklch(0.2 0.045 206 / 0.6)`): the rank number on a fly photograph.

### Named Rules
**The Laid, Not Hung Rule.** Depth is a soft teal-tinted fall below a surface. No hung-object shadows, no hard offsets, no paper grain or textures.

## Shapes

Small, consistent corners. Plates, the key card, buttons and river cards use a 6px radius (0.375rem, the `--radius` token); shadcn cards round to about 8px (0.525rem); inputs 0.3rem; nav links and field prints 0.25rem; the plate's inset keyline, the peak state and the plate key 0.2rem; evidence badges 3px. Chips (fish, setup, region filters) and status badges are pills. Lines are hairlines: 1px rules in Rule on white and cream at 20 to 22% on teal; leader lines are 1px ending in a 5px dot. Maps keep the engraved single-ink line style in teal.

**The Inset Keyline Rule.** Every plate carries a 1px cream keyline at 20% opacity, inset 0.4rem from its edge, as on a printed color plate. A teal panel without the keyline is not a plate.

## Components

### Buttons
Confident and quiet: solid teal, cream lettering, small corners.
- **Shape:** gently rounded (0.375rem).
- **Primary:** teal ground, cream text. At default (2.5rem) and large (3rem) sizes it speaks in the name's voice: 112.5% wide capitals, tracking 0.06em, with the action lift. Small primaries (filters, segmented pickers) stay in sentence case at regular width.
- **Key submit:** the one primary action on the key card: 3.25rem tall, 1.75rem side padding, 0.9375rem bold wide capitals, a trailing arrow icon (Lucide `ArrowRight`), anchored bottom right.
- **Hover / Focus:** hover fills teal deep; press moves down 1px; focus is a 2px marine outline at 2px offset (gold on teal grounds).
- **Outline / Ghost:** white with a Rule edge, hover to Wash; ghost icon buttons in the header are teal on Wash hover.
- **Product action:** on fly cards, Buy or Reserve as a teal-outlined small button in wide capitals that fills teal with cream on hover.

### Chips
- **Style:** pill, 2.25rem tall, white ground, Field Edge border, 0.875rem medium ink.
- **State:** hover takes a teal edge and Wash ground; selected is solid teal with cream text (hover teal deep). Options that do not apply (a fish not documented in the chosen river) drop to 45% opacity but stay pressable.

### Status and evidence badges
- **Status (white pages):** weight first. Peak: coral fill, ink, bold. Hatching: Olive Soft fill, olive edge, Olive Ink, semibold. Starting soon: white, Field Edge border, medium ink. Out of season: Wash, Ink 2, regular.
- **Evidence grade:** a 1.5rem square, 3px corners, 112.5% wide letter. S (scientific or agency) is solid: teal fill, cream, extra bold. A (angler consensus) is an outline: white, teal keyline, teal letter at medium weight. I (inferred) is a dashed Ink 2 hairline with a light italic letter. A tooltip spells out the grade. The grade must stay visible wherever a claim is shown.

### Cards / Containers
- **Plate:** the answer surface. Teal, cream lettering, 0.375rem corners, plate lift, inset cream keyline, 1.5 to 1.75rem padding. Holds a plate title, plate rules between parts, plate labels, and on the home page a folio ("Plate 1") in the bottom corner. Use for anything that is the answer to "what now": the hatch board, the fly finder's ranked flies, the results loading state. Fly cards inside a plate stay white.
- **Key card:** the input surface. White, a 1px teal keyline (teal at 32% over white), 0.375rem corners, key card lift, 1.25rem padding on phones and 2rem on desktop. A headline question, teal field labels, fields, then the key submit at its foot. Use for a form that produces a plate.
- **River card:** a river in a shelf. White, Rule edge, 0.375rem corners, at least 4.25rem tall; a small engraved Michigan outline in teal with the river's dot in its region ink inside a paper ring, the river name (600, 0.9375rem) and a short line in Ink 2. Hover darkens the edge toward teal, lifts 1px and underlines the name; the current river gets a full teal edge.
- **Fly card:** a pattern or a product. A shadcn card (about 8px corners, a 10% ink ring) with a 4:3 photograph or the engraved hook placeholder, the product name in wide capitals, the evidence grade, badges for category, hook sizes (mono) and up to three colors with a "+n" count, then reasons, techniques and a footer above a Rule line with price and the product action. The whole card is one link (a stretched link); hover lifts 2px, rings teal and underlines the name. In a ranked answer the card gains a plate key (its rank in mono on a teal tab over the photograph) and its reasons hang on leader lines.

### Leader lines
Each reason on a ranked fly card starts at a 5px teal dot with a 1px teal line to the text, centered on the first line. On hover or focus of the card the dot scales 1.5x. When the answer plate enters view, the leaders draw from left to right, card by card in rank order (110ms per rank, 90ms per line, 640ms each).

### Inputs / Fields
- **Style:** 2.75rem tall in the key card (2.5rem elsewhere), white, 1px Field Edge border, 0.3rem corners, 1rem text (0.9375rem from 768px). Date inputs are set in Martian Mono and stripped of iOS chrome so they fill their column.
- **Focus:** border turns marine with a 3px marine ring at 50%.
- **Error / Disabled:** danger border and a 3px danger ring at 20%; disabled at 50% opacity. Missing answers on the key card are named in a Danger "Still needed" line and focus moves to the first gap.

### Navigation
- **Header:** slim (4rem), white, sticky, a Rule line beneath. Left: the trout's head on a marine tile (2rem square, 1.75rem on phones; a cream keyline holds its teal back against the tile) and the name in wide capitals (the name hides between 768 and 1023px). Right: eight text links (Archivo 500, 0.9375rem, ink), then search and cart icon buttons in teal.
- **States:** hover turns a link teal and draws a 2px teal underline from the left (220ms); the current section stays teal, semibold, underlined (`aria-current="page"`).
- **Mobile:** a menu icon opens a right-hand sheet with the trout and name and the same links at 1.0625rem, ruled between.
- **Footer:** teal night, cream text, the trout (up to 180px) and the name, then two columns under label headings on how the timing works and on regulations and credits. Footer labels are cream dim; focus is gold.

### The hatch board (Plate 1)
The home page's plate: "Hatching now" with today's date in gold numerals, then each DNR region as a row (label and offset in days in mono) with up to four hatches in the state vocabulary plus the latest finished one struck through; then "Water today" with six gauge temperatures in gold mono and their reading times in cream dim; then a legend of the four states and the folio. Every hatch links to its page and announces its state to screen readers.

### Photograph bands and field prints
Owner photographs carry the photograph grade by use. A print (galleries, the spawn page, the lightbox) keeps its color under a light matte grade: blacks lifted into teal, a cool foot, saturation at 74%. A ground (the home hero, the two home bands, river and collection banners) takes the same grade pushed: color at half, the frame laid under teal, so May reads as May and sand as sand, never as snow. Prints sit with a caption beneath (date in mono); fish lead a gallery and scenes follow. On the home page grounds sit in teal-night bands under a teal wash so cream headlines and captions hold, and the hero's scrim centers on the name and its line (the line holds 5.6:1 or better at its brightest pixel, measured December 17, 2026). Prints open in a native-dialog lightbox on deep teal with the caption, a gold date, and round cream-edged controls.

### Motion
One authored moment per plate. `PlateReveal` arms a plate just before it enters view and, at 20% visibility, plays it once: hatch rows wipe in left to right (620ms, 70ms stagger), ranked leaders draw on (above). Content is visible by default, nothing is hidden by timing alone, and under reduced motion nothing animates. The only other authored motion is the results loading plate, a loading state rather than a reveal: a fly drawing and four status lines write on while the answer is computed. Easing throughout is `cubic-bezier(0.16, 1, 0.3, 1)`; state transitions run 140 to 220ms.

## Do's and Don'ts

### Do:
- **Do** use the flat trout at `public/photos/logo.svg` wherever the brand appears, and set the name in Archivo 125% wide capitals beside it.
- **Do** put answers on a plate (teal, cream lettering, inset keyline) and inputs on a key card (white, 1px teal keyline), as the home page and the fly finder do.
- **Do** carry a state with weight and scale first: peak boldest and largest, hatching semibold, approaching regular and dimmer, finished struck.
- **Do** show the evidence grade on every claim, set in the type: S solid, A outline, I dashed light italic.
- **Do** set measured numbers (temperatures, degree days, offsets, hook sizes, dates) in Martian Mono at 87.5% width; set prices in Archivo with tabular figures.
- **Do** switch the focus ring to gold on teal grounds (plates, bands, footer, lightbox) and keep it marine on white.
- **Do** keep region inks beside a legend or a region heading.
- **Do** keep page layouts as they are; restyle surfaces, not structure.
- **Do** respect the 12px text floor and reduced motion.

### Don't:
- **Don't** put a kicker or eyebrow label above a heading; a label sits over a field, a region or a key, never over a title.
- **Don't** use Unicode glyphs (arrows, stars, checks, bullets) as icons; use Lucide icons or inline SVG.
- **Don't** use coral or gold as decoration: coral only for in season now, gold only for live readings on teal.
- **Don't** set olive, coral or gold as text on white (2.82, 2.45 and 1.84:1).
- **Don't** reintroduce the retired costume: shiplap or plank, chalkboard, enamel sign, wood rails, script wordmark, outfitter-patch badges, the leaping trout, Jost, Zilla Slab, Mr Dafoe or Courier Prime.
- **Don't** invent a lettered wordmark; the name is type.
- **Don't** add paper grain, wood, chalk or hung-object shadows, or neutral black or hard offset shadows.
- **Don't** tone a photograph to a single hue, or grade one outside the print and ground grades; a teal scrim goes only behind lettering.
- **Don't** add a second motion to a plate, or animate anything that hides content until a timer fires.
- **Don't** set paragraphs in wide Archivo or headings at regular width.

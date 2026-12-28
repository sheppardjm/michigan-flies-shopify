---
target: photo grade and trout-head mark
total_score: 10
max_score: 20
na_heuristics: 1,5,7,9,10
p0_count: 0
p1_count: 3
target_identity: "file:/Users/Sheppardjm/Repos/michigan-flies-shopify/src/app/page.tsx"
target_fingerprint: "sha256:5fc0b34903f835d8189d12de920efbe1619b0113a289c96ec84ca6b8bb961d41"
target_path: /Users/Sheppardjm/Repos/michigan-flies-shopify/src/app/page.tsx
timestamp: 2026-12-15T22-44-13Z
slug: src-app-page-tsx
closed: true
---
Method: dual-agent (A: design review sub-agent, B: detector and browser sub-agent)

Target: field photograph grade (grade-portrait / grade-ground, src/app/globals.css via src/components/field-print.tsx, home hero and bands, river banners, galleries, lightbox) and the trout-head header/favicon mark (public/photos/logo-head.svg, src/components/site-header.tsx). Commit 7b1d679.

## Design Health Score
| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | n/a | no state to report |
| 2 | Match system / real world | 1 | May dunes read as snow; captions name tannin the grade removed |
| 3 | User control and freedom | 3 | lightbox fine; scenes open as full-screen blue with no true-color view |
| 4 | Consistency and standards | 2 | blue and color frames alternate; cyan grade vs teal plates; tile and trout both on home |
| 5 | Error prevention | n/a | no input |
| 6 | Recognition rather than recall | 2 | favicon reads at 32 px, stripes at 16 px |
| 7 | Flexibility and efficiency | n/a | nothing to accelerate |
| 8 | Aesthetic and minimalist design | 2 | catch band works; elsewhere toned scenes still compete |
| 9 | Error recovery | n/a | no errors |
| 10 | Help and documentation | n/a | nothing user-facing |
| Total | | 10/20 | Acceptable (50%) |

## Design specificity
Concept fits (fish are proof, water is setting); execution generic: scene grade is grayscale + cyan color blend + fog at hue 222-240 vs the plates' teal at 206; portrait and scene grades share no common tone; Filson homepage on Dec 15, 2026 was mostly warm tan and neutral, with cool blue-gray in some shots. Detector: 0 failures in target; 1 advisory outside target (page.tsx:245 product-name font size, from 12d566d). Overlay ran on 4 pages headless: low-contrast on hero name/tagline (assumed white bg; real-pixel numbers confirm); other findings outside target; text-overflow findings are intentional truncation.

## Priority issues
1. [P1] Scenes toned but still presented as subjects: Two Hearted gallery leads with 4 captioned, zoomable blue scenes; mobile strip opens on a scene. Fix: scenes only as grounds (hero, band grounds, banner); drop river role from tannin-bank, hummock, wading, camp and home role from casting; mobile banner 4:3 to 2:1. Command: distill.
2. [P1] Scene grade cyan and off-palette; reads winter for May/Sept trips. Fix: one family: shadows lifted into teal (hue ~206), near-neutral highlights (cool-neutral per owner's "blue tones", reviewer proposed warm), scenes differ by strength not hue. Command: colorize.
3. [P1] Fog behind hero lettering. Desktop lightest-pixel, no shadow: name 2.76:1 (needs 3), tagline 2.10:1 (needs 4.5). Median: tagline desktop 2.78 before / 2.61 now; mobile 7.35 before / 4.07 now. Fix: dark teal top on the hero (measured 8.3/5.1 desktop, 9.0/7.5 mobile with proposal). Command: polish.
4. [P2] Captions contradict grade (tannin over sand on blue). Fix: drop scene captions with item 1; reword home river band line. Command: clarify.
5. [P2] Head mark: teal back on marine tile 1.32:1, outline dissolves; marine tile beside teal name. Fix: cream keyline on back and snout, dedicated 16 px drawing, true eye at 32+ px, consider teal tile. Command: polish.

## Persona red flags
- Traveling angler: May trip opens on snowy-looking valley; phone river page leads with blue block before name and live conditions.
- Jordan: blue thumbnails look disabled; tapping opens blue full-screen with no explanation.
- Casey: strip opens on a scene; gallery spends two rows on scenes.

## Minor observations
Portrait grade fog bleaches skies; scene grade invisible under band wash; steelhead-net murky (fish or scene?); pre-existing duplicate photos across home bands; DESIGN.md/PRODUCT.md stale; Next LCP warning on spawn fish print.

## Questions
Why do filler scenes carry captions, dates and zoom? Does the header need the head on home where the full trout sits below? Crop anglers at the chin so fish lead?

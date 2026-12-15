# Fonts vendored for the Open Graph card

The site loads its web fonts through `next/font/google`. The link-preview
image (`src/app/opengraph-image.tsx`) is rendered server-side by Satori, which
needs static font files (it cannot read variable fonts), so two static cuts of
Archivo are vendored here as TrueType:

- `archivo-expanded-800.ttf`: Archivo Expanded ExtraBold (width 125), for the name.
- `archivo-500.ttf`: Archivo Medium (width 100), for the line beneath.

Archivo is by Omnibus-Type and released under the SIL Open Font License 1.1.
Both cuts were downloaded from Google Fonts on December 15, 2026. They are used
only to draw the preview card; nothing else reads them.

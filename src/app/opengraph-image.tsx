import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

/**
 * The link-preview card: the Oxbow badge and the name in wide capitals on a
 * white page, over a deep-teal plate band, rendered at 1200x630 for iMessage,
 * Slack and social unfurls. Colors are the logo's own hex because the OG
 * renderer does not read oklch. Fonts and the logo are read from disk and
 * traced into the route (see src/assets/fonts).
 */
export const alt = "Michigan Flies: Hand-tied flies for the Great Lakes State salmon and steelhead rivers";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TEAL = "#104D54";
const CREAM = "#FCEAC8";
const INK = "#0B2326";
const RULE = "#9DB8BB";

export default async function OpenGraphImage() {
  // Read from disk (traced into the function bundle via outputFileTracingIncludes in next.config.ts).
  const root = process.cwd();
  const [wide, text, logo] = await Promise.all([
    readFile(path.join(root, "src/assets/fonts/archivo-expanded-800.ttf")),
    readFile(path.join(root, "src/assets/fonts/archivo-500.ttf")),
    readFile(path.join(root, "public/brand/oxbow-badge.svg")),
  ]);
  const logoSrc = `data:image/svg+xml;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#FFFFFF" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", padding: "40px 64px 24px" }}>
          <img src={logoSrc} alt="" width={200} height={200} style={{ width: 200, height: 200 }} />
          <div style={{ display: "flex", marginTop: 34, fontFamily: "Archivo Expanded", fontWeight: 800, fontSize: 84, lineHeight: 1, letterSpacing: 2, color: TEAL }}>
            MICHIGAN FLIES
          </div>
          <div style={{ display: "flex", marginTop: 22, width: 840, height: 1, background: RULE }} />
          <div style={{ display: "flex", marginTop: 20, fontFamily: "Archivo", fontWeight: 500, fontSize: 30, lineHeight: 1.25, color: INK, textAlign: "center" }}>
            Hand-tied flies for the Great Lakes State salmon and steelhead rivers
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 78, background: TEAL }}>
          <div style={{ display: "flex", fontFamily: "Archivo", fontWeight: 500, fontSize: 24, letterSpacing: 4, color: CREAM }}>michiganflies.com</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Archivo Expanded", data: new Uint8Array(wide).buffer, weight: 800, style: "normal" },
        { name: "Archivo", data: new Uint8Array(text).buffer, weight: 500, style: "normal" },
      ],
    },
  );
}

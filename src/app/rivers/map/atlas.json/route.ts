import { STOCKED_STREAMS_META } from "@/data";
import { buildAtlasData, formatIsoDate } from "@/lib/river-atlas-data";

/** Written once at build time, like the pages that draw it. */
export const dynamic = "force-static";

/**
 * The river map's data as a file of its own, for the Rivers page: a wide
 * screen fetches it after the page is up, and a phone never does. The map's
 * own page (/rivers/map) still carries the same data inline.
 */
export function GET() {
  return Response.json(buildAtlasData(STOCKED_STREAMS_META.regulationLayerEdited ? formatIsoDate(STOCKED_STREAMS_META.regulationLayerEdited) : null));
}

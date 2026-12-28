/** Queries of the DNR stocking table that the snapshot and the plant-site map share, so both read the same plants for a river. */
import type { DnrWater } from "../src/data/stocking-waters";

const PAGE = 2000;
const quote = (s: string) => s.replace(/'/g, "''");

export function stockingWhere(waters: DnrWater[]): string {
  return waters
    .map((w) => {
      const county = w.counties?.length ? ` AND County_Name IN (${w.counties.map((c) => `'${quote(c)}'`).join(",")})` : "";
      const inc = w.siteIncludes?.length ? ` AND (${w.siteIncludes.map((s) => `UPPER(sitename) LIKE '%${quote(s).toUpperCase()}%'`).join(" OR ")})` : "";
      const exc = (w.siteExcludes ?? []).map((s) => ` AND (sitename IS NULL OR UPPER(sitename) NOT LIKE '%${quote(s).toUpperCase()}%')`).join("");
      return `(waters_id = ${w.watersId}${county}${inc}${exc})`;
    })
    .join(" OR ");
}

export async function queryStocking<Row>(layer: string, where: string, outFields: string): Promise<Row[]> {
  const out: Row[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const params = new URLSearchParams({ f: "json", where, outFields, orderByFields: "stocking_date ASC,ObjectID ASC", resultOffset: String(offset), resultRecordCount: String(PAGE), returnGeometry: "false" });
    const res = await fetch(`${layer}/query?${params}`, { headers: { "User-Agent": "michiganflies.com stocking snapshot" } });
    if (!res.ok) throw new Error(`DNR query failed ${res.status}`);
    const json = (await res.json()) as { features?: { attributes: Row }[]; error?: { message: string } };
    if (json.error) throw new Error(`DNR query error: ${json.error.message} (${where})`);
    const rows = (json.features ?? []).map((f) => f.attributes);
    out.push(...rows);
    if (rows.length < PAGE) return out;
  }
}

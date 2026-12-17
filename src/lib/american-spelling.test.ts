import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The site is written in American English. Imports of research text tend to
 * bring British spellings back in, so this fails on the common ones.
 * Proper names keep their own spelling: the Sulphur hatch, the Great Autumn
 * Brown Sedge, and the credits and place names in the photo records.
 */
const BRITISH =
  /\b(colour\w*|discolour\w*|favour\w*|flavour\w*|behaviour\w*|neighbour\w*|honour\w*|labour\w*|harbour\w*|vapour\w*|odour\w*|centre[sd]?|centring|fibres?|metres?|litres?|theatres?|catalogue[sd]?|grey\w*|whilst|amongst|towards|fortnight\w*|organis(e|es|ed|ing|ation)|recognis(e|es|ed|ing)|realis(e|es|ed|ing)|analys(e|es|ed|ing)|travell(ed|ing|er)|modell(ed|ing)|labell(ed|ing)|cancell(ed|ing)|mould\w*|moult\w*|licence|defence|programme)\b/i;
const SKIP_FILES = [/photos\.json$/, /stocking\.json$/, /american-spelling\.test\.ts$/];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(ts|tsx|css|json|md)$/.test(name) && !SKIP_FILES.some((r) => r.test(path)) ? [path] : [];
  });
}

describe("American spelling", () => {
  it("has no British spellings in the site's source and data", () => {
    const hits = files("src").flatMap((path) =>
      readFileSync(path, "utf8")
        .split("\n")
        .flatMap((line, i) => {
          const m = line.match(BRITISH);
          return m ? [`${path}:${i + 1}: ${m[0]}`] : [];
        }),
    );
    expect(hits).toEqual([]);
  });
});

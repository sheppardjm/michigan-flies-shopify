import { normalize } from "./normalize";

/**
 * Narrow a list of choices to what the reader typed. Every word typed must
 * begin a word of the choice's name, in any order, so "big sable" finds the
 * Big Sable and never Big Creek. Run-together typing counts too ("ausable").
 * Names that begin with the words come first, then names that hold them as
 * typed, then the rest; ties keep the list's own order.
 */
export function searchOptions<T extends { label: string }>(options: T[], query: string): T[] {
  const q = normalize(query);
  if (!q) return options;
  const typed = q.split(" ");
  const squashed = q.replaceAll(" ", "");
  const rank = (label: string): number | null => {
    const name = normalize(label);
    if (name.startsWith(q)) return 0;
    if (` ${name}`.includes(` ${q}`)) return 1;
    const words = name.split(" ");
    if (typed.every((t) => words.some((w) => w.startsWith(t)))) return 2;
    // Run together, from the start of any word; three letters or more, so a stray letter never bridges two words.
    if (squashed.length >= 3 && words.some((_, i) => words.slice(i).join("").startsWith(squashed))) return 3;
    return null;
  };
  return options
    .map((option, i) => ({ option, i, r: rank(option.label) }))
    .filter((x): x is { option: T; i: number; r: number } => x.r !== null)
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.option);
}

/**
 * Copy tool for the Michigan voice.
 *
 *   copy.ts list  FILE... [--min 3]     every prose string, as "key<TAB>text"
 *   copy.ts apply FILE... --from EDITS  put rewritten lines back (same "key<TAB>text" format)
 *   copy.ts check [--base REF]          compare changed copy with REF (default: main): numbers, names, hedges, voice bans
 *
 * Keys in data files follow the record: `two-hearted.species.steelhead.notes`.
 * Keys in components are `#n`, the nth string in the file. They move when copy
 * is added or removed, so list again before a second pass on the same file.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import ts from "typescript";

interface Piece { key: string; text: string; start: number; end: number; kind: "jsx" | "string" | "template"; line: number }

const SKIP_PROPS = new Set(["className", "listClassName", "itemClassName", "sizes", "href", "url", "src", "id", "d", "viewBox", "title:source", "author", "license", "transform"]);

function idOf(o: ts.ObjectLiteralExpression): string | null {
  for (const want of ["id", "flyId", "speciesId", "hatchId", "name", "title"])
    for (const p of o.properties)
      if (ts.isPropertyAssignment(p) && p.name.getText() === want && ts.isStringLiteralLike(p.initializer)) return p.initializer.text;
  return null;
}

function keyFor(node: ts.Node): string {
  const parts: string[] = [];
  let child = node;
  for (let p = node.parent; p; child = p, p = p.parent) {
    if (ts.isPropertyAssignment(p)) parts.unshift(p.name.getText().replace(/["']/g, ""));
    else if (ts.isVariableDeclaration(p)) parts.unshift(p.name.getText());
    else if (ts.isArrayLiteralExpression(p)) {
      const id = ts.isObjectLiteralExpression(child) ? idOf(child) : null;
      parts.unshift(id ?? String(p.elements.indexOf(child as ts.Expression)));
    }
  }
  return parts.join(".");
}

function pieces(file: string, source: string): Piece[] {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out: Piece[] = [];
  const isComponent = file.endsWith("x");
  let n = 0;
  const seen = new Map<string, number>();
  const add = (node: ts.Node, text: string, start: number, end: number, kind: Piece["kind"]) => {
    let key = isComponent ? `#${n++}` : keyFor(node);
    if (!isComponent) {
      const c = seen.get(key) ?? 0;
      seen.set(key, c + 1);
      if (c) key += `~${c}`;
    }
    out.push({ key, text, start, end, kind, line: sf.getLineAndCharacterOfPosition(start).line + 1 });
  };
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) || ts.isTypeNode(node)) return;
    if (ts.isJsxAttribute(node) && SKIP_PROPS.has(node.name.getText())) return;
    if (ts.isPropertyAssignment(node) && SKIP_PROPS.has(node.name.getText())) return;
    if (ts.isJsxText(node)) {
      if (node.text.trim()) {
        const raw = node.getFullText();
        const lead = raw.length - raw.trimStart().length;
        add(node, unescapeJsx(raw.trim().replace(/\s*\n\s*/g, " ")), node.getFullStart() + lead, node.getFullStart() + raw.trimEnd().length, "jsx");
      }
      return;
    }
    if (ts.isStringLiteralLike(node)) { add(node, node.text, node.getStart(), node.getEnd(), ts.isNoSubstitutionTemplateLiteral(node) ? "template" : "string"); return; }
    if (ts.isTemplateExpression(node)) { add(node, node.getText().slice(1, -1), node.getStart(), node.getEnd(), "template"); node.templateSpans.forEach((s) => visit(s.expression)); return; }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

const unescapeJsx = (s: string) => s.replace(/&(apos|rsquo);/g, "'").replace(/&(quot|ldquo|rdquo);/g, '"').replace(/&amp;/g, "&").replace(/&nbsp;/g, "\u00a0");
const escapeJsx = (s: string) => s.replace(/&/g, "&amp;").replace(/'/g, "&apos;").replace(/"/g, "&quot;").replace(/\u00a0/g, "&nbsp;");
const words = (s: string) => s.replace(/\$\{[^}]*\}/g, "x").split(/\s+/).filter((w) => /[a-z]/i.test(w)).length;

const argv = process.argv.slice(2);
const cmd = argv.shift();
const opt = (name: string) => { const i = argv.indexOf(name); return i < 0 ? undefined : argv.splice(i, 2)[1]; };

/** Things a voice pass may never change without a source: numbers (words too), and how sure we are. */
const NUM_WORDS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
function numbers(s: string): string[] {
  const plain = s.replace(/\$\{[^}]*\}/g, " ").replace(/(\d),(\d{3})/g, "$1$2").toLowerCase();
  return (plain.match(/\d+(?:\.\d+)?|\b[a-z]+\b/g) ?? []).map((t) => (NUM_WORDS.indexOf(t) > 0 ? String(NUM_WORDS.indexOf(t) + 1) : t)).filter((t) => /^\d/.test(t));
}
const MONTHS = /\b(January|February|March|April|May|June|July|August|September|October|November|December|spring|summer|fall|winter|early|mid|late)\b/gi;
function names(s: string): string[] {
  return (s.replace(/\$\{[^}]*\}/g, " ").match(/(?<![.?!:]\s|^)\b(?:[A-Z][a-z]+|[A-Z]{2,})\b/g) ?? []).filter((w) => !["I", "We", "The", "It", "They", "You"].includes(w));
}
const minus = (a: string[], b: string[]) => { const rest = [...b]; return a.filter((x) => { const i = rest.indexOf(x); if (i < 0) return true; rest.splice(i, 1); return false; }); };
const missing = (a: string[], b: string[]) => [...new Set(a)].filter((x) => !b.includes(x));
const HEDGE = /\b(inferred|inference|estimate[ds]?|about|roughly|around|nearly|typically|usually|generally|probably|likely|may|might|suggests?|guess|unsourced|not sourced|unclear|no (?:study|source|record|count|survey|figure|date)\w*|we (?:found|have) no|according to|says?|reports?|per|cites?|cited|names?|lists?|listed|describes?|calls?|puts?)\b/i;
const BANS: [RegExp, string][] = [
  [/—|–(?!\d)/, "dash used as punctuation"],
  [/!(?!=)/, "exclamation point"],
  [/\b(?:isn't|not|aren't|wasn't) (?:just|only|merely)\b/i, "'not just X' construction"],
  [/\b(?:elevate|unleash|embark|delve|testament|nestled|boasts?|seamless|curated|passionate|unlock|game.changer|tapestry|bucket.list|tight lines)\b/i, "brochure word"],
  [/\b(?:ya|yah|ain't|eh\?|holy wah|you betcha|goin'|fishin'|nothin')\b/i, "costume dialect"],
  [/\b(?:god)?damn(?:ed|it)?\b|\b(?:hell|crap\w*|bastards?|bitch\w*|ass(?:es|hole)?|piss\w*|(?:bull)?shit\w*|f+u+c+k\w*|dang|darn|heck|frick\w*|freakin\w*|friggin\w*)\b/i, "swearing, or swearing with its hat off"],
];
/** Rules, credits and quoted records are not ours to rewrite. */
const FROZEN = /\b(?:sources?|moreSources|sections|steps|author|transcriptionNote|regulation\w*|rule|localShops|gauges)\b/;

if (cmd === "list") {
  const min = Number(opt("--min") ?? 3);
  for (const f of argv) {
    console.log(`== ${f}`);
    for (const p of pieces(f, readFileSync(f, "utf8"))) if (words(p.text) >= min) console.log(`${p.key}\t${p.text}`);
  }
} else if (cmd === "apply") {
  const from = opt("--from");
  if (!from) throw new Error("apply needs --from EDITS");
  const byFile = new Map<string, Map<string, string>>();
  let current = argv.length === 1 ? argv[0] : "";
  for (const line of readFileSync(from, "utf8").split("\n")) {
    if (line.startsWith("== ")) { current = line.slice(3).trim(); continue; }
    const tab = line.indexOf("\t");
    if (tab < 0) { if (line.trim()) throw new Error(`no tab: ${line.slice(0, 80)}`); continue; }
    if (!current) throw new Error("no '== file' line before the first edit");
    if (!byFile.has(current)) byFile.set(current, new Map());
    byFile.get(current)!.set(line.slice(0, tab), line.slice(tab + 1));
  }
  // Resolve every edit before writing any file, so a bad key changes nothing.
  const writes: [string, string, number][] = [];
  const bad: string[] = [];
  for (const [file, edits] of byFile) {
    let source = readFileSync(file, "utf8");
    const all = pieces(file, source);
    const keys = new Set(all.map((p) => p.key));
    for (const k of edits.keys()) if (!keys.has(k)) bad.push(`${file} ${k}`);
    for (const p of [...all].sort((a, b) => b.start - a.start)) {
      const next = edits.get(p.key);
      if (next === undefined || next === p.text) continue;
      const holes = (s: string) => (s.match(/\$\{[^}]*\}/g) ?? []).sort().join("|");
      if (holes(next) !== holes(p.text)) bad.push(`${file} ${p.key}: \${} slots differ`);
      const code = p.kind === "jsx" ? escapeJsx(next) : p.kind === "template" ? `\`${next}\`` : JSON.stringify(next);
      source = source.slice(0, p.start) + code + source.slice(p.end);
    }
    writes.push([file, source, edits.size]);
  }
  if (bad.length) { console.error(`Nothing written. Bad keys:\n${bad.join("\n")}`); process.exit(1); }
  for (const [file, source, n] of writes) { writeFileSync(file, source); console.log(`${file}: ${n}`); }
} else if (cmd === "check") {
  const base = opt("--base") ?? "main";
  const changed = execFileSync("git", ["diff", "--name-only", base, "--", "src"], { encoding: "utf8" }).split("\n").filter((f) => /\.tsx?$/.test(f) && !f.includes(".test.") && existsSync(f));
  let flags = 0;
  const say = (f: string, k: string, m: string) => { flags++; console.log(`${f} ${k}: ${m}`); };
  for (const f of changed) {
    let old: Piece[] = [];
    try { old = pieces(f, execFileSync("git", ["show", `${base}:${f}`], { encoding: "utf8", maxBuffer: 1e8 })); } catch { /* new file */ }
    const now = pieces(f, readFileSync(f, "utf8"));
    const oldText = new Set(old.map((p) => p.text));
    const fresh = now.filter((p) => !oldText.has(p.text) && words(p.text) >= 2);
    const compare = (k: string, a: string, b: string) => {
      const lostNum = minus(numbers(a), numbers(b)), newNum = missing(numbers(b), numbers(a));
      if (lostNum.length) say(f, k, `lost number ${lostNum.join(", ")}`);
      if (newNum.length) say(f, k, `NEW number ${newNum.join(", ")}`);
      const low = (s: string) => (s.match(MONTHS) ?? []).map((m) => m.toLowerCase());
      const lostWhen = missing(low(a), low(b)), newWhen = missing(low(b), low(a));
      if (lostWhen.length || newWhen.length) say(f, k, `timing words: lost [${lostWhen}] new [${newWhen}]`);
      const lostName = missing(names(a), b.match(/[A-Za-z]+/g) ?? []), newName = missing(names(b), a.match(/[A-Za-z]+/g) ?? []);
      if (lostName.length) say(f, k, `lost name ${lostName.join(", ")}`);
      if (newName.length) say(f, k, `NEW name ${newName.join(", ")}`);
      if (HEDGE.test(a) && !HEDGE.test(b)) say(f, k, `hedge or attribution gone (was "${a.match(HEDGE)![0]}")`);
    };
    if (f.endsWith("x")) {
      // Component keys shift, so compare the file as a whole.
      if (old.length) compare("(file)", old.map((p) => p.text).join(" \n. "), now.map((p) => p.text).join(" \n. "));
    } else {
      const was = new Map(old.map((p) => [p.key, p.text]));
      for (const p of fresh) { const a = was.get(p.key); if (a) compare(p.key, a, p.text); }
    }
    for (const p of fresh) for (const [re, why] of BANS) if (re.test(p.text)) say(f, `${p.key} L${p.line}`, `${why}: "${p.text.slice(0, 90)}"`);
    if (!f.endsWith("x")) for (const p of fresh) if (FROZEN.test(p.key)) say(f, p.key, "a rule, credit or source changed");
  }
  console.log(flags ? `${flags} flags. Each is a question, not a verdict: open the old line and answer it.` : "No flags.");
} else {
  console.log("usage: copy.ts list FILE... | apply [FILE] --from EDITS | check [--base REF]");
}

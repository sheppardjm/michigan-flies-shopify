/**
 * Leads for the legal check. Reads only.
 *
 *   scan.ts --out DIR [--only topic,topic]
 *
 * Writes DIR/leads.md, every line of visitor copy that touches a topic with a
 * legal edge, grouped by topic, and DIR/copy.txt, all of the copy. A line here
 * is something to read, not a finding: most of them are fine.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const COPY = ".claude/skills/michigan-voice/scripts/copy.ts";
const args = process.argv.slice(2);
const flag = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const out = flag("--out");
if (!out) throw new Error("Usage: scan.ts --out DIR [--only topic,topic]");
mkdirSync(out, { recursive: true });

interface Line { file: string; key: string; text: string }

const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const code = walk("src").filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f));

function fromCode(): Line[] {
  const text = execFileSync("pnpm", ["exec", "tsx", COPY, "list", ...code], { encoding: "utf8", maxBuffer: 1 << 28 });
  let file = "";
  return text.split("\n").flatMap((l) => {
    if (l.startsWith("== ")) file = l.slice(3);
    const tab = l.indexOf("\t");
    return tab > 0 ? [{ file, key: l.slice(0, tab), text: l.slice(tab + 1) }] : [];
  });
}

/** Prose held in JSON: strings with spaces, less drawn paths and links. Generated pages repeat themselves, so alike lines are kept once. */
function fromJson(): Line[] {
  const seen = new Set<string>();
  const found: Line[] = [];
  for (const file of walk("src/data").filter((f) => f.endsWith(".json"))) {
    const visit = (v: unknown, key: string) => {
      if (typeof v === "string") {
        const alike = v.replace(/\d+/g, "#");
        if (/[a-z]{3,} [a-z]{2,} /i.test(v) && !/^(M-?\d|https?:|\(c\))/.test(v) && !seen.has(alike)) found.push({ file, key, text: v.replace(/\s+/g, " ") });
        seen.add(alike);
      } else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) visit(x, key ? `${key}.${k}` : k);
    };
    visit(JSON.parse(readFileSync(file, "utf8")), "");
  }
  return found;
}

/** Topic, what to weigh, and the words that touch it. The rules are in references/rules.md. */
const TOPICS: Record<string, { ask: string; words: RegExp }> = {
  snagging: { ask: "Does it teach or wink at hooking fish anywhere but the mouth?", words: /\b(snagg|lining|lined (fish|them)|floss|foul[- ]?hook|rip(ping|ped)? (it|the fly|through))/i },
  "spawning-fish": { ask: "Does it send people to fish on redds, or through a spawning closure?", words: /\b(redds?|on (the )?gravel|spawning (fish|salmon|steelhead|trout|bed|gravel)|bedded|spawners)\b/i },
  weights: { ask: "On a river, does any weight hang below a hook, other than one on a dropper of 3 inches or more? Is the lure over an ounce?", words: /\b(drop[- ]?shot|below the (fly|flies|hook)|tag end|sinker|split shot|slinky|pencil lead|weight(s|ed)? (below|under|at the (end|bottom))|ounces?|oz)\b/i },
  hooks: { ask: "Trebles, wide gaps, more than two hooks, or hooks not in line? Fine on a lure in some water, not on a fly.", words: /\b(treble|double hook|stinger|trailing hook|two hooks|second hook|rear hook|hook gap|wide[- ]gap|tandem)\b/i },
  "not-a-fly": { ask: "Is a bead, spinner, blade, lip, jig, scent or bait said or shown as fit for flies-only water?", words: /\b(flies[- ]only|fly[- ]only|artificial[- ]lures?[- ]only|egg bead|pegged|beads? (is|are|fish)|spinner blade|propeller|scent|waxworms?|wax worms?|wigglers?)\b/i },
  bait: { ask: "Spawn, minnows, crayfish, chum: legal in that water, taken legally, not moved between waters or sold?", words: /\b(spawn (bag|sac)|spawn is|skein|roe|chum|minnows? (as|for) bait|live bait|crayfish (as|for) bait|goby|gobies|cured? eggs|egg cure|borax)\b/i },
  seasons: { ask: "Does it tell people to fish when or where it is shut, or state a season, size or limit that has gone stale?", words: /\b(open(s|ed)? (all year|year[- ]round|to fishing)|closed|season (opens|closes|runs)|last saturday|daily limit|possession|minimum size|keep (one|a fish|them|your)|limit is|no limit|legal)\b/i },
  "night-ice-dams": { ask: "Safety: does it send people into danger with no word of it, or within a closed zone at a dam or weir?", words: /\b(at night|after dark|wad(e|ing) (across|deep|out)|ice[- ]fish|through the ice|on the ice|dam apron|tailrace|below the dam|weir|spillway|alone|drown|swift|life jacket)\b/i },
  access: { ask: "Does it send people over private land, a railroad, a bridge or a dam, or call land public without a source?", words: /\b(trespass|private|public (land|access|water|easement)|railroad|trestle|walk (in|up|down|the)|get in at|park (at|by|near)|pull off|access|permission|posted)\b/i },
  eating: { ask: "Does it say a fish is good or safe to eat with no pointer to the state's Eat Safe Fish guide?", words: /\b(eat(ing)? (it|them|one|the fish)|good to eat|table|delicious|fillet|smoked|consum|mercury|pcb|pfas|eat safe)\b/i },
  "feathers-fur": { ask: "Is a material from a protected bird or animal? Waterfowl from hunting may be sold on flies; other wild migratory birds may not.", words: /\b(heron|egret|bittern|eagle|osprey|hawk|owl|crow|raven|robin|flicker|woodpecker|starling|snipe|woodcock|grouse|partridge|jungle cock|wood ?duck|mallard|teal|merganser|cormorant|seal|polar bear|bear hair|otter|mink|baby seal|marabou stork|condor|kingfisher|jay|plover|coot|goose|swan|turkey|bustard|toucan|macaw|kapok|moose|badger|wolf|lynx|bobcat|beaver|muskrat)\b/i },
  selling: { ask: "Is it a promise about price, stock, shipping, a refund, or where or how it is made, and is it true today?", words: /(\$\d|\b(pre-?order|reserve|ship(s|ping|ped)?|refund|return policy|guarantee|warranty|in stock|sold out|checkout|hand-?tied|made in|tied (in|at|by)|free|discount|sale|tax)\b)/i },
  claims: { ask: "A result promised, or a superlative stated as fact with nothing under it?", words: /\b(guarantee|always (catch|work)|never fails?|proven|best (fly|flies|in)|deadl(y|iest)|most effective|number one|#1|will catch|can't miss|irresistible|only (shop|site|fly))\b/i },
  endorsement: { ask: "Does it suggest that an agency, a shop or a guide backs the site or its flies? Is a tie to the person declared?", words: /\b(endors|approved by|partner|official|sponsor|recommended by|affiliate|in association|on behalf of|Orvis|Umpqua|Cabela|Bass Pro|Fulling Mill|trademark|registered|®|™)/i },
  credit: { ask: "Borrowed words or pictures: licensed, credited, and used as the license allows?", words: /\b(used with permission|permission|courtesy|copyright|licen[sc]e|creative commons|transcri|copied|word for word|published sheet|all rights)\b/i },
  people: { ask: "A private person named, a child, an exact catch spot, or a remark that could harm someone's name?", words: /\b(poach|cheat|scam|rip[- ]?off|incompetent|lied|liar|illegal(ly)?|arrest|blame|fault|his (son|daughter|wife)|years?[- ]old boy|my (dad|kid|son))\b/i },
  "tribal-waters": { ask: "Reservation or treaty water: whose rules, and is it said with respect?", words: /\b(tribal|tribe|treaty|reservation|Ojibwe|Odawa|Anishinaabe|Chippewa Indians)\b/i },
  collecting: { ask: "What the site gathers about visitors, and whether it says so.", words: /\b(cookies?|analytics|privacy|your email|we (collect|store|share)|location|sign up|newsletter|track(ing)? you)\b/i },
};

/** Things no word search shows: what the licenses on the pictures allow. */
function pictures(): string[] {
  const count = new Map<string, { n: number; who: Set<string> }>();
  for (const file of walk("src/data").filter((f) => /photos.*\.json$/.test(f))) {
    const visit = (v: unknown) => {
      if (Array.isArray(v)) return v.forEach(visit);
      if (!v || typeof v !== "object") return;
      const o = v as Record<string, unknown>;
      if ("license" in o || "photoId" in o) {
        const k = `${path.basename(file)}\t${String(o.license ?? "NO LICENSE RECORDED")}`;
        const was = count.get(k) ?? { n: 0, who: new Set<string>() };
        was.n++;
        was.who.add(String(o.author ?? o.observer ?? o.attribution ?? "NO NAME"));
        count.set(k, was);
      }
      Object.values(o).forEach(visit);
    };
    visit(JSON.parse(readFileSync(file, "utf8")));
  }
  return [...count].sort().map(([k, { n, who }]) => {
    const [file, license] = k.split("\t");
    const bad = /\bnc\b|-nc|noncommercial|\bnd\b|-nd|all rights|NO LICENSE/i.test(license) ? "  **not fit for a shop without a separate permission**" : "";
    return `- ${file}: ${n} under "${license}"${bad}. ${who.size <= 8 ? [...who].join("; ") : `${who.size} people`}`;
  });
}

const lines = [...fromCode(), ...fromJson()];
writeFileSync(path.join(out, "copy.txt"), lines.map((l) => `${l.file}\t${l.key}\t${l.text}`).join("\n"));
const only = flag("--only")?.split(",");
const report = ["# Leads for the legal check", "", "Each is a line to read, not a finding.", ""];
for (const [topic, { ask, words }] of Object.entries(TOPICS)) {
  if (only && !only.includes(topic)) continue;
  const hits = lines.filter((l) => words.test(l.text) && !/^(SRC|S)\.|\.(url|title:source)$/.test(l.key));
  report.push(`## ${topic} (${hits.length})`, "", ask, "");
  for (const { file, key, text } of hits) {
    const at = text.search(words);
    const from = Math.max(0, at - 160);
    report.push(`- \`${file.replace("src/", "")}\` ${key}: ${from ? "…" : ""}${text.slice(from, at + 260)}${text.length > at + 260 ? "…" : ""}`);
  }
  report.push("");
  console.log(`${topic}: ${hits.length}`);
}
if (!only || only.includes("credit")) report.push("## picture licenses", "", ...pictures(), "");
writeFileSync(path.join(out, "leads.md"), report.join("\n"));
console.log(`${lines.length} lines of copy read. Leads in ${path.join(out, "leads.md")}`);

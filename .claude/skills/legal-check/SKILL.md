---
name: legal-check
description: Read all the copy on the Michigan Flies site and find anything that tells a reader to break a fishing, trespass or wildlife law, or that could get the owner in trouble (sales promises, tax and shipping duties, credits, privacy, claims about people). Use it before a launch, a domain change or opening checkout, after a large batch of new copy, when a new DNR digest comes out, and whenever the user asks "is this legal", "can we say this", "will this get us in trouble" or for a legal, compliance or liability check, even for one page.
---
# Legal check

Two questions. Would a reader who did exactly what this page says break a law? Could the owner be held to something this page says?

This is a careful reading by someone who is not a lawyer. Say so in the report, once.

## Gather leads

Work in a scratch folder outside the repo. The script only reads.

```bash
pnpm exec tsx .claude/skills/legal-check/scripts/scan.ts --out DIR
pnpm exec tsx .claude/skills/legal-check/scripts/scan.ts --out DIR --only access,weights
```

It writes `DIR/leads.md`, grouped by topic with a question to ask of each, and `DIR/copy.txt`, every line of copy. A lead is a word that matched, and most are harmless. A clean topic proves nothing, so skim the copy of new pages too. The output is long. Read it in pieces and check that none was cut off.

## Judge

Read `references/rules.md` first. If its digest has expired, stop and get the new one.

For each lead, open the whole paragraph and picture a reader who takes it literally, on that river, on that date.

1. **Where and when.** Advice that is fine in July on Type 4 water can be a ticket in December on Type 1. Look at the river's own rules in `src/data/river-regs.json`.
2. **What the page leaves out.** Silence counts. A list of flies for a closed river reads as an invitation.
3. **Who said it.** Quoting a guide does not make it legal. We chose to print it.
4. **Is the rule real?** Find it in the digest or the statute. Do not fix copy because it feels risky.

Then use the pages the way a visitor does, because the scan cannot see behavior. Try the fly finder on a closed river, a river with flies-only water, and a date after the digest expires. Press Reserve. Look for a promise the owner has not made.

## Fix or ask

**Fix it yourself** when the rule is clear and the change is to wording: a missing closure, a trespass, a rig that breaks a rule, a fly wrongly offered for flies-only water. Law and safety text is plain. No jokes, and none of the house voice.

**Ask the owner** about anything that is theirs to decide or that only they know: taxes, licenses, hosting plan, shipping and refund terms, privacy, who gave permission for a picture, whether a claim about the shop is true. Never write a policy or a promise for them.

Do not:

- send readers off to look up a rule we can look up. Find it and print it.
- pile on warnings. One, where the mistake would happen.
- hand-edit generated files. River rules come from `scripts/build-river-regs.ts` and `scripts/local-regs.ts`.
- change a quotation, a credit or a license.
- put the owner's trips, private names or business affairs in the repo. It is public.

Finish with `pnpm typecheck`, `pnpm test`, `pnpm lint` and `pnpm validate-data`, and look at each page you changed.

## Report

Lead with what could have gotten a reader a ticket, and what you did. Then the owner's decisions, the ones that block the launch first. Then what you checked and found fine, in a line or two. Give the source for each rule, and say which points are your own reading of it.

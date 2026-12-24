/**
 * Letters as numbers (hub fee6cfd5): which words share a value. For each of the three original-language texts, every
 * distinct spelling (counted letters only, src/lib/letter-values.ts bareSpelling) grouped by its value, with how many
 * spellings share each value and the most frequent few, each with the first verse it appears in. Written to
 * public/letter-sums/<script>.json, fetched by the page only when someone counts a word.
 *   npx tsx scripts/build-letter-sums.mts
 * Reads public/texts (the texts as served): the Hebrew Bible (WLC, the 39 books), the Greek New Testament (Textus
 * Receptus) and the Quran (Tanzil, Uthmani).
 *
 * Each listed word also carries its Latin spelling and English (my brother, hub fee6cfd5, on 888: "What is AEYWV mat
 * 1:20 or DEDWKEV John 3:35 below it? ... whats the english equivalent?"): for Hebrew and Greek, the interlinear's most
 * common reading of that spelling (STEP Bible TAHOT / TAGNT, CC BY 4.0, from the local build in .cache-interlinear,
 * made by scripts/build-interlinear.mts: read only here). Arabic words have none yet. Without that cache the lists are
 * built as before, without English.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { bareSpelling, tokensOf, valueOf, type Script } from "../src/lib/letter-values";
import { LETTER_TEXTS } from "../src/lib/letter-texts";
import { DIVINE_SHOWN } from "../src/lib/word-journeys";

export type SumWord = [string, number, string] | [string, number, string, string, string];
export type SumsFile = { script: Script; source: string; spellings: number; values: Record<string, [number, ...SumWord[]]> };
const TOP = 6;

/** The divine name's own spellings (as Word journeys shows them, word-journeys.ts DIVINE_SHOWN): the name isn't
 *  pronounced, so it is shown as written, never as "Yahweh" (Fable, Dec 24). */
const DIVINE_MEANS = "the LORD";
const PRONOUNS = "my|your|his|its|our|their"; // (not "her": it is also an object, "saw her")

/**
 * A gloss as shown under a word: no trailing punctuation, no "<obj.>"-style tags, no "[the]"-style supplied words; the
 * interlinear's word-order possessives put the English way round ("father my" -> "my father", "in hand my" -> "in my
 * hand"); a Greek imperative's "do be" is just "be"; the divine name is "the LORD".
 */
const tidyGloss = (g: string) =>
  g
    .replace(/<[^>]*>/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/[;,.:!?·]+$/u, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(new RegExp(`^(.*?)(\\S+) (${PRONOUNS})$`), "$1$3 $2")
    .replace(/^do be /, "be ")
    .replace(/\bYahweh\b|\bYah\b/g, DIVINE_MEANS);

/**
 * Each counted spelling's most common [Latin spelling, English] in the interlinear (Hebrew, Greek); ties go to the
 * shorter, plainer reading. The Quran has none: its word glosses are still a pilot, not public (Fable, Dec 24).
 */
function glossesFor(script: Script): Map<string, [string, string]> {
  const tally = new Map<string, Map<string, number>>();
  const add = (orig: string, say: string, means: string) => {
    const w = bareSpelling(orig, script);
    const g = tidyGloss(means);
    if (!w || !g || !say) return;
    const k = `${say}\t${g}`;
    const m = tally.get(w) ?? new Map<string, number>();
    m.set(k, (m.get(k) ?? 0) + 1);
    tally.set(w, m);
  };
  const dir = ".cache-interlinear";
  const t = LETTER_TEXTS.find((x) => x.script === script);
  if (script !== "arabic" && t && existsSync(dir))
    for (const b of t.books) {
      const bd = `${dir}/${b.id}`;
      if (!existsSync(bd)) continue;
      for (const f of readdirSync(bd).filter((x) => /^\d+\.json$/.test(x))) {
        const ch = JSON.parse(readFileSync(`${bd}/${f}`, "utf8")) as Record<string, [string, string, string, string][]>;
        for (const ws of Object.values(ch))
          for (const [o, say, means, strong] of ws) {
            const divine = DIVINE_SHOWN[(strong ?? "").replace(/[A-Za-z]$/, "")];
            add(o, divine ?? say, divine ? DIVINE_MEANS : means);
          }
      }
    }
  const out = new Map<string, [string, string]>();
  for (const [w, m] of tally) {
    let best = "";
    let most = 0;
    for (const [k, c] of m) if (c > most || (c === most && (k.length < best.length || (k.length === best.length && k < best)))) [best, most] = [k, c];
    const [say, means] = best.split("\t");
    out.set(w, [say, means]);
  }
  return out;
}

for (const t of LETTER_TEXTS) {
  const glosses = glossesFor(t.script);
  const seen = new Map<string, { n: number; ref: string }>();
  for (const b of t.books) {
    const file = JSON.parse(readFileSync(`public/texts/${t.work}/${t.version}/${b.id}.json`, "utf8")) as { chapters: Record<string, { verses: { v: string; t: string }[] }> };
    for (const [c, ch] of Object.entries(file.chapters).sort((a, z) => Number(a[0]) - Number(z[0])))
      for (const v of ch.verses)
        for (const tok of tokensOf(v.t, t.script)) {
          const w = bareSpelling(tok, t.script);
          if (!w) continue;
          const s = seen.get(w);
          if (s) s.n++;
          else seen.set(w, { n: 1, ref: `${b.id}.${c}.${v.v}` });
        }
  }
  const by = new Map<number, [string, number, string][]>();
  for (const [w, s] of seen) {
    const val = valueOf(w, t.script);
    const list = by.get(val) ?? [];
    list.push([w, s.n, s.ref]);
    by.set(val, list);
  }
  const values: SumsFile["values"] = {};
  for (const [val, list] of [...by].sort((a, z) => a[0] - z[0])) {
    list.sort((a, z) => z[1] - a[1] || (a[0] < z[0] ? -1 : 1));
    values[val] = [list.length, ...list.slice(0, TOP).map((x): SumWord => (glosses.has(x[0]) ? [x[0], x[1], x[2], ...glosses.get(x[0])!] : x))];
  }
  const out: SumsFile = { script: t.script, source: t.name, spellings: seen.size, values };
  writeFileSync(`public/letter-sums/${t.script}.json`, JSON.stringify(out));
  console.log(`${t.script}: ${seen.size} spellings, ${by.size} values, English for ${glosses.size} spellings`);
}

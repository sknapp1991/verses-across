/**
 * Quran word by word, check (b) (docs/quran-word-by-word-plan.md section 5): the same word glossed the same way.
 *  - CONFLICT: the same written form (same letters and vowels, pause signs aside) with different glosses. Must be
 *    fixed, or listed in data/quran-words/review.json under "forms" with the reason (a real difference of sense).
 *  - info:     the same letters with other vowels or endings (أَحَدٌ "one", أَحَدٌۢ "anyone") glossed differently: often
 *    right (case, context), listed so a reader can scan them.
 *  - STYLE:    the house rules that a script can see: gloss at most 6 words; no archaic English (thee, thou, hath…);
 *    every gloss has at least one word outside brackets (brackets are only for words English adds). (The name
 *    Allah is checked by check (a).)
 *   npx tsx scripts/quran-words/check-consistency.mts [surah …]
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { bare, GLOSS_DIR, glossSurahs, loadGlosses, skeleton, type GlossFile } from "./lib.mjs";

export type Review = { verses?: Record<string, { accept: string[]; why: string }>; forms?: Record<string, string> };
export const loadReview = (dir = GLOSS_DIR): Review => {
  const f = path.join(dir, "review.json");
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as Review) : {};
};

export type Finding = { kind: "CONFLICT" | "info" | "STYLE"; form: string; detail: string; refs: string[] };
const ARCHAIC = /\b(thee|thou|thy|thine|ye|hath|hast|doth|dost|art|unto|\w+eth|\w+est)\b/i;

export function checkConsistency(files: GlossFile[], review: Review = {}): Finding[] {
  const byForm = new Map<string, Map<string, string[]>>();
  const bySkel = new Map<string, Map<string, string[]>>();
  const out: Finding[] = [];
  for (const g of files)
    for (const [v, ws] of Object.entries(g.verses))
      ws.forEach((w, i) => {
        const ref = `${g.surah}:${v}:${i + 1}`;
        const form = bare(w[0]).normalize("NFC");
        const gloss = w[1].trim();
        const add = (m: Map<string, Map<string, string[]>>, k: string) => {
          const e = m.get(k) ?? new Map<string, string[]>();
          e.set(gloss, [...(e.get(gloss) ?? []), ref]);
          m.set(k, e);
        };
        add(byForm, form);
        add(bySkel, skeleton(w[0]));
        if (gloss.split(/\s+/).length > 6) out.push({ kind: "STYLE", form, detail: `gloss longer than 6 words: "${gloss}"`, refs: [ref] });
        const archaic = ARCHAIC.exec(gloss.replace(/\b(?:interest|honest|forest|rest|test|best|chest|nest|west|east|least|beast|feast|guest|request|harvest|manifest|earnest|protest|contest|breast|priest|quest|unrest|modest|lest|arrest|invest|suggest|digest|interest)\b/gi, ""));
        if (archaic) out.push({ kind: "STYLE", form, detail: `archaic English "${archaic[0]}" in "${gloss}"`, refs: [ref] });
        if (!gloss.replace(/\([^)]*\)/g, "").trim()) out.push({ kind: "STYLE", form, detail: `gloss has no word outside brackets: "${gloss}"`, refs: [ref] });
      });
  for (const [form, gl] of byForm)
    if (gl.size > 1 && !review.forms?.[form])
      out.push({ kind: "CONFLICT", form, detail: [...gl].map(([g, r]) => `"${g}" (${r.length}×)`).join(" vs "), refs: [...gl.values()].flat() });
  for (const [sk, gl] of bySkel) {
    if (gl.size < 2) continue;
    // already reported as a conflict of one form? then not again as info
    const refs = [...gl.values()].flat();
    const forms = new Set(refs.map((r) => r));
    if (out.some((f) => f.kind === "CONFLICT" && f.refs.length === forms.size && f.refs.every((r) => forms.has(r)))) continue;
    out.push({ kind: "info", form: sk, detail: [...gl].map(([g, r]) => `"${g}" (${r.join(", ")})`).join(" vs "), refs });
  }
  return out;
}

if (process.argv[1] && /check-consistency\.mts$/.test(process.argv[1])) {
  const args = process.argv.slice(2).map(Number).filter(Boolean);
  const surahs = args.length ? args : glossSurahs();
  const found = checkConsistency(surahs.map((s) => loadGlosses(s)), loadReview());
  for (const f of found) console.log(`${f.kind.padEnd(8)} ${f.form}  ${f.detail}${f.kind === "info" ? "" : `  [${f.refs.join(", ")}]`}`);
  const n = (k: Finding["kind"]) => found.filter((f) => f.kind === k).length;
  console.log(`check (b) consistency: ${n("CONFLICT")} conflicts, ${n("STYLE")} style problems, ${n("info")} same-letters-other-gloss notes`);
  if (n("CONFLICT") || n("STYLE")) process.exitCode = 1;
}

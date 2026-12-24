/**
 * Interlinear data (ROADMAP ST1): every word of the Hebrew Old Testament and the Greek New Testament with its
 * transliteration, an English gloss, its Strong's number and its grammar in plain words, verse by verse, plus a
 * brief lexicon entry per Strong's number. From STEP Bible's tagged texts (Tyndale House, Cambridge; CC BY 4.0):
 * TAHOT (Hebrew, Leningrad Codex) and TAGNT (Greek: the words the Textus Receptus has, in its order, as TAGNT spells them;
 * where the TR's form differs from NA28's, the TR's form from TAGNT's variants column), the
 * TBESH / TBESG lexicons and the TEHMC / TEGMC grammar codes. Verse numbers follow the KJV.
 *
 * Input: data/raw/stepbible/*.txt (downloaded from github.com/STEPBible/STEPBible-Data; not in git).
 *   npx tsx scripts/build-interlinear.mts      → .cache-interlinear/ (too big for git: ~1,200 files)
 *   npx tsx scripts/upload-interlinear.ts      → R2 interlinear/…, served by /api/interlinear/…
 * Files:
 *   <book>/<chapter>.json   { "<verse>": [[original, transliteration, gloss, strong, grammar index], …] }
 *   grammar.json            ["Verb · Qal · Perfect · third person masculine singular", …]
 *   lex/<H|G><thousands>.json   { "<strong>": [lemma, transliteration, gloss, definition] }
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const RAW = path.join(ROOT, "data", "raw", "stepbible");
const OUT = path.join(ROOT, ".cache-interlinear");
const lines = (f: string) => readFileSync(path.join(RAW, f), "utf8").split(/\r?\n/);
const files = readdirSync(RAW);

/* ---------- grammar codes → plain words ---------- */
const GRAM = new Map<string, Map<string, string>>();
for (const f of files.filter((x) => /^TE[HG]MC/.test(x)))
  for (const l of lines(f)) {
    const [code, desc] = l.split("\t");
    if (!code || !desc || !/Function=/.test(desc) || GRAM.has(code.trim())) continue;
    const kv = new Map<string, string>();
    for (const part of desc.replace(/\([^)]*\)/g, "").split(";")) {
      const [k, v] = part.split("=").map((x) => x?.trim());
      if (k && v) kv.set(k, v);
    }
    GRAM.set(code.trim(), kv);
  }
/** "HVqp3ms" → "Verb · Qal · Perfect · third person masculine singular" */
function plain(code: string): string {
  const kv = GRAM.get(code);
  if (!kv) return "";
  const out: string[] = [];
  const fn = kv.get("Function") ?? "";
  if (fn) out.push(fn);
  for (const k of ["Stem", "Tense", "Form", "Voice", "Mood"]) {
    const v = kv.get(k);
    if (v && v !== "Common" && !out.includes(v)) out.push(v);
  }
  const pgn = [kv.get("Person") ? `${kv.get("Person")!.toLowerCase()} person` : "", kv.get("Case")?.toLowerCase() ?? "", kv.get("Gender")?.toLowerCase() ?? "", kv.get("Number")?.toLowerCase() ?? ""]
    .filter(Boolean)
    .join(" ");
  if (pgn) out.push(pgn);
  if (kv.get("State") === "Construct") out.push("construct (\"of\")");
  return out.join(" · ");
}
/** A Hebrew prefix in a word: "the", "and", "in"… as a grammar name. */
function prefixName(code: string): string {
  const kv = GRAM.get(code);
  if (!kv) return "";
  const fn = kv.get("Function") ?? "";
  return (fn === "Particle" && kv.get("Form") ? kv.get("Form")! : fn).replace(/\s*\(Hebrew\)/, "").toLowerCase();
}
const grammar: string[] = [];
const gIndex = new Map<string, number>();
const gid = (s: string) => {
  let i = gIndex.get(s);
  if (i === undefined) {
    i = grammar.push(s) - 1;
    gIndex.set(s, i);
  }
  return i;
};

/* ---------- texts ---------- */
type Word = [string, string, string, string, number];
const chapters = new Map<string, Record<string, Word[]>>(); // "book/chapter" → verse → words
const add = (book: string, ch: string, v: string, w: Word) => {
  const k = `${book}/${ch}`;
  const c = chapters.get(k) ?? {};
  (c[v] ??= []).push(w);
  chapters.set(k, c);
};
// The verse number our KJV-based reader uses: TAHOT gives the English one first (the Hebrew, if different, in
// round brackets); TAGNT gives its own first and the KJV's, if different, in square brackets (2Co.13.12[13.13]).
const REF = /^([1-3]?[A-Za-z]{2,3})\.(\d+)\.(\d+)(?:\[(\d+)\.(\d+)\])?/;
const refOf = (m: RegExpExecArray) => ({ book: m[1].toLowerCase(), ch: m[4] ?? m[2], v: m[5] ?? m[3] });
/** "[14] The", "{14.24} To Him" → "The", "To Him" (verse markers the taggers left in a few glosses). */
const gloss = (s: string) => s.replace(/^\s*(?:\[\d+\]|\{\d+\.\d+\})\s*/, "").replace(/\s+/g, " ").trim();
/** Hebrew as shown: vowels kept, cantillation marks and the editors' separators dropped. */
const hebrew = (s: string) => s.replace(/[֑-ֽ֯׃\\/]/g, "").trim();

// Hebrew: ref, Hebrew, transliteration, gloss, dStrongs, grammar … (prefixes split by "/"; the main word in {})
for (const f of files.filter((x) => x.startsWith("TAHOT")))
  for (const l of lines(f)) {
    const c = l.split("\t");
    const m = REF.exec(c[0] ?? "");
    if (!m || !c[1] || !c[4] || !/#\d/.test(c[0])) continue;
    const strongs = c[4].split("/");
    const main = Math.max(0, strongs.findIndex((s) => s.startsWith("{")));
    const strong = (strongs[main] ?? "").replace(/[{}]/g, "").replace(/\\.*$/, "");
    const grams = (c[5] ?? "").split("/");
    const lang = grams[0]?.[0] ?? "H"; // H (Hebrew) or A (Aramaic)
    const full = (g: string, i: number) => (i === 0 ? g : lang + g);
    const prefix = grams.slice(0, main).map((p, i) => prefixName(full(p, i))).filter(Boolean);
    const gram = [prefix.length ? `with ${prefix.join(" + ")}` : "", plain(full(grams[main] ?? "", main))].filter(Boolean).join("; ");
    const at = refOf(m);
    add(at.book, at.ch, at.v, [hebrew(c[1]), c[2].replace(/[./]/g, "").toLowerCase(), gloss(c[3].replace(/\//g, "")), strong, gid(gram)]);
  }

// Greek: ref, "Greek (translit)", English, "dStrongs=Grammar", "lemma=gloss", editions, variants … — the TR's words.
// Columns 1-4 give NA28's word. When the TR has that word too, the editions list has "TR". When the TR has a
// different form of it (spelling, case, tense, another word), the editions lack "TR" and the variants column gives
// the TR's reading instead, "¦"-separated: "Ἔλεον (t=Eleon) mercy - G1656=N-ASM in: TR+Byz". Rules:
//  1. editions has TR → NA's word, as before. 2. Else a variant whose "in:" list has TR → the TR's word, all from
//     that variant: form, transliteration, gloss, Strong's (even if it differs from NA's) and grammar. 3. Else the
//     TR omits the word: left out.
//  4. A variant of several words ("ἐν τοῖς οὐρανοῖς", for NA's one "οὐράνιος") becomes one entry per word; its
//     Strong's list is sometimes in number order, not word order, so each word gets the Strong's that the same form
//     has elsewhere in the TR (the listed order when unsure), and that form's usual gloss (the phrase's when none).
//  5. Word order: "TR»2" / "TR«3" (in editions or in a variant's "in:" list) means the TR has the word 2 places later
//     / 3 earlier: it goes right after the word at that place (ties keep TAGNT's order). Without a mark, NA's order.
//  6. An alternative-tags Strong's "G0846|G3165«G3450" is read as its last number (G3450), as STEP's own rows do.
type GreekRow = { book: string; ch: string; v: string; at: string; key: number; word: Word };
const greekRows: GreekRow[] = [];
let greekSkipped = 0;
let greekFromVariant = 0;
/** Greek without accents, breathings, case, final sigma or punctuation: to match a form across rows. */
const bare = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/ς/g, "σ").replace(/[^α-ω]/g, "");
const cleanWord = (s: string) => s.replace(/^\[+/, "").replace(/[.,;;··:!?¶\]¬]+$/, ""); // punctuation (; · in both encodings), ¶, ¬ and [[ ]] are the editor's
/** "G1473=P-1NS + G2532=CONJ" → [["G1473", "P-1NS"], ["G2532", "CONJ"]] */
const tagParts = (s: string) =>
  s.split(/\s*\+\s*/).map((p) => {
    const [n, code] = p.split("=");
    return [n.trim().split("«").pop()!.split("|")[0], code?.trim() ?? ""] as [string, string];
  });
/** TR displacement in an editions list: "…+TR»2+…" → 2, "TR«3" → -3, plain "TR" → 0, no TR → null. */
const trShift = (eds: string): number | null => {
  const m = /(?:^|\+)\s*TR(?:([»«])(\d+))?\s*(?:\+|$)/.exec(eds.trim());
  return m ? (m[1] ? (m[1] === "»" ? 1 : -1) * Number(m[2]) : 0) : null;
};
const VARIANT = /^(.+?) \(([tToO])=([^)]*)\) (.*?) - ([GH]\d{4}.*?) in: (.+)$/;
type Row = { c: string[]; m: RegExpExecArray; n: number };
const tagntRows: Row[] = [];
const formStrong = new Map<string, Map<string, number>>(); // bare form → Strong's → times, over the TR's own words
const formGloss = new Map<string, Map<string, number>>(); // bare form + Strong's → gloss → times
const formTags = new Map<string, string>(); // bare form → its Strong's=grammar tags, the first time the TR has it
const bump = (m: Map<string, Map<string, number>>, k: string, v: string) => {
  const x = m.get(k) ?? new Map<string, number>();
  x.set(v, (x.get(v) ?? 0) + 1);
  m.set(k, x);
};
for (const f of files.filter((x) => x.startsWith("TAGNT")))
  for (const l of lines(f)) {
    const c = l.split("\t");
    const m = REF.exec(c[0] ?? "");
    if (!m || !c[1] || !c[3] || !/#\d/.test(c[0])) continue;
    tagntRows.push({ c, m, n: Number(/#(\d+)/.exec(c[0])![1]) });
    if (trShift(c[5] ?? "") === null) continue;
    // grammar numbers in the order they had before the TR's variants were read, so they stay the same (a browser may
    // hold last week's grammar.json); the variants' new descriptions come after them
    gid(tagParts(c[3]).map(([, code]) => plain(code)).filter(Boolean).join(" + "));
    const form = bare(/^(.*?)\s*\(/.exec(c[1])?.[1] ?? c[1]);
    const strong = tagParts(c[3])[0][0];
    bump(formStrong, form, strong);
    bump(formGloss, `${form} ${strong}`, gloss(c[2]));
    if (!formTags.has(form)) formTags.set(form, c[3]);
  }
const top = (m: Map<string, number> | undefined) => (m ? [...m].sort((a, b) => b[1] - a[1])[0]?.[0] : undefined);
const trVariant = (c: string[]) =>
  (c[6] ?? "")
    .split("¦")
    .map((s) => VARIANT.exec(s.trim()))
    .find((v) => v && trShift(v[6]) !== null);
//  7. Where the TR writes two of NA's words as one, TAGNT can mark the TR on both rows: one is moved onto the
//     other, whose variant has the TR's one word. The moved word is already inside that word, and is left out when
//     it lands exactly on that row and (a) the TR's word is a numeral in letters (grammar "-ABB": "ρμδ" for
//     τεσσεράκοντα τέσσαρες, Rev 7:4; "χξς" for ἑξακόσιοι ἑξήκοντα ἕξ, Rev 13:18), or (b) the TR's word starts with
//     the moved word less its last letter, 3+ letters ("κακοποιός" for "κακὸν ποιῶν", "καταμόνας" Mrk 4:10; anywhere
//     in it if 4+: "συνανακειμένων" Jhn 12:2), or with the whole moved word of 3+ letters ("καίτοιγε" Act 17:27), or
//     (c) is the two joined with one vowel elided ("ταῦτα" = τ(ὰ) αὐτὰ; "κατὰ" = κα(ὶ) τὰ, Act 17:25, as Byz has
//     it); or, wherever it lands, (d) the TR's word is exactly the two joined: "διαπαντός", "ἐκ" + "πίπτοντες" =
//     "ἐκπίπτοντες" (Mrk 13:25, marked «3 where »3 is meant). Two letters alone (τὸ, ἐν, δὲ) are never enough.
const absorbed = new Set<Row>();
tagntRows.forEach((r, i) => {
  const tr = trShift(r.c[5] ?? "") === null ? trVariant(r.c) : undefined;
  if (!tr || /\s/.test(tr[1].trim())) return;
  const v = bare(tr[1]);
  const na = bare(/^(.*?)\s*\(/.exec(r.c[1])?.[1] ?? r.c[1]);
  for (let j = i - 6; j <= i + 6; j++) {
    const nb = tagntRows[j];
    if (!nb || j === i || nb.c[0].split("#")[0] !== r.c[0].split("#")[0]) continue;
    const s = trShift(nb.c[5] ?? "");
    if (!s) continue;
    const nf = bare(/^(.*?)\s*\(/.exec(nb.c[1])?.[1] ?? nb.c[1]);
    const lands = nb.n + s === r.n;
    const stem = nf.slice(0, -1);
    const elided = v === stem + na || v === nf + na.slice(1);
    const inside =
      /-ABB$/.test(tr[5]) || (stem.length >= 3 && (v.startsWith(stem) || (stem.length >= 4 && v.includes(stem)))) || (nf.length >= 3 && v.startsWith(nf));
    if ((lands && (inside || elided)) || v === nf + na || v === na + nf) absorbed.add(nb);
  }
});
//  8. "TR»1" also marks two words the TR writes as one: "μή πως" → "μήπως", "εἴ γε" → "εἴγε", "τὰ νῦν", "ἀπ᾽ ἄρτι".
//     Their order is already right, so a word moving one place stays put when it and the next word, joined, are a
//     one-word lexicon entry (TBESG: the first 3 letters of the next word are enough), or the next word is γε / περ.
const oneWordLemmas = files
  .filter((x) => x.startsWith("TBESG"))
  .flatMap((f) => lines(f).map((l) => l.split("\t")[3] ?? ""))
  .filter((w) => w && !/\s/.test(w.trim()))
  .map(bare);
const trFormOf = (c: string[]) => bare(trShift(c[5] ?? "") !== null ? (/^(.*?)\s*\(/.exec(c[1])?.[1] ?? c[1]) : (trVariant(c)?.[1] ?? ""));
const joinsNext = (a: string, b: string) =>
  b === "γε" || b === "περ" || oneWordLemmas.some((w) => (b.length >= 3 ? w.startsWith(a + b.slice(0, 3)) : w === a + b));
const joined = new Set<Row>();
tagntRows.forEach((r, i) => {
  const nb = tagntRows[i + 1];
  const tr = trVariant(r.c);
  const s = trShift(r.c[5] ?? "") ?? (tr ? trShift(tr[6]) : null);
  if (s !== 1 || !nb || nb.c[0].split("#")[0] !== r.c[0].split("#")[0]) return;
  const a = trFormOf(r.c);
  const b = trFormOf(nb.c);
  if (a && b && joinsNext(a, b)) joined.add(r);
});
//  9. TAGNT's notes column says where the TR spells a word its own way: "TR+Byz: Νεάπολιν ;". When that is one word
//     made of this row and the one before it (marked TR»1 or TR»0: "Νέαν πόλιν", "ἀγαθὸν ποιῆσαι", "ὑψηλὰ φρόνει",
//     "ἐπ᾽ αὐτοφώρῳ"), the TR's one word is given instead of the two, with the lexicon's entry for it (the one-word
//     TBESG lemma whose start matches the most of it, at least 60%; this row's Strong's when none) and this row's
//     grammar. Other notes are spellings of the same word and are left as TAGNT spells it.
const NOTE = /\+?\s*([A-Za-z0-9+»«]+):\s*([^;]+?)\s*;/g;
const trNote = (c: string[]) => [...(c[7] ?? "").matchAll(NOTE)].find((x) => trShift(x[1]) !== null)?.[2].trim();
const lemmaEntries = files
  .filter((x) => x.startsWith("TBESG"))
  .flatMap((f) => lines(f).map((l) => l.split("\t")))
  .filter((c) => /^G\d{4}/.test(c[0] ?? "") && c[3] && !/\s/.test(c[3].trim()))
  .map((c) => ({ lemma: bare(c[3]), strong: (c[1] ?? "").replace(/\s*=.*$/, "").trim(), gloss: (c[6] ?? "").replace(/<[^>]+>/g, "").trim() }));
const TRANSLIT: Record<string, string> = { α: "a", β: "b", γ: "g", δ: "d", ε: "e", ζ: "z", η: "ē", θ: "th", ι: "i", κ: "k", λ: "l", μ: "m", ν: "n", ξ: "x", ο: "o", π: "p", ρ: "r", σ: "s", ς: "s", τ: "t", υ: "u", φ: "ph", χ: "ch", ψ: "ps", ω: "ō" };
/** "ὑψηλοφρόνει" → "hupsēlophronei", in TAGNT's style (rough breathing "h", γγ/γκ "ng"/"nk"). */
const translit = (w: string) => {
  const d = w.normalize("NFD").toLowerCase();
  const rough = /^.[\u0300-\u036f]*.?[\u0300-\u036f]*/.exec(d)![0].includes("\u0314"); // on the first vowel or diphthong
  const t = [...d.replace(/[^α-ως]/g, "")].map((ch, i, a) => (ch === "γ" && "γκξχ".includes(a[i + 1] ?? "") ? "n" : TRANSLIT[ch] ?? "")).join("");
  return (rough ? "h" : "") + t;
};
/** The one-word TBESG entry whose start matches the most of a word, at least 60% of it (none if no entry does). */
const lemmaFor = (word: string) => {
  const fb = bare(word);
  const shared = (l: string) => {
    let k = 0;
    while (k < l.length && l[k] === fb[k]) k++;
    return k;
  };
  return lemmaEntries.reduce<{ e?: (typeof lemmaEntries)[number]; n: number }>((b, e) => (shared(e.lemma) > b.n ? { e, n: shared(e.lemma) } : b), {
    n: Math.max(3, Math.ceil(fb.length * 0.6) - 1),
  }).e;
};
/** Strong's, gloss and grammar for a one-word TR form made of two tagged words: as TAGNT tags the same form elsewhere
 *  in the TR (κἀγώ "G1473 + G2532", like its 66 other rows), else its own lexicon entry (καταμόνας G2651), else
 *  the tags given here (always, for a crasis with καί: TAGNT files those under καί). */
const tagsFor = (form: string, given: [string, string][], givenGloss: string, lexicon = true): [string, string, number] => {
  const seen = formTags.get(bare(form));
  if (seen) {
    const p = tagParts(seen);
    return [p[0][0], top(formGloss.get(`${bare(form)} ${p[0][0]}`)) ?? givenGloss, gid(p.map(([, code]) => plain(code)).filter(Boolean).join(" + "))];
  }
  const e = lexicon ? lemmaFor(form) : undefined;
  return [e?.strong ?? given[0][0], e?.gloss ?? givenGloss, gid(given.map(([, code]) => plain(code)).filter(Boolean).join(" + "))];
};
/** A word joined from two keeps one accent: the first word's grave goes when an accent follows ("κατὰμόνας" → "καταμόνας").
 *  Letter by letter, so every other letter keeps TAGNT's own code points (its oxia ό, not NFC's tonos ό). */
const oneAccent = (w: string) => {
  const ch = [...w];
  const accent = (c: string) => /[\u0301\u0342]/.test(c.normalize("NFD"));
  const i = ch.findIndex((c, k) => c.normalize("NFD").includes("\u0300") && ch.slice(k + 1).some(accent));
  if (i >= 0) ch[i] = ch[i].normalize("NFD").replace("\u0300", "").normalize("NFC"); // ὰ → α: no acute left to re-encode
  return ch.join("");
};
const noteMerge = new Map<Row, Word>(); // second row → the TR's one word
tagntRows.forEach((r, i) => {
  const nb = tagntRows[i + 1];
  if (!nb || nb.c[0].split("#")[0] !== r.c[0].split("#")[0] || !/(?:^|\+)TR»[01](?:\+|$)/.test(r.c[5] ?? "")) return;
  const note = trNote(nb.c);
  if (!note || /\s/.test(note) || trShift(nb.c[5] ?? "") === null) return;
  const firstWord = /^(.*?)\s*\(/.exec(r.c[1])?.[1] ?? r.c[1];
  const secondWord = cleanWord(/^(.*?)\s*\(/.exec(nb.c[1])?.[1] ?? nb.c[1]);
  const first = bare(firstWord);
  const second = bare(secondWord);
  const fb = bare(note);
  // καί + a word starting with a vowel is written as one in the TR (crasis): "καὶ ἐγὼ" → κἀγώ, "καὶ ἐκεῖ" → κἀκεῖ.
  // The notes spell these unevenly ("Κακεῖθεν", "κα᾽κεῖνος"), so the form is made here: κἀ + the word less its vowel.
  const crasis = first === "και" && fb === "κα" + second.slice(1);
  if (!crasis && (!fb.startsWith(first.slice(0, Math.min(3, first.length))) || fb.length <= second.length + 1)) return;
  // κ + ἀ (U+1F00, as TAGNT writes κἀγώ) + the second word from its second letter on, its code points untouched
  const form = crasis ? (/^Κ/.test(firstWord) ? "Κ" : "κ") + "\u1f00" + secondWord.replace(/^.[\u0300-\u036f]*/u, "") : oneAccent(cleanWord(note));
  const given: [string, string][] = crasis ? [["G2532", "CONJ"], ...tagParts(nb.c[3])] : tagParts(nb.c[3]);
  const [strong, g, gram] = tagsFor(form, given, gloss(nb.c[2]), !crasis);
  noteMerge.set(nb, [form, translit(form), g, strong, gram]);
  absorbed.add(r);
});
for (const row of tagntRows) {
  const { c, m, n } = row;
  const at = refOf(m);
  const verse = c[0].split("#")[0];
  const shift = joined.has(row) ? 0 : trShift(c[5] ?? "");
  if (absorbed.has(row)) {
    greekSkipped++;
    continue;
  }
  if (shift !== null) {
    const wm = /^(.*?)\s*\((.*)\)\s*$/.exec(c[1]);
    // "G0976=N-NSF"; a crasis (two words in one) is "G1473=P-1NS + G2532=CONJ": grammar of each, joined
    const parts = tagParts(c[3]);
    const gram = parts.map(([, code]) => plain(code)).filter(Boolean).join(" + ");
    const word: Word = noteMerge.get(row) ?? [cleanWord(wm ? wm[1] : c[1]), (wm ? wm[2] : "").toLowerCase(), gloss(c[2]), parts[0][0], gid(gram)];
    greekRows.push({ ...at, at: verse, key: n + shift + (shift ? 0.5 : 0), word });
    continue;
  }
  const tr = trVariant(c);
  if (!tr) {
    greekSkipped++;
    continue;
  }
  greekFromVariant++;
  const vShift = joined.has(row) ? 0 : trShift(tr[6])!;
  const key = n + vShift + (vShift ? 0.5 : 0);
  const forms = tr[1].trim().split(/\s+/).map(cleanWord);
  const translits = tr[3].trim().split(/\s+/);
  let parts = tagParts(tr[5]);
  if (forms.length === 1 || parts.length !== forms.length) {
    // one word (a crasis keeps all its tags), or a list that doesn't split word by word: kept as one entry. A one-word
    // reading with several tags (καταμόνας "G2596 + G3441", καίτοιγε, κἀκεῖθεν, εἴπερ) is filed under its own
    // tags as tagsFor finds them: like its other TR rows (κἀκεῖθεν), else its lexicon entry (καταμόνας G2651).
    const one = cleanWord(tr[1].trim());
    if (forms.length === 1 && parts.length > 1) {
      const [strong, , gram] = tagsFor(one, parts, gloss(tr[4]));
      greekRows.push({ ...at, at: verse, key, word: [one, tr[3].trim().toLowerCase(), gloss(tr[4]), strong, gram] });
      continue;
    }
    const gram = parts.map(([, code]) => plain(code)).filter(Boolean).join(" + ");
    greekRows.push({ ...at, at: verse, key, word: [one, tr[3].trim().toLowerCase(), gloss(tr[4]), parts[0][0], gid(gram)] });
    continue;
  }
  // several words: give each the Strong's its form has elsewhere in the TR; the listed order when that's no help
  const score = (p: [string, string][]) => p.reduce((s, [num], i) => s + (formStrong.get(bare(forms[i]))?.get(num) ?? 0), 0);
  const perms = (a: [string, string][]): [string, string][][] =>
    a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r]));
  let best = score(parts);
  for (const p of perms(parts)) if (score(p) > best) [best, parts] = [score(p), p];
  forms.forEach((form, i) => {
    const [num, code] = parts[i];
    const g = top(formGloss.get(`${bare(form)} ${num}`)) ?? gloss(tr[4]);
    const translit = (translits.length === forms.length ? translits[i] : i === 0 ? tr[3] : "").toLowerCase();
    greekRows.push({ ...at, at: verse, key: key + i / 100, word: [form, translit, g, num, gid(plain(code))] });
  });
}
// In TR order within each of TAGNT's verses (stable: equal places keep TAGNT's order), then by KJV verse.
const byVerse = new Map<string, GreekRow[]>();
for (const r of greekRows) (byVerse.get(r.at) ?? byVerse.set(r.at, []).get(r.at)!).push(r);
for (const rows of byVerse.values())
  for (const r of rows.map((r, i) => ({ r, i })).sort((a, b) => a.r.key - b.r.key || a.i - b.i)) add(r.r.book, r.r.ch, r.r.v, r.r.word);

/* ---------- lexicons ---------- */
const lex: Record<string, Record<string, [string, string, string, string]>> = {};
const strip = (h: string) =>
  h
    .replace(/<br\s*\/?>/gi, "; ")
    .replace(/<[^>]+>/g, "")
    .replace(/_{2,}/g, "")
    .replace(/\s*;\s*(;\s*)+/g, "; ")
    .replace(/^[\s;:]+/, "")
    .replace(/\s+/g, " ")
    .trim();
for (const f of files.filter((x) => /^TBES[HG]/.test(x)))
  for (const l of lines(f)) {
    const c = l.split("\t");
    if (!/^[HG]\d{4}/.test(c[0] ?? "") || !c[1]) continue;
    const key = c[1].replace(/\s*=.*$/, "").trim(); // the extended Strong's number of this entry
    if (!/^[HG]\d{4}[A-Z]?$/.test(key)) continue;
    let def = strip(c[7] ?? "");
    if (def.length > 600) def = def.slice(0, def.lastIndexOf(" ", 600)) + " …";
    const shard = key[0] + Math.floor(parseInt(key.slice(1, 5), 10) / 1000);
    (lex[shard] ??= {})[key] = [hebrew(c[3] ?? ""), (c[4] ?? "").replace(/\./g, ""), strip(c[6] ?? ""), def];
  }

/* ---------- write ---------- */
// Clear the old build but keep the upload record, so only changed files are uploaded again.
mkdirSync(OUT, { recursive: true });
for (const d of readdirSync(OUT)) if (d !== ".uploaded.json") rmSync(path.join(OUT, d), { recursive: true, force: true });
let words = 0;
for (const [k, verses] of chapters) {
  const [book, ch] = k.split("/");
  mkdirSync(path.join(OUT, book), { recursive: true });
  writeFileSync(path.join(OUT, book, `${ch}.json`), JSON.stringify(verses));
  for (const v of Object.values(verses)) words += v.length;
}
writeFileSync(path.join(OUT, "grammar.json"), JSON.stringify(grammar));
// A stamp of this build for the site's /api/interlinear requests (?v=…), so a browser never pairs last week's
// cached grammar.json or concordance with a new chapter file. Rewritten only when the data changes.
const stamp = createHash("sha1").update(JSON.stringify([grammar, [...chapters], lex])).digest("hex").slice(0, 10);
const STAMP = path.join(ROOT, "src", "lib", "interlinear-version.ts");
const stampSrc = `/** Generated by scripts/build-interlinear.mts: changes when the interlinear data does. Don't edit. */\nexport const INTERLINEAR_V = "${stamp}";\n`;
if (!existsSync(STAMP) || readFileSync(STAMP, "utf8") !== stampSrc) writeFileSync(STAMP, stampSrc);
mkdirSync(path.join(OUT, "lex"), { recursive: true });
for (const [shard, entries] of Object.entries(lex)) writeFileSync(path.join(OUT, "lex", `${shard}.json`), JSON.stringify(entries));
console.log(
  `${chapters.size} chapters, ${words} words (${greekFromVariant} Greek words in the TR's own form from TAGNT's variants, ${greekSkipped} not in the TR left out, ${absorbed.size} of them inside a neighbour's TR form (${noteMerge.size} from TAGNT's notes); ${joined.size} one-place moves read as two words written as one), ${grammar.length} grammar descriptions, ${Object.values(lex).reduce((a, x) => a + Object.keys(x).length, 0)} lexicon entries`,
);

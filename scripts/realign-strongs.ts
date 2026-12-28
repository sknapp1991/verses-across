/**
 * Re-check machine-aligned Strong's tags against the original-language words of each verse.
 *
 *   tsx scripts/realign-strongs.ts lsg1910 [--dry] [--show jhn:3:16,...]
 *   tsx scripts/realign-strongs.ts web|asv|bbe [--dry] [--out <dir>] [--show ...]
 *   then: tsx scripts/test-strongs-key.mts   (agreement with the hand answer key)
 * Run after `npm run strongs:extract` (it rewrites data/strongs/<version>; `npm run pack` copies it to public/).
 *
 * French (Louis Segond 1910). eBible's fraLSG tags are often off: in John 3:16 "aimé" carries G3588 (the Greek
 * article) instead of G25 (agapaō), and "le", "son" carry G1519 ("into"), a word that isn't in the verse at all.
 * Every tag is scored against the Strong's numbers that really are in that verse (Greek NT / Hebrew OT tags, plus
 * the KJV's), using how often the French word and the number appear in the same verses across the whole Bible (Dice):
 *   - a tag that fits (number in the verse and about as likely as the best candidate) is kept;
 *   - a tag with a clearly better candidate is moved to it;
 *   - otherwise a tag whose number is in the verse is kept, and one whose number isn't is dropped.
 * French articles and little grammar words (le, la, de, et, il, qu…) are left untagged, as the KJV leaves "the";
 * nothing is moved onto the Greek article (G3588) or the Hebrew object marker (H853).
 *
 * English (WEB, ASV, BBE). eBible's tags for these were shifted: WEB Gen 1:1 had "God" = H8064 (heaven). Their
 * tags are not trusted at all; the words are tagged afresh from the reader's own verse text:
 *   - the KJV's hand tagging is the dictionary: for every English word, how often the KJV tags it, and with which
 *     numbers (exact word first, then a light stem: believeth / believes / believed → believ);
 *   - a word is tagged only if the KJV usually tags it (so "the", "my", "of" stay untagged, as in the KJV), and only
 *     with a number that really is in this verse (Hebrew OT / Greek NT words, plus the KJV's numbers);
 *   - a word the KJV never uses ("whoever", "formless") falls back to how often it and the number share verses in
 *     this version (Dice), with a stricter bar; anything without good evidence is left untagged.
 * The result is measured, not assumed: scripts/test-strongs-key.mts against scripts/strongs-answer-key.json.
 */
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA = path.join(ROOT, "data", "strongs");
const TEXTS = path.join(ROOT, "data", "texts", "bible");
const TARGET = process.argv.slice(2).find((a) => /^[a-z0-9]+$/.test(a) && !a.startsWith("-")) ?? "lsg1910";
const REFS = ["greek", "hebrew", "kjv"];
const dry = process.argv.includes("--dry");
const outArg = process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : null;
const OUT_DIR = outArg ? path.resolve(outArg) : path.join(DATA, TARGET);
const showArg = process.argv[process.argv.indexOf("--show") + 1];
const SHOW = new Set(process.argv.includes("--show") ? showArg.split(",") : ["jhn:3:16", "gen:1:1", "gen:1:2", "psa:23:1", "rom:5:8", "1jn:4:8", "jhn:1:1", "mat:5:9"]);

type Tag = [string, ...string[]];
type BookTags = Record<string, Tag[]>;

const read = async (dir: string, f: string): Promise<BookTags | null> => {
  try {
    return JSON.parse(await readFile(path.join(DATA, dir, f), "utf8"));
  } catch {
    return null;
  }
};

/** Strong's numbers in nearly every verse: never a target for a move. */
const PARTICLES = new Set(["G3588", "H853"]);

async function writeBooks(books: Map<string, BookTags>) {
  if (dry) return;
  await mkdir(OUT_DIR, { recursive: true });
  for (const [book, tags] of books)
    await writeFile(
      path.join(OUT_DIR, `${book}.json`),
      `{\n${Object.entries(tags).map(([k, t]) => `${JSON.stringify(k)}:${JSON.stringify(t)}`).join(",\n")}\n}\n`,
    );
  console.log(`wrote ${path.relative(ROOT, OUT_DIR)}`);
}

// ---------------------------------------------------------------- French (lsg1910)

/** Light French stemmer: lower case, drop common verb/plural/gender endings (aimé, aimer, aimons, aime → aim). */
function stemFr(surface: string): string {
  const w = surface.toLowerCase().normalize("NFC").trim();
  if (w.includes(" ")) return w;
  const m = /^(.{3,}?)(aient|ions|iez|ons|ez|ent|ais|ait|ées|és|ée|er|é|es|e|s)$/.exec(w);
  return m ? m[1] : w;
}

/** Grammar words: untagged (their tags were mostly spill-over from the words next to them). */
const STOP_FR = new Set("le la les l un une des du de d au aux et a à ont est été il ils elle elles qu que qui se s y en ce c".split(" "));

async function realignFrench() {
  const files = (await readdir(path.join(DATA, TARGET))).filter((f) => f.endsWith(".json"));
  type Verse = { book: string; key: string; tags: Tag[]; cand: Set<string> };
  const verses: Verse[] = [];
  const books = new Map<string, BookTags>();
  for (const f of files) {
    const book = f.replace(/\.json$/, "");
    const tags = (await read(TARGET, f))!;
    books.set(book, tags);
    const refs = (await Promise.all(REFS.map((r) => read(r, f)))).filter(Boolean) as BookTags[];
    for (const [key, t] of Object.entries(tags)) {
      const cand = new Set<string>();
      for (const r of refs) for (const [, ...nums] of r[key] ?? []) for (const n of nums) cand.add(n);
      if (cand.size) verses.push({ book, key, tags: t, cand });
    }
  }

  // Verse-level co-occurrence counts.
  const nW = new Map<string, number>();
  const nN = new Map<string, number>();
  const nWN = new Map<string, number>();
  const inc = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
  for (const v of verses) {
    const ws = new Set(v.tags.map(([s]) => stemFr(s)));
    for (const n of v.cand) inc(nN, n);
    for (const w of ws) {
      inc(nW, w);
      for (const n of v.cand) inc(nWN, `${w}|${n}`);
    }
  }
  const dice = (w: string, n: string) => (2 * (nWN.get(`${w}|${n}`) ?? 0)) / ((nW.get(w) ?? 0) + (nN.get(n) ?? 0) || 1);

  let kept = 0, moved = 0, dropped = 0, total = 0;
  const shown: string[] = [];
  for (const v of verses) {
    const before = v.tags.map((t) => [...t] as Tag);
    const next: Tag[] = [];
    for (const [surface, ...nums] of v.tags) {
      total++;
      if (STOP_FR.has(surface.toLowerCase())) {
        dropped++;
        continue;
      }
      const w = stemFr(surface);
      let best = "", bestD = 0;
      for (const n of v.cand) {
        if (PARTICLES.has(n)) continue;
        const d = dice(w, n);
        if (d > bestD) (best = n), (bestD = d);
      }
      const src = nums.find((n) => v.cand.has(n) && !PARTICLES.has(n));
      const srcD = src ? dice(w, src) : 0;
      if (src && srcD >= 0.6 * bestD) {
        next.push([surface, src]);
        kept++;
      } else if (best && bestD >= 0.05 && (nWN.get(`${w}|${best}`) ?? 0) >= 3) {
        next.push([surface, best]);
        moved++;
      } else if (src) {
        next.push([surface, src]); // no strong alternative: trust the source
        kept++;
      } else {
        dropped++; // untagged: the word card still works, it just shows no original word
      }
    }
    books.get(v.book)![v.key] = next;
    if (SHOW.has(`${v.book}:${v.key}`))
      shown.push(
        `${v.book} ${v.key}\n  before: ${before.map(([s, ...n]) => `${s}=${n.join("/")}`).join(" ")}\n  after:  ${next.map(([s, n]) => `${s}=${n}`).join(" ")}`,
      );
  }

  console.log(shown.join("\n"));
  console.log(`${TARGET}: ${total} tags in ${verses.length} verses: ${kept} kept, ${moved} moved, ${dropped} dropped`);
  await writeBooks(books);
}

// ---------------------------------------------------------------- English (web, asv, bbe)

/** Words in a verse, in reading order (apostrophes kept inside a word: "hasn’t", "God’s"). */
export function words(text: string): string[] {
  return text.match(/[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu) ?? [];
}
/** Lower case, possessive dropped. */
export const norm = (w: string) => w.toLowerCase().replace(/['’]s$/, "");
/** Light English stem: believeth / believes / believed / believing → believ; heavens → heaven. */
export function stemEn(w: string): string {
  const x = norm(w);
  const m = /^(.{3,}?)(eth|est|ing|ed|es|s|e)$/.exec(x);
  return m ? m[1] : x;
}

type Stats = { occ: Map<string, number>; tagged: Map<string, number>; pair: Map<string, number> };
const newStats = (): Stats => ({ occ: new Map(), tagged: new Map(), pair: new Map() });
const bump = (m: Map<string, number>, k: string, by = 1) => m.set(k, (m.get(k) ?? 0) + by);

async function chapters(version: string, book: string) {
  const out = new Map<string, string>();
  let names: string[] = [];
  try {
    names = await readdir(path.join(TEXTS, version, book));
  } catch {
    return out;
  }
  for (const f of names) {
    if (!/^\d+\.json$/.test(f)) continue;
    const c = JSON.parse(await readFile(path.join(TEXTS, version, book, f), "utf8"));
    for (const v of c.verses) if (!v.cont) out.set(`${c.chapter}:${v.v}`, v.t as string);
  }
  return out;
}

async function realignEnglish() {
  const files = (await readdir(path.join(DATA, "kjv"))).filter((f) => f.endsWith(".json"));
  // 1. The KJV as dictionary: per word (exact) and per stem, how often it occurs, how often it is tagged, with what.
  const exact = newStats();
  const stem = newStats();
  /** cand: number → how many times it is in the verse (Hebrew/Greek words; the KJV's count if more, 1 if only there). */
  type Verse = { book: string; key: string; text: string; cand: Map<string, number> };
  const verses: Verse[] = [];
  for (const f of files) {
    const book = f.replace(/\.json$/, "");
    const kjv = (await read("kjv", f)) ?? {};
    const kjvText = await chapters("kjv", book);
    for (const text of kjvText.values())
      for (const w of words(text)) {
        bump(exact.occ, norm(w));
        bump(stem.occ, stemEn(w));
      }
    for (const tags of Object.values(kjv))
      for (const [surface, ...nums] of tags)
        for (const w of words(surface)) {
          bump(exact.tagged, norm(w));
          bump(stem.tagged, stemEn(w));
          for (const n of nums) {
            bump(exact.pair, `${norm(w)}|${n}`);
            bump(stem.pair, `${stemEn(w)}|${n}`);
          }
        }
    // 2. The target's verses with the numbers that are really there.
    const refs = (await Promise.all(REFS.map((r) => read(r, f)))).filter(Boolean) as BookTags[];
    const text = await chapters(TARGET, book);
    for (const [key, t] of text) {
      const cand = new Map<string, number>();
      for (const r of refs) {
        const here = new Map<string, number>();
        for (const [, ...nums] of r[key] ?? []) for (const n of nums) bump(here, n);
        for (const [n, c] of here) cand.set(n, Math.max(cand.get(n) ?? 0, c));
      }
      if (cand.size) verses.push({ book, key, text: t, cand });
    }
  }

  // 3. Fallback for words the KJV never uses: verse-level Dice in the target version itself.
  const nW = new Map<string, number>();
  const nN = new Map<string, number>();
  const nWN = new Map<string, number>();
  for (const v of verses) {
    for (const n of v.cand.keys()) bump(nN, n);
    for (const w of new Set(words(v.text).map(stemEn))) {
      bump(nW, w);
      for (const n of v.cand.keys()) bump(nWN, `${w}|${n}`);
    }
  }
  const dice = (w: string, n: string) => (2 * (nWN.get(`${w}|${n}`) ?? 0)) / ((nW.get(w) ?? 0) + (nN.get(n) ?? 0) || 1);

  const MIN_OCC = 5; // enough KJV uses to trust its tagging habit for the word
  const MIN_RATE = 0.35; // the KJV tags the word at least this often (else it is a grammar word there)
  let tagged = 0, untagged = 0, viaKjv = 0, viaDice = 0;
  const books = new Map<string, BookTags>();
  const shown: string[] = [];
  /** Every number this word could stand for in the verse, with a score (KJV habit share, or Dice). */
  const options = (w: string, cand: Map<string, number>): { n: string; p: number; kjv: boolean }[] => {
    const e = norm(w), s = stemEn(w);
    const st = (exact.occ.get(e) ?? 0) >= MIN_OCC ? { s: exact, k: e } : (stem.occ.get(s) ?? 0) >= MIN_OCC ? { s: stem, k: s } : null;
    const out: { n: string; p: number; kjv: boolean }[] = [];
    if (st) {
      const tg = st.s.tagged.get(st.k) ?? 0;
      if (tg / st.s.occ.get(st.k)! < MIN_RATE) return out;
      for (const n of cand.keys()) {
        const c = st.s.pair.get(`${st.k}|${n}`) ?? 0;
        if (c >= 2 && c / tg >= 0.01) out.push({ n, p: c / tg, kjv: true });
      }
    } else {
      for (const n of cand.keys()) {
        if (PARTICLES.has(n)) continue;
        const d = dice(s, n);
        if (d >= 0.15 && (nWN.get(`${s}|${n}`) ?? 0) >= 3) out.push({ n, p: d, kjv: false });
      }
    }
    return out.sort((a, b) => b.p - a.p);
  };
  for (const v of verses) {
    // Competitive linking: the surest (word, number) pairs first, each number used about as often as the verse has it
    // ("herbs" takes H6212, so "grass" gets H1877, not H6212 again). Then a word whose first choice was used up keeps
    // it only when it is a strong habit (two English words for one original word: "only begotten", "takes away").
    const ws = words(v.text);
    const opts = ws.map((w) => options(w, v.cand));
    const left = new Map(v.cand);
    const pick: string[] = ws.map(() => "");
    const via: boolean[] = ws.map(() => true);
    const pairs = opts.flatMap((o, i) => o.map((x) => ({ i, ...x }))).sort((a, b) => b.p - a.p);
    for (const x of pairs) {
      if (pick[x.i] || !(left.get(x.n)! > 0)) continue;
      pick[x.i] = x.n;
      via[x.i] = x.kjv;
      left.set(x.n, left.get(x.n)! - 1);
    }
    for (let i = 0; i < ws.length; i++)
      if (!pick[i] && opts[i][0] && opts[i][0].p >= 0.3) (pick[i] = opts[i][0].n), (via[i] = opts[i][0].kjv);
    const out: Tag[] = [];
    for (let i = 0; i < ws.length; i++) {
      if (pick[i]) {
        out.push([ws[i], pick[i]]);
        tagged++;
        if (via[i]) viaKjv++;
        else viaDice++;
      } else untagged++;
    }
    const b = books.get(v.book) ?? {};
    b[v.key] = out;
    books.set(v.book, b);
    if (SHOW.has(`${v.book}:${v.key}`)) shown.push(`${v.book} ${v.key}: ${out.map(([w, n]) => `${w}=${n}`).join(" ")}`);
  }
  console.log(shown.join("\n"));
  console.log(
    `${TARGET}: ${verses.length} verses, ${tagged} words tagged (${viaKjv} from the KJV's habits, ${viaDice} from verse co-occurrence), ${untagged} left untagged`,
  );
  await writeBooks(books);
}

(TARGET === "lsg1910" ? realignFrench() : realignEnglish()).catch((e) => {
  console.error(e);
  process.exit(1);
});

/**
 * Side-by-side alignment (src/lib/align.ts) and the Qur'an's basmala (tablet reader's test, Dec 23,
 * docs/user-tests-dec23/tablet-scholar.md #1 and #4):
 *
 *  - a verse inside another verse's range (`to`, e.g. Rodwell's 2:1 "to":"2") shows as "joined with v. 1", never as
 *    a gap ("Not present in this version"), for every work and version in data/texts; a version's own `cont` slots
 *    and real verses are kept; cross-chapter ranges are left to the next chapter's own `cont` slots;
 *  - the Arabic (Tanzil) carries the basmala of surahs 2-114 (not 9) as the chapter's `head`, word for word as
 *    Tanzil prints it at the start of verse 1, so verse 1 lines up with the translations; no Qur'an version opens
 *    verse 1 of those surahs with it; 1:1 and 27:30 keep theirs.
 *
 *   npx tsx scripts/test-align.mts
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { alignVerses, rangeLabel, rangeSlots } from "../src/lib/align";
import { chapterSchema, type Chapter } from "../src/lib/schema";

let checks = 0;
let fails = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};
const read = (f: string) => readFileSync(f, "utf8");
const chapter = (f: string) => JSON.parse(read(f)) as Chapter;
const ch = (version: string, n: number, verses: Chapter["verses"]): Chapter => ({ work: "w", version, book: "b", chapter: n, verses });

/* ---------- alignVerses with ranges (made-up chapters) ---------- */
{
  const ranged = ch("a", 3, [{ v: "1", t: "one and two", to: "2" }, { v: "3", t: "three" }]);
  const plain = ch("b", 3, [{ v: "1", t: "1" }, { v: "2", t: "2" }, { v: "3", t: "3" }]);
  const rows = alignVerses([ranged, plain]);
  ok(rows.map((r) => r.v).join() === "1,2,3", `rows 1,2,3 (${rows.map((r) => r.v)})`);
  ok(rows[1].cells[0]?.cont === "3:1" && rows[1].cells[0]?.t === "", `covered v2 is a continuation of 3:1 (${JSON.stringify(rows[1].cells[0])})`);
  ok(rows.every((r) => r.cells.every((c) => c !== null)), "no gaps when the range covers the verse");
  ok(rangeLabel(ranged.verses[0], 3) === "1–2", `range label 1–2 (${rangeLabel(ranged.verses[0], 3)})`);
  ok(rangeLabel({ v: "30", t: "x", to: "40:5" }, 39) === "39:30–40:5", "cross-chapter range label");
  // a real gap stays a gap
  const gap = alignVerses([ch("a", 1, [{ v: "1", t: "a" }, { v: "3", t: "c" }]), plain]);
  ok(gap[1].cells[0] === null, "a verse the version lacks (no range) is still a gap");
  // a version's own cont slot and a real verse inside a range are kept as they are
  const own = rangeSlots(ch("a", 5, [{ v: "1", t: "a", to: "3" }, { v: "2", t: "", cont: "4:9" }, { v: "3", t: "real" }]));
  ok(own.get("2")?.cont === "4:9" && own.get("3")?.t === "real", "existing cont slots and real verses are not replaced");
  // cross-chapter and backwards ranges add nothing
  ok(rangeSlots(ch("a", 1, [{ v: "5", t: "a", to: "2:3" }])).size === 1 && rangeSlots(ch("a", 1, [{ v: "5", t: "a", to: "4" }])).size === 1, "cross-chapter / backwards ranges add no slots");
  // a bad `to`: equal to its verse, or a slip far past the chapter, adds no rows
  ok(rangeSlots(ch("a", 1, [{ v: "5", t: "a", to: "5" }])).size === 1, "a `to` equal to its verse adds nothing");
  const slip = alignVerses([ch("a", 1, [{ v: "1", t: "a", to: "2000" }, { v: "2", t: "b" }]), plain]);
  ok(slip.length === 3 && slip.every((r) => +r.v <= 3), `a slip ("to":"2000") adds no rows (${slip.length})`);
  // a range that ends past the version's last verse is real (Rodwell 16:127-128) and still fills
  ok(rangeSlots(ch("a", 16, [{ v: "127", t: "a", to: "128" }])).get("128")?.cont === "16:127", "a range past the last listed verse still fills");
  ok(alignVerses([undefined, plain]).every((r) => r.cells[0] === null), "a loading column gives empty cells");
}

/* ---------- every ranged chapter in data/texts ---------- */
const ROOT = path.join(process.cwd(), "data", "texts");
const perVersion = new Map<string, number>();
let ranged = 0;
function walk(d: string) {
  for (const e of readdirSync(d)) {
    const p = path.join(d, e);
    if (statSync(p).isDirectory()) walk(p);
    else if (/^\d+\.json$/.test(e)) {
      const raw = read(p);
      if (!raw.includes('"to":')) continue;
      let c: Chapter;
      try {
        c = JSON.parse(raw);
      } catch {
        continue;
      }
      if (!Array.isArray(c.verses)) continue;
      const slots = rangeSlots(c);
      for (const v of c.verses) {
        if (!v.to || v.to.includes(":") || v.cont) continue;
        ranged++;
        for (let k = parseInt(v.v) + 1; k <= parseInt(v.to); k++) {
          const s = slots.get(String(k));
          const key = `${c.work}/${c.version}`;
          perVersion.set(key, (perVersion.get(key) ?? 0) + 1);
          ok(!!s && (s.cont !== undefined || s.t.length > 0), `${path.relative(ROOT, p)}: v${k} (inside ${v.v}-${v.to}) has a cell`);
        }
      }
    }
  }
}
walk(ROOT);
ok(ranged > 600, `ranged verses checked: ${ranged}`);
for (const k of ["quran/rodwell", "quran/sale", "tao-te-ching/ttc-zh", "vivekachudamani/madhavananda", "panchasiddhantika/thibaut-ps", "bible/dra"])
  ok((perVersion.get(k) ?? 0) > 0, `${k}: its ranges were checked`);

// The live example: Rodwell beside Pickthall, Qur'an 2:2
{
  const rows = alignVerses([chapter("data/texts/quran/rodwell/quran/2.json"), chapter("data/texts/quran/pickthall/quran/2.json")]);
  const r2 = rows.find((r) => r.v === "2")!;
  ok(r2.cells[0]?.cont === "2:1" && !!r2.cells[1]?.t, `Rodwell 2:2 reads "joined with v. 1" beside Pickthall 2:2 (${JSON.stringify(r2.cells[0])})`);
  const nulls = rows.filter((r) => r.cells[0] === null).map((r) => r.v);
  ok(nulls.length === 0, `Rodwell surah 2: no "not present" rows (${nulls.join(",")})`);
  // every surah, Rodwell and Sale against Pickthall: a gap only where a version really lacks a verse
  for (const ver of ["rodwell", "sale"]) {
    let gaps = 0;
    for (let s = 1; s <= 114; s++) {
      const f = `data/texts/quran/${ver}/quran/${s}.json`;
      if (!existsSync(f)) continue;
      gaps += alignVerses([chapter(f), chapter(`data/texts/quran/pickthall/quran/${s}.json`)]).filter((r) => r.cells[0] === null && r.cells[1]).length;
    }
    ok(gaps === 0, `${ver}: ${gaps} rows left as gaps beside Pickthall across 114 surahs (was 165)`);
  }
}

// the reader shows it: "joined with v. N" and the range label
const reader = read("src/components/reader.tsx");
ok(reader.includes("joined with v. ${v}") && reader.includes("rangeLabel(verse, chapter)"), "reader: continuation reads 'joined with v. N', a ranged cell shows its range");

/* ---------- the basmala ---------- */
const bare = (t: string) => t.replace(/[\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, "");
const Q = "data/texts/quran";
const opening = chapter(`${Q}/tanzil/quran/1.json`);
const basmala = opening.verses[0].t;
ok(bare(basmala) === bare("بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ") && !opening.head, "1:1 is the basmala, as a verse, with no head");
const rawLines = existsSync("data/raw/tanzil/quran-uthmani.txt")
  ? new Map(
      read("data/raw/tanzil/quran-uthmani.txt")
        .split(/\r?\n/)
        .flatMap((l) => (/^(\d+)\|1\|(.+)$/.exec(l) ? [[Number(l.split("|")[0]), l.split("|").slice(2).join("|").trim()] as const] : [])),
    )
  : null;
let heads = 0;
for (let s = 1; s <= 114; s++) {
  const c = chapter(`${Q}/tanzil/quran/${s}.json`);
  ok(chapterSchema.safeParse(c).success, `tanzil ${s}: valid chapter`);
  if (s === 1 || s === 9) {
    ok(!c.head, `tanzil ${s}: no head`);
    continue;
  }
  heads++;
  ok(!!c.head && bare(c.head) === bare(basmala), `tanzil ${s}: the basmala is the head`);
  ok(!bare(c.verses[0].t).startsWith(bare(basmala)), `tanzil ${s}:1 no longer opens with the basmala`);
  if (rawLines) ok(`${c.head} ${c.verses[0].t}` === rawLines.get(s), `tanzil ${s}: head + verse 1 = Tanzil's line, word for word`);
}
ok(heads === 112, `112 surahs have the head (${heads})`);
ok(bare(chapter(`${Q}/tanzil/quran/27.json`).verses[29].t).includes(bare(basmala)), "27:30 keeps the basmala inside the verse");
ok(!bare(chapter(`${Q}/tanzil/quran/9.json`).verses[0].t).includes(bare(basmala)), "9:1 has no basmala");
// no Qur'an version opens verse 1 of surahs 2-114 with the basmala
for (const ver of readdirSync(Q)) {
  let opens = 0;
  for (let s = 2; s <= 114; s++) {
    const f = `${Q}/${ver}/quran/${s}.json`;
    if (!existsSync(f)) continue;
    const t = chapter(f).verses[0]?.t ?? "";
    if (bare(t).startsWith(bare(basmala)) || /^\W*(in the name of|en el nombre de)/i.test(t)) opens++;
  }
  ok(opens === 0, `${ver}: no verse 1 of surahs 2-114 opens with the basmala (${opens})`);
}
// the head reaches the site and is shown
ok(read("scripts/pack-texts.ts").includes("head: c.head"), "pack-texts carries the head");
ok(read("src/lib/schema.ts").includes("head: z.string().optional()"), "schema: chapter head");
ok((reader.match(/<ChapterHead /g) ?? []).length >= 4, "reader: the head shows above verse 1 in columns, stacked and both previews");
ok(reader.includes("(i === 0 || !simple) && headOf(c)"), "reader: columns show the head row only when a shown version has one (Simple shows the first)");
ok((reader.match(/\$\{i > 0 \? "adv-only " : ""\}border-b border-line\/70 px-1/g) ?? []).length === 1, "reader: stacked heads of hidden versions are Advanced-only");
ok(/data-chapter-head[\s\S]{0,300}textAlign: "center"/.test(reader), "reader: the head is centred inline (the .reader-text rule beats text-center)");
ok(read("scripts/import-quran.ts").includes("splitBasmala(ar)"), "the importer moves it (a re-import keeps it)");
const packed = "public/texts/quran/tanzil/quran.json";
if (existsSync(packed)) {
  const b = JSON.parse(read(packed)) as { chapters: Record<string, { head?: string }> };
  ok(!!b.chapters["2"]?.head && !b.chapters["1"]?.head && !b.chapters["9"]?.head, "packed tanzil has the heads (re-run pack-texts --works=quran if not)");
}

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);

// Checks for src/lib/commentary.ts (the reader's Commentary panel, ROADMAP ST3): verse ranges, overlapping notes,
// "see on …" cross-notes and the committed manifest (data/commentary/manifest.json).
//   npx tsx scripts/test-commentary.mts [--src <dir with clarke/ and barnes/>]   (with --src: also a pass over the real notes)
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { findBook } from "../src/lib/catalog";
import {
  CCEL_PERMISSION,
  COMMENTARIES,
  commentariesFor,
  commentaryManifest,
  commentaryUrl,
  hasCommentary,
  noteNeighbours,
  noteSpan,
  notesForVerse,
  servedIds,
  versesLabel,
  type CommentaryNote,
} from "../src/lib/commentary";
import { noteSegments, type NoteSegment } from "../src/lib/commentary-refs";

let pass = 0, fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) pass++;
  else { fail++; console.log(`FAIL ${name}:\n  got  ${g}\n  want ${w}`); }
};
const chapters = (b: string) => findBook("bible", b)?.chapters;
const refs = (t: string) => noteSegments(t, chapters).filter((s): s is Exclude<NoteSegment, string> => typeof s !== "string").map((s) => ({ t: s.text, ...s.ref, note: s.note }));

// ── ranges ──
check("span single", noteSpan("12"), [[12, 12]]);
check("span range", noteSpan("4-7"), [[4, 7]]);
check("span list", noteSpan("1-3,5"), [[1, 3], [5, 5]]);
check("span overview", noteSpan(""), undefined);
check("label range", versesLabel("4-7"), "Verses 4–7");
check("label list", versesLabel("1-3,5"), "Verses 1–3, 5");
check("label one", versesLabel("12"), "Verse 12");

const n = (verses: string): CommentaryNote => ({ verses, text: verses || "overview" });
// Barnes-like: a note on verses 1-12 and notes on single verses inside it
const barnes = [n(""), n("1-12"), n("3"), n("5"), n("13-16"), n("20")];
check("overlap: both notes on verse 3", notesForVerse(barnes, 3).map((x) => x.verses), ["1-12", "3"]);
check("overlap: only the wide note on verse 4", notesForVerse(barnes, 4).map((x) => x.verses), ["1-12"]);
check("overview never covers a verse", notesForVerse(barnes, 1).map((x) => x.verses), ["1-12"]);
check("no note on verse 18", notesForVerse(barnes, 18), []);
check("list span covers 5 not 4", notesForVerse([n("1-3,5")], 5).length + notesForVerse([n("1-3,5")], 4).length, 1);
check("neighbours at 3", noteNeighbours(barnes, 3), { next: 5 });
check("neighbours at 5", noteNeighbours(barnes, 5), { next: 13 });
check("neighbours at 14 (inside 13-16)", noteNeighbours(barnes, 14), { prev: 5, next: 20 });
check("neighbours at 18 (no note)", noteNeighbours(barnes, 18), { prev: 13, next: 20 });
check("neighbours at 20 (last)", noteNeighbours(barnes, 20), { prev: 13 });
// Clarke-like: no overlaps, one note per verse group
const clarke = [n("1"), n("2-3"), n("6")];
check("clarke neighbours at 2", noteNeighbours(clarke, 3), { prev: 1, next: 6 });

// ── references and "see on" cross-notes ──
check("clarke see on … (note)", refs("Jabez - See on 1Chr 4:9-10 (note)."), [{ t: "1Chr 4:9-10", book: "1ch", chapter: 4, verse: 9, to: 10, note: true }]);
check("clarke see the note on", refs("About the spring of the year; see the note on 2Sam 11:1."), [{ t: "2Sam 11:1", book: "2sa", chapter: 11, verse: 1, note: true }]);
check("clarke chained cross-notes", refs("proceeded, see the note on 1Sam 31:11, 1Sam 31:12."), [
  { t: "1Sam 31:11", book: "1sa", chapter: 31, verse: 11, note: true },
  { t: "1Sam 31:12", book: "1sa", chapter: 31, verse: 12, note: true },
]);
check("clarke (note) after, no 'see on'", refs("see at the end of this chapter, 1Chr 4:43 (note)."), [{ t: "1Chr 4:43", book: "1ch", chapter: 4, verse: 43, note: true }]);
check("barnes plain refs with a continuation", refs("among the Jews, Lk 4:20, 5:3, Jn 8:2, Acts 13:14, 16:13."), [
  { t: "Lk 4:20", book: "luk", chapter: 4, verse: 20, note: false },
  { t: "5:3", book: "luk", chapter: 5, verse: 3, note: false },
  { t: "Jn 8:2", book: "jhn", chapter: 8, verse: 2, note: false },
  { t: "Acts 13:14", book: "act", chapter: 13, verse: 14, note: false },
  { t: "16:13", book: "act", chapter: 16, verse: 13, note: false },
]);
check("barnes See Barnes \"Ro 3:4\"", refs('It may not be. See Barnes "Ro 3:4". The expression'), [{ t: "Ro 3:4", book: "rom", chapter: 3, verse: 4, note: true }]);
check("barnes Notes on", refs("See the Notes on Mt 5:3."), [{ t: "Mt 5:3", book: "mat", chapter: 5, verse: 3, note: true }]);
check("barnes doubled-letter slip 1Timm", refs("compare 1Timm 3:16"), [{ t: "1Timm 3:16", book: "1ti", chapter: 3, verse: 16, note: false }]);
check("spaced number", refs("as in 1 Cor 13:4-7"), [{ t: "1 Cor 13:4-7", book: "1co", chapter: 13, verse: 4, to: 7, note: false }]);
check("Jud is Judges, Jde is Jude", refs("Jud 5:2; Jde 1:3").map((r) => r.book), ["jdg", "jud"]);
check("Sol is the Song", refs("Sol 2:1")[0]?.book, "sng");
check("multi-word books", refs("Song of Solomon 2:1; 3 John 1:4; 1 John 3:16; 2 Kings 5:3").map((r) => `${r.t}=${r.book}`), [
  "Song of Solomon 2:1=sng",
  "3 John 1:4=3jn",
  "1 John 3:16=1jn",
  "2 Kings 5:3=2ki",
]);
check("no such chapter: left as text", refs("Gen 99:1"), []);
check("classical references are not Bible ones", refs("Virgil, Aen 3:4; Hom. Il 2:3"), []);
check("Verse labels are not references", refs("Verse 3. And Chapter 5:3 says"), []);
const sample = 'Moses (see on Exo 3:2 (note)), and Ps 23:1; the "Lamb" Rev 5:6.';
check("segments join back to the text", noteSegments(sample, chapters).map((s) => (typeof s === "string" ? s : s.text)).join(""), sample);

// ── the picker and the manifest ──
const m = commentaryManifest();
check("CCEL flag off by default", CCEL_PERMISSION, false);
check("served now: Clarke and Barnes", servedIds(), ["clarke", "barnes"]);
check("served with CCEL's permission", servedIds(true), ["clarke", "barnes", "mhc", "jfb"]);
check("manifest holds only published ones", Object.keys(m).filter((id) => !servedIds().includes(id as never)), []);
check("Genesis: Clarke only", commentariesFor("bible", "gen").map((c) => c.id), ["clarke"]);
check("Matthew: Clarke and Barnes", commentariesFor("bible", "mat").map((c) => c.id), ["clarke", "barnes"]);
check("lab adds the Concise", commentariesFor("bible", "mat", { lab: true }).map((c) => c.id), ["clarke", "barnes", "mhcc"]);
check("not the Tanakh or other works", [commentariesFor("tanakh", "gen").length, commentariesFor("quran", "quran").length], [0, 0]);
check("not the Apocrypha", hasCommentary("bible", "tob"), false);
check("verse menu entry for John", hasCommentary("bible", "jhn"), true);
check("url carries the manifest hash", commentaryUrl("clarke", "gen", 1), `/api/commentary/clarke/gen/1.json?v=${m.clarke?.v}`);
check("every commentary has a credit", COMMENTARIES.every((c) => c.credit.length > 0 && c.author && c.date), true);
for (const [id, e] of Object.entries(m)) {
  check(`${id}: hash`, /^[0-9a-f]{10}$/.test(e.v), true);
  const bad = Object.entries(e.books).filter(([b, [ch]]) => chapters(b) !== ch).map(([b]) => b);
  check(`${id}: chapter counts match the catalog`, bad, []);
  check(`${id}: file count = chapters + introductions`, Object.values(e.books).reduce((s, [ch, i]) => s + ch + i, 0), e.files);
}
check("Clarke: all 66 books", Object.keys(m.clarke?.books ?? {}).length, 66);
check("Barnes: the 27 of the New Testament", Object.keys(m.barnes?.books ?? {}).every((b) => findBook("bible", b)?.collection.id === "nt") && Object.keys(m.barnes?.books ?? {}).length === 27, true);

// ── optional: the real notes ──
const at = process.argv.indexOf("--src");
if (at >= 0) {
  const src = path.resolve(process.argv[at + 1]);
  for (const id of ["clarke", "barnes"]) {
    let notes = 0, links = 0, cross = 0, crossOut = 0, empty = 0;
    for (const f of await readdir(path.join(src, id))) {
      const b = JSON.parse(await readFile(path.join(src, id, f), "utf8")) as { chapters: Record<string, CommentaryNote[]> };
      for (const list of Object.values(b.chapters))
        for (const x of list) {
          notes++;
          if (x.verses && !noteSpan(x.verses)) empty++;
          for (const r of refs(x.text)) {
            links++;
            if (r.note) {
              cross++;
              if (!m[id]?.books[r.book]) crossOut++;
            }
          }
        }
    }
    console.log(`${id}: ${notes} notes, ${links} references linked, ${cross} cross-notes (${crossOut} to books it doesn't cover: open in the reader)`);
    check(`${id}: every note's verses parse`, empty, 0);
    if (id === "clarke") check("clarke: most of its ~1,770 'see on' are found", cross > 1500, true);
  }
}

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);

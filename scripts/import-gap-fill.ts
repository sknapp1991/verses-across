/**
 * "Fill the gaps" (roadmap row AX): our own labelled AI translations of the books a historic Bible version lacks,
 * shown in that version's column only where it has no such book (src/lib/chapter-store.ts setGapFill), never mixed
 * into the version's own text. First: the Deuterocanon in Spanish for the Reina-Valera 1909 ("rvr1909-ai-deut"),
 * translated by Claude from the Greek Septuagint on disk (data/texts/bible/greek, Brenton's edition; the Letter of
 * Jeremiah, Baruch 6, from the same edition's EPJ, eBible grcbrent) in the register and spelling of the RVR 1909.
 * Then the same books in French for the Segond 1910 ("lsg1910-ai-deut"), in German for the Luther 1912
 * ("luther1912-ai-deut"), in Italian for the Diodati ("diodati-ai-deut") and in Russian for the Synodal
 * ("synodal-ai-deut"), docs/gap-fill-deut-fr.md, -de.md, -it.md and -ru.md.
 *
 * The translations (the source of truth) are text files, one line per Greek verse, "<chapter>:<verse><TAB>text",
 * with the Greek file's own verse ids (e.g. Sirach's prologue "1:1a"):
 *   data/ai-translations/deut-<es|fr|de|it|ru>/<book>[-<part>].txt
 *
 *   npx tsx scripts/import-gap-fill.ts   → data/texts/bible/<version>/<book>/<chapter>.json
 */
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { chapterSchema } from "../src/lib/schema";

const ROOT = path.resolve(__dirname, "..");

/**
 * Chapter notes, "<book>-<chapter>" (shown above the chapter, like every version note). Policy: translate what the Greek
 * on disk (Brenton's edition) says; other readings go in a note. Where the Greek on disk has an evident slip, the
 * translation keeps the sense and the note says what the Greek has.
 */
function deutNotes(language: "Spanish" | "French" | "German" | "Italian" | "Russian", extra: Record<string, string> = {}): Record<string, string> {
  return {
    "jdt-2": `2:5: the Greek here (Brenton's Septuagint) has twelve myriads, 120,000, of horsemen; Brenton's English has 12,000, as 2:15 has for the mounted archers. The ${language} follows the Greek.`,
    "wis-2": "2:7: many translations (e.g. the KJV, Brenton) read 'spring' (ἔαρος) here; the Greek has ἀέρος, 'of the air'.",
    "wis-18": "18:1: the Greek here (Brenton's Septuagint) has οὖν, 'so', where other editions have οὐ, 'not'; the translation follows the sense 'because they had not suffered'.",
    "sir-43": "43:23: the Greek here (Brenton's Septuagint) has Ἰησοῦς, 'Jesus', an evident slip for νήσους, 'islands', which the translation follows.",
    "sir-48": "48:17: the Greek here (Brenton's Septuagint) has τὸν Γώγ, 'Gog', where other editions have 'water' (τὸ ὕδωρ); the translation follows 'water'.",
    "sir-51": "51:19: the Greek here (Brenton's Septuagint) has ἐν ποιήσει λιμοῦ, 'in the doing of hunger'; other copies have 'of the law'. The translation gives the plain sense.",
    "2ma-10": "10:32: Gazara (Γάζαρα), often identified with Gezer; some suggest Jazer.",
    // second pass (Dec 29): found by the French cross-family check; every language follows the sense "phalanx" here
    "1ma-10": "10:82: the Greek here (Brenton's Septuagint) has φάραγγα, 'ravine', an evident slip for φάλαγγα, 'phalanx'; the translation follows that sense.",
    ...extra,
  };
}

export const GAP_SETS = [
  {
    version: "rvr1909-ai-deut",
    dir: path.join(ROOT, "data", "ai-translations", "deut-es"),
    books: ["tob", "jdt", "wis", "sir", "bar", "1ma", "2ma"],
    notes: deutNotes("Spanish"),
  },
  {
    // French, in the style of the Louis Segond 1910 (docs/gap-fill-deut-fr.md): "le Seigneur" for κύριος.
    version: "lsg1910-ai-deut",
    dir: path.join(ROOT, "data", "ai-translations", "deut-fr"),
    books: ["tob", "jdt", "wis", "sir", "bar", "1ma", "2ma"],
    notes: deutNotes("French", {
      "sir-50": "50:3: the Greek here (Brenton's Septuagint) has ἠλαττώθη, 'was made less', which makes no sense of a cistern; the translation follows the sense 'was dug out'.",
      // second pass (Dec 29, docs/gap-fill-deut-fr.md): only the French reads "phalanges" at 1 Macc 6:38 (the other
      // languages render the Greek on disk, "ravines"), so this note is the French version's alone
      "1ma-6": "6:38: the Greek here (Brenton's Septuagint) has φάραγξιν, 'ravines', which the translation takes as an evident slip for φάλαγξιν, 'phalanxes' (as 6:35 and 6:45).",
      // second pass (Dec 29, docs/gap-fill-deut-fr.md): the ruler kept the sense at 51:20
      "sir-51": "51:19: the Greek here (Brenton's Septuagint) has ἐν ποιήσει λιμοῦ, 'in the doing of hunger'; other copies have 'of the law'. The translation gives the plain sense. 51:20: the Greek has μετʼ αὐτῶν, 'with them', with nothing plural before it; the translation follows the sense, 'with her' (wisdom).",
    }),
  },
  {
    // German, in the style of the Luther Bible 1912 (docs/gap-fill-deut-de.md): "der HERR" for κύριος, as Luther 1912's
    // New Testament renders it where it means God.
    version: "luther1912-ai-deut",
    dir: path.join(ROOT, "data", "ai-translations", "deut-de"),
    books: ["tob", "jdt", "wis", "sir", "bar", "1ma", "2ma"],
    notes: deutNotes("German", {
      "sir-50": "50:3: the Greek here (Brenton's Septuagint) has ἠλαττώθη, 'was made less', which makes no sense of a cistern; the translation follows the sense 'was hewn out'.",
      // second pass (Dec 29, docs/gap-fill-deut-de.md): the ruler kept the sense at Wisdom 12:20
      "wis-12": "12:20: the Greek here (Brenton's Septuagint) has δεήσεως, 'entreaty', an evident slip for διέσεως, 'leniency'; the translation follows that sense, 'Nachsicht'.",
    }),
  },
  {
    // Italian, in the style of the Diodati Bible, 1885 revision (docs/gap-fill-deut-it.md): "il Signore" for κύριος, as
    // Diodati's New Testament renders it where it means God.
    version: "diodati-ai-deut",
    dir: path.join(ROOT, "data", "ai-translations", "deut-it"),
    books: ["tob", "jdt", "wis", "sir", "bar", "1ma", "2ma"],
    notes: deutNotes("Italian", {
      "sir-50": "50:3: the Greek here (Brenton's Septuagint) has ἠλαττώθη, 'was made less', which makes no sense of a cistern; the translation follows the sense 'was dug out'.",
      "tob-3": "3:15: the Greek here (Brenton's Septuagint) puts μηκέτι, 'no more', before 'to have pity on me' ('and no more to pity me, and to hear reproach'); the translation follows the sense 'have pity on me, and let me hear no more reproach', as Brenton's English does.",
      "wis-12": "12:6: the Greek here (Brenton's Septuagint) has μυσταθείας σου, 'of thy ...', an evident slip (other editions read μύστας θιάσου, 'initiates of a band'); the translation follows that sense, 'the initiates in blood from the midst of their band'.",
    }),
  },
  {
    // Russian, in the style of the Synodal Bible, 1876 (docs/gap-fill-deut-ru.md): "Господь" for κύριος, as the
    // Synodal New Testament renders it where it means God.
    version: "synodal-ai-deut",
    dir: path.join(ROOT, "data", "ai-translations", "deut-ru"),
    books: ["tob", "jdt", "wis", "sir", "bar", "1ma", "2ma"],
    notes: deutNotes("Russian", {
      "sir-50": "50:3: the Greek here (Brenton's Septuagint) has ἠλαττώθη, 'was made less', which makes no sense of a cistern; the translation follows the sense 'was hewn out'.",
      "tob-3": "3:15: the Greek here (Brenton's Septuagint) puts μηκέτι, 'no more', before 'to have pity on me' ('and no more to pity me, and to hear reproach'); the translation follows the sense 'have pity on me, and let me hear no more reproach', as Brenton's English does.",
      "wis-12": "12:6: the Greek here (Brenton's Septuagint) has μυσταθείας σου, 'of thy ...', an evident slip (other editions read μύστας θιάσου, 'initiates of a band'); the translation follows that sense, 'the initiates in blood from the midst of their band'.",
      "bar-3": "3:37: the Greek has no subject for 'appeared on earth and lived among men'; the passage (3:9-4:1) is about wisdom, so the translation reads 'she' (она). Traditional renderings read 'He' (Он), of God.",
    }),
  },
];

/** Every verse of a book from its part files, in order: chapter → [{v, t}]. */
export async function readGapBook(dir: string, book: string): Promise<Map<number, { v: string; t: string }[]>> {
  const files = (await readdir(dir)).filter((f) => f === `${book}.txt` || new RegExp(`^${book}-\\d+\\.txt$`).test(f));
  files.sort((a, b) => (parseInt(a.split("-")[1] ?? "0") || 0) - (parseInt(b.split("-")[1] ?? "0") || 0));
  if (!files.length) throw new Error(`${dir}: no file for ${book}`);
  const out = new Map<number, { v: string; t: string }[]>();
  for (const f of files) {
    for (const l of (await readFile(path.join(dir, f), "utf8")).split(/\r?\n/)) {
      if (!l.trim()) continue;
      const m = /^(\d+):(\d+[a-z]?)\t(.+)$/.exec(l);
      if (!m) throw new Error(`${f}: bad line ${l.slice(0, 40)}`);
      const c = Number(m[1]);
      if (!out.has(c)) out.set(c, []);
      out.get(c)!.push({ v: m[2], t: m[3].replace(/\s+/g, " ").trim() });
    }
  }
  return new Map([...out].sort((a, b) => a[0] - b[0]));
}

async function main() {
  for (const set of GAP_SETS) {
    let total = 0;
    for (const book of set.books) {
      const chapters = await readGapBook(set.dir, book);
      const dir = path.join(ROOT, "data", "texts", "bible", set.version, book);
      await rm(dir, { recursive: true, force: true });
      await mkdir(dir, { recursive: true });
      let n = 0;
      for (const [c, verses] of chapters) {
        const note = set.notes[`${book}-${c}`];
        const meta = { work: "bible", version: set.version, book, chapter: c, ...(note ? { note } : {}) };
        const data = chapterSchema.parse({ ...meta, verses });
        await writeFile(path.join(dir, `${c}.json`), `${JSON.stringify(meta).slice(0, -1)},"verses":[\n${data.verses.map((x) => JSON.stringify(x)).join(",\n")}\n]}\n`);
        n += verses.length;
      }
      console.log(`${set.version}/${book}: ${chapters.size} chapters, ${n} verses`);
      total += n;
    }
    console.log(`${set.version}: ${total} verses`);
  }
}

if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });

/**
 * OSIS references (OpenBible's "Gen.12.10") → our book ids and readable references ("Genesis 12:10").
 * Build-time only (scripts/kb/*).
 */
import { findBook } from "../../src/lib/catalog";

export const OSIS_TO_BOOK: Record<string, string> = {
  Gen: "gen", Exod: "exo", Lev: "lev", Num: "num", Deut: "deu", Josh: "jos", Judg: "jdg", Ruth: "rut", "1Sam": "1sa", "2Sam": "2sa",
  "1Kgs": "1ki", "2Kgs": "2ki", "1Chr": "1ch", "2Chr": "2ch", Ezra: "ezr", Neh: "neh", Esth: "est", Job: "job", Ps: "psa", Prov: "pro",
  Eccl: "ecc", Song: "sng", Isa: "isa", Jer: "jer", Lam: "lam", Ezek: "ezk", Dan: "dan", Hos: "hos", Joel: "jol", Amos: "amo",
  Obad: "oba", Jonah: "jon", Mic: "mic", Nah: "nam", Hab: "hab", Zeph: "zep", Hag: "hag", Zech: "zec", Mal: "mal",
  Matt: "mat", Mark: "mrk", Luke: "luk", John: "jhn", Acts: "act", Rom: "rom", "1Cor": "1co", "2Cor": "2co", Gal: "gal", Eph: "eph",
  Phil: "php", Col: "col", "1Thess": "1th", "2Thess": "2th", "1Tim": "1ti", "2Tim": "2ti", Titus: "tit", Phlm: "phm", Heb: "heb",
  Jas: "jas", "1Pet": "1pe", "2Pet": "2pe", "1John": "1jn", "2John": "2jn", "3John": "3jn", Jude: "jud", Rev: "rev",
};

/** "Gen.12.10" → "gen" (our Bible book id); "" when unknown. */
export const osisBook = (o: string) => OSIS_TO_BOOK[o.split(".")[0]] ?? "";

/** "Gen.12.10" → { book: "gen", chapter: 12, verse: "10" }; null when it isn't one. */
export function osisParts(o: string): { book: string; chapter: number; verse: string } | null {
  const [b, c, v] = o.split(".");
  const book = OSIS_TO_BOOK[b];
  if (!book || !/^\d+$/.test(c ?? "") || !/^\d+$/.test(v ?? "")) return null;
  return { book, chapter: Number(c), verse: v };
}

/** "Gen.12.10" → "Genesis 12:10", "Ps.48.2" → "Psalm 48:2" (the usual form; the app links it). */
export function osisRef(o: string): string {
  const p = osisParts(o);
  if (!p) return o;
  const name = p.book === "psa" ? "Psalm" : (findBook("bible", p.book)?.name ?? p.book);
  return `${name} ${p.chapter}:${p.verse}`;
}

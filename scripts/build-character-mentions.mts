/**
 * Counts, for each character profile (src/lib/characters.ts), the KJV verses that name them, with the first and last
 * such verse, from the KJV text on disk. Writes src/lib/character-mentions.ts. Run: npx tsx scripts/build-character-mentions.mts
 *
 * Shared names are the hard part (several Marys, Jameses, Johns, Herods and Josephs; Jacob and Judah as peoples). Each
 * profile has rules: the name forms to look for, and where needed the passages to look in ("in") or to leave out
 * ("not"). A count marked approx still has some uncertainty after that (a name also used for a tribe or a nation, or
 * a passage whose person is debated). Names are matched as whole words, case-sensitive, and not inside hyphenated
 * place names (Abel-meholah is not Abel).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { CHARACTERS } from "../src/lib/characters";

const BOOKS = (
  "gen exo lev num deu jos jdg rut 1sa 2sa 1ki 2ki 1ch 2ch ezr neh est job psa pro ecc sng isa jer lam ezk dan hos jol amo oba jon mic nam " +
  "hab zep hag zec mal mat mrk luk jhn act rom 1co 2co gal eph php col 1th 2th 1ti 2ti tit phm heb jas 1pe 2pe 1jn 2jn 3jn jud rev"
).split(" ");
const OT = BOOKS.slice(0, 39);
const NT = BOOKS.slice(39);

type Rule = { forms: string[]; in?: string[]; not?: string[] };
type Spec = { rules: Rule[]; approx?: boolean; note?: string };

const r = (forms: string | string[], inn?: string[], not?: string[]): Rule => ({ forms: typeof forms === "string" ? [forms] : forms, in: inn, not });
const S = (rules: Rule | Rule[], approx?: boolean, note?: string): Spec => ({ rules: Array.isArray(rules) ? rules : [rules], approx, note });

const SPECS: Record<string, Spec> = {
  adam: S(r("Adam", undefined, ["jos 3:16"])),
  eve: S(r("Eve")),
  cain: S(r("Cain", undefined, ["jos 15:57"])),
  abel: S(r("Abel", ["gen 4", "mat 23:35", "luk 11:51", "heb 11:4", "heb 12:24"])),
  noah: S(r(["Noah", "Noe"], undefined, ["num 26:33", "num 27:1", "num 36:11", "jos 17:3"])),
  abraham: S(r(["Abraham", "Abram"])),
  sarah: S(r(["Sarah", "Sarai", "Sara"], undefined, ["num 26:46"])),
  hagar: S(r(["Hagar", "Agar"])),
  ishmael: S(r("Ishmael", ["gen", "1ch 1"])),
  lot: S(r("Lot", ["gen", "deu 2", "psa 83", "luk 17", "2pe 2"])),
  isaac: S(r("Isaac")),
  rebekah: S(r(["Rebekah", "Rebecca"])),
  esau: S(r("Esau"), true, "Includes verses where Esau stands for his descendants, Edom."),
  jacob: S(r("Jacob", undefined, ["mat 1:15", "mat 1:16"]), true, "Includes the many verses where Jacob stands for his people, as in \"the God of Jacob\"."),
  leah: S(r("Leah")),
  rachel: S(r(["Rachel", "Rahel"])),
  joseph: S(
    r("Joseph", [...OT, "jhn 4:5", "act 7", "heb 11", "rev 7:8"], ["num 13:7", "1ch 25", "ezr 10:42", "neh 12:14"]),
    true,
    "Includes verses where Joseph stands for his tribes, as in \"the house of Joseph\".",
  ),
  judah: S(r(["Judah", "Judas", "Juda"], ["gen 29-50", "rut 4:12", "1ch 2:1-4", "mat 1:2-3", "luk 3:33"]), true, "Counts only the passages about the man; \"Judah\" is far more often the tribe or kingdom."),
  job: S(r("Job", undefined, ["gen 46:13"])),
  melchizedek: S(r(["Melchizedek", "Melchisedec"])),
  moses: S(r("Moses")),
  aaron: S(r("Aaron")),
  miriam: S(r("Miriam", undefined, ["1ch 4:17"])),
  joshua: S(
    [
      r(["Joshua", "Jehoshua", "Oshea", "Hoshea"], ["exo", "num", "deu", "jos", "jdg", "1ki 16:34"]),
      r("Jehoshuah", ["1ch 7:27"]),
      r("Jeshua", ["neh 8:17"]),
      r("Jesus", ["act 7:45", "heb 4:8"]),
    ],
    true,
  ),
  rahab: S(r(["Rahab", "Rachab"], ["jos", "mat 1:5", "heb 11:31", "jas 2:25"])),
  deborah: S(r("Deborah", ["jdg"])),
  gideon: S(r(["Gideon", "Gedeon", "Jerubbaal", "Jerubbesheth"])),
  samson: S(r("Samson")),
  ruth: S(r("Ruth")),
  naomi: S(r("Naomi")),
  boaz: S(r(["Boaz", "Booz"], undefined, ["1ki 7:21", "2ch 3:17"])),
  hannah: S(r("Hannah")),
  eli: S(r("Eli", ["1sa", "1ki 2:27"])),
  samuel: S(r("Samuel")),
  saul: S(r("Saul", [...OT, "act 13:21"], ["gen 36", "1ch 1:48-49"])),
  jonathan: S(r("Jonathan", ["1sa 13-31", "2sa 1", "2sa 4:4", "2sa 9", "2sa 21:7-14", "1ch 8:33-34", "1ch 9:39-40", "1ch 10:2"]), true),
  david: S(r("David"), false, "Includes phrases such as \"the city of David\" and \"the son of David\"."),
  bathsheba: S(r(["Bath-sheba", "Bath-shua"])),
  nathan: S(r("Nathan", ["2sa 7", "2sa 12", "1ki 1", "1ch 17", "1ch 29:29", "2ch 9:29", "2ch 29:25", "psa 51"]), true),
  absalom: S(r("Absalom")),
  solomon: S(r("Solomon")),
  goliath: S(r("Goliath")),
  jeroboam: S(
    r("Jeroboam", undefined, ["2ki 13:13", "2ki 14:16-29", "2ki 15:1", "2ki 15:8", "1ch 5:17", "hos 1:1", "amo 1:1", "amo 7:9-11"]),
    true,
    "Leaves out the passages about Jeroboam II.",
  ),
  rehoboam: S(r(["Rehoboam", "Roboam"])),
  ahab: S(r("Ahab", undefined, ["jer 29"])),
  jezebel: S(r("Jezebel", undefined, ["rev 2:20"])),
  elijah: S(r(["Elijah", "Elias"], undefined, ["ezr 10"])),
  elisha: S(r(["Elisha", "Eliseus"])),
  hezekiah: S(r(["Hezekiah", "Ezekias"], undefined, ["ezr 2:16", "neh 7:21", "neh 10:17", "1ch 3:23"])),
  josiah: S(r(["Josiah", "Josias"], undefined, ["zec 6:10"])),
  isaiah: S(r(["Isaiah", "Esaias"])),
  jonah: S(r(["Jonah", "Jonas"], ["2ki 14:25", "jon", "mat 12", "mat 16:4", "luk 11"])),
  hosea: S(r(["Hosea", "Osee"])),
  amos: S(r("Amos", undefined, ["luk 3"])),
  jeremiah: S(
    r(["Jeremiah", "Jeremias", "Jeremy"], undefined, [
      "2ki 23:31",
      "2ki 24:18",
      "jer 35:3",
      "jer 52:1",
      "1ch 5:24",
      "1ch 12:4",
      "1ch 12:10",
      "1ch 12:13",
      "neh 10:2",
      "neh 12:1",
      "neh 12:12",
      "neh 12:34",
    ]),
    true,
  ),
  ezekiel: S(r("Ezekiel")),
  daniel: S(r("Daniel", undefined, ["1ch 3:1", "ezr 8:2", "neh 10:6"]), true, "Includes Ezekiel's \"Daniel\" (14:14; 28:3), whose identity is debated."),
  nebuchadnezzar: S(r(["Nebuchadnezzar", "Nebuchadrezzar"])),
  cyrus: S(r("Cyrus")),
  esther: S(r(["Esther", "Hadassah"])),
  mordecai: S(r("Mordecai", undefined, ["ezr 2:2", "neh 7:7"])),
  haman: S(r("Haman")),
  ezra: S(r("Ezra", undefined, ["neh 12:1", "neh 12:13", "neh 12:33", "1ch 4:17"]), true),
  nehemiah: S(r("Nehemiah", undefined, ["ezr 2:2", "neh 3:16", "neh 7:7"])),
  mary: S(r("Mary", ["mat 1-2", "mat 13:55", "mrk 6:3", "luk 1-2", "act 1:14"]), true, "John's Gospel never names her; it says \"the mother of Jesus\"."),
  "joseph-nazareth": S(r("Joseph", ["mat 1-2", "luk 1:27", "luk 2", "luk 3:23", "luk 4:22", "jhn 1:45", "jhn 6:42"])),
  zacharias: S(r("Zacharias", ["luk 1", "luk 3:2"])),
  elisabeth: S(r("Elisabeth")),
  "john-baptist": S(
    r("John", [
      "mat 3",
      "mat 4:12",
      "mat 9:14",
      "mat 11",
      "mat 14",
      "mat 16:14",
      "mat 17:13",
      "mat 21:25-32",
      "mrk 1:4-14",
      "mrk 2:18",
      "mrk 6:14-29",
      "mrk 8:28",
      "mrk 11:30-32",
      "luk 1",
      "luk 3",
      "luk 5:33",
      "luk 7",
      "luk 9:7-9",
      "luk 9:19",
      "luk 11:1",
      "luk 16:16",
      "luk 20:4-6",
      "jhn 1:6-40",
      "jhn 3:23-27",
      "jhn 4:1",
      "jhn 5:33-36",
      "jhn 10:40-41",
      "act 1:5",
      "act 1:22",
      "act 10:37",
      "act 11:16",
      "act 13:24-25",
      "act 18:25",
      "act 19:3-4",
    ]),
    true,
  ),
  jesus: S(r(["Jesus", "Christ", "Messias"], NT, ["act 7:45", "heb 4:8", "col 4:11"]), true, "Counts the names Jesus, Christ and Messias, not titles such as \"the Son of man\" or \"the Lord\"."),
  peter: S(
    [
      r(["Peter", "Cephas"], NT),
      r("Simon", [
        "mat 4:18",
        "mat 10:2",
        "mat 16:16-17",
        "mat 17:25",
        "mrk 1:16",
        "mrk 1:29-30",
        "mrk 1:36",
        "mrk 3:16",
        "mrk 14:37",
        "luk 4:38",
        "luk 5:3-10",
        "luk 6:14",
        "luk 22:31",
        "luk 24:34",
        "jhn 1:40-42",
        "jhn 6:8",
        "jhn 6:68",
        "jhn 13:6",
        "jhn 13:9",
        "jhn 13:24",
        "jhn 13:36",
        "jhn 18:10",
        "jhn 18:15",
        "jhn 18:25",
        "jhn 20:2",
        "jhn 20:6",
        "jhn 21:2-17",
        "act 10:5",
        "act 10:18",
        "act 10:32",
        "act 11:13",
        "2pe 1:1",
      ]),
      r("Simeon", ["act 15:14"]),
    ],
    true,
  ),
  andrew: S(r("Andrew")),
  "james-zebedee": S(
    r("James", [
      "mat 4:21",
      "mat 10:2",
      "mat 17:1",
      "mrk 1:19",
      "mrk 1:29",
      "mrk 3:17",
      "mrk 5:37",
      "mrk 9:2",
      "mrk 10:35",
      "mrk 10:41",
      "mrk 13:3",
      "mrk 14:33",
      "luk 5:10",
      "luk 6:14",
      "luk 8:51",
      "luk 9:28",
      "luk 9:54",
      "act 1:13",
      "act 12:2",
    ]),
    true,
  ),
  "john-apostle": S(
    r("John", [
      "mat 4:21",
      "mat 10:2",
      "mat 17:1",
      "mrk 1:19",
      "mrk 1:29",
      "mrk 3:17",
      "mrk 5:37",
      "mrk 9:2",
      "mrk 9:38",
      "mrk 10:35",
      "mrk 10:41",
      "mrk 13:3",
      "mrk 14:33",
      "luk 5:10",
      "luk 6:14",
      "luk 8:51",
      "luk 9:28",
      "luk 9:49",
      "luk 9:54",
      "luk 22:8",
      "act 1:13",
      "act 3:1-11",
      "act 4:13",
      "act 4:19",
      "act 8:14",
      "act 12:2",
      "gal 2:9",
      "rev 1:1",
      "rev 1:4",
      "rev 1:9",
      "rev 21:2",
      "rev 22:8",
    ]),
    true,
    "Includes the John of Revelation, traditionally the apostle.",
  ),
  matthew: S([r("Matthew"), r("Levi", ["mrk 2:14", "luk 5:27", "luk 5:29"])]),
  thomas: S(r("Thomas")),
  "philip-apostle": S(r("Philip", ["mat 10:3", "mrk 3:18", "luk 6:14", "jhn 1:43-48", "jhn 6:5-7", "jhn 12:21-22", "jhn 14:8-9", "act 1:13"])),
  "judas-iscariot": S(
    r(["Judas", "Iscariot"], [
      "mat 10:4",
      "mat 26:14",
      "mat 26:25",
      "mat 26:47",
      "mat 27:3",
      "mrk 3:19",
      "mrk 14:10",
      "mrk 14:43",
      "luk 6:16",
      "luk 22:3",
      "luk 22:47-48",
      "jhn 6:71",
      "jhn 12:4",
      "jhn 13:2",
      "jhn 13:26",
      "jhn 13:29",
      "jhn 18:2-5",
      "act 1:16",
      "act 1:25",
    ]),
  ),
  "mary-magdalene": S([r("Magdalene"), r("Mary", ["jhn 20:11-18"])]),
  martha: S(r("Martha")),
  "mary-bethany": S(r("Mary", ["luk 10:39", "luk 10:42", "jhn 11:1-45", "jhn 12:3"])),
  lazarus: S(r("Lazarus", undefined, ["luk 16"])),
  nicodemus: S(r("Nicodemus")),
  "joseph-arimathea": S(r("Joseph", ["mat 27:57", "mat 27:59", "mrk 15:43", "mrk 15:45", "luk 23:50", "jhn 19:38"])),
  pilate: S(r("Pilate")),
  caiaphas: S(r("Caiaphas")),
  "herod-great": S(r("Herod", ["mat 2", "luk 1:5"])),
  "herod-antipas": S(r("Herod", ["mat 14", "mrk 6", "mrk 8:15", "luk 3:1", "luk 3:19-20", "luk 8:3", "luk 9:7-9", "luk 13:31", "luk 23:7-15", "act 4:27", "act 13:1"])),
  "herod-agrippa": S(r("Herod", ["act 12"])),
  agrippa: S(r("Agrippa")),
  stephen: S(r("Stephen")),
  paul: S([
    r("Paul"),
    r("Saul", ["act 7:58", "act 8:1-3", "act 9", "act 11:25", "act 11:30", "act 12:25", "act 13:1-9", "act 22:7", "act 22:13", "act 26:14"]),
  ]),
  barnabas: S(r("Barnabas")),
  timothy: S(r(["Timothy", "Timotheus"])),
  luke: S(r(["Luke", "Lucas"])),
  mark: S([r(["Mark", "Marcus"], ["act", "col", "2ti", "phm", "1pe"]), r("John", ["act 12:12", "act 12:25", "act 13:5", "act 13:13", "act 15:37"])]),
  lydia: S(r("Lydia", ["act"])),
  priscilla: S(r(["Priscilla", "Prisca"])),
  aquila: S(r("Aquila")),
  "james-brother": S(r("James", ["mat 13:55", "mrk 6:3", "act 12:17", "act 15:13", "act 21:18", "1co 15:7", "gal 1:19", "gal 2:9", "gal 2:12", "jas 1:1", "jud 1:1"]), true),
};

/** "gen", "gen 4", "gen 29-50", "gen 4:8", "gen 4:8-12" */
function matcher(scopes: string[]) {
  const parsed = scopes.map((s) => {
    const m = /^(\w+)(?: (\d+)(?:-(\d+))?(?::(\d+)(?:-(\d+))?)?)?$/.exec(s);
    if (!m) throw new Error(`bad scope ${s}`);
    const [, b, c1, c2, v1, v2] = m;
    if (!BOOKS.includes(b)) throw new Error(`bad book ${s}`);
    return { b, c1: c1 ? +c1 : undefined, c2: c2 ? +c2 : c1 ? +c1 : undefined, v1: v1 ? +v1 : undefined, v2: v2 ? +v2 : v1 ? +v1 : undefined };
  });
  return (b: string, c: number, v: number) =>
    parsed.some((p) => p.b === b && (p.c1 === undefined || (c >= p.c1 && c <= p.c2!)) && (p.v1 === undefined || (v >= p.v1 && v <= p.v2!)));
}

type Book = { chapters: Record<string, { verses: { v: string; t: string }[] }> };
const verses: { b: string; c: number; v: number; t: string }[] = [];
for (const b of BOOKS) {
  const book = JSON.parse(readFileSync(`public/texts/bible/kjv/${b}.json`, "utf8")) as Book;
  for (const c of Object.keys(book.chapters).map(Number).sort((x, y) => x - y))
    for (const v of book.chapters[String(c)].verses) verses.push({ b, c, v: Number(v.v), t: v.t });
}

const out: Record<string, { n: number; first: string; last: string; approx?: true; note?: string }> = {};
for (const ch of CHARACTERS) {
  const spec = SPECS[ch.id];
  if (!spec) throw new Error(`no spec for ${ch.id}`);
  const hit = new Set<number>();
  for (const rule of spec.rules) {
    const re = new RegExp(`(?<![\\w-])(?:${rule.forms.map((f) => f.replace(/-/g, "\\-")).join("|")})(?![\\w-])`);
    const inn = rule.in ? matcher(rule.in) : null;
    const not = rule.not ? matcher(rule.not) : null;
    verses.forEach((x, i) => {
      if (inn && !inn(x.b, x.c, x.v)) return;
      if (not && not(x.b, x.c, x.v)) return;
      if (re.test(x.t)) hit.add(i);
    });
  }
  const idx = [...hit].sort((a, b) => a - b);
  if (!idx.length) throw new Error(`no verses for ${ch.id}`);
  const ref = (i: number) => `${verses[i].b} ${verses[i].c}:${verses[i].v}`;
  out[ch.id] = { n: idx.length, first: ref(idx[0]), last: ref(idx[idx.length - 1]), ...(spec.approx ? { approx: true as const } : {}), ...(spec.note ? { note: spec.note } : {}) };
}

const body = Object.entries(out)
  .map(([id, m]) => `  ${JSON.stringify(id)}: ${JSON.stringify(m)},`)
  .join("\n");
writeFileSync(
  "src/lib/character-mentions.ts",
  `/**
 * Generated by scripts/build-character-mentions.mts from the KJV on disk: for each character profile, the number of
 * KJV verses that name them (n), and the first and last such verse. "approx" marks a count where a shared name leaves
 * some doubt. Do not edit by hand.
 */
export type Mentions = { n: number; first: string; last: string; approx?: true; note?: string };

export const MENTIONS: Record<string, Mentions> = {
${body}
};
`,
);
console.log(Object.entries(out).map(([id, m]) => `${id} ${m.n} ${m.first} .. ${m.last}${m.approx ? " ~" : ""}`).join("\n"));

/**
 * Our AI translations, one row each, for the methods page (/about/ai-translations; the owner's ask, Dec 29). Built only
 * from what is written down in the repo: the catalog (data/catalog.json), LICENSES.md, the second-pass records in docs/,
 * the import scripts and the commit messages. Where the record is thin, the row says so; nothing here is filled in from
 * memory. scripts/test-info-pages.mts checks that the rows are exactly the catalog's versions of kind "ai".
 */

/** How much of a translation was written down before it was made. */
export type SpecLevel = "Yes" | "Thin" | "None recorded";
/** How much of it was read again against its source. */
export type CheckLevel = "Every verse" | "Sample" | "Scope not recorded" | "None recorded";

export type AiTranslationRow = {
  /** The version's id in data/catalog.json. */
  id: string;
  /** What it is, in a few words. */
  title: string;
  /** When it was added (from the commit that added it). */
  added: string;
  /** What it was translated from. */
  source: string;
  /** Which model, as far as the records say. */
  model: string;
  spec: SpecLevel;
  specNote: string;
  check: CheckLevel;
  checkNote: string;
  /** What it does not do, or what is still uncertain. */
  limits: string;
  licence: string;
  /** The public record (a file in the repo), if there is one. */
  record?: { label: string; path: string };
};

const DEUT_LIMITS =
  "Seven books only (Tobit, Judith, Wisdom, Sirach, Baruch with the Letter of Jeremiah, 1-2 Maccabees); the Greek additions to Esther and Daniel are not included. Verse numbers follow the Greek.";

export const AI_TRANSLATIONS: AiTranslationRow[] = [
  {
    id: "rvr1909-ai-deut",
    title: "Deuterocanon in Spanish, in the style of the Reina-Valera 1909",
    added: "December 3, 2026",
    source: "Greek Septuagint (Brenton's edition, public domain)",
    model: "Claude",
    spec: "Yes",
    specNote: "A written brief was used (not kept). The record keeps the rules: the 1909 spelling and vocabulary, \"el Señor\" for the Greek κύριος, and translate what the Greek says, with other readings in chapter notes.",
    check: "Sample",
    checkNote:
      "791 of 4,082 verses (19%) read against the Greek by 3 reviewers who had not translated them: 1 wrong number, 1 omission, 4 meaning errors and 1 wrong tense found and fixed. Every number written in tens of thousands (myriads) checked.",
    limits: `About 81% of the verses were not read a second time against the Greek. ${DEUT_LIMITS}`,
    licence: "CC0 1.0",
    record: { label: "Spanish record", path: "docs/gap-fill-deut-es.md" },
  },
  {
    id: "lsg1910-ai-deut",
    title: "Deuterocanon in French, in the style of the Louis Segond 1910",
    added: "December 3, 2026",
    source: "Greek Septuagint (Brenton's edition, public domain)",
    model: "Claude",
    spec: "Yes",
    specNote: "A written brief was used (not kept). The record keeps the conventions, taken from the Segond 1910 itself (\"le Seigneur\" for the Greek κύριος, as in Segond's New Testament; typography; terms; names).",
    check: "Sample",
    checkNote:
      "791 of 4,082 verses (19.4%) read against the Greek by 4 reviewers: 6 translation errors (0.8%), none in numbers. Every myriad number checked.",
    limits: `About 81% of the verses were not read a second time against the Greek. ${DEUT_LIMITS}`,
    licence: "CC0 1.0",
    record: { label: "French record", path: "docs/gap-fill-deut-fr.md" },
  },
  {
    id: "luther1912-ai-deut",
    title: "Deuterocanon in German, in the style of the Luther Bible 1912",
    added: "December 3, 2026",
    source: "Greek Septuagint (Brenton's edition, public domain)",
    model: "Claude",
    spec: "Yes",
    specNote: "A written brief was used (not kept). The record keeps the conventions, taken from the Luther 1912 itself (\"der HERR\" for κύριος meaning God, 1912 spelling, terms, names); the translators were told not to reproduce Luther's own translation of these books.",
    check: "Sample",
    checkNote:
      "790 of 4,082 verses (19.4%) read against the Greek by 4 reviewers: 6 translation errors (0.8%), none in numbers. Every myriad number checked.",
    limits: `About 81% of the verses were not read a second time against the Greek. Not Luther's own translation of these books. ${DEUT_LIMITS}`,
    licence: "CC0 1.0",
    record: { label: "German record", path: "docs/gap-fill-deut-de.md" },
  },
  {
    id: "diodati-ai-deut",
    title: "Deuterocanon in Italian, in the style of the Diodati Bible (1885)",
    added: "December 28, 2026",
    source: "Greek Septuagint (Brenton's edition, public domain)",
    model: "Claude (our work log names an Opus helper running it)",
    spec: "Yes",
    specNote: "A full written brief (kept), and conventions taken from the 1885 Diodati itself; the translators were told not to reproduce Diodati's own translation of these books, or any modern Italian Bible.",
    check: "Every verse",
    checkNote:
      "A first sample (794 verses) found 22 errors (2.8%), so every other verse (3,288) was then read against the Greek by 13 more reviewers: 93 changes. A final random sample of 200 verses, read by a new reviewer, found 0 errors.",
    limits: `Zero errors in 200 verses puts the remaining error rate at about 1.5% or less (95% confidence); it does not show there are none. Not Diodati's own translation of these books. ${DEUT_LIMITS}`,
    licence: "CC0 1.0",
    record: { label: "Italian record", path: "docs/gap-fill-deut-it.md" },
  },
  {
    id: "synodal-ai-deut",
    title: "Deuterocanon in Russian, in the style of the Synodal Bible",
    added: "December 28, 2026",
    source: "Greek Septuagint (Brenton's edition, public domain)",
    model: "Claude (our work log names an Opus helper running it)",
    spec: "Yes",
    specNote: "A full written brief (kept), and conventions taken from the Synodal as we carry it; the translators were told not to reproduce the Synodal's own 19th-century translation of these books, or any modern Russian Bible.",
    check: "Every verse",
    checkNote:
      "Every verse (4,082) read against the Greek by reviewers who had not translated it. The first two reviews came back fast with few changes, so 77 errors were planted at random across all 13 parts and those two parts were reviewed again by new reviewers; all 77 plants were caught. 39 real errors were found and fixed (about 1.0%). A final random sample of 200 verses, read by a new reviewer, found 0 errors.",
    limits: `Zero errors in 200 verses puts the remaining error rate at about 1.5% or less (95% confidence); it does not show there are none. Planted errors are simpler than real ones: catching them shows the reviewers read every verse, not that they catch every subtle slip. We have no copy of the Synodal's own translation of these books to compare, so a short stock phrase may still coincide. ${DEUT_LIMITS}`,
    licence: "CC0 1.0",
    record: { label: "Russian record", path: "docs/gap-fill-deut-ru.md" },
  },
  {
    id: "ai-meq",
    title: "1-3 Meqabyan (Ethiopian Bible), in English",
    added: "December 3, 2026",
    source: "Ge'ez text of Beta maṣāḥǝft (Universität Hamburg), CC BY-SA 4.0",
    model: "Claude",
    spec: "Thin",
    specNote: "The policy for the second pass is written down (words supplied for sense in [brackets], never drop or add a negative, emendations only in chapter notes). The first translation brief is not kept.",
    check: "Every verse",
    checkNote:
      "A sample found real mistranslations in about 30 verses, so every verse (1,385) was read again against the Ge'ez by 10 reviewers: 70 verses changed. A final spot-check of 40 fresh verses from this batch found 2 errors and 7 minor slips, all fixed.",
    limits: "Where the Ge'ez looks corrupt, the verse translates it as it stands and a chapter note gives the likely reading. The machine comparison below cannot read Ge'ez well, so it is no help here.",
    licence: "CC BY-SA 4.0 (as its source)",
    record: { label: "Second-pass record", path: "docs/ethiopian-b2-second-pass.md" },
  },
  {
    id: "ai-sin",
    title: "Sinodos, three parts (Ethiopian Bible), in English",
    added: "December 3, 2026",
    source: "Ge'ez text of Beta maṣāḥǝft (Universität Hamburg), CC BY-SA 4.0",
    model: "Claude",
    spec: "Thin",
    specNote: "The same written policy as 1-3 Meqabyan; the first translation brief is not kept.",
    check: "Every verse",
    checkNote: "Every verse (212, as the Ge'ez edition divides the three parts) read again against the Ge'ez by 4 reviewers: 20 changed.",
    limits: "Three parts only: those Horner's Statutes of the Apostles (1904) does not translate. The machine comparison cannot read Ge'ez well.",
    licence: "CC BY-SA 4.0 (as its source)",
    record: { label: "Second-pass record", path: "docs/ethiopian-b2-second-pass.md" },
  },
  {
    id: "ai-gal",
    title: "The Testament in Galilee, chapters 1-11, in English",
    added: "December 3, 2026",
    source: "Louis Guerrier's French (1913, public domain), itself translated from the Ethiopic",
    model: "Claude",
    spec: "Thin",
    specNote: "The same written policy as 1-3 Meqabyan; the first translation brief is not kept.",
    check: "Every verse",
    checkNote: "All 16 paragraphs read again against the French, in a lighter pass than the Ge'ez books: 5 changes, 1 to the English (a dropped verb) and 4 adding \"[?]\" marks to the French to match the English.",
    limits: "A translation of a translation. The French was put back together from the OCR of a scan: one unreadable word is \"[…]\" and a few words read from damaged OCR are marked \"[?]\".",
    licence: "CC0 1.0",
    record: { label: "Second-pass record", path: "docs/ethiopian-b2-second-pass.md" },
  },
  {
    id: "ai-qal",
    title: "Qalēmentos (the Ethiopic Clement), books 1-3, in English",
    added: "December 3, 2026",
    source: "Sylvain Grébaut's French (1911-1928, public domain), itself translated from the Ethiopic",
    model: "Claude",
    spec: "Thin",
    specNote: "The policy is written down (translate what the French says; our added words in [brackets]; emendations only in chapter notes). No separate brief is kept.",
    check: "Every verse",
    checkNote: "Every verse (552) read again by 9 reviewers, English against French, and the French against the OCR where in doubt: 31 changes.",
    limits: "A translation of a translation. Books 1-3 of 7 only (book 3 to chapter 10, where the published instalments we have end). One page of the 1912 instalment is missing from the scan; 51 words read from damaged OCR are marked \"[?]\" and 15 unreadable places \"[…]\".",
    licence: "CC0 1.0",
    record: { label: "Second-pass record", path: "docs/ethiopian-clement-second-pass.md" },
  },
  {
    id: "hadith-en-ai",
    title: "Hadith, the first book of each of nine collections, in English (a trial)",
    added: "November 28, 2026",
    source: "The Arabic of the open hadith-api project (The Unlicense; the classical Arabic is public domain)",
    model: "Claude",
    spec: "Thin",
    specNote: "The rules are recorded only in brief: translate from the Arabic alone, without using the copyrighted English translations; shorten the chain of narrators; summarise repeated reports.",
    check: "Sample",
    checkNote: "About 190 of the 413 hadith reviewed against the Arabic: no change of meaning recorded; Malik's narrator links fixed (recorded in the commit that added it).",
    limits: "Book 1 only of each collection (its first 50 hadith where book 1 is longer). The chain of narrators (isnad) is shortened to the narrator who reports the saying; the full chain is in the Arabic. Not a scholarly translation.",
    licence: "On this site only: not offered for reuse elsewhere",
  },
  {
    id: "ai-men",
    title: "Mencius, complete, in English",
    added: "November 6, 2026",
    source: "Classical Chinese (Project Gutenberg #24178, public domain; two passages of Zhu Xi's commentary removed)",
    model: "Claude",
    spec: "None recorded",
    specNote: "No brief or glossary is recorded.",
    check: "None recorded",
    checkNote: "No second reading against the Chinese is recorded. The machine comparison below flagged 2 of 259 verses.",
    limits: "Among our first AI translations; nothing about how it was made is recorded beyond the commit that added it. James Legge's complete English translation of Mencius exists (we carry only Book I, Part I of it); ours is a new, plain one. Compare with the Chinese.",
    licence: "CC0 1.0",
  },
  {
    id: "ai-popol",
    title: "Popol Vuh, complete, in English",
    added: "November 6, 2026",
    source: "Francisco Ximénez's Spanish (ed. Scherzer, Vienna 1857, public domain); the OCR of three scans corrected by a vote between them",
    model: "Claude",
    spec: "None recorded",
    specNote: "The cleaning of the Spanish is written down (in its import script); no brief for the translation is recorded.",
    check: "None recorded",
    checkNote: "No second reading against the Spanish is recorded. The machine comparison below flagged 0 of 160 verses.",
    limits: "Among our first AI translations; nothing about how the translation was made is recorded beyond the commit that added it. A translation of a translation: compare with the Spanish.",
    licence: "CC0 1.0",
  },
  {
    id: "ai-hnz",
    title: "Huainanzi, all 21 chapters, in English",
    added: "December 22, 2026",
    source: "Classical Chinese from zh.wikisource.org (CC BY-SA 4.0 transcription of a public-domain work)",
    model: "Claude (chapters 2-21 by four Claude Opus translators)",
    spec: "Yes",
    specNote: "A written glossary and style guide, with chapter 1 as the model; the translators were told not to read or borrow from any modern English translation.",
    check: "Scope not recorded",
    checkNote: "The finished text was reviewed by a separate AI reviewer before it was published (our work log records chapter 1 as corrected after its review); how many verses that review read is not recorded. The machine comparison below flagged 2 of 819 verses, both judged faithful.",
    limits: "No verse-by-verse second pass is recorded. The verse divisions are ours, by sense, not a traditional numbering. Words in [brackets] are supplied, or follow a corrected reading of the Chinese.",
    licence: "CC BY-SA 4.0 (as its source)",
    record: { label: "Glossary and style", path: "docs/huainanzi-glossary.md" },
  },
];

/** The public repo, for links to the records. */
export const REPO = "https://github.com/sknapp1991/verses-across";
export const repoFile = (p: string) => `${REPO}/blob/main/${p}`;
/** The CC0 1.0 deed. */
export const CC0_URL = "https://creativecommons.org/publicdomain/zero/1.0/";
/** The sentence that goes with every mention of CC0 for our corrections (the owner's ask, Dec 29). */
export const CC0_SCOPE = "This covers only our corrections, not the underlying texts, which keep their own licenses.";
/** Corrections to a share-alike transcription stay share-alike (LICENSES.md: the Huainanzi's Chinese). */
export const SHARE_ALIKE_NOTE = "Our corrections to texts we share under a share-alike licence (such as the Huainanzi's Chinese and the Persian and Japanese originals from Wikisource) stay under that licence.";

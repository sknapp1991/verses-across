/**
 * Our AI translations, one row each, for the methods page (/about/ai-translations; the owner's ask, Dec 29). Built only
 * from what is written down in the repo: the catalog (data/catalog.json), LICENSES.md, the second-pass records in docs/,
 * the import scripts and the commit messages. Where the record is thin, the row says so; nothing here is filled in from
 * memory. scripts/test-info-pages.mts checks that the rows are exactly the catalog's versions of kind "ai".
 */
import CHECKS from "./ai-translation-checks.json";

/** How much of a translation was written down before it was made. */
export type SpecLevel = "Yes" | "Thin" | "None recorded";
/** How much of it was read again against its source. */
export type CheckLevel = "Every verse" | "Every verse (plant bar missed)" | "Sample" | "Scope not recorded" | "None recorded";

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

/**
 * The Dec 29 second pass, as recorded by the translation pipeline (scripts/translate/run.mts, "report" stage): numbers
 * only, written by the script from its own state, so this page can't drift from the records. Each row's checkNote
 * keeps the earlier history; the second pass is added after it.
 */
type Kinds = Record<string, number>;
type CheckRecord = {
  verses: number;
  priorChecked?: number;
  /** minor: fixes a ruler marked "MINOR" (a particle or nuance that does not change what is said), counted apart from fixes */
  fullCheck?: { verses: number; batches?: number; plants?: number; caught?: number; fixes: Kinds; minor?: number; coord?: number };
  xfam?: { model?: string; mode?: string; verses?: number; flags?: number; falseAlarms?: number; fixes: Kinds; status?: string };
  slant?: { verses?: number; findings?: number; fixes: Kinds };
  /** coord: fixes the coordinating session added itself (not proposed by a reviewer), counted in fixes/errors */
  final?: { n?: number; errors?: number; pass?: boolean; fixes: Kinds; minor?: number; coord?: number };
  rounds?: { round: number; verses?: number; batches?: number; sampleOnly?: boolean; fixes: Kinds; minor?: number; coord?: number; final?: { n?: number; errors?: number; pass?: boolean; fixes: Kinds; minor?: number; coord?: number } }[];
};
const CHECK_RECORDS = CHECKS as unknown as Record<string, CheckRecord>;
const fmt = (n: number) => n.toLocaleString("en-US");
const total = (k?: Kinds) => Object.values(k ?? {}).reduce((a, b) => a + b, 0);
/** ", and 2 more fixes ruled MINOR (...)" when the record counts MINOR fixes apart */
/** " (22 of them added by the coordinator ...)" when the record counts such fixes */
const coordWords = (c?: number) => (c ? ` (${c} of them added by the coordinator, not proposed by a reviewer; the record says why)` : "");
const minorWords = (m?: number) => (m ? `, and ${m} more fix${m === 1 ? "" : "es"} ruled MINOR (a particle or nuance that does not change what is said)` : "");
const kinds = (k?: Kinds) =>
  Object.entries(k ?? {})
    .sort((a, b) => b[1] - a[1])
    .map(([n, c]) => `${c} ${n}`)
    .join(", ");
const FAMILY: Record<string, string> = { "translategemma:12b": "Google's Gemma family", "gemma4:12b": "Google's Gemma family", "qwen3.5-9b-40k": "Alibaba's Qwen family" };

/** Did the reviewers catch at least 90% of the planted errors (the frozen bar)? */
const plantsMet = (f: { plants?: number; caught?: number }) => !f.plants || (f.caught ?? 0) >= Math.ceil(f.plants * 0.9);
/** "A final random sample of 200 verses", or "A final read of all 160 verses" when the sample is the whole text. */
const sampleWords = (n: number, total: number, lead: string) =>
  n >= total ? `${lead.startsWith("A new") ? "A new check" : "A final check"} of all ${fmt(total)} verses` : `${lead} ${fmt(n)} verses`;

/** One plain paragraph from the pipeline's numbers (empty if the text has no record yet). */
export function secondPassNote(id: string, sourceName: string): string {
  const r = CHECK_RECORDS[id];
  if (!r) return "";
  const out: string[] = [];
  if (r.fullCheck) {
    const f = r.fullCheck;
    const n = total(f.fixes);
    out.push(
      `Second pass (December 29, 2026): ${r.priorChecked ? `the other ${fmt(f.verses)} verses` : `every verse (${fmt(f.verses)})`}, read against the ${sourceName} by ${f.batches} fresh Claude reviewers.` +
        (f.plants ? ` To test them, ${f.plants} errors were planted first (dropped negations, changed numbers and names, left-out clauses); ${f.caught} were caught. ${plantsMet(f) ? "Planted errors are easier to spot than real ones, so this shows the reviewers read every verse, not that they catch every subtle slip." : `That is below the 90% set before the check, even after the batches that missed one were read again by new reviewers, so subtle real slips may remain.`}` : "") +
        ` ${n ? `${n} real error${n === 1 ? "" : "s"} fixed (${kinds(f.fixes)})${coordWords(f.coord)}` : "No real errors found"}${minorWords(f.minor)}.`,
    );
  }
  if (r.xfam?.status === "done") {
    const x = r.xfam;
    const fam = FAMILY[x.model ?? ""] ?? "a non-Claude model family";
    const which = !x.verses || x.verses >= r.verses ? "every verse" : `a random ${fmt(x.verses)} verses`;
    const how =
      x.mode === "bt"
        ? `${which} translated back into English by a local model (${x.model}, ${fam}, not Claude) without seeing the Greek, and compared by script with Brenton's English`
        : `${which} read beside its source by a local model (${x.model}, ${fam}, not Claude), which listed possible mismatches`;
    const n = total(x.fixes);
    out.push(`Cross-family check: ${how}; ${fmt(x.flags ?? 0)} verses flagged, each ruled on by a Claude reviewer: ${n ? `${n} real error${n === 1 ? "" : "s"} fixed (${kinds(x.fixes)}), the rest ruled not errors` : "none ruled a real error"}.`);
  } else if (r.xfam?.status === "skipped") {
    out.push(`Cross-family check: not possible here (${r.xfam.model}).`);
  }
  if (r.slant?.verses) {
    const n = total(r.slant.fixes);
    out.push(`Slant check: ${fmt(r.slant.verses)} disputed or doctrine-sensitive verses read only for theological, political or cultural tilt: ${n ? `${n} change${n === 1 ? "" : "s"}${n > (r.slant.verses ?? 0) ? ", most of them one word carried through the whole text once the check had ruled on it" : ""}` : "none needed a change"}.`);
  }
  if (r.final?.n && r.final.errors !== undefined) {
    out.push(`${sampleWords(r.final.n, r.verses, "A final random sample of")}, read by a new reviewer: ${r.final.errors} error${r.final.errors === 1 ? "" : "s"}${coordWords(r.final.coord)}${r.final.errors ? ", fixed" : ""}${r.final.pass === false ? ", more than the 2 allowed, so every verse was read again" : ""}${minorWords(r.final.minor)}.`);
  }
  for (const k of r.rounds ?? []) {
    const n = total(k.fixes);
    let t = k.sampleOnly
      ? `Round ${k.round}: no further full pass.`
      : `Full pass ${k.round}: every verse read again by ${k.batches ?? "new"} fresh reviewers; ${n ? `${n} more error${n === 1 ? "" : "s"} fixed (${kinds(k.fixes)})${coordWords(k.coord)}` : "no more errors found"}${minorWords(k.minor)}.`;
    if (k.final?.n && k.final.errors !== undefined)
      t += ` ${sampleWords(k.final.n, r.verses, "A new random sample of")}: ${k.final.errors} error${k.final.errors === 1 ? "" : "s"}${coordWords(k.final.coord)}${k.final.errors ? ", fixed" : ""}${k.final.pass === false ? ", still more than the 2 allowed" : ", within the bar"}${minorWords(k.final.minor)}.`;
    out.push(t);
  }
  return out.join(" ");
}

/** Every verse read against the source by now (an earlier pass + this one, with the final sample done)? */
function everyVerse(id: string): boolean {
  const r = CHECK_RECORDS[id];
  // the last final sample (after any further full passes) must have passed the frozen bar
  const last = r?.rounds?.length ? r.rounds[r.rounds.length - 1].final : r?.final;
  return !!(r?.fullCheck && last?.pass === true && (r.priorChecked ?? 0) + r.fullCheck.verses >= r.verses);
}

const DEUT_LIMITS =
  "Seven books only (Tobit, Judith, Wisdom, Sirach, Baruch with the Letter of Jeremiah, 1-2 Maccabees); the Greek additions to Esther and Daniel are not included. Verse numbers follow the Greek.";

const ROWS: AiTranslationRow[] = [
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
    specNote: "A full written brief (kept privately, not in the repository), and conventions taken from the 1885 Diodati itself; the translators were told not to reproduce Diodati's own translation of these books, or any modern Italian Bible.",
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
    specNote: "A full written brief (kept privately, not in the repository), and conventions taken from the Synodal as we carry it; the translators were told not to reproduce the Synodal's own 19th-century translation of these books, or any modern Russian Bible.",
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
    checkNote: "When it was added, about 190 of the 413 hadith were reviewed against the Arabic: no change of meaning recorded; Malik's narrator links fixed (recorded in the commit that added it).",
    limits: "Book 1 only of each collection (its first 50 hadith where book 1 is longer). The chain of narrators (isnad) is shortened to the narrator who reports the saying; the full chain is in the Arabic. Not a scholarly translation. Whether taqwa is rendered \"be mindful of\" or \"fear\" is an open question, not yet made consistent (see the record). Every report was read against the Arabic twice by Claude reviewers (Dec 29-30: 5 reviewers in the first full check, 15 in the second; fast AI reads, each reviewer's whole run between about half a minute and two and a quarter minutes), but no final sample has passed the bar set before the check: round 1 had 3 meaning errors; round 2 was ruled 1 but its ruler did not apply the bracket rule the full pass used, and counted the same way it had 14; round 3 (a new sample, with the rule given word for word) had 52, nearly all English words the Arabic only implies, left without brackets. Those were fixed, but only in the 200 reports of that sample: the other 213 were not read again with the bracket rule given word for word, so they likely hold more such words. Of the fixes counted under full pass 2, 22 are changes the coordinator applied after the rulers had ruled no, to apply the bracket rule the same way everywhere, and 2 were added after a later review; the 13 coordinator changes in the round-2 sample are what turned its 1 error into 14. The label stays \"Sample\" until a check passes. Read by AI reviewers only; no fluent human has approved it.",
    licence: "On this site only: not offered for reuse elsewhere",
    record: { label: "Second-pass record", path: "docs/hadith-second-pass.md" },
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

const SOURCE_NAME: Record<string, string> = { "ai-men": "Chinese", "ai-hnz": "Chinese", "ai-popol": "Spanish", "ai-meq": "Ge'ez", "ai-sin": "Ge'ez", "ai-gal": "French", "ai-qal": "French", "hadith-en-ai": "Arabic" };

const AI_REVIEW_ONLY = "Read in full by AI reviewers only; no fluent human has approved it yet.";
const PLANT_SHORTFALL = (id: string) => {
  const f = CHECK_RECORDS[id]?.fullCheck;
  return f?.plants && f.caught !== undefined && f.caught < Math.ceil(f.plants * 0.9)
    ? ` In the second pass the reviewers caught ${f.caught} of ${f.plants} planted errors, below the 90% set before the check, even after the batches that missed one were read again: subtle slips may remain.`
    : "";
};

/**
 * What changes in a row once the second pass has read every verse (the old wording said no second reading was done).
 * Applied only when the pipeline's record shows it, so the page never claims more than the record.
 */
const AFTER_PASS: Record<string, (r: AiTranslationRow) => Partial<AiTranslationRow>> = {
  "rvr1909-ai-deut": () => ({
    // the first record says 791 verses; that total includes a names check across the Maccabees files. Read verse by
    // verse in whole chapters: 665 (its chapter list), so 665 + the second pass's 3,417 = 4,082
    checkNote:
      "The first check (December 3) read 665 verses, whole chapters, against the Greek with 3 reviewers who had not translated them, and checked names across the Maccabees (its record counts 791 with that names check): 1 wrong number, 1 omission, 4 meaning errors and 1 wrong tense found and fixed. Every number written in tens of thousands (myriads) checked.",
    limits: `${AI_REVIEW_ONLY} ${DEUT_LIMITS}`,
  }),
  "lsg1910-ai-deut": () => ({ limits: `${AI_REVIEW_ONLY} ${DEUT_LIMITS}` }),
  "luther1912-ai-deut": () => ({ limits: `${AI_REVIEW_ONLY} Not Luther's own translation of these books. ${DEUT_LIMITS}` }),
  "ai-men": () => ({
    checkNote: "No second reading against the Chinese was recorded when it was published. The machine comparison below flagged 2 of 259 verses.",
    limits:
      "Among our first AI translations; how the first draft was made is not recorded beyond the commit that added it. The Gutenberg Chinese has transcription faults, listed in the record. James Legge's complete English translation of Mencius exists (we carry only Book I, Part I of it); ours is a new, plain one. " +
      AI_REVIEW_ONLY,
    record: { label: "Second-pass record", path: "docs/mencius-second-pass.md" },
  }),
  "ai-popol": () => ({
    checkNote: "No second reading against the Spanish was recorded when it was published. The machine comparison below flagged 0 of 160 verses.",
    limits:
      "Among our first AI translations; how the first draft was made is not recorded beyond the commit that added it. A translation of a translation: compare with the Spanish. It keeps Ximénez's missionary words as he wrote them (\"idol\", \"hell\", \"cemetery\"), with a translator's note at the first of each: the K'iche' text speaks of its gods, of Xibalba, the place of the lords of death, which is not the Christian hell, and of the ball court. " + AI_REVIEW_ONLY,
    record: { label: "Second-pass record", path: "docs/popol-vuh-second-pass.md" },
  }),
  "ai-hnz": () => ({
    limits:
      `The verse divisions are ours, by sense, not a traditional numbering. Words in [brackets] are supplied, or follow a corrected reading of the Chinese. ${AI_REVIEW_ONLY}${PLANT_SHORTFALL("ai-hnz")} The second pass is written up in docs/huainanzi-second-pass.md.`,
  }),
};

export const AI_TRANSLATIONS: AiTranslationRow[] = ROWS.map((r) => {
  const note = secondPassNote(r.id, SOURCE_NAME[r.id] ?? "Greek");
  if (!note) return r;
  const full = everyVerse(r.id);
  const after = full && AFTER_PASS[r.id] ? AFTER_PASS[r.id](r) : {};
  const base = { ...r, ...after };
  const fc = CHECK_RECORDS[r.id]?.fullCheck;
  return { ...base, check: full ? (fc && !plantsMet(fc) ? "Every verse (plant bar missed)" : "Every verse") : r.check, checkNote: `${base.checkNote} ${note}` };
});

/** The public repo, for links to the records. */
export const REPO = "https://github.com/sknapp1991/verses-across";
export const repoFile = (p: string) => `${REPO}/blob/main/${p}`;
/** The CC0 1.0 deed. */
export const CC0_URL = "https://creativecommons.org/publicdomain/zero/1.0/";
/** The sentence that goes with every mention of CC0 for our corrections (the owner's ask, Dec 29). */
export const CC0_SCOPE = "This covers only our corrections, not the underlying texts, which keep their own licenses.";
/** Corrections to a share-alike transcription stay share-alike (LICENSES.md: the Huainanzi's Chinese). */
export const SHARE_ALIKE_NOTE = "Our corrections to texts we share under a share-alike licence (such as the Huainanzi's Chinese and the Persian and Japanese originals from Wikisource) stay under that licence.";

/**
 * AI-made word links (word numbers: tap a word or its small number for the Greek behind it, its dictionary form and a
 * definition), docs/word-numbers-plan.md. Not translations, so not rows of the table above; the methods page lists them
 * in their own section (#word-links), which the word card links to. Numbers from the record (record.path).
 */
export type WordLinksRow = { id: string; title: string; made: string; check: string; limits: string; record: { label: string; path: string } };
export const WORD_LINKS: WordLinksRow[] = [
  {
    id: "rvr1909-ai-deut-1ma",
    title: "1 Maccabees in our Spanish Deuterocanon (in the Reina-Valera 1909 column), linked to Brenton's Greek",
    made:
      "December 29, 2026 (US Eastern time; 23:11 to 23:59 UTC on December 29; fixes after review from 00:07 UTC on December 30). Every Greek word (18,378) was given its dictionary form and a number, and linked to the Spanish words that render it, by Claude helpers (Sonnet) working from the Greek and Spanish only; a Claude Opus helper ruled on the 256 dictionary forms not found by exact lookup in either lexicon (32 of them were there under another spelling). Numbers: Strong's where the word has one (1,225 dictionary words since a December 30 correction: 11 places where Ἰούδα means the land or people of Judah were moved from Strong's G2448, a town, to G2455, Judah; 3 of them were ruled by the French check's ruler and 8 were made by the coordinating helper to match, without a ruling; this came after the Spanish sample below, and the Spanish was not sampled again), STEPBible's extended Strong's numbers for words Strong's lacks (264), our own VA-G numbers for the rest (220, mostly names). 94% of the Greek words and 95% of the Spanish words are linked; the rest (mostly articles and small words) are left unlinked rather than forced.",
    check:
      "Checked to a pass bar written down before any check. Round 1: fresh checkers reading every verse caught all 40 of 40 planted wrong links (bar: 36); they also found 34 real problems, of which a ruler confirmed 31 (fixed) and rejected 3. A random 100-verse sample then found 7 wrong links (bar: at most 2): FAIL. Round 2: every verse was read again by new checkers (no planted errors this round), and a script listed every Spanish \"á\" linked to a word that looked like a Greek direct object; of the 331 items ruled, 118 came from that script and 213 from the checkers; 221 were confirmed and fixed, mostly an \"á\" that only marks a direct object. A new random 100 verses then found 1 wrong link: PASS, fixed. The margin is thin: the round-2 ruler accepted a few edge cases (Spanish words added for sense, grouped with a Greek word) that a stricter count would call wrong; counted that way the sample would have had 3 to 5 and FAILED the bar.",
    limits:
      "AI-made and AI-checked (all Claude, one model family); no person who reads Greek has checked them. The Greek dictionary forms are given by AI: the scholarly word-by-word analyses of the Septuagint we know of are not openly licensed, so we did not use them. Planted errors are easier to see than real ones. In about 10 places the printed Greek looks like a misprint, and the dictionary form follows the word the translation renders, not the printed one (for example 10:82, 12:45, 16:17; see docs/errata/ebible-grcbrent.md); the Greek text itself is left as printed. One number per word: where STEPBible splits a number into senses with a letter (G6202G, G6202H), we use the base number, and the entry lists each sense. Definitions: Strong's (1890), or Abbott-Smith (1922), the Middle Liddell (1889) or STEPBible's own short definitions, as edited by STEPBible.org (CC BY 4.0); our own numbers carry a one-line note written by AI. Since December 30 the Greek column's own 1 Maccabees shows the same numbers on its Greek words, from this same AI-made, AI-checked analysis, and its card says so.",
    record: { label: "Word links record", path: "docs/wordlinks-rvr1909-ai-deut-1ma.md" },
  },  {
    id: "luther1912-ai-deut-1ma",
    title: "1 Maccabees in our German Deuterocanon (in the Luther 1912 column), linked to Brenton's Greek",
    made:
      "December 30, 2026 (02:31 to 03:10 UTC). The Greek side is the Spanish links' Greek analysis (each Greek word's dictionary form and number, checked there), so all languages of the book show the same numbers. New here is the German alignment: Claude Opus helpers linked each Greek word to the German words that render it, from the Greek and German only. 92% of the Greek words and 90% of the German words are linked.",
    check:
      "Checked to its own pass bar, written down before any check, with the same numbers as the Spanish. Round 1: fresh checkers reading every verse caught 39 of 40 planted wrong links (bar: 36); with a script's list of places to look at, 70 items were ruled and 24 confirmed and fixed. A random 100-verse sample then found 3 wrong links (bar: at most 2): FAIL. Before that sample's ruling, but with the first reader's list already seen, we also had a second reviewer read the same 100 verses, as a check on how much depends on who reads: it found 1 more, a different one (none of the first reader's 3). Round 2: every verse read again; 52 findings, 34 confirmed and fixed. A new random 100 verses: 0 confirmed wrong: PASS. The margin is uncertain: that ruler allowed three edge cases a stricter ruler could have counted (which would have made 3 and failed), and the two readings of round 1's sample show that one reader misses much of what is there.",
    limits:
      "AI-made and AI-checked (all Claude, one model family); no person who reads Greek or German has checked them. The Greek dictionary forms are given by AI, as for the Spanish. Planted errors are easier to see than real ones.",
    record: { label: "Word links record (German)", path: "docs/wordlinks-luther1912-ai-deut-1ma.md" },
  },
  {
    id: "diodati-ai-deut-1ma",
    title: "1 Maccabees in our Italian Deuterocanon (in the Diodati column), linked to Brenton's Greek",
    made:
      "December 30, 2026 (03:10 to 03:35 UTC). The same Greek analysis as the Spanish and German; new here is the Italian alignment, by Claude Opus helpers from the Greek and Italian only. 96% of the Greek words and 94% of the Italian words are linked.",
    check:
      "Checked to its own pass bar, written down before any check, with the same numbers as the Spanish. Fresh checkers reading every verse caught 39 of 40 planted wrong links (bar: 36); with a script's list of places to look at, 28 items were ruled and 9 confirmed and fixed. A random 100-verse sample then found 0 confirmed wrong links (bar: at most 2): PASS, in the first round. A second reviewer, declared before either read it, read the same 100 verses and also found 0. The ruler allowed some edge cases (\"figliuolo\", son, linked to the Greek article that stands for it; words that spell out a verb's meaning) that a stricter ruler could count.",
    limits:
      "AI-made and AI-checked (all Claude, one model family); no person who reads Greek or Italian has checked them. With 100 verses, 0 found is consistent with up to about 3 wrong links per 100, and a single reader misses much (two German readers of one sample found different errors).",
    record: { label: "Word links record (Italian)", path: "docs/wordlinks-diodati-ai-deut-1ma.md" },
  },
  {
    id: "synodal-ai-deut-1ma",
    title: "1 Maccabees in our Russian Deuterocanon: held, not shown",
    made:
      "December 30, 2026 (03:35 to 04:04 UTC). The same Greek analysis as the Spanish, German and Italian; the Russian alignment by Claude Opus helpers, from the Greek and Russian only.",
    check:
      "Checked to its own pass bar, written down before any check. Fresh checkers reading every verse caught 40 of 40 planted wrong links (bar: 36); with a script's list of places to look at, 27 items were ruled and 9 confirmed and fixed. A random 100-verse sample found 0 wrong links, and a second reader of the same verses also found 0: a PASS by the bar. But both readers finished in about a minute and wrote nothing at all, not even the borderline cases the Italian readers were asked to list. So, after a review, we declared an added check before running it: a new random 100 verses, read by a fresh reader told to be strict about small words and to list every borderline case, with the Russian to be held if more than 2 were confirmed. Its ruler confirmed 4 (an added word linked, a dropped \"to be\" whose only trace is a pronoun, a swapped noun and pronoun, a verb left unlinked): FAIL. So the Russian is held: not shown on the site and not in our data release.",
    limits:
      "A single reader misses much (two German readers of one sample found different errors), and a reader told to list borderline cases finds more. A later attempt would start again under a new bar written down before it starts; the 4 places found have been fixed in the held file.",
    record: { label: "Word links record (Russian, held)", path: "docs/wordlinks-synodal-ai-deut-1ma.md" },
  },
  {
    id: "lsg1910-ai-deut-1ma",
    title: "1 Maccabees in our French Deuterocanon: held, not shown",
    made:
      "December 30, 2026 (01:52 to 02:29 UTC). The same Greek analysis as the Spanish; the French alignment by Claude Sonnet helpers.",
    check:
      "It failed its pass bar twice, so, as that bar says, it is held: not shown on the site and not in our data release. Planted wrong links: 40 of 40 caught. Round 1: 166 findings ruled, 154 confirmed and fixed; the random 100-verse sample found 8 wrong links (bar: at most 2). Round 2: every verse read again, 133 more confirmed and fixed; a new sample found 13. What was left was mostly small words: which \"et\" goes with which Greek \"and\", the parts of \"ne ... personne\", a \"qui\" left out of its verb.",
    limits:
      "A later attempt would start again under a new bar written down before it starts. The French pass did correct the shared Greek analysis in 11 places (Judah, the land, not the town of that name), which all languages of the book now show: 3 ruled by its ruler, and 8 made by the coordinating helper to match them, which no ruler ruled.",
    record: { label: "Word links record (French, held)", path: "docs/wordlinks-lsg1910-ai-deut-1ma.md" },
  },
];

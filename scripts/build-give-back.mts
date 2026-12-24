// Builds the upload packages from data/texts (run from the repo root: npx tsx scripts/build-give-back.mts).
// Local only: nothing here uploads anything. All data is read from one commit (the tag below if it exists, else HEAD),
// never from the working tree. Check with: npx tsx scripts/check-give-back.mts
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "give-back");
const TAG = "give-back-2026-12-24";
const git = (...a: string[]) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 });
const commit = git("rev-parse", "--short", `${git("tag", "--list", TAG).trim() ? TAG : "HEAD"}^{commit}`).trim();
const read = (p: string) => git("show", `${commit}:${p}`).replace(/\r\n/g, "\n");
const list = (dir: string) => git("ls-tree", "--name-only", commit, `${dir}/`).split("\n").filter(Boolean).map((f) => path.posix.basename(f));
const catalog = JSON.parse(read("data/catalog.json"));

const names = new Map<string, string>();
const walk = (x: any) => {
  if (Array.isArray(x)) x.forEach(walk);
  else if (x && typeof x === "object") {
    if (x.work && x.id && x.chapters && x.name) names.set(`${x.work}/${x.id}`, x.name);
    Object.values(x).forEach(walk);
  }
};
walk(catalog.religions);

type Part = { work: string; version: string; books: string[]; base: string; label: string; licence: string };

const chapters = (work: string, version: string, book: string) => {
  const dir = `data/texts/${work}/${version}/${book}`;
  return list(dir)
    .filter((f) => /^\d+\.json$/.test(f))
    .sort((a, b) => parseInt(a) - parseInt(b))
    .map((f) => JSON.parse(read(`${dir}/${f}`)));
};

function writeTexts(files: string, p: Part) {
  let verses = 0;
  const all: string[] = [];
  for (const book of p.books) {
    const chs = chapters(p.work, p.version, book);
    const name = names.get(`${p.work}/${book}`);
    if (!name) throw new Error(`no name for ${p.work}/${book}`);
    const stem = `${p.base}-${book}`;
    all.push(stem);
    let txt = `${name}\n${p.label}\n${p.licence}\n`;
    for (const c of chs) {
      txt += `\n=== Chapter ${c.chapter}${c.title ? `: ${c.title}` : ""} ===\n`;
      if (c.note) txt += `[Chapter note: ${c.note}]\n`;
      for (const v of c.verses) txt += `${c.chapter}:${v.v} ${v.t}\n`;
      verses += c.verses.length;
    }
    writeFileSync(path.join(files, `${stem}.txt`), txt);
    writeFileSync(
      path.join(files, `${stem}.json`),
      JSON.stringify({ title: name, label: p.label, licence: p.licence, work: p.work, version: p.version, book, chapters: chs }, null, 1) + "\n",
    );
  }
  return verses;
}

type Pkg = {
  dir: string;
  parts: Part[];
  readme: (n: number[]) => string;
  licence: string;
  meta: Record<string, unknown>;
  extra?: (files: string) => void;
  licenceChoice: string;
};

function build(pkg: Pkg) {
  const dir = path.join(OUT, pkg.dir);
  const files = path.join(dir, "files");
  mkdirSync(files, { recursive: true });
  const counts = pkg.parts.map((p) => writeTexts(files, p));
  pkg.extra?.(files);
  writeFileSync(path.join(files, "README.md"), pkg.readme(counts).trim() + `\n\nVerses Across data as of commit ${commit}. Text is copied unchanged from that commit's files.\n`);
  writeFileSync(path.join(files, "LICENSE.txt"), pkg.licence.trim() + "\n");
  writeFileSync(path.join(dir, "metadata.json"), JSON.stringify(pkg.meta, null, 2) + "\n");
  const sums = readdirSync(files)
    .filter((f) => f !== "SHA256SUMS.txt")
    .sort()
    .map((f) => `${createHash("sha256").update(readFileSync(path.join(files, f))).digest("hex")}  ${f}`);
  writeFileSync(path.join(files, "SHA256SUMS.txt"), sums.join("\n") + "\n");
  const m = pkg.meta as any;
  writeFileSync(
    path.join(dir, "UPLOAD-STEPS.md"),
    `# Upload steps: ${m.title}

Nothing has been uploaded. These are your clicks. (Button names are from memory of archive.org's uploader; they may have moved.)

Before you start
- Read \`files/README.md\` once. A published item is public and hard to take back.
- Use a project email for the account: archive.org shows the uploader's email publicly.

Steps
1. Go to https://archive.org and sign in to an account named "Verses Across", not your own name (make it yourself if
   it does not exist, with a project email).
2. Click the Upload button (top right), then "Choose files to upload".
3. Open this package's \`files\` folder and select everything in it (Ctrl+A), ${sums.length + 1} files. Do not add \`metadata.json\` or this page.
4. Fill in the form from \`metadata.json\` (next to this page):
   - Page title: ${m.title}
   - Page URL (identifier): ${m.identifier} (check it is free; it cannot be changed later)
   - Description: paste \`description\`
   - Subject tags: ${(m.subject as string[]).join("; ")}
   - Creator: ${m.creator}
   - Date: ${m.date}
   - Collection: Community texts
   - Language: ${m.languageName}
   - License: ${pkg.licenceChoice}
5. For a trial run first, if the form offers "Test item", choose Yes (test items are removed after about a month) and use the identifier with \`-test\` on the end.
6. Click "Upload and Create Your Item". Keep the tab open until it finishes.
7. Open the item page and check the title, the licence line and one .txt file.
`,
  );
  console.log(pkg.dir, counts.join("+"), "verses,", sums.length + 1, "files");
}

rmSync(OUT, { recursive: true, force: true });
const CC0 = "https://creativecommons.org/publicdomain/zero/1.0/";
const BYSA = "https://creativecommons.org/licenses/by-sa/4.0/";
const SITE = "https://versesacross.com";

const AI_NOTE = "Reviewers, workers and coordinator here are all AI (Claude) sessions.";
const corrections = (files: string, name: string, body: string) => writeFileSync(path.join(files, name), `${AI_NOTE}\n\n${body.trimEnd()}\n`);

/** The second-pass record, cut to one item's rows (the source document covers several). */
function secondPass(title: string, rows: RegExp) {
  const sections = read("docs/ethiopian-b2-second-pass.md").split(/^## /m).slice(1);
  let out = `# ${title}: changes from the second check

Every verse was checked again against the source. The policy: translate what the text says; words supplied for sense in
[square brackets]; suggested emendations only in chapter notes; never drop or add a negative; no theology added.
Rows are cut from our working record, so some name files in our code.
`;
  for (const s of sections) {
    const lines = s.split("\n");
    const table = lines.filter((l) => l.startsWith("|"));
    const kept = table.slice(2).filter((l) => rows.test(l.split("|")[1].trim()));
    if (kept.length) out += `\n## ${lines[0]}\n\n${[...table.slice(0, 2), ...kept].join("\n")}\n`;
  }
  return out;
}

// ── 1 and 2. Meqabyan; Sinodos (CC BY-SA 4.0) ──
const geCredit = "Ge'ez text: Beta maṣāḥǝft (Universität Hamburg), CC BY-SA 4.0; English: AI translation (Claude) for Verses Across, CC BY-SA 4.0.";
const enLabel = "AI translation. Translated from Ge'ez into English by Claude, an AI made by Anthropic, for Verses Across (December 2026). Checked a second time by AI, verse by verse, against the Ge'ez. Not checked by a human translator or scholar. It will contain mistakes; compare with the source.";
const bysaLine = `Licence: CC BY-SA 4.0 (${BYSA}). ${geCredit}`;
const geLabel = "Ge'ez source text from Beta maṣāḥǝft: Manuscripts of Ethiopia and Eritrea (Universität Hamburg), as arranged into chapters and verses for Verses Across.";
const geLine = `Licence: CC BY-SA 4.0 (${BYSA}). Credit: Beta maṣāḥǝft (Universität Hamburg).`;
const AS_STATED = "The licence is as Beta maṣāḥǝft states it; the printed edition behind it was not checked.";
const bysaLicence = `
Everything in this package: Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)
${BYSA}

The English is a derivative of a CC BY-SA 4.0 Ge'ez text, so it carries the same licence.

Credit line:
${geCredit}

The Ge'ez files are Beta maṣāḥǝft's text, rearranged into chapters and verses. They are not our work and we do not
relicense them. ${AS_STATED}

The files are copies of the licensed text with no warranty. Please keep the label "AI translation" on the English.
`;

function geezPackage(o: { dir: string; work: string; ai: string; geez: string; books: string[]; rows: RegExp; id: string; title: string; heading: string; unit: string; about: string; works: string; changes: string; subject: string[] }) {
  build({
    dir: o.dir,
    parts: [
      { work: o.work, version: o.ai, books: o.books, base: "en-ai-translation", label: enLabel, licence: bysaLine },
      { work: o.work, version: o.geez, books: o.books, base: "geez-source", label: geLabel, licence: geLine },
    ],
    extra: (files) => corrections(files, "corrections-second-pass.md", secondPass(o.heading, o.rows)),
    readme: ([n]) => `
# ${o.heading}: AI translation from Ge'ez into English

**This is an AI translation.** It was made by Claude, an AI made by Anthropic, for Verses Across (${SITE}), December 2026.
No human translator or scholar has checked it. It will contain mistakes; compare with the Ge'ez.

## What is here
- \`en-ai-translation-*\`: English, ${n} ${o.unit}, as .txt and .json.
- \`geez-source-*\`: the Ge'ez it was made from, with the same numbering.
- \`corrections-second-pass.md\`: the changes from the second check (old text, new text, reason).

${o.about}

## Source
Beta maṣāḥǝft, https://github.com/BetaMasaheft/Works, CC BY-SA 4.0: ${o.works}.
This is a digitised edition, not page scans; there are no scan ids.
${AS_STATED}

## How it was made and checked
Claude translated the Ge'ez chapter by chapter. A sample review of Meqabyan found real mistranslations in about 30
verses, so every verse of Meqabyan and of the Sinodos parts was then checked again against the Ge'ez by further AI
reviewers, and their changes applied. A final spot-check of 40 verses across both found 7 minor faults and 2 errors,
which were fixed. That rate suggests faults remain.
${o.changes}
## Reading the text
Square brackets mark words supplied in translation. The verses translate the Ge'ez as it stands; where it looks corrupt,
a chapter note gives the likely reading.

## Known limits
- No one who reads Ge'ez has reviewed it.
- "Little or nothing free in English" for these books is our impression, not a proven fact.
- Corrections are welcome through the feedback form at ${SITE}.
`,
    licence: bysaLicence,
    meta: {
      identifier: o.id,
      mediatype: "texts",
      collection: "opensource",
      title: o.title,
      creator: "Verses Across (AI translation by Claude)",
      date: "2026-12",
      language: ["eng", "gez"],
      languageName: "English",
      subject: ["AI translation", ...o.subject, "Ge'ez", "Ethiopian Orthodox", "Eritrean Orthodox"],
      description: `AI translation (by Claude, an AI made by Anthropic) of ${o.heading} from Ge'ez into English, with the Ge'ez source. Checked a second time by AI, not by a human translator or scholar. It will contain mistakes; compare with the source. Ge'ez text: Beta maṣāḥǝft (Universität Hamburg), CC BY-SA 4.0. Translation: CC BY-SA 4.0.`,
      licenseurl: BYSA,
      source: "Beta maṣāḥǝft, https://github.com/BetaMasaheft/Works",
    },
    licenceChoice: "Creative Commons, allow remixing, require share-alike, allow commercial use (CC BY-SA 4.0)",
  });
}

geezPackage({
  dir: "1-meqabyan-en", work: "meqabyan", ai: "ai-meq", geez: "geez-meq", books: ["1mq", "2mq", "3mq"], rows: /^([123]mq|([123] )?Meqabyan)/,
  id: "versesacross-meqabyan-en-ai", title: "1-3 Meqabyan, English: AI translation from Ge'ez", heading: "1-3 Meqabyan", unit: "verses",
  about: "Meqabyan is not the Greek 1-3 Maccabees. These books are Scripture in the canon of the Ethiopian and Eritrean Orthodox\nchurches.",
  works: "works LIT1819Maccab, LIT5840SecondEthioMaccabees and\nLIT5839ThirdEthioMaccabees (\"Text of the EOTC printed Bible\")",
  changes: "\nChanges to the source: in 19 places the digitisation had read a numeral of the text as a verse number; those lines are\njoined again with the numeral restored. A numeral it could not read is shown as \"[…]\".\n",
  subject: ["Meqabyan", "apocrypha"],
});
geezPackage({
  dir: "2-sinodos-en", work: "sinodos", ai: "ai-sin", geez: "geez-sin", books: ["sin-asc", "sin-56", "sin-abt"], rows: /^(sin-|Sinodos)/,
  id: "versesacross-sinodos-en-ai", title: "Sinodos (three parts), English: AI translation from Ge'ez", heading: "Three parts of the Sinodos", unit: "paragraphs",
  about: "The parts are the Canons after the Ascension (72 paragraphs), the 56 Apostolic Canons and the Abṭǝlis (81 canons, the\nfirst of Beta maṣāḥǝft's two recensions): parts that G. Horner's Statutes of the Apostles (1904) does not translate.\nThey are Scripture in the broader canon of the Ethiopian and Eritrean Orthodox churches.",
  works: "works LIT2673CanonsAscension, LIT2670AC56 and\nLIT2677ACABt1",
  changes: "",
  subject: ["Sinodos", "church canons"],
});

// ── 3 and 4. Galilee + Qalementos; Popol Vuh (CC0 translations) ──
const cc0 = (src: string) => `Licence: this translation is CC0 1.0 (${CC0}). Credit to Verses Across is appreciated, not required. Made from ${src}.`;
const ai = (from: string, when: string, checked: string) => `AI translation. Translated from ${from} into English by Claude, an AI made by Anthropic, for Verses Across (${when}). ${checked} Not checked by a human translator or scholar. It will contain mistakes; compare with the source.`;
const pd = "Licence: public domain in the US (source text; not our work, no rights claimed).";

const WAIVE = "CC0 waives only our rights; where the French source is still protected (for example Grébaut, d. 1955), the English may not be free there.";

build({
  dir: "3-galilee-qalementos-en",
  parts: [
    { work: "galilee", version: "ai-gal", books: ["gal"], base: "en-ai-translation", label: ai("the French of Louis Guerrier (1913)", "December 2026", "Checked a second time by AI against the French (a lighter check)."), licence: cc0("Louis Guerrier's French (1913, public domain in the US)") },
    { work: "qalementos", version: "ai-qal", books: ["qal-1", "qal-2", "qal-3"], base: "en-ai-translation", label: ai("the French of Sylvain Grébaut (1911-1928)", "December 2026", "Checked a second time by AI, verse by verse, against the French."), licence: cc0("Sylvain Grébaut's French (1911-1928, public domain in the US)") },
    { work: "galilee", version: "guerrier-gal", books: ["gal"], base: "fr-source", label: "Source text: Louis Guerrier's French (with S. Grébaut), 1913, recovered from OCR.", licence: pd },
    { work: "qalementos", version: "grebaut-qal", books: ["qal-1", "qal-2", "qal-3"], base: "fr-source", label: "Source text: Sylvain Grébaut's French (with A. Roman from 1927), 1911-1928, recovered from OCR.", licence: pd },
  ],
  extra: (files) => {
    corrections(files, "corrections-second-pass-qalementos.md", read("docs/ethiopian-clement-second-pass.md"));
    corrections(files, "corrections-second-pass-galilee.md", secondPass("The Galilee discourse", /^galilee/i));
  },
  readme: ([gal, qal]) => `
# The Galilee discourse and the Ethiopic Clement (books 1-3): AI translations into English

**These are AI translations.** They were made by Claude, an AI made by Anthropic, for Verses Across (${SITE}),
December 2026. No human translator or scholar has checked them. Both are translations of a translation.

## What is here
| Text | English | Translated from | Second check |
|---|---|---|---|
| The Testament in Galilee, ch. 1-11 (\`gal\`) | ${gal} verses (long paragraphs) | Guerrier's French of the Ethiopic | by AI, lighter |
| Qalēmentos books 1-3 of 7 (\`qal-1\` to \`qal-3\`) | ${qal} paragraphs | Grébaut's French of the Ethiopic | by AI, every verse |

\`en-ai-translation-*\` is the English; \`fr-source-*\` is the French it was made from. The \`corrections-second-pass-*\`
files are our working record of the checks (they name files in our code).

## Sources (on the Internet Archive)
- L. Guerrier (with S. Grébaut), Le Testament en Galilée de Notre-Seigneur Jésus-Christ, Patrologia Orientalis IX, 3
  (Paris: Firmin-Didot, 1913). Scan \`patrologiaorient09pariuoft\`.
- S. Grébaut, "Littérature éthiopienne pseudo-clémentine. III. Traduction du Qalêmentos", Revue de l'Orient Chrétien
  16-22 (1911-1921) and 26 (1927-1928, with A. Roman). Eight volumes; the first is scan \`revuedelorientch161911pari\`
  (the other scan ids were not recorded).

## How the source texts were prepared
Put back together from archive.org's OCR text, footnotes, folio references and running heads left out, OCR slips mended
and accents restored. "[…]" is unreadable; "[?]" marks a word read from damaged OCR. Italics for Scripture quotations
are lost. The French has not been fully proofread by a person, and we have no list of the individual OCR corrections.

## Licence
The English is CC0 1.0; the French is public domain in the US. ${WAIVE}

## Known limits
- Qalēmentos: only books 1-3; book 3 stops at chapter 10, where the published instalments we have end. One page of the
  1912 instalment (the start of book 2) is missing from the scan.
- Galilee: chapters 1-11 only.
- Corrections are welcome through the feedback form at ${SITE}.
`,
  licence: `
English translations (files starting en-ai-translation-): CC0 1.0 Universal
${CC0}
${WAIVE}
We ask, but do not require, that you keep the label "AI translation" and credit Verses Across.

French source texts (files starting fr-source-): public domain in the US. They are not our work and we claim no rights in
them. Status in other countries has not been checked; check your own country.

The corrections records are CC0 1.0, as to our rights.
`,
  meta: {
    identifier: "versesacross-galilee-qalementos-en-ai",
    mediatype: "texts",
    collection: "opensource",
    title: "Testament in Galilee and Qalēmentos 1-3: AI translations into English",
    creator: "Verses Across (AI translation by Claude)",
    date: "2026-12",
    language: ["eng", "fre"],
    languageName: "English",
    subject: ["AI translation", "Testament in Galilee", "Qalementos", "Ethiopic Clement", "apocrypha", "Ethiopian Orthodox"],
    description: `AI translations (by Claude, an AI made by Anthropic) into English of the Testament in Galilee chapters 1-11 (from L. Guerrier's French) and the Ethiopic Clement books 1-3 (from S. Grébaut's French), with the French. Not checked by a human translator or scholar. They will contain mistakes; compare with the sources. Translations CC0 1.0; French source texts public domain in the US. ${WAIVE}`,
    licenseurl: CC0,
    source: "archive.org: patrologiaorient09pariuoft, revuedelorientch161911pari",
  },
  licenceChoice: "CC0 1.0 Universal (Public Domain Dedication)",
});

build({
  dir: "4-popolvuh-en",
  parts: [
    { work: "popol-vuh-full", version: "ai-popol", books: ["popol-vuh-full"], base: "en-ai-translation", label: ai("the Spanish of Francisco Ximénez (printed 1857)", "November 2026", "No second check is recorded."), licence: cc0("Francisco Ximénez's Spanish (ed. Scherzer, 1857, public domain in the US)") },
    { work: "popol-vuh-full", version: "ximenez", books: ["popol-vuh-full"], base: "es-source", label: "Source text: Francisco Ximénez, Las historias del origen de los indios, ed. C. Scherzer (Vienna, 1857), from OCR, corrected.", licence: pd },
  ],
  readme: ([pop]) => `
# The Popol Vuh: AI translation into English from Ximénez's Spanish

**This is an AI translation.** It was made by Claude, an AI made by Anthropic, for Verses Across (${SITE}),
November 2026. No human translator or scholar has checked it, and **no second check of it is recorded**. It is a
translation of a translation: Ximénez's own reading of the K'iche' is inside it.

## What is here
- \`en-ai-translation-*\`: English, ${pop} verses, as .txt and .json.
- \`es-source-*\`: the Spanish it was made from, with the same numbering.

## Source
F. Ximénez, Las historias del origen de los indios de esta provincia de Guatemala, ed. C. Scherzer (Vienna, 1857).
Internet Archive scan \`lashistoriasdelo00sche\`. OCR corrected, Scherzer's notes left out, chapters as in Brasseur de
Bourbourg (1861). The Spanish has not been fully proofread by a person, and we have no list of the OCR corrections.

## Known limits
- Corrections are welcome through the feedback form at ${SITE}.
`,
  licence: `
English translation (files starting en-ai-translation-): CC0 1.0 Universal
${CC0}
CC0 waives only our rights. We ask, but do not require, that you keep the label "AI translation" and credit Verses Across.

Spanish source text (files starting es-source-): public domain in the US. It is not our work and we claim no rights in it.
`,
  meta: {
    identifier: "versesacross-popolvuh-en-ai",
    mediatype: "texts",
    collection: "opensource",
    title: "Popol Vuh: AI translation into English from Ximénez's Spanish",
    creator: "Verses Across (AI translation by Claude)",
    date: "2026-11",
    language: ["eng", "spa"],
    languageName: "English",
    subject: ["AI translation", "Popol Vuh", "K'iche' Maya", "Ximénez"],
    description: "AI translation (by Claude, an AI made by Anthropic) of the Popol Vuh into English from Francisco Ximénez's Spanish (ed. Scherzer, 1857), with the Spanish. Not checked by a human translator or scholar, and no second check is recorded. It will contain mistakes; compare with the source. Translation CC0 1.0; Spanish source text public domain in the US.",
    licenseurl: CC0,
    source: "archive.org: lashistoriasdelo00sche",
  },
  licenceChoice: "CC0 1.0 Universal (Public Domain Dedication)",
});

// ── 3. Charles Pseudepigrapha, corrected e-text ──
const CHARLES = "pss asm treu tsim tlev tjud tiss tzeb tdan tnap tgad tash tjos tben 2bar 3bar aristeas".split(" ");
const raw = (file: string, name: string) => {
  const m = new RegExp(`const ${name} = String\\.raw\`([\\s\\S]*?)\`;`).exec(read(file));
  if (!m) throw new Error(`no ${name} in ${file}`);
  return m[1].replace(/^\n/, "");
};

build({
  dir: "5-charles-pseudepigrapha-1913",
  parts: [{ work: "ot-pseudepigrapha", version: "charles-apot", books: CHARLES, base: "charles-1913", label: "From The Apocrypha and Pseudepigrapha of the Old Testament in English, ed. R. H. Charles, vol. 2 (Oxford: Clarendon Press, 1913). Corrected OCR text prepared for Verses Across by an AI (Claude); no human proofreading. Introductions and footnotes left out. Where it differs from the scan, the scan is right.", licence: "Public domain in the United States (published 1913); check your own country. No rights claimed by Verses Across." }],
  extra: (files) => {
    const head = `# Corrections made to the machine-read (OCR) text, after reading the page images.
# These fix the OCR, not Charles: the printed book's own slips are kept.
# Rows are "place|OCR text|corrected text". "=" means replace the whole verse or line; DEL, HEAD and JOIN mean drop
# the line, treat it as a heading, or join it to the next; "~" gives only the print's words. "\\n" is a line break.
# Changes made automatically (by a vote between OCR readings) are not listed, so this is not every change.
`;
    const out = (n: string, t: string) => corrections(files, `ocr-corrections-${n}.txt`, head + "\n" + t.trimEnd());
    out("psalms-of-solomon", raw("scripts/import-gap-11.ts", "PSALMS_READ"));
    out("assumption-of-moses", raw("scripts/import-gap-11.ts", "ASM_READ"));
    out("2-and-3-baruch", raw("scripts/import-gap-14.ts", "FIXES"));
    out("aristeas", raw("scripts/import-gap-15.ts", "READ"));
    for (const b of CHARLES) if (list("scripts/data/gap-13").includes(`${b}.read`)) out(b, read(`scripts/data/gap-13/${b}.read`));
    writeFileSync(path.join(files, "print-daggers.json"), read("scripts/data/charles-daggers.json"));
  },
  readme: ([n]) => `
# Old Testament Pseudepigrapha from R. H. Charles, vol. 2 (1913): corrected e-text

Seventeen books, ${n} verses, as .txt and .json: the Psalms of Solomon (tr. G. Buchanan Gray), the Assumption of Moses,
the Testaments of the Twelve Patriarchs and 2 Baruch (tr. R. H. Charles), 3 Baruch (tr. H. M. Hughes) and the Letter of
Aristeas (tr. Herbert T. Andrews).

## Source
The Apocrypha and Pseudepigrapha of the Old Testament in English, ed. R. H. Charles, vol. 2 (Oxford: Clarendon Press,
1913). Internet Archive scans \`apocryphapseudep0002rhch_w1w3\` (base) and \`apocryphapseudep02charuoft\` (second copy of
the same printing).

## How it was made and proofread
The work was done by an AI (Claude) with scripts, for Verses Across (${SITE}); no human has proofread it.
- Base text: Windows' OCR of the page images, settled against archive.org's OCR of the same scan and of the second copy.
- Psalms of Solomon and Assumption of Moses: every line read against the page images, doubtful stops and brackets at
  500 dpi in both scans. A sample of about 70 verses (~1,700 words) then found 1 defect; it and its class were fixed.
- The other books: every page read against the page images, then a second, independent read of each book.

"Read" here means read by the AI from the images. Errors will remain.

## What is left out or changed
- Introductions, footnotes, appendices and italics.
- Daggers (corrupt words) and thick type (emended words) are not shown; the words are kept. \`print-daggers.json\` and the
  chapter notes say where daggers stood.
- Gray's second, bracketed verse numbering in the Psalms of Solomon.
- 2 Baruch 12-14 gives the Syriac translation only, not the Greek fragments printed beside it.
- 3 Baruch's three prologue verses are numbered 0a-0c here (our numbering).
- A broken letter is read as the letter intended; a whole wrong letter or mark is kept. Printer's slips kept include
  "spct" (Aristeas 91), "literature. but" (Aristeas 121) and "An in the heaven" (Testament of Levi 3:8).

## Reading the text
The print's round, square and angle brackets and points of omission are kept. In the Testaments, half brackets ⌈ ⌉ mark
words the Armenian version leaves out, and parallel readings printed side by side are given as separate paragraphs,
left to right. Chapter headings and chapter notes come with the text; some notes are ours, describing the print.

## Corrections
The \`ocr-corrections-*.txt\` files are the fix tables the AI wrote after reading the page images. They do not list what the vote
between OCR readings changed automatically. The Testaments of Simeon to Benjamin and Reuben each have their own file.
`,
  licence: `
The translations are public domain in the United States: published 1913. R. H. Charles died in 1931 and G. Buchanan Gray
in 1922. The dates of H. M. Hughes and Herbert T. Andrews have not been checked by us, so their two books (3 Baruch and
the Letter of Aristeas) may still be protected in some countries. Check your own country.

Verses Across claims no rights in the text, the corrections or the file arrangement. No Creative Commons licence is
attached on purpose: there is nothing of ours to license in the text.
`,
  meta: {
    identifier: "versesacross-charles-pseudepigrapha-1913",
    mediatype: "texts",
    collection: "opensource",
    title: "Old Testament Pseudepigrapha from R. H. Charles, vol. 2 (1913): 17 books, corrected e-text",
    creator: "R. H. Charles (ed. and tr.); G. Buchanan Gray; H. M. Hughes; Herbert T. Andrews",
    date: "1913",
    language: ["eng"],
    languageName: "English",
    subject: ["Pseudepigrapha", "Testaments of the Twelve Patriarchs", "2 Baruch", "3 Baruch", "Letter of Aristeas", "Psalms of Solomon", "Assumption of Moses", "public domain"],
    description: "Corrected plain-text and JSON e-text of 17 books from The Apocrypha and Pseudepigrapha of the Old Testament in English, ed. R. H. Charles, vol. 2 (Oxford: Clarendon Press, 1913). Prepared for Verses Across from archive.org scans apocryphapseudep0002rhch_w1w3 and apocryphapseudep02charuoft by OCR, scripts and AI proofreading against the page images; no human proofreading. Introductions and footnotes left out. Public domain in the US; check your own country. No rights claimed. Where it differs from the scan, the scan is right.",
    rights: "Public domain in the United States (published 1913). No rights claimed by Verses Across.",
    source: "https://archive.org/details/apocryphapseudep0002rhch_w1w3",
  },
  licenceChoice: "leave it unset (none); the rights statement is in the description and LICENSE.txt",
});

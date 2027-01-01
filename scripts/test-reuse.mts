/**
 * "Reuse this text" (src/lib/reuse.ts, src/lib/reuse-export.ts, src/app/api/reuse): run with npx tsx scripts/test-reuse.mts
 *
 *  - which versions offer a copy: exactly the ones whose licence lets us pass copies on (the deny list is written out
 *    here, so a new non-commercial or verbatim-only text can't slip into the downloads unnoticed), and a credit for
 *    every one: publisher first, required notices, CC licence links, the change note inside CC credits, name rules
 *  - every public-domain version whose notes name a country limit or doubt gets terms that say where (scan + list)
 *  - data/reuse-errata.json is what scripts/build-reuse-errata.mts makes from docs/errata today
 *  - round trips against the source files in data/texts: the USFM zip (unzipped and read back: every verse's number,
 *    range, own number and words), the plain text and the JSON, for a whole Bible, an RTL Bible with its own verse
 *    numbers, a Bible mapped from Vulgate numbering, one with many merged verses, two partial ones (one an AI gap
 *    filler) and, for text and JSON, works with rubrics, line breaks and a chapter head
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { unzipSync, strFromU8 } from "fflate";
import { booksOfWork, catalog, getVersion } from "../src/lib/catalog";
import { reuseOf, licenceUrl, errataOf, NAME_RULE, PD_WHERE, requiredNotice, unversionedCC, usOnly } from "../src/lib/reuse";
import { jsonBook, jsonHead, JSON_TAIL, textBook, textHeader, usfmBook, usfmCode, usfmFileName, usfmUnsafe, zipEnd, zipEntry, type ExportBook, type ExportMeta, type PackedBook, type PackedVerse, type ZipRecord } from "../src/lib/reuse-export";
import { buildReuseErrata } from "./build-reuse-errata.mjs";
import { cleanupsOf } from "./import-ebible";
import { asPublishedNote } from "../src/lib/as-published";
import type { Version } from "../src/lib/schema";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
let passed = 0;
let failed = 0;
function ok(cond: unknown, name: string) {
  if (cond) passed++;
  else {
    failed++;
    console.log(`FAIL ${name}`);
  }
}

/* ---- which versions offer a copy ---- */
const DENIED = [
  "bahai-aqdas", "bahai-hw", "cortes", "davidson", "hadith-en-ai", "khalsa", "midrash-he", "ron-1924", "tanzil", "touger",
  // shown as published (CC BY-NC-ND 4.0; docs/shown-as-published.md)
  "agr-wbt", "aze-ibt", "cac-sbg", "gub-wbt", "gun-wbt", "hmo-bspng", "ksd-bspng", "meu-bspng", "nch-wbt", "nhw-wbt", "som-sim",
  // wave 2 (CC BY-NC-ND 4.0 and CC BY-ND 4.0)
  "agu-wbt", "bps-wbt", "bvr-wbt", "caa-ebti", "cbu-wbt", "emp-wbt", "kew-bspng", "kyc-bspng", "kyg-wbt", "lex-wbt", "rug-wbt", "shp-wbt", "tdt-beh", "tgo-wbt", "udu-sim",
  // wave 3 (CC BY-NC-ND 4.0 and CC BY-ND 4.0)
  "bgs-wbt", "bmu-bspng", "bzd-wbt", "cbi-wbt", "ded-wbt", "gum-wbt", "iou-wbt", "ksr-bspng", "kwf-wbt", "mmx-wbt", "mna-bspng", "tfr-wbt", "wal-sim", "xsi-wbt", "yut-wbt",
  // wave 4 (CC BY-NC-ND 4.0)
  "ata-bspng", "cbr-wbt", "con-wbt", "emi-wbt", "kgf-gbt", "lbk-wbt", "mbs-wbt", "pjt-bsa", "qvs-wbt", "spp-wbt", "usa-wbt", "wim-wbt", "wos-wbt", "zar-wbt",
  // wave 5 (CC BY-NC-ND 4.0 and CC BY-ND 4.0)
  "aaz-ubb", "att-wbt", "cle-wbt", "heg-ubb", "huv-wbt", "ikw-nbtt", "iws-wbt", "llg-ubb", "nfa-ubb", "nhi-wbt", "ttc-wbt", "txq-ubb", "wmw-wbt", "yva-wbt", "ziw-twftw",
  // wave 6 (CC BY-NC-ND 4.0 and CC BY-ND 4.0)
  "agm-wbt", "amr-wbt", "apr-wbt", "arl-wbt", "atb-wbt", "auc-wbt", "bef-wbt", "bkd-wbt", "boa-wbt", "bvd-wbt", "cap-wbt", "cav-wbt", "cax-wbt", "cbk-wbt", "cgc-wbt",
  // wave 7 (CC BY-NC-ND 4.0 and CC BY-ND 4.0)
  "aau-wbt", "amm-wbt", "amp-wbt", "amu-wbt", "aom-wbt", "apb-wbt", "atd-wbt", "avt-wbt", "azg-wbt", "azz-wbt", "bao-wbt", "bon-bspng", "bpr-wbt", "bsn-wbt", "bzj-wbt",
  // wave 8 (CC BY-NC-ND 4.0)
  "cao-wbt", "cbc-wbt", "cbv-wbt", "cco-wbt", "chd-wbt", "chf-wbt", "chq-wbt", "chz-wbt", "cjo-wbt", "clu-wbt", "cnl-wbt", "cof-wbt", "cot-wbt", "cpb-wbt", "cpc-wbt",
  // wave 9 (CC BY-NC-ND 4.0 and CC BY-ND 4.0)
  "cpu-wbt", "cta-wbt", "cuc-wbt", "cut-wbt", "cux-wbt", "dgz-wbt", "eri-wbt", "ese-wbt", "fai-bspng", "far-wbt", "for-biblica", "geb-pbt", "guh-wbt", "gui-wbt", "hix-wbt",
  // wave 10 (CC BY-NC-ND 4.0)
  "cub-wbt", "hop-wbt", "hto-wbt", "huu-wbt", "imo-bl", "jac-wbt", "jiv-wbt", "kaq-wbt", "kbh-wbt", "kbm-wbt", "kgk-wbt", "kjs-wbt", "kmo-wbt", "kpx-wbt", "ksj-wbt",
  // wave 11 (CC BY-NC-ND 4.0)
  "kwd-wbt", "kyz-wbt", "lac-wbt", "maj-wbt", "maq-wbt", "mau-wbt", "maz-wbt", "mcb-wbt", "mcd-wbt", "mcf-wbt", "mib-wbt", "mie-wbt", "mig-wbt", "mil-wbt", "mir-wbt",
  // wave 12 (CC BY-NC-ND 4.0; ngp-twftw CC BY-ND 4.0)
  "mks-wbt", "mpm-wbt", "msb-wbt", "msk-wbt", "mto-wbt", "mxp-wbt", "mxq-wbt", "myy-wbt", "ncj-wbt", "ngp-twftw", "ngu-wbt", "not-wbt", "npl-wbt", "ntp-wbt", "nvm-wbt",
  // wave 13 (CC BY-NC-ND 4.0; ppo-wbt CC BY-ND 4.0)
  "mcr-wbt", "miz-wbt", "nsn-wbt", "nwi-wbt", "otm-wbt", "otn-wbt", "pad-wbt", "pio-wbt", "poi-wbt", "ppo-wbt", "ncl-wbt", "poe-wbt", "qul-wbt", "qxh-wbt", "sab-wbt",
  // wave 14 (CC BY-NC-ND 4.0)
  "sey-wbt", "snn-wbt", "sri-wbt", "srn-wbt", "stp-wbt", "taj-wbt", "tav-wbt", "tca-wbt", "tee-wbt", "tim-wbt", "tiy-wbt", "tku-wbt", "toj-wbt", "too-wbt", "top-wbt",
].sort();
const denied = catalog.versions.filter((v) => !reuseOf(v).ok).map((v) => v.id).sort();
ok(JSON.stringify(denied) === JSON.stringify(DENIED), `denied list: ${denied.join(", ")}`);

/*
 * Shown as published (docs/shown-as-published.md): a text under a non-commercial or no-changes licence is never offered,
 * whatever else is true of it; each one carries the "asPublished" flag, the importer has no cleanup for it, and its
 * reader note and reuse page say why and point to the source.
 */
const NC_OR_ND = /\bNC\b|\bND\b|non-?commercial|NoDerivatives|No Derivatives|no changes|verbatim/i;
for (const v of catalog.versions)
  if (NC_OR_ND.test(v.license) || v.asPublished) ok(!reuseOf(v).ok, `${v.id}: non-commercial / no-changes licence never offered`);
const SHOWN = catalog.versions.filter((v) => v.asPublished);
for (const v of SHOWN) {
  const r = reuseOf(v);
  ok(!r.ok && r.why.includes(new URL(v.sourceUrl).host.replace(/^www\./, "")) && r.why.includes(v.license), `${v.id}: shown as published, its reason names the licence and the source`);
  ok(/\bBY-NC-ND\b|\bBY-ND\b|\bBY-NC\b/.test(v.license), `${v.id}: shown as published under a CC NC/ND licence (${v.license})`);
  ok(cleanupsOf(v.id, v.import).length === 0, `${v.id}: the importer has no cleanup for a text shown as published (${cleanupsOf(v.id, v.import).join(", ")})`);
  ok(!!asPublishedNote(v) && /words and punctuation are as .* without our usual fixes.*left out.*own numbers shown/.test(asPublishedNote(v)!), `${v.id}: reader note`);
  ok(!catalog.versions.some((x) => x.fillsGap?.of === v.id), `${v.id}: no AI gap filler in its column`);
  // CC 4.0 section 3(a)(1): the copyright notice, the licence with a link to it, and a link to the source
  ok(!!v.attribution && /copyright ©/i.test(v.attribution) && v.attribution.includes(licenceUrl(v.license) ?? "(no licence link)") && /https:\/\/ebible\.org\/[^/]+\/copr\.htm/.test(v.attribution), `${v.id}: credit has the copyright line, the licence link and the copyright page`);
}
console.log(`  shown as published: ${SHOWN.length} versions`);
// controls: the gates must be able to fail
{
  const kjvV = getVersion("kjv")!;
  const fake = (o: Partial<Version>) => ({ ...kjvV, ...o }) as Version;
  ok(!reuseOf(fake({ asPublished: "nc-nd", license: "CC BY-NC-ND 4.0" })).ok, "control: a flagged NC-ND text is not offered");
  ok(!reuseOf(fake({ license: "CC BY-ND 4.0" })).ok, "control: an unflagged BY-ND text is not offered");
  ok(!reuseOf(fake({ license: "CC BY-NC 4.0" })).ok, "control: a BY-NC text is not offered");
  ok(!reuseOf(fake({ asPublished: "nd", license: "Public Domain" })).ok, "control: the flag alone denies");
  ok(reuseOf(kjvV).ok && asPublishedNote(kjvV) === null, "control: the KJV is offered, with no as-published note");
  ok(cleanupsOf("ceb-biblica").length > 0 && cleanupsOf("mya-judson").length >= 3, "control: cleanupsOf finds FIXES, SOURCE_CLEAN, RENUMBER, patches");
  ok(cleanupsOf("kjv", { stripBrackets: true }).includes("stripBrackets"), "control: cleanupsOf finds stripBrackets");
  // the importer itself refuses: its guard is in main, before anything is read
  const src = readFileSync(join(ROOT, "scripts", "import-ebible.ts"), "utf8");
  ok(/if \(version\.asPublished\) \{\s*const found = cleanupsOf\(version\.id, imp\);\s*if \(found\.length\) throw/.test(src), "importer: refuses cleanups for a text shown as published");
  // the other ways a text could leave the site changed or for money: each has its guard
  const has = (f: string, re: RegExp) => re.test(readFileSync(join(ROOT, f), "utf8"));
  ok(has("scripts/tts/generate.py", /asPublished[\s\S]{0,200}raise SystemExit/), "guard: no rendered audio for a text shown as published");
  ok(has("scripts/make-shorts.mjs", /meta\?\.asPublished \|\| NC_ND\.test/), "guard: make-shorts refuses NC/ND texts");
  ok(has("scripts/check-votd-social.mts", /meta\.asPublished \|\|/), "guard: VOTD social rows refuse NC/ND texts");
  ok(has("src/lib/helper/server-tools.ts", /asPublished \? " \[shown as published: quote exactly/), "guard: get_passage marks texts shown as published");
  ok(has("src/lib/helper/prompt.ts", /"shown as published"[^\n]*never reword, paraphrase/), "guard: the helper's prompt says quote exactly or not at all");
  ok(has("src/lib/ai-share.ts", /quotesShownAsPublished/), "guard: AI shares leave out answers quoting them");
}

/**
 * Words in a public-domain version's licence, note or credit that may limit it to some countries or cast doubt on it.
 * Every hit must be sorted: in PD_WHERE, limited to the US by its licence line or source (usOnly), held, or listed
 * here as read and found to be no limit (with why).
 */
const CAVEAT_CASED = /\b(US|U\.S\.|UK)\b/;
const CAVEAT_WORDS = /\b(United States|United Kingdom|outside|Myanmar|Australia|Canada|not been confirmed|unconfirmed|not confirmed|legal clearance|less certain|elsewhere|other countries)\b/i;
const CAVEAT = { test: (s: string) => CAVEAT_CASED.test(s) || CAVEAT_WORDS.test(s), source: `${CAVEAT_CASED.source}|${CAVEAT_WORDS.source}` };
const NO_LIMIT: Record<string, string> = {
  "dif-reuther": "\"a language of Australia\": where the language is spoken",
  "ulk-1902": "\"Murray Island, Australia\": where the language is spoken",
  "bla-1890": "\"a language of Canada\": where the language is spoken; the source says public domain",
  "bea-1886": "\"a language of Canada\": where the language is spoken; the source says public domain",
  matthews: "\"a US Army surgeon\": who recorded it",
  horner: "\"outside every church's canon\": canon status",
  "james-ant": "\"outside the New Testament\": canon status",
};
const sorted = new Set<string>();
for (const v of catalog.versions) {
  const r = reuseOf(v);
  if (!r.ok || r.kind !== "pd") continue;
  const words = `${v.license} | ${v.licenseNote ?? ""} | ${v.attribution ?? ""}`;
  const limited = !!PD_WHERE[v.id] || usOnly(v);
  if (limited) ok(/Check the law where you are/.test(r.terms) && !/No permission needed: use it for anything/.test(r.terms), `${v.id}: country-limited public domain says so`);
  if (CAVEAT.test(words)) {
    sorted.add(v.id);
    ok(limited || !!NO_LIMIT[v.id], `${v.id}: a country limit or doubt in its notes ("${words.match(new RegExp(`.{0,40}${CAVEAT.source}.{0,40}`, "i"))?.[0]}") is sorted`);
  }
}
for (const id of Object.keys(NO_LIMIT)) ok(sorted.has(id), `NO_LIMIT ${id} still matches (else drop it)`);
for (const id of Object.keys(PD_WHERE)) ok(reuseOf(getVersion(id)!).ok, `PD_WHERE ${id} is offered (with its limit)`);
for (const id of ["ron-1924", "cek-2019", "wro-1943", "jps1917", "yehoyesh", "kjv", "bbe"]) {
  const r = reuseOf(getVersion(id)!);
  ok(!r.ok || /Check the law where you are/.test(r.terms), `${id}: never "use it for anything"`);
}

for (const v of catalog.versions) {
  const r = reuseOf(v);
  if (!r.ok) {
    ok(r.why.length > 20 && !/scripture/i.test(r.why), `${v.id}: a plain reason, never "scripture"`);
    continue;
  }
  ok(r.credit.startsWith((v.attribution ?? v.name).trim().replace(/[.\s]+$/, "")), `${v.id}: the publisher's credit comes first`);
  ok(r.credit.includes(v.sourceUrl), `${v.id}: credit names the source`);
  ok(/\bNC\b|non-commercial/i.test(v.license) === false, `${v.id}: nothing non-commercial offered`);
  ok(!/no changes|verbatim/i.test(`${v.license} ${v.licenseNote ?? ""}`), `${v.id}: nothing verbatim-only offered`);
  if (r.kind !== "pd") {
    ok(!!r.licenceUrl && r.credit.includes(r.licenceUrl), `${v.id}: CC credit carries a licence link`);
    ok(/CC BY(-SA)?/i.test(r.credit), `${v.id}: CC credit names the licence`);
    if (unversionedCC(v.license)) ok(/doesn’t say which version/.test(r.terms), `${v.id}: unversioned CC licence said so`);
    // CC BY / BY-SA: the change note is in the credit itself (our AI translations: ours, nothing of anyone else's changed)
    if (v.kind !== "ai") ok(/Changed: cleaned up by Verses Across \(https:\/\/[^)]+\); the licensor does not endorse these changes\.$/.test(r.credit), `${v.id}: change note in the credit`);
    ok(r.ours === null, `${v.id}: no "optional" line for a CC text`);
  } else ok((r.ours === null) === (v.kind === "ai" || !!NAME_RULE[v.id]), `${v.id}: optional cleanup line only for public-domain texts we cleaned`);
  const notice = /(notice: “|asks for: “)/.test(v.licenseNote ?? "");
  ok(notice === !!requiredNotice(v) && (!notice || r.credit.includes(requiredNotice(v)!)), `${v.id}: the publisher's required notice is in the credit`);
  if (NAME_RULE[v.id]) ok(r.terms.includes(NAME_RULE[v.id]), `${v.id}: name rule in the terms`);
  ok(r.formats.includes("usfm") === (v.work === "bible"), `${v.id}: USFM for Bibles only`);
}
ok(catalog.versions.filter((v) => requiredNotice(v)).length === 31, `31 versions carry a required notice (got ${catalog.versions.filter((v) => requiredNotice(v)).length})`);
for (const v of catalog.versions.filter((x) => /transcription CC BY-SA 4\.0/.test(x.license))) {
  const r = reuseOf(v);
  ok(r.ok && r.kind === "sa" && r.credit.includes("CC BY-SA 4.0") && r.credit.includes("https://creativecommons.org/licenses/by-sa/4.0/"), `${v.id}: transcription keeps BY-SA name and link`);
}
ok(licenceUrl("CC BY-SA 4.0") === "https://creativecommons.org/licenses/by-sa/4.0/", "licence link: BY-SA 4.0");
ok(licenceUrl("CC BY 3.0") === "https://creativecommons.org/licenses/by/3.0/", "licence link: BY 3.0");
ok(licenceUrl("CC BY") === "https://creativecommons.org/licenses/", "licence link: unversioned CC BY goes to the list");
ok(licenceUrl("Public Domain") === null, "licence link: none for public domain");
ok(licenceUrl("CC BY-NC-ND 4.0") === "https://creativecommons.org/licenses/by-nc-nd/4.0/", "licence link: BY-NC-ND 4.0");
ok(licenceUrl("CC BY-ND 4.0") === "https://creativecommons.org/licenses/by-nd/4.0/", "licence link: BY-ND 4.0");
const kjv = reuseOf(getVersion("kjv")!);
ok(kjv.ok && kjv.kind === "pd" && /United Kingdom/.test(kjv.terms), "KJV: public domain outside the UK");
const web = reuseOf(getVersion("web")!);
ok(web.ok && /trademark/.test(web.terms) && web.ours === null, "WEB: the name rule, and no cleanup line");
// the largest number of books in one version: one static-file read each (the route's subrequests)
{
  const idx = JSON.parse(readFileSync(join(ROOT, "public", "offline", "index.json"), "utf8")) as { texts: Record<string, { books?: Record<string, number> }> };
  const most = Object.entries(idx.texts).map(([k, e]) => [k, Object.keys(e.books ?? {}).length] as const).sort((a, b) => b[1] - a[1])[0];
  const kjvBooks = Object.keys(idx.texts["bible/kjv"]?.books ?? {}).length;
  console.log(`  subrequests: KJV ${kjvBooks} book reads; most books in one version: ${most[0]} (${most[1]})`);
}

/* ---- the errata index is current ---- */
const errataFile = JSON.parse(readFileSync(join(ROOT, "data", "reuse-errata.json"), "utf8"));
ok(JSON.stringify(errataFile) === JSON.stringify(buildReuseErrata()), "data/reuse-errata.json is current (run npx tsx scripts/build-reuse-errata.mts)");
ok(errataOf("dhn-twftw")?.scope === "version", "errata: Dhanki is named in the eBible log");
ok(errataOf("kjv") === null, "errata: none listed for the KJV");

/* ---- round trips ---- */

/** A version's books as the site packs them (scripts/pack-texts.ts), from data/texts. */
function packed(work: string, version: string): ExportBook[] {
  const dir = join(ROOT, "data", "texts", work, version);
  const have = readdirSync(dir).filter((b) => statSync(join(dir, b)).isDirectory());
  const order = booksOfWork(work);
  const ids = [...order.filter((b) => have.includes(b.id)).map((b) => b.id), ...have.filter((b) => !order.some((o) => o.id === b)).sort()];
  return ids.map((id) => {
    const chapters: PackedBook["chapters"] = {};
    for (const f of readdirSync(join(dir, id)).filter((f) => /^\d+\.json$/.test(f))) {
      const c = JSON.parse(readFileSync(join(dir, id, f), "utf8"));
      chapters[String(c.chapter)] = { verses: c.verses, ...(c.note ? { note: c.note } : {}), ...(c.title ? { title: c.title } : {}), ...(c.head ? { head: c.head } : {}) };
    }
    return { id, name: order.find((b) => b.id === id)?.name ?? id, data: { work, version, book: id, chapters } };
  });
}

function metaFor(id: string): ExportMeta {
  const v = getVersion(id)!;
  const r = reuseOf(v);
  if (!r.ok) throw new Error(`${id} not offered`);
  return { version: v, credit: r.credit, ours: r.ours, site: "Verses Across", url: `https://versesacross.com/read/${v.work}` };
}

type Cell = { v: string; t: string; to?: string; n?: string };
/** The verses we expect back: every cell with words (continuation slots hold none), `to` only within a chapter. */
const expected = (b: ExportBook) =>
  Object.keys(b.data.chapters)
    .map(Number)
    .sort((x, y) => x - y)
    .flatMap((c) =>
      b.data.chapters[String(c)].verses
        .filter((x: PackedVerse) => !x.cont)
        .map((x) => {
          const n = x.n ?? (x.to?.includes(":") ? `${c}:${x.v}-${x.to}` : undefined);
          return { key: `${c}:${x.v}`, t: x.t, to: x.to, ...(x.to && !x.to.includes(":") ? { usfmTo: x.to } : {}), ...(n ? { n } : {}) };
        }),
    );

/** Read a USFM book back: \c, \v n[-m] [\vp own\vp*] text, continuation lines (\q2) as line breaks. */
function readUsfm(s: string): { code: string; cells: (Cell & { key: string })[]; rems: string[] } {
  const cells: (Cell & { key: string })[] = [];
  const rems: string[] = [];
  let code = "";
  let c = 0;
  for (const line of s.split("\n")) {
    const id = /^\\id (\S+)/.exec(line);
    if (id) code = id[1];
    const ch = /^\\c (\d+)$/.exec(line);
    if (ch) c = Number(ch[1]);
    const rem = /^\\rem (.*)$/.exec(line);
    if (rem && c) rems.push(rem[1]);
    const v = /^\\v (\d+[a-z]{0,2})(?:-(\d+[a-z]?))? (?:\\vp (.*?)\\vp\* )?(.*)$/.exec(line);
    if (v) cells.push({ key: `${c}:${v[1]}`, v: v[1], t: v[4], ...(v[2] ? { to: v[2] } : {}), ...(v[3] ? { n: v[3] } : {}) });
    else if (line.startsWith("\\q2 ") && cells.length) cells[cells.length - 1].t += `\n${line.slice(4)}`;
  }
  for (const x of cells) x.t = usfmUnsafe(x.t);
  return { code, cells, rems };
}

async function usfmRoundTrip(id: string, label: string) {
  const v = getVersion(id)!;
  const books = packed(v.work, id);
  const meta = metaFor(id);
  const order = booksOfWork(v.work);
  // the zip, as the route builds it
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const recs: ZipRecord[] = [];
  let offset = 0;
  for (const [i, b] of books.entries()) {
    const at = order.findIndex((x) => x.id === b.id);
    const z = await zipEntry(usfmFileName(at >= 0 ? at : 90 + i, b.id), enc.encode(usfmBook(b, meta)), offset);
    recs.push(z.rec);
    offset += z.bytes.length;
    parts.push(z.bytes);
  }
  parts.push(zipEnd(recs, offset));
  const zip = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    zip.set(p, at);
    at += p.length;
  }
  const files = unzipSync(zip);
  const names = Object.keys(files);
  ok(names.length === books.length, `${label}: ${books.length} USFM files in the zip (got ${names.length})`);
  let verses = 0;
  let bad = 0;
  for (const b of books) {
    const name = names.find((n) => n.endsWith(`-${usfmCode(b.id)}.usfm`));
    if (!name) {
      ok(false, `${label}: ${b.id} in the zip`);
      continue;
    }
    const got = readUsfm(strFromU8(files[name]));
    ok(got.code === usfmCode(b.id), `${label} ${b.id}: \\id ${usfmCode(b.id)}`);
    const want = expected(b);
    verses += want.length;
    if (got.cells.length !== want.length) {
      ok(false, `${label} ${b.id}: ${want.length} verses back (got ${got.cells.length})`);
      continue;
    }
    for (let i = 0; i < want.length; i++) {
      const w = want[i];
      const g = got.cells[i];
      if (w.key !== g.key || w.t !== g.t || (w.usfmTo ?? "") !== (g.to ?? "") || (w.n ?? "") !== (g.n ?? "")) {
        if (bad++ < 3) console.log(`  ${label} ${b.id} ${w.key}: want ${JSON.stringify(w)} got ${JSON.stringify(g)}`);
      }
    }
    // a chapter with no verses in this version keeps its reason
    for (const [c, ch] of Object.entries(b.data.chapters)) if (ch.note) ok(got.rems.includes(ch.note.replace(/\s*\n\s*/g, " ")), `${label} ${b.id} ${c}: note kept`);
  }
  ok(bad === 0, `${label}: every verse's number, range, own number and words come back from USFM (${verses} verses, ${bad} off)`);
  return verses;
}

function textRoundTrip(id: string, label: string) {
  const v = getVersion(id)!;
  const books = packed(v.work, id);
  const out = textHeader(metaFor(id)) + books.map((b) => `\n${textBook(b)}`).join("");
  ok(out.startsWith(`${v.name} (${v.abbr})\nLicence: ${v.license}\nCredit: `), `${label}: text starts with the name, licence and credit`);
  // read back: "c:v<TAB>first line", further lines of the same verse start with a tab
  const got: { key: string; to?: string; t: string }[] = [];
  for (const line of out.split("\n")) {
    const m = /^(\d+:\d+[a-z]{0,2})(?:-(\d+(?::\d+)?[a-z]?))?\t(.*)$/.exec(line);
    if (m) got.push({ key: m[1], ...(m[2] ? { to: m[2] } : {}), t: m[3] });
    else if (line.startsWith("\t") && got.length) got[got.length - 1].t += `\n${line.slice(1)}`;
  }
  const want = books.flatMap((b) => expected(b).map((x) => ({ key: x.key, ...(x.to ? { to: x.to } : {}), t: x.t })));
  ok(JSON.stringify(got) === JSON.stringify(want), `${label}: plain text gives back every verse (${want.length})`);
}

function jsonRoundTrip(id: string, label: string) {
  const v = getVersion(id)!;
  const books = packed(v.work, id);
  const s = jsonHead(metaFor(id)) + books.map((b, i) => jsonBook(b, i === 0)).join("") + JSON_TAIL;
  const j = JSON.parse(s) as { format: string; version: { id: string; license: string }; credit: string; books: { book: string; chapters: PackedBook["chapters"] }[] };
  ok(j.format === "verses-across-text/1" && j.version.id === id && j.version.license === v.license && j.credit === metaFor(id).credit, `${label}: JSON head`);
  ok(JSON.stringify(j.books.map((b) => [b.book, b.chapters])) === JSON.stringify(books.map((b) => [b.id, b.data.chapters])), `${label}: JSON books equal the source, rubrics and all`);
}

const USFM_CASES: [string, string][] = [
  ["kjv", "KJV (whole Bible with Apocrypha)"],
  ["hebrew", "Hebrew (RTL, its own verse numbers)"],
  ["vulgate", "Vulgate (mapped from its own numbering, split verses)"],
  ["ceb-biblica", "Cebuano (merged verse cells)"],
  ["dji-wbt", "Djinang (partial, chapters with notes)"],
  ["rvr1909-ai-deut", "RVR 1909 AI Deuterocanon (gap filler, 7 books)"],
];
for (const [id, label] of USFM_CASES) {
  const n = await usfmRoundTrip(id, label);
  textRoundTrip(id, label);
  jsonRoundTrip(id, label);
  console.log(`  ${label}: ${n} verses checked`);
}
for (const [id, label] of [
  ["growse-rcm", "Ramcharitmanas (rubrics, line breaks)"],
  ["hadith-ar", "Hadith, Arabic (RTL)"],
] as const) {
  ok(reuseOf(getVersion(id)!).ok, `${label}: offered`);
  textRoundTrip(id, label);
  jsonRoundTrip(id, label);
}
// the USFM checks must be able to fail: a changed word is caught
{
  const b = packed("bible", "kjv").find((x) => x.id === "jhn")!;
  const s = usfmBook(b, metaFor("kjv")).replace("\\v 16 For God so loved", "\\v 16 For God so liked");
  const got = readUsfm(s).cells.find((c) => c.key === "3:16")!;
  ok(got.t !== b.data.chapters["3"].verses.find((x) => x.v === "16")!.t, "control: a changed word in USFM is caught");
}
// USFM's own signs in the words come back unchanged, and a passage running into the next chapter keeps its span
{
  const t = "a // b ~ c \\ d";
  const b: ExportBook = { id: "gen", name: "Genesis", data: { work: "bible", version: "kjv", book: "gen", chapters: { "1": { verses: [{ v: "1", t, to: "2:3" }] } } } };
  const s = usfmBook(b, metaFor("kjv"));
  const line = s.split("\n").find((l) => l.startsWith("\\v 1 "))!;
  ok(!/\/\/|~/.test(line.replace(/\\vp[^*]*\\vp\*/, "")) && !line.slice(5).includes("\\ d"), "USFM: //, ~ and \\ escaped in the words");
  const back = readUsfm(s).cells[0];
  ok(back.t === t && back.n === "1:1-2:3", `USFM: escaped words and a cross-chapter span come back (${JSON.stringify(back)})`);
}

console.log(`\ntest-reuse: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);

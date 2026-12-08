/**
 * Ptolemy's star catalogue (Almagest VII–VIII) as revised by C. H. F. Peters and E. B. Knobel, "Ptolemy's Catalogue of
 * Stars: a revision of the Almagest" (Washington: Carnegie Institution of Washington, Publication No. 86, 1915; public
 * domain in the US), for Library Across (Non-fiction › Science), a reference source for SkiesAcross.
 *
 * Source: the archive.org scan of Cornell's copy (cu31924012300491), in data/raw/star-catalogue-peters/ (git-ignored):
 * the PDF's page images and the OCR text (_djvu.txt). Only "Catalogue I" (printed pp. 27–50, PDF pages 48–71) is
 * taken: Baily's number, Ptolemy's number and the Latin description of the star in the figure (from the Trapezuntius
 * Almagest of 1528, revised from the Greek), the modern identification, longitude, latitude, magnitude. Left out: the
 * preface, history, notes on the manuscripts, Catalogues II and III (comparison with modern places), the tables of
 * identifications, magnitudes and collations.
 *
 * The OCR reads this table column by column and loses most signs and many digits, so the table was typed from the page
 * images instead (scripts/ptolemy-catalogue/catalogue-i.tsv: one "#page" block per printed page, one row per star, the
 * cells as printed; every number read at 300 dpi). This script only reads that file, checks it, and writes the
 * chapters. The checks (all throw): Baily numbers 1–1028 with no gap; Ptolemy's numbers restart at 1 under every
 * heading and run on; the stars per constellation (and its unformed stars) match Ptolemy's counts below; degrees of
 * longitude 0–29, minutes 0–59, latitudes ≤ 90°; a zodiac sign and a latitude sign are printed on the first star of
 * every constellation. `--check` also compares each page's numbers and Latin words with the OCR of the same page and
 * lists what the OCR does not have, for a look at the page image (the OCR is too rough to be a test).
 *
 * Chapter = one of Ptolemy's 48 constellations, in his order (21 northern, 12 zodiacal, 15 southern); its unformed
 * stars (informatæ, "around the figure") follow its own stars. Verse = one star:
 *   "1. Quæ est in extremitate caudæ — Long. ♊ 0° 10′, Lat. +66° 0′, Mag. 3 — 1 α (Baily 1)"
 * The print gives the sign of the zodiac (and the + or − of the latitude) only where it changes; here every star has
 * it, carried down from the star above (the only thing added). An asterisk is kept where printed: Peters and Knobel
 * mark "those longitudes and latitudes which differ from Baily". A modern name printed with a brace over two names
 * is written "A / B". Twice the Baily column is set out of step with the rows (Leo: "482" and "483" both beside
 * Ptolemy's 21 and none beside 27; Sagittarius's unformed 567–569): one number per row is taken, in order, which is
 * Baily's numbering (Leo 1 = 462, so 21 = 482 and 27 = 488).
 *
 *   npx tsx scripts/import-ptolemy-catalogue.ts [--check]
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

export const WORK = "ptolemy-catalogue";
export const BOOK = "ptolemy-catalogue";
export const VERSION = "peters-knobel";
const TSV = path.join(ROOT, "scripts", "ptolemy-catalogue", "catalogue-i.tsv");
const OCR = path.join(ROOT, "data", "raw", "star-catalogue-peters", "cu31924012300491_djvu.txt");

/**
 * Ptolemy's 48 constellations in his order: the printed heading (small capitals, as in Peters–Knobel), the name used
 * as the chapter title, and the number of stars in the figure + unformed stars around it as this printing numbers them
 * (Ptolemy's own numbers; 1028 rows in all, Baily's numbering, which lists the stars shared by two figures under both, and three Coma stars).
 */
const CONSTELLATIONS: [heading: string, title: string, stars: number, unformed: number][] = [
  ["URSA MINOR", "Ursa Minor", 7, 1],
  ["URSA MAJOR", "Ursa Major", 27, 8],
  ["DRACO", "Draco", 31, 0],
  ["CEPHEUS", "Cepheus", 11, 2],
  ["BOOTES", "Bootes", 22, 1],
  ["CORONA BOREALIS", "Corona Borealis", 8, 0],
  ["HERCULES", "Hercules", 29, 1], // the 29th is the star Bootes shares ("ipsa eadem in extremitate collorobi"),
  ["LYRA", "Lyra", 10, 0],
  ["CYGNUS", "Cygnus", 17, 2],
  ["CASSIOPEIA", "Cassiopeia", 13, 0],
  ["PERSEUS", "Perseus", 26, 3],
  ["AURIGA", "Auriga", 14, 0],
  ["OPHIUCHUS", "Ophiuchus", 24, 5],
  ["SERPENS", "Serpens", 18, 0],
  ["SAGITTA", "Sagitta", 5, 0],
  ["AQUILA", "Aquila", 9, 6],
  ["DELPHINUS", "Delphinus", 10, 0],
  ["EQUULEUS", "Equuleus", 4, 0],
  ["PEGASUS", "Pegasus", 20, 0],
  ["ANDROMEDA", "Andromeda", 23, 0],
  ["TRIANGULUM", "Triangulum", 4, 0],
  ["ARIES", "Aries", 13, 5],
  ["TAURUS", "Taurus", 33, 11],
  ["GEMINI", "Gemini", 18, 7],
  ["CANCER", "Cancer", 9, 4],
  ["LEO", "Leo", 27, 8],
  ["VIRGO", "Virgo", 26, 6],
  ["LIBRA", "Libra", 8, 9],
  ["SCORPIUS", "Scorpius", 21, 3],
  ["SAGITTARIUS", "Sagittarius", 31, 0],
  ["CAPRICORNUS", "Capricornus", 28, 0],
  ["AQUARIUS", "Aquarius", 42, 3],
  ["PISCES", "Pisces", 34, 4],
  ["CETUS", "Cetus", 22, 0],
  ["ORION", "Orion", 38, 0],
  ["ERIDANUS", "Eridanus", 34, 0],
  ["LEPUS", "Lepus", 12, 0],
  ["CANIS MAJOR", "Canis Major", 18, 11],
  ["CANIS MINOR", "Canis Minor", 2, 0],
  ["ARGO NAVIS", "Argo Navis", 45, 0],
  ["HYDRA", "Hydra", 25, 2],
  ["CRATER", "Crater", 7, 0],
  ["CORVUS", "Corvus", 7, 0],
  ["CENTAURUS", "Centaurus", 37, 0],
  ["LUPUS", "Lupus", 19, 0],
  ["ARA", "Ara", 7, 0],
  ["CORONA AUSTRALIS", "Corona Australis", 13, 0],
  ["PISCIS AUSTRINUS", "Piscis Austrinus", 12, 6],
];

const SIGNS: Record<string, string> = {
  Ari: "♈", Tau: "♉", Gem: "♊", Cnc: "♋", Leo: "♌", Vir: "♍", Lib: "♎", Sco: "♏", Sgr: "♐", Cap: "♑", Aqr: "♒", Psc: "♓",
};

type Row = {
  page: number;
  baily: number;
  ptol: number;
  desc: string;
  modern: string;
  sign?: string; // printed sign code, if printed in this row
  long: string; // "*10 10"
  latSign?: string; // "+" or "-", if printed
  lat: string; // "*37 15"
  mag: string;
};
type Group = { heading: string; unformedHeading?: string; stars: Row[]; unformed: Row[] };

function fail(msg: string): never {
  throw new Error(msg);
}

/**
 * A printed value: "10 10", "*10 10" (asterisk: differs from Baily), "16 0?" (query printed), "*11 {20 | 10}" (two
 * readings of the minutes in a brace, Leo 21), or a brace of whole values "{20 20 | *26 0 | 22 0}" (Baily 982, Lupus).
 */
const ONE = /\*?\d{1,2} (?:\d{1,2}|\{\d{1,2}(?: \| \d{1,2})+\})\??/;
const VALUE = new RegExp(String.raw`(?:${ONE.source}|\{${ONE.source}(?: \| ${ONE.source})+\})`);

/** Every degree/minute pair in a value (asterisks, queries, braces ignored); throws if none. */
function degMin(s: string, what: string): [number, number][] {
  const out: [number, number][] = [];
  for (const m of s.replace(/\{(\d+(?: \| \d+)+)\}/g, (_, x: string) => x.split(" | ")[0]).matchAll(/(\d{1,2}) (\d{1,2})/g)) out.push([Number(m[1]), Number(m[2])]);
  for (const m of s.matchAll(/\{(\d+(?: \| \d+)+)\}/g)) for (const x of m[1].split(" | ")) out.push([0, Number(x)]);
  if (!out.length) fail(`${what}: bad value "${s}"`);
  return out;
}

/** "*11 {20 | 10}" → "*11° 20′/10′"; "{20 20 | *26 0}" → "20° 20′ / *26° 0′"; "*27 30?" → "*27° 30′?". */
const fmt = (s: string) =>
  s
    .replace(/(\*?\d{1,2}) \{(\d+(?: \| \d+)+)\}/g, (_, d: string, ms: string) => `${d}° ${ms.split(" | ").map((x) => `${x}′`).join("/")}`)
    .replace(/(\*?\d{1,2}) (\d{1,2})(?![°′\d])/g, "$1° $2′")
    .replace(/^\{(.*)\}$/, "$1")
    .replace(/ \| /g, " / ");

async function parse(): Promise<{ groups: Group[]; pages: Map<number, Row[]> }> {
  const lines = (await readFile(TSV, "utf8")).replace(/\r\n?/g, "\n").split("\n");
  const groups: Group[] = [];
  const pages = new Map<number, Row[]>();
  let page = 0;
  let cur: Group | undefined;
  let inUnformed = false;
  lines.forEach((line, i) => {
    const at = `catalogue-i.tsv:${i + 1}`;
    if (!line.trim()) return;
    if (line.startsWith("#")) {
      const [tag, ...rest] = line.slice(1).split(" ");
      const text = rest.join(" ").trim();
      if (tag === "page") page = Number(/^(\d+)/.exec(text)?.[1] ?? fail(`${at}: #page`));
      else if (tag === "const") {
        // "ERIDANUS—continued." at a page top; headings are printed with a full stop on some pages, not on others
        const name = text.replace(/\.$/, "").replace(/\s*[—-]+\s*continued\.?$/i, "").replace(/^SAGGITARIUS$/, "SAGITTARIUS").trim();
        if (/continued/i.test(text)) {
          if (!cur || cur.heading !== name) fail(`${at}: "${text}" does not continue ${cur?.heading}`);
        } else {
          cur = { heading: name, stars: [], unformed: [] };
          groups.push(cur);
          inUnformed = false;
        }
      } else if (tag === "inf") {
        if (!cur) fail(`${at}: #inf before a constellation`);
        if (!/continued/i.test(text)) {
          if (inUnformed) fail(`${at}: second #inf in ${cur.heading}`);
          cur.unformedHeading = text.replace(/\.$/, ""); // "INFORMATÆ." on some pages
        }
        inUnformed = true;
      } else if (tag !== "section" && tag !== "doubt" && tag !== "note") fail(`${at}: unknown tag #${tag}`);
      return;
    }
    const f = line.split("\t");
    if (f.length !== 7) fail(`${at}: ${f.length} fields`);
    if (!cur) fail(`${at}: star before a heading`);
    const [baily, ptol, desc, modern, long, lat, mag] = f.map((x) => x.trim());
    const lm = new RegExp(`^(?:([A-Z][a-z]{2}) )?(${VALUE.source})$`).exec(long) ?? fail(`${at}: longitude "${long}"`);
    if (lm[1] && !SIGNS[lm[1]]) fail(`${at}: sign "${lm[1]}"`);
    const bm = new RegExp(String.raw`^([+-])?\s?(${VALUE.source})$`).exec(lat) ?? fail(`${at}: latitude "${lat}"`);
    if (!/^\d+$/.test(baily) || !/^\d+$/.test(ptol)) fail(`${at}: numbers "${baily}" "${ptol}"`);
    if (!desc) fail(`${at}: no description`);
    if (!mag) fail(`${at}: no magnitude`);
    // A full stop at the end of a description cannot be told from the first dot of the leaders (the transcription
    // kept it on ~30 rows, left it on others): none is kept, so the rows are alike.
    const row: Row = { page, baily: Number(baily), ptol: Number(ptol), desc: desc.replace(/\.$/, ""), modern, sign: lm[1], long: lm[2], latSign: bm[1], lat: bm[2], mag };
    (inUnformed ? cur.unformed : cur.stars).push(row);
    pages.set(page, [...(pages.get(page) ?? []), row]);
  });
  return { groups, pages };
}

/** "{36 Lyncis | VIII 245}" → "36 Lyncis / VIII 245"; "{II 238 | II 239} dup | θ Eridani" → "II 238 / II 239 dup / θ Eridani". */
const modernName = (s: string) =>
  s
    .replace(/[{}]/g, "")
    .replace(/\s*\|\s*/g, " / ")
    .replace(/\s+/g, " ")
    .trim();

function check(groups: Group[]) {
  if (groups.length !== CONSTELLATIONS.length) fail(`${groups.length} constellations, expected ${CONSTELLATIONS.length}`);
  let baily = 0;
  groups.forEach((g, i) => {
    const [heading, , stars, unformed] = CONSTELLATIONS[i];
    if (g.heading !== heading) fail(`constellation ${i + 1}: "${g.heading}", expected "${heading}"`);
    if (g.stars.length !== stars) fail(`${heading}: ${g.stars.length} stars, expected ${stars}`);
    if (g.unformed.length !== unformed) fail(`${heading}: ${g.unformed.length} unformed, expected ${unformed}`);
    for (const list of [g.stars, g.unformed]) {
      list.forEach((r, k) => {
        const at = `${heading} Baily ${r.baily}`;
        if (r.baily !== ++baily) fail(`${at}: Baily number out of order (expected ${baily})`);
        if (r.ptol !== k + 1) fail(`${at}: Ptolemy's number ${r.ptol}, expected ${k + 1}`);
        for (const [d, m] of degMin(r.long, `${at} long`)) if (d > 29 || m > 59) fail(`${at}: longitude out of range ${r.long}`);
        for (const [d, m] of degMin(r.lat, `${at} lat`)) if (d > 90 || m > 59) fail(`${at}: latitude out of range ${r.lat}`);
      });
      if (list.length && (!list[0].sign || !list[0].latSign)) {
        // the first star under a heading has its sign printed (checked here so a lost glyph cannot be carried over)
        fail(`${heading} Baily ${list[0].baily}: no sign printed on the first star of the group`);
      }
    }
  });
  if (baily !== 1028) fail(`${baily} stars, expected Baily 1–1028`);
}

function verses(g: Group): Verse[] {
  const out: Verse[] = [];
  const word = g.unformedHeading ? g.unformedHeading.charAt(0) + g.unformedHeading.slice(1).toLowerCase() : "";
  let sign = "";
  let latSign = "";
  const one = (r: Row, unformed: boolean) => {
    if (r.sign) sign = SIGNS[r.sign];
    if (r.latSign) latSign = r.latSign === "-" ? "−" : "+";
    const name = modernName(r.modern);
    const label = unformed ? `${word} ${r.ptol}` : `${r.ptol}`;
    const t = `${label}. ${r.desc} — Long. ${sign} ${fmt(r.long)}, Lat. ${latSign}${fmt(r.lat)}, Mag. ${r.mag.replace(/-/g, "–")}${name ? ` — ${name}` : ""} (Baily ${r.baily})`;
    out.push({ v: String(out.length + 1), t, ...(unformed ? { n: `${word} ${r.ptol}` } : {}) });
  };
  for (const r of g.stars) one(r, false);
  for (const r of g.unformed) one(r, true);
  return out;
}

/** --check: each page's numbers and Latin words that the OCR of that page lacks (for a look at the scan). */
async function ocrReport(pages: Map<number, Row[]>) {
  const ocr = (await readFile(OCR, "utf8")).replace(/\r\n?/g, "\n");
  const start = ocr.indexOf("CATALOGUE I. ");
  const end = ocr.indexOf("CATALOGUE II.");
  const body = ocr.slice(start, end);
  const parts = body.split(/Catalogue I\s*—\s*\^?continued\./);
  const nums = (s: string) =>
    // the OCR's usual misreadings of this old-style figure font: S/s → 5, O/o → 0
    (s.replace(/[SsOo]/g, (c) => (c === "S" || c === "s" ? "5" : "0")).match(/\d+/g) ?? []).map(Number);
  const words = (s: string) => s.toLowerCase().replace(/æ/g, "ae").replace(/œ/g, "oe").match(/[a-z]{4,}/g) ?? [];
  const keys = [...pages.keys()].sort((a, b) => a - b);
  keys.forEach((p, i) => {
    const seg = (parts[i] ?? "") + (parts[i + 1] ?? "").slice(0, 400);
    const have = new Map<number, number>();
    for (const n of nums(seg)) have.set(n, (have.get(n) ?? 0) + 1);
    const wset = new Set(words(seg));
    const missN: string[] = [];
    const missW: string[] = [];
    for (const r of pages.get(p)!) {
      const vals = [r.baily, ...degMin(r.long, "").flat(), ...degMin(r.lat, "").flat()];
      for (const v of vals) {
        const c = have.get(v) ?? 0;
        if (c > 0) have.set(v, c - 1);
        else missN.push(`${r.baily}:${v}`);
      }
      for (const w of words(r.desc)) if (!wset.has(w)) missW.push(`${r.baily}:${w}`);
    }
    console.log(`page ${p}: ${pages.get(p)!.length} rows; numbers not in OCR: ${missN.join(" ") || "-"}; words not in OCR: ${missW.join(" ") || "-"}`);
  });
}

async function main() {
  const { groups, pages } = await parse();
  check(groups);
  if (process.argv.includes("--check")) await ocrReport(pages);
  await resetVersion(WORK, VERSION);
  let n = 0;
  for (const [i, g] of groups.entries()) {
    const vs = verses(g);
    n += vs.length;
    await writeChapter(WORK, VERSION, BOOK, i + 1, vs, undefined, CONSTELLATIONS[i][1]);
  }
  console.log(`${WORK}/${VERSION}: ${groups.length} chapters, ${n} stars`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

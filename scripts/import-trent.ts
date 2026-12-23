/**
 * The Catechism of the Council of Trent (the Roman Catechism, 1566), tr. John A. McHugh and Charles J. Callan
 * (New York: Joseph F. Wagner, 1923; "Copyright, 1923, by Joseph F. Wagner"): the FIRST edition, public domain in the
 * US. Source: Internet Archive item catechismofcounc0000jose (not the 1934 second revised edition), its djvu.xml
 * (words with page coordinates) and page-number file, downloaded by hand into data/raw/trent/ (git-ignored):
 *   https://archive.org/download/catechismofcounc0000jose/catechismofcounc0000jose_djvu.xml
 *   https://archive.org/download/catechismofcounc0000jose/catechismofcounc0000jose_page_numbers.json  → jose_pages.json
 * This script only reads them.
 *
 *   work trent-catechism, version mchugh-callan
 *     preface  the Catechism's own introduction (1 chapter)
 *     part-1   The Creed: 1 = faith and the Creed, 2-13 = Articles I-XII
 *     part-2   The Sacraments: 1 = in general, 2-8 = the seven sacraments
 *     part-3   The Decalogue: 1 = in general, 2-9 = Commandments 1-8, 10 = the Ninth and Tenth
 *     part-4   The Lord's Prayer: 1 = prayer, 2 = the opening words, 3-9 = the seven petitions, 10 = Amen
 *   verse = paragraph. The translators' section headings are printed on their own line(s) above the paragraph they head.
 *
 * Left out: the translators' introduction, the sermon programme, all footnotes (the translators' notes and the
 * Scripture references) and their marks, running heads, page numbers, the appendices the translators added, the index.
 *
 * The OCR is cut out by line position and type size, then corrected by the tables below (FOOT_AT, DROP, FIX); the
 * doubtful spots were read on the page images (archive.org/download/catechismofcounc0000jose/page/n<page+65>.jpg).
 * Two editorial brackets, nothing else added: the line the 1923 printing drops on p. 30 (Wis. xi. 26, Douay) is
 * restored in [square brackets], and "[sic]" follows its "Extreme Unction" (part 2, Confirmation), printed as is.
 *
 *   npx tsx scripts/import-trent.ts
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { numbered, resetVersion, ROOT, writeChapter } from "./lib/world";

const RAW = path.join(ROOT, "data", "raw", "trent");
const WORK = "trent-catechism";
const VERSION = "mchugh-callan";

/** [book, chapter, printed page on which it starts, title, pattern of its first heading line (when it starts mid-page)] */
type Ch = [string, number, number, string, RegExp?];
const CHAPTERS: Ch[] = [
  ["preface", 1, 1, "Introductory"],
  ["part-1", 1, 12, "Faith and the Creed", /^PART\s+I\b/],
  ["part-1", 2, 14, "Article I: “I believe in God the Father Almighty, Creator of heaven and earth”", /^ARTICLE\b/],
  ["part-1", 3, 31, "Article II: “And in Jesus Christ, His only Son, our Lord”", /^ARTICLE\b/],
  ["part-1", 4, 41, "Article III: “Who was conceived by the Holy Ghost, born of the Virgin Mary”", /^ARTICLE\b/],
  ["part-1", 5, 50, "Article IV: “Suffered under Pontius Pilate, was crucified, dead, and buried”", /^ARTICLE\b/],
  ["part-1", 6, 62, "Article V: “He descended into hell, the third day He rose again from the dead”", /^ARTICLE\b/],
  ["part-1", 7, 73, "Article VI: “He ascended into heaven, sitteth at the right hand of God the Father Almighty”", /^ARTICLE\b/],
  ["part-1", 8, 80, "Article VII: “From thence He shall come to judge the living and the dead”", /^ARTICLE\b/],
  ["part-1", 9, 88, "Article VIII: “I believe in the Holy Ghost”", /^ARTICLE\b/],
  ["part-1", 10, 96, "Article IX: “I believe in the Holy Catholic Church; the Communion of Saints”", /^ARTICLE\b/],
  ["part-1", 11, 113, "Article X: “The forgiveness of sins”", /^ARTICLE\b/],
  ["part-1", 12, 120, "Article XI: “The resurrection of the body”", /^ARTICLE\b/],
  ["part-1", 13, 132, "Article XII: “Life everlasting”", /^ARTICLE\b/],
  ["part-2", 1, 141, "The Sacraments in General", /^PART\s+II\b/],
  ["part-2", 2, 161, "The Sacrament of Baptism", /^THE SACRAMENT OF/],
  ["part-2", 3, 199, "The Sacrament of Confirmation", /^THE SACRAMENT OF/],
  ["part-2", 4, 213, "The Sacrament of the Eucharist", /^THE SACRAMENT OF/],
  ["part-2", 5, 261, "The Sacrament of Penance", /^THE SACRAMENT OF/],
  ["part-2", 6, 307, "The Sacrament of Extreme Unction", /^THE SACRAMENT OF/],
  ["part-2", 7, 317, "The Sacrament of Holy Orders", /^THE SACRAMENT OF/],
  ["part-2", 8, 338, "The Sacrament of Matrimony", /^THE SACRAMENT OF/],
  ["part-3", 1, 357, "The Commandments in General", /^PART\s+III\b/],
  ["part-3", 2, 366, "The First Commandment", /^THE FIRST COMMANDMENT/],
  ["part-3", 3, 382, "The Second Commandment", /^THE SECOND COMMANDMENT/],
  ["part-3", 4, 396, "The Third Commandment", /^THE THIRD COMMANDMENT/],
  ["part-3", 5, 408, "The Fourth Commandment", /^THE FOURTH COMMANDMENT/],
  ["part-3", 6, 420, "The Fifth Commandment", /^THE FIFTH COMMANDMENT/],
  ["part-3", 7, 431, "The Sixth Commandment", /^THE SIXTH COMMANDMENT/],
  ["part-3", 8, 440, "The Seventh Commandment", /^THE SEVENTH COMMANDMENT/],
  ["part-3", 9, 454, "The Eighth Commandment", /^THE EIGHTH COMMANDMENT/],
  ["part-3", 10, 466, "The Ninth and Tenth Commandments", /^THE NINTH AND TENTH/],
  ["part-4", 1, 477, "Prayer", /^PART\s+IV\b/],
  ["part-4", 2, 501, "The Opening Words: “Our Father who art in heaven”", /^OPENING WORDS/],
  ["part-4", 3, 513, "The First Petition: “Hallowed be Thy name”", /PETITION|Hallowed be/],
  ["part-4", 4, 519, "The Second Petition: “Thy kingdom come”", /PETITION|Thy kingdom come/],
  ["part-4", 5, 529, "The Third Petition: “Thy will be done on earth as it is in heaven”", /PETITION|Thy will be done/],
  ["part-4", 6, 540, "The Fourth Petition: “Give us this day our daily bread”", /PETITION|Give us this day/],
  ["part-4", 7, 552, "The Fifth Petition: “Forgive us our debts, as we forgive our debtors”", /PETITION|Forgive us/i],
  ["part-4", 8, 565, "The Sixth Petition: “And lead us not into temptation”", /PETITION|lead us not/],
  ["part-4", 9, 577, "The Seventh Petition: “But deliver us from evil”", /PETITION|deliver us from/],
  ["part-4", 10, 585, "The Seal of the Lord’s Prayer: “Amen”", /THE SEAL OF/],
];
const END_PAGE = 591; // the translators' appendices begin

type Line = { x0: number; x1: number; y: number; h: number; cw: number; t: string };
const unxml = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, "&");
const median = (a: number[]) => [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)] ?? 0;
const caps = (t: string) => {
  const l = t.match(/[A-Za-z]/g) ?? [];
  return l.length ? l.filter((c) => c === c.toUpperCase()).length / l.length : 0;
};

function pageLines(obj: string): Line[] {
  const lines = [...obj.matchAll(/<LINE[^>]*>([\s\S]*?)<\/LINE>/g)].map((m) => {
    const ws = [...m[1].matchAll(/<WORD coords="([^"]+)"[^>]*>([\s\S]*?)<\/WORD>/g)];
    const c = ws.map((w) => w[1].split(",").map(Number));
    return { x0: c[0][0], x1: c[c.length - 1][2], y: median(c.map((b) => b[1])), h: median(c.map((b) => b[1] - b[3])), cw: c.reduce((n, b) => n + b[2] - b[0], 0) / ws.reduce((n, w) => n + unxml(w[2]).length, 0), t: ws.map((w) => unxml(w[2])).join(" ").replace(/interior ene:$/, "interior ene-") };
  });
  return lines.sort((a, b) => a.y - b.y || a.x0 - b.x0);
}

/** A Scripture or book reference as the footnotes print them ("Rom. x. 17"), and the start of a translators' note. */
const REF =
  /\b(Gen|Exod|Levit?|Num|Deut|Kings|Ps|Prov|Wis|Ecclus|Isaias|Isa|Jer|Ezech|Dan|Osee|Joel|Zach|Mal|Tobias|Job|Matt|Mark|Luke|John|Acts|Rom|Cor|Gal|Eph|Col|Thess|Tim|Heb|James|Pet|Apoc)[.,] ?[ivxlc]+[.,] ?\d/;
const NOTE = /Summa Theol|Theol\. Mor|Code of Canon|Catholic Encyc|^\W{0,2}[a-d] ?On /;

/**
 * Pages where the block search missed the top of the footnotes (checked in the line dump): cut from the first line
 * matching the pattern.
 */
const FOOT_AT: Record<number, RegExp> = {
  4: /Such as .The Lay/, 5: /appointed before February/, 10: /Luke xxi\. 25/, 55: /^Matt\. xxvii\. 58/, 77: /4s wept|mie ie/,
  94: /1. Corsaveng|2On the appropriation/, 137: /^2 Petri a/, 144: /Gen\. xvii\. 10/, 152: /2QOn the ceremonies/, 158: /iii, 16; Mark/,
  160: /On the sacramental character/, 176: /dist\. iv\. c\. 120/, 206: /Quoted in Isidore, Ep\. v\./, 247: /x Kings v\. 71|^Peale/,
  250: /decree of Pope Fabian/, 264: /Prov\. ii\. 14/, 310: /Mark vi\. 12, 13/, 313: /4QOn the administration/,
  328: /Subdeacons are mentioned/, 340: /Decr\. ad Armenos/, 354: /Corhviiess|On the dispositions for marriage/,
  363: /Luke vi\. 38/, 371: /PCat/, 386: /2Corchiat/, 405: /Uxorem/, 410: /Matt\. x\. 40/, 416: /Psexixa/, 421: /Ps: .\. 8:/,
  427: /Tobia\. 21/, 434: /Cor viited/, 441: /^22\) Cor/, 467: /Quest\. 77/, 492: /Ps\. nln|first Commandment, page 371/,
  507: /Ixxxvili\. 43/, 522: /See Chrys\. in Ps/, 554: /^.{0,2}3 ; S be|of Trent: Seaman/, 556: /Rom\. ii\. 8, 9/, 563: /PSN\. 7/,
  567: /Eph\. vi\. 12,/, 102: /“Eph i 5/, 161: /^43 Rom/, 303: /^ty Onn/, 320: /centurion was the officer/, 380: /Josue xxiv\. 19/,
};

/**
 * Where the footnote block starts (lines.length if the page has none). Footnotes are set in smaller type: under about
 * 21 scan pixels of word width per character, the text 22-24. The block is the first line after a gap from which the
 * rest of the page is in the small type.
 */
/** A short line close under a line that stops in mid-sentence: the paragraph's last words, however small they were read. */
function lastWords(ls: Line[], j: number) {
  const l = ls[j], p = ls[j - 1];
  return !!p && /^[a-z]/.test(l.t) && !/\b[ivxl]{2,}\b/.test(l.t) && l.x1 - l.x0 < 900 && l.y - p.y < 80 && !REF.test(l.t) && !NOTE.test(l.t) && /([A-Za-z,;]|[a-z]-)$/.test(p.t) && p.x1 - p.x0 > 1100 && p.h >= 37;
}
function footStart(ls: Line[]) {
  for (let j = 1; j < ls.length; j++) {
    if (ls[j].y - ls[j - 1].y < 45 || lastWords(ls, j)) continue;
    // Never cut full-size, full-width lines of the text.
    if (ls.slice(j).some((l) => l.h >= 37 && l.cw >= 20.3 && l.x1 - l.x0 > 1200)) continue;
    // A line with a reference or a translators' note in it, in the smaller body height, starts the block too.
    if (ls[j].h <= 37 && (REF.test(ls[j].t) || NOTE.test(ls[j].t))) return j;
    // Without one, a wider gap than between lines of text (about 60) is needed: a short last line can look small.
    if (ls[j].cw >= 21.2 || ls[j].y - ls[j - 1].y < 68) continue;
    const rest = ls.slice(j);
    if (median(rest.map((l) => l.cw)) >= 20.9 || median(rest.map((l) => l.h)) > 38.5) continue;
    if (rest.some((l) => caps(l.t) > 0.9 && l.h < 31 && l.cw > 24 && l.t.length > 8)) continue;
    return j;
  }
  return ls.length;
}

let vocab: Set<string>;
const dropped: string[] = [];
/** Words the scan has five times or more: a line with few of these is a speck or show-through read as words. */
let common: Set<string>;
type Item = { head?: string; text?: string; indent?: boolean; page: number; y?: number; h?: number };

/** A page's body as headings and lines, in order. */
function pageItems(all: Line[], page: number): Item[] {
  let ls = all.filter((l) => !/^\W*\d{1,3}\W*$/.test(l.t) && !DROP.some((re) => re.test(l.t)));
  // Running heads carry the page number.
  ls = ls.filter((l) => !(l.y < 330 && caps(l.t) > 0.7 && (/^\W*\d{1,3}\s|\s\S{0,2}\d{1,3}\W*$/.test(l.t) || /^(THE|IN|ON|[“"])?.{0,40}\b(CREED|SACRAMENTS|COMMANDMENTS|PRAYER|MATRIMONY|PENANCE|BAPTISM|EUCHARIST|ORDERS|GENERAL)\b\W*\w{0,3}$/.test(l.t) && l.h >= 34)));
  if (ls.length && ls[0].y < 300 && ls[0].h >= 34 && caps(ls[0].t.replace(/\bvs\b/g, "")) > 0.8 && !/^(ARTICLE|PART|THE [A-Z]+ (COMMANDMENT|PETITION))\b(?!.*\d)/.test(ls[0].t)) ls = ls.slice(1);
  ls = ls.slice(0, footStart(ls));
  const at = FOOT_AT[page] ? ls.findIndex((l) => FOOT_AT[page].test(l.t)) : -1;
  if (at >= 0) ls = ls.slice(0, at);
  // Gutter shadow and margin dirt read as words: a sliver of a line, or letters a few pixels wide.
  ls = ls.filter((l) => l.x1 - l.x0 >= 30 && l.cw >= 11);
  // Small-type lines low on the page that the block missed (short lines of text are kept: they end a paragraph).
  ls = ls.filter((l) => !(l.y > 1500 && l.h <= 36 && l.cw < 20.2 && l.x1 - l.x0 > 900) && !(l.y > 1500 && l.h <= 37 && (NOTE.test(l.t) || (l.t.match(/\b[ivxl]+\. ?\d/g)?.length ?? 0) >= 2)));
  ls = ls.filter((l) => !(l.y > 1500 && l.h <= 40 && l.cw < 21.5 && NOTE.test(l.t)));
  // A line of references left above the block found: small type, low on the page.
  ls = ls.filter((l) => !(l.y > 1800 && l.h <= 37 && l.cw < 21.5 && /\b(T?Ps|Tsa|Matt|Cor|Luke|John|Eph|Kanes)\b[.)]? ?[ivxlcnI1|]+[.,:)]/.test(l.t)));
  ls = ls.filter((l, i, a) => {
    if (lastWords(a, i) && /[a-z]/.test(l.t)) return true;
    const w = l.t.match(/[A-Za-z]+/g) ?? [];
    const good = w.filter((x) => x.length > 1 && common.has(x.toLowerCase())).length;
    const speck = !w.length || (w.length >= 3 && good / w.length < 0.6 && w.join("").length / w.length < (l.x1 - l.x0 > 1200 ? 3 : 3.6) && caps(l.t) < 0.6) || (l.t.length < 6 && !good && !/[.?!]$/.test(l.t));
    if (speck) dropped.push(`p. ${page}: ${l.t}`);
    return !speck;
  });
  const full = ls.filter((l) => l.x1 - l.x0 > 1200);
  const lm = median(full.map((l) => l.x0)) || 150;
  const rm = median(full.map((l) => l.x1)) || lm + 1430;
  const isHead = ls.map((l, i) => {
    if ((l.t.match(/[A-Za-z]/g)?.length ?? 0) < 3 || REF.test(l.t)) return false;
    // A line all in capitals or small capitals is a heading, centred or not.
    if (caps(l.t) > 0.9 && l.cw >= 23 && (l.t.match(/[A-Za-z]/g)?.length ?? 0) >= 4) return true;
    if (/^THE\b.*\bPETITION\b/.test(l.t) || /^(What Sanctification|The Dispositions that should)/.test(l.t)) return true;
    if (l.h <= 34 && caps(l.t) > 0.9) return true;
    const centred = l.x0 > lm + 90 && l.x1 < rm - 90 && Math.abs(l.x0 - lm - (rm - l.x1)) < 130;
    const gap = i === 0 ? 999 : l.y - ls[i - 1].y;
    const after = i === ls.length - 1 ? 999 : ls[i + 1].y - l.y;
    return centred && (gap > 80 || after > 80) && !/[,;]$/.test(l.t) && /^\W*[A-Z0-9]/.test(l.t);
  });
  const out: Item[] = [];
  ls.forEach((l, i) => {
    // Two headings' lines the tests above read as text (pp. 467, 475).
    const forced = /NEED OF HIM$/.test(l.t) ? "Need of Him" : /^(Chief Ways in which These|.?Who Brought thee out of the Land)/.test(l.t) ? l.t : "";
    if (forced) return void out.push({ head: forced, page, y: l.y, h: l.h });
    if (isHead[i]) return void out.push({ head: l.t, page, y: l.y, h: l.h });
    // The left margin near this line (the page may be a little skewed): the least x0 of the body lines around it.
    const near = ls.slice(Math.max(0, i - 6), i + 7).filter((_, k) => !isHead[Math.max(0, i - 6) + k]);
    const left = Math.max(Math.min(...near.map((n) => n.x0)), lm - 25);
    out.push({ text: l.t, indent: l.x0 - left > 28, page, h: l.h });
  });
  return out;
}


/** Join a paragraph's lines, resolving line-break hyphens ("fol-" + "lows" → "follows"; "self-" + "control" stays). */
function joinLines(ls: string[]) {
  let out = "";
  for (const raw of ls) {
    const l = raw.replace(/\s+/g, " ").trim().replace(/^-(?=[a-z])/, "");
    const m = /([A-Za-z]+)-$/.exec(out);
    const n = /^([A-Za-z]+)/.exec(l);
    if (m && n) {
      const joined = (m[1] + n[1]).toLowerCase();
      const keep = /^[A-Z]/.test(n[1]) || (!vocab.has(joined) && vocab.has(m[1].toLowerCase()) && vocab.has(n[1].toLowerCase()));
      out = keep ? out + l : out.slice(0, -1) + l;
    } else out = out ? `${out} ${l}` : l;
  }
  return out;
}

/** Footnote marks (the OCR reads the superscript figures and letters as all sorts of signs) and spacing. */
function clean(s: string) {
  let t = s
    .replace(/[*®°©§†‡@^™■•¹²³⁴⁵⁶⁷⁸⁹⁰º#%\\~<>=|_{}+«»¶¥£$]+/g, "")
    .replace(/([.,;:!?])[0-9'’‘>?“”"]*[0-9][0-9'’‘>?“”"]*(?=\s|$)/g, "$1")
    .replace(/(?<=[A-Za-z])[0-9]+(?=[\s,.;:!?“”"]|$)/g, "")
    .replace(/([.,;:])[abcft](?=\s|$)/g, "$1")
    .replace(/ (\d{1,2}|[aft])(?= *$)/g, "")
    .replace(/(?<=[.?!]) \d{1,2}(?= )/g, "")
    .replace(/[ \t]+([,.;:!?])/g, "$1")
    .replace(/[ \t]*—[ \t]*/g, "—")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
  // A mark read as a quote: a closing quote with nothing open.
  let open = 0;
  t = t.replace(/[“”"]/g, (q, i: number) => {
    const opens = q === "“" || (q === '"' && /^[\s(—]?$/.test(t[i - 1] ?? ""));
    if (opens) return open++, q;
    if (open) return open--, q;
    return /[.,;:!?]/.test(t[i - 1] ?? "") ? "" : q;
  });
  return t.replace(/([.,;])[?'‘]+(?=\s|$)/g, "$1").replace(/[ \t]{2,}/g, " ").trim();
}

/** Lines that are footnotes the block search missed, or specks read as words. */
const DROP = [/^\W*ane Serm\./, /y Cor\. v\. Luke a/, /1 John ii\. 17\. Ps\)/, /Aa Corey 22/, /^.?eOn the endowments/, /sacramental character see Summa/, /4 Kanes xix/, /^.{0,3}John xiv\. 21\./, /John xii\. 31; xiv\. 30/, /TPs, vii\. 2/, /^Fe a5$/];

/**
 * OCR misreadings, footnote marks read as figures or signs, and specks run into the text. The doubtful ones were read
 * on the page images. Applied to each finished paragraph; an entry that matches nothing is reported.
 */
const FIX: [RegExp, string][] = [
  // Damaged spots, as printed on pp. 370, 378, 438, 493, 509, 581.
  [/as well as for ts whose/g, "as well as for us whose"],
  [/whom shall 1 Fearne/g, "whom shall I fear?"],
  [/Council of arent\./g, "Council of Trent."],
  [/‘the ‘Selats/g, "the Saints"],
  [/the Apo pe\b/g, "the Apocalypse."],
  [/In Scripture wey \)/g, "In Scripture we read:"],
  [/a naw ‘That wipteth - God\./g, "a man that tempteth God."],
  [/which “J not conduce/g, "which do not conduce"],
  [/is not Hales that/g, "is not unjust that"],
  [/calamities with wack he/g, "calamities with which he"],
  [/God, wos for the living/g, "God, both for the living"],
  [/as we have distady said/g, "as we have already said"],
  [/the manna having mit the/g, "the manna having in it the"],
  [/codper/g, "coöper"],
  // Letters misread.
  [/\b1s\b/g, "is"], [/\bts\b/g, "is"], [/\btt\b/g, "it"], [/\b1t\b/g, "it"], [/\b1o\b/g, "to"], [/\bJt 7s\b/g, "It is"], [/\bJt\b/g, "It"],
  [/\bJf I ama\b/g, "If I am a"], [/\bJs any\b/g, "Is any"], [/\bJ(?= [a-z])/g, "I"], [/\bim\b(?!-)/g, "in"], [/\blim\b/g, "him"],
  [/\bina vision\b/g, "in a vision"], [/\bbya man\b/g, "by a man"], [/\bFora witness\b/g, "For a witness"], [/\btothe - /g, "to the "],
  [/\bbean adult\b/g, "be an adult"], [/\bviches\b/g, "riches"], [/\bone fath,/g, "one faith,"], [/\bspirituai\b/g, "spiritual"],
  [/\binctilcates\b/g, "inculcates"], [/\bexpesition\b/g, "exposition"], [/\bbenificent\b/g, "beneficent"], [/\binto heil\b/g, "into hell"],
  [/\bplaims\b/g, "plains"], [/\bconcewed\b/g, "conceived"], [/\bKather\b/g, "Father"], [/\bthe imn\b/g, "the inn"],
  [/\barisén\b/g, "arisen"], [/\bMis (sweat|reproach)\b/g, "His $1"], [/\bwrth\b/g, "with"], [/\binconceiyable\b/g, "inconceivable"],
  [/first-begotien/g, "first-begotten"], [/\bniay\b/g, "may"], [/\bwiil\b/g, "will"], [/\bdeligence\b/g, "diligence"], [/\bhay-ing\b/g, "having"],
  [/\bAposties\b/g, "Apostles"], [/creaiure/g, "creature"], [/\blke\b/g, "like"], [/\bwmpassibility\b/g, "impassibility"],
  [/\bbehe!d\b/g, "behold"], [/\bwhicu\b/g, "which"], [/\bwmpressed\b/g, "impressed"], [/\bovr\b/g, "our"], [/\bnome of\b/g, "name of"],
  [/\bwmmersed\b/g, "immersed"], [/\bths child\b/g, "this child"], [/\btnose\b/g, "those"], [/\bremams\b/g, "remains"], [/\bPeier\b/g, "Peter"],
  [/\bpariaker\b/g, "partaker"], [/grace ef /g, "grace of "], [/\bumversal\b/g, "universal"], [/\byeason\b/g, "reason"],
  [/consecraticn/g, "consecration"], [/appropenicGt/g, "appropriately"], [/transubsiantiation/g, "transubstantiation"], [/\bDliss\b/g, "bliss"],
  [/\bat Faster\b/g, "at Easter"], [/\btumes\b/g, "times"], [/\bagatnst\b/g, "against"], [/\blkewnse\b/g, "likewise"], [/\benables ihe\b/g, "enables the"],
  [/Ssatisfaction/g, "satisfaction"], [/imquit/g, "iniquit"], [/imiquity/g, "iniquity"], [/circuumspection/g, "circumspection"],
  [/penttential/g, "penitential"], [/\bmflicted\b/g, "inflicted"], [/\bSainis\b/g, "Saints"], [/venial vins/g, "venial sins"], [/\bof ali\b/g, "of all"],
  [/\bis cyt off\b/g, "is cut off"], [/Apostleg/g, "Apostles"], [/sacnifices/g, "sacrifices"], [/ceztain/g, "certain"], [/\biwo qualified\b/g, "two qualified"],
  [/\bsotne\b/g, "some"], [/commuitteth/g, "committeth"], [/\bmanv\b/g, "many"], [/\brecewe\b/g, "receive"],
  [/\bforgwe\b/g, "forgive"], [/fulflment/g, "fulfilment"], [/woudrous/g, "wondrous"], [/Kemember/g, "Remember"], [/ceremonial Jaw/g, "ceremonial law"],
  [/\bin thew tribulation\b/g, "in their tribulation"], [/\bmayest lve\b/g, "mayest live"], [/afflcteth/g, "afflicteth"], [/\bat hts\b/g, "at his"],
  [/\bimsensible\b/g, "insensible"], [/wouldsi/g, "wouldst"], [/\bwhd\b/g, "who"], [/city wat destroyed/g, "city was destroyed"],
  [/wuncondemned/g, "uncondemned"], [/\ba lar and\b/g, "a liar and"], [/\bfrorn\b/g, "from"], [/fuel of sim\b/g, "fuel of sin"], [/\bznd\b/g, "and"],
  [/covetcusness/g, "covetousness"], [/reason ana of/g, "reason and of"], [/imstruction/g, "instruction"], [/asistance/g, "assistance"],
  [/God forge: man/g, "God forget man"], [/His mame\b/g, "His name"], [/\blft up\b/g, "lift up"], [/whicl\./g, "which"], [/cbservance/g, "observance"],
  [/some cne\b/g, "some one"], [/ofiothers/g, "of others"], [/\bhwving\b/g, "living"], [/\bgwe him\b/g, "give him"], [/calummate/g, "calumniate"],
  [/ntimerous/g, "numerous"], [/more e wicked/g, "more wicked"], [/humself/g, "himself"], [/\bstregth\b/g, "strength"], [/\bhke a flower\b/g, "like a flower"],
  [/mornimg/g, "morning"], [/\b7x all things/g, "in all things"], [/\bword wil\]/g, "word will"], [/Mardochzus/g, "Mardochæus"],
  [/God’s Wile\b/g, "God’s Will"], [/“Tife”/g, "“Life”"],
  [/word ego \(J\)/g, "word ego (I)"], [/\btn his death\b/g, "in his death"], [/\binstition of Christ\b/g, "institution of Christ"], [/redeemed us to God, m thy/g, "redeemed us to God, in thy"],
  [/if he be m sins/g, "if he be in sins"], [/blotied out/g, "blotted out"], [/which, Sc; as/g, "which, as"], [/\bf According to/g, "According to"], [/\bf there is joy/g, "If there is joy"],
  [/ixxxii-Ixxxy\. /g, ""], [/subvert-ing/g, "subverting"], [/Propitiation ;/g, "Propitiation"], [/Baptism : /g, "Baptism: "], [/“import of this/g, "import of this"],
  [/in her pangs, se\b/g, "in her pangs, so"], [/themselves to the ie\b/g, "themselves to the priests"], [/hence cate must/g, "hence care must"],
  [/to thew own husbands/g, "to their own husbands"], [/according to thew works/g, "according to their works"], [/began te speak/g, "began to speak"], [/persons of ls brethren/g, "persons of his brethren"],
  [/appertain te /g, "appertain to "], [/\bta please\b/g, "to please"], [/when thow openest/g, "when thou openest"], [/shalt not le;/g, "shalt not lie;"], [/living for short time/g, "living for a short time"], [/\bIJ desire/g, "I desire"], [/aré essential/g, "are essential"],
  [/“T (Believe|am)\b/g, "“I $1"], [/\bIn\. What Respect/g, "In What Respect"], [/‘‘Hell”/g, "“Hell”"],
  // Specks after a paragraph's last mark.
  [/(?<=[.?!,])\s*(?:¢|“|-|\?b| b)$/g, ""], [/(?<=sinner\.)&/g, ""], 
  [/\by ou\b/g, "you"],
  // Paragraph ends where a footnote mark swallowed the period (read on pp. 80, 124, 169, 179, 308, 318, 478, 540, 568).
  [/(in this Article|no one knoweth|performing the ablution|easily understand|it is the sign|the body of Christ|you shall receive|and His glory|he may devour)$/g, "$1."],
  [/\bJ, he said/g, "I, he said"],
  [/should bé explained/g, "should be explained"],
  // Specks at a line end or start read as a dash, then the line-break hyphens left inside a word.
  [/\bof- being\b/g, "of being"], [/(?<=\S) - (?=\S)/g, " "], [/\n- /g, "\n"], [/([a-z])- (?=[a-z])/g, "$1"], [/me, a sinner Such/g, "me, a sinner. Such"],
  // Hyphens left inside a word.
  [/\b(im|sub|dis|em|ac)-(posed|verting|parted|abused|tresses|braces|corded)\b/g, "$1$2"],
  [/satis-—faction/g, "satisfaction"], [/dispo: sitions/g, "dispositions"], [/dis: positions/g, "dispositions"],
  // Footnote marks and specks.
  [/sanctity\. ees\b/g, "sanctity."], [/shut; 2 or,/g, "shut; or,"], [/closed; 18 the/g, "closed; the"], [/Corinthians 7 and/g, "Corinthians and"],
  [/Thessalonians\.2”7\./g, "Thessalonians.”"], [/I go\.4,/g, "I go."], [/trumpets, signals 4 and/g, "trumpets, signals and"], [/health of the soul\.24,/g, "health of the soul."],
  [/St\. Augustine 2\? observes/g, "St. Augustine observes"], [/Christ 7 and/g, "Christ and"], [/womb; 198 so,/g, "womb; so,"], [/water; 1 and/g, "water; and"],
  [/Christian\.2,/g, "Christian."], [/Christ\.22,/g, "Christ."], [/St\. Denis 49 divinely/g, "St. Denis divinely"], [/devils 48 must/g, "devils must"],
  [/hosts\.1!/g, "hosts."], [/need; 1” for/g, "need; for"], [/heaven”; 7 no/g, "heaven”; no"], [/Timothy 2” he/g, "Timothy he"], [/Apostles; 7 while/g, "Apostles; while"],
  [/Moses 2’ it/g, "Moses it"], [/Pharaoh 8 and/g, "Pharaoh and"], [/Ambrose 2 and/g, "Ambrose and"], [/Elias 1 and/g, "Elias and"], [/obeyed; 1 and/g, "obeyed; and"],
  [/glory\.2,/g, "glory."], [/death\.22,/g, "death."], [/God\.12,/g, "God."], [/thy sight\.2\./g, "thy sight."], [/would not\. eat; 12 and/g, "would not eat; and"],
  [/Father\.” 4 The/g, "Father.” The"], [/brethren\.’ 4 And/g, "brethren.’ And"], [/66 Our”/g, "“Our”"], [/cross; 1 finally/g, "cross; finally"],
  [/mother; 8 that/g, "mother; that"], [/([;’]) (?:1"?|18|8) (?=Lead|Direct|Teach|Give|and again)/g, "$1 "], [/in her\.5t/g, "in her."],
  [/(saith the Lord|spirits and live|is my fear)\? [17]\?/g, "$1?"], [/\bt and St\. Augustine\? testif/g, " and St. Augustine testif"],
  [/PRAYER IN GENERAL as ies /g, ""], [/our lips ce AMEN oe 587 express/g, "our lips express"], [/in thew|James i\. 27\.+ Uxorem\./g, ""], [/ James i\. 27\./g, ""],
  [/(?<!\.)\.\.(?![.\w])/g, "."], [/([.,]),/g, "$1"], [/,\./g, "."],
];
const fixed = new Set<RegExp>();
const proofed = new Set<number>();
function proof(s: string) {
  for (let i = 0; i < PROOF.length; i++) {
    const [a, b] = PROOF[i];
    // "tf" for "if" is a whole word only.
    const next = /^[Tt]f$/.test(a) ? s.replace(new RegExp(`\\b${a}\\b`, "g"), b) : s.split(a).join(b);
    if (next === s) continue;
    s = next;
    proofed.add(i);
  }
  return s;
}
/**
 * Sweeps over every paragraph: punctuation that no printing has (footnote marks and specks read as signs), the
 * diaeresis read as an acute, and a closing single quote where none was opened.
 */
function tidy(s: string) {
  let t = s
    .replace(/¢/g, "")
    .replace(/\?{2,}/g, "?")
    .replace(/[.,];/g, ";")
    .replace(/;\?/g, ";")
    .replace(/,[?!]/g, ",")
    .replace(/\.[:;](?=\s|$)/g, ".")
    .replace(/é(?=[ée])|(?<=[Pp]re|[Rr]e|co)é/g, "ë")
    .replace(/(?<=\b(?:[Pp]r|[Rr]))eé/g, "eë")
    .replace(/'/g, "’")
    .replace(/[ \t]{2,}/g, " ");
  let open = 0;
  t = t.replace(/[‘’]/g, (q, i: number) => {
    if (q === "‘") return open++, q;
    // An apostrophe inside a word or after a plural (saints’) stays.
    if (/[A-Za-z]/.test(t[i + 1] ?? "") || /s/.test(t[i - 1] ?? "")) return q;
    if (open) return open--, q;
    return /[.,;:!?]/.test(t[i - 1] ?? "") || /\s/.test(t[i - 1] ?? " ") ? "" : q;
  });
  return t.replace(/^[ \t]+/gm, "").replace(/[ \t]{2,}/g, " ");
}
function fix(s: string) {
  for (const [re, to] of FIX) {
    const t = s.replace(re, to);
    if (t !== s) fixed.add(re);
    s = t;
  }
  return s;
}

/**
 * Proof-reading corrections: [as the OCR has it, as printed]. Found by collating the 1923 text word by word with a
 * second, independent scan and OCR (catechismofcounc0000pope, the 1934 edition); doubtful places read on the 1923
 * page images. Plain string replacements, applied last.
 */
const PROOF: [string, string][] = [
  ['the Lord. has', 'the Lord has'],
  ['abandonment of.the', 'abandonment of the'],
  ['this mystery-For', 'this mystery. For'],
  ['to the. manner', 'to the manner'],
  ['Abba (Father) For', 'Abba (Father). For'],
  ['by an-eternal', 'by an eternal'],
  ['the truth On', 'the truth. On'],
  ['forth children" Mary', 'forth children." Mary'],
  ['us than-in', 'us than in'],
  ['power of. the', 'power of the'],
  ['is holy Our', 'is holy. Our'],
  ['glory and. immortality', 'glory and immortality'],
  ['with jubilee The', 'with jubilee. The'],
  ['the morning This', 'the morning. This'],
  ['nature, and. enables', 'nature, and enables'],
  ['knowledge and. possession', 'knowledge and possession'],
  ['one spirit Thus', 'one spirit. Thus'],
  ['until they. repent', 'until they repent'],
  ['the church Here', 'the church. Here'],
  ['most miserable These', 'most miserable. These'],
  ['the faithful. may', 'the faithful may'],
  ['Jesus Christ Very', 'Jesus Christ. Very'],
  ['of life Here', 'of life. Here'],
  ['on this. subject', 'on this subject'],
  ['new paste He', 'new paste. He'],
  ['Holy Ghost It', 'Holy Ghost. It'],
  ['and grace-of', 'and grace of'],
  ['an irregularity According', 'an irregularity. According'],
  ['weak among. you', 'weak among you'],
  ['of Christ To', 'of Christ. To'],
  ['form; so. likewise', 'form; so likewise'],
  ['do not-fear', 'do not fear'],
  ['Species\nIt.is', 'Species\nIt is'],
  ['Eucharist ought. to', 'Eucharist ought to'],
  ['will then. see', 'will then see'],
  ['heart, so. the', 'heart, so the'],
  ['whole heart Of', 'whole heart. Of'],
  ['was a-sinner', 'was a sinner'],
  ['stories told. for', 'stories told for'],
  ['in His-name', 'in His name'],
  ['upon earth. shall', 'upon earth shall'],
  ['reasonable service” And', 'reasonable service.” And'],
  ['the church And', 'the church. And'],
  ['singular gravity. and', 'singular gravity and'],
  ['the Lord Since', 'the Lord. Since'],
  ['the written. as', 'the written, as'],
  ['give us. by', 'give us by'],
  ['not to. walk', 'not to walk'],
  ['the warning-example', 'the warning example'],
  ['in this. life', 'in this life'],
  ['him or-her', 'him or her'],
  ['of life.and', 'of life and'],
  ['ought to. imitate', 'ought to imitate'],
  ['on the. point', 'on the point'],
  ['an injury We', 'an injury. We'],
  ['is often-still', 'is often still'],
  ['But when.we', 'But when we'],
  ['the good. that', 'the good that'],
  ['Saviour has-placed', 'Saviour has placed'],
  ['and profane.it', 'and profane it'],
  ['that field He', 'that field. He'],
  ['neither he.that', 'neither he that'],
  ['means to. be', 'means to be'],
  ['who, though. nothing', 'who, though nothing'],
  ['of hosts They', 'of hosts. They'],
  ['appetite to. lusts', 'appetite to lusts'],
  ['into heaven He', 'into heaven. He'],
  ['to God. in', 'to God in'],
  ['his deliverer. he', 'his deliverer he'],
  ['evi dent', 'evident'],
  ['profess-ing', 'professing'],
  ['Where-fore', 'Wherefore'],
  ['ex-pounded', 'expounded'],
  ['manifest-ing', 'manifesting'],
  ['disregard-ing', 'disregarding'],
  ['out-stepping', 'outstepping'],
  ['be-comes', 'becomes'],
  ['govern-ing', 'governing'],
  ['de-creed', 'decreed'],
  ['our’Lord', 'our Lord'],
  ['tf', 'if'],
  ['con-sciences', 'consciences'],
  ['attain-ing', 'attaining'],
  ['Who-soever', 'Whosoever'],
  ['who-soever', 'whosoever'],
  ['en-forces', 'enforces'],
  ['out-step', 'outstep'],
  ['obtain-ing', 'obtaining'],
  ['great-est', 'greatest'],
  ['un-believers', 'unbelievers'],
  ['assail-ing', 'assailing'],
  ['Tf', 'If'],
  ['of life? For', 'of life. For'],
  ['and learning? But', 'and learning. But'],
  ['of Christ! the', 'of Christ the'],
  ['undivided Trinity—of', 'undivided Trinity,—of'],
  ['Among: the', 'Among the'],
  ['of God; ” to', 'of God; to'],
  ['Moreover:as', 'Moreover as'],
  ['the earth, And', 'the earth. And'],
  ['ordinary attention, Looking', 'ordinary attention. Looking'],
  ['true Church, That', 'true Church. That'],
  ['illustrated in. Scripture', 'illustrated in Scripture'],
  ['It was. His', 'It was His'],
  ['St. Denis? also', 'St. Denis also'],
  ['he says" that', 'he says that'],
  ['unto salvation? By', 'unto salvation. By'],
  ['becomes a. Sacrament', 'becomes a Sacrament'],
  ['of Christ,“ who', 'of Christ, who'],
  ['of life? Thus', 'of life. Thus'],
  ['and righteousness, Nay', 'and righteousness. Nay'],
  ['Baptism a:second', 'Baptism a second'],
  ['of Caesarea” also', 'of Caesarea also'],
  ['his fellows; and', 'his fellows, and'],
  ['of God; but', 'of God, but'],
  ['of believers As', 'of believers. As'],
  ['Damasus, Innocent” and', 'Damasus, Innocent and'],
  ['the end As', 'the end. As'],
  ['different qualities—some', 'different qualities,—some'],
  ['St. Chrysostom? also', 'St. Chrysostom also'],
  ['St. Cyprian; ”? next', 'St. Cyprian; next'],
  ['after consecration, This', 'after consecration. This'],
  ['for common, food', 'for common food'],
  ['admirable change. “As', 'admirable change. As'],
  ['rightly called ” transformations', 'rightly called transformations'],
  ['or two “points', 'or two points'],
  ['St. Cyprian” records', 'St. Cyprian records'],
  ['the Church, With', 'the Church. With'],
  ['insane and, incapable', 'insane and incapable'],
  ['already baptized". The', 'already baptized. The'],
  ['sin for: the', 'sin for the'],
  ['the priest These', 'the priest. These'],
  ['former habits, The', 'former habits. The'],
  ['out many; devils', 'out many devils'],
  ['Sacrament of. Orders', 'Sacrament of Orders'],
  ['called nuptials,“ because', 'called nuptials, because'],
  ['one flesh, This', 'one flesh. This'],
  ['the Church; ” and', 'the Church; and'],
  ['when by. His', 'when by His'],
  ['two sides? and', 'two sides, and'],
  ['for thee Among', 'for thee. Among'],
  ['swear by.God', 'swear by God'],
  ['of darkness; The', 'of darkness: The'],
  ['what the:-Jews', 'what the Jews'],
  ['from others? The', 'from others The'],
  ['upon a: thief', 'upon a thief'],
  ['the people? Of', 'the people. Of'],
  ['the truth? This', 'the truth This'],
  ['of heaven? Again', 'of heaven. Again'],
  ['over thee? And', 'over thee. And'],
  ['Realize That. We', 'Realize That We'],
  ['and condition? unhappy', 'and condition, unhappy'],
  ['and love, The', 'and love. The'],
  ['lust, etc; if', 'lust, etc.; if'],
  ['the Lord’s. Prayer', 'the Lord’s Prayer'],
  ['the sabbath” St', 'the sabbath. St'],
  ['thus addressed: himself', 'thus addressed himself'],
  ['are all, things', 'are all things'],
  ['my mouth, against', 'my mouth; against'],
  ['fiery furnace,” whom', 'fiery furnace, whom'],
  ['and thou shalt he in wait for', 'and thou shalt lie in wait for'],
  ['be necessary to how that this is', 'be necessary to show that this is'],
  ['sign of the Iv Passion of Christ', 'sign of the Passion of Christ'],
  ['uttering falsehood inflicts es serious injury on', 'uttering falsehood inflicts very serious injury on'],
  ['eyes the evil eS of its indulgence', 'eyes the evil consequences of its indulgence'],
  ['He will send lis fury in no', 'He will send his fury in no'],
  ['I will confess lis name before my', 'I will confess his name before my'],
  ['wife.it Justly', 'wife. Justly'],
  ['of these that are in heaven', 'of those that are in heaven'],
  ['St. John i in', 'St. John in'],
  ['for ever. i Nay', 'for ever. Nay'],
  ['Ireneus', 'Irenæus'],
  ['not ail one', 'not all one'], ['beyond ail doubt', 'beyond all doubt'], ['lightly ail the', 'lightly all the'], [' Jf ', ' If '],
  ['alter lis understanding', 'alter his understanding'], ['in lis heart', 'in his heart'], ['and lis justice', 'and his justice'],
  ['powers or see for, as', 'powers or authority, for, as'], ['words om earth', 'words on earth'], ['forgive es your', 'forgive you your'], ['battle. WHence', 'battle. Whence'],
  ['it i; not', 'it is not'],
  ['holiness, the wit: Pet. child', 'holiness, the child'],
  ['given to us.i?', 'given to us.'], ['the words. which', 'the words which'], ['to ourselves. whether', 'to ourselves whether'],
  ['St. Jerome.s It', 'St. Jerome. It'], ['pride. ambition', 'pride, ambition'],
  ['condemnation “OUR FATHER” die pronounced', 'condemnation pronounced'], ['“OUR FATHER” sor But', 'But'],
  ['forth children." Mary', 'forth children. Mary'], ['from the dead," and', 'from the dead, and'], ['of me." For', 'of me. For'],
  ['done evil; " nor', 'done evil; nor'], ['judgment; " If', 'judgment; If'], ['bear it away;!', 'bear it away;'],
  ['Council of Trent! has', 'Council of Trent has'], ['send you..... Receive', 'send you. Receive'], ['cloth and ashes.“', 'cloth and ashes.'],
  // The one bracketed restoration and the one [sic] (both named in the catalog's licence note).
  ['if not called by thee?', '[How could any thing endure, if thou wouldst not? or be preserved,] if not called by thee?'],
  ['Sacrament of Extreme Unction, it is', 'Sacrament of Extreme Unction [sic], it is'],
  // "ft" read as "if" or "ii".
  ['St..Luke', 'St. Luke'],
  ['r-ceive', 'receive'], ['Jf, says Jacob', 'If, says Jacob'], ['Jn whom', 'In whom'], ['Petilianthe Donatist', 'Petilian the Donatist'],
  // Footnote marks (a small raised letter or number) read as "?"; checked against the page images.
  ['lawful church.?, The', 'lawful church. The'],
  ['their Father? To remove', 'their Father. To remove'],
  ['those that perish?', 'those that perish.'],
  ['the gift of God?', 'the gift of God.'],
  ['of Catholic faith?', 'of Catholic faith.'],
  ['even unto death?', 'even unto death.'],
  ['them in himself?', 'them in himself.'],
  ['seeking a country? and', 'seeking a country and'],
  ['is in heaven?', 'is in heaven.'],
  ['supreme love for us?', 'supreme love for us.'],
  ['from on high.”?', 'from on high.”'],
  ['grace of Baptism?', 'grace of Baptism.'],
  ['or conducted? to', 'or conducted to'],
  ['is likely?', 'is likely.'],
  ['holy Council? (of', 'holy Council (of'],
  ['train her offspring?', 'train her offspring.'],
  ['the prophets.”?', 'the prophets.”'],
  ['lusts of the flesh?', 'lusts of the flesh.'],
  ['deceiveth not?', 'deceiveth not.'],
  ['and judgment? is', 'and judgment is'],
  ['go with him two?', 'go with him two.'],
  ['than Abel?', 'than Abel.'],
  ['never sin? As', 'never sin. As'],
  ['person may require?', 'person may require.'],
  ['thy neighbour”?', 'thy neighbour”'],
  ['the prayers of men?', 'the prayers of men.'],
  ['countenance.?.', 'countenance.'],
  ['I will rest?', 'I will rest.'],
  ['of the unbelieving?', 'of the unbelieving.'],
  ['word of life? and', 'word of life: and'],
  ['kingdom of heaven? Consequently', 'kingdom of heaven. Consequently'],
  ['are forgiven?', 'are forgiven.'],
  ['Us and our\nNeed of Him', 'Us and our Need of Him'],
  ['his deliverer he ascribes', 'his deliverer, he ascribes'],
  ['like unto himself. And a little', 'like unto himself.” And a little'],
  ['Against the Devil .', 'Against the Devil'], ['Jf, He says', 'If, He says'],
  ['Commandment: “Honour” After', 'Commandment: “Honour”\nAfter'],
  ['“Thou shalt not kill’', '“Thou shalt not kill”'],
  ['“Thou shalt not steal’', '“Thou shalt not steal”'],
  ['.!', '.'], ['.?', '.'],
  // Quotation marks checked on the page images.
  ['“Different Abodes Called “Hell”', 'Different Abodes Called “Hell”'],
  ['Thessalonians.” And Peter', 'Thessalonians. And Peter'],
  ['to the flesh, but putting off', 'to the flesh,” but putting off'],
  ['without measure,“ there', 'without measure, there'],
  ['reasonable service.” And long', 'reasonable service. And long'],
  ['and multiply’; and also', 'and multiply”; and also'],
  ['has fulfilled the law. Hence', 'has fulfilled the law.” Hence'],
  ['to the Lord’; but', 'to the Lord”; but'],
  ['“yea, yea’; “no, no’;', '“yea, yea”; “no, no”;'],
  ['and sanctified it.', 'and sanctified it.”'],
  ['What is usury? was', 'What is usury?” was'],
  ['Here I am’;', 'Here I am”;'],
  ['“it is’;', '“it is”;'],
  ['““Our”', '“Our”'],
  ['my brethren. And long', 'my brethren.” And long'],
  ['“This Day\n', '“This Day”\n'],
  ['am innocent’;', 'am innocent”;'],
  ['“I repent, forgive', '“I repent,” forgive'],
  ['pastor and teacher.”', 'pastor and teacher.'],
  // Full stops and commas lost beside footnote marks.
  ['despiseth met These', 'despiseth me. These'],
  ['in the church Finally', 'in the church. Finally'],
  ['be no end This', 'be no end. This'],
  ['for our sins There is', 'for our sins. There is'],
  ['consummation come The', 'consummation come. The'],
  ['has departed’ To', 'has departed. To'],
  ['beguile his soul Or', 'beguile his soul. Or'],
  ['and unhappy He that', 'and unhappy. He that'],
  ['shall live Such', 'shall live. Such'],
  ['hell fire From', 'hell fire. From'],
  ['from others The Sacred', 'from others. The Sacred'],
  ['have stolen If', 'have stolen. If'],
  ['in thy bag Do', 'in thy bag. Do'],
  ['the truth This practice', 'the truth. This practice'],
  ['in my hands Although', 'in my hands. Although'],
  ['not one For', 'not one. For'],
  ['divinity But', 'divinity. But'],
  ['Going... teach', 'Going,... teach'],
  ['all things... and their', 'all things,... and their'],
  ['chastisement... then', 'chastisement,... then'],
  // Headings the scan ran into the text: a line of their own (U+2029 splits the paragraph where mid-paragraph).
  ['Conception and Nativity The mysteries', 'Conception and Nativity\nThe mysteries'],
  ['God the Father Almighty” The words', 'God the Father Almighty”\nThe words'],
  ['an Article of the Creed Wisely, therefore', 'an Article of the Creed\nWisely, therefore'],
  [' Certain Divine Works are Appropriated to the Holy Ghost. It is also', '\u2029Certain Divine Works are Appropriated to the Holy Ghost\nIt is also'],
  [' Ceremonies Used in the Administration of the Sacraments To (', '\u2029Ceremonies Used in the Administration of the Sacraments\nTo ('],
  ['Sacraments Profitable On the subject', 'Sacraments Profitable\nOn the subject'],
  [' Duties of the Confessor towards Various Classes of Penitents Having', '\u2029Duties of the Confessor towards Various Classes of Penitents\nHaving'],
  ['Constituted by the Consent Hence pastors', 'Constituted by the Consent\nHence pastors'],
  ['to Keep these Commandments In order', 'to Keep these Commandments\nIn order'],
  ['The Commandment which forbids us to covet the goods of our', '“His Wife”\nThe Commandment which forbids us to covet the goods of our'],
  ['“Bread” When', '“Bread”\nWhen'],
  ['“Us” But why', '“Us”\nBut why'],
  ['should be Offered Since, however', 'should be Offered\nSince, however'],
  ['with this Word To us also', 'with this Word\nTo us also'],
  ['What His Grace Has\nBut, such', 'What His Grace Has Begun\nBut, such'],
  // Dash residue and other marks (checked on the images).
  ['confess—xiii, that', 'confess that'],
  ['Holy Ghost... We read', 'Holy Ghost. We read'],
  ['God? —we', 'God?—we'],
  ['them-—an', 'them—an'],
  ['ours-——but', 'ours—but'],
  ['living creatures, It is', 'living creatures. It is'],
  ['-Thus the words', 'Thus the words'],
  ['Finally, -we are', 'Finally, we are'],
  ['Waters,—also', 'Waters, also'],
  ['of examples.—Abraham', 'of examples. Abraham'],
];

/** A printed section heading in normal capitals ("NAMES OF SORROW FOR SIN" → "Names of Sorrow for Sin"). */
const SMALL = new Set("a an and as at be by for from in is its not of on or our the to unto with".split(" "));
function heading(h: string) {
  let t = h.replace(/\s+/g, " ").replace(/^[\s.'’‘]+(?=[A-Z“])/, "").replace(/\s+\d{1,3}$/, "").trim();
  if (caps(t) > 0.75) t = t.toLowerCase().replace(/(^|[\s“‘(—-])([a-z][a-z’']*)/g, (m, p, w, i) => (i > 0 && SMALL.has(w) && !/[:“]\s*$/.test(t.slice(0, i)) ? p + w : p + w[0].toUpperCase() + w.slice(1)));
  t = t.replace(/^[‘’“]{2}/, "“").replace(/\s*[™|]+$/, "");
  // An opening quotation mark the OCR lost.
  return t.includes("”") && !t.includes("“") ? `“${t}` : t;
}

async function main() {
  vocab = new Set(Object.keys(JSON.parse(await readFile(path.join(ROOT, "data", "words", "freq-en.json"), "utf8"))));
  const xml = await readFile(path.join(RAW, "catechismofcounc0000jose_djvu.xml"), "utf8");
  const objs = xml.split("<OBJECT ").slice(1);
  const seen = new Map<string, number>();
  for (const m of xml.matchAll(/>([A-Za-z]{2,})[.,;:]?<\/WORD>/g)) seen.set(m[1].toLowerCase(), (seen.get(m[1].toLowerCase()) ?? 0) + 1);
  common = new Set([...seen].filter(([, n]) => n >= 5).map(([w]) => w));
  const pages: { leafNum: number; pageNumber: string }[] = JSON.parse(await readFile(path.join(RAW, "jose_pages.json"), "utf8")).pages;
  const leaf = (p: number) => {
    const q = pages.find((x) => x.pageNumber === String(p));
    if (!q) throw new Error(`no leaf for page ${p}`);
    return q.leafNum;
  };
  // Printed page 1 is the opening of the Catechism's introduction; its leaves run on without gaps.
  const offset = leaf(141) - 141 - 1; // leafNum counts from 1, the objects from 0
  const items: Item[] = [];
  for (let p = 1; p < END_PAGE; p++) items.push(...pageItems(pageLines(objs[p + offset]), p));

  // Where each chapter starts.
  const starts = CHAPTERS.map(([, , page, title, re]) => {
    if (!re) return items.findIndex((x) => x.page >= page);
    const i = items.findIndex((x) => x.page >= page - 1 && x.page <= page + 1 && x.head !== undefined && re.test(x.head));
    if (i >= 0) return i;
    console.log(`  ! no opening heading for "${title}" (p. ${page}); starting at the top of the page`);
    return items.findIndex((x) => x.page >= page);
  });

  await resetVersion(WORK, VERSION);
  let total = 0;
  for (let c = 0; c < CHAPTERS.length; c++) {
    const [book, chapter, , title] = CHAPTERS[c];
    const slice = items.slice(starts[c], starts[c + 1] ?? items.length);
    const paras: { heads: string[]; lines: string[] }[] = [];
    let heads: string[] = [];
    let opening = true;
    let inTitle = false;
    let headY = 0;
    // Under its display title a commandment or petition prints its own words, in quotation marks, before the first
    // heading: they are a paragraph of their own.
    let quoting = (book === "part-3" || book === "part-4") && chapter > 1;
    const quote: string[] = [];
    for (const x of slice) {
      // The chapter's display heading (large capitals; an article's words in small capitals) is its title. The small
      // headings below it are lower (under 32 scan pixels) and are kept.
      if (opening) {
        const t = x.head ?? x.text!;
        if (inTitle || ((x.h ?? 0) >= 32 && caps(t) > 0.6) || /^\W*(ARTICLE|PART\b|Issued by|.?AND IN J|VircIn Mary)/.test(t)) {
          inTitle = /“/.test(t) ? !/”/.test(t) : inTitle && !/”/.test(t);
          continue;
        }
        opening = false;
      }
      if (quoting) {
        const t = x.head ?? x.text!;
        // Once the quotation has closed, a heading is a heading, even one that quotes a few of its words.
        if (x.head === undefined || ((x.h ?? 0) >= 32 && !/”[^\p{L}]{0,5}$/u.test(quote.at(-1) ?? ""))) {
          quote.push(t);
          continue;
        }
        quoting = false;
        if (quote.length) paras.push({ heads: [], lines: [...quote] });
      }
      if (x.head !== undefined) {
        // The second line of a heading printed on two lines: close below the first, in the same kind of type.
        const prev = heads.at(-1);
        if (prev && (/\b(Love for Us and our|Commandments are|out of the)$/.test(prev) || (x.y! > headY && x.y! - headY < 80 && !/[:”"]$/.test(prev) && caps(prev) > 0.75 === caps(x.head) > 0.75)))
          heads[heads.length - 1] = prev.endsWith("-") ? prev.slice(0, -1) + x.head : `${prev} ${x.head}`;
        else heads.push(x.head);
        headY = x.y!;
        continue;
      }
      // A paragraph cannot stop in mid-sentence: an indent after an unfinished line is a page or quotation break.
      const prev = paras[paras.length - 1]?.lines.at(-1) ?? "";
      const unfinished = /([a-z,;]|[a-z]-)\W{0,3}$/.test(prev) && !/[.?!:]\W{0,4}$/.test(prev);
      if (heads.length || (x.indent && !unfinished) || !paras.length) paras.push({ heads, lines: [] });
      heads = [];
      paras[paras.length - 1].lines.push(x.text!);
    }
    // A U+2029 put in by PROOF splits off a quoted heading that the OCR ran on inside the paragraph before it.
    const out = paras.flatMap((p) => proof(tidy(fix([...p.heads.map(heading), clean(joinLines(p.lines))].join("\n")))).split("\u2029"))
      // No paragraph in the print ends on a comma or semicolon: those are full stops the OCR misread (checked on the images).
      .map((s) => s.replace(/(?<=\.)[—,;]$/, "").replace(/[,;]$/, "."))
      // A lone opening single quote with no closing one anywhere after it is a speck before the word.
      .map((s) => (/’(?![A-Za-z])/.test(s) ? s : s.replace(/‘/g, "")));
    await writeChapter(WORK, VERSION, book, chapter, numbered(out), undefined, title);
    total += out.length;
    console.log(`${book} ${chapter}: ${out.length}`);
  }
  for (const [re] of FIX) if (!fixed.has(re)) console.log(`  ! unused fix ${re}`);
  PROOF.forEach(([a], i) => proofed.has(i) || console.log(`  ! unused proof ${JSON.stringify(a)}`));
  console.log(`specks dropped:\n  ${dropped.join("\n  ")}`);
  console.log(`${WORK}/${VERSION}: ${CHAPTERS.length} chapters, ${total} paragraphs`);
}

main();

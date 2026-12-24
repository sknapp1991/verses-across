/**
 * The Authorised Daily Prayer Book of the United Hebrew Congregations of the British Empire, with S. Singer's English
 * translation (ninth edition, London: Eyre and Spottiswoode, 1912): the weekday services. Public domain in the United
 * States (published 1912; Singer died in 1906).
 *
 *   npx tsx scripts/import-siddur.ts
 *
 * One book ("weekday"), five chapters: Morning, Afternoon and Evening Services, Grace after Meals, Prayers before
 * Retiring to Rest at Night. A verse is a prayer or printed paragraph; the print's instructions stand as lines at the
 * head of the prayer they belong to; [bracketed] headings are traditional names supplied here. Instructions are kept out of the
 * verse's words, in `ins` (HEADING, BODY_INSTRUCTIONS); printed headings and titles stay in the words. English only: the
 * Hebrew on the facing pages has no usable OCR. Left out: footnotes (other than the prayers printed there), the readings
 * after the morning service (pp. 87-93), the Sabbath and festival services, the rest of the book. Pirke Aboth is on the
 * site already (Mishnah, Gorfinkle 1913).
 *
 * Read: archive.org's OCR of AuthorisedDailyPrayerBook9thEdition1912 (djvu.xml), each word settled by a vote with the
 * second OCR of the same page images (theauthoriseddai00unknuoft: the same scan, not a second copy) and Windows' OCR of
 * them; compared with the OCR of the 1904 printing (authoriseddailyp00sing); doubts settled on the images (MARKS, FIXES). Raw downloads and dumps: data/raw/siddur/. data/raw/siddur/winocr.txt is made with
 * scripts/windows-ocr.ps1 on the base scan's pages in PARTS, rendered at 300 dpi grey.
 * → data/texts/siddur/singer/weekday/<n>.json
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cached, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";
import { englishVocab } from "./lib/ocr-merge";
import { djvuLines, hyphenRule, lineWords, quotes, settle, tokens, type DLine, type Witness } from "./lib/ocr-settle";

const RAW = "siddur";
const rawPath = (...p: string[]) => path.join(ROOT, "data", "raw", RAW, ...p);

/**
 * The base upload's OCR and the OCR of a second upload of the same page images. A third reading is Windows' own OCR
 * of those page images (scripts/windows-ocr.ps1, one block per English page, data/raw/siddur/winocr.txt).
 * (archive.org's third upload of this edition was OCR'd as Hebrew only: its English is no use.)
 */
const BASE: [string, string] = ["AuthorisedDailyPrayerBook9thEdition1912", "Authorised Daily Prayer Book (9th Edition, 1912)"];
const WITS: [string, string][] = [["theauthoriseddai00unknuoft", "theauthoriseddai00unknuoft"]];
const xml = ([id, stem]: [string, string]) =>
  cached(`${RAW}/scans`, `${id}_djvu.xml`, `https://archive.org/download/${id}/${encodeURIComponent(`${stem}_djvu.xml`)}`);

const range = (a: number, b: number) => Array.from({ length: (b - a) / 2 + 1 }, (_, i) => a + 2 * i);
/** The English pages (place in the base scan's PDF, from 0) of each part of the book used. */
const PARTS = {
  morning: range(18, 188),
  afternoon: [202],
  evening: range(204, 228),
  grace: range(578, 594),
  night: range(608, 616),
  // Psalm xxix (p. 111), which the evening service names by its page
  psalm29: [236],
};

type Para = { id: string; page: number; small: boolean; centred: boolean; on: boolean; lines: DLine[] };

const median = (xs: number[]) => xs.slice().sort((a, b) => a - b)[xs.length >> 1];

/** A page's lines without the running head and the printer's signature, gathered into paragraphs. */
function paragraphs(page: number, all: DLine[]): Para[] {
  let ls = all.slice().sort((a, b) => a.top - b.top);
  ls = ls.filter((l, i) => {
    const t = l.t.replace(/\s+/g, " ").trim();
    if (i < 3 && l.top < 420 && /(SERV[IL1f]CE\.|AFTER MEALS\.|REST AT NIGHT|^\S{0,4}$)/i.test(t) && !/WEEKDAYS|BEFORE AND/.test(t)) return false;
    if (i > ls.length - 3 && /^[A-Z] ?[2-4]?$|^\S{1,2} ?\S?$/.test(t)) return false;
    return true;
  });
  if (!ls.length) return [];
  const long = ls.filter((l) => l.t.length > 40);
  const use = long.length > 4 ? long : ls;
  const left = median(use.map((l) => l.x).sort((a, b) => a - b).slice(0, Math.ceil(use.length * 0.6)));
  const right = median(use.map((l) => Math.max(...l.boxes.map((b) => b[2]))));
  const step = median(ls.slice(1).map((l, i) => l.top - ls[i].top).filter((d) => d > 20)) || 80;
  const bodyH = median(use.map((l) => l.h));
  const out: Para[] = [];
  let prev: DLine | undefined;
  for (const [i, l] of ls.entries()) {
    const r = Math.max(...l.boxes.map((b) => b[2]));
    const centred = l.x - left > 90 && right - r > 90 && Math.abs(l.x - left - (right - r)) < 120;
    const small = l.h < bodyH * 0.86;
    // the margin beside this line (the pages are a little askew): the leftmost of the lines around it
    const margin = Math.min(...ls.slice(Math.max(0, i - 5), i + 6).map((x) => x.x));
    const indented = l.x - margin > 38;
    const gap = !!prev && l.top - prev.top > step * 1.45;
    // (a page's first line, set full out, goes on from the page before)
    if (!prev || indented || gap) out.push({ id: `${page}.${out.length + 1}`, page, small, centred, on: !prev && !indented, lines: [l] });
    else out.at(-1)!.lines.push(l);
    prev = l;
  }
  return out;
}

async function read() {
  const base = djvuLines(await xml(BASE));
  const wits = await Promise.all(WITS.map(async (w) => djvuLines(await xml(w))));
  const vocab = await englishVocab();
  const winocr = new Map(
    readFileSync(rawPath("winocr.txt"), "utf8")
      .split("### pdf page ")
      .slice(1)
      .map((b) => {
        const [head, ...rows] = b.split(/\r?\n/);
        return [+head, rows.map((r) => r.split("\t")[1] ?? "").join("\n")] as const;
      }),
  );
  const wordSet = (ls: DLine[]) => new Set(ls.flatMap((l) => l.t.toLowerCase().match(/[a-z]{4,}/g) ?? []));
  const witSets = wits.map((pages) => pages.map(wordSet));
  const pageText = (pages: DLine[][], p: number) => pages[p].slice().sort((a, b) => a.top - b.top).map((l) => l.t).join("\n");
  const dump: string[] = [];
  const doubts: string[] = [];
  const text = new Map<string, string>();
  const on = new Set<string>();
  const order: Record<string, string[]> = {};
  const scans: { page: number; words: string }[] = [];
  for (const [part, pages] of Object.entries(PARTS)) {
    dump.push(`\n=== ${part}`);
    order[part] = [];
    for (const p of pages) {
      const mine = wordSet(base[p]);
      // the same page in each other scan: the one sharing the most words
      const texts = wits.map((ws, k) => {
        let best = 0;
        let at = -1;
        for (let q = 0; q < ws.length; q++) {
          let n = 0;
          for (const w of witSets[k][q]) if (mine.has(w)) n++;
          const score = n / (mine.size + witSets[k][q].size - n || 1);
          if (score > best) [best, at] = [score, q];
        }
        if (best < 0.45) console.log(`page ${p}: witness ${k} weak match ${best.toFixed(2)} (page ${at})`);
        return pageText(ws, at);
      });
      const win = winocr.get(p);
      if (win === undefined) throw new Error(`no Windows OCR for page ${p}`);
      texts.push(win);
      scans.push({ page: p, words: win });
      const paras = paragraphs(p, base[p]);
      const lines = paras.flatMap((q) => q.lines.map((l) => ({ t: l.t, kind: q.id })));
      const join = hyphenRule(lines.map((l) => l.t).join("\n"), texts, vocab);
      const words = lineWords(lines, join);
      const witnesses: Witness[] = texts.map((t, k) => ({ name: WITS[k]?.[0] ?? "windows-ocr", words: tokens(t, join) }));
      const r = settle(words.map((w) => w.w), words.map(() => p), witnesses, vocab);
      for (const d of r.doubts) doubts.push(`${lines[words[d.at].line].kind}\t${d.kind}\t${d.base} → ${d.chosen || "(left out)"}\t(${d.readings.join(" | ")})`);
      const got = new Map<string, string[]>();
      words.forEach((w, i) => {
        const id = lines[w.line].kind;
        (got.get(id) ?? got.set(id, []).get(id)!).push(...r.out[i]);
      });
      for (const q of paras) {
        const t = quotes((got.get(q.id) ?? []).join(" ")).replace(/ +([,;:.!?])/g, "$1").replace(/ {2,}/g, " ").trim();
        if (!t) continue;
        text.set(q.id, t);
        order[part].push(q.id);
        if (q.on) on.add(q.id);
        dump.push(`${q.id}${q.centred ? " c" : ""}${q.small ? " s" : ""}${q.on ? " +" : ""}| ${t}`);
      }
    }
  }
  writeFileSync(rawPath("dump.txt"), dump.join("\n") + "\n");
  writeFileSync(rawPath("doubts.txt"), doubts.join("\n") + "\n");
  console.log(`${text.size} paragraphs, ${doubts.length} doubts`);
  return { text, on, order, scans };
}

// ───────────────────────────── the readers' tables ─────────────────────────────

/**
 * How the paragraphs make verses, read from the page images: "page.paragraph [flag] [> after] [| Name]".
 * No flag: a verse of its own. r / rn: a printed instruction or heading, set at the head of the verse after it.
 * l: a new line of the verse before. +: the verse before goes on. x: left out. n: a new verse though it heads a page.
 * "> id": moved to stand after that paragraph (the prints' footnote prayers, after the blessing their asterisk marks).
 * A Name is the prayer's traditional name, supplied here (not printed): it stands in [brackets].
 */
const MARKS = String.raw`
18.1 r
18.2 r
18.3 | Mah Tovu
18.4 l
18.5 l
18.6 x
18.7 | Yigdal
18.8 l
18.9 l
18.10 l
20.1 l
20.2 l
20.3 l
20.4 l
20.5 l
20.6 l
20.7 l
20.8 l
20.9 l
20.10 | Adon Olam
20.11 l
20.12 l
20.13 l
20.14 l
20.15 l
20.16 l
20.17 l
20.18 l
20.19 l
22.1 | Al Netilat Yadayim
22.2 | Asher Yatzar
22.3 | Blessings over the Law
22.6 | The Priestly Blessing
24.1 r
24.2 | Elu Devarim
24.3 | Elohai Neshamah
24.4 | The Morning Blessings
26.1 r
26.3 r
28.3 | Le'olam Yehe Adam
28.4 | Ribbon Kol Ha'olamim
30.4 | Shema
32.3 r
32.4 | The Daily Offering
34.2 r
34.4 r
34.5 r
34.7 r
34.8 r
36.2 r
36.3 | Eizehu Mekoman
40.2 r
40.3 | The Thirteen Principles of Rabbi Ishmael
42.3 r
42.5 r
44.2 r
44.4 x
46.1 r
46.3 r
46.6 r
46.7 +
46.9 | Pesukei d'Zimra / Baruch She'amar
48.2 r
48.3 | Hodu
54.1 rn
54.2 +
54.3 +
54.4 r
54.6 l
54.7 r
54.8 +
54.9 r
56.2 r
56.3 +
58.2 r
60.3 r
62.2 r
64.2 r
66.2 r
68.2 r
70.2 r
70.4 r
70.5 | Yehi Chevod
72.2 | Ashrei
72.3 r
74.2 l
74.3 r
76.2 r
78.1 r
78.3 r
80.2 r
80.4 l
80.6 r
80.7 r
80.8 | Vayevarech David
82.1 r
82.3 l
82.4 r
82.5 | The Song at the Sea
84.1 l
84.2 l
86.2 l
86.3 l
86.4 | Yishtabach
88.1 | Half Kaddish
88.2 l
88.3 l
88.4 x
88.5 | The Shema and its Blessings / Barechu
88.6 x
88.7 x
88.8 x
88.9 x
88.10 x
88.11 x
88.12 x
88.13 x
88.14 x
88.15 x
88.16 x
88.17 x
88.18 x
88.19 x
88.20 | Yotzer Or (the first blessing before the Shema)
92.6 | Ahavah Rabbah (the second blessing before the Shema)
94.2 r
94.3 r
94.4 | Shema
94.5 l
96.1 r
96.3 r
98.2 | Emet V'yatziv (the blessing after the Shema)
100.3 | Mi Chamochah
102.4 r
102.5 +
102.6 | Amidah
102.7 | Avot
102.8 r
102.11 | Gevurot
102.12 r
102.13 +
104.2 r
104.5 | Kedushat Hashem
104.7 r
104.8 +
104.9 | Kedushah
104.10 l
104.11 l
104.12 l
104.13 l
104.14 l
104.15 l
106.3 | Binah
106.4 r
106.7 | Teshuvah
106.8 | Selichah
106.9 l
108.1 | Geulah
108.2 r
108.3 +
108.5 | Refuah
108.7 | Birkat Hashanim
108.8 r
108.9 +
108.12 r > 108.5
108.13 > 108.12
110.1 | Kibbutz Galuyot
110.2 | Mishpat
110.4 | Birkat Haminim
110.5 | Tzaddikim
112.1 | Yerushalayim
112.3 | Malchut David
112.4 | Shomea Tefillah
112.5 r > 112.1
112.6 + > 112.5
112.7 > 112.6
112.8 x
114.2 | Avodah
114.3 r
114.4 +
114.6 l
114.7 l
114.8 l
114.9 r > 114.1
114.10 > 114.9
116.1 l
116.3 +
116.4 | Modim
116.5 | Modim d'Rabbanan
116.26 r
118.1 r
118.3 r
118.6 r
120.2 r
120.3 +
120.4 | The Priestly Blessing
120.5 r
120.6 +
120.7 | Sim Shalom
120.8 r
120.9 | Shalom Rav
122.1 r
122.4 | Elohai N'tzor
124.1 r
124.2 +
124.3 r
124.4 | Havineinu (the shortened Amidah)
124.5 l
124.6 l
124.7 l
124.8 +
124.9 r
124.10 +
124.11 | Avinu Malkeinu
116.6 x
116.7 x
116.8 x
116.9 x
116.10 x
116.11 x
116.12 x
116.13 x
116.14 x
116.15 x
116.16 x
116.17 x
116.18 x
116.19 x
116.20 x
116.21 x
116.22 x
116.23 x
116.24 x
116.25 x
124.12 l
124.13 l
124.14 l
124.15 l
124.16 l
124.17 l
124.18 l
124.19 l
124.20 l
126.1 l
126.2 l
126.3 l
126.4 l
126.5 l
126.6 l
126.7 l
126.8 l
126.10 l
126.12 l
126.9 x
126.11 x
126.13 x
126.14 x
126.15 x
126.16 x
126.17 x
126.18 x
126.19 x
126.20 x
126.21 x
126.22 x
126.23 x
126.24 x
126.25 x
126.26 x
126.27 x
126.28 x
126.29 x
126.30 x
126.31 x
126.32 x
126.33 x
126.34 x
126.35 x
126.36 x
126.37 l > 126.10
128.1 l
128.2 l
128.3 l
128.4 l
128.5 l
128.6 l
128.7 l
128.8 l
128.9 l
128.10 l
128.11 l
128.12 l
128.13 r
128.14 x
128.15 x
128.16 x
128.17 x
128.18 x
128.19 x
128.20 x
128.21 x
128.22 | Vehu Rachum
134.2 x
138.2 | Tachanun
138.6 r
138.7 x
140.2 r
140.3 +
140.4 +
142.8 | Shomer Yisrael
144.6 r
144.7 r
144.8 +
144.9 +
144.10 +
144.11 +
146.3 r
146.4 x
146.5 x
146.6 x
146.7 x
146.8 x
146.9 r
146.10 | Vayehi Binsoa
146.12 r
148.3 r
148.5 r
148.6 +
150.3 r
150.4 +
150.5 | The Blessing before the Reading of the Law
150.6 l
150.7 r
150.8 +
150.10 r
150.11 +
150.12 | The Blessing after the Reading of the Law
152.1 rn
152.2 +
152.3 +
152.4 | Birkat Hagomel
152.5 r
152.7 r
152.8 +
152.9 | V'zot Hatorah
152.10 r
152.11 +
152.12 +
154.1 x
154.5 r
154.6 | Yehalelu
154.7 l
154.8 r
156.2 r
156.3 +
156.4 | Uv'nucho Yomar
156.6 r
158.2 l
160.1 rn
160.2 +
160.3 +
160.4 r
160.6 | Uva L'tziyon
160.8 x
162.3 x
164.2 r
164.3 +
164.4 +
164.6 | Full Kaddish
164.7 l
164.8 l
164.9 l
166.1 l
166.2 l
166.3 l
166.4 l
166.5 l
166.6 | Aleinu
166.7 l
168.2 r
168.3 | Mourner's Kaddish
168.4 l
168.5 l
168.6 l
170.1 x
170.2 l
170.3 l
170.4 l
170.5 l
170.6 r
170.7 r
170.8 +
170.9 | Anim Zemirot
172.20 x
172.21 x
170.10 l
170.11 l
170.12 l
170.13 l
170.14 l
170.15 l
170.16 l
172.1 l
172.2 l
172.3 l
172.4 l
172.5 l
172.6 l
172.7 l
172.8 l
172.9 l
172.10 l
172.11 l
172.12 l
172.13 l
172.14 l
172.15 l
172.16 l
172.17 l
172.18 l
172.19 l
174.1 l
174.2 l
174.3 l
174.4 l
174.5 r
174.6 r
174.8 r
174.9 r
174.10 r
174.11 r
176.2 r
176.3 r
176.4 r
176.6 r
176.7 r
176.8 r
178.3 r
178.4 r
178.5 r
178.6 r
180.2 r
180.3 r
180.4 r
180.5 r
180.6 r
180.7 r
182.3 r
182.4 r
182.6 l
184.3 r
184.5 r
184.7 r
184.8 r
174.7 r
182.1 rn
182.2 +
184.1 rn
184.2 +
184.6 +
186.2 r
186.3 +
186.4 | Kaddish D'Rabbanan
186.5 l
186.6 l
186.7 l
186.8 l
202.1 x
202.2 x
202.3 x
202.4 x
202.5 x
202.6 x
202.7 x
202.8 x
204.1 x
204.2 x
204.3 r
204.4 x
204.5 x
204.6 x
204.7 x
204.8 r
204.11 l
204.13 l
204.15 l
204.16 r
206.1 x
206.3 x
206.4 | The Shema and its Blessings / Barechu
206.19 | Ma'ariv Aravim (the first blessing before the Shema)
206.20 | Ahavat Olam (the second blessing before the Shema)
208.1 r
208.2 r
208.3 | Shema
208.4 l
208.6 r
210.2 r
210.4 | Emet Ve'emunah (the blessing after the Shema)
206.5 x
206.6 x
206.7 x
206.8 x
206.9 x
206.10 x
206.11 x
206.12 x
206.13 x
206.14 x
206.15 x
206.16 x
206.17 x
206.18 x
216.4 r
216.5 r
216.6 r
216.7 r
216.8 r
218.3 r
218.4 r
218.5 r
218.8 r
218.10 r
218.11 r
220.2 r
220.3 r
222.2 r
222.3 r
222.4 r
212.2 | Mi Chamochah
212.5 | Hashkiveinu
214.2 | Baruch Hashem L'olam
218.1 rn
218.2 +
218.7 r
218.9 +
224.2 r
224.3 r
224.4 r
226.2 r
226.3 r
226.4 r
578.2 r
578.4 r
578.7 r
578.9 r
580.3 r
580.5 r
580.7 r
580.9 r
582.3 r
582.6 r
228.2 r
578.1 x
578.3 | Washing the Hands
578.5 | Blessing over Bread
578.6 x
578.8 +
580.1 rn
580.2 +
580.4 | Invitation to Grace
580.13 r > 582.5
580.14 > 580.13
580.15 r > 580.14
580.16 > 580.15
580.17 r > 580.16
580.19 > 580.17
582.1 rn
582.8 | Blessing for the Food
582.9 | Blessing for the Land
584.1 r
584.5 r
586.2 r
590.2 r
590.5 r
590.7 r
592.1 r
592.3 r
592.5 r
592.8 r
592.10 r
594.1 r
584.2 +
584.4 | Blessing for Jerusalem
586.4 l
586.5 l
586.6 l
586.7 l
586.8 l
586.9 l
586.11 r > 588.1
586.12 + > 586.11
586.13 > 586.12
588.1 | Blessing: Who Is Good and Doeth Good
588.2 | The All-merciful
588.3 + > 586.13
588.4 > 588.3
592.13 x
592.14 x
608.1 x
608.2 x
608.3 | Hamapil
608.4 | Shema
608.5 l
608.6 l
608.7 l
608.8 x
610.2 r
610.4 r
612.2 | Hashkiveinu
612.3 | Baruch Hashem Bayom
614.2 | Hamalach Hagoel
614.3 r
614.5 r
616.1 r
616.3 r
616.5 r
616.7 | Adon Olam
616.8 l
616.9 l
616.10 l
616.11 l
616.12 l
616.13 l
616.14 l
616.15 l
580.11 r
156.5 | Ashrei
156.7 | Ashrei (Psalm cxlv)
160.5 | Psalm xx
188.1 l
188.2 l
188.3 l
188.4 x
188.5 x
188.6 x
188.7 x
188.8 x
188.9 x
236.1 x
236.2 x
236.3 r
236.5 x
236.6 x
236.7 x
236.8 x
236.9 x
`;

/** Readings from the page images: "page.paragraph|as the vote has it|as printed" ("=" the whole paragraph, "\n" a line). */
const FIXES = String.raw`
20.9|T3.|13.
28.1|bad companion make|bad companion: make
32.3|I— 8|1—8
34.2|1 1.|11.
36.3|I. Which|1. Which
40.3|— i. The|—1. The
40.3|proposition.in|proposition in
42.1|restrictions, n. If|restrictions. 11. If
48.2|I Chron.|1 Chron.
48.3|number ber|number
50.1|Lord,,|Lord,
54.5|joy come|joy: come
54.6|glory etc.|glory," etc.
54.10|simple.~ The|simple. The
54.10|the heart the, commandment|the heart: the commandment
58.3|thy. wrath|thy wrath
62.3|pleasetb|pleaseth
64.3|enduieth|endureth
76.3|commandment, to|commandment to
78.2|fruit.trees|fruit trees
78.4|glad ir their|glad in their
78.4|with the dance let|with the dance: let
78.4|he adorned: the|he adorneth the
78.4|theii hand|their hand
78.4|punish ments|punishments
80.6|worship thee p.|worship thee," p.
80.7|r Chron.|1 Chron.
80.8|ahd thou|and thou
82.1|6— II.|6—11.
82.2|tht heavens|the heavens
82.2|is ir them|is in them
82.2|Ur oi|Ur of
82.3|arid on|and on
82.3|the. sea|the sea
84.2|exalted the horse|exalted: the horse
84.2|redeemed thou hast|redeemed: thou hast
86.1|Then wen|Then were
86.1|inhabitants o:|inhabitants of
86.1|estab lished|established
86.2|Zion tc|Zion to
86.3|Holy days|Holydays
88.2|Cong, and|Cong. and
88.5|=|Reader.—Bless ye the Lord who is to be blessed.\nCong. and Reader.—Blessed is the Lord who is to be blessed for ever and ever.\nCongregation in an undertone.\nBlessed, praised, glorified, exalted and extolled be the name of the supreme King of kings, the Holy One, blessed be he, who is the first and the last, and beside him there is no God. Extol ye him that rideth upon the heavens by his name Jah, and rejoice before him. His name is exalted above all blessing and praise. Blessed be His name, whose glorious kingdom is for ever and ever. Let the name of the Lord be blessed from this time forth and for evermore.
92.5|maketh. great|maketh great
104.6|thus:— the holy|thus:—\nthe holy
104.7|said, to "|said, to
104.8|=|"holy God," p. 46.
106.2|thus:— the holy|thus:—\nthe holy
106.3|understanding.'|understanding.
106.9|here.) for|here.)\nfor
108.2|"Answer us" etc.|"Answer us," etc.
108.3|and cone hides tints;—|and concludes thus:—
108.8|the th December|the 4th December
108.13|sick. among|sick . . . . . among
108.13|IsraeL|Israel.
110.3|thus;— the King|thus:—\nthe King
112.7|rebuildest Jerusalem. "|rebuildest Jerusalem.
112.8|=|"Speedily," etc.
108.11|other good years.|O satisfy us with thy goodness, and bless our year like other good years.
114.6|say— the|say—\nthe
114.7|Passover— the|Passover—\nthe
114.8|Tabernacles— the|Tabernacles—\nthe
114.10|let-thy|let thy
116.4|=|We give thanks unto thee, for thou art the Lord our God and the God of our fathers for ever and ever; thou art the Rock of our lives, the Shield of our salvation through every generation. We will give thanks unto thee and declare thy praise for our lives which are committed unto thy hand, and for our souls which are in thy charge, and for thy miracles, which are daily with us, and for thy wonders and thy benefits, which are wrought at all times, evening, morn and noon. O thou who art all-good, whose mercies fail not; thou, merciful Being, whose lovingkindnesses never cease, we have ever hoped in thee.
116.5|=|Congregation in an undertone—\nWe give thanks unto thee, for thou art the Lord our God and the God of our fathers, the God of all flesh, our Creator and the Creator of all things in the beginning. Blessings and thanksgivings be to thy great and holy name, because thou hast kept us in life and hast preserved us: so mayest thou continue to keep us in life and to preserve us. O gather our exiles to thy holy courts to observe thy statutes, to do thy will, and to serve thee with a perfect heart; seeing that we give thanks unto thee. Blessed be the God to whom thanksgivings are due.
124.2|said:—"|said:—
124.3|=|"O Lord," p. 44, to "holy God," p. 45.
124.4|ledeemed|redeemed
124.4|Let.them|Let them
124.4|thy band|thy hand
124.5|=|Continue—
124.6|=|"Accept," p. 50, to "ancient years," p. 54.
124.8|"Hallel" /. "p. 219.|"Hallel," p. 219.
124.15|ail evil|all evil
126.5|thee.»|thee.
126.8|=|Our Father, our King! let thy remembrance of us be for good.
126.10|=|Our Father, our King! inscribe us in the book of happy life.
126.12|=|Our Father, our King! inscribe us in the book of redemption and salvation.\nOur Father, our King! inscribe us in the book of maintenance and sustenance.\nOur Father, our King! inscribe us in the book of merit.\nOur Father, our King! inscribe us in the book of forgiveness and pardon.\nOur Father, our King! let salvation soon spring forth for us.\nOur Father, our King! exalt the horn of Israel, thy people.\nOur Father, our King! exalt the horn of thine anointed.\nOur Father, our King! fill our hands with thy blessings.\nOur Father, our King! fill our storehouses with plenty.\nOur Father, our King! hear our voice, spare us, and have mercy upon us.\nOur Father, our King! receive our prayer in mercy and in favour.\nOur Father, our King! open the gates of heaven unto our prayer.\nOur Father, our King! we pray thee, turn us not back empty from thy presence.
126.37|=|At the Conclusion Service on the Day of Atonement, "seal us" is substituted for "inscribe us" in this and the following sentences.
188.1|and happy life|and a happy life
128.12| On Mondays and Thursdays the following is said, to "the Lord is|
128.13|=|On Mondays and Thursdays the following is said, to "the Lord is One," p. 62. On other Week Days continue, "And David said," etc., p. 62. Both these Prayers are omitted on New Moon, during the whole month of Nisan, on the thirty-third day of Counting the Omer, from the first day of Sivan until the second day after Pentecost, on the 9th and 15th of Ab, on the day before New Year, from the day before the Fast of Atonement until the second day after Tabernacles, on the Feast of Dedication, on the 15th of Shebat, on the two days of Purim, and on the two days of Purim Katon, the 14th and 15th of Adar Rishon. These prayers are also omitted in the house of a mourner during the week of mourning, and at the celebration of a circumcision.
130.1|the. nations|the nations
130.1|forthe Lord's|for the Lord's
134.1|(with Abraham ")|(with Abraham)
134.1|j3 Lord|O Lord
134.1|remember ber unto|remember unto
134.1|voice Of|voice of
134.3|and Save|and save
134.3|O ous King|O our King
136.2|stroke of tire|stroke of the
136.2|O Lord; we trust|O Lord, we trust
138.1|unity Of|unity of
138.1| God, the Lord is One. "| God, the Lord is One.
138.6|=|Psalm vi.
140.4|Israel f. 64.|Israel," p. 64.
142.2|cruel.'|cruel.
142.3|Cong, and|Cong. and
142.3|chosen..|chosen.
142.4|re member|remember
142.5|Cong, and|Cong. and
142.7|Cong, and|Cong. and
144.3|belpeth|helpeth
144.11|\\th and|14th and
146.3|=|ORDER OF READING THE LAW.\nThe following to "as of old," p. 71, forms part of the Service when Prayers are said with a Congregation on Mondays and Thursdays, and also, with the exception of "May it be the will," etc., to "Amen," pp. 69, 70, on Sabbath Afternoons, New Moon, the Intermediate Days of Passover and Tabernacles, and on Fast Days (Mornings and Afternoons).
146.13|'Magnify|Magnify
148.2| The Scroll of the Law is placed upon the desk. The Reader unrolls it,|
148.3|=|The Scroll of the Law is placed upon the desk. The Reader unrolls it, and says the following:—
150.2|Cong, and|Cong. and
150.3|'Those|Those
150.12|O Lard|O Lord
154.3|arid that|and that
154.7|H i s|His
156.2|following to "|following to
156.3|as of old "is|"as of old" is
160.7|the other, say|the other, and say
162.1|wljo|who
162.1|us 'on|us on
162.2|midst May|midst. May
164.7|Cong, and|Cong. and
166.1|fn heaven|in heaven
166.1|say ye. Amen|say ye, Amen
166.6|mfght|might
168.5|Cong, and|Cong. and
170.2|Cong,—|Cong.—
172.14|Edom, j|Edom.
174.5|p. 7 77.|p. 77.
174.12|'God: will|God will
178.1|days, of evil|days of evil
178.1|righteousness ness|righteousness
178.1|follow it.'|follow it.
180.1|of -Egypt|of Egypt
182.5|confusion.;|confusion;
182.6|p. 1 176.|p. 176.
184.4|he ceal me|he conceal me
184.5|daily before "|daily before
184.6|=|"Blessed be he," etc., p. 16.
186.1|that should not|that I should not
186.1|Lord, C ye|Lord, O ye
186.1|For hit anger|For his anger
186.1|As foi me, I said in, my|As for me, I said in my
186.1|stand strong thou|stand strong: thou
186.1|unto thee O Lord|unto thee, O Lord
186.1|ant be|and be
186.1|Thou hasi|Thou hast
186.1|loosed m) sackcloth|loosed my sackcloth
186.1|that glory|that my glory
186.1|O Lord m) God|O Lord my God
186.4|speedily anc|speedily and
186.5|Cong, and|Cong. and
186.5|ever anc to|ever and to
186.6|extolled anc|extolled and
186.6|Holy One blessed|Holy One, blessed
186.6|the world and say|the world; and say
186.7|all whc|all who
204.3|=|On Weekdays, if the Evening Service is read after nightfall, commence here. At the termination of the Sabbath say Psalms cxliv. and lxvii., pp. 210, 211; then continue, "And he being merciful," see below. On Weekdays, if the Evening Service is read before nightfall, commence, "And he being merciful."
206.4|=|Reader.—Bless ye the Lord who is to be blessed.\nCong. and Reader.—Blessed is the Lord who is to be blessed for ever and ever.\nCongregation in an undertone.\nBlessed, praised, glorified, exalted and extolled be the name of the supreme King of kings, the Holy One, blessed be he, who is the first and the last, and beside him there is no God. Extol ye him that rideth upon the heavens by his name Jah, and rejoice before him. His name is exalted above all blessing and praise. Blessed be His name, whose glorious kingdom is for ever and ever. Let the name of the Lord be blessed from this time forth and for evermore.
206.20|statutes and ments|statutes and judgments
206.20|when Ave lie|when we lie
206.20|from us..|from us.
210.1|v-..'>.». r y« i quickly|quickly
210.3|after.which|after which
216.1|doest vellous|doest marvellous
216.3|art thou. O|art thou, O
216.7|=|"It is our duty," &c., p. 76.
218.6|thy. fingers|thy fingers
218.7|p. in.|p. 111.
220.1|enlarged O bring|enlarged: O bring
220.4|reckon- <eth|reckoneth
222.5|because. of|because of
222.5|burning and|burning; and
224.4|after he bad gone|after he had gone
228.2|=|Mourner's Kaddish, p. 77.
580.8|=|With the sanction of those present,
580.9|=|If there be present ten or more Males above the age of thirteen, the words "our God" are added:—
580.13|=|In the house of a Mourner the following Introductory Form is used:—
580.17|=|He who says Grace repeats the last sentence.\nPersons present who have not partaken of the Meal, say the following:—
582.1|=|Persons present who have not partaken of the Meal, say the following:—
582.9|as well as thy covenant|as well as for thy covenant
582.9|thou dost stantly|thou dost constantly
584.2|miracles "etc.|miracles," etc.
586.1|our God. behold|our God, behold
586.2|add;—|add:—
586.9|The Feast of Weeks. Remember|The Feast of Weeks.\nRemember
586.11|=|In the House of a Mourner the following is substituted, in place of
586.12|=|the passage from "And rebuild," to "in want":—
588.1|benefits upon, us|benefits upon us
594.1|=|Shorter Form of Grace.
610.3|my salvation. Repeat the last verse.|my salvation.\nRepeat the last verse.
616.14|=|And he is my banner and my refuge, the portion of my cup on the day when I call.\nInto his hand I commend my spirit, when I sleep and when I wake;
150.10|following Blessing.|following Blessing
204.17|he tumeth|he turneth
146.2|mercies, O God,|mercies, O God.
174.10|used to say|used to say:—
184.9|my toes|my foes
112.4|supplications from thy presence|supplications: from thy presence
212.1|Red 'Sea|Red Sea
178.1|chastenest;|chastenest,
162.1|we call;|we call.
84.2|glorify him:|glorify him;
84.2|strength and song,|strength and song;
174.6|of the Week,|of the Week.
66.1|for ever. Who|for ever: Who
66.1|for ever; and hath|for ever: and hath
32.4|due season,|due season.
154.2|and daughters,|and daughters;
612.1|Lord sustained|Lord sustaineth
160.3|Purim Katan|Purim Katon
186.1|Thou Lord|Thou, Lord
186.4|your days and|your days, and
62.1| Repeat the last verse.|\nRepeat the last verse.
94.2|add:— God, faithful King!)|add:—)\nGod, faithful King!
208.1|add:— God, faithful King!)|add:—)\nGod, faithful King!
`;

/**
 * Where a footnote's asterisk stands inside a paragraph: it is cut there ("<id>b" is the rest), so the footnote
 * prayer can stand at that very place. [paragraph, the words the first part ends with]
 */
const SPLITS: [string, string][] = [
  ["108.5", "all our wounds;"],
  ["114.1", "empty away;"],
];

/**
 * The afternoon service is printed (p. 94) as a list of places in the morning service, and the evening service gives its
 * Amidah and closing prayers the same way (p. 101): the passages are set out here in full, each under the line that
 * sends the reader to it. [printed line, first paragraph, last paragraph] of the morning pages.
 */
type Ref = [string, string, string];
const KADDISH: [string, string] = ["88.1", "88.3"];
const AMIDAH: [string, string] = ["102.6", "122.5"];
const KADDISH_FULL: [string, string] = ["164.6", "166.5"];
const ALEINU: [string, string] = ["166.6", "168.1"];
const MOURNERS: [string, string] = ["168.2", "170.5"];
const AFTERNOON: Ref[] = [
  ['1. "Happy are they," p. 29, to "praise ye the Lord," p. 30.', "72.2", "74.2"],
  ["2. Kaddish, p. 37.", ...KADDISH],
  ['3. Amidah, p. 44, to "as in ancient years," p. 54.', ...AMIDAH],
  ['4. "And David said," p. 62, to "suddenly," p. 63.', "138.2", "140.1"],
  ['5. "O Guardian of Israel," p. 64, to "for thy name\'s sake," p. 65.', "142.8", "144.5"],
  ["6. Kaddish, p. 75.", ...KADDISH_FULL],
  ['7. "It is our duty," p. 76.', ...ALEINU],
  ["8. The Mourner's Kaddish, p. 77.", ...MOURNERS],
];
/**
 * Paragraphs that only send the reader to another page → the passage they name, set out under that line. (Other page
 * references inside the instructions point to the printed book: its Sabbath and festival parts are not here.)
 * [first paragraph, last paragraph] of the morning pages; Psalm xxix is taken from p. 111.
 */
const PSALM_XXIV: [string, string] = ["@154", "@154"];
const PSALM_XCII: [string, string] = ["@92", "@92"];
const PSALM_XCIII: [string, string] = ["@93", "@93"];
const REFS: Record<string, [string, string]> = {
  "144.6": KADDISH,
  "174.5": MOURNERS,
  "174.8": PSALM_XXIV,
  "180.4": PSALM_XCIII,
  "180.7": PSALM_XCII,
  "204.16": KADDISH,
  "216.4": KADDISH,
  "216.5": AMIDAH,
  "216.6": KADDISH_FULL,
  "216.7": ALEINU,
  "216.8": MOURNERS,
  "218.3": PSALM_XXIV,
  "218.7": ["236.4", "236.4"],
  "228.2": MOURNERS,
};
/** A psalm named in REFS as "@154" etc.: how its printed heading begins. */
const PSALM_HEADS: Record<string, string> = { "@154": "Psalm xxiv. A Psalm of David.", "@92": "Psalm xcii.", "@93": "Psalm xciii." };

/** Ours, not printed: said under the evening's Amidah, which is set out from the morning's pages. */
const EVENING_NOTE = "[The Reader's repetition of the Amidah, with the Kedushah and the Priestly Blessing, is not said in the evening.]";

/** Printed below the afternoon's list (p. 94). */
const FRIDAYS = ["Afternoon Service for Fridays.", "As above, but omitting 4, 5, 7, 8."];

/**
 * Which lines are instructions (they go to the verse's `ins`, not its words). At the head of a verse (the rubric flags
 * r / rn, and lines supplied here) every line is one except what HEADING names: the traditional names, printed titles,
 * psalm headings and scripture references, the labels of alternatives
 * (ALTERNATIVE_LABELS, "On Passover—"), words said on a condition ("God, faithful King!"), and the daily psalm's "This is the First Day…", which is said aloud.
 * A line that sends the reader to a page is always an instruction.
 */
const PAGE_REF = /\bpp?\. ?\d/;
const HEADING =
  /^(\[(?!The Reader's)|PRAYER ON |ORDER OF |HYMN OF |Shorter Form of Grace\.|Meditation before |Mishnah[.,] |Boraitha |(1 Chron\.|Exod\.|Deut\.|Numbers|Leviticus|Nehemiah) |Psalm [clxvi]+\.|Psalm for the |This is the (holy )?\S+ (Day )?|\(Psalm [clxvi]+\.\)|A (Psalm|Prayer|Song)[ ;]|(For|To) the Chief Musician|God, faithful King!$)/;
/** Instructions standing among a prayer's own lines, each exactly as it reads (every one must be found). */
const BODY_INSTRUCTIONS = [
  'On Weekdays continue "Let the glory," etc., p. 28.',
  "The last verse is repeated.",
  'On Sabbaths and Holydays continue here "The breath," etc., p. 125.',
  "Congregation in an undertone.",
  "During the Ten Days of Penitence conclude the Blessing thus:—",
  "(On Fast Days Selichoth are inserted here.)",
  "Congregation in an undertone—",
  "Continue—",
  '"Accept," p. 50, to "ancient years," p. 54.',
  'On New Moon, the Intermediate Days of Passover and Tabernacles, and on the Feast of Dedication, say "Hallel," p. 219.',
  'At the Conclusion Service on the Day of Atonement, "seal us" is substituted for "inscribe us" in this and the following sentences.',
  "On New Moon, Psalm civ. is read, p. 176.",
  FRIDAYS[1], // (FRIDAYS[0] is its title, and stays in the words)
  "(To be said three times.)",
  "Repeat the last verse.",
];

/**
 * Labels that only say which of several alternatives follows (the day, the service, who is speaking). They stay in the
 * words wherever they stand: without them read-aloud and copy run the alternatives together. Each must be found.
 */
const ALTERNATIVE_LABELS = [
  "Men say:—",
  "Women say:—",
  "On Chanukah.",
  "On Purim.",
  "At the Morning and Additional Services, and also on Fast Days at the Afternoon Service, say:—",
  "At the Afternoon and Evening Services say:—",
  "On Sunday.",
  "On Monday.",
  "On Tuesday.",
  "On Wednesday.",
  "On Thursday.",
  "On Sabbath:—",
  "On New Moon:—",
  "On Festivals:—",
  "On New Year:—",
  "On the Intermediate Days of Tabernacles:—",
  "On Week-days:—",
  "On Sabbaths, Festivals, and New Moons:—",
];

/** A verse's printed lines → its words and its instructions. `heads`: how many of the lines stand at its head. */
function split(lines: string[], heads: number, found: Set<string>) {
  const words: string[] = [];
  const ins: NonNullable<Verse["ins"]> = [];
  lines.forEach((l, i) => {
    const body = i >= heads && BODY_INSTRUCTIONS.includes(l);
    const label = ALTERNATIVE_LABELS.includes(l);
    if (body || label) found.add(l);
    if (body || (!label && i < heads && (PAGE_REF.test(l) || !HEADING.test(l)))) ins.push({ at: words.length, t: l });
    else words.push(l);
  });
  return { t: words.join("\n"), ...(ins.length ? { ins } : {}) };
}

type Mark = { flag: string; after?: string; name?: string };
type Block = { ids: string[]; rubric: boolean; text: string; name?: string };

function parseMarks() {
  const marks = new Map<string, Mark>();
  for (const row of MARKS.trim().split("\n")) {
    const m = row.match(/^(\d+\.\d+b?)(?: (rn|r|n|l|x|\+))?(?: > (\d+\.\d+b?))?(?: \| (.+))?$/);
    if (!m) throw new Error(`bad mark: ${row}`);
    marks.set(m[1], { flag: m[2] ?? "", after: m[3], name: m[4] });
  }
  return marks;
}

function applyFixes(text: Map<string, string>) {
  const failed: string[] = [];
  for (const row of FIXES.trim().split("\n")) {
    const [id, bad, good] = row.split("|").map((x) => x.replace(/\\n/g, "\n"));
    const t = text.get(id);
    if (good === undefined || t === undefined) failed.push(`bad row: ${row}`);
    else if (bad === "=") text.set(id, good);
    else {
      const at = t.indexOf(bad);
      if (at < 0 || t.indexOf(bad, at + 1) >= 0) failed.push(`${id}: "${bad}" ${at < 0 ? "not found" : "found twice"} in: ${t}`);
      else text.set(id, t.slice(0, at) + good + t.slice(at + bad.length));
    }
  }
  if (failed.length) throw new Error(`${failed.length} rows did not apply:\n${failed.join("\n")}`);
}

/** One part's paragraphs → blocks: joined, moved, the instructions kept apart from the prayers. */
function blocks(ids: string[], text: Map<string, string>, on: Set<string>, marks: Map<string, Mark>) {
  const out: Block[] = [];
  const add = (id: string, at: number) => {
    const m = marks.get(id) ?? { flag: "" };
    if (m.flag === "x") return at;
    const t = text.get(id)!;
    const goesOn = m.flag === "+" || m.flag === "l" || (!m.flag && !m.name && !m.after && on.has(id));
    if (goesOn && out[at]) {
      out[at].ids.push(id);
      // (a word broken over the page: the print's hyphen goes)
      if (m.flag !== "l" && /[a-z]-$/.test(out[at].text)) out[at].text = out[at].text.slice(0, -1) + t;
      else out[at].text += (m.flag === "l" ? "\n" : " ") + t;
      return at;
    }
    out.splice(at + 1, 0, { ids: [id], rubric: m.flag === "r" || m.flag === "rn", text: t, name: m.name });
    return at + 1;
  };
  // a moved line that joins another paragraph (l) is put in its place before the joining
  const inOrder = ids.filter((id) => !(marks.get(id)?.after && marks.get(id)!.flag === "l"));
  for (const id of ids) {
    const m = marks.get(id);
    if (m?.after && m.flag === "l") inOrder.splice(inOrder.indexOf(m.after) + 1, 0, id);
  }
  let end = -1;
  for (const id of inOrder) if (!marks.get(id)?.after || marks.get(id)!.flag === "l") end = add(id, end);
  // the moved ones, in the order the table lists them
  for (const [id, m] of marks) {
    if (!m.after || m.flag === "l" || !ids.includes(id)) continue;
    const at = out.findIndex((b) => b.ids.includes(m.after!));
    if (at < 0) throw new Error(`${id}: nothing to move after (${m.after})`);
    add(id, at);
  }
  return out;
}

type Item = { ids: string[]; head: string[]; body: string };

/** Blocks → verses in the making: each with the instructions printed before it. */
function items(bs: Block[]): Item[] {
  const out: Item[] = [];
  let head: string[] = [];
  let ids: string[] = [];
  for (const b of bs) {
    ids.push(...b.ids);
    if (b.rubric) {
      head.push(b.text);
      continue;
    }
    out.push({ ids, head: [...(b.name ? b.name.split(" / ").map((n) => `[${n}]`) : []), ...head], body: b.text });
    [head, ids] = [[], []];
  }
  if (head.length) {
    const last = out.at(-1)!;
    last.body = [last.body, ...head].join("\n");
    last.ids.push(...ids);
  }
  return out;
}

/** Verses from one paragraph to another (or one psalm), the first with the line that refers to them under its heading. */
function passage(from: Item[], line: string, [first, last]: [string, string]): Item[] {
  const find = (id: string) => (id.startsWith("@") ? from.findIndex((v) => [...v.head, v.body].some((l) => l.startsWith(PSALM_HEADS[id]))) : from.findIndex((v) => v.ids.includes(id)));
  const a = find(first);
  const b = find(last);
  if (a < 0 || b < a) throw new Error(`${line}: paragraphs ${first} to ${last} not found`);
  return from.slice(a, b + 1).map((v, i) => {
    if (i) return { ...v, ids: [] };
    const names = v.head.filter((h) => h.startsWith("["));
    return { ids: [], head: [...names, line, ...v.head.filter((h) => !h.startsWith("["))], body: v.body };
  });
}

/** A part's verses, each reference line replaced by the passage it names. */
function expand(bs: Block[], text: Map<string, string>, morning: Item[], psalm29: Item[]): Item[] {
  const out: Item[] = [];
  let run: Block[] = [];
  const flush = () => {
    out.push(...items(run));
    run = [];
  };
  for (const b of bs) {
    const id = b.ids[0];
    const ref = REFS[id];
    if (!ref) {
      run.push(b);
      continue;
    }
    if (b.ids.length > 1) throw new Error(`${id}: a reference line has other paragraphs joined to it`);
    // instructions just before the reference line stay above the passage
    const before: string[] = [];
    while (run.at(-1)?.rubric) before.unshift(run.pop()!.text);
    flush();
    const got = passage(ref[0].startsWith("236.") ? psalm29 : morning, text.get(id)!, ref);
    const head = [...got[0].head];
    if (id === "216.5") head.splice(head.indexOf(text.get(id)!) + 1, 0, EVENING_NOTE);
    got[0] = { ...got[0], ids: [id], head: [...before, ...head] };
    out.push(...got);
  }
  flush();
  return out;
}

// ───────────────────────────── checks ─────────────────────────────

/** A dash closed up to the word after it, as printed. */
const tidy = (t: string) => t.replace(/— +(?=\S)/g, "—");

/** Print's own forms that look like stray marks (chapter numbers, "cf.", small roman figures). */
const ALLOWED = /\b(?:Cong|Chron|Exod|Deut|ch|[clxvi]+)\. |\b\d+(?:st|nd|rd|th)\b|(?: \.){3,}/g;

/** The hard checks every verse must pass before it is written. */
function check(where: string, t: string) {
  if (/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]/.test(t)) throw new Error(`${where}: control or stray character: ${JSON.stringify(t.slice(0, 120))}`);
  if ((t.match(/"/g) ?? []).length % 2) throw new Error(`${where}: unbalanced double quotation marks: ${t.slice(0, 300)}`);
  // an apostrophe stands inside a word or ends a plural (fathers'): anything else is a stray mark ("'Sea")
  if (/(?<![A-Za-z])'|(?<!s)'(?![A-Za-z])/.test(t)) throw new Error(`${where}: stray apostrophe: ${t.slice(0, 300)}`);
  if (/[“”‘’]/.test(t)) throw new Error(`${where}: curly quote: ${t.slice(0, 160)}`);
  if (/\*|\||\{|\}|_|=|<|>|\^|¶|«|»|~|\\/.test(t)) throw new Error(`${where}: markup or stray mark: ${t.slice(0, 300)}`);
  if ((t.match(/\[/g) ?? []).length !== (t.match(/\]/g) ?? []).length) throw new Error(`${where}: unbalanced square brackets: ${t.slice(0, 160)}`);
  if ((t.match(/\(/g) ?? []).length !== (t.match(/\)/g) ?? []).length) throw new Error(`${where}: unbalanced brackets: ${t.slice(0, 300)}`);
  // (an instruction left with no prayer after it)
  if (/:—$/.test(t)) throw new Error(`${where}: ends in an instruction: ${t.slice(-160)}`);
  const stray = t.replace(ALLOWED, "#").match(/[a-z][,;:.!?'"\]]?\d|\d[a-z]|[a-z]\. [a-z]|\w- |\?;|[a-z][A-Z]|[,;:][A-Za-z]|[a-z]\.[A-Z]| {2}| [,;:.!?]| \n|\n |\n\n|^\s|\s$/);
  if (stray) throw new Error(`${where}: stray mark or spacing ${JSON.stringify(stray[0])}: ${JSON.stringify(t.slice(Math.max(0, stray.index! - 60), stray.index! + 60))}`);
}

/**
 * Runs the guard reports that were looked at: footnotes left out, titles and running heads, the afternoon's list of
 * page references (p. 94; its lines are written in AFTERNOON), and the Windows OCR's own misreadings.
 */
const EXPLAINED = [
  "page 44: deut vie xi exod xiii",
  "page 124: k in s nullify ail",
  "page 124: adour king our father versary",
  "page 128: jirst day of s ivan unlil",
  "page 160: the chaldee paraphrase of the preceding verse",
  "page 162: the chaldee paraphrase of the preceding verse",
  "page 172: expressions compare daniel vii exod xv song of solomon v isaiah lix psalm xcviii i t compare isaiah lxiii",
  "page 202: commanded let an omerful of it be kept for your generations",
  "page 202: see the bread wherewith i fed you in the wilderness when i brought you forth",
  "page 202: moses said unto aaron take a pot and put an omerful of manna therein",
  "page 202: to be kept for your generations as the lord commanded moses so aaron laid it up before the testimony to be kept",
  "page 202: did eat the manna forty years until they came to an inhabited land they did eat the manna until they came unto the borders",
  "page 202: weekdays hally are they to lraiseye the lord kaddish anzidah",
  "page 216: kaddish amidah pp kaddish c",
  "page 202: to suddenly l o guardian oflsrael to for dhy",
  "page 202: afternoon service for fridays as above but omitting",
  "page 204: evening service for weekdays and",
  "page 218: semice is read aft r",
  "page 578: grace before and after meals on zvashing",
  "page 580: df a mourner thc follezving introductory forin",
  "page 592: these changes are based upon the two readings of this verse in psalm xviii and sam xxii respectively",
  "page 608: prayers before retiring to rest at",
  "page 610: prayers before retiring to rest at night",
  "page 612: prayers before retiring to rest at night",
  "page 614: prayers before retiring to rest at night",
  "page 616: prayers before retiring to rest at night",
];

/** Runs of five or more words on a page image's own OCR that are nowhere in the text (a dropped line). */
function missing(scans: { page: number; words: string }[], all: string) {
  const words = (s: string) => s.replace(/[-¬]\s*\n\s*/g, "").toLowerCase().match(/[a-z]+/g) ?? [];
  const have = words(all);
  const grams = new Set(have.slice(2).map((w, i) => `${have[i]} ${have[i + 1]} ${w}`));
  const out: string[] = [];
  for (const { page, words: s } of scans) {
    const w = words(s);
    const covered = w.map(() => false);
    for (let i = 0; i + 2 < w.length; i++) if (grams.has(`${w[i]} ${w[i + 1]} ${w[i + 2]}`)) covered[i] = covered[i + 1] = covered[i + 2] = true;
    for (let i = 0, from = 0; i <= w.length; i++) {
      if (i < w.length && !covered[i]) continue;
      if (i - from >= 5) out.push(`page ${page}: ${w.slice(from, i).join(" ")}`);
      from = i + 1;
    }
  }
  return out;
}

async function main() {
  const { text, on, order, scans } = await read();
  applyFixes(text);
  for (const [id, end] of SPLITS) {
    const t = text.get(id);
    const at = t?.indexOf(end) ?? -1;
    if (!t || at < 0) throw new Error(`split ${id}: "${end}" not found`);
    text.set(id, t.slice(0, at + end.length));
    text.set(`${id}b`, t.slice(at + end.length).trim());
    for (const ids of Object.values(order)) if (ids.includes(id)) ids.splice(ids.indexOf(id) + 1, 0, `${id}b`);
  }
  writeFileSync(rawPath("final.tsv"), [...text].map(([id, t]) => `${id}\t${t.replace(/\n/g, "\\n")}`).join("\n") + "\n");
  const marks = parseMarks();
  for (const id of marks.keys()) if (!text.has(id)) throw new Error(`mark for no paragraph: ${id}`);
  const part = (name: string) => blocks(order[name], text, on, marks);
  const psalm29 = items(part("psalm29"));
  // the morning first as printed, for the passages it refers to itself; then with them set out
  const printed = items(part("morning"));
  const morning = expand(part("morning"), text, printed, psalm29);
  const afternoon = AFTERNOON.flatMap(([line, from, to]) => passage(morning, line, [from, to]));
  const last = afternoon.at(-1)!;
  afternoon[afternoon.length - 1] = { ...last, body: [last.body, ...FRIDAYS].join("\n") };
  const chapters: [string, Item[], string?][] = [
    ["Morning Service", morning],
    ["Afternoon Service", afternoon],
    ["Evening Service", expand(part("evening"), text, morning, psalm29)],
    ["Grace after Meals", items(part("grace"))],
    ["Prayers before Retiring to Rest at Night", items(part("night"))],
  ];
  await resetVersion("siddur", "singer");
  let all = "";
  const bad: string[] = [];
  const found = new Set<string>();
  for (const [i, [title, its, note]] of chapters.entries()) {
    // the printed lines, instructions and all: what the checks below read
    const full = its.map((v) => tidy([...v.head, v.body].join("\n")));
    const verses: Verse[] = its.map((v, k) => ({ v: String(k + 1), ...split(full[k].split("\n"), v.head.length ? v.head.join("\n").split("\n").length : 0, found) }));
    for (const v of verses)
      try {
        check(`${title} ${v.v} (${its[+v.v - 1].ids[0]})`, full[+v.v - 1]);
      } catch (e) {
        bad.push((e as Error).message);
      }
    await writeChapter("siddur", "singer", "weekday", i + 1, verses, note, title);
    all += full.join("\n") + "\n";
    console.log(`${title.padEnd(42)} ${String(verses.length).padStart(4)} verses ${String(verses.reduce((n, v) => n + v.t.split(/\s+/).length, 0)).padStart(6)} words`);
  }
  writeFileSync(rawPath("text.txt"), all);
  const unused = [...BODY_INSTRUCTIONS, ...ALTERNATIVE_LABELS].filter((l) => !found.has(l));
  if (unused.length) throw new Error(`instruction or label lines not found:\n${unused.join("\n")}`);
  if (bad.length) throw new Error(`${bad.length} verses fail the checks:\n${bad.join("\n")}`);
  const lost = missing(scans, all);
  writeFileSync(rawPath("missing.txt"), lost.join("\n") + "\n");
  const unexplained = lost.filter((r) => !EXPLAINED.includes(r));
  if (unexplained.length) throw new Error(`words on the page images are not in the text:\n${unexplained.join("\n")}`);
  console.log(`${lost.length} runs on the page images not in the text, all looked at`);
  const vocab = await englishVocab();
  const odd = new Set((all.match(/[A-Za-z]+/g) ?? []).filter((w) => !vocab.has(w.toLowerCase())));
  console.log(`not in the word list: ${[...odd].join(" ")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

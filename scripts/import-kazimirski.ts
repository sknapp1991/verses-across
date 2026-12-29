/**
 * Kazimirski's French Quran as a new version of the Quran work (version "kazimirski").
 *
 *   Albin de Kazimirski Biberstein, Le Koran (Paris: Charpentier, 1869 printing; first published 1840; he died in
 *   1887, so public domain). Text from French Wikisource's transcription of that printing, proofread page by page
 *   against its scan (Livre:Le Koran (traduction de Kazimirski).djvu). Footnotes and note numbers are left out. That
 *   transcription still has slips: see FIXES and clean() below.
 *
 * His verse count differs from the Hafs numbering the site uses (his verses follow Flügel's kind of division), so
 * each sura is aligned to a French translation that is numbered the Hafs way: Hamidullah's, from tanzil.net
 * (non-commercial terms; read here as a yardstick only, none of its text is published). A monotone dynamic programme
 * (Gale-Church length cost plus shared words) pairs 1-4 of his verses with 1-4 ayat. A verse of his covering several
 * ayat becomes one cell with `to`; several of his for one ayah are joined; his own number is kept in `n` where it
 * differs. As in Pickthall, the Bismillah is verse 1 of sura 1 (he prints it above each sura, unnumbered).
 *
 *   npx tsx scripts/import-kazimirski.ts      writes data/texts/quran/kazimirski and data/raw/quran-fr/alignment.json
 */
import { writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import path from "node:path";
import { cached, decodeEntities, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

const API = "https://fr.wikisource.org/w/api.php?format=json&formatversion=2";
const BOOK_PAGE = "Le_Koran_(Traduction_de_Kazimirski)";

const tidy = (s: string) => s.replace(/[ \t\n\r]+/g, " ").replace(/\.\.(?!\.)/g, ".").trim();
const plain = (html: string) => tidy(decodeEntities(html.replace(/<[^>]+>/g, "")));

/** Sura titles the transcription has differently from the printed headings. */
const TITLES: Record<number, string> = { 56: "L’Événement", 73: "L’Enveloppé", 106: "Les Koreïchites" };

/** One sura page (rendered) → his title, the verse count he prints, and his verses. */
export function parseSura(html: string) {
  const h = html.replace(/<sup[\s\S]*?<\/sup>/g, "").replace(/<style[\s\S]*?<\/style>/g, "");
  const title = plain(/class="mw-selflink selflink">([\s\S]*?)<\/a>/.exec(h)?.[1] ?? "").replace(/^\d+\.\s*—\s*/, "").replace(/\.$/, "");
  const declared = Number(/(\d+)(?:&#160;|\s)*[Vv]ersets?/.exec(h)?.[1]);
  const lists = [...h.matchAll(/<ol(?![^>]*class="references")[^>]*>([\s\S]*?)<\/ol>/g)];
  const verses = lists.flatMap((m) => [...m[1].matchAll(/<li[^>]*>([\s\S]*?)(?=<li[ >]|$)/g)].map((x) => plain(x[1])).filter(Boolean));
  return { title, declared, verses };
}

/** Sura 45's page stops at page 410; its last lines are the section "S45fin" on page 411. */
export function tail45(wikitext: string) {
  const s = /<section begin=S45fin \/>([\s\S]*?)<section end=S45fin \/>/.exec(wikitext)![1];
  const [rest, ...items] = s.replace(/<\/ol>/g, "").split("<li>");
  const clean = (t: string) => tidy(plain(t.replace(/<ref[\s\S]*?<\/ref>/g, "")).replace(/''/g, ""));
  return { rest: clean(rest), items: items.map(clean) };
}

// ───────────────────────────────────────────── corrections ─────────────────────────────────────────────

/** Scanning marks left in the transcription: stray middle dots, bracketed restorations, "!" read as "1". */
export function clean(t: string) {
  return t
    .replace(/(\p{L})··?(?=(?:ils|je|vous|on|t)(?!\p{L}))/gu, "$1-")
    .replace(/(^| )· ?/g, "$1")
    .replace(/ ?[`_]$/g, "")
    .replace(/`/g, " ")
    .replace(/\b(Lam|Sin)\. Min\./g, "$1. Mim.") // the letters that open some suras: Mîm
    .replace(/,·|·(?= )/g, (m) => (m === "·" ? "" : ","))
    .replace(/terre,?·/g, "terre, ")
    .replace(/(\p{L})\((vi|[a-zé])\)/gu, "$1$2")
    .replace(/\((vi|[a-zé])\)(?=\p{L})/gu, "$1")
    .replace(/ \.(?=mais\b)/g, " ")
    .replace(/(reconnaissants|Seigneur|merci) 1(?= |$)/g, "$1\u00a0!")
    .replace(/ ,/g, ",")
    .replace(/ {2,}/g, " ")
    .trim();
}

/**
 * [sura, his verse number, as transcribed, as printed]. Word errors found by comparing every verse with OCR of four
 * other printings (1852-1865) and of the 1869 page images; a change needs two older scans and the 1869 image to
 * agree, and doubtful ones were read on the image. More errors are likely to remain.
 */
export const FIXES: [number, number, string, string][] = [
  [2, 18, "oreilles de leurs", "oreilles avec leurs"],
  [2, 111, "sur ta terre", "sur la terre"],
  [2, 154, "qui savant maudire", "qui savent maudire"],
  [2, 240, "a appris ce", "a enseigné ce"],
  [2, 262, "Dieu lut dit", "Dieu lui dit"],
  [3, 48, "qui le suivront", "qui te suivront"],
  [3, 114, "corrompre t ils", "corrompre : ils"],
  [3, 153, "Dieu douée et", "Dieu douce et"],
  [3, 174, "donc eu Dieu", "donc en Dieu"],
  [4, 71, "bienfaits.Quelle", "bienfaits. Quelle"],
  [4, 77, "tire-sous de", "tire-nous de"],
  [4, 118, "que Pieu, celui", "que Dieu, celui"],
  [4, 122, "aucun pardon ni", "aucun patron ni"],
  [4, 145, "convertis.et", "convertis et"],
  [4, 168, "vous apportera vérité", "vous apporte la vérité"],
  [5, 114, "de la puissance", "de ta puissance"],
  [6, 6, "rivières sons leurs", "rivières sous leurs"],
  [6, 135, "agirai ainsi. — Vous", "agirai aussi. — Vous"],
  [7, 44, "reprouvés}", "reprouvés)"],
  [7, 178, "attention d nos", "attention à nos"],
  [8, 5, "moment on Dieu", "moment où Dieu"],
  [8, 12, "anges\u00a0: le serai", "anges\u00a0: je serai"],
  [9, 67, "devenus délestions après", "devenus infidèles après"],
  [9, 86, "ne le séduisent", "ne te séduisent"],
  [9, 91, "s’excuse\u00a0: Et", "s’excuser\u00a0: Et"],
  [9, 92, "de moyen, ne", "de moyens, ne"],
  [9, 95, "vous voyons pas", "vous croyons pas"],
  [11, 108, "seront précipitée dans", "seront précipités dans"],
  [12, 111, "avant Iui, il", "avant Lui, il"],
  [13, 17, "choses· il", "choses ; il"],
  [13, 34, "les défends contre", "les défende contre"],
  [14, 21, "des incrédule sont", "des incrédules sont"],
  [15, 17, "démon repoussée coups", "démon repoussé à coups"],
  [16, 114, "tra1tèrent", "traitèrent"],
  [16, 128, "angoisse s cause", "angoisse à cause"],
  [18, 35, "créé.de", "créé de"],
  [18, 49, "quand le créais", "quand je créais"],
  [18, 59, "mers·ou", "mers ou"],
  [18, 84, "trouva établis une", "trouva établie une"],
  [19, 54, "nous lut donnâmes", "nous lui donnâmes"],
  [19, 66, "de ta terre", "de la terre"],
  [20, 41, "nous le sauvâmes", "nous te sauvâmes"],
  [20, 120, "et la dirigea", "et le dirigea"],
  [21, 3, "disent on secret", "disent en secret"],
  [21, 43, ")e jour", "le jour"],
  [24, 32, "ne s nt", "ne sont"],
  [25, 14, "précipités daris un", "précipités dans un"],
  [26, 43, "prononçant ses paroles", "prononçant ces paroles"],
  [27, 38, "eux-mêmes s abandonnant", "eux-mêmes s’abandonnant"],
  [27, 69, "pères deviendront poussière", "pères deviendrons poussière"],
  [28, 13, "de ta force", "de la force"],
  [29, 7, "père.et", "père et"],
  [29, 39, "saisi soudais par", "saisi soudain par"],
  [30, 9, "de mauvaise actions", "de mauvaises actions"],
  [30, 17, "les deux et", "les cieux et"],
  [30, 25, "sur li terre", "sur la terre"],
  [30, 44, "et faille bien", "et fait le bien"],
  [31, 9, "visibles r il a Jeté", "visibles ; il a jeté"],
  [31, 19, "les deux et", "les cieux et"],
  [32, 27, "eau contenue dam", "eau contenue dans"],
  [33, 15, "de na point", "de ne point"],
  [38, 2, "générations ayons-nous", "générations avons-nous"],
  [39, 7, "terme marquét N", "terme marqué. N"],
  [39, 43, "en sonimejl", "en sommeil"],
  [39, 22, "comment epfin il", "comment enfin il"],
  [40, 24, "miracles el d", "miracles et d"],
  [41, 11, "du Puissent, du", "du Puissant, du"],
  [42, 47, "il set réjouit", "il se réjouit"],
  [42, 53, "les deux et", "les cieux et"],
  [43, 16, "il.est", "il est"],
  [46, 6, "nos miracle évidents", "nos miracles évidents"],
  [46, 33, "leur ira-t", "leur dira-t"],
  [47, 37, "êtes1", "êtes"],
  [53, 26, "les deux dont", "les cieux dont"],
  [53, 55, "les enveloppe entièrement", "les enveloppa entièrement"],
  [54, 12, "à l eau", "à l’eau"],
  [56, 47, "poussière.et", "poussière et"],
  [69, 34, "Il 11’a pas", "Il n’a pas"],
  [70, 24, "a majeurs une", "a toujours une"],
  [70, 24, "une part t", "une part"],
  [71, 28, "séduiraient les serviteurs", "séduiraient tes serviteurs"],
  [72, 5, "jamais préféré un", "jamais proféré un"],
  [73, 8, "lui·d’un", "lui d’un"],
  [86, 4, "Toute rame a", "Toute âme a"],
];

/** The verse-by-verse proofread against the page images, kept as data. */
export function proofFixes(file = "kazimirski-proof.txt"): [number, number, string, string][] {
  return readFileSync(path.join(ROOT, "scripts", "data", file), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const [s, v, from, to] = l.split("|");
      return [Number(s), Number(v), from, to];
    });
}

const CIRCUMFLEX: Record<string, string> = {
  maitre: "maître", connait: "connaît", chaine: "chaîne", apparait: "apparaît", disparait: "disparaît", accroit: "accroît", brulant: "brûlant",
  bruleront: "brûleront", fraicheur: "fraîcheur", gouter: "goûter", gouté: "goûté", rafraich: "rafraîch", diner: "dîner", plait: "plaît", voute: "voûte", sureté: "sûreté",
};

/** Last pass, after the proofread: spacing and punctuation slips of one kind each, and the print's circumflexes. */
export function typeset(t: string) {
  return t
    .replace(/([!?;:])(?=\p{L})/gu, "$1 ")
    .replace(/,(?=\p{L})/gu, ", ")
    .replace(/([.?;]) \.(?!\.)/g, "$1")
    .replace(/ \.$/g, ".")
    .replace(/(?<!\.\.)\. il(?=[ ’])/g, ". Il")
    .replace(/(?<!\.\.)\. ils(?= )/g, ". Ils")
    .replace(/ \)/g, ")")
    .replace(/\( /g, "(")
    .replace(/Ô(?=[\s,!])/g, "O")
    .replace(/(?<!\p{L})À(?=[\s’])/gu, "A")  // the print never puts an accent on a capital A
    .replace(/^- (?=\S)/, "— ")  // the print opens a reply with a long dash
    .replace(/'/g, "’")
    .replace(/ – /g, " — ")
    .replace(/(?<!\p{L})(maitre|connait|chaine|apparait|disparait|accroit|brulant|bruleront|fraicheur|gouter|gouté|rafraich|diner|plait|voute|sureté)/giu, (w) => CIRCUMFLEX[w.toLowerCase()].replace(/^./, w[0]));
}

/** One sura's verses with the corrections made; each must still be found exactly once. */
export function fixed(sura: number, verses: string[]) {
  const out = [...verses];
  for (const [s, v, from, to] of FIXES) {
    if (s !== sura) continue;
    const parts = out[v - 1]?.split(from);
    if (parts?.length !== 2) throw new Error(`fix ${s}:${v} "${from}" no longer applies`);
    out[v - 1] = parts.join(to);
  }
  const done = out.map(clean);
  for (const [s, v, from, to] of proofFixes()) {
    if (s !== sura) continue;
    const parts = done[v - 1]?.split(from);
    if (parts?.length !== 2) throw new Error(`proof fix ${s}:${v} "${from}" no longer applies`);
    done[v - 1] = parts.join(to);
  }
  const set = done.map(typeset);
  for (const [s, v, from, to] of proofFixes("kazimirski-print.txt")) {
    if (s !== sura) continue;
    const parts = set[v - 1]?.split(from);
    if (parts?.length !== 2) throw new Error(`print fix ${s}:${v} "${from.slice(0, 40)}" no longer applies`);
    set[v - 1] = parts.join(to);
  }
  // The print accents a capital E unevenly (a worn or missing stroke), so these words always get the accent.
  return set.map((x) => x.replace(/(?<!\p{L})E(?=(blis|critures?|den|gypt|lif|lisée|loigne|tiez|vangile|lèverez)(?!\p{L})|gypt|loigne-)/gu, "É"));
}

// ───────────────────────────────────────────── alignment ─────────────────────────────────────────────

const STOP = new Set(
  "les des que qui est dans pour par sur vous nous ils elles leur leurs ont sont avec pas plus son ses cette ces ceux celui celle une aux mais comme tout tous toute toutes car donc point sera seront été être avoir lui eux toi moi ton tes mon mes votre vos notre nos dit dis quand alors certes ainsi aussi fait car ceci cela".split(" "),
);
const fold = (w: string) => w.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const stopped = new Set([...STOP].map(fold));
const bag = (t: string) =>
  new Set(
    [...fold(t.replace(/\bAllah\b/g, "Dieu")).matchAll(/[a-z]+/g)]
      .map((m) => m[0])
      .filter((w) => w.length > 2 && !stopped.has(w))
      .map((w) => w.slice(0, 5)),
  );
function dice(a: Set<string>, b: Set<string>) {
  if (!a.size || !b.size) return 0;
  let n = 0;
  for (const x of a) if (b.has(x)) n++;
  return (2 * n) / (a.size + b.size);
}
function pnorm(z: number) {
  const t = 1 / (1 + 0.2316419 * z);
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  return d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
}
const BEADS: [number, number, number][] = [
  [1, 1, 0.8], [1, 2, 0.07], [2, 1, 0.07], [1, 3, 0.012], [3, 1, 0.012], [2, 2, 0.01],
  [2, 3, 0.002], [3, 2, 0.002], [1, 4, 0.002], [4, 1, 0.002], [1, 5, 0.0005], [5, 1, 0.0005],
];
export type Bead = { a: number; b: number; i: number; j: number; lex: number };

export function align(src: string[], ref: string[]): Bead[] {
  const m = src.length;
  const n = ref.length;
  const c = ref.join("").length / Math.max(1, src.join("").length);
  const sb = src.map(bag);
  const rb = ref.map(bag);
  const cost = Array.from({ length: m + 1 }, () => new Float64Array(n + 1).fill(Infinity));
  const back: (Bead | undefined)[][] = Array.from({ length: m + 1 }, () => new Array(n + 1));
  cost[0][0] = 0;
  for (let i = 0; i <= m; i++)
    for (let j = 0; j <= n; j++) {
      if (cost[i][j] === Infinity) continue;
      for (const [a, b, p] of BEADS) {
        if (i + a > m || j + b > n) continue;
        const ls = src.slice(i, i + a).join("").length;
        const lr = ref.slice(j, j + b).join("").length;
        const delta = (lr - ls * c) / Math.sqrt(6.8 * Math.max((ls * c + lr) / 2, 1));
        const lex = dice(new Set(sb.slice(i, i + a).flatMap((s) => [...s])), new Set(rb.slice(j, j + b).flatMap((s) => [...s])));
        const total = cost[i][j] - Math.log(Math.max(1e-12, 2 * pnorm(Math.abs(delta)))) - Math.log(p) - 8 * lex;
        if (total < cost[i + a][j + b]) {
          cost[i + a][j + b] = total;
          back[i + a][j + b] = { a, b, i, j, lex };
        }
      }
    }
  if (cost[m][n] === Infinity) throw new Error("no alignment");
  const beads: Bead[] = [];
  for (let i = m, j = n; i > 0 || j > 0; ) {
    const bd = back[i][j]!;
    beads.push(bd);
    i = bd.i;
    j = bd.j;
  }
  return beads.reverse();
}

// ───────────────────────────────────────────── import ─────────────────────────────────────────────

async function main() {
  const yard = await cached("quran-fr", "hamidullah.txt", "https://tanzil.net/trans/fr.hamidullah");
  const ref: { v: string; t: string }[][] = [];
  for (const line of yard.split("\n")) {
    const [s, v, t] = line.split("|");
    if (t) (ref[Number(s) - 1] ??= []).push({ v, t: t.trim() });
  }
  if (ref.length !== 114) throw new Error("yardstick: " + ref.length);
  const sura45 = JSON.parse(await cached("quran-fr", "page411.json", `${API}&action=parse&page=Page:Le_Koran_(traduction_de_Kazimirski).djvu/411&prop=wikitext`)).parse.wikitext as string;

  await resetVersion("quran", "kazimirski");
  const report: { sura: number; own: string[]; beads: (Bead & { v: string })[] }[] = [];
  let count = 0;
  let cells = 0;
  for (let s = 1; s <= 114; s++) {
    const html = (JSON.parse(await cached("quran-fr/html", `${s}.json`, `${API}&action=parse&page=${BOOK_PAGE}/${s}&prop=text`)) as { parse: { text: string } }).parse.text;
    const p = parseSura(html);
    if (s === 45) {
      const end = tail45(sura45);
      p.verses[p.verses.length - 1] = tidy(`${p.verses[p.verses.length - 1]} ${end.rest}`);
      p.verses.push(...end.items);
    }
    if (p.verses.length !== p.declared) throw new Error(`sura ${s}: ${p.verses.length} verses, ${p.declared} printed`);
    count += p.verses.length;
    const src = fixed(s, s === 1 ? ["Au nom du Dieu clément et miséricordieux.", ...p.verses] : p.verses);
    const own = (i: number) => (s === 1 ? i : i + 1);
    const beads = align(src, ref[s - 1].map((r) => r.t));
    const out: Verse[] = beads.map((bd) => {
      const v = ref[s - 1][bd.j].v;
      const to = bd.b > 1 ? ref[s - 1][bd.j + bd.b - 1].v : undefined;
      const [o1, o2] = [own(bd.i), own(bd.i + bd.a - 1)];
      const his = o1 === o2 ? String(o1) : `${o1}–${o2}`;
      const cell: Verse = { v, t: src.slice(bd.i, bd.i + bd.a).join(" "), ...(to ? { to } : {}) };
      if (o1 > 0 && his !== (to ? `${v}–${to}` : v)) cell.n = his;
      return cell;
    });
    await writeChapter("quran", "kazimirski", "quran", s, out, undefined, TITLES[s] ?? p.title);
    cells += out.length;
    report.push({ sura: s, own: src, beads: beads.map((bd, k) => ({ ...bd, v: out[k].v })) });
  }
  await writeFile(path.join(ROOT, "data", "raw", "quran-fr", "alignment.json"), JSON.stringify(report));
  const all = report.flatMap((r) => r.beads);
  const shapes = new Map<string, number>();
  for (const b of all) shapes.set(`${b.a}-${b.b}`, (shapes.get(`${b.a}-${b.b}`) ?? 0) + 1);
  console.log(`his verses ${count}; cells ${cells}; shapes`, Object.fromEntries([...shapes].sort((x, y) => y[1] - x[1])));
  console.log(`mean shared-word score ${(all.reduce((x, b) => x + b.lex, 0) / all.length).toFixed(3)}; cells scoring 0: ${all.filter((b) => !b.lex).length}`);
  console.log(`suras with the same count as Hafs: ${report.filter((r) => r.own.length === ref[r.sura - 1].length).length}/114`);
}

if (/import-kazimirski\.ts$/.test(process.argv[1] ?? ""))
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });

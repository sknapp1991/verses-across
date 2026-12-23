/**
 * The Bundahishn from a scan of the book itself: E. W. West, Pahlavi Texts, Part I (Sacred Books of the East vol. 5,
 * Oxford, Clarendon Press, 1880; public domain), Internet Archive `pahlavitexts01westuoft` (University of Toronto copy).
 * Replaces the avesta.org e-text import (scripts/import-batch-a.ts `pahlavi`), which carries no licence for this page.
 * Same structure: 34 chapters, verses = West's sections.
 *
 * Two readings of the same page images are merged: the Archive's OCR (hOCR: line boxes and type size, which separates
 * the footnotes and running heads from the text) and Windows' own OCR (reads most of West's circumflexes, which the
 * Archive's English-only OCR drops). What neither reads is corrected by the tables below, checked against the images.
 *
 * Kept: West's translation, his [supplied] and (explanatory) words, his circumflexes. Left out: introduction, footnotes
 * and their marks, running heads, page numbers, signature marks. His italics (supplied words and some letters) are not
 * marked, as in the site's other Pahlavi texts.
 *
 * Files in data/raw/bundahishn-sbe/ (git-ignored; data only, nothing in them is run):
 *   pahlavitexts01westuoft/pahlavitexts01westuoft_hocr.html   archive.org/download/pahlavitexts01westuoft/…
 *   pages/n80.jpg … n228.jpg                                  archive.org/download/pahlavitexts01westuoft/page/nN.jpg
 *   winocr-pages.txt                                          scripts/windows-ocr.ps1 -Pages 80 over those images
 *
 *   npx tsx scripts/import-bundahishn-sbe.ts [--dry <file>]   (--dry: write one text file for review, not the data)
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { resetVersion, ROOT, roman, writeChapter, type Verse } from "./lib/world";

const RAW = path.join(ROOT, "data", "raw", "bundahishn-sbe");
const SCAN = "pahlavitexts01westuoft";
const FIRST_LEAF = 80; // p. 3, "Chapter I."
const LAST_LEAF = 228; // p. 151, the end of chapter XXXIV (the appendix follows)

type Box = { x0: number; y0: number; x1: number; y1: number };
type Line = Box & { size: number; text: string };
type Word = Box & { t: string };

const entities: Record<string, string> = { amp: "&", quot: '"', lt: "<", gt: ">", apos: "'" };
const unescape = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&(\w+);/g, (m, n: string) => entities[n] ?? m);

/** The hOCR pages: leaf number → lines (box, type size, words joined by spaces). */
function hocrPages(html: string) {
  const pages = new Map<number, Line[]>();
  for (const chunk of html.split('<div class="ocr_page"').slice(1)) {
    const n = Number(/ppageno (\d+)/.exec(chunk)![1]);
    const lines: Line[] = [];
    for (const piece of chunk.split(/<span class="ocr_(?:line|header|caption|textfloat)"/).slice(1)) {
      const m = /title="bbox (\d+) (\d+) (\d+) (\d+)[^"]*?x_size (\d+)/.exec(piece);
      if (!m) continue;
      const words = [...piece.matchAll(/<span class="ocrx_word"[^>]*>([\s\S]*?)<\/span>/g)].map((w) => unescape(w[1].replace(/<[^>]+>/g, "")).trim());
      const text = words.filter(Boolean).join(" ");
      if (text) lines.push({ x0: +m[1], y0: +m[2], x1: +m[3], y1: +m[4], size: +m[5], text });
    }
    pages.set(n, lines);
  }
  return pages;
}

/** scripts/windows-ocr.ps1 output: "### pdf page N", then "x,y,w,h x,y,w,h …<TAB>word word …" per line. */
function winPages(txt: string) {
  const pages = new Map<number, Word[]>();
  let cur: Word[] = [];
  for (const line of txt.replace(/^﻿/, "").split(/\r?\n/)) {
    const p = /^﻿?### pdf page (\d+)/.exec(line);
    if (p) {
      pages.set(+p[1], (cur = []));
      continue;
    }
    const [boxes, text] = line.split("\t");
    if (!text) continue;
    const words = text.split(" ");
    boxes.split(" ").forEach((b, i) => {
      const [x, y, w, h] = b.split(",").map(Number);
      cur.push({ x0: x, y0: y, x1: x + w, y1: y + h, t: words[i] });
    });
  }
  return pages;
}

/** Windows' English OCR reads West's circumflexes as other accents. */
const ACCENT: Record<string, string> = { å: "â", ä: "â", â: "â", à: "â", ü: "û", û: "û", ö: "ô", ô: "ô", ë: "ê", é: "ê", ê: "ê", è: "ê", ï: "î", î: "î", í: "î", ì: "î", Å: "Â", Ä: "Â", Â: "Â", Û: "Û", Ü: "Û", Ô: "Ô", Ö: "Ô", Ê: "Ê", É: "Ê", Î: "Î" };
/** What the Archive's OCR may have read in that letter's place. */
const BASE: Record<string, string> = { â: "a&", û: "u", ô: "o60", ê: "e6", î: "i1l!t", Â: "A", Û: "U", Ô: "O", Ê: "E", Î: "I" };

/** Carry the accents of the second reading into the first, letter by letter (both read the same printed line). */
function takeAccents(a: string, b: string) {
  if (!b) return a;
  const n = a.length;
  const m = b.length;
  const cost = (x: string, y: string) => (x === y ? 0 : ACCENT[y] && BASE[ACCENT[y]].includes(x) ? 0.2 : x.toLowerCase() === y.toLowerCase() ? 0.3 : 1);
  const f = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) f[i][j] = Math.min(f[i - 1][j - 1] + cost(a[i - 1], b[j - 1]), f[i - 1][j] + 1, f[i][j - 1] + 1);
  const out = a.split("");
  for (let i = n, j = m; i > 0 && j > 0; ) {
    const c = cost(a[i - 1], b[j - 1]);
    if (f[i][j] === f[i - 1][j - 1] + c) {
      const acc = ACCENT[b[j - 1]];
      if (acc && c === 0.2) out[i - 1] = acc;
      i--;
      j--;
    } else if (f[i][j] === f[i - 1][j] + 1) i--;
    else j--;
  }
  return out.join("");
}

/** The text lines of one leaf: no running head, no footnotes (smaller type, at the foot), no signature mark. */
function bodyLines(lines: Line[], win: Word[]) {
  const out: string[] = [];
  let started = false;
  for (const l of lines) {
    if (l.size < 76) {
      if (started) break; // the footnotes begin
      continue; // the running head
    }
    if (l.size > 100) continue; // the half-title "BUNDAHIS." on the first page
    if (out.length === 0 && /^(\d+ +)?(CHAPTER [ivxlIVXL]+,|BUNDAH[^ a-z]*\.?$)/.test(l.text)) continue; // a running head read in large type
    started = true;
    const second = win
      .filter((w) => (w.y0 + w.y1) / 2 > l.y0 && (w.y0 + w.y1) / 2 < l.y1 && (w.x0 + w.x1) / 2 > l.x0 - 30 && (w.x0 + w.x1) / 2 < l.x1 + 30)
      .sort((p, q) => p.x0 - q.x0)
      .map((w) => w.t)
      .join(" ");
    out.push(takeAccents(l.text, second));
  }
  return out;
}

/**
 * OCR misreadings of one page (leaf), as the page image shows it: "read>printed | read>printed …". Each pair replaces
 * every whole-word occurrence on that leaf, in order.
 */
const PAGE_FIX: Record<number, string> = {
  80: "tanû-1>tanû-î | paslnô>pasînŏ",
  81: "light/>light,'",
  82: "both_spirits>both spirits",
  83: "wozild>would | bûrzisnik>bûrzisnîk",
  85: "words *>words | Ahunavar' s>Ahunavar's | &c. 1>&c.",
  86: "frashakaraT>frashakard | Mitôkht>Mîtôkht | Akoman>Akôman | procedure a>procedure",
  87: "Shatvairô>Shatvaîrô | Spendarma^>Spendarmad | Horvada^>Horvadad | Amerôda^1>Amerôdad | Nâkahê^>Nâkahêd | Tâirêz>>Ṭâîrêv | Zâirl£>Zâîrîk",
  88: "Kala/£ang>Kalakang | 6êr>Sêr | Khtoak>Khûsak | Tarâ^ûk>Tarâzûk | Nimâsp>Nîmâsp | Vahik1>Vahîk | Mâhik>Mâhîk | Pêsh- Parviz>Pêsh-Parvîz | Rakhva^>Rakhvad | Garafra>Garafsa | Vara^t>Varant | Goi>Goî",
  89: "Tlstar>Tîstar | Haptôk-ring>Haptôk-rîng",
  90: "Rapitvin l>Rapîtvîn",
  91: "Atiharmazd>Aûharmazd | Ya^i^n>Yazisn | Ya-sim>Yazisn | Rapltvin>Rapîtvîn | fravihar>fravâhar | * Which>'Which | drti^*>drûg | drû^->drûg",
  92: "£êh>Gêh | arise/>arise.'",
  93: "£êh>Gêh | (^êh>Gêh | £ê1i>Gêh | G&\\>Gêh | £rêh>Gêh | vexed/>vexed.' | me/>me.' | n i s m ô>nismô",
  94: "one- third1>one-third | Fravan/in>Fravardîn | Gâyôman/>Gâyômard | intentions, n.>intentions. 11.",
  95: "Gâyôman/>Gâyômard | Gâyôman^>Gâyômard | binâk>bînâk | zanmi>zanisn | * The>'The | vâ^>vâg | vi^ast>vikast | Mâzinikân>Mâzînîkân",
  96: "Gâyôman/>Gâyômard | Astô-vidâ^1>Astô-vîdâd | Astô-vldâ^>Astô-vîdâd | âvizi->âvizî- | dfanô>danŏ | the . destroyer>the destroyer",
  97: "Gâyômar^>Gâyômard | * With>'With | it/>it.' | Go^ûrvan2>Gôsûrvan",
  98: "* I>'I | Tistar>Tîstar | Tir>Tîr | Haptôk-ring>Haptôk-rîng | Auharmazd>Aûharmazd | hid?>hîd | Gô^ihar :i>Gôkîhar",
  99: "dû^gun>dûggun | Mtopar>Mûspar | Mas-par>Mûspar",
  100: "rô^in>rôgîn | khûn/ak>khûrdak | Kala/£ang>Kalakang | khûr^ak>khûrdak | Tarâ^ûk>Tarâgûk | Vahlk>Vahîk",
  101: "Fradaafafsh>Fradadafsh | Vldadafsh>Vîdadafsh | Vôrûbarct>Vôrûbarst | Vôrû^ar^t>Vôrûgarst | Frada^/afsh>Fradadafsh | Vida^afsh>Vîdadafsh | Vôrûbant>Vôrûbarst | Vorti^ant>Vôrûgarst | Khvaniras>Khvanîras | days \\>days,",
  102: "ânguni-altak>ângunî-aîtak | Tfrtar>Tîstar",
  103: "T!r>Tîr | Tistar>Tîstar | Tlstar>Tîstar | Bûr^>Bûrg",
  104: "gûmikht>gûmîkht | arrow-^0/>arrow-shot | Tatar's>Tîstar's",
  105: "Aspen^argâk !>Aspengargâk | Aspen^argâk>Aspengargâk | VâzLst>Vâzîst | Yashmak>kashmak | Aj&£ast>Kêkast",
  106: "khvâpardârih>khvâpardârîh | Alburn>Albûrz",
  107: "kôfinihâ>kôfânîhâ | ânguni->ângunî- | aitak>aîtak | Amerôda*/>Amerôdad",
  108: "Gôkan/tree4>Gôkard tree | dû^paa?>dûspad | /£iharak>kîharak",
  109: "tô kh mi h>tôkhmîh | m in 1st>mânîst",
  110: "Frada</afsh>Fradadafsh | Vida</afsh>Vîdadafsh | Vorûbarst>Vôrûbarst | Vorubarst>Vôrûbarst | Vôrû^ant>Vôrûgarst | Vorû^arst>Vôrûgarst | sarih>sarîh | the \\>the",
  111: "pâ yak>pâyak | Htigar>Hûgar | T£rak>Têrak | ^\"akâ^-i-Dâltik>Kakâd-i-Dâîtîk | Are^ûr>Arezûr | Aûsindôm>Aûsîndôm | Zari</>Zarid | Mântis>Mânûs | Aira/£>Aîrak | Are^tir-bûm>Arezûr-bûm | RôyLm->Rôyisn- | Padashkhvdrgar>Padashkhvârgar | A'inô>Kînŏ | Ddrspêt>Dârspêt | Kabed-^ikaft>Kabed-sikaft | Siyclk-mûl->Sîyâk-mûî- | Spendyâ^>Spendyâd | Vafar-homand>Vafar-hômand",
  112: "Si/£idâv *>Sikidâv | Arêdvtvsûr>Arêdvîvsûr | sindôm>sîndôm | Kangde^>Kangdez",
  113: "khûn-âhinô>khûn-âhinŏ | A\"akâ^-i-Dâltlk>Kakâd-i-Dâîtîk | A'invar>Kînvar | bridge*2>bridge | Are^ûr3>Arezûr",
  114: "Sagastân l>Sagastân | Khû^istân>Khûgîstân | Mânfo2>Mânûs | Mânasv£ihar>Mânûskîhar | afsdrlh>afsârîh | Aira/£4>Aîrak | Hama^ân>Hamadân | Khvâri^em>Khvârizem | [/Tinô]5>[Kînŏ] | Tûrkistân>Tûrkîstân",
  115: "Are^ûr2>Arezûr | Arum>Arûm | Taparlstân>Taparîstân | Gilân>Gîlân | Bûrsln>Bûrzîn | Bakylr 8>Bakyîr | Frâsiyâz>>Frâsiyâv",
  116: "Siyâk-hômahd>Sîyâk-hômand | ) 11>) | Km®>Kînŏ | Sovbar>Sôvbar | Airân-vê^>Aîrân-vêg | Atarô-pâtakân>Âtarô-pâtakân | Royim-homand>Rôyisn-hômand | snow ') as>snow '), as",
  117: "Ganâvaflf>Ganâvad | Asparq^>Asparôg | Zarin>Zarîn | Dâva^/2>Dâvad | Dâva^>Dâvad | Mi^in>Mîgîn | Marak x>Marak | Khû^istân>Khûgîstân | Kûmfr 4>Kûmîs | Madôfryâdf>Madôfryâd | Virtâsp>Vistâsp | Ar^âsp>Argâsp | Miyân-i->Mîyân-i- | • number>number",
  118: "it. was>it was | * Come>'Come | Ganâva*/1>Ganâvad | Vmâsp>Vistâsp | pû^t-i>pûst-i | Bûrdn-Mitrô>Bûrzîn-Mitrô | Bfoan3>Bîsan | Zrâvaka^/>Zrâvakad | Zrava^f>Zravad | Bi^an>Bîsan | Asparô^4>Asparôg | A\"ê/£ast5>Kêkast | Zarin>Zarîn | Tûrkis->Tûrkîs- | Pârs,>Pârs.",
  119: "Arêdviv->Arêdvîv-",
  120: "Kamrik/>Kamrûd | •Sahi-bûn>Sahî-bûn | J is>is | Pûtik4>Pûtîk",
  121: "arid wind>and wind | Haptok-ring>Haptôk-rîng | Kamrû^4>Kamrûd | 6ahi-bûn>Sahî-bûn | Taparistân>Taparîstân",
  122: "Kyânsih>Kyânsîh | da</i->dadî- | imiverse>universe | go spend>gôspend | mi^ûk>mîgûk",
  123: "Airdn-vê^>Aîrân-vêg | kar^fak>kardak | vine x>vine",
  124: "lâi>lâî | dê^>dêz | khadûinak>khadûînak",
  125: "sar^ak>sardak | Kûmk>Kûrisk | bâr a>bâra | Mdnû^ihar>Mânûskîhar | Ka^au>Kagau | âvi>âvî",
  126: "back/>back,' | B^z>Bez",
  127: "Ely-musk1>Bis-musk | vâi>vâî | Kampt>Karsipt | sar^/ak>sardak | ây in a>âyina | khadûinak>khadûînak",
  128: "Ark1>Ariz | yo^ist>yôgist",
  129: "* Thou>'Thou | alive/>alive.'",
  130: "Spendarma^2>Spendarmad | Rivâs-//##/>Rîvâs-plant | Nêryosang l>Nêryôsang",
  131: "Mashyôi>Mashyôî",
  132: "wrill>will | Mishyôi>Mâshyôî | body/>body.' | mouths, u.>mouths. 11.",
  133: "fire V>fire.' | pês-knûr>pês-khûr",
  134: "repose/>repose.' | Mdshyôi>Mâshyôî | Mâshyôi>Mâshyôî | arise/>arise.' | agitated1/>agitated.' | * Our>'Our | this/>this.'",
  135: "Siyâkmak>Sîyâkmak | Na^âk 1>Nasâk | sar</ak>sardak | Tâ?>Tâz | Tâs-ak>Tâzak | Tâdkân>Tâzîkân | Gûsak>Gûzak | Airânakân>Aîrânakân | Fravâkain>Fravâkaîn",
  136: "Sêni>Sênî | A^inistân>Kînîstân | Dâl 3>Dâî | Sind 4>Sînd",
  138: "para sang>parasang | Berezi-sayang>Berezi-savang | Vohu-fryân>Vohu-fryãn | Urvâzirt>Urvâzist",
  139: "VâzLrt1>Vâzîst | Sp£n£*argâk>Spêngargâk | Sp£nLrt2>Spênist | VâzLst>Vâzîst | vakhshê^>vakhshêd",
  140: "upon l>upon | Yirn>Yim | dâ^-gâs>dâd-gâs | Khvâri^em>Khvârizem | Kâvulistdn>Kâvulistân",
  141: "A^ast1>Kêkast | Bûrdn-Mitrô>Bûrzîn-Mitrô | pû^t-i>pûst-i | Vi^tâspân>Vistâspân",
  142: "Gôkan/1>Gôkard | Gôkard?>Gôkard",
  143: "PanHsa^varin>Pankâsadvarân | mâlign>mâlisn | Pan/£âsa^varân>Pankâsadvarân",
  144: "ass*>ass",
  145: "Mizendardn>Mâzendarân | girdf>gird | And two, of>And two of",
  146: "(asahmêaQ>(asahmêd) | Ganâva^1>Ganâvad | shivanê^>shîvanêd | — -as>—as | TLstar>Tîstar | ambar-i^>ambar-ik | Hacjhayôs3>Hadhayôs",
  147: "Ifâmrôs2>Kâmrôs | (giraQ 3>(gird) | Bûr^ 4>Bûrg | A'âmrds>Kâmrôs | Karcipt>Karsipt | ziyân>zîyân | Hush>Hûsh",
  148: "kar^>kard | afsû</>afsûd | &c.5>&c. | \\\\z\\\\-paring>nail-paring",
  149: "Kahrkâs T>Kahrkâs | nasâl>nasâî | gar^ak>garzak | kaafâk-dânak>kadûk-dânak | kâskinak>kâskînak | to it, 25>to it. 25",
  150: "track l>track | thât>that | Pasiu-haurva>Pasus-haurva | VLy-haurva>Vis-haurva",
  151: "altih>aîtîh | pain l>pain",
  152: "parflsir>padîsâr | Ashem- vohû>Ashem-vohû",
  153: "* O>'O | power 1 1>power! | Harol>Harôî | Khve^nd>Khvegand | Zismand>Zîsmand | Dâltik>Dâîtîk",
  154: "Khvanaidi^2>Khvanaîdis | Dâra^a>Dâraga | 6êd 3>Sêd | A'atru-meyan>Katru-meyan | Ami>Âmi",
  155: "Sind1>Sînd | Mehrâ2>Mehrâ | Arum>Arûm | Mdnu->Mânû- | j/#!har>skîhar | Mânû^ihar>Mânûskîhar | drink5/>drink.' | Khû/istân>Khûgîstân | Dâitlk>Dâîtîk",
  156: "Airân-vê^>Aîrân-vêg | Dâitik>Dâîtîk | Pan^istân>Pangistân | Frâslyâz/>Frâsîyâv | Kûmii7>Kûmîs | Ztmiand8>Zîsmand",
  157: "Khve^and1>Khvegand | Khve^and>Khvegand | s£n>sên | Bâmikân4>Bâmîkân | Ataro->Âtarô- | Tort 8>Tort",
  158: "Giklân>Gîklân | Atarô-pâtakân>Âtarô-pâtakân | Khû^lstân>Khûgîstân | Mesrkân 7>Mesrkân | ristân>rîstân | Kâsak n>Kâsak | Tûs i2>Tûs | Vendeses10>Vendeses",
  159: "Kâsak1>Kâsak | Sind>Sînd | PêWâk-miyân>Pêdâk-mîyân | A\"atru-miyân>Katru-mîyân | Kangde^3>Kangdez | Dâra^a>Dâraga | Alrin-vê^>Aîrân-vêg | turt4>tûst | Frâsiyâz'6>Frâsîyâv | Kyânsih7>Kyânsîh | Zarinmand>Zarînmand | Va/£aêni>Vakaêni",
  160: "anc]>and",
  161: "armê^t>armêst | zor>zôr | whom L>whom I | âfrin>âfrîn | Frâsiyâz>>Frâsîyâv | Vêh1>Vêh",
  162: "HûshêWar *>Hûshêdar | Kyânsih2>Kyânsîh | of the Kayân>(gînâk) of the Kayân | ^ashm>kashm | Yash->kash- | A*ê/£ast>Kêkast | Lake Khvârkem>Lake Khvârizem | Zarinmand>Zarînmand | Asvast>Âsvast | A\"ê/£ast4>Kêkast | Atarô-pâtakân>Âtarô-pâtakân | Sovbar>Sôvbar | Sû^-bâliar>Sûd-bâhar",
  163: "ri^em>rizem | ArshLrang>Arshisang | Zarinmand>Zarînmand | Hama^/ân4>Hamadân | Asvast>Âsvast | copious G>copious",
  164: "A^ê/£ast>Kêkast | Satavês l>Satavês | #/z^/the>and the | (^ânvar)>(gânvar) | A^-i>Az-i | Dahik>Dahâk | partk>parîk | Frê^/ûn>Frêdûn | agâin>again",
  165: "Zaratllstrôtûm>Zaratûstrôtûm | ZaratiLst1>Zaratûst",
  166: "wide- travellers>wide-travellers | Kampt 2>Karsipt | /£ark>kark | Arb3>Ariz | Dâitik4>Dâîtîk | Dâra^a5>Dâraga | Zaratust>Zaratûst | .chief>chief | is the .>is the",
  167: "Ktastik>Kûstîk | is^worth>is worth | Khvaniras9>Khvanîras",
  168: "Gôkan/>Gôkard | tree z>tree | Khû^istân>Khûgîstân | A'amros>Kamrôs | days/>days,' | MêWôk-shêm5>Mêdôk-shêm",
  169: "Knûr>Khûr | T!r2>Tîr | MêV/iyârêm3>Mêdîyârêm",
  170: "Din1>Dîn | shorts/ day>shortest day | Mê^iyârêm>Mêdîyârêm | Mê^ôk-shêm>Mêdôk-shêm | beings measiire 0/time>being a measure of time",
  171: "Spendarma^/>Spendarmad | Spendarma^>Spendarmad | Fravan/in>Fravardîn | Mitrô1>Mitrô | from ,the>from the | A vân>Âvân | va^ar>vakar | Rapitvin>Rapîtvîn | Aûzêrin>Aûzêrîn | Aibisrûtêm>Aîbisrûtêm | Aûshahin>Aûshahîn",
  172: "Vôrûbarct *>Vôrûbarst | Vorti^ant>Vôrûgarst | Frada^afsh>Fradadafsh | Vidadafsh>Vîdadafsh | A vân>Âvân | Rapitvfn>Rapîtvîn | khâni>khânî | Atarô>Âtarô | Din 3>Dîn | Din>Dîn | Airân-vê^>Aîrân-vêg | Spendarma^f>Spendarmad | pitvin>pîtvîn | Rapitvin>Rapîtvîn | Fravan/in>Fravardîn | drought, n.>drought. 11.",
  173: "Rapltvin>Rapîtvîn | Rapitvin>Rapîtvîn",
  174: "Fravan/in>Fravardîn | An/avahist>Ardavahist | Horvada^3>Horvadad | Tir>Tîr | Amerôda^>Amerôdad | Shatvairo>Shatvaîrô | A vân>Âvân | Din>Dîn | Spendarma^>Spendarmad | khûr^fak>khûrdak | Ataro>Âtarô",
  175: "that tt>that it",
  176: "and, ' afterwards>and, afterwards | Bis>Bîs",
  177: "Gôkan/4>Gôkard | imi->uni-",
  178: "andzxt>and are | silvâr>sâlvâr | mivak>mîvak | ^ûr^dk>gûrdâk",
  179: "kavastik>kavastîk | /£amba>kamba | swallow- wort>swallow-wort | pês-pâraklhâ>pês-pârakîhâ | âvzârihâ>âvzârîhâ | kaki^>kakîg | ^âmak>gâmak | rokanô>rôkanô | za/£ava>zakava",
  180: "za^ak>zadak | /£ibâ>kîbâ | san/ak>sardak | ,nut6,>nut, | 24 9.>24.",
  181: "Ashavahist's 2>Ashavahist's | Shatvairo's>Shatvaîrô's | Spendarma^'s>Spendarmad's | HorvadadTs>Horvadad's | /£amba>kamba | AmerôdadTs>Amerôdad's | Y)m-pavan-Ataro>Dîn-pavan-Âtarô | vâ^rang-bôd>vâdrang-bôd | Atarô>Âtarô | cidargun>âdargun | A vân's>Âvân's | KhûrshêdTs>Khûrshêd's | Mân's>Mâh's | Tir's>Tîr's | Gô/s>Gôs's | Din-pa van-Mitrô's>Dîn-pavan-Mitrô's | nest ran>nestran | d^in's>dîn's | VâdTs6>Vâd's | Din-pa van -Din's>Dîn-pavan-Dîn's | Din's>Dîn's | AraTs7>Ard's | Ksâd>Âstâd | Hôrn 8>Hôm | Zamyâ*/>Zamyâd | flower*>flower | Ardashir,>Ardashîr,",
  182: "kal/£>kalk | n ad ûkih>nadûkîh | ^ashm mi/£i.m)6>kashm mîkisn) | Hôrn1>Hôm | that, ' ever>that, 'ever",
  183: "yâtûk-dinôth>yâtûk-dînôîh | dâV>dâd | afsâr^ô>afsârdŏ | thread- girdle>thread-girdle | Nâlkiyas>Nâîkîyas",
  184: "dâ^>dâd | tkread-g\\r&\\e>thread-girdle | Nâikiyas>Nâîkîyas | Taprêz/1>Taprêv | Taprêz/>Taprêv | * Taprêv>'Taprêv | Zâlrl&>Zâîrîk | poison/>poison.' | Taromat5>Tarômat | Mitôkht6>Mîtôkht | ^an>gan | AraA8>Arask | Aeshm's10>Aeshm's",
  185: "Aeshm x>Aeshm | Mitôkht>Mîtôkht | Ara.sk>Arask | Aradc>Arask | ]3>] | Vizarêsh>Vîzarêsh",
  186: "riêdT>rîêd | mêzê</>mêzêd | niklriyih>nikîrâyîh | niklrâi>nikîrâî | dâ^>dâd | mâr- van>mâr-van | till it>kill it | mâro-gnô>mârô-gnô",
  187: "dû^patfT>dûspad | pirih>pîrîh | A'ishmak2>Kîshmak | Vareno>Varenô | âlâi>âlâî | Sê^>Sêg | drû^->drûg | Niydz>Nîyâz | Az 6>Âz | gam and>gamand",
  188: "Az>Âz | Nas *>Nas | nisrû^tih>nisrûstîh | nasâl>nasâî | Friftdr>Frîftâr | mil ay â>milayâ | avakhshinê*/>avakhshînêd | Atghâsh>Aîghâsh | growth -is>growth is | Astô-vidâ^f7>Astô-vîdâd | sari tar>sarîtar",
  189: "sûr-/£ashmih>sûr-kashmîh | zvârdn>zvârân | and. bile>and bile | nivagih>nîvagîh | ^•argâk>gargâk | khâmih>khâmîh",
  190: "me1/>me.' | Gô/£ihar>Gôkîhar | Mû^par>Mûspar",
  191: "h6mand>hômand | târlk>târîk | d£n>dên | afrâ^-pê^âk>afrâg-pêdâk | hand \\>hand | #;z^>and | the hand and>the hand, and",
  192: "eartK\\>earth] | Ashâshagaha^-ê>Ashâshagahad-ê | //z>a;zd/£ân*>Hvandkãn | yarô 5>yarô | Frada^afsh>Fradadafsh | Spitôi^-i>Spîtôîd-i | sinân 6>sînân | Vidadafsh>Vîdadafsh | Airte-râsp>Aîrîz-râsp | sinan7>sînân | Vôrtibarrt>Vôrûbarst | Huvdsp8>Huvâsp | Vôlant>Vôrûgarst | Aakhravâk9>Kakhravâk | Zaraturt>Zaratûst",
  193: "Zarattlst>Zaratûst | vidfarg>vidarg | malnôkih>maînôkîh | Kangde^>Kangdez | S^ukavastân>Saukavastân | Tânkân>Tâzîkân | Pê^yânsai>Pêsyânsaî | Nâivtâk4>Nâîvtâk | Airân-vê^>Aîrân-vêg | Ka^mir>Kasmîr",
  194: "A^itrô-malnô2>Kitrô-maînô | Aghrêra^4>Aghrêrad | Stfukavastân6>Saukavastân | shah6>shah | Panadgi7>Parsadgâ | //z/embya>Hvembya",
  195: "Pêsyânsai 1>Pêsyânsaî | /7z>embya>Hvembya | ^emb>hvemb | Asâm-i 2>Asâm-i | Yamdhurt>Yamâhust | Nâlvtâk>Nâîvtâk | harm3>harm | Airân-vê^*>Aîrân-vêg | nar 4>nar | Zaratust>Zaratûst | Narsih5>Narsih | Vlvanghâû>Vîvanghâû | Tûs 6>Tûs | Nô^ar \\>Nôdar | Giw 8>Gîw | Gû^ar*>Gûdarz | Ibairaz 9>Ibairaz | dhâkhrt10>dhâkhst | all11>all | Nôdar Gîw>Nôdar, Gîw",
  196: "Nihâ^2>Nihâg | Pêsyânsai>Pêsyânsaî | bûsh asp>bûshasp | fa r>far | Dahâk5>Dahâk | ara^ak>arazak | Bêvarisp>Bêvarâsp | FrêVûn>Frêdûn | Dimâvand6>Dimâvand | Kangde^>Kangdez",
  197: "Pêsyânsal>Pêsyânsaî | Pêsyânsai>Pêsyânsaî | Airân-vê^>Aîrân-vêg | Atarô-pâtakân>Âtarô-pâtakân | Stfukavastân>Saukavastân | Alnistân>Kînistân | Pars>Pârs | (Yim-kan/)>(Yim-kard) | Kasmir>Kasmîr | Mâshyôl>Mâshyôî",
  198: "when l>when | Hûshê^ar-mâh2>Hûshêdar-mâh | sirih>sîrîh | Soshyans>Sôshyans | Zaratto>Zaratûst | * Whence>'Whence | (va^idT)4>(vazîd) | Auharmazd>Aûharmazd | which 6>which",
  199: "colour l>colour | things 2>things | fashioned 3>fashioned | pl^ak>pîsak | in ones>in one's | for4>for | past5>past | andarvâi>andarvâî",
  200: "Sôshyans *>Sôshyans | bar â>barâ | Gâyomar^f>Gâyômard | Sa^/vâstarân>Sadvâstarân | black, n.>black. 11. | Mâshyôi,>Mâshyôî,",
  201: "* Why>'Why | garo^mân>garôdmân | bâ^>bâz",
  202: "Frâsiyâz/>Frâsîyâv | marg-ar^ânân>marg-argânân | ( the>'the | nights V>nights.' | Gô/£lhar3>Gôkîhar | Shatvaird>Shatvaîrô",
  203: "* Where>'Where | it l>it | (gftft)>(gûft) | Soshyans>Sôshyans | YasLm>Yazisn | Ya^isn>Yazisn | Hôrn 3>Hôm",
  204: "(alt)>(aît) | vahi^t>vahist | garô^mân>garôdmân | ya^t>yast | Gêti-kharl^1>Gêtî-kharîd",
  205: "on1>on | Akotnan2>Akôman | AshavahLst>Ashavahist | Andar3>Andar | Shatvair6>Shatvaîrô | Spendarma*/>Spendarmad | Tardmat>Tarômat | Nâûnghas4>Nâûnghas | Horvada^>Horvadad | Amerôda^>Amerôdad | Tâirêz/>Tâîrêv | Zâirl£5>Zâîrîk | Srôsh 6>Srôsh | Aeshm 7>Aeshm | Aharman 8>Aharman | A*?9>Âz | Râspl 10>Râspî | Kûstf>Kûstî",
  206: "Kûsti 1>Kûstî | A£>Âz | Gô/£ihar3>Gôkîhar | (mâr)4>(mâr) | vault6>vault | world 6>world | iceless 7>iceless | plain 8>plain | mountain 9>mountain",
  207: "-ATlnvar>Kînvar | H6shyang2>Hôshyang | Slyâk->Sîyâk- | mak 3>mak | Mâshya 4>Mâshya | Gâyoman/>Gâyômard | môrup 5>môrup | Vivanghâû 6>Vîvanghâû | Yangha^/7>Yanghad | 0/Hôshyang>of Hôshyang | Yim,]8>Yim,] | Spitûr9>Spîtûr | Narsih10>Narsih | Rashnû>Rashnû of Kînŏ,'",
  208: "Yimak 1>Yimak | Mlrak>Mîrak | Aspiyin 2>Âspiyân | Zlyinak>Zîyânak | Zardclhim>Zardâhim | Spitûr>Spîtûr | Yim a>Yim | Narsih4>Narsih | then6>then | N£sr-gyâvân 6>Nêsr-gyâvân | (g a dm an)>(gadman) | him7>him | Dahâk 8>Dahâk | Zâinigâv>Zâînîgâv",
  209: "Virafrang>Virafsang | Tâ£>Tâz | Siyâkmak 1>Sîyâkmak | Udal 2>Udaî | ttw>son | Owokhm3>Owokhm | .ww>son | urvaêsm *>urvaêsm | Gadhwithw 5>Gadhwithw | ,ft?#>son | Drft^âs->Drûgâs- | kân 6>kân | FrêWûn>Frêdûn | Aspiyân 7>Âspiyân | sms1>was | ^^>son | #/*>of | tôrâ 8>tôrâ | Sôk-t6râ 9>Sôk-tôrâ | torâ>tôrâ | Spê^-tôrâ>Spêd-tôrâ | Siyâk-tôrâ>Sîyâk-tôrâ",
  210: "Vanfraghesn 1>Vanfraghesn | Aspiydn>Âspiyân | Vivanghâû>Vîvanghâû | Fr&/ûn>Frêdûn | FrêWûn>Frêdûn | him*>him | Frê^fun>Frêdûn | Tû^>Tûg | Airi/£ 3>Aîrîk | Alri/£>Aîrîk | pair 4>pair | Anastokh 5>Anastokh | Gû^ak6>Gûzak | Tfyr>Tûg | AlrL£>Aîrîk | Frêafan>Frêdûn | born 7>born | daughter 8>daughter",
  211: "Khûrshê^-vintk>Khûrshêd-vînîk | ]1>] | khûrshê^>khûrshêd | vinik>vînîk | shê^-vlnlk>shêd-vînîk | sister 2>sister | [and kis sister]>[and his sister] | born3>born | Tti^>Tûg | Airi/£4>Aîrîk | Fm>Fris | Nô^/ar5>Nôdar | Dûrâsrôb 6>Dûrâsrôb | Mânû^->Mânûs- | khûrnâk 7>khûrnâk | Mâm-sozak 8>Mâm-sozak | Frazfoak>Frazûsak | Zfoak 9>Zûsak | , A!ri£>Aîrîk | Fro/ûn>Frêdûn | Frâsiyâ^ 10>Frâsîyâv | Airak,>Aîrak,",
  212: "Za&mi 1>Zaêsm | Tû^>Tûg | FrêWûn>Frêdûn | Frâsiyâz/>Frâsîyâv | Karsêvaz 2>Karsêvaz | Kadân 3>Kadân | Aghrêra^/4>Aghrêrad | andVisak>and Vîsak | Visak>Vîsak | Pfrân6>Pîrân | -Sân \\>Sân | A^ûr>Kûr | 6ân>Sân | Shêdak 8>Shêdak | fryâ 9>fryâ | Frâslyâz/>Frâsîyâv | Yazdân-^arâ^>Yazdân-sarâd | khûr^>khûrd | vahâk10>vahâk | Aghrêra^>Aghrêrad | Gôpatshah11>Gôpatshah | Frâstyâz>>Frâsîyâv | Mântlsv^ihar>Mânûskîhar | [i65.>[16. | Sân and>Sân, and",
  213: "vâr1>vâr | Aghrêratff>Aghrêrad | Frâstyâz>>Frâsîyâv | Aghrêraaf>Aghrêrad | Aghrêra^/>Aghrêrad | Tûhmâspian 2>Tûhmâspian | BarzLrt>Barzîst | Vaêta^-i>Vaêtand-i | Râghinôi^>Râghinôid | Agâimasvâk 3>Agâimasvâk | Mânû^lhar>Mânûskîhar | Kavaâf4>Kavâd | kuspû^T>kuspûd | k a vaâfa kin>kavâdakân | Kavaâf>Kavâd | Kal-Aplvêh>Kaî-Apîvêh | Kai-Apivêh>Kaî-Apîvêh | Kai-Arsh>Kaî-Arsh | Kai-Vyârsh>Kaî-Vyârsh | Kal-Pisân>Kaî-Pisân | Kal-Kâûs>Kaî-Kâûs | Kal-Kdûs>Kaî-Kâûs | Siyâ->Sîyâ- | Siyâvakhsh>Sîyâvakhsh | Kai-Khûsrôb5>Kaî-Khûsrôb",
  214: "Keresdsp 1>Keresâsp | Aurvakhsh 2>Aûrvakhsh | Athrat 3>Athrat | Durôshasp 4>Dûrôshasp | Tû^>Tûg | 5YW>son | Frêdfan>Frêdûn | Lôharâsp 6>Lôharâsp | Aûzâv6>Aûzâv | Kai-Plsin7>Kaî-Pîsîn | Kai-Apivêh>Kaî-Apîvêh | Kai-Kavâ^/>Kaî-Kavâd | Kal->Kaî- | Virtâsp>Vistâsp | Zarlr 8>Zarîr | #^>and | Spend-dâ^f9>Spend-dâd | Pêshyd->Pêshyô- | tanû10>tanû | Spend-dâdf>Spend-dâd | Vohûman11>Vohûman | Atarô-tarsah>Âtarô-tarsah | Mitro-tarsah>Mitrô-tarsah | Pclpak>Pâpak | Sâsdn12>Sâsân",
  215: "Vêh-âfri^>Vêh-âfrîd | and l>and | Zarlr>Zarîr | Spend-dâ^>Spend-dâd | Kai-Apivêh>Kaî-Apîvêh | Farhank 2>Farhank | path3>path | Urva^-gâi-frârt4>Urvad-gâi-frâst | Mânilsv£ihar>Mânûskîhar | glory5>glory | FrêWûn>Frêdûn | Nôktargâ6>Nôktargâ | injure7>injure",
  216: "(ttb)>(tîb) | Aûshbâm V 34>Aûshbâm.' 34 | Aush->Aûsh- | Frâsiyâ^>Frâsîyâv | Sâm 3>Sâm | Dastân 4>Dastân | Sagânsih 5>Sagânsîh | shatrô 6>shatrô | An/avahist>Ardavahist | Kai-Apivêh,>Kaî-Apîvêh,",
  217: "Sparnak 1>Sparnak | Spâhân 2>Spâhân | Khûsrdv>Khûsrôv | Rdi 3>Râi | Dastin>Dastân | Rûdastâm *>Rûdastâm | vârak 5>vârak | Paiti->Paîti- | râsp8>râsp | Aurvadasp 9>Aurvadasp | Hâê/£adâsp 10>Hâêkadâsp | vârak.>vârak.]",
  218: "A'akhshnû.y 1)>Kakhshnûs | Pâitirasp>Pâîtîrasp | Hardarm2>Hardarsn | Hardâr 3>Hardâr | Spitâmân4>Spîtâmân | Vidast 5>Vîdast | Ra^an 6>Ragan | Dûr£sr6b 7>Dûrâsrôb | Mânû5v£ihar 8>Mânûskîhar | Paitirâsp>Paîtirâsp | kad>had | Arâsti 9>Ârâsti | ratfot>ratûst | religion 10>religion | Arâsti>Ârâsti | Mê^yôk-mâh n>Mêdyôk-mâh | , when he brought>tûst, when he brought | • 3.>3. | Kakhshnûs son>Kakhshnûs, son",
  219: "worship 1>worship | Airân-vê^>Aîrân-vêg | MêWyôk->Mêdyôk- | Môbads2>Môbads | Zaratû^t3>Zaratûst | daughters4>daughters | Isa^Vclstar5>Isadvâstar | Aûrvatadf-nar 6>Aûrvatad-nar | Khûrshêflf-/£ihar7>Khûrshêd-kîhar | Isa^vâstar>Isadvâstar | Aurvataflf-nar>Aûrvatad-nar | Yim8>Yim | Khûrshê</~/£ihar>Khûrshêd-kîhar | Kangdez8>Kangdez | Srit>Srît | Pôru/£ist 9>Pôrukîst | Aftrvataaf-nar>Aûrvatad-nar | Khûrsh^-^ihar>Khûrshêd-kîhar | (/£akar)>(kakar) | wife10>wife | (paâfakhshah)>(pâdakhshah)",
  220: "Isaafvâstar>Isadvâstar | Ururvi^a2>Ururvîga | Aran^-i>Arang-i | Birâ^ân3>Bîrâdân | 7 *.>7.",
  221: "Isadfvâstar>Isadvâstar | Hûshê^ar-mâh x>Hûshêdar-mâh | Sôshyans2>Sôshyans | Hvôv3>Hvôv | Zaraturt>Zaratûst | Nêryôsang 4>Nêryôsang | Anâhi^5>Anâhîd | myriads6>myriads | zV7>it | Dughdâ 8>Dughdâ | Frahimravâ 9>Frahimravâ | Zaratust>Zaratûst",
  222: "(' priests ').>('priests'). | Bahak2>Bahak | Atarô->Âtarô- | Mâhda^/>Mâhdad | M&/yôk-mâh>Mêdyôk-mâh | vindâ^/3>vindâd | Mê^yôk-mâh>Mêdyôk-mâh | Kâ^4>Kâd | Arâstih>Ârâstîh | Paitirâsp5>Paîtirâsp | Shâhpûhar6>Shâhpûhar | Kzd>Kâd | farmâ^âr>farmâdâr | Dârâf 7>Dârâî | Âtarô-pâ^8>Âtarô-pâd | Dâ^->Dâd- | ar^â>ardâ | Dâ^lrâ*/>Dâdîrâd | ^^ of>son of | Atarô->Âtarô- | d£d>dâd | Mdnû^ihar>Mânûskîhar | Vohûman-/£ihar>Vohûman-kîhar | 5W of>son of | Fryânô 9>Fryânô | Bâhak 10>Bâhak | Frê^/ûn>Frêdûn | tt?# of>son of",
  223: "shâltar1>shâîtar | Vlnâsp>Vînâsp | Fra^t>Frast | Gâk2>Gâk | ,^w of>son of | Ra^an>Ragan | ^^ of>son of | Mânû.sv£!har 3>Mânûskîhar | varâ£>varâz | afztW-dâk>afzûd-dâk | ^» of>son of | Shlrtashôsp>Shîrtashôsp | Parytva>Parstva | Urva^-g4>Urvad-gâ | Zarlr>Zarîr | Mântis4>Mânûs | Dûrnâmlk>Dûrnâmîk | Nôdar 5>Nôdar | Mânûs/£ihar>Mânûskîhar | akâvk/>akâvîd | «• «?# of>is son of | Man/ân-vêh 6>Mardân-vêh | vind^>vindâd | Vind4^-i-p^4k>Vindâd-i-pêdâk | btikht \\>bûkht | Vâê-blikht>Vâê-bûkht | Htimâi>Hûmâî | daughter 8>daughter | bûkht son of Bahak>bûkht, son of Bahak | Nigâs>Nîgâs",
  224: "M£h-ayâr>Mâh-ayâr | PûyLm-shâ^>Pûyisn-shâd | Afrobag->Afrôbag- | vindâ^/>vindâd | Vindâ^-i-pê^âk>Vindâd-i-pêdâk | khtWâyih>khûdâyîh | v^lhar1>kîhar | call 2>call | ' the administra->'the administra- | Dâ^akih-i>Dâdakîh-i | AshôvahLstô)3>Ashôvahistô) | Yûd4n-Yim>Yûdân-Yim | Vâhr4m-shâ^/>Vâhrâm-shâd | Atarô-p^>Âtarô-pâd | Zâ^-sparham 4>Zâd-sparham | Zaratust>Zaratûst",
  225: "Zâ^-sparham>Zâd-sparham | Yim l>Yim | Atarô-pâ^/>Âtarô-pâd | HârmV2>Hâmîd | AshôvahLrt>Ashôvahist | (^âkinam)>(gâkînam)",
  226: "Gâyôman/>Gâyômard | years*>years | years 7>years | Mâshyôi>Mâshyôî | Hoshyang>Hôshyang | world,>world.",
  227: "millennium l>millennium | Dahâk 2>Dahâk | (^ reign>reign | Frê^ûn 3>Frêdûn | fat hun->five hun- | Alri/£>Aîrîk | Mânû5v£ihar4>Mânûskîhar | M£nûs/£ihar>Mânûskîhar | Jjiftshkhvâr- gar)>(dûshkhvâr-gar) | gar) 5>gar) | Frasiyâ^ j>Frâsîyâv; | years. *>years. | Kai-Kabâ^7>Kaî-Kabâd | Kai-KMs>Kaî-Kâûs | Kai-Khûsrôv>Kaî-Khûsrôv | Kai-Lôrâsp 8>Kaî-Lôrâsp | Kai-VLstâsp>Kaî-Vistâsp | years. ']$>years. | - 8.>8. | Spend-dâ^>Spend-dâd | 'Vohûman10>Vohûman",
  228: "Hûmâl>Hûmâî | A'lhar-â^â^1>Kîhar-âzâd | Dârâi>Dârâî | Adtânians>Askânians | Ardashlr>Ardashîr | Rûman2>Rûman",
};
/** Misreadings that are the same wherever they occur (whole words). */
const WORD_FIX: Record<string, string> = {
  "Albûrn": "Albûrz",
  "Albûrn2": "Albûrz",
  "Tlstar": "Tîstar",
  "Tistar": "Tîstar",
  "Ttstar": "Tîstar",
  "Tfotar": "Tîstar",
  "Tfctar": "Tîstar",
  "Tfyr": "Tîr",
  "Hôrn": "Hôm",
  "Khvaniras": "Khvanîras",
  "Kangde^": "Kangdez",
  "Kangde^3": "Kangdez",
  "Arêdvivsûr": "Arêdvîvsûr",
  "Aûsindôm": "Aûsîndôm",
  "Pûtik": "Pûtîk",
  "Arêdvtvsûr": "Arêdvîvsûr",
  "Haptok-ring": "Haptôk-rîng",
  "Gâyôman/": "Gâyômard",
  "Gâyôman^": "Gâyômard",
  "Siyâkmak": "Sîyâkmak",
  "Gâyômar^": "Gâyômard",
  "VLstâsp": "Vistâsp",
  "VLrtâsp": "Vistâsp",
  "Virtâsp": "Vistâsp",
  "Zaratû^t": "Zaratûst",
  "Zaratûrt": "Zaratûst",
  "TLstar": "Tîstar",
  "Dâltik": "Dâîtîk",
  "Frâsiyâz>": "Frâsîyâv",
  "Frâsiyâv": "Frâsîyâv",
  "Rapitvin": "Rapîtvîn",
  "Atarô": "Âtarô",
  "Aspiyân": "Âspiyân",
  "Mânû^ihar": "Mânûskîhar",
  "Kai-Khûsrôb": "Kaî-Khûsrôb",
  "non- Iranian": "non-Iranian",
  "Mitrô - akâvîd": "Mitrô-akâvîd",
  "help ' by": "help' by",
  "Tfrtar": "Tîstar",
  "Khvârih": "Khvârîh",
  "Anirân": "Anîrân",
  "Asûrik": "Asûrîk",
  "Khvâst-airikht": "Khvâst-aîrikht",
  "Yazdân-airikht": "Yazdân-aîrikht",
};

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&");
const used = new Set<string>();
/** Replace `from` where it stands as a whole word (not inside a longer one). */
function swap(line: string, from: string, to: string) {
  const left = /^[\p{L}\p{N}]/u.test(from) ? "(?<![\\p{L}\\p{N}])" : "";
  const right = /[\p{L}\p{N}]$/u.test(from) ? "(?![\\p{L}\\p{N}])" : "";
  return line.replace(new RegExp(left + esc(from) + right, "gu"), () => to);
}
function fixLine(leaf: number, line: string) {
  for (const pair of PAGE_FIX[leaf]?.split(" | ") ?? []) {
    const at = pair.lastIndexOf(">"); // the OCR reading may itself hold a ">"
    const next = swap(line, pair.slice(0, at), pair.slice(at + 1));
    if (next !== line) used.add(`${leaf} ${pair}`);
    line = next;
  }
  for (const [from, to] of Object.entries(WORD_FIX)) if (line.includes(from)) line = swap(line, from, to);
  return line;
}
const lineLog: string[] = [];

/** Line-end hyphens: the pairs where the hyphen is part of the word (all others are the printer's). */
const KEEP_HYPHEN = new Set<string>(["Afrôbag-vindâd", "Bis-herb", "Bôr-tôrâ", "Dâd-ardâ", "Dîn-pavan", "Kaî-Lôharâsp", "Mêdyôk-mâh", "Mîyân-i-dast", "Pûr-tôrâ", "Rôyisn-hômand", "Urvatad-nar", "Vâê-bûkht", "afzâr-hômand", "arch-fiends", "co-operating", "dog-sheep", "dye-plant", "energetic-curing", "evil-speaking", "finger-breadth", "grape-vine", "hundred-petalled", "i-dast", "lote-plum", "moon-beam", "mûî-mand", "nail-paring", "non-Iranian", "orange-scented", "rue-like", "sar-i", "seventy-five", "sixty-five", "spirit-world", "sweet-scented", "tradition-informed", "twenty-nine", "twenty-three", "watch-dog", "water-beaver", "wide-formed", "Âtarô-bôndak", "Âtarô-dâd", "Âtarô-pâtakân", "ângunî-aîtak"]);

/** OCR slips corrected in the assembled verses: [chapter, verse, read, printed]; checked against the page images. */
const FIX: [number, number, string, string][] = [
  // the whole of chapter XXXIII is in West's square brackets, opening on its heading
  [33, 0, "The family", "[The family"],
  // i and î where both OCRs guessed: read on the page images at three times size (the print itself varies)
  [7, 12, "Vâzîst", "Vâzist"],
  [12, 20, "Frâsîyâv", "Frâsiyâv"],
  [17, 1, "Vâzîst", "Vâzist"],
  [17, 2, "Vâzîst", "Vâzist"],
  [20, 7, "Kâsik", "Kâsîk"],
  [20, 12, "Khûgîstân", "Khûgistân"],
  [22, 10, "Kamindân", "Kamîndân"],
  [28, 44, "kamârikân", "kamârîkân"],
  [31, 9, "Vânidâr", "Vânîdâr"],
  [31, 14, "Bitak", "Bîtak"],
  [31, 23, "Barzîst", "Barzist"],
  [32, 7, "Ururvîga", "Ururviga"],
];

/** Slips that are the same everywhere. */
const ALL_FIX: [RegExp, string][] = [
  // names broken at a line end, where the OCR lost the circumflex on one half
  [/\bAuharmazd/g, "Aûharmazd"],
  [/\bAkoman\b/g, "Akôman"],
  [/\bKai-(?=[A-Z])/g, "Kaî-"],
  [/khadûinak/g, "khadûînak"],
  [/\bAlbûrn\b/g, "Albûrz"], // z read as n, on a name broken at a line end
];

/**
 * A quotation mark the OCR set apart (spaces on both sides) is given back to its word: it closes after a stop or a
 * question, opens after a colon or "thus", and otherwise ("call ' air,'") opens before a small letter.
 */
const quotes = (s: string) =>
  s
    .replace(/(?<=[.?!]) ' /g, "' ")
    .replace(/(?<=[:]|thus) ' /g, " '")
    .replace(/(?<=[,;]) ' (?=[A-Z])/g, " '")
    .replace(/(?<=[,;]) ' /g, "' ")
    .replace(/(?<=[\p{L})]|say) ' (?=[\p{L}-]+[,;.]')/gu, " '")
    .replace(/(?<=say) ' /g, " '")
    .replace(/(?<=\p{L})' s(?!\p{L})/gu, "'s")
    .replace(/\(' /g, "('")
    .replace(/ '(?=\))/g, "'")
    // West's figure "1" as a footnote mark, read as a lone letter l (no word is a lone l)
    .replace(/(?<=[\p{L})'"]) l(?=[,;.:]| [a-z])/gu, "");
const clean = (s: string) =>
  quotes(s)
    .replace(/[‘’´`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .replace(/ ?— ?/g, "—") // the book sets its dashes close
    .replace(/ ([,.;:!?])/g, "$1")
    .replace(/([([]) /g, "$1")
    .replace(/ ([)\]])/g, "$1")
    .trim();

/**
 * West's footnote marks: a figure (1 to 14) on or after a word. A section number also is a figure, but is followed by a
 * full stop and a capital. The text itself writes its numbers in words.
 */
const MARK = "(?:1[0-4]|[1-9])";
const marksOn = [
  `(?<=[A-Za-zâêîôûÂÛ'")\\]\\/,;:!?_.*^])(?<![0-9],)${MARK}(?![0-9])`, // attached to a word or a stop
  `(?<=[A-Za-zâêîôûÂÛ)\\]]) ${MARK}(?=[\\s,.;:'")\\]?!]|$)`, // after a word
  `(?<=['")\\]\\/,;:!?]) ${MARK}(?=[,;:'")\\]]| [A-Za-z('])`,
].map((re) => new RegExp(re, "g"));
const dropMarks = (s: string) => marksOn.reduce((t, re) => t.replace(re, ""), s).replace(/ ([,.;:!?])/g, "$1");

type Chapter = { ch: number; text: string };

const joins: string[] = [];
async function chapters(): Promise<Chapter[]> {
  const hocr = hocrPages(await readFile(path.join(RAW, SCAN, `${SCAN}_hocr.html`), "utf8"));
  const win = winPages(await readFile(path.join(RAW, "winocr-pages.txt"), "utf8"));
  const out: { ch: number; lines: string[] }[] = [];
  for (let leaf = FIRST_LEAF; leaf <= LAST_LEAF; leaf++) {
    for (let line of bodyLines(hocr.get(leaf) ?? [], win.get(leaf) ?? [])) {
      const h = /^\[?(?:CHAPTER|Chapter)\s+([IVXL]+)/.exec(line.trim().length < 24 ? line.trim() : "");
      if (h) {
        const n = roman(h[1]);
        if (n !== out.length + 1) console.warn(`  leaf ${leaf}: heading "${line}" where chapter ${out.length + 1} is expected`);
        out.push({ ch: out.length + 1, lines: [] });
        continue;
      }
      line = fixLine(leaf, line);
      lineLog.push(`${leaf}\t${line}`);
      if (!out.length) throw new Error(`text before chapter 1: ${line}`);
      out[out.length - 1].lines.push(line.trim());
    }
  }
  for (const [leaf, list] of Object.entries(PAGE_FIX))
    for (const pair of list.split(" | ")) if (!used.has(`${leaf} ${pair}`)) console.warn(`  unused PAGE_FIX: leaf ${leaf} "${pair}"`);
  return out.map(({ ch, lines }) => {
    let text = "";
    for (const l of lines) {
      const end = /([^\s-]+)-$/.exec(text);
      const start = /^([^\s,.;:'’)\]]+)/.exec(l);
      if (end && start) {
        const pair = `${end[1]}-${start[1]}`;
        joins.push(pair);
        text = (KEEP_HYPHEN.has(pair.replace(/^[('‘[]+|[0-9]+$/g, "")) ? text : text.slice(0, -1)) + l;
      } else text += (text && !/—$/.test(text) ? " " : "") + l;
    }
    return { ch, text: dropMarks(clean(text)) };
  });
}

/** A section number as the OCR may give it ("o.", "i.", "IO.", "2 1."). */
const number = (s: string) => Number(s.replace(/\s/g, "").replace(/^[nu]$/, "11").replace(/[iIl!|]/g, "1").replace(/[oO]/g, "0"));

/** Split a chapter at its section numbers, taken only in sequence; drop footnote marks. */
function verses({ ch, text }: Chapter): Verse[] {
  const marks = [...text.matchAll(/(?<=^|\s)(\[?)((?:[0-9iIl!|oO] ?){1,2}|[nu])[.,](?= \S)/g)].map((m) => ({ n: number(m[2]), at: m.index!, from: m.index! + m[0].length + 1, open: m[1] }));
  const cuts: typeof marks = [];
  let next = marks[0]?.n === 0 ? 0 : 1;
  for (let at = 0; ; ) {
    const m = marks.find((c) => c.at >= at && c.n === next) ?? marks.find((c) => c.at >= at && c.n === next + 1);
    if (!m) break;
    if (m.n !== next) console.warn(`  ${ch}: section ${next} not found`);
    cuts.push(m);
    at = m.from;
    next = m.n + 1;
  }
  if (!cuts.length || cuts[0].at > 0) console.warn(`  ${ch}: text before the first section: ${text.slice(0, cuts[0]?.at ?? 80)}`);
  return cuts.map((c, i) => {
    let t = c.open + text.slice(c.from, i + 1 < cuts.length ? cuts[i + 1].at : undefined).trim();
    for (const [re, to] of ALL_FIX) t = t.replace(re, to);
    FIX.forEach(([fc, fv, from, to], k) => {
      if (fc !== ch || fv !== c.n) return;
      if (t.includes(from)) {
        t = t.replace(from, to);
        usedFix.add(k);
      }
    });
    return { v: String(c.n), t: clean(t) };
  });
}
const usedFix = new Set<number>();

async function main() {
  const all = (await chapters()).map((c) => ({ ch: c.ch, verses: verses(c) }));
  FIX.forEach((f, i) => usedFix.has(i) || console.warn(`  unused FIX: ${f[0]}:${f[1]} "${f[2]}"`));
  const total = all.reduce((n, c) => n + c.verses.length, 0);
  console.log(`bundahishn/west-bd: ${all.length} chapters, ${total} verses`);
  const lf = process.argv.indexOf("--lines");
  if (lf > 0) await writeFile(process.argv[lf + 1], lineLog.join("\n") + "\n");
  const dry = process.argv.indexOf("--dry");
  if (dry > 0) {
    console.log([...new Set(joins)].join(" | "));
    await writeFile(process.argv[dry + 1], all.flatMap((c) => c.verses.map((v) => `${c.ch}:${v.v}\t${v.t}`)).join("\n") + "\n");
    return;
  }
  if (all.length !== 34 || total !== 615) throw new Error("the structure differs from West's 34 chapters, 615 sections");
  await resetVersion("bundahishn", "west-bd");
  // Chapter 23 (Dec 22, Skylar's OK to use judgement, after Fable's review): verse 2 is a medieval myth of a people's
  // origin, in West's 1880 wording; kept as printed, with this note shown above the chapter.
  const NOTES: Record<number, string> = {
    23: "Verse 2 tells a medieval myth that traces a people to a demon and a witch, in West's 1880 wording, which uses a term now considered offensive. It is reproduced unaltered as a record of the text and its translation; this site does not endorse it.",
  };
  for (const c of all) await writeChapter("bundahishn", "west-bd", "bundahishn", c.ch, c.verses, NOTES[c.ch]);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

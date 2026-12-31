/**
 * Import a Bible from eBible.org (VPL format) into public/texts/bible/<version>/<book>/<chapter>.json
 *
 *   npx tsx scripts/import-ebible.ts <versionId> [--force]
 *
 * The version must exist in data/catalog.json with an `import` block ({ provider: "ebible", id }; or a Door43 repo at a
 * release tag, { provider: "door43", repo, ref, commit }: scripts/door43.ts reads its USFM into the same VPL lines).
 * Downloads are cached in data/raw/ (git-ignored); --force re-downloads.
 * Verify the licence on the eBible details page BEFORE adding a version to the catalog.
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, stat, writeFile, access } from "node:fs/promises";
import path from "node:path";
import { unzipSync, strFromU8 } from "fflate";
import { catalogSchema, chapterSchema, type Chapter } from "../src/lib/schema";
import { VPL_CUTS_VERSES, VPL_MENDED } from "./ebible-cuts";
import { door43Files, door43Lines } from "./door43";

const ROOT = path.resolve(__dirname, "..");
const RAW_DIR = path.join(ROOT, "data", "raw");
// Source of truth (per chapter). scripts/pack-texts.ts bundles them per book into public/texts for the site.
const TEXT_DIR = path.join(ROOT, "data", "texts");

/** eBible VPL book codes that differ from our (USFM, lowercase) book ids. */
const VPL_TO_BOOK: Record<string, string> = {
  SOL: "sng",
  EZE: "ezk",
  JOE: "jol",
  NAH: "nam",
  MAR: "mrk",
  JOH: "jhn",
  PHI: "php",
  JAM: "jas",
  "1JO": "1jn",
  "2JO": "2jn",
  "3JO": "3jn",
  "4ES": "2es", // 2 Esdras (= 4 Ezra), eng-web
  PRM: "man", // Prayer of Manasseh, eng-web
};

async function exists(p: string) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

/** Typos in the eBible source files: version → [source verse, as printed, corrected]. Verse numbers never move. */
const FIXES: Record<string, [string, string, string][]> = {
  luther1912: [["JDG 11:25", "gerechtet 518heeft oder", "gerechtet oder"]], // stray digits and a Dutch word
  leeser: [["PSA 5:3", "1ook up", "look up"]],
  // Judson's file types a gloss on "Hallelujah" (a footnote: the word = "great is God's glory") after the psalm.
  "mya-judson": [
    ["PSA 113:9", " ဟာလေလုယ=ဘုရားသခင် ဘုန်းကြီး ပါပေ ၏", ""],
    // Deuteronomy 2:2 and 2:3 each carry both verses; each keeps its own words (divided as the other e-text of Judson,
    // getBible "judson", divides them).
    ["DEU 2:2", " တဖန် မြောက် မျက်နှာသို့သွား ကြဦးလော့။", ""],
    ["DEU 2:3", "သင်တို့သည် ကာလအချိန်စေ့အောင် ဤတောင်ကိုလှည့်လည်ကြပြီ။ ", ""],
  ],
  // The source types a verse number into the words at the start of two verses (eBible's USFM too: "\v 12 12 जव…").
  "dhn-twftw": [
    ["ACT 1:12", "12 जव", "जव"],
    ["LUK 15:32", "1 पुन", "पुन"],
    ["GEN 7:2", " (लेव्यव्यवस्ता 11)", ""], // the one cross-reference that names only a chapter
    ["EZE 15:4", "``````", ""], // six stray backticks
    // Colossians 2:19's words sit in 2:18, and 2:19 holds a rendering of 3:19 (which has its own): the words go to
    // 2:19, and 2:18, whose own words the file has nowhere, shows as missing.
    ["COL 2:18", "आरू ओको शिरोमणि क धरने नी रयता जिनासे सारी देह जुडू आरू पट्टा क द्वारा पावीन पुछीन देखीन आरू एक साथे गठकर, यहोवा–भगवान की आरू छे बढ़ती जाती छे।", ""],
    ["COL 2:19", "ए घर वाळा आपसी–सआपसी घर वाळी सी मोंग राखो, आरू ओका सी वातड़ो व्यवहार मा करो।", "आरू ओको शिरोमणि क धरने नी रयता जिनासे सारी देह जुडू आरू पट्टा क द्वारा पावीन पुछीन देखीन आरू एक साथे गठकर, यहोवा–भगवान की आरू छे बढ़ती जाती छे।"],
    // Each holds another verse's words in place of its own (2:22's; 1:8's), so it shows as missing.
    ["COL 2:21", "यो सब समान काम मा लावता लावता नष्ट होय जाछे काहकि यो मानुस की हुकुम आरू शिक्षा क लारे", ""],
    ["JON 1:11", "ती चे योना काजे कोया, “हामुक देखाड़ की कुनीन कोरता यी पीड़ा हामरे पोर आय पोड़ली छे?”", ""],
  ],
  // Holiya gives Romans 16:23-24 as one verse, typing the second number into the words ("23 (२४) गयुस…") and leaving 24 empty.
  "hoy-twftw": [
    ["ROM 16:23", "(२४) ", ""],
    // A neighbouring verse's words, or a near-duplicate of them, typed into a verse beside its own (36:28 and 36:29 each
    // hold both).
    ["EXO 4:4", " कि आ लॉकुर विश्‍वास माळुल कि नीम पुर्वजगोळ परमेश्वर मतलब अब्राहम उन परमेश्वर, इसहाक उन परमेश्वर, अदिक याकूब उन परमेश्वर, यहोवा नीनी दर्शन कोटान.”", ""],
    ["EZE 26:12", " अदिक ना नीन हाळगोळ्द सुरताल बंद माळाईन, अदिक नीन वीणागोळ आवाज मात्त केळ बंदीत.", ""],
    ["EZE 36:28", " ना नीम इक नीम्द सप्पा अशुध्दता देल बीळसाईन, अदिक अन्न पैदा माळोद आग्या कोटकु, अदरी वाळुसाईन अदिक नीम न्याड्या अकाल केडुतीदील.", ""],
    ["EZE 36:29", "नीव आ द्याश दा बसुसीर जो ना नीम आप्पगोळी कोटीदीन; अदिक नीव नान प्रजा ठहरूसीर, अदिक ना नीमव परमेश्वर ठहरूसाईन. ", ""],
  ],
  // The Wolio VPL types a section's verse range (the USFM's \sr line) into the verse before the heading.
  "wlo-wbt": [["GEN 35:22", " 35:22-29", ""]],
  // Typing debris, the words themselves untouched: a run of "@" (asg), two stray USFM-like slashes (eka), "***" (bsp).
  "asg-ldti": [["JER 8:2", "@@@@@@@", ""]],
  "eka-list": [
    ["1SA 25:1", "/s ", ""],
    ["1SA 30:13", "/ ", ""],
    // The whole of 1:31 copied onto the end of 1:30.
    ["1KI 1:30", " Owo Betiseba kehm gongo esamahr ebe go ndi, fere noongo tanne go esamahr ntul, kehm bungu re, <<Nong nsoo ewame, ntula Devid bel nlabe elkpin!>>", ""],
  ],
  "bsp-pbt": [
    ["MAT 21:41", " ***", ""],
    // A copy of 27:5 on the end of 27:4.
    ["EXO 27:4", " Məcəmbər mi kəbər ka tetek toloŋnɛ tantɔf, deŋeci da manta mamɔkɔ mɛcbəp dacɔ da tetek.", ""],
  ],
  // Underserved languages, wave 2.
  // Juray: the publisher's USFM puts the first sentence of Acts 8:1 (Saul's consent) before the verse number, where the
  // VPL loses it.
  "juy-twftw": [["ACT 8:1", "ତିଆଡିଡ୍‌", "ତିପାନନ୍‌ ଆରନବ୍ବୁ ଆସନ୍‌ ସାଓଲନ୍‌ ନିୟ୍‌ ଅଡ଼େଏନ୍‌ । ତିଆଡିଡ୍‌"]],
  // Etulo: the VPL loses the "[" that opens John 8:1-11 (its "]" at 8:11 stays).
  "utr-itdal": [["JOH 8:1", "Ta iYesu", "[Ta iYesu"]],
  // Dieri: three notes naming the church day a passage is read on, typed into the words. The USFM marks
  // them as \lit, like its 166 others, which the VPL leaves out.
  "dif-reuther": [
    ["ROM 10:8", " (Dakani jaura Andreas ditjini.)", ""],
    ["JOH 16:23", " (Ngantjani‐jaura Rogate ditjini.)", ""],
    ["1JO 4:16", " (Dakani jaura G. D. 1 Trinitatis.)", ""],
  ],
  // Picture captions, verse numbers and cross-references typed into the words.
  "dne-twftw": [
    ["MAT 18:6", " Millstonejpgcol Bhando bhabhele bhiyagha kwa lwalwa 18:6 Millstone. jpgcol Bhando bhabhele bhiyagha kwa lwalwa", ""],
    ["MAR 15:12", "14 Pilatu", "Pilatu"],
  ],
  "mwe-pbt": [
    ["JOH 2:14", "v 14 Bhai", "Bhai"],
    ["LUK 5:18", " 5:18", ""],
  ],
  "poy-pbt": [
    ["JOH 2:14", " 14", ""],
    ["MAR 8:34", " Luka 14.27.", ""],
    ["REV 22:21", "7 Manemu", "Manemu"],
  ],
  "goj-twftw": [
    ["HEB 2:7", " भजन 8.6", ""],
    ["HEB 12:27", " हाग्गै 2.6", ""],
    ["JOH 18:37", " 1 यूह. 4:6", ""],
  ],
  "tgl-ulb": [
    ["2CH 3:16", " *", ""], // a stray asterisk
    // Headings of the five books of Psalms that the source types into the verse beside them.
    ["PSA 41:13", " Ikalawang Aklat", ""],
    ["PSA 72:20", " Ikatlong Libro", ""],
    ["PSA 90:1", "Ika-apat na aklat. ", ""],
    ["PSA 106:48", " Ikalimang Aklat", ""],
  ],
};

// Underserved languages, wave 3 (in a block of its own).
Object.assign(FIXES, {
  // A number typed at the start of Mark 1:1.
  "ztp-wbt": [
    ["MAR 1:1", "14 Mod", "Mod"],
  ],
  // A number typed at the start of John 16:1.
  "bfz-tlf": [
    ["JOH 16:1", "28 “", "“"],
  ],
  // A cross-reference typed after 1 Corinthians 12:2.
  "bhi-twftw": [
    ["1CO 12:2", " गलाती 4:8", ""],
  ],
  // A stray asterisk.
  "ydd-afii": [
    ["LUK 2:24", "*", ""],
  ],
  // Cross-references typed after two verses, without USFM markers.
  "hwo-seed": [
    ["LUK 1:33", " 1:33 2 Samaila 7:12; 13; 16; Ishaya:haya 9:7 1:33, Ndaniyel 2:44; 7:27; Mika 4:7.", ""],
    ["MAT 21:32", " 21:32 Luka 3:12; 7:29-30.", ""],
  ],
  // The VPL prints the headings of the two endings of Mark (\ms1) inside the verse before each, and leaves the
  // publisher's "[" behind them: the headings go and each "[" opens its own verse, as in the USFM.
  "tvn-twftw": [
    ["MAR 16:8", " ဒန်းကောန်း နည်းဟောန်းဆောင်းသတ်တမျိုး [", ""],
    ["MAR 16:9", "ယေရှုဟှာ", "[ယေရှုဟှာ"],
    ["MAR 16:20", " တခြားကျမ်းဟောန်းဆောင်းသတ် [", ""],
    ["MAR 16:21", "မီးမဂီးလေဟှာ", "[မီးမဂီးလေဟှာ"],
  ],
  // The VPL loses the "[" that opens John 8:1-11 (its "]" at 8:11 stays).
  "ikz-wbt": [
    ["JOH 8:1", "Neho", "[Neho"],
  ],
} satisfies typeof FIXES);

// Underserved languages, wave 4.
Object.assign(FIXES, {
  // The VPL loses the "[" that opens John 7:53-8:11, which these sources print inside 8:1 (its "]" at 8:11 stays).
  "zin-wbt": [["JOH 8:1", "Niho abo", "[Niho abo"]],
  "zak-wbt": [["JOH 8:1", "Niho bhayo", "[Niho bhayo"]],
  "tvt-twftw": [["JOH 8:1", "Erah lih", "[Erah lih"]],
  "sch-twftw": [["JOH 8:1", "Hanchu", "[Hanchu"]],
  // Verse numbers typed at the start of two verses.
  "sbs-d43": [
    ["MAR 2:3", "3 Linu", "Linu"],
    ["LUK 7:16", "16 Linu", "Linu"],
  ],
  // The shorter ending of Mark carries its own verse numbers typed in braces.
  "dao-twftw": [
    ["MAR 16:20", "{9} ", ""],
    ["MAR 16:20", "{10} ", ""],
  ],
  "bgg-twftw": [
    ["MAR 16:20", "{9} ", ""],
    ["MAR 16:20", "{10} ", ""],
  ],
  // As in tvn-twftw: the headings of the two endings of Mark are printed inside the verse before each.
  "dnv-twftw": [
    ["MAR 16:8", " အဆုံးသတ်လဲ့ နည်းဟောင်းတမျိုး [", ""],
    ["MAR 16:9", "တနင်္ဂနွေနေ့", "[တနင်္ဂနွေနေ့"],
    ["MAR 16:20", " အခြားသော နည်းဟောင်းအဆုံးသတ် [", ""],
    ["MAR 16:21", "အမျိုးသမီးများဟ", "[အမျိုးသမီးများဟ"],
  ],
  "rki-twftw": [
    ["MAR 16:8", " သတင်းကောင်း၏ နည်းဟောင်းအဆုံးသတ်တစ်မျိုး [", ""],
    ["MAR 16:9", "ယေသျှုသည်", "[ယေသျှုသည်"],
    ["MAR 16:20", " အခြား နည်းဟောင်း အဆုံးသတ် [", ""],
    ["MAR 16:21", "ထိုမိန်းမများသည်", "[ထိုမိန်းမများသည်"],
  ],
} satisfies typeof FIXES);

// Underserved languages, wave 5.
Object.assign(FIXES, {
  // Words the publisher's files put between the chapter heading and verse 1, which the VPL loses.
  "ckb-biblica": [["PSA 136:1", "ستایشی", "هەلیلویا! ستایشی"]],
  "kik-biblica": [
    // 1 Samuel 4:1 also starts with a typed "20".
    ["1SA 4:1", "20 Na rĩrĩ,", "Nakĩo kiugo gĩa Samũeli gĩgĩkinya Isiraeli guothe. Na rĩrĩ,"],
    ["PRO 10:1", "Mwana mũũgĩ", "Ici nĩ Thimo cia Solomoni: Mwana mũũgĩ"],
    ["JER 39:1", "Mwaka-inĩ", "Narĩrĩ, itũũra rĩa Jerusalemu rĩatunyanirwo ũũ: Mwaka-inĩ"],
  ],
  // Verse numbers and other digits typed into the words, in the publisher's USFM too.
  "nya-biblica": [["LEV 1:1", "26 Yehova", "Yehova"]],
  "ewe-biblica": [
    ["2SA 23:14", "16 David", "David"],
    ["OBA 1:1", "kpɔ. 1 Ale", "kpɔ. Ale"],
  ],
  "gaz-biblica": [
    ["ISA 48:3", "1 anis", "anis"],
    ["ISA 60:3", "kee 2 isa", "kee isa"],
  ],
  // Digits typed for letters (OCR): zero for the particle "O", one for the word "i". DEU 17:1's "2" is left: the word
  // it stands for isn't certain (docs/errata/ebible.md).
  "haw-1868": [
    ["1CH 8:16", "0 Mikaela", "O Mikaela"],
    ["1CO 10:21", "pu 1 ke kiaha", "pu i ke kiaha"],
    ["1CO 10:21", "hiki la oukou", "hiki ia oukou"],
    ["JHN 7:8", "ano 1 keia", "ano i keia"],
    ["JHN 8:10", "kekahi 1 hoopai", "kekahi i hoopai"],
    ["JHN 9:40", "ia ia, 0 makou", "ia ia, O makou"],
    ["REV 17:15", "ia'u, 0 na wai", "ia'u, O na wai"],
  ],
} satisfies typeof FIXES);

// Underserved languages, wave 6.
Object.assign(FIXES, {
  // A stray asterisk.
  "hat-smith": [["PSA 31:17", "lanmò a.*", "lanmò a."]],
  // The plain-text file types the section heading that follows Mark 6:6 (and its passage range) into the verse.
  "msy-pbt": [["MAR 6:6", " Iesus uan gavgavim suren gumazibar akazɨ, me deragha a gɨfozir pu (Sapta 6:6--8:21)", ""]],
} satisfies typeof FIXES);

// Underserved languages, wave 7.
Object.assign(FIXES, {
  // Speaker labels in Jeremiah (\sp), which the plain-text file types into the verses.
  "mkw-wbt": [
    ["JER 3:22", " Bantu ya Isayeli", ""],
    ["JER 6:11", " Yave «Lakisa", " «Lakisa"],
    ["JER 8:19", " Yave «Samu na yinki", " «Samu na yinki"],
    ["JER 9:16", " Bantu «Beno yindula", " «Beno yindula"],
  ],
  // Footnotes, and in Psalm 39's title a cross-reference, typed into the words without footnote markers.
  "dwr-twftw": [
    ["2CH 3:4", " 3:4 Laatamu wad'aa: Ibraawetsuu itti s'eetanne laatamu wad'aa gee.", ""],
    ["PSA 39:1", " (1 Od. 25:3)", ""],
    ["ISA 37:38", " 37:38 Asiraadooni: I Ibraawetso k'aalan «Esar-Haddon» geetettee.", ""],
    ["ISA 66:19", " 66:19 Liibiyaakko: Ibraawetsuwaan Puus'a geetettee.", ""],
    ["HOS 1:6", " 1:6 Loruhaamo: Loruhaamo giyaawe K'arettennaano giyaawaa.", ""],
  ],
  // The title of Psalm 60 stands before verse 1 in the USFM, where the plain-text file loses it.
  "gmv-twftw": [["PSA 60:1", "Abeet Xoossawu!", "Mesphexoomiyaninne Aaraamen diza deraara oletti simmidi Iyo7aabey Maxine Zullen tammanne nam7u shii Eedoome asaa wodhida wode timirtes Dawiti zammareta kaabbos, «Ciishsha» geetettiza diiththa giigson shiishshida markkateththa woosa Abeet Xoossawu!"]],
  // A number typed into the middle of a sentence.
  "sur-seed": [["JAM 3:15", "yil44 ", "yil "]],
} satisfies typeof FIXES);

// Underserved languages, wave 8.
Object.assign(FIXES, {
  // Section headings (the USFM's \ms1 and \mr lines) that the plain-text file types into the verse after them.
  "six-pbt": [
    ["1TH 4:1", "Nini Tesalonaika ninipo asinaku kapia sokiteria ninipo ekinikoma sokisokixepina 4—5 ", ""],
    ["2TH 1:1", "Kokaipapu Asau sewai putawopina 1—2 ", ""],
    ["2TH 3:1", "Tesalonaika apimie ouyetutua apimi atineri kutunikepineri 3 ", ""],
    ["PHM 1:1", "Pilemonipo aipu saina apue ximi xoworina xurise Yesusupo apu sayati Polue Pilemoni xosa xiyeri xesawotai ", ""],
    ["1JO 1:1", "Sini memeremu xosa texepuna ukumu xosaupo apimi kini weinikitikiri xoreisikexeni 1.1—3.10 ", ""],
    ["1JO 3:11", "Sini kirenikirenie kireu xiri xosikienikepu 3.11—5.21 ", ""],
    ["2JO 1:1", "Sini Xoiteupo kunani kutu sokisoki tinuku apimie xetau xonuxonu kuna uteiwoteneaire sosopa epixepu ", ""],
    ["3JO 1:1", "Sini Xoiteupo saina teteneai apimini kutu tianikepu ", ""],
  ],
  // The printer's line of the 1902 book, typed onto the end of John (the USFM marks it apart, \pc).
  "ulk-1902": [["JOH 21:25", " Richard Clay & Sons, Limited, London & Bungay", ""]],
} satisfies typeof FIXES);

// Underserved languages, wave 9.
Object.assign(FIXES, {
  // A number typed onto the start of Matthew 1:1, and a section heading (typed with "/s") at the end of Philemon 1:22.
  "wja-seed": [
    ["MAT 1:1", "21Ti", "Ti"],
    ["PHM 1:22", " /s Cima Bulus bu cwata go̱ro̱ ba", ""],
  ],
  // A Cyrillic "Ӑ" (U+04D0) typed for the Latin "Ă" (U+0102).
  "bla-1890": [["MAT 26:63", "\u04d0", "\u0102"]],
  // A number typed onto the start of Mark 5:1.
  "gdf-seed": [["MAR 5:1", "13 A dala", "A dala"]],
  // As in tvn-twftw: the headings of the two endings of Mark are printed inside the verse before each, and leave the
  // publisher's "[" behind them.
  "cfm-twftw": [
    ["MAR 16:8", " Marka Thuthangṭha Netnak Sau 16.9–20 [", ""],
    ["MAR 16:9", "Zarh khat", "[Zarh khat"],
    ["MAR 16:20", " Marka Thuthangṭha Netnak Tawi 16.9–10 [", ""],
    ["MAR 16:21", "Numi pawl", "[Numi pawl"],
  ],
} satisfies typeof FIXES);

// Underserved languages, wave 10.
Object.assign(FIXES, {
  // A footnote's closing marker ("|f*") typed into the words beside the real footnote.
  "anh-pbt": [
    ["MAR 8:15", "|f*", ""],
    ["MAR 12:1", "|f*", ""],
  ],
  // A verse number typed into the middle of Matthew 1:12.
  "buj-twftw": [["MAT 1:12", " 13 ", " "]],
  // A section heading typed, after a "/", onto the end of 1 Samuel 22:5, and the same "/" left inside 22:12 and 22:17.
  "omb-pbt": [
    ["1SA 22:5", " / Sol mo wehi na tangaloi toretore tau Nod", ""],
    ["1SA 22:12", " / ", " "],
    ["1SA 22:17", " / ", " "],
  ],
  // A "[" left at the end of the verse before the one it opens.
  "pll-twftw": [
    ["MAR 16:8", " [", ""],
    ["MAR 16:9", "ဟွည်ႇဒီန် ယေ", "[ဟွည်ႇဒီန် ယေ"],
    ["MAR 16:20", "] [", "]"],
    ["MAR 16:21", "အီပ်ုန်ဂဲဒီန", "[အီပ်ုန်ဂဲဒီန"],
  ],
  "pub-twftw": [
    ["MAR 16:8", " [", ""],
    ["MAR 16:9", "Jesu thina r", "[Jesu thina r"],
  ],
  "bswl-twftw": [
    ["MAT 17:20", " [", ""],
    ["MAT 17:21", "Hikka aankki", "[Hikka aankki"],
    ["MAT 18:10", " [", ""],
    ["MAT 18:11", "Ere kaɂibaad", "[Ere kaɂibaad"],
    ["MAT 23:13", " [", ""],
    ["MAT 23:14", "Isin ifissaa", "[Isin ifissaa"],
    ["ACT 15:33", " [", ""],
    ["ACT 15:34", "Sillaase ade", "[Sillaase ade"],
  ],
} satisfies typeof FIXES);

// Underserved languages, wave 11.
Object.assign(FIXES, {
  // A "[" left at the end of the verse before the one it opens.
  "ceb-biblica": [
    ["MAT 17:20", "[", ""],
    ["MAT 17:21", "Apan kini ng", "[Apan kini ng"],
    ["MAT 18:10", " [", ""],
    ["MAT 18:11", "Kay ang Anak", "[Kay ang Anak"],
    ["MAT 21:43", "[", ""],
    ["MAT 21:44", "Si bisan kin", "[Si bisan kin"],
    ["MAT 23:13", " [", ""],
    ["MAT 23:14", "Alaot kamong", "[Alaot kamong"],
    ["MAR 7:15", " [", ""],
    ["MAR 7:16", "Angay mamina", "[Angay mamina"],
    ["MAR 9:43", " [", ""],
    ["MAR 9:44", "Ang mga ulod", "[Ang mga ulod"],
    ["MAR 9:45", " [", ""],
    ["MAR 9:46", "Ang mga ulod", "[Ang mga ulod"],
    ["MAR 11:25", "[", ""],
    ["MAR 11:26", "Kay kon dili", "[Kay kon dili"],
    ["MAR 15:27", " [", ""],
    ["MAR 15:28", "Sa ingon nii", "[Sa ingon nii"],
    ["MAR 16:8", " [", ""],
    ["MAR 16:9", "Sayo kaayo s", "[Sayo kaayo s"],
    ["LUK 17:35", "[", ""],
    ["LUK 17:36", "Ug kon aduna", "[Ug kon aduna"],
    ["LUK 22:42", " [", ""],
    ["LUK 22:43", "Nagpakita ka", "[Nagpakita ka"],
    ["LUK 23:16", " [", ""],
    ["LUK 23:17", "Sa matag Pis", "[Sa matag Pis"],
    ["LUK 23:33", " [", ""],
    ["LUK 23:34", "Miingon si J", "[Miingon si J"],
    ["JOH 5:3", " [", ""],
    ["JOH 5:4", "Naghulat sil", "[Naghulat sil"],
    ["JOH 7:52", " [", ""],
    ["JOH 7:53", "Pagkahuman n", "[Pagkahuman n"],
    ["ACT 8:36", " [", ""],
    ["ACT 8:37", "Mitubag si F", "[Mitubag si F"],
    ["ACT 15:33", " [", ""],
    ["ACT 15:34", "Apan si Sila", "[Apan si Sila"],
    ["ACT 28:28", " [", ""],
    ["ACT 28:29", "Pagsulti nia", "[Pagsulti nia"],
    ["ROM 16:23", " [", ""],
    ["ROM 16:24", "Hinaut pa ng", "[Hinaut pa ng"],
    // The square brackets eBible's plain-text file puts around words the publisher marks as supplied (\add).
    ["LUK 1:76", "[Unya miingon si Zacarias sa iyang anak,]", "Unya miingon si Zacarias sa iyang anak,"],
  ],
  "gof-twftw": [
    ["ROM 16:23", " [", ""],
    ["ROM 16:24", "Nu Godaa Yes", "[Nu Godaa Yes"],
    ["1CO 1:15", " [", ""],
    ["1CO 1:16", "Qassi Isxifa", "[Qassi Isxifa"],
  ],
  // A verse number typed at the start of the verse's own words.
  "cek-2019": [
    ["NUM 3:14", "14 Angraeng", "Angraeng"],
    ["NUM 11:1", "1 Kaminawk", "Kaminawk"],
    ["2KI 11:1", "1 Ahaziah", "Ahaziah"],
    ["2CH 14:1", "1 Abijah", "Abijah"],
    ["JER 14:1", "1 Khokhahaih", "Khokhahaih"],
    ["EZE 1:1", "1 Saning", "Saning"],
    ["EZE 47:1", "1 To pacoengah", "To pacoengah"],
  ],
} satisfies typeof FIXES);

// Door43 (scripts/door43.ts), the first batch: the Baltic Romani RusskaRoma Holy Bible. The Plateau Malagasy ULB is held
// (not in the catalog; docs/errata/ebible.md); its fixes stay here for if it returns.
Object.assign(FIXES, {
  "plt-ulb": [
    ["PSA 11:1", "Davida. 1Yaveh", "Davida. Yaveh"], // a verse number typed after the psalm's title
    ["PSA 23:1", "Davida. 1Yaveh", "Davida. Yaveh"],
    ["PSA 18:1", "hoe: 1\"", "hoe: \""],
    ["PSA 36:12", "nolavoan'ix=zy", "nolavoan'izy"], // typing debris inside a word
    ["JER 32:16", " ^dia", " dia"], // a stray caret
  ],
  // A Latin C or c inside two Cyrillic words, made Cyrillic.
  "rml-rbs": [
    ["2JN 1:7", "\u0043аво́", "\u0421аво́"],
    ["RUT 2:19", "Манушэ́\u0063", "Манушэ́\u0441"],
  ],
} satisfies typeof FIXES);

/**
 * Verse breaks a source file has lost: version → [book code, source verse, the words that open the lost verse]. The verse
 * is split there and the rest of its chapter renumbered, before anything else reads the lines.
 */
const SPLITS: Record<string, [string, string, string][]> = {
  // eBible's Kralice file runs Exodus 2:11-12 and Acts 19:40-41 together (the printed Bible has 25 and 41 verses there,
  // as does the copy at getbible.net, translation "bkr", compared on 2026-12-28).
  "ces-kr": [
    ["EXO", "2:11", "A sem i tam"],
    ["ACT", "19:40", "A to pověděv"],
  ],
};

function resplit(lines: string[], splits: [string, string, string][]) {
  for (const [code, ref, opens] of splits) {
    const [ch, v] = ref.split(":").map(Number);
    const i = lines.findIndex((l) => l.startsWith(`${code} ${ref} `));
    const at = i < 0 ? -1 : lines[i].indexOf(opens);
    if (at < 0) throw new Error(`split ${code} ${ref}: "${opens}" not found`);
    const head = `${code} ${ch}:`;
    for (let j = i + 1; j < lines.length && lines[j].startsWith(head); j++)
      lines[j] = lines[j].replace(/^(\S+ \d+:)(\d+)/, (_, a, n) => `${a}${Number(n) + 1}`);
    lines.splice(i, 1, lines[i].slice(0, at).trimEnd(), `${head}${v + 1} ${lines[i].slice(at)}`);
  }
}

// mya-judson verse numbers
/**
 * Verses a source file puts under the wrong numbers: version → steps, run in order on the VPL lines (in file order, so a
 * run may cross chapters). Each step checks the slots it fills are empty, so a changed source fails the import.
 *   ["shift", from, to, by]  the words of slots from..to move `by` slots on (back if negative); the slots they leave
 *                            become empty
 *   ["split", ref]           the slot holds two verses, the second opening at the verse number typed into the words:
 *                            that part moves into the next slot (the typed number must be that slot's)
 *   ["glue", ref]            the slot's words are the end of the verse before it: moved onto it, the slot left empty
 * A slot holding only "-" (the file's mark for a verse given together with a neighbour) is read as empty.
 */
type Renumber = ["shift", string, string, number] | ["split", string] | ["glue", string];
const RENUMBER: Record<string, Renumber[]> = {
  // eBible's Judson (2026-12-29); verse limits checked against getBible's "judson". Verses given together stay together
  // (data/versification/mya-judson.json).
  "mya-judson": [
    // Exodus 27:4 also holds 27:5 (typed "5"), and the 37 verses after it are one number early, to 28:20.
    ["shift", "EXO 28:21", "EXO 28:21", 2], // 28:23-25
    ["shift", "EXO 27:5", "EXO 28:20", 1],
    ["split", "EXO 27:4"],
    ["shift", "LEV 4:10", "LEV 4:10", 1], // 4:9 holds 4:9-10
    ["shift", "LEV 10:8", "LEV 10:8", 1], // 10:9-11
    ["split", "LEV 10:7"], // typed "8"
    ["shift", "LEV 11:46", "LEV 11:46", 1], // 11:45 holds 11:45-46
    ["shift", "LEV 15:2", "LEV 15:2", -1], // 15:1 and 15:2 (typed "2") sit in 15:2
    ["split", "LEV 15:1"],
    // Leviticus 15:21 holds 15:21-22, and the next 87 verses, to 18:27, are one number late.
    ["shift", "LEV 15:24", "LEV 18:27", -1],
    ["shift", "LEV 23:37", "LEV 23:37", 1], // 23:36 holds 23:36-37
    ["shift", "DEU 2:18", "DEU 2:18", -1], // 2:19 holds 2:18-19
    // 1 Kings 8:35 also holds 8:36 (typed "36"); the next 23 verses are one number early; 8:59-60 is in three slots.
    ["glue", "1KI 8:60"],
    ["glue", "1KI 8:59"],
    ["shift", "1KI 8:36", "1KI 8:58", 1],
    ["split", "1KI 8:35"],
    // Psalm 63: 63:5 holds 63:5-6 and 63:8 holds 63:9-10, so 63:7-9 are one number early; 63:11 is in three slots.
    ["glue", "PSA 63:11"],
    ["glue", "PSA 63:10"],
    ["shift", "PSA 63:9", "PSA 63:9", 2],
    ["shift", "PSA 63:6", "PSA 63:8", 1],
    // Matthew 14:10 also holds 14:11 (typed "11"); the 32 verses after it are one number early, to 15:6.
    ["shift", "MAT 14:11", "MAT 15:6", 1],
    ["split", "MAT 14:10"],
    // Matthew 15:8 holds 15:8-9; the next 25 verses are one number early; 15:34 is in two slots.
    ["glue", "MAT 15:34"],
    ["shift", "MAT 15:9", "MAT 15:33", 1],
    // Revelation 12:17 is in 13:1, and every verse after it is one number late, to 18:18, which also holds 18:17.
    ["shift", "REV 13:1", "REV 18:18", -1],
    ["split", "REV 18:17"],
  ],
};

function renumber(lines: string[], steps: Renumber[]) {
  if (!steps.length) return;
  const at = new Map(lines.map((l, i) => [/^\S+ \d+:\d+/.exec(l)?.[0] ?? "", i]));
  const ref = (i: number) => /^\S+ \d+:\d+/.exec(lines[i])![0];
  const words = (i: number) => lines[i].slice(ref(i).length).trim().replace(/^-$/, "");
  const set = (i: number, t: string) => (lines[i] = t ? `${ref(i)} ${t}` : ref(i));
  const find = (r: string) => {
    const i = at.get(r);
    if (i === undefined) throw new Error(`renumber: ${r} not in the file`);
    return i;
  };
  for (let i = 0; i < lines.length; i++) if (/^\S+ \d+:\d+\s+-\s*$/.test(lines[i])) set(i, "");
  for (const step of steps) {
    const i = find(step[1]);
    if (step[0] === "glue") {
      if (!words(i)) throw new Error(`renumber: glue ${step[1]}: slot is empty`);
      set(i - 1, `${words(i - 1)} ${words(i)}`);
      set(i, "");
    } else if (step[0] === "split") {
      const m = /^(.*?\S)\s*(\d+)\s*(\S.*)$/.exec(words(i));
      const next = ref(i + 1);
      if (!m || next.split(":")[1] !== m[2]) throw new Error(`renumber: split ${step[1]}: no "${next.split(":")[1]}" typed in it`);
      if (words(i + 1)) throw new Error(`renumber: split ${step[1]}: ${next} is not empty`);
      set(i, m[1]);
      set(i + 1, m[3]);
    } else {
      const [, , to, by] = step;
      const j = find(to);
      const texts = lines.slice(i, j + 1).map((_, k) => words(i + k));
      const into = (k: number) => i + k + by;
      for (let k = 0; k < texts.length; k++)
        if ((into(k) < i || into(k) > j) && words(into(k))) throw new Error(`renumber: shift ${step[1]}: ${ref(into(k))} is not empty`);
      for (let k = i; k <= j; k++) set(k, "");
      texts.forEach((t, k) => set(into(k), t));
    }
  }
}

type Patch = { copyOf: string; source: string; url: string; retrieved: string; verses: Record<string, string> };

/**
 * Puts back verses where a source file has another passage pasted over them: data/source-patches/<version>.json. Each
 * patched verse must still be word for word the passage it was overwritten with, so a mended source is noticed.
 */
async function restore(lines: string[], versionId: string) {
  const file = path.join(ROOT, "data", "source-patches", `${versionId}.json`);
  if (!(await exists(file))) return;
  const { patches } = JSON.parse(await readFile(file, "utf8")) as { patches: Patch[] };
  const at = new Map(lines.map((l, i) => [l.split(" ", 2).join(" "), i]));
  const words = (ref: string) => lines[at.get(ref) ?? -1]?.slice(ref.length + 1);
  for (const p of patches) {
    for (const [ref, text] of Object.entries(p.verses)) {
      const copy = `${p.copyOf}:${ref.split(":")[1]}`;
      if (words(ref) === undefined || words(ref) !== words(copy))
        throw new Error(`${versionId} patch ${ref}: the source verse is no longer a copy of ${copy}; check the source`);
      lines[at.get(ref)!] = `${ref} ${text}`;
    }
    console.log(`  ${Object.keys(p.verses).length} verse(s) restored from ${p.url}`);
  }
}

/**
 * Source apparatus that is not Scripture text, removed BEFORE cleanText (each version's licenceNote says so):
 * version → [pattern, replacement]. Words of the translation are never touched.
 */
const SOURCE_CLEAN: Record<string, [RegExp, string | ((m: string, ...g: string[]) => string)][]> = {
  // Hindi IRV prints cross-references in bold italic after verses: "… सृष्टि की। (इब्रा. 1:10, इब्रा. 11:3)".
  // Only parentheses holding nothing but Devanagari book abbreviations and chapter:verse numbers go.
  "hin-irv": [
    [
      /\s*\(([^()]*)\)/gu,
      (m, inner) => (/\d+\s?:\s?\d+/.test(inner) && /^[\p{Script=Devanagari}\p{M}.\s\d:,;\-–]+$/u.test(inner) ? "" : m),
    ],
  ],
  // The Dhanki text types cross-references into about 90 verses the same way, in parentheses at the end ("… (इब्रा 12:24)").
  "dhn-twftw": [
    [
      /\s*\(([^()]*)\)/gu,
      (m, inner) => (/\d+\s?:\s?\d+/.test(inner) && /^[\p{Script=Devanagari}\p{M}.\s\d:,;\-–]+$/u.test(inner) ? "" : m),
    ],
  ],
  // The Tarok text puts "*" before words its glossary explains; the glossary is not part of the download.
  "yer-list": [[/\*/g, ""]],
  // Vietnamese 1923 notes the Hebrew verse number in parentheses where it differs: "(030-1) Môi-se nói…".
  "vie1923": [[/\(\d{1,3}[-:]\d+\)\s*/g, ""]],
  // Open Urdu Contemporary Version: stray left-to-right and right-to-left marks, at the start of verses and inside words.
  "urd-oucv": [[/[\u200e\u200f]/g, ""]],
  // Marathi IRV has one stray C1 control character inside Zechariah 8:3.
  "mar-irv": [[/\u0090/g, ""]],
  // The Swahili Neno leaves USFM's line-break mark "//" in three verses of 1 Chronicles 25.
  "swh-onen": [[/\s*\/\/\s*/g, " "]],
  // Tagalog ULB prints a lone "-" where it gave a verse's words together with its neighbour (see its versification map).
  "tgl-ulb": [[/^\s*-\s*$/, ""]],
  // The Dutch 1917 file prints the other numbering beside a verse where they differ: "(5:24) Toen zeide de HEERE…".
  "nld-sv": [[/\(\d{1,3}:\d{1,3}\)\s*/g, ""]],
  // The Kralice file has a stray "#" before three words.
  "ces-kr": [[/#/g, ""]],
  // The Danish New Testament types its footnotes into the verse, "{ [*…] }", and marks their places with * or +.
  "dan-1907": [
    [/\{\s*\[Dansk31: \d+\]([^{}]*)\}/g, "$1"], // not a note: the 1931 verse numbering marked, with the verse's words
    [/\s*\{[^{}]*\}/g, ""],
    [/\[Dansk31: \d+\]\s*/g, ""], // the other numbering's verse numbers, left in front of a verse
    [/[*+]+/g, ""],
  ],
  // The Norwegian Living New Testament has leftovers of a footnote conversion: "dedup$1", "$1" and a few backticks.
  "nob-levende": [[/(dedup)?\$1|`/g, ""]],
  // Judson's text types some verse numbers, in Western digits, into the words ("…ကြ၏။8တဖန်"); Burmese has its own digits,
  // so no Western digit is the translation's.
  "mya-judson": [[/\d+/g, ""]],
};

// Underserved languages, wave 3: Hwana's 1 Peter 2:24-25 has its poetry markers typed without the backslash ("q2").
Object.assign(SOURCE_CLEAN, { "hwo-seed": [[/\s*\bq[12]\b/g, ""]] } satisfies typeof SOURCE_CLEAN);
// Tavoyan's Matthew 18:11 has no words, only its printed number (\vp), which the USFM reader would bring in as "[11]".
Object.assign(SOURCE_CLEAN, { "tvn-twftw": [[/^\s*\[11\]\s*$/, ""]] } satisfies typeof SOURCE_CLEAN);

// Danu and Rakhine: as Tavoyan, a printed verse number (\vp) standing for a verse with no words.
Object.assign(SOURCE_CLEAN, {
  "dnv-twftw": [[/^\s*\[\p{Nd}+\]\s*$/u, ""]],
  "rki-twftw": [[/^\s*\[\p{Nd}+\]\s*$/u, ""]],
} satisfies typeof SOURCE_CLEAN);

// Meitei and Tagin carry stray invisible control characters (U+0092, U+0093, U+0094, U+009B), each beside a properly typed quotation
// mark: debris of a lost text encoding.
Object.assign(SOURCE_CLEAN, {
  "mni-twftw": [[/[\u0092\u0093\u0094\u009b]/g, ""]],
  "tgj-twftw": [[/[\u0092\u0093\u0094\u009b]/g, ""]],
} satisfies typeof SOURCE_CLEAN);

// The Orthodox Yiddish Brit Chadasha types its Bible references into the verses in parentheses ("… (ישעיהו כט, יד.)"),
// with no USFM marker. Only parentheses holding nothing but a book name, chapter and verse letters go; its glosses stay.
const YIDDISH_BOOK =
  "(?:ישעיהו|תהלים|דברים|בראשית|שמות|דניאל|ויקרא|במדבר|ירמיהו|זכריה|משלי|מלאכי|הושע|יחזקאל|שמואל [אב]|מלכים [אב]|חבקוק|יואל|מיכה|איוב|עמוס|חגי|יהושע|יונה|עזרא|לוקאס|רוימער|פעטרוס א)";
const YIDDISH_NUM = `[א-ת]{1,3}[׳'״"]?[א-ת]?`;
const YIDDISH_REF = new RegExp(
  `^(?:(?:ועיין|זעט|זע|אויך) )?(?<book>${YIDDISH_BOOK},? )?${YIDDISH_NUM}(?:(?:\\s*[,\\-–‑]\\s*|\\s+)${YIDDISH_NUM}){0,6}\\.?$`,
  "u",
);
Object.assign(SOURCE_CLEAN, {
  "ydd-afii": [
    [
      /\s*\(([^()]*)\)/gu,
      (m: string, inner: string) => {
        // "(יהושע; זכריה ג, ח; …)" opens with a book named alone.
        const parts = inner.split(";").map((p) => p.trim()).filter((p, i) => !(i === 0 && p === "יהושע"));
        const found = parts.map((p) => YIDDISH_REF.exec(p));
        return found.every(Boolean) && found[0]?.groups?.book ? "" : m;
      },
    ],
  ],
} satisfies typeof SOURCE_CLEAN);

// Wave 5: the Oromo text leaves USFM's line-break mark "//" in two verses.
Object.assign(SOURCE_CLEAN, {
  "gaz-biblica": [[/\s*\/\/\s*/g, " "]],
} satisfies typeof SOURCE_CLEAN);

// Wave 7: the Kituba text types "*" after words its glossary explains; the glossary is not part of the download.
Object.assign(SOURCE_CLEAN, {
  "mkw-wbt": [[/\*/g, ""]],
} satisfies typeof SOURCE_CLEAN);

// Door43, the first batch (held, not in the catalog): the Plateau Malagasy ULB types "_" (or "__") where its English model, the ULB, has a dash
// (1 Peter 3:20 "olona vitsy _ fanahy valo _ tamin'ny", "a few people—eight souls—were"); two zero-width spaces go too.
Object.assign(SOURCE_CLEAN, {
  "plt-ulb": [[/_+/g, "—"], [/\u200b/g, ""]],
} satisfies typeof SOURCE_CLEAN);

/**
 * Versions whose Song of Songs types the speaker labels (a heading, not Scripture) into the verses in the VPL; the USFM
 * marks them apart (\sp), so that book is read from it. Each must also be in VPL_CUTS_VERSES, which loads the USFM.
 */
const SONG_FROM_USFM = new Set([
  "npi-samakalin", "asg-ldti",
  // Wave 5.
  "lug-biblica", "nya-biblica", "ckb-biblica", "hne-biblica", "ibo-biblica", "luo-biblica",
  "nde-biblica", "sna-biblica", "kik-biblica", "gaz-biblica", "ewe-biblica", "hil-biblica",
  // Wave 6.
  "hat-smith", "gax-twftw", "mdy-twftw",
  // Wave 7.
  "mkw-wbt", "dwr-twftw", "gmv-twftw",
  // Wave 11.
  "ceb-biblica", "cek-2019",
  // Vietnamese (Biblica).
  "vie-biblica",
  // Shown as published (docs/shown-as-published.md), the pilot.
  "som-sim", "aze-ibt", "cac-sbg", "gub-wbt",
  // Shown as published, wave 2.
  "rug-wbt",
]);

/** "book c:v" -> verse text, for every verse of the USFM zip, without notes, headings and speaker labels. */
function usfmVerses(files: Record<string, Uint8Array>) {
  const out = new Map<string, string>();
  for (const [name, data] of Object.entries(files)) {
    if (!name.endsWith(".usfm")) continue;
    // Direction marks sit inside some verse ranges ("38\u200f-39"), and "//" is USFM's optional line break: the VPL drops both.
    const src = strFromU8(data).replace(/[\u200e\u200f]/g, "").replace(/[ \t]*\/\/[ \t]*/g, " ");
    const code = /\\id (\S+)/.exec(src)?.[1].toLowerCase();
    const body = src
      .replace(/\\(f|x|fe|fm)\s[\s\S]*?\\\1\*/g, "") // footnotes, their marks, cross-references
      .replace(/\\fig\s[\s\S]*?\\fig\*/g, "") // pictures and their captions
      .split(/\r?\n/)
      .filter((l) => !/^\\(ms\d?|mr|s\d?|sr|r|sp|qa|cl|iex)(?![a-z0-9])/.test(l)) // headings and editors' notes
      .join("\n");
    const unmark = (s: string) => s.replace(/\\\+?[a-z]+\d*\*/g, "").replace(/\\\+?[a-z]+\d* ?/g, "");
    let ch = "";
    let v = "";
    let title = ""; // \d lines before verse 1: the VPL prints them as part of that verse
    for (const part of body.split(/(\\c \d+|\\v \d+(?:-\d+)?)/)) {
      if (part.startsWith("\\c ")) {
        ch = part.slice(3);
        v = "";
        title = "";
      } else if (part.startsWith("\\v ")) v = part.slice(3).split("-")[0];
      else if (v) out.set(`${code} ${ch}:${v}`, unmark((v === "1" ? title : "") + part));
      else title = part.split(/\r?\n/).filter((l) => l.startsWith("\\d ")).join(" ") + " ";
    }
  }
  return out;
}

/**
 * The Berean Standard Bible comes from its publisher, not eBible.org: eBible's engbsb was still an older edition on
 * 2026-12-28 (about 1,400 verses worded differently). One verse per line, "Genesis 1:1<tab>text"; a verse the
 * translation leaves out has no text and shows as a gap. Returned as VPL lines ("GEN 1:1 text").
 */
const BSB_URL = "https://bereanbible.com/bsb.txt";
/** The file as checked on 2026-12-28 (3rd printing). The file names no printing, so its hash stands for one. */
const BSB_SHA256 = "2ac3af1de52d4e68261cba91d85c320b7eadc6560e830d99e591767b8ff5ca96";
const BSB_BOOKS = (
  "gen exo lev num deu jos jdg rut 1sa 2sa 1ki 2ki 1ch 2ch ezr neh est job psa pro ecc sng isa jer lam ezk dan hos " +
  "jol amo oba jon mic nam hab zep hag zec mal mat mrk luk jhn act rom 1co 2co gal eph php col 1th 2th 1ti 2ti tit " +
  "phm heb jas 1pe 2pe 1jn 2jn 3jn jud rev"
).split(" ");

/** VPL lines from the publisher's text; throws unless it has the expected header and all 66 books. */
function parseBsb(text: string) {
  const rows = text.split(/\r?\n/);
  const first = rows.findIndex((r) => r.startsWith("Genesis 1:1\t"));
  if (first < 0) throw new Error("bsb.txt: Genesis 1:1 not found (has the file's layout changed?)");
  if (!rows[first - 1]?.startsWith("Verse\tBerean Standard Bible")) throw new Error("bsb.txt: column header not found");
  const names: string[] = [];
  const lines: string[] = [];
  for (const row of rows.slice(first)) {
    if (!row) continue;
    const m = /^(.+) (\d+:\d+)\t([^\t]*)$/.exec(row);
    if (!m) throw new Error(`bsb.txt: unparseable line: ${row.slice(0, 80)}`);
    if (names[names.length - 1] !== m[1]) names.push(m[1]);
    lines.push(`${(BSB_BOOKS[names.length - 1] ?? "?").toUpperCase()} ${m[2]} ${m[3]}`);
  }
  if (names.length !== BSB_BOOKS.length) throw new Error(`bsb.txt: ${names.length} books, expected ${BSB_BOOKS.length}`);
  if (names[0] !== "Genesis" || names[names.length - 1] !== "Revelation")
    throw new Error(`bsb.txt: runs ${names[0]} to ${names[names.length - 1]}, expected Genesis to Revelation`);
  return lines;
}

/** Downloads (or reads the cached) bsb.txt. A changed file is refused, and not cached, without --new-printing. */
async function bsbLines(force: boolean, newPrinting: boolean) {
  const file = path.join(RAW_DIR, "bsb.txt");
  const download = force || !(await exists(file));
  let bytes: Buffer;
  if (download) {
    console.log(`Downloading ${BSB_URL}`);
    const res = await fetch(BSB_URL);
    if (!res.ok) throw new Error(`download failed: ${res.status} ${BSB_URL}`);
    bytes = Buffer.from(await res.arrayBuffer());
  } else {
    console.log(`Using cached ${path.relative(ROOT, file)}`);
    bytes = await readFile(file);
  }
  const lines = parseBsb(bytes.toString("utf8"));
  const sha = createHash("sha256").update(bytes).digest("hex");
  if (sha !== BSB_SHA256) {
    if (!newPrinting)
      throw new Error(`bsb.txt has changed (sha256 ${sha}). Check the printing on berean.bible, then rerun with --new-printing`);
    console.warn(`  bsb.txt is new (sha256 ${sha}): update BSB_SHA256, the printing in the catalog and LICENSES.md, and the tests`);
  }
  if (download) await writeFile(file, bytes);
  return lines;
}

/** Light, meaning-preserving cleanup. Never changes words. */
function cleanText(raw: string, stripBrackets: boolean) {
  let t = raw;
  // KJV / RVR mark translator-supplied words with [brackets] (italics in print).
  if (stripBrackets) t = t.replace(/\[([^\]]*)\]/g, "$1").replace(/[[\]]/g, ""); // also brackets that span verses
  t = t.replace(/[¶]/g, "");
  // Collapse whitespace, but keep the ideographic space (U+3000): the Chinese Union Version puts one before 神 as a mark
  // of reverence ("起初，　神创造天地").
  return t.replace(/[^\S\u3000]+/g, " ").trim();
}

/**
 * The cleanups this importer would apply to a version's words: typo fixes, source-apparatus removal, verse splits and
 * renumbering, restored passages, stripped brackets. A version shown as published (catalog "asPublished", for licences
 * that allow no changes: docs/shown-as-published.md) must have none, and the import stops if it has any. Not counted:
 * whitespace and pilcrows (layout), reading a verse's whole words from the publisher's own USFM where the plain-text
 * file cuts them short (VPL_CUTS_VERSES), Song of Songs speaker labels the USFM marks as headings (SONG_FROM_USFM),
 * footnotes and headings left out, and the versification map (which verse number the words are shown under; the
 * version's own number is kept beside it).
 */
export function cleanupsOf(id: string, imp?: { stripBrackets?: boolean }): string[] {
  const out: string[] = [];
  if (FIXES[id]?.length) out.push(`FIXES (${FIXES[id].length})`);
  if (SOURCE_CLEAN[id]?.length) out.push(`SOURCE_CLEAN (${SOURCE_CLEAN[id].length})`);
  if (SPLITS[id]?.length) out.push(`SPLITS (${SPLITS[id].length})`);
  if (RENUMBER[id]?.length) out.push(`RENUMBER (${RENUMBER[id].length})`);
  if (existsSync(path.join(ROOT, "data", "source-patches", `${id}.json`))) out.push("source patch (data/source-patches)");
  if (imp?.stripBrackets) out.push("stripBrackets");
  return out;
}

async function main() {
  const [versionId, ...flags] = process.argv.slice(2);
  if (!versionId) throw new Error("usage: tsx scripts/import-ebible.ts <versionId> [--force]");
  const force = flags.includes("--force");

  const catalog = catalogSchema.parse(JSON.parse(await readFile(path.join(ROOT, "data", "catalog.json"), "utf8")));
  const version = catalog.versions.find((v) => v.id === versionId);
  if (!version) throw new Error(`version "${versionId}" not in data/catalog.json`);
  if (!version.import) throw new Error(`version "${versionId}" has no import block`);
  const imp = version.import;
  if (version.asPublished) {
    const found = cleanupsOf(version.id, imp);
    if (found.length) throw new Error(`${version.id} is shown as published (${version.asPublished}): no cleanups allowed, found ${found.join(", ")}`);
    console.log(`  shown as published (${version.asPublished}): no cleanups`);
  }
  // One eBible source for the whole Bible, or one per testament (e.g. Greek: LXX OT + TR NT).
  const parts = imp.parts ?? (imp.id ? [{ id: imp.id, collection: undefined }] : []);
  if (!parts.length && imp.provider === "ebible") throw new Error(`version "${versionId}": import needs "id" or "parts"`);

  // Books that belong to this work, with their expected chapter counts and collection (ot/nt/...).
  const books = new Map<string, number>();
  const collectionOf = new Map<string, string>();
  for (const r of catalog.religions)
    for (const c of r.collections)
      for (const it of c.items)
        if (it.work === version.work && it.chapters && !collectionOf.has(it.id)) {
          // A book listed on two shelves (1 Esdras also under the Ethiopian Orthodox canon) keeps its first one.
          books.set(it.id, it.chapters);
          collectionOf.set(it.id, c.id);
        }

  // 1–2. Download (cached), unzip, read each source's VPL lines
  await mkdir(RAW_DIR, { recursive: true });
  const lines: string[] = imp.provider === "bsb" ? await bsbLines(force, flags.includes("--new-printing")) : [];
  if (imp.provider === "door43") {
    if (!imp.repo || !imp.ref || !imp.commit) throw new Error(`version "${versionId}": a door43 import needs "repo", "ref" and "commit"`);
    lines.push(...door43Lines(await door43Files(RAW_DIR, { repo: imp.repo, ref: imp.ref, commit: imp.commit }, force)));
  }
  for (const part of parts) {
    const zipPath = path.join(RAW_DIR, `${part.id}_vpl.zip`);
    const mended = VPL_MENDED[part.id];
    const stale = !!mended && (await exists(zipPath)) && (await stat(zipPath)).mtime < new Date(mended);
    if (force || stale || !(await exists(zipPath))) {
      const url = `https://ebible.org/Scriptures/${part.id}_vpl.zip`;
      console.log(`Downloading ${url}`);
      const res = await fetch(url);
      if (!res.ok) throw new Error(`download failed: ${res.status} ${url}`);
      await writeFile(zipPath, Buffer.from(await res.arrayBuffer()));
    } else {
      console.log(`Using cached ${path.relative(ROOT, zipPath)}`);
    }
    const files = unzipSync(new Uint8Array(await readFile(zipPath)));
    const txtName = Object.keys(files).find((n) => n.endsWith("_vpl.txt"));
    if (!txtName) throw new Error(`no *_vpl.txt in ${part.id}`);
    for (const line of strFromU8(files[txtName]).replace(/^﻿/, "").split(/\r?\n/)) {
      if (part.collection) {
        const code = line.split(" ", 1)[0];
        const book = imp.bookAliases?.[code] ?? VPL_TO_BOOK[code] ?? code.toLowerCase();
        if (collectionOf.get(book) !== part.collection) continue; // take only this part's testament
      }
      lines.push(line);
    }
  }

  resplit(lines, SPLITS[version.id] ?? []);
  renumber(lines, RENUMBER[version.id] ?? []); // mya-judson verse numbers
  await restore(lines, version.id);

  // 2b. Verses the VPL cuts short (see VPL_CUTS_VERSES)
  let usfm = new Map<string, string>();
  if (VPL_CUTS_VERSES.has(version.id)) {
    const id = parts[0].id;
    const zipPath = path.join(RAW_DIR, `${id}_usfm.zip`);
    if (force || !(await exists(zipPath))) {
      const url = `https://ebible.org/Scriptures/${id}_usfm.zip`;
      console.log(`Downloading ${url}`);
      const res = await fetch(url);
      if (!res.ok) throw new Error(`download failed: ${res.status} ${url}`);
      await writeFile(zipPath, Buffer.from(await res.arrayBuffer()));
    }
    usfm = usfmVerses(unzipSync(new Uint8Array(await readFile(zipPath))));
  }
  let restored = 0;
  const unmatched: string[] = []; // USFM has more than the VPL, but not as "the same words and then more"

  // 3. Parse "GEN 1:1 text"
  type Raw = { book: string; ch: number; v: string; t: string };
  const raws: Raw[] = [];
  const maxSlot = new Map<string, number>(); // "book ch" -> highest verse slot in the source (incl. empty)
  const skippedBooks = new Map<string, number>();
  let emptySlots = 0;
  let skippedRanges = 0;
  for (const line of lines) {
    if (!line.trim()) continue;
    const m = /^(\S+) (\d+):(\d+[a-z]?) ?(.*)$/.exec(line);
    if (!m) throw new Error(`unparseable line: ${line.slice(0, 80)}`);
    const [, code, chS, v, rawText] = m;
    let book = imp.bookAliases?.[code] ?? VPL_TO_BOOK[code] ?? code.toLowerCase();
    let ch = Number(chS);
    for (const mv of imp.chapterMoves ?? [])
      if (mv.book === book && ch >= mv.fromChapter) {
        book = mv.toBook;
        ch += mv.offset;
      }
    if (!books.has(book)) {
      skippedBooks.set(code, (skippedBooks.get(code) ?? 0) + 1);
      continue;
    }
    if ((imp.skipChapters ?? []).some((r) => r.book === book && ch >= r.from && ch <= (r.to ?? 999))) {
      skippedRanges++; // reordered relative to the reference grid; shown as a gap until a reorder table exists
      continue;
    }
    const k = `${book} ${ch}`;
    maxSlot.set(k, Math.max(maxSlot.get(k) ?? 0, parseInt(v)));
    let src = rawText;
    const whole = usfm.get(`${VPL_TO_BOOK[code] ?? code.toLowerCase()} ${chS}:${v}`); // USFM ids match ours
    if (whole !== undefined) {
      // Only ever adds to the end of the VPL's words; any other difference keeps the VPL.
      const bare = (s: string) => s.replace(/[\s¶\u200e\u200f]/g, "");
      if (bare(whole).startsWith(bare(src)) && bare(whole) !== bare(src)) {
        src = whole;
        restored++;
      } else if (bare(whole).length > bare(src).length) unmatched.push(`${code} ${chS}:${v}`);
    }
    if (SONG_FROM_USFM.has(version.id) && code === "SOL" && whole !== undefined) src = whole;
    for (const [re, to] of SOURCE_CLEAN[version.id] ?? []) src = typeof to === "string" ? src.replace(re, to) : src.replace(re, to);
    // cleanText drops pilcrows (a layout mark); a text shown as published must have none to drop, so nothing is lost
    if (version.asPublished && /\u00b6/.test(src)) throw new Error(`${version.id} ${code} ${chS}:${v}: a pilcrow in a text shown as published`);
    let t = cleanText(src, !!version.import.stripBrackets);
    for (const [ref, from, to] of FIXES[version.id] ?? [])
      if (ref === `${code} ${chS}:${v}`) {
        if (!t.includes(from)) throw new Error(`${version.id} ${ref}: fix not found: ${from}`);
        t = t.replace(from, to);
      }
    if (!t) {
      emptySlots++; // source omits this verse (or moved it) — the reader shows a gap
      continue;
    }
    raws.push({ book, ch, v, t });
  }

  // 3b. Apply the reviewed versification mapping (data/versification/<version>.json), if any.
  //     Source verse slot -> canonical "book c:v" or "book c:v-w" / "book c:v-c2:w" (one cell spanning several).
  const mapFile = path.join(ROOT, "data", "versification", `${version.id}.json`);
  let vmap: Record<string, string> = {};
  // Optional "labels": source slot -> the source's own number for a verse it gives as one but the plain-text file lists
  // under its first number only ("rev 12:17": "17–18", "mrk 6:5": "5–6a"), shown beside the words. A label, not a change.
  let vlabels: Record<string, string> = {};
  if (!flags.includes("--no-map") && (await exists(mapFile))) {
    const file = JSON.parse(await readFile(mapFile, "utf8"));
    vmap = file.map;
    vlabels = file.labels ?? {};
    console.log(`Applying versification map (${Object.keys(vmap).length} slots) from ${path.relative(ROOT, mapFile)}`);
  }
  type Cell = { book: string; ch: number; v: string; toCh?: number; toV?: string; texts: string[]; src: { ch: number; v: string }[] };
  const cells = new Map<string, Cell>();
  const mapped = Object.keys(vmap).length > 0;
  const setAside = new Map<string, number>(); // "book ch" -> verses set aside for the Apocrypha section
  const extrasAfter = new Map<string, number>(); // anchor -> number of extra verses already placed after it
  for (const r of raws) {
    let target = vmap[`${r.book} ${r.ch}:${r.v}`] ?? `${r.book} ${r.ch}:${r.v}`;
    if (target === "(apocrypha)" || (mapped && r.ch > (books.get(r.book) ?? 0) && !vmap[`${r.book} ${r.ch}:${r.v}`])) {
      // Whole chapters with no counterpart in the canonical grid (Psalm 151, Greek additions to Esther/Daniel…):
      // kept out of the book view; they belong in the Apocrypha & Deuterocanon collection (Phase 4).
      const k = `${r.book} ${r.ch}`;
      setAside.set(k, (setAside.get(k) ?? 0) + 1);
      continue;
    }
    // "book c:v+" = a verse with no canonical counterpart, shown as an extra row after canonical c:v (v "17a", "17b"…)
    const extra = /^(\S+) (\d+):(\d+)\+$/.exec(target);
    if (extra) {
      const n = extrasAfter.get(target) ?? 0;
      extrasAfter.set(target, n + 1);
      const suffix = n < 26 ? String.fromCharCode(97 + n) : String.fromCharCode(97 + Math.floor(n / 26) - 1) + String.fromCharCode(97 + (n % 26));
      target = `${extra[1]} ${extra[2]}:${extra[3]}${suffix}`;
    }
    const m = /^(\S+) (\d+):(\d+[a-z]{0,2})(?:-(?:(\d+):)?(\d+[a-z]?))?$/.exec(target);
    if (!m) throw new Error(`bad mapping target "${target}" for ${r.book} ${r.ch}:${r.v}`);
    const [, book, ch, v, toCh, toV] = m;
    let cell = cells.get(target);
    if (!cell) {
      cell = { book, ch: Number(ch), v, texts: [], src: [] };
      if (toV) {
        cell.toV = toV;
        cell.toCh = toCh ? Number(toCh) : Number(ch);
      }
      cells.set(target, cell);
    }
    cell.texts.push(r.t);
    cell.src.push({ ch: r.ch, v: r.v });
  }

  let merged = 0;
  const chapters = new Map<string, Map<number, Chapter["verses"]>>();
  const put = (book: string, ch: number, verse: Chapter["verses"][number]) => {
    const byCh = chapters.get(book) ?? new Map();
    chapters.set(book, byCh);
    const list = byCh.get(ch) ?? [];
    byCh.set(ch, list);
    const existing = list.find((x: { v: string }) => x.v === verse.v);
    if (existing) {
      // Two source verses landed on one canonical slot (mixed shifted/identity mapping): keep both texts in one cell.
      // A real verse always wins over a continuation marker ("↑ see v. X") from an overlapping span.
      if (verse.cont) return;
      if (existing.cont) {
        Object.assign(existing, verse);
        delete existing.cont;
        return;
      }
      existing.t = `${existing.t} ${verse.t}`;
      existing.n = `${existing.n ?? existing.v}+${verse.n ?? verse.v}`;
      merged++;
      return;
    }
    list.push(verse);
  };
  let verseCount = 0;
  for (const c of cells.values()) {
    const canonLabel = c.toV ? `${c.v}–${c.toCh !== c.ch ? `${c.toCh}:` : ""}${c.toV}` : c.v;
    // Source label: consecutive verses as a range ("3–5"), non-adjacent ones listed ("34, 37").
    const runs: { a: { ch: number; v: string }; b: { ch: number; v: string } }[] = [];
    for (const s of c.src) {
      const last = runs[runs.length - 1];
      const next = last && /^\d+$/.test(last.b.v) && /^\d+$/.test(s.v) &&
        ((s.ch === last.b.ch && parseInt(s.v) === parseInt(last.b.v) + 1) || (s.ch === last.b.ch + 1 && s.v === "1"));
      if (next) last.b = s;
      else runs.push({ a: s, b: s });
    }
    let prevCh = c.ch;
    const ref = (s: { ch: number; v: string }) => {
      const out = s.ch === prevCh ? s.v : `${s.ch}:${s.v}`;
      prevCh = s.ch;
      return out;
    };
    // A cell of several source verses, one or more of them labelled (Kube's Luke 1:46-48: "46a, 48a, 46b", 47, "48b"):
    // each verse's label, or its own number, in the order the words stand.
    const labelOf = (s: { ch: number; v: string }) => vlabels[`${c.book} ${s.ch}:${s.v}`];
    const own =
      c.src.length === 1
        ? labelOf(c.src[0])
        : c.src.some(labelOf)
          ? c.src.map((s) => labelOf(s) ?? (s.ch === c.ch ? s.v : `${s.ch}:${s.v}`)).join(", ")
          : undefined;
    const srcLabel = own ?? runs.map((r) => (r.a === r.b ? ref(r.a) : `${ref(r.a)}–${ref(r.b)}`)).join(", ");
    put(c.book, c.ch, {
      v: c.v,
      t: c.texts.join(" "),
      ...(c.toV ? { to: c.toCh !== c.ch ? `${c.toCh}:${c.toV}` : c.toV } : {}),
      ...(srcLabel !== canonLabel ? { n: srcLabel } : {}),
    });
    verseCount += c.src.length;
    // Continuation slots for the other canonical verses this cell covers.
    if (c.toV) {
      const cont = `${c.ch}:${c.v}`;
      const start = parseInt(c.v) + 1;
      if (c.toCh === c.ch) {
        for (let i = start; i <= parseInt(c.toV); i++) put(c.book, c.ch, { v: String(i), t: "", cont });
      } else {
        if (c.toCh !== c.ch + 1) throw new Error(`span ${c.book} ${cont}-${c.toCh}:${c.toV} crosses more than one chapter`);
        const last = maxSlot.get(`${c.book} ${c.ch}`) ?? start - 1;
        for (let i = start; i <= last; i++) put(c.book, c.ch, { v: String(i), t: "", cont });
        for (let i = 1; i <= parseInt(c.toV); i++) put(c.book, c.toCh!, { v: String(i), t: "", cont });
      }
    }
  }
  for (const byCh of chapters.values())
    for (const list of byCh.values()) list.sort((a, b) => parseInt(a.v) - parseInt(b.v) || a.v.localeCompare(b.v));
  if (skippedRanges) console.log(`  ${skippedRanges} verse(s) in reordered sections left out (see import.skipChapters)`);
  if (restored) console.log(`  ${restored} verse(s) the VPL cut short, read whole from the USFM`);
  if (unmatched.length)
    console.warn(`  CHECK ${unmatched.length} verse(s) longer in the USFM but not matching the VPL (VPL kept): ${unmatched.slice(0, 8).join(", ")}`);
  if (merged) console.log(`  ${merged} slot(s) shared by two source verses (combined in one cell)`);
  if (emptySlots) console.log(`  ${emptySlots} empty verse slot(s) in source (shown as gaps)`);
  if (setAside.size)
    console.log(`  set aside for the Apocrypha section: ${[...setAside].map(([k, n]) => `${k} (${n} v.)`).join(", ")}`);
  if (extrasAfter.size) console.log(`  ${[...extrasAfter.values()].reduce((a, b) => a + b, 0)} extra verse(s) with no KJV counterpart shown as extra rows`);

  // 4. Write chapter files (wipe old output first so removed chapters don't linger)
  const outDir = path.join(TEXT_DIR, version.work, version.id);
  await rm(outDir, { recursive: true, force: true });
  const index: Record<string, number[]> = {};
  let chapterCount = 0;
  for (const [book, byCh] of chapters) {
    await mkdir(path.join(outDir, book), { recursive: true });
    const nums = [...byCh.keys()].sort((a, b) => a - b);
    index[book] = [];
    for (const n of nums) {
      const note = imp.chapterNotes?.find((x) => x.book === book && x.chapter === n)?.note;
      const chapter: Chapter = chapterSchema.parse({
        work: version.work,
        version: version.id,
        book,
        chapter: n,
        verses: byCh.get(n),
        ...(note ? { note } : {}),
      });
      // One verse per line keeps git diffs readable.
      const body =
        `{"work":${JSON.stringify(chapter.work)},"version":${JSON.stringify(chapter.version)},` +
        `"book":${JSON.stringify(book)},"chapter":${n},"verses":[\n` +
        chapter.verses.map((x) => JSON.stringify(x)).join(",\n") +
        "\n]" + (chapter.note ? `,"note":${JSON.stringify(chapter.note)}` : "") + "}\n";
      await writeFile(path.join(outDir, book, `${n}.json`), body);
      index[book].push(chapter.verses.length);
      chapterCount++;
    }
  }
  // Chapters with no verses because the source section was left out: write an explanatory placeholder.
  // Each empty chapter gets the reason of the range that covers it (a book with two ranges, as Mbula's Exodus 25-31 and
  // 35-39, needs each range's own note); a chapter no range covers keeps the book's first range's reason, as before.
  const placed = new Set<string>();
  for (const r of imp.skipChapters ?? []) {
    const n = books.get(r.book) ?? 0;
    for (let ch = 1; ch <= n; ch++) {
      if (chapters.get(r.book)?.has(ch) || placed.has(`${r.book} ${ch}`)) continue;
      placed.add(`${r.book} ${ch}`);
      const own = (imp.skipChapters ?? []).find((x) => x.book === r.book && ch >= x.from && ch <= (x.to ?? 999)) ?? r;
      await mkdir(path.join(outDir, r.book), { recursive: true });
      const empty = chapterSchema.parse({ work: version.work, version: version.id, book: r.book, chapter: ch, verses: [], note: own.reason });
      await writeFile(path.join(outDir, r.book, `${ch}.json`), JSON.stringify(empty) + "\n");
      chapterCount++;
    }
  }
  await writeFile(path.join(outDir, "index.json"), JSON.stringify({ version: version.id, verseCounts: index }) + "\n");

  console.log(`${version.abbr}: ${chapters.size} books, ${chapterCount} chapters, ${verseCount} verses → ${path.relative(ROOT, outDir)}`);
  if (skippedBooks.size)
    console.log(`  skipped (not in catalog yet): ${[...skippedBooks.keys()].join(" ")}`);
  const missing = [...books.keys()].filter((b) => !chapters.has(b));
  if (missing.length) console.warn(`  MISSING books: ${missing.join(" ")}`);
}

// Run only as a script (scripts/test-reuse.mts imports cleanupsOf).
if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });

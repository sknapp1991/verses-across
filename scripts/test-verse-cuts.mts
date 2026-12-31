/**
 * Verses that eBible's VPL export has cut short before, checked in data/texts: each must still end as it does in the
 * publisher's USFM. Every version in VPL_CUTS_VERSES needs entries here. Also: source debris the importer removes
 * (LEAKS) must not be back.
 *
 *   npx tsx scripts/test-verse-cuts.mts
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { VPL_CUTS_VERSES } from "./ebible-cuts";

const TEXTS = path.resolve(import.meta.dirname, "..", "data", "texts", "bible");

// version -> [book, chapter, verse, how the whole verse ends]
const ENDINGS: Record<string, [string, number, number, string][]> = {
  "yor-ycb": [
    ["rev", 4, 8, "ó sì ń bẹ, tí ó sì ń bọ̀ wá!”"],
    ["psa", 41, 13, "láé àti láéláé. Àmín àti Àmín."],
    ["jol", 3, 21, "Nítorí Olúwa ń gbé Sioni.”"],
  ],
  "hau-hcb": [
    ["rev", 4, 8, "wanda kuma yake nan gaba.”"],
    ["psa", 41, 13, "abada abadin. Amin kuma Amin."],
    ["jol", 3, 21, "yana zama a Sihiyona!"],
  ],
  "swh-onen": [
    ["deu", 27, 15, "watu wote watasema, “Amen!”"],
    ["deu", 27, 26, "watu wote watasema, “Amen!”"],
  ],
  "urd-oucv": [
    ["gen", 35, 22, "یعقوب کے بَارہ بیٹے تھے:"],
    ["gen", 22, 23, "بھایٔی ناحوؔر سے پیدا ہویٔے۔"],
  ],
  // Verse breaks eBible's file has lost, restored by the importer.
  "ces-kr": [
    ["exo", 2, 11, "jednoho z bratří jeho."],
    ["exo", 2, 12, "a zahrabal jej v písku."],
    ["exo", 2, 25, "a poznal Bůh."],
    ["act", 19, 41, "rozpustil lid."],
  ],
  "nob-levende": [["rev", 4, 8, "og alltid kommer til å bli.”"]],
  "pol-slowo": [["rev", 4, 8, "On był, jest i nadchodzi!”."]],
  "hun-nyitott": [["rev", 4, 8, "és aki van, és aki eljövendő!“"]],
  "ory-irv": [["rev", 4, 8, "ଈଶ୍ବର ପବିତ୍ର, ପବିତ୍ର, ପବିତ୍ର।”"]],
  "tur-temel": [
    ["rom", 1, 7, "lütuf ve esenlik diliyorum."],
    ["2co", 1, 1, "bütün kutsal halkına selam!"],
  ],
  "npi-samakalin": [
    ["gen", 22, 23, "नाहोरका निम्ति जन्माइन्।"],
    ["gen", 35, 26, "याकोबका छोराहरू यिनै थिए।"],
  ],
  // Underserved languages, wave 1: verses the VPL cuts (or, for the Cishingini Song of Songs, types a speaker label into).
  "asg-ldti": [
    ["sng", 5, 1, "n ucigi u ɗa̱."],
    ["sng", 6, 13, "kujeꞋe tsu Mahanayim?"],
  ],
  "mbu-seed": [
    ["luk", 23, 38, "MALA AMƏ YAHUDI.>>"],
    ["rev", 5, 2, "sǝ nǝ̀ panzǝi?>>"],
  ],
  "wlo-wbt": [
    ["col", 1, 2, "apoose tee ingkomiu."],
    ["2th", 1, 1, "Isa Al Masi Oputa Momalanga."],
  ],
  "yom-biblica": [
    ["act", 7, 6, "mu tezo ki zikhama ziya zi mimvu."],
    ["1co", 1, 31, "kakiniemisina kaka mu Pfumu."],
  ],
  "lth-wbt": [
    ["deu", 27, 15, "bino gamö nï, “Amën!”"],
    ["deu", 27, 26, "bino gamö nï, “Amën!”"],
  ],
  "mfo-seed": [
    ["deu", 27, 15, "“Tte kwẹ ode mando!”"],
    ["deu", 27, 26, "“Tte kwẹ ode mando!”"],
  ],
  // Wave 2: the poetry inside Revelation 4:8.
  "utr-itdal": [["rev", 4, 8, "ɛ nghataa gyegwu ba.>>"]],
  // Wave 3: a verse after an epistle greeting, and poetry lines in Revelation.
  "tvn-twftw": [["rom", 1, 7, "ငြီသတ်ရှင်းဟှာ နန်းနို့လေ ခံစားရဂေ့ပါစေ။"]],
  "ikz-wbt": [["rev", 17, 5, "Unina abhasimbɨ na amiigatanʼyʉ gɨ ɨɨsɨ."]],
  "lag-wbt": [["rev", 4, 8, "amwaarɨ, amwaarɨ, na kʉva arɨ amwaarɨ!”"]],
  // Wave 4: poetry lines in Revelation, Romans 1:7 and the openings of the letters.
  "zin-wbt": [["rev", 19, 16, "ali omukáma wa abakáma."]],
  "ldb-wbt": [["rev", 4, 8, "icɛrɛ, nu uwuku ububa.>>"]],
  "zak-wbt": [["rev", 19, 16, "no Omukuru wa abhakuru.”"]],
  "dao-twftw": [["rom", 1, 7, "ja dim’yenak be se."]],
  "dnv-twftw": [["rom", 1, 7, "ကျေးဇူးတော်နဲ့ ငြိမ်းချမ်းခြင်းဟို နင်လို့နှိုက် ဆိပါစေ။"]],
  "rki-twftw": [["rom", 1, 7, "သင်ရို့အား ကျေးဇူးတော်နှင့် ငြိမ်သက်ခြင်းကို ပီးသနားတော်မူပါစီသောဝ်။"]],
  // Wave 5: poetry and paragraph endings.
  "lug-biblica": [["2ch", 6, 41, "bo basanyukire obulungi bwo."]],
  "nya-biblica": [["2ch", 6, 41, "akondwere ndi kukhulupirika kwanu."]],
  "ckb-biblica": [["2ch", 6, 41, "بە چاکە شاد بن."]],
  "hne-biblica": [["2ch", 6, 41, "अच्छई म आनंद मनावंय।"]],
  "ibo-biblica": [["2ch", 6, 41, "nʼihi ịdị mma gị."]],
  "luo-biblica": [["2ch", 6, 41, "gi ilo kuom berni."]],
  "nde-biblica": [["2ch", 6, 41, "bakho bangathokoza ngokulunga kwakho."]],
  "sna-biblica": [["2ch", 6, 41, "venyu ngavafare mukunaka kwenyu."]],
  "kik-biblica": [["2ch", 6, 41, "aku marokenera wega waku."]],
  "hil-biblica": [["psa", 41, 13, "hasta san-o. Amen! Amen!"]],
  "gaz-biblica": [["2ch", 6, 41, "gaarummaa keetti haa gammadan."]],
  "ewe-biblica": [["2ch", 6, 41, "ɖe wò amenuveve ŋu."]],
  // Wave 6.
  "ekk-biblica": [["rev", 1, 7, "pärast. Jah, aamen."], ["rev", 5, 13, "ajast igavesti!“"]],
  "rhg-twftw": [["1th", 1, 1, "edde cánti nazil óuk."], ["rev", 4, 8, "edde zibá aibár asé.”"]],
  "row-ubb": [["jhn", 19, 19, "Yahudi ra Manen.”"]],
  "hat-smith": [["sng", 1, 4, "yo renmen ou konsa.”"]],
  "gax-twftw": [["sng", 1, 4, "dhuguma si jaalatan."]],
  "mdy-twftw": [["sng", 1, 4, "ዔያታ ኔና ሃያይዲ ናሽካሢ ፒዜኬ።"]],
  // Wave 7.
  "lin-biblica": [["2ch", 6, 41, "basantu na Yo basepela na boboto na Yo !"], ["rev", 4, 8, "azali Bule, Bule, Bule."]],
  "mkw-wbt": [["sng", 1, 4, "bandumba ke na kuzola nge."]],
  "dwr-twftw": [["sng", 1, 4, "neena siik'anaw bessee yaageeddino."]],
  "gmv-twftw": [["sng", 1, 4, "ubbay nena siiqanaas bessees» gida."]],
  // Wave 11: poetry lines and paragraph ends the VPL cuts (ceb), and Songs of Songs read from the USFM without the
  // speaker labels the VPL types in (ceb, cek).
  "ceb-biblica": [
    ["2ch", 6, 41, "ang imong matinumanong katawhan."],
    ["rev", 4, 8, "karon ug sa umaabot.”"],
    ["jol", 3, 21, "Nagpuyo ang Ginoo sa Zion."],
  ],
  "cek-2019": [["sng", 2, 10, "angthawk ah loe, angzo ah."]],
  // Vietnamese (Biblica): poetry lines and the ends of verses the VPL cuts, and the Song of Songs read from the USFM
  // without the speaker labels the VPL types in.
  "vie-biblica": [
    ["2ch", 6, 41, "vui mừng vì các việc nhân từ Chúa thực hiện."],
    ["deu", 28, 18, "Việc chăn nuôi gia súc của anh em sẽ bị nguyền rủa."],
    ["dan", 4, 3, "quyền bính Ngài tồn tại mãi mãi."],
    ["sng", 1, 4, "Họ say mê chàng lắm!"],
  ],
  // Shown as published (docs/shown-as-published.md), the pilot: the Song of Songs read from the USFM without the speaker
  // labels the VPL types in (the only reason these are in VPL_CUTS_VERSES; their words are never changed).
  "som-sim": [["sng", 1, 4, "Si qumman ayay kuu jecel yihiin."]],
  "aze-ibt": [["sng", 1, 4, "Sənə heyran olanlar haqlıdır."]],
  "cac-sbg": [["sng", 1, 4, "te xajan ach yuj eb' ix ix tic, xchi eb'."]],
  "gub-wbt": [["sng", 1, 4, "Neamutar katu teko a'e wà, o tuwihawete."]],
  // Wave 2 (shown as published): the same.
  "rug-wbt": [["sng", 1, 4, "rina barikaleqe si agoi!"]],
  // Wave 5 (shown as published): the words on the cross in John 19:19 and the writing of Revelation 17:5 and 19:16,
  // which the VPL cuts off, read whole from the publisher's USFM (no word changed).
  "aaz-ubb": [["jhn", 19, 19, "atoin Yahudis sin Usif”"]],
  "heg-ubb": [["jhn", 19, 19, "Un niam, Laih atuil Yahudi”"]],
  "llg-ubb": [["jhn", 19, 19, "hataholi Yahudi la Manen.”"]],
  "nfa-ubb": [["jhn", 19, 19, "Dhèu Aae dhèu Yahudi”"]],
  "txq-ubb": [["jhn", 19, 19, "hatahori Yahudir Manen”"], ["rev", 17, 5, "okan nai au."], ["rev", 19, 16, "basa malanggan nara."]],
  "yva-wbt": [["jhn", 19, 19, "AKARIJO TITI YAHUDI"], ["rev", 17, 5, "Ama Ruke No Rai Vintabo"]],
  // Wave 8.
  "puu-seed": [["luk", 8, 10, "ne batsiwulu, baghotsiyise.”»"], ["jas", 2, 26, "anane yitu ayighane bisalu yifwile wandi."]],
  // Not from a VPL: the publisher's own text. The first three are worded differently in eBible.org's older engbsb,
  // so a switch back to it fails here.
  bsb: [
    ["gen", 2, 14, "The name of the third river is the Tigris; it runs along the east side of Assyria. And the fourth river is the Euphrates."],
    ["exo", 2, 1, "married a Levite woman,"],
    ["1ch", 11, 24, "won a name along with the three mighty men."],
    ["rev", 22, 21, "be with all the saints. Amen."],
  ],
  // Not in VPL_CUTS_VERSES: eBible has since mended its VPL, but a stale cached zip in data/raw would bring these back.
  vandyck: [
    ["neh", 7, 73, "فِي مُدُنِهِمِ،"],
    ["psa", 119, 154, "حَسَبَ كَلِمَتِكَ أَحْيِنِي."],
  ],
};

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else {
    failed++;
    console.log(`FAIL ${name} ${detail}`);
  }
}

for (const id of VPL_CUTS_VERSES) check(`${id} has known verses`, (ENDINGS[id]?.length ?? 0) > 0);
for (const [id, list] of Object.entries(ENDINGS))
  for (const [book, ch, verse, end] of list) {
    const chapter = JSON.parse(await readFile(path.join(TEXTS, id, book, `${ch}.json`), "utf8")) as { verses: { v: string; t: string }[] };
    const t = chapter.verses.find((x) => x.v === String(verse))?.t ?? "";
    check(`${id} ${book} ${ch}:${verse} is whole`, t.endsWith(end), `(ends "${t.slice(-40)}")`);
  }

// version -> what no verse of it may contain
const LEAKS: Record<string, RegExp> = {
  "urd-oucv": /[\u200e\u200f]/,
  "swh-onen": /\/\//,
  "nld-sv": /\(\d+:\d+\)/,
  "ces-kr": /#/,
  "dan-1907": /[{}*+]|Dansk31/,
  "nob-levende": /dedup|\$|`/,
  "mya-judson": /\d/,
  "npi-samakalin": /ल्याऊन्। मित्रहरू/, // a speaker label of the Song of Songs (1:4) typed into the verse
  "tgl-ulb": /(Ikalawang|Ikatlong|Ika-apat na|Ikalimang) (aklat|libro)/i,
  // Dhanki: cross-references in parentheses, verse numbers typed into the words, backticks
  // Holiya: the verse number typed into Romans 16:23
  "hoy-twftw": /\(\s*[0-9०-९]+\s*\)/,
  "dhn-twftw": /\([^()]*\d+\s?:\s?\d+[^()]*\)|\(लेव्यव्यवस्ता 11\)|^1?2 जव|^1 पुन|`/,
  // Underserved languages, wave 1: stray marks, and the speaker labels of the Cishingini Song of Songs.
  "asg-ldti": /@|Kolobo ?ka ?dansai|[Mm]ekere ma dansai|e mekere (a|ma) dansai/,
  "eka-list": /\/s Devid|no\? \//,
  "bsp-pbt": /\*\*\*/,
  "yer-list": /\*/,
  "ena-pbt": /\*/,
  "wlo-wbt": /35:22-29/,
  // Wave 2: church-day notes (Dieri), a picture caption and typed numbers and references.
  "dif-reuther": /\([^()]*ditjini\.\)|Dakani jaura G/,
  "dne-twftw": /jpgcol|^14 Pilatu/,
  "mwe-pbt": /^v 14 | 5:18$/,
  "poy-pbt": /zawu\. 14|Luka 14\.27|^7 Manemu/,
  // Wave 3: typed numbers, references and markers.
  "ztp-wbt": /^14 Mod/,
  "bfz-tlf": /^28 /,
  "bhi-twftw": /गलाती 4:8/,
  "hwo-seed": /\bq[12]\b|2 Samaila 7:12|Luka 3:12; 7/,
  "tvn-twftw": /ဆောင်းသတ်တမျိုး|ကျမ်းဟောန်းဆောင်းသတ်|^\[11\]$/,
  "ydd-afii": /\*|\((?:ישעיהו|תהלים|דברים|בראשית) [^()]*\)/,
  // Wave 4: typed numbers, headings and control characters.
  "sbs-d43": /^(?:3|16) /,
  "dao-twftw": /\{\d+\}/,
  "bgg-twftw": /\{\d+\}/,
  "mni-twftw": /[\u0080-\u009f]/,
  "tgj-twftw": /[\u0080-\u009f]/,
  "dnv-twftw": /နည်းဟောင်းတမျိုး|နည်းဟောင်းအဆုံးသတ်|^\[\p{Nd}+\]$/u,
  "rki-twftw": /နည်းဟောင်းအဆုံးသတ်တစ်မျိုး|နည်းဟောင်း အဆုံးသတ်|^\[\p{Nd}+\]$/u,
  // Wave 5: a line-break mark and a control character.
  "gaz-biblica": /\/\//,
  // Wave 6: a stray asterisk and a section heading typed into a verse.
  "hat-smith": /\*/,
  "msy-pbt": /Sapta \d/,
  // Wave 7: glossary asterisks, footnotes typed into verses, and a number typed into a sentence.
  "mkw-wbt": /\*/,
  "dwr-twftw": /\d+:\d+ \p{Lu}|\(1 Od\./u,
  "sur-seed": /yil\d/,
  // Wave 8: section headings typed into verses, and a printer's line.
  "six-pbt": /\d[.—]\d|putawopina \d/,
  "ulk-1902": /Richard Clay/,
  // Wave 9: typed numbers, a section heading, the headings of the two endings of Mark and a Cyrillic letter.
  "wja-seed": /21Ti|\/s /,
  "gdf-seed": /13 A dala/,
  "bla-1890": /\u04d0/,
  "cfm-twftw": /Netnak (Sau|Tawi) 16/,
  // Wave 10: a footnote marker, a typed verse number, a section heading and its "/".
  "anh-pbt": /\|f\*/,
  "buj-twftw": /, 13 A/,
  // A "[" left at the end of the verse before the one it opens.
  "pll-twftw": /\[$/,
  "pub-twftw": /\[$/,
  "bswl-twftw": /\[$/,
  "omb-pbt": /Sol mo wehi na tangaloi toretore tau Nod| \/ /,
  // Wave 11: a "[" left at the end of the verse before the one it opens, brackets around words marked as supplied
  // (ceb Luke 1:76), verse numbers typed at the start of a verse (cek).
  "ceb-biblica": /\[$|\[Unya miingon/,
  "gof-twftw": /\[$/,
  "cek-2019": /^\d+ /,
  // Door43, first batch: Latin letters and alignment markup (rml, all Cyrillic).
  "rml-rbs": /[A-Za-z\\|]/,
  // Vietnamese (Biblica): the Song of Songs' speaker labels, as the VPL types them into the verses.
  "vie-biblica": /Thiếu Nữ|Chàng Trai/,
  "som-sim": /Hadlayaa|Hadlaysaa/,
  "rug-wbt": /Sa Vineki|Sa Koreo|Sari Barikaleqe pa Zerusalema/,
};
// A gloss or an equation typed into a verse ("Hallelujah = …"): none of the versions added with these has a "=".
for (const id of "nld-sv ces-kr dan-1907 fin-elava nob-levende pol-slowo hun-nyitott tur-temel mya-judson mal-irv guj-irv kan-irv ory-irv npi-samakalin vid-pbt ahr-twftw dhn-twftw hoy-twftw lbm-twftw asg-ldti mbu-seed eka-list wlo-wbt bsp-pbt sav-wbt yer-list yom-biblica ada-biblica ena-pbt lga-ibm msc-pbt lth-wbt mfo-seed aab-twftw bdv-twftw dif-reuther dne-twftw hlb-twftw juy-twftw kff-twftw lyn-twftw mgv-twftw mpa-twftw mwe-pbt nlx-twftw nww-twftw poy-pbt sby-twftw utr-itdal xnj-twftw yao-twftw ztp-wbt dso-twftw tvn-twftw unx-twftw yns-seed bhi-twftw ikz-wbt lag-wbt tyx-wbt ydd-afii bhu-twftw hwo-seed slk-biblica bfz-tlf asj-wbt cug-wbt ncr-wbt bkw-wbt bwo-twftw ghn-seed iyx-wbt zin-wbt dnv-twftw ldb-wbt rki-twftw bhd-tlf zak-wbt vaa-twftw sbs-d43 mni-twftw dao-twftw tgj-twftw bgc-tlf alw-twftw tvt-twftw sch-twftw bgg-twftw bht-tlf csy-sbt taw-pbt lug-biblica nya-biblica ckb-biblica hne-biblica ibo-biblica luo-biblica nde-biblica sna-biblica epo-londona haw-1868 ton-west kik-biblica hil-biblica gaz-biblica ewe-biblica hat-smith gax-twftw msy-pbt mdy-twftw isl-biblica ekk-biblica quc-pbt nag-bcs rhg-twftw yaf-seed nkn-twftw row-ubb kxv-twftw mgh-twftw kdc-pbt rmy-pioneers rmn-twftw zaj-pbt kfc-twftw lin-biblica mkw-wbt dwr-twftw gmv-twftw mfx-twftw oyd-twftw jnj-twftw plj-seed mfm-seed gyz-seed gqa-seed mgj-seed sur-seed rei-twftw glw-list bou-twftw idc-seed ulk-1902 stw-wbt nce-wbt six-pbt ymp-seed jum-pbt puu-seed xsn-list rup-twftw hav-seed bvw-seed wro-1943 wja-seed gdf-seed bwc-twftw mzq-seed aqk-list khj-list pdo-seed njd-twftw abc-wbt bla-1890 bea-1886 bpx-twftw cfm-twftw pll-twftw anh-pbt kqa-pbt buj-twftw pub-twftw omb-pbt dji-wbt mey-pbt yij-wbt tsw-ldti kdl-ldti bswl-twftw krh-itdal hrv-biblica gof-twftw ceb-biblica cek-2019 ron-1924 vie-biblica".split(" "))
  LEAKS[id] = LEAKS[id] ? new RegExp(`${LEAKS[id].source}|=`, LEAKS[id].flags) : /=/;
for (const [id, re] of Object.entries(LEAKS)) {
  const bad: string[] = [];
  for (const book of await readdir(path.join(TEXTS, id), { withFileTypes: true })) {
    if (!book.isDirectory()) continue;
    for (const file of await readdir(path.join(TEXTS, id, book.name))) {
      const chapter = JSON.parse(await readFile(path.join(TEXTS, id, book.name, file), "utf8")) as { verses: { v: string; t: string }[] };
      for (const x of chapter.verses) if (re.test(x.t)) bad.push(`${book.name} ${file.replace(".json", "")}:${x.v}`);
    }
  }
  check(`${id} has no source debris`, bad.length === 0, bad.slice(0, 5).join(", "));
}

// The BSB leaves these 16 verses out; with the total, this also catches a verse lost anywhere else.
const BSB_GAPS = (
  "mat 17:21,mat 18:11,mat 23:14,mrk 7:16,mrk 9:44,mrk 9:46,mrk 11:26,mrk 15:28," +
  "luk 17:36,luk 23:17,jhn 5:4,act 8:37,act 15:34,act 24:7,act 28:29,rom 16:24"
).split(",");
const bsb = new Set<string>();
let bsbTotal = 0;
for (const book of await readdir(path.join(TEXTS, "bsb"), { withFileTypes: true })) {
  if (!book.isDirectory()) continue;
  for (const file of await readdir(path.join(TEXTS, "bsb", book.name))) {
    const chapter = JSON.parse(await readFile(path.join(TEXTS, "bsb", book.name, file), "utf8")) as { verses: { v: string; t: string }[] };
    for (const x of chapter.verses) {
      bsb.add(`${book.name} ${file.replace(".json", "")}:${x.v}`);
      bsbTotal++;
    }
  }
}
for (const ref of BSB_GAPS) check(`bsb ${ref} is a gap`, !bsb.has(ref));
check("bsb has 31,086 verses", bsbTotal === 31086 && bsb.size === 31086, `(${bsbTotal})`);

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);

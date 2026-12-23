/**
 * The Huainanzi 淮南子 (compiled under Liu An, presented 139 BCE), all 21 chapters, roadmap row AT:
 *   huainanzi-zh  the Chinese text from zh.wikisource.org (淮南子/<chapter>). The work is public domain; the
 *                 Wikisource transcription is CC BY-SA 4.0, so credit it and share our changed copy the same way.
 *                 The pages name no base edition. The notes of Gao You (高誘) are not in the text.
 *   ai-hnz        an AI translation (Claude) from that Chinese, made for this site. Terms and style:
 *                 docs/huainanzi-glossary.md.
 *
 * Our changes to the Chinese: verse divisions (BREAKS), a few corrections (FIXES), inserted or composite characters
 * written plainly, and editorial headings, notes and links left out.
 *
 * Sources: data/raw/huainanzi/01.wiki ... 21.wiki (action=raw, saved by fetch.py; gitignored) and
 * data/ai-translations/huainanzi/<chapter>.txt, one "<verse><TAB>text" line per Chinese verse, then an optional
 * "## Notes" section that is not imported. A chapter with no file gets a note instead. Nothing is rewritten unless
 * every source reads cleanly, and an already imported translation is never replaced by an empty chapter.
 *
 * Verse = one paragraph of the Wikisource page. Where that is very long (four chapters are a single block there),
 * it is divided for this site at the openings listed in BREAKS, so verses stay near 500 characters or less (our own
 * division by sense, not a traditional numbering).
 *
 *   npx tsx scripts/import-huainanzi.ts
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { numbered, resetVersion, ROOT, writeChapter } from "./lib/world";

const RAW = path.join(ROOT, "data", "raw", "huainanzi");
const AI = path.join(ROOT, "data", "ai-translations", "huainanzi");

/** [Chinese title, English title] of chapters 1-21. */
const TITLES: [string, string][] = [
  ["原道訓", "The Way at the Source"],
  ["俶真訓", "When the Genuine First Stirred"],
  ["天文訓", "The Design of the Sky"],
  ["墜形訓", "The Shape of the Land"],
  ["時則訓", "What Each Season Requires"],
  ["覽冥訓", "Looking into Hidden Things"],
  ["精神訓", "The Living Spirit Within"],
  ["本經訓", "The Root and the Warp"],
  ["主術訓", "How a Ruler Governs"],
  ["繆稱訓", "Weighing Words and Names"],
  ["齊俗訓", "All Customs Alike"],
  ["道應訓", "Where Events Answer to the Way"],
  ["氾論訓", "Talk Ranging Widely"],
  ["詮言訓", "Words That Explain"],
  ["兵略訓", "The Strategy of War"],
  ["說山訓", "Sayings Piled like Mountains"],
  ["說林訓", "Sayings Thick as a Forest"],
  ["人間訓", "Living among People"],
  ["脩務訓", "Why Work Is Needed"],
  ["泰族訓", "Everything Gathered Together"],
  ["要略", "The Main Points in Brief"],
];

/** Where the source's long paragraphs are cut: each string opens a new verse. */
const BREAKS: Record<number, string[]> = {
  1: ["昔者馮夷、大丙之御也", "九疑之南", "所謂其事強者", "是故有生於無"],
  3: ["日冬至則水從之", "加十五日指午則陽氣極", "凡十二律，黃鐘為宮"],
  4: ["平土之人", "木勝土，土勝水", "昆侖、華丘在其東南方", "江出岷山"],
  5: ["是月也，生氣方盛", "是月也，霜始降", "是月也，工師效功", "是月也，農有不收藏", "規之為度也"],
  7: ["夫天地之道，至紘以大", "夫孔竅者", "夫造化者既以我為坯矣", "所謂真人者也", "是故死生亦大矣", "是故其寢不夢"],
  8: ["天地之合和，陰陽之陶化", "逮至衰世，人眾財寡", "故至人之治也", "昔容成氏之時", "晚世之時，帝有桀", "帝者體陰陽則侵", "高築城郭", "煎熬焚炙", "是故古者明堂之制", "凡人之性，心和欲得", "末世之政", "晚世風流俗敗"],
  9: ["君人之道，其猶零星", "亂國則不然。有眾", "今夫禦者，馬體調于車", "是故有術則制人", "喜怒形於心者", "是故君人者，無為而有守也", "攝權勢之柄，其于化民", "孔丘、墨翟，修先聖之術", "夫防民之所害", "夫民之為生也", "故先王之政，四海之雲至", "文王、周公觀得失", "凡將設行立趣", "士處卑隱"],
  10: ["故至德者，言同略", "中行繆伯手搏虎", "故君子見始", "老子學商容", "鵲巢知風之所起"],
  11: [
    "夫禮者，所以別尊卑", "古者，民童蒙不知東西", "夫蝦蟆為鶉", "昔太公望、周公旦", "子路撜溺而受牛謝", "廣廈闊屋",
    "夫明鏡便於照形", "故老子曰「不上賢」者", "是故鄰國相望", "原人之性", "夫乘舟而惑者", "夫縱欲而失性", "夫載哀者聞歌聲而泣",
    "且喜怒哀樂", "故公西華之養親也", "故魯國服儒者之禮", "夫三年之喪", "古者，非不知繁升降", "義者，循理而行宜也",
    "有虞氏之祀", "所謂明者", "世之明事者", "故當舜之時", "夫一儀不可以百發", "是故世異則事變", "今夫王喬、赤誦子", "樸至大者無形狀",
    "夫稟道以通物者", "屠牛吐一朝解九牛", "天下是非無所定", "老子曰：「治大國若烹小鮮。」", "故賓有見人於宓子者",
    "故通於道者，如車軸", "治世之體易守也", "夫先知遠見", "故國治可與愚守也", "亂世之法",
    "趨舍禮俗，猶室宅之居也", "昔武王執戈秉鉞", "顏闔，魯君欲相之", "王子比干非不知", "故所趨各異", "治國之道，上無苛令",
    "故神農之法曰", "衰世之俗，以其知巧詐偽", "夫乘奇技、偽邪施者", "夫敗軍之卒", "夫民有餘即讓",
  ],
  12: ["昔堯之佐九人"],
  13: [
    "古者民澤處復穴", "古之制，婚禮不稱主人", "故五帝異道而德覆天下", "治國有常，而利民為本", "百川異源", "周公事文王也",
    "故聖人所由曰道", "古者人醇工龐", "古之兵，弓劍而已矣", "夫聖人作法而萬物制焉", "今儒墨者稱三代", "天地之氣，莫大於和",
    "昔者，齊簡公", "今不知道者", "今夫盲者行於道", "夫弦歌鼓舞以為樂", "禹之時，以五音聽治", "秦之時", "逮至高皇帝",
    "逮至暴亂已勝", "國之所以存者", "今謂彊者勝", "故亂國之君", "武王克殷", "昔者，周書有言曰", "是故聖人論事之局曲直",
    "故禮者，實之華而偽之文也", "猩猩知往而不知來", "使天下荒亂", "故事有可行而不可言者", "河上之丘冢", "昔者曹子為魯將兵",
    "今人君論其臣也", "夫堯、舜、湯、武，世主之隆也", "夫百里奚之飯牛", "夫物之相類者", "故論人之道", "古之善賞者",
    "齊威王設大鼎", "秦穆公出遊而車敗", "齊桓公將欲征伐", "天下莫易於為善", "夫今陳卒設兵", "事或欲之，適足以失之",
    "是故聖人審動靜之變", "夫醉者，俛入城門", "夫雌雄相接", "天下之怪物，聖人之所獨見", "裘不可以藏者",
    "今世之祭井灶", "故炎帝於火", "北楚有任俠者", "今夫僦載者", "夫鴟目大而視不若鼠",
  ],
  15: ["故得道之兵", "招義而責之", "昔者楚人地", "二世皇帝", "是故扶義而動", "是故兵未交接"],
  16: [
    "人不小學", "清之為明", "人無言而神", "聖人終身言治", "越人學遠射", "天下莫相憎於膠漆", "蘭生幽谷", "陳成子恒之劫子淵捷也",
    "人有嫁其子而教之曰", "良醫者，常治無病之病", "君子之於善也", "聖人不先風吹", "執彈而招鳥", "山有猛獸", "今夫闇飲者",
    "申徒狄負石", "六畜生多耳目者", "千年之松", "被甲者，非為十步之內也", "上求材", "范氏之敗", "先針而後縷", "水濁而魚噞",
    "巧者善度", "矢之於十步", "壞塘以取龜", "寧百刺以針", "東家母死", "謂學不暇者", "聖人無止", "江出岷山", "寒不能生寒",
    "聖人用物", "楚王有白蝯", "人有昆弟相分者", "季孫氏劫公家", "眾議成林", "信有非禮而失禮", "有鳥將來", "得萬人之兵",
    "撰良馬者", "狂者東走", "明月之珠出於蛖蜄", "欲學歌謳者", "堯有遺道", "春貸秋賦", "有相馬而失馬者", "病者寢席",
    "天下無粹白狐", "孕婦見兔", "故決指而身死", "嘗一臠肉", "鼎錯日用", "先裸而浴則可", "烹牛以饗其里", "寇難至", "治國者若鎒田",
  ],
  17: [
    "曹氏之裂布", "鳥飛反鄉", "月照天下", "怒出於不怒", "譬若黃鐘之比宮", "日出暘谷", "水火相憎", "昌羊去蚤虱",
    "狡兔得而獵犬烹", "鬻棺者欲民之疾病也", "知己者不可誘以物", "聖人之於道", "金勝木者", "芻狗能立而不能行", "冬有雷電",
    "牛蹄彘顱", "舌之與齒", "晉以垂棘之璧", "與死者同病", "使景曲者", "佳人不同體", "出林者不得直道", "嘗一臠肉而知一鑊之味",
    "畫者謹毛而失貌", "王子慶忌", "行一棋不足以見智", "漁者走淵", "戰兵死之鬼", "飢馬在廄", "日月不並出", "人不見龍之飛",
    "湯沐具而蟣虱相弔", "蠶食而不飲", "槁竹有火", "握火提人", "大勇小勇", "釣者靜之", "小國不鬥於大國之間", "日月欲明",
    "龜紐之璽", "蒙塵而眯", "轂立，三十輻", "橘柚有鄉", "蘇秦步", "旳旳者獲", "海不受流胔", "君子有酒", "君子之居民上",
    "清醠之美", "石生而堅", "汙準而粉其顙", "使人無度河", "象肉之味", "病熱而強之餐", "一家失熛", "一目之羅", "鶴壽千歲",
    "心所說", "質的張而弓矢集", "以水和水不可食", "行者思於道", "食其食者不毀其器", "臨河而羨魚", "易道良馬", "聖人處於陰",
    "寅丘無壑", "負子而登牆", "有榮華者必有憔悴", "聖人之處亂世", "舟覆乃見善游", "逐鹿者不顧兔", "陶人棄索", "山生金",
    "凡用人之道", "楊子見逵路而哭之", "鳥不干防者", "以詐應詐", "聖人者，隨時而舉事", "徵羽之操", "晉陽處父伐楚", "尾生之信",
  ],
    18: [
    "今人待冠而飾首", "或無功而先舉", "智伯率韓、魏二國伐趙", "或有罪而可賞也", "賢主不苟得", "聖人之思修", "非其事者勿仞也", "或譽人而適足以敗之",
    "何謂毀人而反利之", "或貪生而反死",
    "聖人敬小慎微", "諸御鞅復於簡公", "魯季氏與郈氏鬥雞", "人皆務於救患之備", "晉公子重耳過曹", "患禍之所由來者",
    "太宰子朱侍飯", "夫鴻鵠之未孚於卵也", "人或問孔子曰", "秦牛缺徑於山中", "事或為之，適足以敗之", "或爭利而反強之",
    "智者離路而得道", "或明禮義、推道體而不行", "仁者，百姓之所慕也", "昔徐偃王好行仁義", "申菽、杜茞", "夫戟者，所以攻城也",
    "知天之所為", "得道之士，外化而內不化", "趙宣孟活飢人", "田子方見老馬", "齊莊公出獵", "湯教祝網者", "孫叔敖決期思之水",
    "聖人之舉事，不加憂焉", "夫勸人而弗能使也", "魯哀公為室而大", "夫臨河而釣", "物類之相摩", "諺曰：「鳶墮腐鼠",
    "何謂非類而是", "何謂若然而不然", "何謂不然而若然者", "夫事之所以難知者",
  ],  19: ["堯立孝慈仁愛", "聖人之從事也", "段干木辭祿而處家", "君子有能精搖摩監", "吳與楚戰", "申包胥竭筋力"],
  20: ["夫物有以自然", "民無廉恥", "凡人之所以生者", "夫觀六藝之廣崇"],

};

/** Corrections to the Wikisource text (each must be found). */
const FIXES: Record<number, [string, string][]> = {
  1: [
    ["好憎生焉。憎成形", "好憎生焉。好憎成形"], // dropped 好; Project Gutenberg #24059 has it
    ["短綣不恊", "短綣不絝"], // the received reading ("no trousers"); #24059 lacks the character, so it can't confirm
  ],
  2: [
    ["绗木", "勃木"], // 绗 is a conversion slip
    ["鶫劲", "蚊虻"], // "mosquitoes and gadflies", garbled
    ["蚊劲", "蚊虻"], // the same words, half garbled
  ],
  3: [["日行十二分度之，", "日行十二分度之一，"]], // the fraction's last 一 is missing (also in #24059)
  5: [
    ["左丢", "左个"], // side-chamber of the Mingtang, garbled throughout the chapter
    ["右丢", "右个"],
    ["大鹑客", "大搜客"], // "search for strangers"; #24059 has 大搜客 in the parallel in chapter 3
    ["骝月", "暢月"], // the month's name, as in the Yueling
  ],
  10: [["よ怛", "憯怛"]], // a Japanese kana in place of 憯
  11: [
    ["國不亡怴A未必無禮也", "國不亡者，未必無禮也"], // garbled; from #24059
    ["獸窮則\uf0ef", "獸窮則觸"], // a private-use placeholder for 𧢻 ("gores"); written 觸, its common form (other editions have 觸), since older fonts lack 𧢻
  ],
  17: [["?駁不入牲", "□駁不入牲"]], // an unreadable character
};

/** Wikisource page → paragraphs: no templates, links, conversion marks, headings or repeated chapter headings. */
function paragraphs(wiki: string) {
  const a = wiki.indexOf("<onlyinclude>");
  const b = wiki.indexOf("</onlyinclude>");
  if (a < 0 || b < 0) throw new Error("no <onlyinclude> block");
  return wiki
    .slice(a + "<onlyinclude>".length, b)
    .replace(/^>\[\[[^\]]*回目录\]\]$/m, "") // a stray "back to contents" link (chapter 5)
    .replace(/\{\{另\|([^|{}]*)\|[^{}]*\}\}/g, "$1") // variant reading: keep the one in the text
    .replace(/日\[爲\]/g, "日爲") // chapter 3: a restored character, written plainly
    .replace(/<月曷>/g, "⿰月曷") // chapter 7: a character described by its parts
    .replace(/\{\{(\*\|[^{}]*|PD-old)\}\}/g, "") // inline notes, licence tag
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/-\{([^{}]*)\}-/g, "$1") // "don't convert this character" marks
    .split("\n")
    .map((l) => l.replace(/^[\s　]+|[\s　]+$/g, ""))
    .filter((l) => l && !l.startsWith("=") && !/^卷[一二三四五六七八九十]+　/.test(l));
}

/** Cut the chapter's paragraphs before each listed opening (each must occur, in order). */
function divide(paras: string[], openings: string[]) {
  const out: string[] = [];
  let k = 0;
  for (let p of paras) {
    for (let at = p.indexOf(openings[k] ?? "\0"); at >= 0; at = p.indexOf(openings[k] ?? "\0")) {
      if (at > 0) out.push(p.slice(0, at));
      p = p.slice(at);
      k++;
    }
    out.push(p);
  }
  if (k < openings.length) throw new Error(`break not found: ${openings[k]}`);
  return out;
}

/** A translation file → its verses, numbered 1…n; null if the chapter has no file yet. */
async function english(n: number) {
  const src = await readFile(path.join(AI, `${n}.txt`), "utf8").catch((e: NodeJS.ErrnoException) => {
    if (e.code === "ENOENT") return null;
    throw e;
  });
  if (src === null) return null;
  const lines = src.split(/^## Notes\s*$/m)[0].split(/\r?\n/).filter((l) => l.trim());
  return lines.map((l, i) => {
    const m = /^(\d+)\t(.+)$/.exec(l);
    if (!m || Number(m[1]) !== i + 1) throw new Error(`chapter ${n}: expected verse ${i + 1}, got "${l.slice(0, 40)}"`);
    return m[2].trim();
  });
}

/** Read and check one chapter's sources. */
async function read(n: number) {
  let zh = paragraphs(await readFile(path.join(RAW, `${String(n).padStart(2, "0")}.wiki`), "utf8"));
  for (const [from, to] of FIXES[n] ?? []) {
    if (!zh.some((t) => t.includes(from))) throw new Error(`chapter ${n}: fix not found: ${from}`);
    zh = zh.map((t) => t.replaceAll(from, to));
  }
  if (BREAKS[n]) zh = divide(zh, BREAKS[n]);
  for (const t of zh) if (/[{}[\]<>|=A-Za-z]|-\{/.test(t)) throw new Error(`chapter ${n}: markup left: ${t.slice(0, 40)}`);
  const en = await english(n);
  if (en && en.length !== zh.length) throw new Error(`chapter ${n}: ${en.length} English verses, ${zh.length} Chinese`);
  if (!en) {
    const old = await readFile(path.join(ROOT, "data", "texts", "huainanzi", "ai-hnz", "huainanzi", `${n}.json`), "utf8").catch(() => null);
    if (old && JSON.parse(old).verses.length) throw new Error(`chapter ${n}: translation imported before but ${n}.txt is missing`);
  }
  return { zh, en: en ?? [] };
}

async function main() {
  const chapters = [];
  for (let n = 1; n <= TITLES.length; n++) chapters.push(await read(n)); // all sources first, then write
  await resetVersion("huainanzi", "huainanzi-zh");
  await resetVersion("huainanzi", "ai-hnz");
  let zhTotal = 0;
  let enTotal = 0;
  let done = 0;
  for (const [i, { zh, en }] of chapters.entries()) {
    const n = i + 1;
    const [zhTitle, enTitle] = TITLES[i];
    await writeChapter("huainanzi", "huainanzi-zh", "huainanzi", n, numbered(zh), undefined, zhTitle);
    await writeChapter("huainanzi", "ai-hnz", "huainanzi", n, numbered(en), en.length ? undefined : "This chapter is not translated yet; the Chinese is complete.", enTitle);
    zhTotal += zh.length;
    enTotal += en.length;
    if (en.length) done++;
    console.log(`${String(n).padStart(2)} ${zhTitle}  zh ${zh.length}  chars ${zh.join("").length}  longest ${Math.max(...zh.map((t) => t.length))}  en ${en.length}`);
  }
  console.log(`Chinese: 21 chapters, ${zhTotal} verses. English: ${done} chapters, ${enTotal} verses.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

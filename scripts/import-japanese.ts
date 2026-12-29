/**
 * The original beside Chamberlain's Kojiki, from Chinese Wikisource (written in Chinese characters; the work is
 * public domain, the transcription CC BY-SA 4.0).
 *
 *   kojiki/kojiki-kanbun   古事記, the Shinpukuji line of text. One cell per Chamberlain section (180):
 *                          the text is cut where each section begins (KOJIKI below). Yasumaro's own
 *                          small notes are kept in （）; the wiki's footnotes and his preface are not.
 *
 * The Nihon Shoki from the same wiki is held back (docs/multilingual-plan.md, step 13).
 *
 * Run: npx tsx scripts/import-japanese.ts
 */
import { readFile, mkdir, writeFile, access } from "node:fs/promises";
import path from "node:path";
import { ROOT, resetVersion, writeChapter, type Verse } from "./lib/world";

const RAW = path.join(ROOT, "data", "raw", "japanese");

export async function wikitext(title: string, file: string): Promise<string> {
  const f = path.join(RAW, file);
  if (await access(f).then(() => true, () => false)) return readFile(f, "utf8");
  const url = "https://zh.wikisource.org/w/api.php?" + new URLSearchParams({ action: "query", prop: "revisions", rvprop: "content", rvslots: "main", format: "json", formatversion: "2", redirects: "1", titles: title });
  for (let i = 0; i < 6; i++) {
    await new Promise((r) => setTimeout(r, i ? 40_000 : 3000));
    const res = await fetch(url, { headers: { "user-agent": "VersesAcross-import/1.0 (https://versesacross.com)" } });
    if (res.status === 429) continue;
    if (!res.ok) throw new Error(`${title}: ${res.status}`);
    const page = ((await res.json()) as { query: { pages: { missing?: boolean; revisions: { slots: { main: { content: string } } }[] }[] } }).query.pages[0];
    if (page.missing) throw new Error(`missing page ${title}`);
    const text = page.revisions[0].slots.main.content;
    await mkdir(RAW, { recursive: true });
    await writeFile(f, text);
    return text;
  }
  throw new Error(`${title}: rate limited`);
}

/** Wiki markup → the text itself; the source's own small notes become （…）. */
export function plain(src: string): string {
  let s = src.replace(/<ref[^>]*\/>/g, "").replace(/<ref[\s\S]*?<\/ref>/g, "");
  // <sub> marks small print. Where it is the wiki editor's collation against a modern edition, drop it.
  s = s.replace(/<sub>([\s\S]*?)(<\/sub>|(?=\}\}))/g, (_, t: string) => (/小學館|校[本刪補改注訂]|本校/.test(t) ? "" : t));
  s = s.replace(/<\/?sub>/g, "").replace(/-\{([^{}]*)\}-/g, "$1"); // script-conversion marks, before the templates they sit in
  for (let prev = ""; prev !== s; ) {
    prev = s;
    s = s
      .replace(/\{\{(?:Ruby|ul|僻字|right|!)\|([^|{}]*)(?:\|[^{}]*)?\}\}/g, "$1")
      .replace(/\{\{另2?\|([^|{}]*)(?:\|[^{}]*)?\}\}/g, "$1")
      .replace(/\{\{TimeMark\|[^|{}]*\|([^{}]*)\}\}/g, "$1")
      .replace(/\{\{\*\|([^{}]*)\}\}/g, (_, t: string) => (t.trim() ? `（${t.replace(/[〈〉]/g, "").trim()}）` : ""));
  }
  return s.replace(/<\/?(blockquote|poem)>/g, "").replace(/<br\s*\/?>/g, "\n").replace(/（）/g, "");
}

export const lines = (s: string) => s.split("\n").map((l) => l.replace(/^[:*\s　]+/, "").trim()).filter(Boolean);
export function assertClean(t: string, where: string) {
  const bad = /\{\{|\}\}|\[\[|\]\]|<|>|\||==|-\{/.exec(t);
  if (bad) throw new Error(`${where}: markup left: ${t.slice(Math.max(0, bad.index - 30), bad.index + 30)}`);
}

// ---------------------------------------------------------------------------------------------- Kojiki

/** How each of Chamberlain's sections 1–180 begins in the original (punctuation and small notes ignored). */
const KOJIKI: string[] = `
天地初發之時
次成神名國之常立神
於是天神諸命以
於其嶋天降坐
於是二柱神議云
既生國竟
因生此子
於是伊邪那岐命拔所御佩
於是欲相見其妹
是以伊邪那伎大神詔
此時伊邪那伎命大歡喜
故各隨依賜之命
故於是速須佐之男命言
於是天照大御神告速須佐之男命
爾速須佐之男命白于天照大御神
故於是天照大御神見畏
於是八百萬神共議
故所避追而
故是以其速須佐之男命
其櫛名田比賣以
故此大國主神之兄弟
於是八上比賣答
可參向須佐能男命
此八千矛神
又其神之適后
故此大國主神娶坐胸形
故大國主神坐出雲之御大之御前
於是大國主神愁而
故其大年神
天照大御神之命以豐葦原之千秋
是以高御產巢日神
於是天照大御神詔之亦遣曷神
爾天照大御神高木神之命以詔太子
故爾詔天津日子番能邇邇藝命
故爾詔天宇受賣命
故其猿田毘古神坐阿耶訶時
於是天津日高日子番能邇邇藝能命於笠紗御前
故後木花之佐久夜毘賣
故火照命者
於是其弟泣患
是以備如海神之教言
於是海神之女豐玉毘賣命自參出
是天津日高日子波限建鵜
神倭伊波禮毘古命
故神倭伊波禮毘古命從其地
於是亦高木大神之命以
故爾於宇陀
自其地幸行到忍坂
然後將擊登美毘古
故爾邇藝速日命
故坐日向時
故天皇崩後
故其日子八井命者
神沼河耳命者治天下
神沼河耳命坐葛城
師木津日子玉手見命坐
大倭日子鉏友命坐
御真津日子訶惠志泥命坐
大倭帶日子國押人命坐
大倭根子日子賦斗邇命坐
大倭根子日子國玖琉命坐
若倭根子日子大毘毘命坐
御真木入日子印惠命坐
此天皇之御世疫病多起
此謂意富多多泥古
又此之御世大毘古命
故大毘古命者
天皇御歳
伊久米伊理毘古伊佐知命
此天皇以沙本毘賣為后
此時其后
故率遊其御子
又隨其后之白
又天皇以三宅連
此天皇御年
大帶日子淤斯呂和氣天皇
於是天皇聞看定三野
此之御世
天皇詔小碓命
於是天皇惶其御子
即入坐出雲國
爾天皇亦頻詔倭建命
故到尾張國
自其入幸渡走水海
自其入幸悉言向
即自其國越出甲斐
自其國越科野國
於是詔茲山神者
自其處發到當藝野
於是坐倭后等
凡此倭建命平國
此倭建命娶伊玖米天皇之女
此大帶日子天皇之御年
若帶日子天皇
帶中日子天皇
其大后息長帶日賣命者
爾驚懼而坐殯宮
故其御船之波瀾
亦到坐筑紫末羅縣
於是息長帶日賣命於倭還上
故建内宿禰命率其太子
於是還上坐時
凡帶中津日子天皇之御年
品陀和氣命坐
於是天皇問大山守命
一時天皇越幸近淡海國
天皇聞看日向國
又吉野之國主等
此之御世定賜海部
亦百濟國主照古王
又秦造之祖
故天皇崩之後
於是大雀命與宇遲能和紀郎子
又昔有新羅國主之子
即留其國
故茲神之女
又此品陀天皇之御子
凡此品陀天皇御年
大雀命坐難波
此天皇之御世
於是天皇登高山
其大后石之日賣命
自此後時大后
天皇聞看其大后自山代上幸
天皇戀八田若郎女
亦天皇以其弟速總別王
其將軍山部大楯連
亦一時天皇為將豐樂
此之御世免寸河
此天皇御年
伊邪本和氣命坐
本坐難波宮之時
於是其伊呂弟水齒別命
天皇於是以阿知直
天皇之御年
水齒別命
男淺津間若子宿禰命坐
天皇初為將所知
於是天皇愁天下氏氏名名
天皇御年
天皇崩之後
是以百官及天下人等
故其輕太子者
穴穗御子坐
自此以後天皇
爾大長谷王
亦興軍圍
自茲以後
於是市邊王之王子等
大長谷若建命坐
故為白髮太子之御名代
初大后坐日下之時
即幸行其若日下部王
亦一時天皇遊行
天皇幸行吉野宮
即幸阿岐豆野
又一時天皇登幸葛城
又一時天皇登幸葛城
又天皇婚丸邇
又天皇坐長谷之百枝槻下
是豐樂之日
天皇御年
白髮大倭根子命坐
爾山部連小楯
故將治天下之間
於是二柱王子等
袁祁之石巢別命
初天皇逢難逃時
天皇深怨殺其父王
故天皇崩
意祁命坐石上
小長谷若雀命坐
袁本杼命坐
廣國押建金日命坐
建小廣國押楯命坐
天國押波流岐廣庭天皇坐
沼名倉太玉敷命坐
橘豐日命坐
長谷部若雀天皇
豐御食炊屋比賣命
`.trim().split("\n");

const VARIANTS: Record<string, string> = { 尒: "爾", 尓: "爾", 宫: "宮", 㽵: "庄", 亊: "事", 弖: "弖", 户: "戸", 戶: "戸", 爲: "為", 眞: "真", 晩: "晚", 兹: "茲", 玆: "茲", 𠕋: "冊", 产: "產", 産: "產", 嶋: "島", 寳: "寶", 歲: "歳", 郞: "郎", 𥝱: "", 耶: "邪", 迩: "邇", 豊: "豐", 毗: "毘", 鹈: "鵜", 穂: "穗", 巣: "巢", 撃: "擊" };
const isHan = (c: string) => /\p{Script=Han}/u.test(c);
/** The text reduced to its main-line characters, with each one's place in the full text. */
export function skeleton(t: string) {
  let s = "";
  const at: number[] = [];
  let depth = 0;
  for (let i = 0; i < t.length; ) {
    const c = String.fromCodePoint(t.codePointAt(i)!);
    if (c === "（") depth++;
    else if (c === "）") depth--;
    else if (!depth && isHan(c)) { const v = VARIANTS[c] ?? c; for (let k = 0; k < v.length; k++) at.push(i); s += v; }
    i += c.length;
  }
  return { s, at };
}

async function kojiki() {
  let text = "";
  for (const v of ["上卷", "中卷", "下卷"]) {
    let src = await wikitext(`古事記/${v}`, `kojiki-${v}.wiki`);
    if (v === "上卷") src = src.slice(src.indexOf("== 上卷 =="), src.indexOf("== 註釋 =="));
    else src = src.slice(src.indexOf("\n== "));
    text += plain(src.replace(/\{\{(PD|Textquality|Footer|footer|reflist)[^{}]*\}\}/gi, "")).replace(/^==.*==\s*$/gm, "") + "\n";
  }
  text = lines(text).join("\n");
  assertClean(text, "kojiki");
  const { s, at } = skeleton(text);
  const starts: number[] = [];
  const missing: string[] = [];
  let from = 0;
  KOJIKI.forEach((a, i) => {
    const want = skeleton(a).s;
    const p = s.indexOf(want, from);
    if (p < 0) { missing.push(`${i + 1} ${a}`); return; }
    starts[i] = at[p];
    from = p + want.length;
  });
  if (missing.length || KOJIKI.length !== 180) throw new Error(`kojiki: ${KOJIKI.length} anchors, not found:\n${missing.join("\n")}`);
  // A connective ("so", "then", "next") left dangling before a cut belongs to the section it opens.
  for (let i = 1; i < 180; i++) {
    const tail = /(?<=[。！？」』）\n])[ \n]*(?:故|爾|尒|於是|又|亦|次|此|即|其|意|（故）){1,3}$/.exec(text.slice(0, starts[i]));
    if (tail) starts[i] -= tail[0].length;
  }
  await resetVersion("kojiki", "kojiki-kanbun");
  for (let i = 0; i < 180; i++) {
    let t = text.slice(i ? starts[i] : 0, starts[i + 1] ?? text.length).trim();
    // A cut can fall just after an opening bracket or quote mark: nothing to trim unless it did.
    t = t.replace(/[「『（〔]+$/, "").trim();
    const en = (JSON.parse(await readFile(path.join(ROOT, "data", "texts", "kojiki", "chamberlain", "kojiki", `${i + 1}.json`), "utf8")) as { verses: Verse[] }).verses;
    const last = en[en.length - 1].v;
    await writeChapter("kojiki", "kojiki-kanbun", "kojiki", i + 1, [{ v: en[0].v, t, ...(last !== en[0].v ? { to: last } : {}) }]);
  }
  console.log(`kojiki/kojiki-kanbun: 180 sections, ${s.length} characters`);
}

async function main() {
  await kojiki();
}
if (process.argv[1]?.endsWith("import-japanese.ts")) main().catch((e) => { console.error(e); process.exit(1); });

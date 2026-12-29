"""
Chinese word segmentation for the Strong's tagger (scripts/realign-strongs.ts cuv-s).

    python -I scripts/segment-zh.py [cuv-s]
        ->  .cache/zh-seg/cuv-s.json   (git-ignored; re-made by this script)
        ->  scripts/zh-names.json      (committed: the names found, a plain list; read by realign-strongs.ts and
                                        scripts/test-strongs-marks.mts)

Needs jieba 0.42.1 exactly (scripts/requirements-zh.txt; checked below, since another version cuts differently).
Each verse becomes the list of its pieces in reading order, punctuation and spaces included, so the pieces joined
give the verse text back exactly (checked here):
    { "gen 1:1": ["起初", "，", "　", "神", "创造", "天地", "。"], ... }

jieba's dictionary is for modern Chinese, so:
  - its new-word guesser (HMM) is off: with it on, "地是", "渊面", "有道", "神同", "他造" came out as words (Gen 1:2,
    John 1:1-3);
  - Bible names are found first and kept whole (with HMM off, jieba cut names it doesn't know into dictionary
    pieces: Gen 23:2 基列·亚巴 = 基/列/·/亚巴). A name is a run of Chinese characters that goes with one proper-noun
    Strong's number (its lexicon entry's English begins with a capital: "Kirjath-arba.", "Hebron.") in the verses
    where that number is, and seldom elsewhere: the longest such run of the best Dice score, at least 0.5, in at
    least 2 verses (3 for a two-character name, 5 with a character such as 是 / 母 / 们 in it: RARE_IN_NAME; 是 / 母 never first or last), with no
    character that never sits in a name (的, 儿子, 王: NOT_IN_NAME); a middle dot may sit
    inside one (基列·亚巴), and the pieces of such a name are joined after jieba. Names in a single verse can't be told apart this way and may still be cut;
  - God's name stands alone: in this "Shen" edition every 神 that means God has a reverence space (U+3000) before it,
    so a piece starting with 神 right after that space is cut after 神 ("神爱世人", a dictionary entry, in John 3:16);
  - a two-character piece ending in 是 ("is") is cut before it: "光是" (Gen 1:4), "地是" (Gen 1:2); the others of that
    shape ("就是", "乃是", "不是", "只是") are grammar words either way;
  - "的话", "这话", "所说" are cut: in the CUV they are "的 + 话" (the word of), "这 + 话" (this word), "所 + 说"
    (what was said), not the modern "if" / "this remark".
"""
import json
import logging
import os
import re
import sys
from collections import Counter, defaultdict

import jieba

JIEBA_VERSION = "0.42.1"
if jieba.__version__ != JIEBA_VERSION:
    raise SystemExit(f"segment-zh: needs jieba {JIEBA_VERSION} (pip install -r scripts/requirements-zh.txt), found {jieba.__version__}")
jieba.setLogLevel(logging.ERROR)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERSION = sys.argv[1] if len(sys.argv) > 1 else "cuv-s"
TEXTS = os.path.join(ROOT, "data", "texts", "bible", VERSION)
STRONGS = os.path.join(ROOT, "data", "strongs")
OUT = os.path.join(ROOT, ".cache", "zh-seg", f"{VERSION}.json")
NAMES_OUT = os.path.join(ROOT, "scripts", "zh-names.json")

SPLIT = {"的话": ["的", "话"], "这话": ["这", "话"], "所说": ["所", "说"]}
HAN_RUN = re.compile(r"[\u3400-\u9fff·]+")
# characters that never sit inside a transliterated name: without this, a name seen in only two verses came out with
# its neighbours ("是音利的儿子", "撒拿音的橡树", "兄弟示"), since they repeat with it
NOT_IN_NAME = set("的了说叫名论掌管儿子女妇人众王族城树月年岁日把被将要必不没先知祭司第区掳到给神曾位天使至高者救早已披麻蒙灰税关上全记靠近河边主生山兄弟我你为什么都就这那和赞")
# characters that are in some names (撒母耳 Samuel, 别是巴 Beersheba, 他玛 Tamar, 亚们 Amon, 尼八 Nebat) but are mostly
# grammar or numbers: a name with one of them must be found in at least 5 verses
RARE_IN_NAME = set("是母他她们在有也又其中之所与一二三四五六七八九十百千万门何")
# of those, these sit only inside a name, never first or last (别是巴, 撒母耳; not "是罗马", "母示")
NOT_AT_EDGE = set("是母在有也又其中之与")
# Fable, Dec 29 (round 2): phrases had got in ("摩押地杀败米甸", "巴勒·哈南死", "尼斯洛庙里叩拜", "旷野里", "往大数去").
# A name is at most 5 characters (each part of a dotted name too); never has a verb of killing, defeating, bowing,
# sickness or ruin in it; never begins or ends with a grammar character (the tagger's STOP_ZH, single characters) or
# with 从 往 向 见 来 去 死 里 对 用 些 个 地 长 前, except the few grammar characters real names begin or end with (以色列, 他玛,
# 她玛, 所罗门, 何西阿, 便雅悯, 别是巴, 比拿雅, 亚们, 但), which then need 5 verses (RARE_IN_NAME).
MAX_NAME = 5
VERB_CH = set("杀败叩拜庙病痊毁坏听守攻击见去长取住回到写抬登接续答起行用刀元从")
GRAMMAR_CH = set("的了着过之所呢吗啊阿呀吧哉乎矣焉么我你他她它己尔汝吾其彼此这那谁何哪是有乃在于从自向往到对给把被将为替由按照同与和跟及以里上下并且而或但却因若如像虽就便也又都还不没未非勿莫别必要会可当该已曾个位件条些既岂连们比")
EDGE_OK = set("以他她所何便别比们但")
NOT_AT_EDGE |= (GRAMMAR_CH - EDGE_OK - set("非该阿")) | set("从往向见来去死里对用些个地长前")
RARE_IN_NAME |= EDGE_OK
# 非 / 该 / 阿 begin real names often enough to be let through like any name character (非尼哈, 非利士, 非斯都, 该隐, 该亚法,
# 阿拉法, 阿摩司)
EDGE_OK |= set("非该阿")
# read by an AI (Claude, Dec 29: every entry left after the rules above, sorted by length; no person has checked them): phrases ("提摩太写信", "约阿施登基"),
# cut-off names ("伯·耶", "巴力·免") and pieces of longer names ("撒迦利", "利士", "西番") that the rules let through
NOT_NAMES = set("""
亚希雅对尼 军长尼探雅 卫长波提乏 提摩太写信 撒哈顿接续 朋友亚杜兰 犹大伯利恒 约阿施登基 约雅斤抬头 谢常常争战 长尼布撒拉 黎巴嫩平原
亚见扫罗 亲拔示巴 作过迦密 军长非各 冥坡对面 出耶利哥 利法回答 哈达接续 土明决疑 基立溪旁 夫长押拿 巴比伦大 扫罗接续 桑拉接续 疏割起行
礼服沙龙 米利巴水 迦斐托出 迦特乐器 降旨允准 随从基纳 印度直 太监希 妻雅亿 孙亚干 总督达 摩利橡 称呼马 股水泉 能指明 训诲诗 调用休 浮海运
流离歌 雅收回 米伦水 伯起行 汲沦溪 梭溪 匪徒 旬节 髑髅 各各 宁示 示撒 达们 亚伯·米 尼·亚干 巴力·免 巴力·黑 迦特·临 伯·善 伯·夙 伯·耶
勒·哈施·罢斯 属提·拉撒 属希斯 属谢拉 撒迦利 哈西努 耶书 利士 亚实 亚基 细基 米乌 布基 亚太 美耶 耶大 西番 耶路沙 巴弗问 巴拿回 摩西录 克劳
爱雅 非斯 阿摩 大磐石 希腊话 犹太教 禁令 阿们 利亚萨 亚萨利 护卫长尼布 护卫长波提 户勒大住 原来陀 玻黑列·哈斯巴 玛黑珥·沙拉勒 单户篾 利亚伯 利亚雅 巴弗 以利亚利 耶·亚巴琳 哈·希录 随从暗利 珥·沙拉勒·哈 黑列·哈斯巴音
""".split())


def name_ok(x: str) -> bool:
    parts = x.split("·")
    return (
        all(0 < len(p) <= MAX_NAME for p in parts)
        and not VERB_CH.intersection(x)
        and all(p[0] not in NOT_AT_EDGE and p[-1] not in NOT_AT_EDGE for p in parts)
    )


NAMES: set[str] = set()


def merge_names(pieces: list[str]) -> list[str]:
    """Join pieces that together spell a name (jieba always cuts at "·": 基列 / · / 亚巴 -> 基列·亚巴)."""
    out: list[str] = []
    i = 0
    while i < len(pieces):
        for j in range(min(len(pieces), i + 7), i + 1, -1):
            if "".join(pieces[i:j]) in NAMES:
                out.append("".join(pieces[i:j]))
                i = j
                break
        else:
            out.append(pieces[i])
            i += 1
    return out


def cut(text: str) -> list[str]:
    return merge_names(cut1(text))


# A pronoun, demonstrative, 的, 在 or 被 glued to a word ("他杀", "我家", "那国", "的士", "在世界上") is cut off it, but for
# names (他施, 她玛) and these words
GLUE_CH = set("我你他她它咱这那的在被")
GLUE_KEEP = set("的确 他人 我们 你们 他们 她们 它们 咱们 这些 那些 这里 那里 这样 那样 这个 那个 这么 那么 这般 在于".split())


def cut1(text: str) -> list[str]:
    out: list[str] = []
    pos = 0
    for w in jieba.cut(text, HMM=False):
        pos += len(w)
        if len(w) > 1 and w[0] in GLUE_CH and w not in GLUE_KEEP and w not in NAMES:
            # cut it off and read the rest of the verse again from there (在外 / 邦人 -> 在 / 外邦人, Rom 2:24)
            out.append(w[0])
            out.extend(cut1(text[pos - len(w) + 1 :]))
            return out
        elif len(w) > 1 and w[0] == "神" and out and out[-1] == "\u3000":
            out.append("神")
            out.extend(cut1(w[1:]))
        elif len(w) == 2 and w[1] == "是":
            out.extend([w[0], "是"])
        elif w in SPLIT:
            out.extend(SPLIT[w])
        else:
            out.append(w)
    return out


def read_verses() -> dict[str, str]:
    verses: dict[str, str] = {}
    for book in sorted(os.listdir(TEXTS)):
        bdir = os.path.join(TEXTS, book)
        if not os.path.isdir(bdir):
            continue
        for f in sorted(os.listdir(bdir)):
            if not (f.endswith(".json") and f[0].isdigit()):
                continue
            with open(os.path.join(bdir, f), encoding="utf8") as fh:
                c = json.load(fh)
            for v in c["verses"]:
                if v.get("cont") or not v.get("t"):
                    continue
                verses[f"{book} {c['chapter']}:{v['v']}"] = v["t"]
    return verses


def find_names(verses: dict[str, str]) -> dict[str, str]:
    """Name string -> its Strong's number (see the module note)."""
    with open(os.path.join(ROOT, "data", "lexicon", "strongs.json"), encoding="utf8") as fh:
        lex = json.load(fh)
    proper = {n for n, e in lex.items() if re.match(r"[A-Z][a-z]", e.get("kjv") or "")}
    nums_of: dict[str, set[str]] = defaultdict(set)
    for ref in ("hebrew", "greek", "kjv"):
        for f in os.listdir(os.path.join(STRONGS, ref)):
            book = f[:-5]
            with open(os.path.join(STRONGS, ref, f), encoding="utf8") as fh:
                for key, tags in json.load(fh).items():
                    for _, *ns in tags:
                        nums_of[f"{book} {key}"].update(n for n in ns if n in proper)
    names: dict[str, str] = {}
    # round 2 counts again with the names of round 1 masked out, for the numbers still without one: 以利亚 (Elijah) sits
    # inside 以利亚撒, 以利亚敬, 以利亚实 too, so its first score was 0.48
    for _ in range(2):
        masked = {}
        for k, t in verses.items():
            for nm in sorted(names, key=lambda x: (-len(x), x)):
                if nm in t:
                    t = t.replace(nm, "|")
            masked[k] = t
        subs_of: dict[str, set[str]] = {}
        n_sub: Counter = Counter()
        for k, t in masked.items():
            s = {
                x
                for run in HAN_RUN.findall(t)
                for L in range(2, 8)
                for i in range(len(run) - L + 1)
                if (x := run[i : i + L])[0] != "·" and x[-1] != "·" and not NOT_IN_NAME.intersection(x)
            }
            subs_of[k] = s
            n_sub.update(s)
        n_num: Counter = Counter()
        co: dict[str, Counter] = defaultdict(Counter)
        named = set(names.values())
        for k in verses:
            for n in nums_of.get(k, ()):
                if n in named:
                    continue
                n_num[n] += 1
                co[n].update(subs_of[k])
        found: dict[str, str] = {}
        taken = set(names)
        for n, c in sorted(co.items()):
            ranked: list[tuple[float, int, str]] = []
            for x, both in c.items():
                # two characters are the easiest to find by chance (亚遍 = 亚该亚 + 遍 "all"): 3 verses for those
                if both < (3 if len(x) == 2 else 2) or (both < 5 and RARE_IN_NAME.intersection(x)) or not name_ok(x):
                    continue
                # the string must be mostly where its number is (one name, one number): 40% of its verses at least (路得
                # Ruth is written in 27 verses of Ruth, the Hebrew names her in 12, "she" in the rest: 0.43)
                if both < 0.4 * n_sub[x]:
                    continue
                d = 2 * both / (n_sub[x] + n_num[n])
                if d >= 0.5:
                    ranked.append((-d, -len(x), x))
            # best first; ties: the longer string, then code-point order (sets iterate in a random order per run)
            passed: list[str] = []
            ranked.sort()
            for nd, _, x in ranked:
                if passed and -nd < 0.95 * -ranked[0][0]:
                    break
                # a string read (by Claude) as not a name takes its number out (no falling back to the next best string,
                # which was a longer phrase: "兰去见大卫", "取耶路撒冷")
                if x in NOT_NAMES:
                    break
                # names that always share their verses (沙得拉 / 米煞 / 亚伯尼歌, 阿拉法 / 俄梅戛) score the same for each
                # of their numbers: a number whose best string is taken goes on to its next one, but never to a piece or
                # a stretch of the taken strings it passed
                if x in taken:
                    passed.append(x)
                    continue
                if any(x in t or t in x for t in passed):
                    continue
                found[x] = n
                taken.add(x)
                break
        for x, n in found.items():
            names.setdefault(x, n)
    # a piece of a longer word is not a name (耶路撒 of 耶路撒冷, 所罗 of 所罗门): dropped when most of its uses sit
    # inside one longer piece of the plain cut (jieba without the names)
    longer: Counter = Counter()
    pieces: Counter = Counter()
    for t in verses.values():
        pieces.update(p for p in cut1(t) if len(p) > 1)
    for x in list(names):
        inside = sum(c for p, c in pieces.items() if len(p) > len(x) and x in p)
        uses = sum(t.count(x) for t in verses.values())
        # a piece of a longer dotted name (玛黑珥·沙拉勒·哈施·罢斯 gave "珥·沙拉勒·哈", "拉勒·哈施·罢"): a dotted string with a
        # dot within two characters outside it in most of its uses (undotted names such as 毗珥 of 巴力·毗珥 stay)
        near_dot = 0
        for t in (verses.values() if "·" in x else ()):
            i = t.find(x)
            while i >= 0:
                if "·" in t[max(0, i - 2) : i] or "·" in t[i + len(x) : i + len(x) + 2]:
                    near_dot += 1
                i = t.find(x, i + 1)
        # a string across a word and the start of another name (爱雅 + 各 = "loved Jacob", Gen 25:28; Aiah is 爱雅 too):
        # dropped when another name starts or ends inside it, reaching past it, in 30% of its uses
        across = 0
        for t in verses.values():
            i = t.find(x)
            while i >= 0:
                j = i + len(x)
                for y in names:
                    if y == x:
                        continue
                    k = t.find(y, max(0, i - len(y) + 1))
                    while 0 <= k < j:
                        a0, a1 = min(i, k), max(j, k + len(y))
                        # (not when a longer name holds both: 以利亚 and 亚撒 inside 以利亚撒)
                        if ((i < k < j < k + len(y)) or (k < i < k + len(y) < j)) and not any(
                            len(z) >= a1 - a0 and t.find(z, max(0, a1 - len(z))) not in (-1,) and t.find(z, max(0, a1 - len(z))) <= a0
                            for z in names
                        ):
                            across += 1
                            break
                        k = t.find(y, k + 1)
                    else:
                        continue
                    break
                i = t.find(x, i + 1)
        if inside >= 0.5 * uses or near_dot > 0.5 * uses or across >= 0.3 * uses:
            del names[x]
    return names


# names one string gives to two people, so the counting above can't take them, but which must be known for the tagger to
# number names by their order (read by Claude, Dec 29): 西巴 = Zebah (Judges 8, Ps 83:11) and Seba (Gen 10:7, Ps 72:10)
SEED_NAMES = {"西巴": "H2078"}
# one-character names (Heth, Ai, Nun, Og, Ham, Shem, Zin, Er; read by Claude): in the list so the tagger lets them carry
# a name's number, but not given to jieba (闪 is in 闪电 "lightning", 含 in 包含), and as ordinary words (寻 "seek", 嫩
# "tender") they may still carry other numbers
ONE_CHAR_NAMES = ["赫", "艾", "嫩", "噩", "含", "闪", "寻", "珥"]


def main() -> None:
    verses = read_verses()
    names = find_names(verses)
    for x, n in SEED_NAMES.items():
        names.setdefault(x, n)
    NAMES.update(names)
    for s in names:
        jieba.add_word(s, freq=10**6)
    for x in ONE_CHAR_NAMES:
        names.setdefault(x, "")
    seg: dict[str, list[str]] = {}
    for k, t in verses.items():
        pieces = cut(t)
        if "".join(pieces) != t:
            raise SystemExit(f"segment-zh: pieces do not rebuild {k}")
        seg[k] = pieces
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf8") as fh:
        json.dump(seg, fh, ensure_ascii=False, separators=(",", ":"))
    with open(NAMES_OUT, "w", encoding="utf8", newline="\n") as fh:
        # names only: the number each was found with is a rough hint at best (pairs that always share their verses,
        # 沙得拉 / 米煞 / 亚伯尼歌, can't be told apart by counting), so it is not written; the tagger works out each
        # name's number itself, by the order names come in (realign-strongs.ts)
        fh.write("[\n" + ",\n".join(json.dumps(s, ensure_ascii=False) for s in sorted(names)) + "\n]\n")
    print(f"segment-zh: {len(seg)} verses -> {os.path.relpath(OUT, ROOT)}; {len(names)} names -> {os.path.relpath(NAMES_OUT, ROOT)} (jieba {jieba.__version__})")


if __name__ == "__main__":
    main()

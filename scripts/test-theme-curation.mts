/**
 * Theme pages: the passages each tradition shows (public/themes/*.json, built by scripts/themes/build.py + pick.py)
 * against the curation file data/themes-curation.json (Dec 23 fairness test, docs/user-tests-dec23/fairness.md).
 *
 * Fails if a shown passage is on an exclude list, voices a refuted opponent (the "opponent" patterns), or is from a
 * hidden tradition, is a penalty or a waste/impurity rule, or follows a verse that opens an opponent's speech; if a
 * pinned passage doesn't lead in the pinned order, or an "only" tradition shows anything but its pins; if a
 * tradition's first passage is an unpinned mid-sentence fragment; or if the traditions aren't A to Z
 * (no tradition first by default). Dec 28: a passage is marked "chosen" exactly when it is a pin whose why says what it
 * says (not "found by similarity"), a pin's "at" words are in its excerpt, and the big themes (creation, the flood,
 * the golden rule, the soul, afterlife, forgiveness) lead with each tradition's classic passages, each checked for the
 * words it was chosen for (CLASSICS below). The patterns are first checked on the passages that started this (planted
 * positives), so a broken regex can't pass quietly.
 *
 *   npx tsx scripts/test-theme-curation.mts
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// The English version each work's themes are read from (scripts/xref/build.py EMBED), to read the verse before
const EMBED = Object.fromEntries(
  [...readFileSync(join(import.meta.dirname, "xref", "build.py"), "utf8").split("EMBED = {")[1].split("\n}")[0].matchAll(/"([^"]+)":\s*"([^"]+)"/g)].map((m) => [m[1], m[2]]),
);
const books = new Map<string, { chapters: Record<string, { verses: { v: number | string; t?: string }[] }> } | null>();
function verseBefore(ref: string): string | undefined {
  const m = /^([^/]+)\/([^/]+)\/(\d+):(.+)$/.exec(ref);
  if (!m || !EMBED[m[1]]) return undefined;
  const key = `${m[1]}/${m[2]}`;
  if (!books.has(key)) {
    try {
      books.set(key, JSON.parse(readFileSync(join(import.meta.dirname, "..", "public", "texts", m[1], EMBED[m[1]], `${m[2]}.json`), "utf8")));
    } catch {
      books.set(key, null);
    }
  }
  const vs = books.get(key)?.chapters[m[3]]?.verses ?? [];
  const i = vs.findIndex((x) => String(x.v) === m[4]);
  return i > 0 ? (vs[i - 1].t ?? "") : undefined;
}

type Passage = { ref: string; text: string; score: number; chosen?: true; ai?: true };
type Theme = { id: string; side?: string; traditions: { id: string; name: string; passages: Passage[] }[] };
type Rule = { pin?: { ref: string; why: string; at?: string }[]; exclude?: Record<string, string>; hide?: string; only?: boolean };
type Curation = {
  patterns: Record<string, string[] | string>;
  penalty_ok_themes: string[];
  impurity_ok_themes: string[];
  exclude: Record<string, string>;
  themes: Record<string, Record<string, Rule>>;
};

const ROOT = join(import.meta.dirname, "..");
const cur = JSON.parse(readFileSync(join(ROOT, "data", "themes-curation.json"), "utf8")) as Curation;
const pat = (k: string) => (cur.patterns[k] as string[]).map((p) => new RegExp(p, "i"));
const opponent = pat("opponent");
const penalty = pat("penalty");
const impurity = pat("impurity");
const context = pat("context");
// accents and diacritics off before matching, as pick.py does (the Aqdas's "miṯẖqals" → "mithqals")
const plain = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "");
const hits = (res: RegExp[], t: string) => res.find((r) => r.test(plain(t)));
// the same test as pick.py is_fragment: a verse whose first word (after numbering, quotes, "(ll. 1-5)") is lower-case
const LEAD_JUNK = /^(?:\s|\d+[.:)]?|[ivxl]+\.|\(ll?\.[^)]*\)|\([^)]{0,12}\)|['"\u2018\u2019\u201c\u201d(\[])+/i;
const fragment = (t: string) => {
  const s = t.replace(LEAD_JUNK, "");
  return s.length > 0 && s[0] !== s[0].toUpperCase() && s[0] === s[0].toLowerCase();
};

// planted positives: the passages the fairness test found must be caught
assert.ok(hits(opponent, "(A heretic may say): Know this for certain: having or not having received food, &c. (down to) brooms"), "opponent: heretic");
assert.ok(hits(opponent, "Whether There Is Enlightenment in the Demons? Objection 1: It would seem that enlightenment is in the demons."), "opponent: Summa objection mid-verse");
assert.ok(hits(penalty, "God hath imposed a fine on every adulterer and adulteress, to be paid to the House of Justice: nine miṯẖqals of gold"), "penalty: Aqdas fine (site spelling)");
assert.ok(hits(penalty, "If a man lie with a beast, he shall surely be put to death: and ye shall slay the beast."), "penalty: death sentence");
assert.ok(hits(penalty, "that soul shall be cut off from his people"), "penalty: cut off");
assert.ok(!hits(penalty, "Yea, though He gave punishment and stripes, we ought to be thankful"), "not a penalty rule: Imitation 2.10");
assert.ok(!hits(impurity, "when they discard this corpse they go to heaven"), "not an impurity rule: SN 1.36");
assert.ok(hits(impurity, "he who touches the corpse of any man shall be unclean seven days"), "impurity: touching a corpse");
assert.ok(hits(context, "Being professors of some religion (they thought) 'We shall teach him our religion.'"), "context: the materialist's lead-in (Sutrakritanga 17:16)");
assert.ok(hits(impurity, "5. Excrements, urine, saliva, mucus, uncleanliness of the body"), "impurity: Jain waste rule");
assert.ok(fragment("from the tips of the hair on the head, within the skin's surface is (what is called) Soul"), "fragment: Sutrakritanga 17:18");
assert.ok(!fragment("(ll. 121-139) But after earth had covered this generation"), "not a fragment: Hesiod line numbers");
assert.ok(!hits(impurity, "Jesus rebuked the unclean spirit"), "unclean spirits are not an impurity rule");
assert.ok(cur.exclude["jaina/sutrakritanga/17:18"], "the materialist creed is excluded");

// a pin whose why starts so was one of the AI's own picks, kept in a review (pick.py KEPT): not marked chosen
const KEPT = "found by similarity";
let chosenShown = 0;
let aiShown = 0;
const AI_VERSIONS = new Set(
  (JSON.parse(readFileSync(join(ROOT, "data", "catalog.json"), "utf8")) as { versions: { id: string; kind?: string }[] }).versions.filter((v) => v.kind === "ai").map((v) => v.id),
);

// The big themes' classics (Dec 28, the owner's yes to hand-picking them): theme, tradition, ref, and words the shown
// excerpt must have (what it was chosen for). Each must be one of the tradition's first 3 passages, marked chosen.
const CLASSICS: [string, string, string, RegExp][] = [
  ["golden-rule", "christianity", "bible/mat/7:12", /whatever you desire for men to do to you/],
  ["golden-rule", "judaism", "talmud/shabbat/31:6", /hateful to you do not do to another/],
  ["golden-rule", "judaism", "tanakh/lev/19:18", /love thy neighbour as thyself/],
  ["golden-rule", "confucianism", "analects/analects/15:23", /What you do not want done to yourself, do not do to others/],
  ["golden-rule", "islam", "hadith/nawawi/1:13", /loves for his brother what he loves for himself/],
  ["golden-rule", "hinduism", "mahabharata/mbh13/113:2", /never do that to another which one regards as injurious/],
  ["golden-rule", "buddhism", "tipitaka/sn55/7:5", /how can I inflict it on someone else/],
  ["golden-rule", "jainism", "jaina/sutrakritanga/11:33", /as he himself would be treated/],
  ["golden-rule", "sikhism", "ggs/raag-aasaa/134:15", /As you see yourself, see others/],
  ["golden-rule", "zoroastrianism", "dadestan-i-denig/dadestan-i-denig/94:5", /not do unto another whatever is not good for its own self/],
  ["golden-rule", "bahai", "hidden-words/hw/1:29", /Ascribe not to any soul that which thou wouldst not have ascribed to thee/],
  ["golden-rule", "secular", "leviathan/leviathan/15:60", /Do not that to another, which thou wouldest not have done to thy selfe/],
  ["flood", "christianity", "bible/gen/6:17", /flood of waters/],
  ["flood", "judaism", "tanakh/gen/7:23", /Noah only was left/],
  ["flood", "islam", "quran/quran/11:42", /waves like mountains/],
  ["flood", "ancient-near-east", "gilgamesh/gilgamesh/11:2", /deluge/],
  ["flood", "ancient-near-east", "gilgamesh/gilgamesh/11:11", /Deluge/],
  ["flood", "hinduism", "mahabharata/mbh3/186:3", /build a strong massive ark/],
  ["flood", "greco-roman", "metamorphoses/metamorphoses/7:80", /Deucalion/],
  ["flood", "confucianism", "shu-king/shu-king/1:11", /waters of the inundation/],
  ["flood", "indigenous", "popol-vuh-full/popol-vuh-full/4:1", /great flood/],
  ["flood", "european", "prose-edda/gylfaginning/4:13", /drowned therein the whole race of frost giants/],
  ["creation", "christianity", "bible/gen/1:1", /In the beginning, God created the heavens and the earth/],
  ["creation", "judaism", "tanakh/gen/1:1", /IN THE beginning God created the heaven and the earth/],
  ["creation", "islam", "quran/quran/21:30", /the heavens and the earth were of one piece/],
  ["creation", "hinduism", "vedas/rv10/129:1", /was not non-existent nor existent/],
  ["creation", "taoism", "tao-te-ching/ttc/42:1", /The Tao produced One/],
  ["creation", "shinto", "kojiki/kojiki/1:1", /when the Heaven and Earth began/],
  ["creation", "indigenous", "popol-vuh-full/popol-vuh-full/2:2", /there was only the sky/],
  ["creation", "greco-roman", "hesiod/theogony/1:8", /at the first Chaos came to be/],
  ["creation", "european", "edda/poetic-edda/1:3", /when Ymir lived/],
  ["creation", "ancient-near-east", "enuma-elish/enuma-elish/4:138", /shaded the heavens/],
  ["creation", "sikhism", "ggs/raag-maaroo/47:23", /only utter darkness/],
  ["creation", "buddhism", "tipitaka/dn/27:11", /this cosmos contracts/],
  ["creation", "secular", "lucretius/dnr/1:6", /Nothing from nothing ever yet was born/],
  ["the-soul", "judaism", "tanakh/gen/2:7", /man became a living soul/],
  ["the-soul", "christianity", "bible/mat/10:28", /not able to kill the soul/],
  ["the-soul", "islam", "quran/quran/17:85", /The Spirit is by command of my Lord/],
  ["the-soul", "hinduism", "gita/gita/2:20", /He is not born, nor doth he die/],
  ["the-soul", "buddhism", "tipitaka/sn22/59:2", /form is not-self/],
  ["the-soul", "secular", "plato-dialogues/phaedo/1:325", /the soul is in the very likeness of the divine, and immortal/],
  ["the-soul", "sikhism", "ggs/raag-aasaa/95:5", /embodiment of the Divine Light/],
  ["afterlife", "christianity", "bible/jhn/11:25", /I am the resurrection and the life/],
  ["afterlife", "judaism", "tanakh/dan/12:2", /sleep in the dust of the earth shall awake/],
  ["afterlife", "islam", "quran/quran/3:185", /Every soul will taste of death/],
  ["afterlife", "hinduism", "gita/gita/2:22", /casting off worn-out garments/],
  ["afterlife", "buddhism", "dhammapada/dhp/9:126", /evildoers go to hell; the virtuous go to heaven/],
  ["afterlife", "greco-roman", "odyssey/odyssey/11:43", /king of kings among the dead/],
  ["afterlife", "zoroastrianism", "yashts/yashts/22:11", /I am thy own conscience/],
  ["afterlife", "shinto", "kojiki/kojiki/9:1", /Land of Hades/],
  ["afterlife", "european", "prose-edda/gylfaginning/8:6", /Valhal/],
  ["forgiveness", "christianity", "bible/mat/6:14", /if you forgive men their trespasses/],
  ["forgiveness", "christianity", "bible/luk/23:34", /Father, forgive them/],
  ["forgiveness", "buddhism", "dhammapada/dhp/1:5", /never is hatred laid to rest by hate/],
  ["forgiveness", "islam", "quran/quran/24:22", /Let them forgive and show indulgence/],
  ["forgiveness", "hinduism", "mahabharata/mbh3/29:3", /Forgiveness is virtue; forgiveness is sacrifice/],
  ["forgiveness", "judaism", "tanakh/mic/7:18", /pardoneth the iniquity/],
  ["forgiveness", "sikhism", "ggs/salok-kabeer-jee/9:29", /Where there is forgiveness, there is God Himself/],
  ["forgiveness", "taoism", "tao-te-ching/ttc/63:1", /recompense injury with kindness/],
  ["forgiveness", "confucianism", "analects/analects/14:36", /Recompense injury with justice/],
  ["creation", "indigenous", "navaho/navaho/1:1", /in the middle of the first world/],
];

const index = JSON.parse(readFileSync(join(ROOT, "public", "themes", "index.json"), "utf8")) as { id: string }[];
const bad: string[] = [];
for (const [id, trad, ref, words] of CLASSICS) {
  const th = JSON.parse(readFileSync(join(ROOT, "public", "themes", `${id}.json`), "utf8")) as Theme;
  const ps = th.traditions.find((t) => t.id === trad)?.passages ?? [];
  const i = ps.findIndex((p) => p.ref === ref);
  if (i < 0 || i > 2) bad.push(`classic ${id}/${trad}: ${ref} isn't among its first 3 passages (${ps.slice(0, 3).map((p) => p.ref).join(", ")})`);
  else if (!ps[i].chosen) bad.push(`classic ${id}/${trad}: ${ref} isn't marked chosen`);
  else if (!words.test(ps[i].text)) bad.push(`classic ${id}/${trad}: ${ref} doesn't show the words ${words} (${ps[i].text.slice(0, 80)})`);
}
let shown = 0;
let pinsChecked = 0;
let contextChecked = 0;
for (const { id } of index) {
  const th = JSON.parse(readFileSync(join(ROOT, "public", "themes", `${id}.json`), "utf8")) as Theme;
  const rules = cur.themes[id] ?? {};
  for (const tr of th.traditions) {
    const rule = rules[tr.id] ?? {};
    if (rule.hide) bad.push(`${id}/${tr.id}: hidden tradition is shown (${rule.hide})`);
    (rule.pin ?? []).forEach((p, i) => {
      pinsChecked++;
      if (tr.passages[i]?.ref !== p.ref) bad.push(`${id}/${tr.id}: pin ${i + 1} ${p.ref} is not passage ${i + 1} (${tr.passages[i]?.ref})`);
    });
    const pinned = new Set((rule.pin ?? []).map((x) => x.ref));
    // "chosen" exactly on the pins whose why says what they say; an "at" pin's excerpt starts at its words
    for (const p of tr.passages) {
      const pin = rule.pin?.find((x) => x.ref === p.ref);
      const want = !!pin && !pin.why.startsWith(KEPT);
      if (!!p.chosen !== want) bad.push(`${id}/${tr.id}: ${p.ref} ${want ? "should be" : "is"} marked chosen`);
      if (pin?.at && !p.text.includes(pin.at)) bad.push(`${id}/${tr.id}: ${p.ref} excerpt hasn't got its "at" words (${pin.at})`);
      if (p.chosen) chosenShown++;
      // words read from an AI translation are labelled so ("ai": the work's theme version is kind "ai" in the catalog)
      const isAi = AI_VERSIONS.has(EMBED[p.ref.split("/")[0]] ?? "");
      if (!!p.ai !== isAi) bad.push(`${id}/${tr.id}: ${p.ref} ${isAi ? "is from an AI translation but isn't" : "isn't from an AI translation but is"} marked ai`);
      if (p.ai) aiShown++;
    }
    // "only": a reviewed tradition shows exactly its pins (less any excluded), nothing filled in after them
    if (rule.only) {
      const want = (rule.pin ?? []).map((x) => x.ref).filter((r) => !cur.exclude[r] && !rule.exclude?.[r]);
      const got = tr.passages.map((p) => p.ref);
      if (want.join("|") !== got.join("|")) bad.push(`${id}/${tr.id}: "only" shows ${got.join(", ")}, not its pins ${want.join(", ")}`);
    }
    tr.passages.forEach((p, i) => {
      shown++;
      // penalties and waste/impurity rules: no passage at all, outside the themes that are about them
      const pe = !cur.penalty_ok_themes.includes(id) && hits(penalty, p.text);
      if (pe) bad.push(`${id}/${tr.id}: ${p.ref} is a penalty (${pe})`);
      const im = !cur.impurity_ok_themes.includes(id) && hits(impurity, p.text);
      if (im) bad.push(`${id}/${tr.id}: ${p.ref} is an impurity rule (${im})`);
      // the verse before: a quoted opponent's speech running on into this one (pins were read in context by hand)
      if (!pinned.has(p.ref)) {
        const before = verseBefore(p.ref);
        const c = before !== undefined && hits(context, before);
        if (c) bad.push(`${id}/${tr.id}: ${p.ref} follows a verse matching ${c}`);
        if (before !== undefined) contextChecked++;
      }
      const ex = cur.exclude[p.ref] ?? rule.exclude?.[p.ref];
      if (ex) bad.push(`${id}/${tr.id}: ${p.ref} is excluded (${ex})`);
      const o = hits(opponent, p.text);
      if (o) bad.push(`${id}/${tr.id}: ${p.ref} matches opponent pattern ${o}`);
      if (i === 0) {
        // (a pin was read in context by hand: "for I was hungry and you gave me food" may start mid-sentence)
        if (fragment(p.text) && !rule.pin?.some((x) => x.ref === p.ref)) bad.push(`${id}/${tr.id}: leads with a fragment ${p.ref}`);
      }
    });
  }
  // every pinned or hidden tradition named in the curation exists on the page, or was hidden on purpose
  for (const [tid, rule] of Object.entries(rules))
    if (rule.pin?.length && !th.traditions.some((t) => t.id === tid)) bad.push(`${id}/${tid}: has pins but isn't shown`);
  // traditions A to Z by name (the page says so), so none comes first by default
  for (let i = 1; i < th.traditions.length; i++)
    if (th.traditions[i - 1].name.localeCompare(th.traditions[i].name, "en", { sensitivity: "base" }) > 0) bad.push(`${id}: traditions not A to Z at ${th.traditions[i].id}`);
}
for (const id of Object.keys(cur.themes)) if (!index.some((t) => t.id === id)) bad.push(`curation names unknown theme ${id}`);

if (bad.length) {
  console.error(bad.join("\n"));
  process.exit(1);
}
const hides = Object.values(cur.themes).reduce((a, t) => a + Object.values(t).filter((r) => r.hide).length, 0);
console.log(`theme curation: ok (${index.length} themes, ${shown} passages, ${pinsChecked} pins, ${hides} hidden theme × tradition slots, ${Object.keys(cur.exclude).length} global excludes, ${contextChecked} verses-before checked, ${chosenShown} marked chosen, ${aiShown} marked AI translation, ${CLASSICS.length} classics)`);

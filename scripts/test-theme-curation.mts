/**
 * Theme pages: the passages each tradition shows (public/themes/*.json, built by scripts/themes/build.py + pick.py)
 * against the curation file data/themes-curation.json (Dec 23 fairness test, docs/user-tests-dec23/fairness.md).
 *
 * Fails if a shown passage is on an exclude list, voices a refuted opponent (the "opponent" patterns), or is from a
 * hidden tradition, is a penalty or a waste/impurity rule, or follows a verse that opens an opponent's speech; if a
 * pinned passage doesn't lead in the pinned order, or an "only" tradition shows anything but its pins; if a
 * tradition's first passage is an unpinned mid-sentence fragment; or if the traditions aren't A to Z
 * (no tradition first by default). The patterns are first checked on the passages that started this (planted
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

type Passage = { ref: string; text: string; score: number };
type Theme = { id: string; side?: string; traditions: { id: string; name: string; passages: Passage[] }[] };
type Rule = { pin?: { ref: string; why: string }[]; exclude?: Record<string, string>; hide?: string; only?: boolean };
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

const index = JSON.parse(readFileSync(join(ROOT, "public", "themes", "index.json"), "utf8")) as { id: string }[];
const bad: string[] = [];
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
console.log(`theme curation: ok (${index.length} themes, ${shown} passages, ${pinsChecked} pins, ${hides} hidden theme × tradition slots, ${Object.keys(cur.exclude).length} global excludes, ${contextChecked} verses-before checked)`);

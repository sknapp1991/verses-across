/**
 * Search: what it says it searches, the All texts tradition filter, and themes (Skylar, Dec 23).
 * - scopeLabel / scopeLine (src/lib/search-scope.ts): the "This text" button names the text; the line under it says
 *   exactly what is searched (the Bible with the Apocrypha where a version has it, but not 1 Enoch; 1 Enoch alone)
 * - traditionChips / filterTraditions / toggleTradition: the All texts filter
 * - matchThemes (src/lib/theme-search.ts): word-start, case/accent-blind, every word, this site's side only
 * - groupedTotal (the All chip), radioArrow (the switch's arrow keys), latestOr (no flicker while typing)
 *
 *   npx tsx scripts/test-search-scope.mts
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { filterTraditions, groupedTotal, latestOr, radioArrow, scopeLabel, scopeLine, toggleTradition, traditionChips } from "../src/lib/search-scope";
import { matchThemes } from "../src/lib/theme-search";
import { BOOK_SHELVES, catalog, sideOfWork } from "../src/lib/catalog";
import type { ThemeSummary } from "../src/lib/themes";

let checks = 0;
let fails = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};
const eq = (got: unknown, want: unknown, msg: string) => ok(JSON.stringify(got) === JSON.stringify(want), `${msg}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
const ROOT = path.join(import.meta.dirname, "..");
const read = (f: string) => readFileSync(path.join(ROOT, f), "utf8");

// ── the "This text" button ──────────────────────────────────────────────────────────────────────────────────────
eq(scopeLabel("bible"), "Bible", "the Bible");
eq(scopeLabel("enoch"), "1 Enoch", "1 Enoch");
eq(scopeLabel("quran"), "Quran", "'The Quran' loses its 'The'");
eq(scopeLabel("tanakh"), "Tanakh", "the bracket goes");
eq(scopeLabel("tipitaka"), "Pali Canon", "Pali Canon (Tipiṭaka)");
eq(scopeLabel("josephus"), "Josephus", "cut at a colon");
eq(scopeLabel("diodorus"), "Diodorus Siculus", "cut at a comma");
eq(scopeLabel("no-such-work"), "no-such-work", "an unknown work: its id");

// ── the line under it ───────────────────────────────────────────────────────────────────────────────────────────
const bible = scopeLine("bible");
ok(/Testaments/.test(bible) && /Apocrypha/.test(bible), `the Bible line names the testaments and the Apocrypha: ${bible}`);
ok(/Enoch, Jubilees: separate, in All texts/.test(bible) && !/whole Bible/.test(bible), "the Bible line: Enoch and Jubilees are separate texts here, not 'outside the whole Bible'");
eq(scopeLine("enoch"), "1 Enoch: its 108 chapters on this site, kept separate from the Bible.", "1 Enoch: what is here, kept separate from the Bible");
ok(/kept separate from the Bible/.test(scopeLine("jubilees")) && /kept separate from the Bible/.test(scopeLine("thomas")) && /kept separate from the Bible/.test(scopeLine("meqabyan")), "Jubilees, Thomas, Meqabyan: kept separate");
ok(!/Bible/.test(scopeLine("city-of-god")) && !/Bible/.test(scopeLine("apostolic-fathers")) && !/Bible/.test(scopeLine("confessions")), "the Fathers, City of God, Confessions: no Bible note");
eq(scopeLine("quran"), "The Quran: its 114 chapters on this site.", "the Quran");
ok(/^Talmud Bavli: its \d+ books on this site\.$/.test(scopeLine("talmud")), `a many-book work counts its books: ${scopeLine("talmud")}`);
ok(/Torah, Prophets and Writings/.test(scopeLine("tanakh")), "the Tanakh: its three parts");
// partial texts (the Lotus Sutra abridged, Jatakas 1-40, three parts of the Sinodos, Qalēmentos to chapter 10, the
// Masnavi's Book I): never "all of", only what this site has
for (const w of ["lotus", "jataka", "sinodos", "qalementos", "masnavi"]) {
  const l = scopeLine(w);
  ok(!/\ball\b/i.test(l) && !/whole|nothing else/.test(l) && /on this site/.test(l), `a partial text claims only what is here: ${l}`);
}
eq(scopeLine("masnavi"), "The Masnavi of Rumi: its 18 chapters on this site.", "the Masnavi (Book I): its chapters here");
// two lines at most on a 360px phone: ~328px of 12px text, about 55 characters a line
const MAX_LINE = 105;
ok(scopeLine("bible").length <= MAX_LINE, `the Bible line fits two phone lines (${scopeLine("bible").length})`);
const scriptureWorks = [...new Set(catalog.religions.filter((r) => !BOOK_SHELVES.has(r.id)).flatMap((r) => r.collections.flatMap((c) => c.items.map((i) => i.work))))].filter((w): w is string => !!w && sideOfWork(w) !== "library");
const long = scriptureWorks.map((w) => scopeLine(w)).filter((l) => l.length > MAX_LINE);
ok(long.length === 0, `every scripture's line fits two phone lines: ${long.join(" | ")}`);

// ── the tradition filter ────────────────────────────────────────────────────────────────────────────────────────
const tree = [
  { id: "christianity", name: "Christianity", count: 300 },
  { id: "islam", name: "Islam", count: 40 },
  { id: "judaism", name: "Judaism", count: 120 },
];
eq(filterTraditions(tree, []).count, 460, "none chosen: every tradition");
eq(filterTraditions(tree, []).shown.length, 3, "none chosen: all groups");
eq(filterTraditions(tree, ["islam", "judaism"]).shown.map((r) => r.id), ["islam", "judaism"], "chosen ones only, in the results' order");
eq(filterTraditions(tree, ["islam", "judaism"]).count, 160, "their count");
eq(filterTraditions(tree, ["hinduism"]), { shown: [], count: 0 }, "a chosen tradition with no results: nothing");
eq(traditionChips(tree, []).map((c) => [c.id, c.count, c.on]), [["christianity", 300, false], ["islam", 40, false], ["judaism", 120, false]], "chips: the traditions with results, with counts");
const withMissing = traditionChips(tree, ["hinduism"]);
eq(withMissing[3], { id: "hinduism", name: "Hinduism", count: 0, on: true }, "a chosen tradition without results stays as a chip (0), so it can be switched off");
eq(toggleTradition([], "islam"), ["islam"], "tap: add");
eq(toggleTradition(["islam", "judaism"], "islam"), ["judaism"], "tap again: remove");
eq(toggleTradition(["islam"], null), [], "All: clears");

// ── themes ──────────────────────────────────────────────────────────────────────────────────────────────────────
const T = (id: string, name: string, group: string, text: string, side: ThemeSummary["side"] = "scriptures"): ThemeSummary => ({ id, name, group, text, side, traditions: 3, books: 2, passages: 9 });
const themes = [
  T("mercy", "Mercy and compassion", "Love and mercy", "Kindness toward the suffering."),
  T("forgiveness", "Forgiveness", "Love and mercy", "Forgiving those who wrong us."),
  T("love", "Love", "Love and mercy", "Love for others."),
  T("light", "Light and darkness", "Images and symbols", "Light, darkness, dawn."),
  T("revenge", "Revenge", "Crime and justice", "Vengeance and forgiveness withheld.", "library"),
  T("creation", "Création", "God and the world", "How the world began."),
];
eq(matchThemes(themes, "forgiv", "scriptures").map((t) => t.id), ["forgiveness"], "a word start finds the name");
eq(matchThemes(themes, "FORGIVENESS", "scriptures").map((t) => t.id), ["forgiveness"], "case is ignored");
eq(matchThemes(themes, "creation", "scriptures").map((t) => t.id), ["creation"], "accents are ignored");
eq(matchThemes(themes, "mercy", "scriptures").map((t) => t.id), ["mercy", "forgiveness", "love"], "name first (3), then the group (2)");
eq(matchThemes(themes, "light darkness", "scriptures").map((t) => t.id), ["light"], "every word must be found");
eq(matchThemes(themes, "light whale", "scriptures"), [], "a word nowhere: nothing");
eq(matchThemes(themes, "the", "scriptures"), [], "a common word alone finds nothing");
eq(matchThemes(themes, "r", "scriptures"), [], "one letter is not a search");
eq(matchThemes(themes, "revenge", "scriptures"), [], "the other site's themes are left out");
eq(matchThemes(themes, "revenge", "library").map((t) => t.id), ["revenge"], "Library Across finds its own");
eq(matchThemes(themes, "love", "scriptures", 2).length, 2, "at most max");
const index = JSON.parse(read("public/themes/index.json")) as ThemeSummary[];
eq(matchThemes(index, "forgiveness", "scriptures")[0]?.id, "forgiveness", "the real list: 'forgiveness'");
const ids = (q: string, max?: number) => matchThemes(index, q, "scriptures", max).map((t) => t.id);
eq(ids("death")[0], "death", "the real list: 'death' (name, group and description) first");
ok(ids("death", 20).includes("grief"), `the real list: 'death' also finds Grief and mourning (by its group): ${ids("death", 20)}`);
ok(ids("death").every((id) => ["death", "afterlife", "rebirth", "suffering", "grief", "old-age", "time", "fate"].includes(id)), `the real list: 'death' stays in Life and death: ${ids("death")}`);
eq(ids("god")[0], "god", "the real list: 'god' puts The nature of God first");
ok(!ids("god").includes("flood"), `the real list: 'god' doesn't bring up The great flood: ${ids("god")}`);
eq(ids("forgive"), ["forgiveness"], "the real list: 'forgive'");
eq(ids("flood")[0], "flood", "the real list: 'flood'");
eq(matchThemes(index, "coming of age", "library")[0]?.id, "coming-of-age", "the real list: a Library theme on Library Across");
eq(matchThemes(index, "coming of age", "scriptures"), [], "the real list: not on Verses Across");

// ── the All count, arrow keys, the list while the next loads ───────────────────────────────────────────────────
eq(groupedTotal(tree), 460, "All = the sum of the grouped hits (what the chips add up to)");
eq(groupedTotal([]), 0, "no groups: 0");
eq(radioArrow("ArrowRight", false), true, "→ moves to All texts");
eq(radioArrow("ArrowLeft", true), false, "← moves back");
eq(radioArrow("ArrowDown", false), true, "↓ too");
eq(radioArrow("Enter", false), null, "other keys: nothing");
eq(latestOr("god", { key: "go", list: ["old"] }), ["old"], "while 'god' loads, 'go''s themes stay");
eq(latestOr("god", { key: "god", list: ["new"] }), ["new"], "then the new ones");
eq(latestOr("", { key: "god", list: ["new"] }), [], "an empty box: none");
eq(latestOr("god", null), [], "nothing loaded yet: none");

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);

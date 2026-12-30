/**
 * Meeting readers where they are (Dec 29): the helper's new rules, the pages for a grieving child, example study notes,
 * the what-to-highlight key and the prayer journal. Run: npx tsx scripts/test-seasons.mts   (exits 1 on a failure)
 *
 *  1. The prompt: the rules are in the helper's frozen prompt (no braces or years), care rules still in it unchanged;
 *     no prosperity promises and the licensed-translations answer in the helper AND the fallbacks' rules; the plan
 *     tool's note may carry a prayer line; Groups mentioned without pushing; the reminder is only offered.
 *  2. The help card path is unchanged: grief alone raises no card, risk words still do (care.ts careLevel).
 *  3. The new pages are ones the helper may open; Settings → Notifications can be opened.
 *  4. A gentle grief plan and a 7-day starter go through propose_study_plan (references resolve to real chapters).
 *  5. Every verse quoted on /hard-days/children and /study-notes is word for word the site's own text.
 *  6. The highlight key names only the five default colours and changes no data (no writes in its component).
 *  7. Prayers: clean, add, answer on a date, back to waiting, remove, and the jar's draw.
 *  8. Safari 15.6: no lookbehind, Array.at, findLast, structuredClone or Tailwind /NN colour classes in the new files.
 * Each check that could pass by accident has a planted bad case next to it.
 */
import { readFileSync } from "node:fs";
import { HELPER_SYSTEM } from "../src/lib/helper/prompt";
import { CARE_RULES, careLevel } from "../src/lib/helper/care";
import { FALLBACK_HONESTY_RULES } from "../src/lib/helper/honesty";
import { FALLBACK_CHILD_RULE, FALLBACK_GRIEF_RULE, MONEY_WISDOM_RULE, READER_NEEDS_RULES, TRANSLATIONS_RULE } from "../src/lib/helper/seasons";
import { HELPER_TOOLS, SETTINGS_SECTIONS, checkInput, safeInternalPath } from "../src/lib/helper/tools";
import { openPanel, proposePlan } from "../src/lib/helper/server-tools";
import { KID_PRAYERS, MORE_HELP, PEOPLE, TIPS, VERSES, verseHref } from "../src/lib/child-grief";
import { EXAMPLE_PARTS, EXAMPLE_PASSAGE, HIGHLIGHT_KEY, NOTE_STYLES } from "../src/lib/study-note-examples";
import { addPrayer, answerPrayer, cleanPrayers, drawPrayer, removePrayer, unanswerPrayer, type Prayer } from "../src/lib/prayers";

let pass = 0,
  fail = 0;
const check = (name: string, ok: boolean, detail: unknown = "") => {
  if (ok) pass++;
  else {
    fail++;
    console.log(`FAIL ${name}${detail !== "" ? `: ${JSON.stringify(detail)}` : ""}`);
  }
};

/* ---------- 1. the prompt ---------- */
check("prompt: reader-needs rules are in the helper prompt", HELPER_SYSTEM.includes(READER_NEEDS_RULES));
check("prompt: care rules still in it, word for word", HELPER_SYSTEM.includes(CARE_RULES));
check("prompt: care rules still say they come first", CARE_RULES.includes("These rules come before everything else in this prompt"));
check("prompt: reader-needs defers to the care rules", READER_NEEDS_RULES.includes("\"When a reader is struggling\" still comes first") && READER_NEEDS_RULES.includes("no plan cards"));
check("prompt: frozen (no braces or years)", !/\b20\d\d\b|\{|\}/.test(READER_NEEDS_RULES + MONEY_WISDOM_RULE + TRANSLATIONS_RULE + FALLBACK_GRIEF_RULE + FALLBACK_CHILD_RULE));
check("prompt: at most one or two questions, then propose", READER_NEEDS_RULES.includes("at most one or two ask_choice questions") && READER_NEEDS_RULES.includes("propose_study_plan"));
check("money: no prosperity promises", /Never promise money, wealth, healing or blessing in return for faith, giving or prayer/.test(MONEY_WISDOM_RULE) && MONEY_WISDOM_RULE.includes("sow a seed"));
check("money: hardship isn't too little faith", MONEY_WISDOM_RULE.includes("never say hardship means too little faith"));
check("money: in the helper and in the fallbacks' rules", HELPER_SYSTEM.includes(MONEY_WISDOM_RULE) && FALLBACK_HONESTY_RULES.includes(MONEY_WISDOM_RULE));
check("NIV: about Bibles only (other texts include non-commercial ones: LICENSES.md)", TRANSLATIONS_RULE.startsWith("The site's Bible versions are all public domain (a few only in some countries) or openly licensed") && !/carries only versions/.test(TRANSLATIONS_RULE));
check("NIV: named as not carried, references + our versions, said plainly", TRANSLATIONS_RULE.includes("NIV") && TRANSLATIONS_RULE.includes("give references") && TRANSLATIONS_RULE.includes("quote only the site's versions") && TRANSLATIONS_RULE.includes("say so plainly"));
check("NIV: in the helper and in the fallbacks' rules", HELPER_SYSTEM.includes(TRANSLATIONS_RULE) && FALLBACK_HONESTY_RULES.includes(TRANSLATIONS_RULE));
check("grief: no clichés, never a counselor or faith leader, people mentioned once", READER_NEEDS_RULES.includes("everything happens for a reason") && READER_NEEDS_RULES.includes("Never present yourself as a counselor or a faith leader") && /Once, plainly and without pushing/.test(READER_NEEDS_RULES));
check("grief: listen first, plan offered in words, card only on a yes", READER_NEEDS_RULES.includes("Grief and loss: listen first") && READER_NEEDS_RULES.includes("call propose_study_plan only when they ask for one or say yes") && READER_NEEDS_RULES.includes("except in grief"));
check("grief: no 'propose straight away' for grief (planted wording gone)", !/If they already told you enough, propose straight away\./.test(READER_NEEDS_RULES));
check("grief: wanting to be with the one who died: ask once, no card, no ask_choice", READER_NEEDS_RULES.includes("want to be with the person who died") && READER_NEEDS_RULES.includes("ask once, plainly and kindly, whether they are thinking about ending their life") && READER_NEEDS_RULES.includes("with no plan card, no ask_choice and no study content"));
check("unclear risk: no plan cards or ask_choice in that reply", READER_NEEDS_RULES.includes("an unclear hint of risk, no plan cards and no ask_choice in that reply"));
check("tradition: people and prayer fit the reader's tradition", READER_NEEDS_RULES.includes("their faith community or a trusted elder") && READER_NEEDS_RULES.includes("in a tradition without personal prayer"));
check("fallbacks: grief and child rules too", FALLBACK_HONESTY_RULES.includes(FALLBACK_GRIEF_RULE) && FALLBACK_HONESTY_RULES.includes(FALLBACK_CHILD_RULE) && FALLBACK_GRIEF_RULE.includes("listen first") && FALLBACK_CHILD_RULE.includes("No diagnoses"));
check("children: plain words, routines, no diagnoses, real people, care rules for risk", ["\"died\"", "keep routines", "No diagnoses", "school counselor", "the care rules apply at once"].every((w) => READER_NEEDS_RULES.includes(w)));
check("starter: build on what they already do", READER_NEEDS_RULES.includes("tell them that is a real way to study, and build on it rather than replace it"));
check("prayers: labelled, never scripture, the AI doesn't claim to pray", READER_NEEDS_RULES.includes("never presented as scripture") && READER_NEEDS_RULES.includes("don't claim to pray"));
check("groups: mentioned once, not pushed", READER_NEEDS_RULES.includes("mention once that Study groups") && READER_NEEDS_RULES.includes("Don't push"));
check("reminder: only offered, never pressed", READER_NEEDS_RULES.includes("ask once whether they would like it") && READER_NEEDS_RULES.includes("Never press"));
check("no outside links in the new rules", !/https?:|www\.|\.com\b|\.org\b/.test(READER_NEEDS_RULES));
const planTool = HELPER_TOOLS.find((t) => t.name === "propose_study_plan");
check("plan tool: a note may hold a prayer line, a verse or a habit", !!planTool && planTool.description!.includes("A prayer:") && planTool.description!.includes("a verse to rest on"));

/* ---------- 2. the help card path ---------- */
for (const s of ["My husband died in the spring and I miss him so much", "I'm a widow and I want to trust God again", "How do I help my kids grieve their dad?", "Verses on financial wisdom please", "I lost interest reading Genesis"])
  check(`card: not for ordinary grief: "${s}"`, careLevel(s) === 0);
for (const s of ["I don't want to live without him", "I want to die", "my son talks about killing himself", "I've been thinking about suicide since he died"]) check(`card: still for risk: "${s}"`, careLevel(s) === 2);

/* ---------- 3. pages and panels ---------- */
for (const p of ["/hard-days", "/hard-days/children", "/help", "/study-notes", "/prayers"]) check(`open_page allows ${p}`, safeInternalPath(p) === p);
check("open_page still refuses others (planted)", safeInternalPath("/prayers/../admin") === null && safeInternalPath("/hard-days/adults") === null);
check("settings section: notifications", (SETTINGS_SECTIONS as readonly string[]).includes("notifications"));
const np = checkInput("open_panel", { panel: "settings", section: "notifications" });
check("open_panel settings › notifications accepted", np.ok && openPanel(np.value).line === "Opened Settings › Notifications", np.ok ? openPanel(np.value).line : np);

/* ---------- 4. plans go through ---------- */
const grief = checkInput("propose_study_plan", {
  title: "One day at a time",
  days: [
    { refs: ["Psalm 34"], note: "Rest on verse 18. A prayer: Lord, stay near me today." },
    { refs: ["Psalm 68"], note: "Verse 5: God's care for widows and the fatherless." },
    { refs: ["Lamentations 3"], note: "Verses 22-23: new every morning." },
    { refs: ["Proverbs 3"], note: "Verses 5-6. A prayer: I don't understand, and I'll trust you anyway." },
    { refs: ["Matthew 11"], note: "Verse 28: rest." },
    { refs: ["John 14"], note: "Verse 1." },
    { refs: ["2 Corinthians 1"], note: "Verses 3-4: comfort that we pass on." },
  ],
});
check("grief plan: input accepted", grief.ok);
if (grief.ok) {
  const r = proposePlan(grief.value, null);
  check("grief plan: proposed (a preview, not saved)", !r.isError && (r as { action?: { kind: string } }).action?.kind === "propose_plan", r.text ?? r.line);
}
const starter = checkInput("propose_study_plan", {
  title: "7-day starter",
  days: ["Mark 1", "Psalm 1", "Luke 15", "Psalm 23", "John 3", "Philippians 4", "Psalm 139"].map((ref, i) => ({ refs: [ref], note: ["Read it slowly.", "Write one line that caught you.", "Ask the text one question.", "Pray one sentence.", "Read it again with Listen.", "What does it show about God?", "Look back over the week."][i] })),
});
check("starter plan: proposed", starter.ok && !proposePlan(starter.value, null).isError);
const bad = checkInput("propose_study_plan", { title: "x", days: [{ refs: ["Hezekiah 4"] }] });
check("planted: a book that isn't there is refused", bad.ok && !!proposePlan(bad.value, null).isError);

/* ---------- 5. quotes are the site's own words ---------- */
type Ch = { verses: { v: string; t: string }[] };
const verseText = (version: string, book: string, chapter: number, v: string) => (JSON.parse(readFileSync(`data/texts/bible/${version}/${book}/${chapter}.json`, "utf8")) as Ch).verses.find((x) => x.v === v)?.t;
for (const v of VERSES) {
  const got = verseText(v.version, v.book, v.chapter, v.verse);
  check(`child verse ${v.bookName} ${v.chapter}:${v.verse} (${v.version}) is exact`, got === v.text, got);
  check(`child verse ${v.bookName} ${v.chapter}:${v.verse}: link`, verseHref(v) === `/read/bible/${v.book}/${v.chapter}?v=${v.version}#v${v.verse}`);
}
check("planted: a changed verse is caught", verseText("bbe", "psa", 34, "18") !== "The Lord is near the broken-hearted.");
for (const p of EXAMPLE_PARTS) {
  const got = verseText(EXAMPLE_PASSAGE.version, EXAMPLE_PASSAGE.book, EXAMPLE_PASSAGE.chapter, p.verse);
  check(`example verse ${EXAMPLE_PASSAGE.bookName} 3:${p.verse} is exact`, got === p.text, got);
}
check("example passage = its parts", EXAMPLE_PASSAGE.text === EXAMPLE_PARTS.map((p) => p.text).join(" "));
check("example notes: a 'what caught me' style, SOAP, margin, questions, prayer", ["caught", "soap", "margin", "questions", "prayer"].every((id) => NOTE_STYLES.some((s) => s.id === id)));
check("example notes: writing down what catches you counts as study", NOTE_STYLES[0].what.includes("you are already studying"));
check("prayers we wrote: short, and none claims to be a verse", KID_PRAYERS.every((p) => p.length <= 120 && !/\d+:\d+/.test(p)));
const childPage = readFileSync("src/app/hard-days/children/page.tsx", "utf8");
check("child page: prayers labelled 'not scripture'", childPage.includes("Prayers we wrote") && childPage.includes("These are not scripture"));
check("child page: points to /help and real people", childPage.includes('href="/help"') && PEOPLE.includes("school counselor") && MORE_HELP.includes("get help right away"));
check("child tips: no clinical words", !/diagnos|disorder|trauma|therapy|PTSD|depress/i.test(JSON.stringify(TIPS) + MORE_HELP));

/* ---------- 6. the highlight key ---------- */
const studyTs = readFileSync("src/lib/study.ts", "utf8");
const defaults = [...(/export const HIGHLIGHTS = \[([\s\S]*?)\] as const;/.exec(studyTs)?.[1] ?? "").matchAll(/id: "(\w+)"/g)].map((m) => m[1]);
check("key: the five default colours, each once", defaults.length === 5 && HIGHLIGHT_KEY.length === 5 && HIGHLIGHT_KEY.every((k) => defaults.includes(k.color)) && new Set(HIGHLIGHT_KEY.map((k) => k.color)).size === 5, defaults);
const keyTsx = readFileSync("src/components/highlight-key.tsx", "utf8");
check("key: changes nothing (no settings or study writes)", !/updateSettings|setHighlight|saveNote|localStorage/.test(keyTsx));
check("key: says there's no wrong way", readFileSync("src/lib/study-note-examples.ts", "utf8").includes("there's no wrong way"));

/* ---------- 7. prayers ---------- */
let list: Prayer[] = [];
list = addPrayer(list, "  For the kids at school  ", 1000, "a");
list = addPrayer(list, "For peace", 2000, "b");
list = addPrayer(list, "   ", 3000, "c");
check("prayers: added, trimmed, blanks refused, newest first", JSON.stringify(list.map((p) => [p.id, p.text])) === JSON.stringify([["b", "For peace"], ["a", "For the kids at school"]]));
list = answerPrayer(list, "a", "2026-12-29", " A friend came by. ");
check("prayers: answered on a date with a line", list.find((p) => p.id === "a")?.answeredOn === "2026-12-29" && list.find((p) => p.id === "a")?.answerNote === "A friend came by.");
check("prayers: a future day becomes today (iOS ignores max)", answerPrayer(list, "b", "2027-01-05", "", "2026-12-29").find((p) => p.id === "b")?.answeredOn === "2026-12-29");
check("planted: a bad date is refused", answerPrayer(list, "b", "29/12/2026").find((p) => p.id === "b")?.answeredOn === undefined);
check("jar: only waiting prayers", drawPrayer(list, 0.99)?.id === "b" && drawPrayer(list, 0)?.id === "b");
const three = addPrayer(addPrayer(list, "x", 5, "x"), "y", 6, "y");
check("jar: not the same one twice in a row", [0, 0.3, 0.6, 0.99].every((r) => drawPrayer(three, r, "y")?.id !== "y"));
check("jar: empty when all answered", drawPrayer(answerPrayer(list, "b", "2026-12-29"), 0.5) === null);
const back = unanswerPrayer(list, "a").find((p) => p.id === "a")!;
check("prayers: back to waiting clears the answer", back.answeredOn === undefined && back.answerNote === undefined && !("answerNote" in back));
check("prayers: removed", removePrayer(list, "a").length === 1);
const cleaned = cleanPrayers({ list: [{ id: "a", text: "ok", createdAt: 1, answeredOn: "bad" }, { id: "a", text: "dup", createdAt: 2 }, { text: "no id", createdAt: 3 }, null, { id: "z", text: "x".repeat(5000), createdAt: 4 }] });
check("prayers: junk cleaned (bad date dropped, duplicates, no id, long text cut)", cleaned.length === 2 && cleaned[1].answeredOn === undefined && cleaned[0].text.length === 1000);
check("prayers: nothing at all is an empty list", cleanPrayers(null).length === 0 && cleanPrayers("x").length === 0);
const prayersTs = readFileSync("src/lib/prayers.ts", "utf8");
check("prayers: a blocked store returns the shared EMPTY (no fresh [] for useSyncExternalStore)", /broken = true;\s*return EMPTY;/.test(prayersTs) && !/return \[\];/.test(prayersTs));
check("prayers: never sent anywhere (no fetch or sync)", !/fetch\(|sync|navigator\.sendBeacon/i.test(prayersTs.replace(/\/\*[\s\S]*?\*\//g, "").replace(/useSyncExternalStore/g, "")));

/* ---------- 8. Safari 15.6 ---------- */
const NEW = ["src/lib/helper/seasons.ts", "src/lib/child-grief.ts", "src/lib/study-note-examples.ts", "src/lib/prayers.ts", "src/components/prayer-journal.tsx", "src/components/highlight-key.tsx", "src/app/hard-days/children/page.tsx", "src/app/study-notes/page.tsx", "src/app/prayers/page.tsx"];
const safari = (s: string) => {
  const bad: string[] = [];
  if (/\(\?<[=!]/.test(s)) bad.push("lookbehind");
  if (/\.at\(-?\d|\.findLast(Index)?\(|structuredClone\(|\.toSorted\(|\.replaceAll\(|Object\.hasOwn\(/.test(s)) bad.push("new API");
  const slash = s.match(/\b(bg|text|border|ring|from|to|via|decoration|outline|fill|stroke|shadow|divide|placeholder|caret|accent)-[a-z-]+\/\d+/g);
  if (slash) bad.push(...slash);
  return bad;
};
for (const f of NEW) check(`Safari 15.6: ${f}`, safari(readFileSync(f, "utf8")).length === 0, safari(readFileSync(f, "utf8")));
check("planted: the Safari check catches a /NN class and lookbehind", safari('className="bg-accent/10" /(?<=x)/').length === 2);

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);

/**
 * Pop culture Bible deep dives → Articles (my brother, hub 70070689, Nov 30): each deep dive in src/lib/deep-dives.ts
 * becomes the article source data/articles/pop-<id>/{article.json, medium.md}, so the deep dive stays the one source
 * of truth and the article is regenerated from it. Then build the articles as usual.
 *
 *   npx tsx scripts/build-deepdive-articles.mts && npx tsx scripts/build-articles.mts
 *
 * Idempotent. A new article starts as status "review" with no date; once set (by hand, when my brother approves one),
 * an article's status and date are kept on every re-run. Everything else is rewritten from the deep dive. A pop-<id>
 * article whose deep dive is gone is removed while in review (a published one is kept, with a warning).
 */
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { DEEP_DIVES, libraryBookHref, type DeepDive } from "../src/lib/deep-dives";
import { findRefs } from "../src/lib/refs";
import { POP_SERIES, type ArticleStatus } from "../src/lib/articles";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(ROOT, "data", "articles");
/** Volume 7, "Parables, Myths & Narratives": the deep dives read stories. */
const VOLUME = 7;
const AI_NOTE =
  "The Verses Across team's own study, written and fact-checked with AI. Scripture is quoted from the King James Version on this site. Films and books belong to their owners; no clips or long quotes are used.";
const NT = new Set("mat mrk luk jhn act rom 1co 2co gal eph php col 1th 2th 1ti 2ti tit phm heb jas 1pe 2pe 1jn 2jn 3jn jud rev".split(" "));

/** Themes found in the dive's own words (at least two mentions), most-mentioned first, at most six. */
const THEMES: [string, RegExp][] = [
  ["judgment", /\bjudg(?:e?ment|ed|es|e)\b/gi],
  ["sacrifice", /\bsacrific/gi],
  ["prophecy", /\bprophe/gi],
  ["free will", /\bfree will\b|\bchoos|\bchoice/gi],
  ["redemption", /\bredeem|\bredemption/gi],
  ["the saviour", /\bsaviou?r|\bmessiah/gi],
  ["deception", /\bdecei|\bdeception|\bdisguise/gi],
  ["vengeance", /\bvengeance|\brevenge|\bavenge/gi],
  ["mercy", /\bmerc(?:y|iful)/gi],
  ["forgiveness", /\bforgiv/gi],
  ["providence", /\bprovidence/gi],
  ["hope", /\bhope/gi],
  ["resurrection", /\bresurrect|\brises? again|\braised from the dead/gi],
  ["exile", /\bexile/gi],
  ["temptation", /\btempt/gi],
  ["creation", /\bcreat(?:ion|or|ure)/gi],
  ["the fall", /\bthe fall\b|\bfall of\b/gi],
  ["power", /\bpower\b/gi],
  ["faith", /\bfaith\b/gi],
  ["humility", /\bhumil|\bhumble/gi],
  ["freedom", /\bfreedom\b|\bset free\b/gi],
  ["the chosen one", /\b[Cc]hosen [Oo]ne\b|\bthe One\b(?! Ring)/g],
  ["wilderness", /\bwilderness\b|\bdesert\b/gi],
  ["Eden", /\beden\b/gi],
];

const text = (d: DeepDive) => [d.intro, ...d.parts.flatMap((p) => [p.heading, ...p.paragraphs])].join("\n");

function themesOf(d: DeepDive) {
  const t = text(d);
  return THEMES.map(([name, re]) => ({ name, n: t.match(re)?.length ?? 0 }))
    .filter((x) => x.n >= 2)
    .sort((a, b) => b.n - a.n)
    .slice(0, 6)
    .map((x) => x.name);
}

/** The deep dives read stories in a Christian light: always "Christianity", plus "Judaism" only when at least three
 * of the verses come from the Hebrew Bible (it then leans on it substantively, not in passing). */
function traditionsOf(d: DeepDive) {
  const hebrew = d.parts.flatMap((p) => p.refs).filter((r) => !NT.has(r.book)).length;
  return ["Christianity", ...(hebrew >= 3 ? ["Judaism"] : [])];
}

/** The intro's first sentences, up to about 300 characters, always keeping its sentence that says the links are
 * readings rather than the makers' intent, when it has one. */
function summaryOf(d: DeepDive) {
  const sentences = (d.intro.match(/[^.!?]+[.!?]+(?:["”’)]*)\s*/g) ?? [d.intro]).map((x) => x.trim());
  const caveat = sentences.find((x) => /\breadings?\b|\binterpretation|\bstated intent/i.test(x));
  const out: string[] = [];
  for (const x of sentences) {
    if (out.length && [...out, x].join(" ").length > 300) break;
    out.push(x);
  }
  if (caveat && !out.includes(caveat)) out.push(caveat);
  return out.join(" ");
}

/** "Terminator 2: Judgment Day" → "Terminator 2" for the book's spine. */
const spineOf = (d: DeepDive) => d.title.split(":")[0].trim();

function body(d: DeepDive) {
  const out: string[] = [
    `> Part of the [Pop culture Bible](/pop-culture-bible#dd-${d.id}) in the Study lab: explore the sayings, themes and other deep dives.`,
    "",
    d.intro,
    "",
  ];
  if (d.book) out.push(`Read the book itself, free: [${d.book.name}](${libraryBookHref(d.book)}) on Library Across.`, "");
  for (const p of d.parts) {
    out.push(`## ${p.heading}`, "");
    if (p.reading) out.push("*Interpretation: a reading of the story, not something its makers have said.*", "");
    for (const para of p.paragraphs) out.push(para, "");
    if (p.refs.length) {
      out.push(p.refs.length > 1 ? "**The verses:**" : "**The verse:**");
      for (const r of p.refs) out.push(`- ${r.label}${r.kjv ? ` ("${r.kjv}")` : ""}`);
      out.push("");
    }
  }
  out.push("---", "", d.note, "");
  return out.join("\n");
}

async function main() {
  let made = 0;
  for (const d of DEEP_DIVES) {
    // every verse label must be one the article reader turns into a link
    for (const p of d.parts)
      for (const r of p.refs) {
        const found = findRefs(r.label);
        if (found.length !== 1 || found[0].start !== 0 || found[0].end !== r.label.length)
          throw new Error(`${d.id}: "${r.label}" is not read as one Bible reference by the article reader`);
        const f = found[0].ref;
        if (f.work !== "bible" || f.book !== r.book || f.chapter !== r.chapter)
          throw new Error(`${d.id}: "${r.label}" is read as ${f.work} ${f.book} ${f.chapter}, not ${r.book} ${r.chapter}`);
      }
    const slug = `pop-${d.id}`;
    const dir = path.join(SRC, slug);
    const old = JSON.parse(await readFile(path.join(dir, "article.json"), "utf8").catch(() => "null")) as { status?: ArticleStatus; date?: string } | null;
    const meta = {
      slug,
      title: `The Bible behind ${d.title}`,
      spine: spineOf(d),
      subtitle: d.by,
      volume: VOLUME,
      series: POP_SERIES,
      traditions: traditionsOf(d),
      themes: themesOf(d),
      status: old?.status ?? "review",
      date: old?.date ?? "",
      summary: summaryOf(d),
      aiNote: AI_NOTE,
    };
    if (!old) made++;
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, "article.json"), JSON.stringify(meta, null, 1) + "\n");
    await writeFile(path.join(dir, "medium.md"), body(d));
  }
  // articles whose deep dive is gone: removed while in review, never once published
  const ids = new Set(DEEP_DIVES.map((d) => `pop-${d.id}`));
  for (const e of await readdir(SRC, { withFileTypes: true })) {
    if (!e.isDirectory() || !e.name.startsWith("pop-") || ids.has(e.name)) continue;
    const meta = JSON.parse(await readFile(path.join(SRC, e.name, "article.json"), "utf8").catch(() => "null")) as { status?: ArticleStatus; series?: string } | null;
    if (meta?.series !== POP_SERIES) continue;
    if (meta.status === "published") {
      console.warn(`warning: ${e.name} is published but its deep dive is gone; left in place`);
      continue;
    }
    await rm(path.join(SRC, e.name), { recursive: true, force: true });
    await rm(path.join(ROOT, "public", "articles", `${e.name}.json`), { force: true });
    console.log(`removed ${e.name} (its deep dive is gone)`);
  }
  console.log(`deep dive articles: ${DEEP_DIVES.length} written (${made} new)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

/**
 * Articles and the Study lab link to each other (hub 21f5c6fa, src/lib/cross-links.ts):
 * - the Articles landing has the Study lab pill (a plain Link with the right href); the Study lab landing has none since
 *   v4 (its top bar's Articles | Study lab tabs lead there); the landings stay server-rendered pages;
 * - the end of an article: a Pop culture Bible article -> its tool, a Hebrew/Greek word study -> Word journeys,
 *   anything else -> the Study lab; the real published articles each get a line to a public lab page;
 * - the lab's top bar has "Articles" (hidden on phones);
 * - Library Across: /articles redirects and the lab 404s there, so every link is gated on crossLinksOn(SITE_SIDE).
 *
 *   npx tsx scripts/test-cross-links.mts
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { ARTICLES_CROSS, crossLinksOn, LAB_CROSS, labLineFor, WORD_STUDY_MIN } from "../src/lib/cross-links";
import { PUBLIC_LAB_PAGES } from "../src/lib/study-lab";
import type { Article, StudyRef } from "../src/lib/articles";

let fails = 0;
let checks = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};
const root = path.join(import.meta.dirname, "..");
const src = (f: string) => readFileSync(path.join(root, f), "utf8");

// hrefs and wording
ok(LAB_CROSS.href === "/study-lab" && LAB_CROSS.name === "Study lab", "the Study lab pill goes to /study-lab");
ok(ARTICLES_CROSS.href === "/articles" && ARTICLES_CROSS.name === "Articles", "the Articles pill goes to /articles");

// Library Across: no links (the pages redirect or 404 there)
ok(crossLinksOn("scriptures") && !crossLinksOn("library"), "links show on Verses Across only");
const articlesPage = src("src/app/articles/page.tsx");
const slugPage = src("src/app/articles/[slug]/page.tsx");
const labPage = src("src/app/study-lab/page.tsx");
ok(/SITE_SIDE !== "scriptures"\) permanentRedirect\(`\$\{ORIGINS\.scriptures\}\/articles`\)/.test(articlesPage), "library: /articles redirects to Verses Across (so no link there)");
ok(/SITE_SIDE !== "scriptures"\) permanentRedirect\(/.test(slugPage), "library: an article redirects to Verses Across");
ok(/SITE_SIDE !== "scriptures"\) notFound\(\)/.test(labPage), "library: /study-lab is a 404 (so no link there)");
for (const t of PUBLIC_LAB_PAGES) {
  const f = `src/app${t.href}/page.tsx`;
  ok(/SITE_SIDE !== "scriptures"\) notFound\(\)/.test(src(f)), `library: ${t.href} is a 404 too`);
}

// the landings: the pill, gated, a plain Link (no new client state), pages still server components
const landing = src("src/components/articles-landing.tsx");
const lab = src("src/components/study-lab-landing.tsx");
// (round 2, my brother on hub e81cf735: "Forgot to remove that 'Study lab: Hands-on tools for going deeper' button"; the
// top bar's Articles | Study lab tabs lead there, as on the Study lab landing)
ok(!/LAB_CROSS|<CrossLink/.test(landing), "Articles landing: no Study lab pill (the top bar's tabs lead there)");
// (v4, my brother on hub 2e7c22cb: "remove 'articles: essays that read across traditions' button"; the lab top bar's
// Articles | Study lab tabs already lead there)
ok(!/ARTICLES_CROSS|<CrossLink/.test(lab), "Study lab landing: no Articles pill (the top bar's tabs lead there)");
const bits = src("src/components/landing-bits.tsx");
const crossAt = bits.indexOf("export function CrossLink");
const crossEnd = bits.indexOf("\nexport ", crossAt + 1);
const cross = bits.slice(crossAt, crossEnd < 0 ? undefined : crossEnd);
ok(/<Link\s+href=\{href\}/.test(cross) && !/useState|useEffect|onClick/.test(cross), "CrossLink is a plain Link with no client state");
ok(articlesPage.includes("<ArticlesLanding") && !articlesPage.startsWith('"use client"'), "/articles is still a server page");
ok(labPage.includes("<StudyLabLanding") && !labPage.startsWith('"use client"'), "/study-lab is still a server page");

// the lab's top bar
const bar = src("src/components/lab-top-bar.tsx");
// (the Articles | Study lab tabs replaced the bar's Articles link, hub 531db170)
ok(!/ARTICLES_CROSS/.test(bar) && /section=\{\{ here: "lab"/.test(bar), "lab top bar: no Articles link; the section tabs instead");
ok(/\{more\}\s*<\/HomeAndBack>/.test(src("src/components/article-top-bar.tsx")), "SlimTopBar puts `more` after the all link");

// the end of an article
const study = src("src/components/article-study.tsx");
ok(/const lab = crossLinksOn\(SITE_SIDE\) \? labLineFor\(article, depth\) : null;/.test(study) && /<Link href=\{lab\.href\}/.test(study), "Further study ends with the lab line, gated");

const word = (lang: string, i: number): StudyRef => ({ key: `w:${lang}${i}`, kind: "word", label: `${lang}${i}`, lang });
const art = (study: StudyRef[], series?: string) => ({ series, tiers: { medium: { study } } }) as unknown as Pick<Article, "series" | "tiers">;
const heb = (n: number) => Array.from({ length: n }, (_, i) => word(i % 2 ? "Greek" : "Hebrew", i));
const other = (n: number) => Array.from({ length: n }, (_, i) => word("Sanskrit", i));

ok(labLineFor(art([], "Pop culture Bible"), "medium").href === "/pop-culture-bible", "a Pop culture Bible article -> Pop culture Bible");
ok(labLineFor(art(heb(WORD_STUDY_MIN)), "medium").href === "/word-journeys", `${WORD_STUDY_MIN} Hebrew/Greek words -> Word journeys`);
ok(labLineFor(art(heb(WORD_STUDY_MIN - 1)), "medium").href === "/study-lab", "fewer Hebrew/Greek words -> the Study lab");
ok(labLineFor(art([...heb(4), ...other(4)]), "medium").href === "/word-journeys", "half the words Hebrew/Greek is a word study");
ok(labLineFor(art([...heb(4), ...other(5)]), "medium").href === "/study-lab", "mostly other languages -> the Study lab");
ok(labLineFor(art(heb(6)), "long").href === "/study-lab", "the signal is this depth's study guide only");
ok(labLineFor(art([]), "medium").text === "More ways in: the Study lab", "the plain line reads More ways in: the Study lab");

// the real published articles: every line goes to a public lab page or the lab itself
const index = JSON.parse(src("public/articles/index.json")) as { slug: string; status: string }[];
const hrefs = new Set<string>([LAB_CROSS.href, ...PUBLIC_LAB_PAGES.map((p) => p.href)]);
const seen: string[] = [];
for (const s of index.filter((a) => a.status === "published")) {
  const a = JSON.parse(src(`public/articles/${s.slug}.json`)) as Article;
  for (const d of Object.keys(a.tiers) as (keyof Article["tiers"])[]) {
    const line = labLineFor(a, d);
    ok(hrefs.has(line.href), `${s.slug} (${d}) -> ${line.href} is a public lab page`);
    seen.push(`${s.slug}/${d}:${line.href}`);
  }
}
ok(seen.some((x) => x.startsWith("clean-vs-pure/") && x.endsWith(":/word-journeys")), "Clean vs pure (a Hebrew/Greek word study) -> Word journeys");
ok(seen.some((x) => x.startsWith("pop-") && x.endsWith(":/pop-culture-bible")), "a Pop culture Bible article -> its tool");

console.log(`${checks - fails}/${checks} checks passed`);
for (const x of seen) if (!x.endsWith(":/study-lab")) console.log(`  tool line: ${x}`);
if (fails) process.exit(1);

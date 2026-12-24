import type { Metadata } from "next";
import Link from "next/link";
import data from "../../../data/bible-differences.json";
import { permanentRedirect } from "next/navigation";
import { chapterTitle, findBook, readHref } from "@/lib/catalog";
import { ORIGINS, SITE_SIDE } from "@/lib/site";
import { pageMetadata } from "@/lib/page-meta";
import { Fact, HeroPainting, InfoHero, InfoPage, InfoSection, JumpLink, ScrollRow } from "@/components/info-page";
import { hueVars, type HueName } from "@/lib/info-pages";

// (title toward how people search for it: docs/seo-plan.md 2.2 #4 and quick win 9)
export const metadata: Metadata = pageMetadata({
  title: "Bible verses missing from modern translations (KJV vs modern)",
  ogTitle: "Why Bibles differ: verses missing from modern translations",
  description:
    "Matthew 17:21, the end of Mark, the woman taken in adultery, 1 John 5:7: the New Testament verses English Bibles print differently, the KJV, WEB and ASV side by side, and why.",
  path: "/differences",
  type: "article",
});

type Verse = { v: string; t: string };
type Item = {
  id: string;
  group: string;
  book: string;
  chapter: number;
  from: number;
  to?: number;
  through?: string;
  note: string;
  parallel?: string;
  texts: Record<string, Verse[] | null>;
  missingIn: string[];
  more: boolean;
  elsewhere?: Record<string, string>;
};
const GROUPS = data.groups as { id: string; title: string; intro: string }[];
const ITEMS = data.items as Item[];
const SHOWN = [
  ["kjv", "KJV", "King James Version (1769), from the Textus Receptus"],
  ["web", "WEB", "World English Bible, from the Majority Text"],
  ["asv", "ASV", "American Standard Version (1901), from the Greek of the oldest manuscripts (the 1881 revisers’ text)"],
] as const;
const a = "underline underline-offset-2 hover:text-ink";

/** "Matthew 17:21", "Mark 16:9–20", "John 7:53–8:11" */
function label(it: Item) {
  const name = chapterTitle(findBook("bible", it.book), it.chapter, it.book);
  return `${name}:${it.from}${it.through ? `–${it.through}` : it.to && it.to !== it.from ? `–${it.to}` : ""}`;
}
function parallelLabel(p: string) {
  const [book, ch, v] = p.split("/");
  return { href: readHref({ work: "bible", book, chapter: Number(ch) }, ["kjv", "web", "asv"], v), text: `${chapterTitle(findBook("bible", book), Number(ch), book)}:${v}` };
}

/** Each part's colour (its head, its band, its entries' edge), and each Bible's (its label on every entry: a key that holds down the page). */
const GROUP_HUE: Record<string, HueName> = { added: "rose", passages: "violet", moved: "green" };
const VERSION_HUE: Record<string, HueName> = { kjv: "gold", web: "teal", asv: "blue" };
const hueOfGroup = (id: string): HueName => GROUP_HUE[id] ?? "rose";
/** The versions an entry is missing from (less those that print it elsewhere). */
const notIn = (it: Item) => it.missingIn.filter((v) => !it.elsewhere?.[v]);

/**
 * Phase 1 of TX (ROADMAP): the New Testament verses English Bibles print differently, the KJV, WEB and ASV side
 * by side, with a short note on why (data/bible-differences.json, built by scripts/build-differences.mts).
 * A verse listed here has a small "Not in every Bible" mark in the reader that links to its entry (the entry is lit
 * on arrival: info-page.tsx InfoPage).
 *
 * The facelift (my brother, hub 9a91230c; src/components/info-page.tsx): the three Bibles as cards in their colours at
 * the top, the three parts as fact cards with their counts (the way in on a phone; the rail on a computer), each part's
 * entries edged in its colour without boxes, a row of the part's verses to jump to on a computer, and the three texts
 * side by side (on a phone a short row that scrolls sideways, so an entry is one text tall). Every word as it was.
 */
export default function DifferencesPage() {
  if (SITE_SIDE !== "scriptures") permanentRedirect(`${ORIGINS.scriptures}/differences`); // a Verses Across page
  return (
    <InfoPage
      fallback="/"
      wash="differences"
      railOnPhone={false}
      sections={GROUPS.map((g) => ({ id: g.id, label: g.title }))}
      hero={
        <InfoHero
          kicker="Verses Across"
          title="Why Bibles differ"
          aside={
            <div className="space-y-4">
              <HeroPainting src="/lab-img/tools/translation-lab.webp" width={1216} height={832} hue="gold" className="hidden aspect-[16/9] lg:block" />
              {/* the three parts, with how many entries each has: each a way to its part (on a phone the only one) */}
              <nav aria-label="Parts of this page" className="ip-facts ip-facts-3">
                {GROUPS.map((g) => (
                  <Fact key={g.id} to={g.id} hue={hueOfGroup(g.id)} big={ITEMS.filter((it) => it.group === g.id).length} small={g.title} />
                ))}
              </nav>
            </div>
          }
        >
          <p className="text-ink">
            No original manuscript of the New Testament survives; we have thousands of copies, and they don&rsquo;t all agree.
            Translators choose which Greek text to follow, so some Bibles have verses others leave out. Here are the best-known
            differences, three Bibles side by side:
          </p>
          <ul className="ip-versions">
            {SHOWN.map(([id, abbr, what]) => (
              <li key={abbr} style={hueVars(VERSION_HUE[id])}>
                <strong className="ip-ver-abbr">{abbr}</strong>
                <span className="sr-only">: </span>
                <span className="ip-ver-what">{what}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-faint">
            The notes were written with AI (Claude) from standard reference works on the manuscripts and checked against the
            texts on this site; they describe what the manuscripts contain without taking sides. More is coming: pages on the
            manuscripts themselves and on how the canon was formed.
          </p>
        </InfoHero>
      }
    >
      {GROUPS.map((g) => {
        const items = ITEMS.filter((it) => it.group === g.id);
        return (
          // Each part folds away (ticket ff8c9d5b); a link to an entry inside opens it (PageChrome).
          <InfoSection key={g.id} id={g.id} title={g.title} hue={hueOfGroup(g.id)} wide>
            <p className="ip-measure">{g.intro}</p>
            {/* the part's verses, to jump to (a computer: a phone scrolls past them quickly anyway) */}
            {items.length > 2 && (
              <nav aria-label={`Verses in ${g.title}`} className="ip-refs">
                {items.map((it) => (
                  <JumpLink key={it.id} to={it.id} className="ip-ref">
                    {label(it)}
                  </JumpLink>
                ))}
              </nav>
            )}
            <div className="ip-items">
              {items.map((it) => (
                <article key={it.id} id={it.id} tabIndex={-1} aria-labelledby={`${it.id}-ref`} className="ip-item lab-flash scroll-mt-20 outline-none">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <h3 id={`${it.id}-ref`} className="font-serif text-xl font-semibold text-ink">
                      {label(it)}
                    </h3>
                    {notIn(it).length > 0 && (
                      <span className="ip-notin text-xs">
                        Not in:{" "}
                        {notIn(it)
                          .map((v) => v.toUpperCase())
                          .join(", ")}
                      </span>
                    )}
                  </div>
                  <p>{it.note}</p>
                  <ScrollRow className="ip-trio" label={`${label(it)}: the KJV, WEB and ASV side by side`}>
                    {SHOWN.map(([id, abbr]) => {
                      const t = it.texts[id];
                      return (
                        <div key={id} className={`ip-ver ${t ? "" : "ip-ver-none"}`} style={hueVars(VERSION_HUE[id])}>
                          <p className="ip-ver-label">{abbr}</p>
                          {t ? (
                            <p className="font-serif text-[0.95rem] leading-relaxed text-ink">
                              {t.map((x) => (
                                <span key={x.v}>
                                  <sup className="mr-0.5 font-sans text-[10px] font-semibold text-accent">{x.v}</sup>
                                  {x.t}{" "}
                                </span>
                              ))}
                              {it.more && <span className="text-faint">…</span>}
                            </p>
                          ) : it.elsewhere?.[id] ? (
                            <p className="text-sm italic text-faint">Printed elsewhere ({it.elsewhere[id]})</p>
                          ) : (
                            <p className="text-sm italic text-faint">Not in this Bible (the verse number is skipped)</p>
                          )}
                        </div>
                      );
                    })}
                  </ScrollRow>
                  <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    <Link
                      href={readHref({ work: "bible", book: it.book, chapter: it.chapter }, ["kjv", "web", "asv"], String(it.from))}
                      className="ip-go font-medium text-accent-text"
                    >
                      Read it in context <span aria-hidden className="ip-go-arrow">→</span>
                    </Link>
                    {it.parallel && (
                      <span>
                        Compare{" "}
                        <Link href={parallelLabel(it.parallel).href} className={a}>
                          {parallelLabel(it.parallel).text}
                        </Link>
                      </span>
                    )}
                  </p>
                </article>
              ))}
            </div>
          </InfoSection>
        );
      })}
    </InfoPage>
  );
}

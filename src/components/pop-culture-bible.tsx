"use client";
/**
 * Pop culture Bible (hidden study page, asked for by my brother, Nov 28): everyday sayings, Bible themes in films,
 * book titles, films and shows, and songs that come from the Bible, a "Did you know?" strip of sayings people think
 * are biblical, and deep dives (essay-style readings of one film, starting with Terminator 2). Each entry links to its
 * verses in the reader (KJV). Data: src/lib/pop-culture.ts and src/lib/deep-dives.ts, every reference checked
 * against the KJV on disk. First version: more ideas to come.
 *
 * Each deep dive is also an article (/articles/pop-<id>, hub 70070689): its "Read it as an article" link shows once
 * that article is published, and the article links back here to #dd-<id>, which opens that deep dive.
 * A deep dive with a releaseDate (deep-dives.ts) stays off this page until 7 AM ET that day; a founder's device sees it
 * early, marked as a preview. One with a book on Library Across links to it.
 *
 * Second version (hub e9c34341, my brother's "complete update and refresh", Dec 23; docs/pop-culture-v2.md): every
 * kind is a tab with its count (Sayings, Did you know?, Beyond the Bible, films, books, songs, deep dives), the asked
 * kinds filter by answer (It's there / Close / Not there), each card carries its answer, a Share button and links on
 * (deep dive, article, theme), and ?tab= / ?q= in the address open the page where a shared link left it.
 */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { POP_SECTIONS, type PopItem, type PopRef } from "@/lib/pop-culture";
import { ASKED, POP_PAGES, VERDICT_LABEL, VERSION_NOTE, popAnswer, popPage, popPagePath, popPageTitle, popVerdict, type PopVerdict } from "@/lib/pop-pages";
import { shareLink } from "@/lib/share-link";
import { DEEP_DIVES, isReleased, libraryBookHref, releaseLabel, type DeepDive } from "@/lib/deep-dives";
import { LabTopBar } from "./lab-top-bar";
import { RefText, foundRef, RefLink } from "./ref-link";

const KJV = ["kjv"];
const isBible = (r: PopRef) => !r.work || r.work === "bible";
/** "Matthew 5:39-41" with verse "39": the card shows the whole range the label names. */
const refOf = (r: PopRef) =>
  foundRef({ work: r.work, book: r.book, chapter: r.chapter, verse: r.verse, endVerse: r.verse ? /:\d+\s?[-–](\d+)$/.exec(r.label)?.[1] : undefined }, r.label);

/** The items with a page of their own (/pop-culture-bible/<id>: the sayings and the "Did you know?" ones). */
const HAS_PAGE = new Set(POP_PAGES.map((p) => p.item.id));
/** An item's title, linked to its own page when it has one. */
function ItemTitle({ item }: { item: PopItem }) {
  return HAS_PAGE.has(item.id) ? (
    <Link href={popPagePath(item.id)} className="hover:text-accent hover:underline">
      {item.title}
    </Link>
  ) : (
    <>{item.title}</>
  );
}

const FACTS = POP_SECTIONS.filter((s) => s.id === "facts")[0];
/** How many "Did you know?" cards the strip shows before "See all". */
const STRIP = 8;
type Tab = string; // a section id, or "dives"
const TAB_IDS = POP_SECTIONS.map((s) => s.id).concat(["dives"]);

const fold = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, " ");
const haystack = (i: PopItem) =>
  fold([i.title, i.ask ?? "", i.by ?? "", i.note, i.kjv ?? "", i.quote ?? "", i.source ?? "", ...i.refs.map((r) => r.label)].join(" "));
/** An item's answer mark (null for films, books and songs). */
const verdictOf = (i: PopItem): PopVerdict | null => {
  const p = popPage(i.id);
  return p ? popVerdict(p) : null;
};
/** Share one card: its own page's address through the share sheet, or copied (the button says so). */
function ShareItem({ item }: { item: PopItem }) {
  const [said, setSaid] = useState<string | null>(null);
  const p = popPage(item.id);
  if (!p) return null;
  const share = async () => {
    const url = window.location.origin + popPagePath(item.id);
    const title = popPageTitle(p);
    const r = await shareLink({ title, text: `${title} ${popAnswer(p)}`, url });
    if (r === "shared") return;
    if (r === "failed") {
      window.prompt("Copy this link:", url);
      return;
    }
    setSaid("Link copied");
    setTimeout(() => setSaid(null), 2200);
  };
  return (
    <button type="button" onClick={() => void share()} className="inline-flex min-h-11 items-center px-1 text-sm text-accent hover:underline" title="Send a link to this card">
      <span aria-live="polite">{said ?? "Share"}</span>
    </button>
  );
}
const diveHaystack = (d: DeepDive) =>
  fold([d.title, d.by, d.intro, ...d.parts.map((p) => [p.heading, ...p.paragraphs, ...p.refs.map((r) => r.label)].join(" "))].join(" "));

function VerseLinks({ refs }: { refs: PopRef[] }) {
  if (!refs.length) return null;
  return (
    <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
      <span className="text-faint">{refs.every(isBible) ? "Read the verse:" : "Read it:"}</span>
      {refs.map((r) => (
        <RefLink key={r.label} r={refOf(r)} versions={isBible(r) ? KJV : r.version ? [r.version] : undefined} className="text-accent hover:underline" />
      ))}
    </p>
  );
}

/** A non-Bible quote, with the translation it is copied from. */
function Quote({ item }: { item: PopItem }) {
  const o = item.refs.find((r) => !isBible(r));
  if (!item.quote || !o) return null;
  const tr = o.version ? VERSION_NOTE[o.version] : "";
  return (
    <p className="mt-2 border-l-2 border-line pl-3 font-serif text-sm italic text-muted">
      &ldquo;{item.quote}&rdquo; <span className="not-italic text-faint">({o.label}{tr ? `, ${tr}` : ""})</span>
    </p>
  );
}

/** Links on from a card: its own page, the deep dive, an article once published, a theme. */
function GoFurther({ item, articles, openDive }: { item: PopItem; articles: string[]; openDive: (id: string) => void }) {
  const dive = item.dive && DEEP_DIVES.some((d) => d.id === item.dive && isReleased(d)) ? item.dive : undefined;
  const article = item.article && articles.includes(item.article) ? item.article : undefined;
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-4 text-sm">
      {dive && (
        <button type="button" onClick={() => openDive(dive)} className="inline-flex min-h-11 items-center text-accent hover:underline">
          Deep dive →
        </button>
      )}
      {article && (
        <Link href={`/articles/${article}`} className="inline-flex min-h-11 items-center text-accent hover:underline">
          Article →
        </Link>
      )}
      {item.theme && (
        <Link href={`/themes/${item.theme}`} className="inline-flex min-h-11 items-center text-accent hover:underline">
          Theme →
        </Link>
      )}
      <ShareItem item={item} />
    </p>
  );
}

function Basis({ basis }: { basis?: PopItem["basis"] }) {
  if (!basis) return null;
  return basis !== "reading" ? (
    <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">{basis === "author" ? "The author said so" : "The makers said so"}</span>
  ) : (
    <span className="rounded-full border border-line px-2 py-0.5 text-xs text-muted">A common reading</span>
  );
}

type CardLinks = { articles: string[]; openDive: (id: string) => void };

function ItemCard({ item, section, articles, openDive }: { item: PopItem; section?: string } & CardLinks) {
  const asked = !!item.ask || !!verdictOf(item);
  const answer = asked ? popAnswer(popPage(item.id)!) : "";
  return (
    <li className="rounded-2xl border border-line bg-panel p-4">
      {section && <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-faint">{section}</p>}
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-serif text-lg font-semibold text-ink"><ItemTitle item={item} /></h3>
        <Basis basis={item.basis} />
      </div>
      {item.by && <p className="text-sm text-muted">{item.by}</p>}
      {answer && <p className="mt-1 font-medium text-ink">{answer}</p>}
      <p className="mt-1 text-ink"><RefText text={item.note} /></p>
      <Quote item={item} />
      {item.kjv && (
        <p className="mt-2 border-l-2 border-line pl-3 font-serif text-sm italic text-muted">
          &ldquo;{item.kjv}&rdquo; <span className="not-italic text-faint">(KJV)</span>
        </p>
      )}
      <VerseLinks refs={item.refs} />
      {item.source && <p className="mt-1 text-xs text-faint">Source: {item.source}</p>}
      <GoFurther item={item} articles={articles} openDive={openDive} />
    </li>
  );
}

function FactStrip({ seeAll }: { seeAll: () => void }) {
  return (
    <section aria-label="Did you know?" className="space-y-2">
      <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Did you know?</h2>
      <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2">
        {FACTS.items.slice(0, STRIP).map((f) => (
          <li key={f.id} className="w-72 shrink-0 snap-start rounded-2xl border border-line bg-raised p-4">
            <p className="font-serif font-semibold text-ink"><ItemTitle item={f} /></p>
            <p className="mt-1 text-sm text-muted"><RefText text={f.note} /></p>
            {f.kjv && (
              <p className="mt-2 font-serif text-sm italic text-muted">
                &ldquo;{f.kjv}&rdquo; <span className="not-italic text-faint">(KJV)</span>
              </p>
            )}
            <VerseLinks refs={f.refs} />
          </li>
        ))}
        <li className="flex w-40 shrink-0 snap-start items-center justify-center">
          <button type="button" onClick={seeAll} className="min-h-11 rounded-xl border border-line px-3 text-sm text-accent hover:bg-raised">
            See all {FACTS.items.length} →
          </button>
        </li>
      </ul>
    </section>
  );
}

function DeepDiveView({ dive, asArticle }: { dive: DeepDive; asArticle: boolean }) {
  return (
    <article id={`dd-${dive.id}`} className="scroll-mt-16 space-y-4 rounded-2xl border border-line bg-panel p-4 sm:p-6">
      <header className="space-y-1">
        {!isReleased(dive) && (
          <p className="text-xs font-semibold uppercase tracking-wide text-accent">
            Preview: public on {releaseLabel(dive.releaseDate ?? "")}; only a founder&rsquo;s device sees it now
          </p>
        )}
        <h3 className="font-serif text-2xl font-semibold text-ink">{dive.title}</h3>
        <p className="text-sm text-muted">{dive.by}</p>
        {asArticle && (
          <p className="text-sm">
            <Link href={`/articles/pop-${dive.id}`} className="text-accent hover:underline">
              Read it as an article →
            </Link>
          </p>
        )}
        {dive.book && (
          <p className="text-sm">
            <a href={libraryBookHref(dive.book)} className="text-accent hover:underline">
              Read {dive.book.name} free on Library Across →
            </a>
          </p>
        )}
      </header>
      <p className="text-ink"><RefText text={dive.intro} /></p>
      {dive.parts.map((p) => (
        <section key={p.heading} className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="font-serif text-lg font-semibold text-ink">{p.heading}</h4>
            {p.reading && <span className="rounded-full border border-line px-2 py-0.5 text-xs text-muted">Interpretation</span>}
          </div>
          {p.paragraphs.map((t, i) => (
            <p key={i} className="text-ink">
              {t}
            </p>
          ))}
          <VerseLinks refs={p.refs} />
        </section>
      ))}
      <p className="border-t border-line pt-3 text-sm text-faint"><RefText text={dive.note} /></p>
    </article>
  );
}

function DeepDives({ dives, open, setOpen, articleDives, ready }: { dives: DeepDive[]; open: string; setOpen: (id: string) => void; articleDives: string[]; ready: boolean }) {
  // a deep dive asked for (#dd-<id>) that isn't public yet: say when it will be, rather than open another
  const waiting = ready && !dives.some((d) => d.id === open) ? DEEP_DIVES.find((d) => d.id === open && d.releaseDate) : undefined;
  const shown = waiting ? undefined : (dives.filter((d) => d.id === open)[0] ?? dives[0]);
  return (
    <div className="space-y-4">
      <p className="text-muted">Longer readings of one film or book at a time: the Bible themes and motifs in its story, with the verses they echo. Each deep dive discusses the whole story, including the ending.</p>
      {dives.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {dives.map((d) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={shown?.id === d.id}
              onClick={() => setOpen(d.id)}
              className={`min-h-11 rounded-full border px-3 text-sm ${shown?.id === d.id ? "border-accent bg-accent text-accent-ink" : "border-line text-muted hover:bg-raised"}`}
            >
              {d.title}
            </button>
          ))}
        </div>
      )}
      {waiting && (
        <p id={`dd-${waiting.id}`} className="scroll-mt-16 rounded-2xl border border-line bg-panel p-4 text-ink">
          This deep dive goes public on {releaseLabel(waiting.releaseDate ?? "")}.
        </p>
      )}
      {shown && <DeepDiveView dive={shown} asArticle={articleDives.includes(shown.id)} />}
      <p className="text-sm text-muted">More deep dives coming. Got a film in mind? Suggest one and it may be next.</p>
    </div>
  );
}

/**
 * The deep dives this device shows. `released` comes from the server (src/app/pop-culture-bible/page.tsx), as of when
 * the page was rendered or built; the browser then re-checks each release date (7 AM ET) with its own clock. A
 * founder's device (the private lab's Founder badge, founder-gate.tsx) also sees the ones still waiting, as previews.
 */
function useShownDives(released: string[]): { dives: DeepDive[]; ready: boolean } {
  const [open, setOpen] = useState(released);
  const [founder, setFounder] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the release check needs this device's clock, after hydration
    setOpen(DEEP_DIVES.filter((d) => isReleased(d)).map((d) => d.id));
    if (DEEP_DIVES.every((d) => isReleased(d))) {
      setReady(true);
      return;
    }
    let live = true;
    void import("@/lib/issued-badges")
      .then((m) => m.keptFounder())
      .then(
        (b) => {
          if (!live) return;
          setFounder(!!b);
          setReady(true);
        },
        () => live && setReady(true),
      );
    return () => {
      live = false;
    };
  }, []);
  const dives = useMemo(() => DEEP_DIVES.filter((d) => founder || open.includes(d.id)), [founder, open]);
  return { dives, ready };
}

/** Answer filter for the asked kinds (Sayings, Did you know?, Beyond the Bible). */
type Filter = "all" | PopVerdict;
/** Each kind's count per answer, for the filter's buttons. */
const COUNTS: Record<string, Record<Filter, number>> = { none: { all: 0, yes: 0, close: 0, no: 0 } };
for (const s of POP_SECTIONS) {
  const c: Record<Filter, number> = { all: 0, yes: 0, close: 0, no: 0 };
  for (const i of s.items) {
    c.all++;
    const v = verdictOf(i);
    if (v) c[v]++;
  }
  COUNTS[s.id] = c;
}

export function PopCultureBible({ articleDives = [], articles = [], released }: { articleDives?: string[]; articles?: string[]; released: string[] }) {
  const { dives, ready } = useShownDives(released);
  const [tab, setTabState] = useState<Tab>("sayings");
  const [filter, setFilter] = useState<Filter>("all");
  const setTab = (t: Tab) => {
    setTabState(t);
    setFilter("all");
  };
  const [dive, setDive] = useState(DEEP_DIVES.length ? DEEP_DIVES[0].id : "");
  const [scrollTo, setScrollTo] = useState("");
  const [q, setQ] = useState("");
  // ?tab=<kind> and ?q=<words> (a shared link, an item page's breadcrumb): open the page there
  useEffect(() => {
    const u = new URLSearchParams(window.location.search);
    const t = u.get("tab");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    if (t && TAB_IDS.indexOf(t) >= 0) setTabState(t);
    const q0 = u.get("q");
    if (q0) setQ(q0.slice(0, 80));
  }, []);
  // ... and keep the address in step, so the page can be shared as it is (no new history entries). Debounced: Safari
  // throws after 100 replaceState calls in 30 seconds, and a search box would get there typing (Fable, Dec 23).
  useEffect(() => {
    const t = setTimeout(() => {
      const u = new URLSearchParams(window.location.search);
      if (tab === "sayings") u.delete("tab");
      else u.set("tab", tab);
      if (q.trim()) u.set("q", q.trim());
      else u.delete("q");
      const s = u.toString();
      const next = window.location.pathname + (s ? `?${s}` : "") + window.location.hash;
      if (next === window.location.pathname + window.location.search + window.location.hash) return;
      try {
        window.history.replaceState(window.history.state, "", next);
      } catch {
        // too many in a row (Safari's limit): the address catches up on the next change
      }
    }, 400);
    return () => clearTimeout(t);
  }, [tab, q]);
  const openDive = (id: string) => {
    setQ("");
    setTab("dives");
    setDive(id);
    setScrollTo(id);
  };
  // "#dd-<id>" (from a deep dive's article): open that deep dive and bring it into view
  useEffect(() => {
    const go = () => {
      const id = /^#dd-(.+)$/.exec(window.location.hash)?.[1];
      if (!id || !DEEP_DIVES.some((d) => d.id === id)) return;
      setQ("");
      setTab("dives");
      setDive(id);
      setScrollTo(id);
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  useEffect(() => {
    if (!scrollTo || tab !== "dives") return;
    // a preview shows once the founder check is done (useShownDives): wait for it
    const el = document.getElementById(`dd-${scrollTo}`);
    if (!el) return;
    el.scrollIntoView({ block: "start" });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- done once the deep dive is on the page
    setScrollTo("");
  }, [scrollTo, tab, dives]);
  const query = fold(q).trim();

  const results = useMemo(() => {
    if (!query) return null;
    const words = query.split(/\s+/);
    const hit = (h: string) => words.every((w) => h.indexOf(w) >= 0);
    const items: { item: PopItem; section: string }[] = [];
    for (const s of POP_SECTIONS) for (const i of s.items) if (hit(haystack(i))) items.push({ item: i, section: s.name });
    return { items, dives: dives.filter((d) => hit(diveHaystack(d))) };
  }, [query, dives]);

  const section = POP_SECTIONS.filter((s) => s.id === tab)[0];
  const tabs: [Tab, string, number][] = POP_SECTIONS.map((s) => [s.id, s.name, s.items.length] as [Tab, string, number]).concat([["dives", "Deep dives", dives.length]]);
  const asked = !!section && ASKED.has(section.id);
  const counts = section ? COUNTS[section.id] : COUNTS.none;
  const shown = section ? (filter === "all" ? section.items : section.items.filter((i) => verdictOf(i) === filter)) : [];

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
        <header className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Pop culture Bible</p>
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">Updated December 2026</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-ink">The Bible in everyday life</h1>
          <p className="text-muted">
            Sayings we use without thinking, sayings people think are in the Bible, famous lines from other traditions,
            and books, films and songs that borrow from the Bible. Each one says plainly whether it&rsquo;s really there,
            and links to where it comes from.
          </p>
        </header>

        <label className="block">
          <span className="sr-only">Search</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search sayings, quotes, films, songs or verses"
            className="min-h-11 w-full rounded-xl border border-line bg-panel px-3 text-ink placeholder:text-faint"
          />
        </label>

        {results ? (
          <section className="space-y-3" aria-live="polite">
            <p className="text-sm text-muted">
              {results.items.length + results.dives.length === 0
                ? "Nothing found. Try another word."
                : `${results.items.length + results.dives.length} found`}
            </p>
            <ul className="space-y-3">
              {results.items.map(({ item, section: s }) => (
                <ItemCard key={item.id} item={item} section={s} articles={articles} openDive={openDive} />
              ))}
              {results.dives.map((d) => (
                <li key={d.id} className="rounded-2xl border border-line bg-panel p-4">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-faint">Deep dive</p>
                  <button
                    type="button"
                    onClick={() => {
                      setQ("");
                      setTab("dives");
                      setDive(d.id);
                    }}
                    className="min-h-11 text-left font-serif text-lg font-semibold text-accent hover:underline"
                  >
                    {d.title} →
                  </button>
                  <p className="text-sm text-muted">{d.by}</p>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <>
            {tab !== "facts" && <FactStrip seeAll={() => setTab("facts")} />}

            <nav className="flex flex-wrap gap-2" aria-label="Parts of this page">
              {tabs.map(([k, t, n]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={tab === k}
                  onClick={() => setTab(k)}
                  className={`min-h-11 rounded-full border px-3 text-sm ${tab === k ? "border-accent bg-accent text-accent-ink" : "border-line text-muted hover:bg-raised"}`}
                >
                  {t} <span className={tab === k ? "opacity-80" : "text-faint"}>{n}</span>
                </button>
              ))}
            </nav>

            {tab === "dives" ? (
              <DeepDives dives={dives} open={dive} setOpen={setDive} articleDives={articleDives} ready={ready} />
            ) : section ? (
              <section className="space-y-3">
                <p className="text-muted"><RefText text={section.intro} /></p>
                {asked && (
                  <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Show by answer">
                    {(["all", "yes", "close", "no"] as Filter[]).filter((f) => f === "all" || counts[f] > 0).map((f) => (
                      <button
                        key={f}
                        type="button"
                        aria-pressed={filter === f}
                        onClick={() => setFilter(f)}
                        className={`min-h-11 rounded-xl border px-3 text-sm ${filter === f ? "border-accent text-accent" : "border-line text-muted hover:bg-raised"}`}
                      >
                        {f === "all" ? "All" : VERDICT_LABEL[f]} <span className="text-faint">{counts[f]}</span>
                      </button>
                    ))}
                  </div>
                )}
                <ul className="space-y-3">
                  {shown.map((i) => (
                    <ItemCard key={i.id} item={i} articles={articles} openDive={openDive} />
                  ))}
                </ul>
              </section>
            ) : null}
          </>
        )}

        <footer className="space-y-2 border-t border-line pt-4 text-xs text-faint">
          <p>
            Bible text: King James Version (public domain), quoted only in short phrases, exactly as written. Other texts
            are quoted briefly from the translation named, as it reads on this site. Books, films and songs are named and
            described, not quoted. Where a link to the Bible is a reading by critics or viewers
            rather than something the makers said, the page says so.
          </p>
          <p>
            <Link href="/" className="text-accent hover:underline">
              Verses Across
            </Link>
          </p>
        </footer>
      </div>
    </main>
  );
}

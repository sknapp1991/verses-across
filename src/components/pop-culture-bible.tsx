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
 */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { POP_SECTIONS, type PopItem, type PopRef } from "@/lib/pop-culture";
import { POP_PAGES, popPagePath } from "@/lib/pop-pages";
import { DEEP_DIVES, isReleased, libraryBookHref, releaseLabel, type DeepDive } from "@/lib/deep-dives";
import { LabTopBar } from "./lab-top-bar";
import { RefText, foundRef, RefLink } from "./ref-link";

const KJV = ["kjv"];
/** "Matthew 5:39-41" with verse "39": the card shows the whole range the label names. */
const refOf = (r: PopRef) => foundRef({ book: r.book, chapter: r.chapter, verse: r.verse, endVerse: r.verse ? /:\d+\s?[-–](\d+)$/.exec(r.label)?.[1] : undefined }, r.label);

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
const BROWSE = POP_SECTIONS.filter((s) => s.id !== "facts");
type Tab = string; // a section id, or "dives"

const fold = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, " ");
const haystack = (i: PopItem) => fold([i.title, i.by ?? "", i.note, i.kjv ?? "", ...i.refs.map((r) => r.label)].join(" "));
const diveHaystack = (d: DeepDive) =>
  fold([d.title, d.by, d.intro, ...d.parts.map((p) => [p.heading, ...p.paragraphs, ...p.refs.map((r) => r.label)].join(" "))].join(" "));

function VerseLinks({ refs }: { refs: PopRef[] }) {
  if (!refs.length) return null;
  return (
    <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
      <span className="text-faint">Read the verse:</span>
      {refs.map((r) => (
        <RefLink key={r.label} r={refOf(r)} versions={KJV} className="text-accent hover:underline" />
      ))}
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

function ItemCard({ item, section }: { item: PopItem; section?: string }) {
  return (
    <li className="rounded-2xl border border-line bg-panel p-4">
      {section && <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-faint">{section}</p>}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-serif text-lg font-semibold text-ink"><ItemTitle item={item} /></h3>
        <Basis basis={item.basis} />
      </div>
      {item.by && <p className="text-sm text-muted">{item.by}</p>}
      <p className="mt-1 text-ink"><RefText text={item.note} /></p>
      {item.kjv && (
        <p className="mt-2 border-l-2 border-line pl-3 font-serif text-sm italic text-muted">
          &ldquo;{item.kjv}&rdquo; <span className="not-italic text-faint">(KJV)</span>
        </p>
      )}
      <VerseLinks refs={item.refs} />
    </li>
  );
}

function FactStrip() {
  return (
    <section aria-label="Did you know?" className="space-y-2">
      <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Did you know?</h2>
      <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2">
        {FACTS.items.map((f) => (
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
              className={`min-h-9 rounded-full border px-3 text-sm ${shown?.id === d.id ? "border-accent bg-accent text-accent-ink" : "border-line text-muted hover:bg-raised"}`}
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

export function PopCultureBible({ articleDives = [], released }: { articleDives?: string[]; released: string[] }) {
  const { dives, ready } = useShownDives(released);
  const [tab, setTab] = useState<Tab>("sayings");
  const [dive, setDive] = useState(DEEP_DIVES.length ? DEEP_DIVES[0].id : "");
  const [scrollTo, setScrollTo] = useState("");
  const [q, setQ] = useState("");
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

  const section = BROWSE.filter((s) => s.id === tab)[0];
  const tabs: [Tab, string][] = BROWSE.map((s) => [s.id, s.name] as [Tab, string]).concat([["dives", "Deep dives"]]);

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
        <header className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Pop culture Bible</p>
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">First version: more ideas coming</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-ink">The Bible in everyday life</h1>
          <p className="text-muted">
            Sayings we use without thinking, and books, films and songs that borrow from the Bible. Each one links to the
            verse it comes from.
          </p>
        </header>

        <label className="block">
          <span className="sr-only">Search</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search sayings, titles, films, songs or verses"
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
                <ItemCard key={item.id} item={item} section={s} />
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
                    className="text-left font-serif text-lg font-semibold text-accent hover:underline"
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
            <FactStrip />

            <nav className="flex flex-wrap gap-2" aria-label="Parts of this page">
              {tabs.map(([k, t]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={tab === k}
                  onClick={() => setTab(k)}
                  className={`min-h-9 rounded-full border px-3 text-sm ${tab === k ? "border-accent bg-accent text-accent-ink" : "border-line text-muted hover:bg-raised"}`}
                >
                  {t}
                </button>
              ))}
            </nav>

            {tab === "dives" ? (
              <DeepDives dives={dives} open={dive} setOpen={setDive} articleDives={articleDives} ready={ready} />
            ) : section ? (
              <section className="space-y-3">
                <p className="text-muted"><RefText text={section.intro} /></p>
                <ul className="space-y-3">
                  {section.items.map((i) => (
                    <ItemCard key={i.id} item={i} />
                  ))}
                </ul>
              </section>
            ) : null}
          </>
        )}

        <footer className="space-y-2 border-t border-line pt-4 text-xs text-faint">
          <p>
            Bible text: King James Version (public domain), quoted only in short phrases, exactly as written. Books, films
            and songs are named and described, not quoted. Where a link to the Bible is a reading by critics or viewers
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

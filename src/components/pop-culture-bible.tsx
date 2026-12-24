"use client";
/**
 * Pop culture Bible (hidden study page, asked for by my brother, Nov 28): everyday sayings, Bible themes in films,
 * book titles, films and shows, and songs that come from the Bible, "Did you know?" sayings people think are biblical,
 * and deep dives (essay-style readings of one film, starting with Terminator 2). Each entry links to its
 * verses in the reader (KJV). Data: src/lib/pop-culture.ts and src/lib/deep-dives.ts, every reference checked
 * against the KJV on disk.
 *
 * Each deep dive is also an article (/articles/pop-<id>, hub 70070689): its "Read it as an article" link shows once
 * that article is published, and the article links back here to #dd-<id>, which opens that deep dive.
 * A deep dive with a releaseDate (deep-dives.ts) stays off this page until 7 AM ET that day; a founder's device sees it
 * early, marked as a preview. One with a book on Library Across links to it.
 *
 * Second version (hub e9c34341, my brother's "complete update and refresh", Dec 23; docs/pop-culture-v2.md): answers
 * on every card, a Share button and links on (deep dive, article, theme), an answer filter for the asked kinds.
 *
 * Third version (same ticket, Dec 24; docs/study-lab-design-v3.md 5.6): on ToolShell and ItemBrowser. "All" shows each
 * kind's first three, one kind shows 12 a page; a chosen card opens in a side panel from 1280px and under itself below
 * that; the deep dives are their own section. The address keeps ?g= (kind), ?p= (page) and ?q=; an older ?tab= opens
 * the same kind.
 */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { POP_SECTIONS, type PopItem, type PopRef } from "@/lib/pop-culture";
import { ASKED, POP_PAGES, VERDICT_LABEL, VERSION_NOTE, popAnswer, popPage, popPagePath, popPageTitle, popSearchText, popSectionName, popVerdict, type PopVerdict } from "@/lib/pop-pages";
import { shareLink } from "@/lib/share-link";
import { DEEP_DIVES, isReleased, libraryBookHref, releaseLabel, type DeepDive } from "@/lib/deep-dives";
import { ALL, filterItems, readListParams, writeListParams, type ListGroup } from "@/lib/lab-list";
import { ItemBrowser, type BrowserState } from "./lab/item-browser";
import { FlowSection, ToolShell, type StartStep } from "./lab/tool-shell";
import { RefText, foundRef, RefLink } from "./ref-link";

const KJV = ["kjv"];
const isBible = (r: PopRef) => !r.work || r.work === "bible";
/** "Matthew 5:39-41" with verse "39": the card shows the whole range the label names. */
const refOf = (r: PopRef) =>
  foundRef({ work: r.work, book: r.book, chapter: r.chapter, verse: r.verse, endVerse: r.verse ? /:\d+\s?[-–](\d+)$/.exec(r.label)?.[1] : undefined }, r.label);

/** The items with a page of their own (/pop-culture-bible/<id>: every item, pop-pages.ts). */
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

/** The kinds, as the browser's groups, each with a short line for its preview in "All". */
const NOTES: Record<string, string> = {
  sayings: "Everyday phrases that come from the Bible",
  facts: "Often thought to be in the Bible",
  beyond: "From other traditions, or credited to the wrong person",
  themes: "Stories that echo Bible themes",
  screen: "Bible stories and titles on screen and stage",
  books: "Titles and stories taken from the Bible",
  songs: "Songs and hymns that draw on it",
};
const GROUPS: ListGroup[] = POP_SECTIONS.map((s) => ({ id: s.id, label: s.name, note: NOTES[s.id] }));
/** "dives" is a section of its own under the list, not one of its groups (?g=dives, an older ?tab=dives). */
const DIVES = "dives";
/** The example "Start here" and the side panel open with. */
const EXAMPLE = "god-helps";
const PAGE_SIZE = 12;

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
  [d.title, d.by, d.intro, ...d.parts.map((p) => [p.heading, ...p.paragraphs, ...p.refs.map((r) => r.label)].join(" "))].join(" ");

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

/** The answer (or, for a film, book or song, whose reading it is) as a small mark on a card. */
function Mark({ item }: { item: PopItem }) {
  const v = verdictOf(item);
  if (!v) return <Basis basis={item.basis} />;
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${v === "yes" ? "bg-accent-soft text-accent" : "border border-line text-muted"}`}>{VERDICT_LABEL[v]}</span>;
}

/** One item in the list: its mark, its name and one line. Pressing it shows the whole entry. */
function ItemCard({ item, kind, on, onSelect }: { item: PopItem; kind?: string; on: boolean; onSelect: () => void }) {
  const line = item.by ?? item.refs.map((r) => r.label).join(" · ");
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onSelect}
      className={`group flex w-full grow flex-col items-start gap-1 rounded-2xl border px-3 py-2 text-left sm:py-3 outline-none transition hover:-translate-y-0.5 hover:bg-panel focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transform-none motion-reduce:transition-none ${on ? "border-accent bg-panel" : "border-transparent"}`}
    >
      {kind && <span className="text-xs font-semibold uppercase tracking-wide text-faint">{kind}</span>}
      <span className="font-serif text-base font-semibold leading-snug text-ink">{item.title}</span>
      {/* the mark and the verse (or who made it) share a line, so a phone's list stays short */}
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-snug text-faint">
        <Mark item={item} />
        {line && <span className="group-hover:text-accent">{line}</span>}
      </span>
    </button>
  );
}

/** The whole entry: in the side panel on a wide screen, under its card otherwise. */
function ItemDetail({ item, kind, articles, openDive }: { item: PopItem; kind: string } & CardLinks) {
  const asked = !!item.ask || !!verdictOf(item);
  const answer = asked ? popAnswer(popPage(item.id)!) : "";
  return (
    <div>
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-faint">{kind}</p>
      <h3 className="font-serif text-xl font-semibold leading-snug text-ink"><ItemTitle item={item} /></h3>
      {item.by && <p className="text-sm text-muted">{item.by}</p>}
      <div className="mt-1"><Mark item={item} /></div>
      {answer && <p className="mt-2 font-medium text-ink">{answer}</p>}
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
      {HAS_PAGE.has(item.id) && (
        <Link href={popPagePath(item.id)} className="inline-flex min-h-11 items-center text-sm text-accent hover:underline">
          Open its own page →
        </Link>
      )}
    </div>
  );
}

function DeepDiveView({ dive, asArticle }: { dive: DeepDive; asArticle: boolean }) {
  return (
    <article id={`dd-${dive.id}`} tabIndex={-1} className="scroll-mt-16 space-y-4 rounded-2xl border border-line bg-panel p-4 sm:p-6">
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

function DeepDives({ dives, open, setOpen, articleDives, ready, query }: { dives: DeepDive[]; open: string; setOpen: (id: string) => void; articleDives: string[]; ready: boolean; query: string }) {
  // a deep dive asked for (#dd-<id>) that isn't public yet: say when it will be, rather than open another
  const waiting = ready && !dives.some((d) => d.id === open) ? DEEP_DIVES.find((d) => d.id === open && d.releaseDate) : undefined;
  const shown = dives.filter((d) => d.id === open)[0];
  // the list's own search rule, so both halves of the page agree
  const hit = (h: string) => filterItems([h], query, (x) => x).length > 0;
  const listed = query ? dives.filter((d) => hit(diveHaystack(d))) : dives;
  return (
    <div className="space-y-4">
      {listed.length === 0 && <p className="text-muted">No deep dive matches your search.</p>}
      <ul className="grid grid-cols-2 gap-2 md:grid-cols-3 2xl:grid-cols-4">
        {listed.map((d) => (
          <li key={d.id}>
            <button
              type="button"
              aria-expanded={shown?.id === d.id}
              onClick={() => setOpen(shown?.id === d.id ? "" : d.id)}
              className={`flex h-full min-h-11 w-full flex-col rounded-2xl border px-3 py-3 text-left outline-none transition hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transform-none motion-reduce:transition-none ${shown?.id === d.id ? "border-accent bg-panel" : "border-transparent bg-panel"}`}
            >
              <span className="font-serif font-semibold leading-snug text-ink">{d.title}</span>
              <span className="text-xs text-faint">{d.by}</span>
            </button>
          </li>
        ))}
      </ul>
      {waiting && (
        <p id={`dd-${waiting.id}`} tabIndex={-1} className="scroll-mt-16 rounded-2xl bg-panel p-4 text-ink">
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
const ANSWER_FILTERS: Filter[] = ["all", "yes", "close", "no"];

/** A screen wide enough for the side panel (the same 1280px as ToolShell's third column). */
const WIDE = "(min-width: 1280px)";
function useWide() {
  return useSyncExternalStore(
    (changed) => {
      const m = window.matchMedia(WIDE);
      m.addEventListener("change", changed);
      return () => m.removeEventListener("change", changed);
    },
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
}

export function PopCultureBible({ articleDives = [], articles = [], released }: { articleDives?: string[]; articles?: string[]; released: string[] }) {
  const { dives, ready } = useShownDives(released);
  const wide = useWide();
  // where the list is (ItemBrowser reports it); `epoch` remounts it there when something outside moves it
  const [view, setView] = useState<BrowserState>({ group: ALL, page: 1, query: "" });
  const [epoch, setEpoch] = useState(0);
  const [answer, setAnswer] = useState<Filter>("all");
  const [sel, setSel] = useState("");
  const [dive, setDive] = useState("");
  const [scrollTo, setScrollTo] = useState("");

  const jump = useCallback((next: BrowserState) => {
    setView(next);
    setEpoch((n) => n + 1);
  }, []);
  // (the list is left as it is: remounting it would drop the focused "Deep dive" button; focus moves to the dive)
  const openDive = useCallback((id: string) => {
    setDive(id);
    setScrollTo(`dd-${id}`);
  }, []);
  /** Show one item: its kind, its page, opened. */
  const reveal = (id: string) => {
    const p = popPage(id);
    if (!p) return;
    const at = POP_PAGES.filter((x) => x.section === p.section).findIndex((x) => x.item.id === id);
    setAnswer("all");
    setSel(id);
    jump({ group: p.section, page: Math.floor(at / PAGE_SIZE) + 1, query: "" });
    setScrollTo(wide ? "pop-list" : `pop-card-${id}`);
  };

  // ?g= ?p= ?q= (and an older ?tab=): open the page where a shared link left it
  useEffect(() => {
    const u = new URLSearchParams(window.location.search);
    const ids = POP_SECTIONS.map((s) => s.id).concat([DIVES]);
    const at = readListParams(window.location.search, ids);
    const tab = u.get("tab");
    const group = u.get("g") === null && tab && ids.indexOf(tab) >= 0 ? tab : at.group;
    const query = (u.get("q") ?? "").slice(0, 80);
    if (group === DIVES) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
      setDive((d) => d || (DEEP_DIVES[0]?.id ?? ""));
      setScrollTo("deep-dives");
    }
    const g = group === DIVES ? ALL : group;
    if (g !== ALL || at.page > 1 || query) jump({ group: g, page: at.page, query });
  }, [jump]);
  // ... and keep the address in step, so the page can be shared as it is (no new history entries). Debounced: Safari
  // throws after 100 replaceState calls in 30 seconds, and a search box would get there typing (Fable, Dec 23).
  const diving = !!dive && view.group === ALL && !view.query;
  useEffect(() => {
    const t = setTimeout(() => {
      const u = new URLSearchParams(window.location.search);
      u.delete("tab");
      if (view.query.trim()) u.set("q", view.query.trim());
      else u.delete("q");
      const s = writeListParams(u.toString(), diving ? DIVES : view.group, view.page);
      // an open deep dive is named, so a shared link reopens that one; a closed one is dropped
      const hash = dive ? `#dd-${dive}` : window.location.hash.indexOf("#dd-") === 0 ? "" : window.location.hash;
      const next = window.location.pathname + s + hash;
      if (next === window.location.pathname + window.location.search + window.location.hash) return;
      try {
        window.history.replaceState(window.history.state, "", next);
      } catch {
        // too many in a row (Safari's limit): the address catches up on the next change
      }
    }, 400);
    return () => clearTimeout(t);
  }, [view, diving, dive]);
  // "#dd-<id>" (from a deep dive's article): open that deep dive and bring it into view
  useEffect(() => {
    const go = () => {
      const id = /^#dd-(.+)$/.exec(window.location.hash)?.[1];
      if (!id || !DEEP_DIVES.some((d) => d.id === id)) return;
      openDive(id);
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, [openDive]);
  useEffect(() => {
    if (!scrollTo) return;
    // a preview shows once the founder check is done (useShownDives): wait for it
    const el = document.getElementById(scrollTo);
    if (!el) return;
    el.scrollIntoView({ block: "start" });
    // the keyboard goes where the eye does (each target is tabIndex -1)
    el.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- done once it is on the page
    setScrollTo("");
  }, [scrollTo, epoch, dive, dives, ready]);

  const items = useMemo(() => (answer === "all" ? POP_PAGES : POP_PAGES.filter((p) => verdictOf(p.item) === answer)), [answer]);
  const answerShown = view.group === ALL || ASKED.has(view.group);
  const counted = POP_PAGES.filter((p) => ASKED.has(p.section) && (view.group === ALL || p.section === view.group));
  const section = POP_SECTIONS.filter((s) => s.id === view.group)[0];
  const picked = popPage(sel || EXAMPLE)!;

  const browse = (s: BrowserState) => {
    setView(s);
    // a kind with nothing under the chosen answer (films have none): show it whole rather than empty
    if (s.group !== ALL && answer !== "all" && !POP_PAGES.some((p) => p.section === s.group && verdictOf(p.item) === answer)) setAnswer("all");
  };
  const steps: StartStep[] = [
    {
      label: "Pick a kind",
      hint: "Sayings, films, books, songs and more",
      onClick: () => {
        setAnswer("all");
        jump({ group: "sayings", page: 1, query: "" });
        setScrollTo("pop-list");
      },
    },
    { label: "Check a saying", hint: "\u201cGod helps those who help themselves\u201d", onClick: () => reveal(EXAMPLE) },
    { label: "Deep dives", hint: "One film or book at a time", href: "#deep-dives" },
  ];

  return (
    <ToolShell
      kicker="Pop culture Bible"
      title="The Bible in everyday life"
      lede="Is it really in there? Sayings, films, books and songs, each with a plain answer."
      painting="/pop-culture-bible"
      about={
        <p className="max-w-xl">
          Sayings we use without thinking, sayings people think are in the Bible, famous lines from other traditions,
          and books, films and songs that borrow from the Bible. Each one says plainly whether it&rsquo;s really there,
          and links to where it comes from. Updated December 2026.
        </p>
      }
      steps={steps}
      aside={
        <div role="region" aria-label="The chosen entry" aria-live="polite" id="pop-detail" className="hidden max-h-[calc(var(--tool-room,calc(100vh-7.625rem))-0.25rem)] overflow-y-auto rounded-3xl bg-panel p-5 xl:block">
          <ItemDetail key={picked.item.id} item={picked.item} kind={popSectionName(picked.section)} articles={articles} openDive={openDive} />
        </div>
      }
    >
      <div id="pop-list" tabIndex={-1} className="scroll-mt-24 outline-none">
        <h2 className="sr-only">Sayings, films, books and songs</h2>
        {answerShown && (
          <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Show by answer">
            <span className="text-sm text-faint">Is it there?</span>
            {ANSWER_FILTERS.filter((f) => f === "all" || f === answer || counted.some((p) => verdictOf(p.item) === f)).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={answer === f}
                onClick={() => {
                  setAnswer(f);
                  jump({ ...view, page: 1 });
                }}
                className={`min-h-11 rounded-full border px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent ${answer === f ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:bg-panel"}`}
              >
                {f === "all" ? "Any" : VERDICT_LABEL[f]} {f !== "all" && <span className="text-faint">{counted.filter((p) => verdictOf(p.item) === f).length}</span>}
              </button>
            ))}
          </div>
        )}
        {section && (
          <p className="mb-4 max-w-3xl">
            <RefText text={section.intro} />
          </p>
        )}
        <ItemBrowser
          key={epoch}
          items={items}
          groups={GROUPS}
          groupOf={(p) => p.section}
          text={(p) => popSearchText(p.item)}
          pageSize={PAGE_SIZE}
          keyOf={(p) => p.item.id}
          noun="entries"
          initial={view}
          onChange={browse}
          searchPlaceholder="Search sayings, films, songs or verses"
          grid="grid gap-2 sm:grid-cols-2 xl:grid-cols-3"
          render={(p) => (
            <div id={`pop-card-${p.item.id}`} tabIndex={-1} className="flex h-full scroll-mt-24 flex-col rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-accent">
              <ItemCard item={p.item} kind={view.group === ALL && view.query ? popSectionName(p.section) : undefined} on={sel === p.item.id} onSelect={() => setSel(!wide && sel === p.item.id ? "" : p.item.id)} />
              {!wide && sel === p.item.id && (
                <div className="mt-2 rounded-2xl bg-panel p-4 xl:hidden">
                  <ItemDetail item={p.item} kind={popSectionName(p.section)} articles={articles} openDive={openDive} />
                </div>
              )}
            </div>
          )}
        />
      </div>

      <FlowSection id="deep-dives" kicker="Deep dives" title="One story at a time" lede="The Bible themes and motifs in a film or book, with the verses they echo. Each discusses the whole story, including the ending.">
        <DeepDives dives={dives} open={dive} setOpen={setDive} articleDives={articleDives} ready={ready} query={view.query.trim()} />
      </FlowSection>

      <footer className="space-y-2 text-xs text-faint">
        {/* every asked item's own page, folded: reachable without the list's paging (and by search engines) */}
        <details>
          <summary className="min-h-11 cursor-pointer py-3 text-sm text-accent">Every saying on its own page</summary>
          <ul className="columns-1 gap-6 sm:columns-2 lg:columns-3">
            {POP_PAGES.filter((p) => ASKED.has(p.section)).map((p) => (
              <li key={p.item.id} className="break-inside-avoid">
                <Link href={popPagePath(p.item.id)} prefetch={false} className="flex min-h-11 items-center py-1 text-sm text-muted hover:text-accent hover:underline">
                  {p.item.title}
                </Link>
              </li>
            ))}
          </ul>
        </details>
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
    </ToolShell>
  );
}

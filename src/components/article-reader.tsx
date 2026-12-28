"use client";

import Link from "next/link";
import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { clearDepthIntent, depthIntent, firstDepth } from "@/lib/articles-browse";
import { createPortal } from "react-dom";
import { progressChanged } from "@/lib/achievements";
import { findRefs } from "@/lib/refs";
import { RefLink } from "@/components/ref-link";
import { AiWord, looksForeign } from "@/components/ai-word";
import { PageChrome } from "@/components/page-chrome";
import { ArticleTopBar } from "@/components/article-top-bar";
import { aiLine, COVER_H, COVER_W, DEPTH_LABEL, DEPTHS, SERIES, volumeName, type Article, type ArticleSummary, type Depth, type StudyRef } from "@/lib/articles";
import type { FoundRef } from "@/lib/refs";
import { articleStudyChanged, loadSpot, saveSpot, useArticleMarks, useArticleType, useReadArticles } from "@/lib/article-study";
import { applyMarks, MarkTools } from "@/components/article-marks";
import { ARTICLE_TEXT_ID, ArticleListen } from "@/components/article-listen";
import { ARTICLE_LINES, ARTICLE_SIZES, earlierReads, REREADS, resumeId, resumeTarget, seriesProgress, upNext, withRead, withReadAgain, withUndoRead, type ArticleMark, type ReadMap, type Rereads } from "@/lib/article-reading";
import { FinishedCard, ResumePill, SeriesLine, UpNextCard } from "@/components/article-end";
import { countArticle } from "@/lib/count";
import { startActivityTracking } from "@/lib/activity";
import { FurtherStudy, RefMention, ShareMenu, StudyGuide } from "@/components/article-study";
import { Bookcase } from "@/components/article-bookcase";
import { touch } from "@/lib/stamps";
import { DoorwayTouch } from "@/components/doorway-touch";
import { ArticleSources } from "@/components/article-sources";
import { openFeedback } from "@/lib/feedback";

const PREF = "va-article-depth:v1"; // localStorage: the depth a reader last chose
const EMPTY_STUDY: StudyRef[] = [];
const GUIDE = "va-article-guide:v1"; // "closed" when the reader folded the Study guide away

/** The title bar over the Contents and the Study guide (one look for both: my brother's ticket 7873673b). */
function PanelTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 flex min-h-9 items-center justify-between gap-2 rounded-md bg-raised px-2.5 py-1">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{children}</p>
      {action}
    </div>
  );
}
const ANSWERS = "va-article-answers:v1"; // localStorage: { "slug/q/<question words>": answer } (synced, Nov 25)
const READ = "va-article-read:v1"; // localStorage: { slug: { depth: "YYYY-MM-DD" } }
const HIST = REREADS; // localStorage: { "slug|depth": earlier days read } (synced)

function load<T>(key: string, empty: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") as T) ?? empty;
  } catch {
    return empty;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked: nothing kept */
  }
  if (key === ANSWERS || key === READ || key === HIST) touch("articles"); // (sync carries read ticks and answers to the other devices)
}

/** Reflection folded away (this device): the questions and answers hide behind the heading's Show button. */
const FOLD_KEY = "va-reflection-hidden:v1";
const FOLD_EVENT = "va-reflection-fold";
const foldSubscribe = (fn: () => void) => {
  window.addEventListener(FOLD_EVENT, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(FOLD_EVENT, fn);
    window.removeEventListener("storage", fn);
  };
};
const foldHidden = () => {
  try {
    return localStorage.getItem(FOLD_KEY) === "1";
  } catch {
    return false;
  }
};

function ReflectionFold() {
  const hidden = useSyncExternalStore(foldSubscribe, foldHidden, () => false);
  useEffect(() => {
    document.getElementById(ARTICLE_TEXT_ID)?.classList.toggle("reflection-hidden", hidden);
  }, [hidden]);
  return (
    <button
      type="button"
      aria-expanded={!hidden}
      data-not-said=""
      onClick={() => {
        try {
          if (hidden) localStorage.removeItem(FOLD_KEY);
          else localStorage.setItem(FOLD_KEY, "1");
        } catch {}
        window.dispatchEvent(new Event(FOLD_EVENT));
      }}
      className="ml-3 rounded-full border border-line px-2.5 py-0.5 align-middle font-sans text-xs font-medium text-muted hover:text-ink print:hidden"
    >
      {hidden ? "Show" : "Hide"}
    </button>
  );
}

/**
 * A box under a reflection question; the answer is kept on this device as it's typed. `id` is the article and the
 * question's own words, so the same question in Short, Medium and Extensive shares one answer (hub e9965564).
 * `legacy`: the key answers had before (slug/depth/position). An old answer there is moved over when the box opens,
 * and joined to the shared one if both exist and differ (two depths answered separately before): nothing is lost.
 */
function Answer({ id, legacy, question }: { id: string; legacy: string; question: string }) {
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pending = useRef<string | null>(null);
  useEffect(() => {
    const all = load<Record<string, string>>(ANSWERS, {});
    const old = all[legacy];
    if (old !== undefined) {
      const now = all[id];
      all[id] = !now ? old : now.includes(old) ? now : `${now}\n\n${old}`;
      delete all[legacy];
      save(ANSWERS, all);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- this browser's saved answer is only readable after hydration
    setText(all[id] ?? "");
    // an answer synced from another device while this box is open (not while typing here)
    const onSync = () => pending.current === null && setText(load<Record<string, string>>(ANSWERS, {})[id] ?? "");
    window.addEventListener("va-article-study", onSync);
    return () => window.removeEventListener("va-article-study", onSync);
  }, [id, legacy]);
  const store = (v: string) => {
    clearTimeout(timer.current);
    pending.current = null;
    const all = load<Record<string, string>>(ANSWERS, {});
    if (v.trim()) all[id] = v;
    else delete all[id];
    save(ANSWERS, all);
    setSaved(true);
    progressChanged();
  };
  // switching depth while a save is pending: save it now, before the next depth's box reads the answer
  useEffect(
    () => () => {
      if (pending.current === null) return;
      clearTimeout(timer.current);
      const all = load<Record<string, string>>(ANSWERS, {});
      if (pending.current.trim()) all[id] = pending.current;
      else delete all[id];
      save(ANSWERS, all);
    },
    [id],
  );
  const change = (v: string) => {
    setText(v);
    setSaved(false);
    pending.current = v;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => store(v), 500);
  };
  return (
    <span className="mt-2 block">
      <textarea
        value={text}
        onChange={(e) => change(e.target.value)}
        onBlur={() => pending.current !== null && store(pending.current)} // (only what was typed: never an old copy over a synced answer)
        rows={3}
        aria-label={`Your answer: ${question}`}
        placeholder="Your answer (kept on this device, and on your other devices if sync is on)"
        className="block w-full resize-y rounded-lg border border-line bg-panel px-3 py-2 font-sans text-base not-italic text-ink placeholder:text-faint focus:border-accent focus:outline-none print:hidden"
      />
      {/* The PDF (Download PDF): the whole answer as text, not a 3-line box that cuts it off; with "Without" (or no
          answer) a blank space to write in by hand instead (globals.css .answer-print / .answer-blank) */}
      {text.trim() && <span className="answer-print font-sans not-italic text-ink">{text}</span>}
      <span aria-hidden className={`answer-blank ${text.trim() ? "has-text" : ""}`} />
      <span aria-live="polite" className="mt-1 block h-4 font-sans text-xs text-faint print:hidden">
        {saved && text.trim() ? "Saved on this device" : ""}
      </span>
    </span>
  );
}

/** A spot in the article's HTML where React draws (a verse link, a word card, an answer box): highlights leave it alone. */
const newSlot = () => {
  const s = document.createElement("span");
  s.dataset.slot = "";
  return s;
};

/**
 * The article's text. Scripture references become links with a preview card (like Ask AI's), opening in one
 * shared tab; each reflection question gets an answer box. The HTML comes from build-articles (escaped there).
 * Memo: the page's progress bar re-renders on every scroll, and this must not rebuild the text each time.
 */
const ArticleBody = memo(function ArticleBody({
  html,
  slug,
  title,
  depth,
  study,
  onFound,
  typeStyle,
  marks,
}: {
  typeStyle?: CSSProperties;
  /** this article's highlights and notes (drawn in once the verse links and cards are on the page) */
  marks: ArticleMark[];
  html: string;
  slug: string;
  title: string;
  depth: Depth;
  study: StudyRef[];
  onFound: (verses: FoundRef[], questions: { q: string; key: string }[]) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [slots, setSlots] = useState<{ el: HTMLElement; node: ReactNode }[]>([]);
  useEffect(() => {
    const root = box.current;
    if (!root) return;
    root.innerHTML = html; // start from the built HTML each time (the effect can run twice in development)
    // each list item's words before the italic words and references become (still empty) slots: the answer boxes' labels
    const said = new Map<Element, string>([...root.querySelectorAll("li")].map((li) => [li, li.textContent ?? ""]));
    const out: { el: HTMLElement; node: ReactNode }[] = [];
    // A word, name or book the Study guide lists: its first mention opens its card (build-articles marks it).
    const byKey = new Map(study.map((r) => [r.key, r]));
    for (const el of [...root.querySelectorAll<HTMLElement>("[data-ref]")]) {
      const r = byKey.get(el.dataset.ref ?? "");
      // (a word with no summary and no explanation keeps the dictionary card below, if it has one: *hishtachaveh*)
      if (!r || (el.tagName === "EM" && !r.card && !r.gloss)) continue;
      const slot = newSlot();
      const text = el.textContent ?? r.label;
      const italic = el.tagName === "EM";
      el.replaceWith(slot);
      out.push({ el: slot, node: <RefMention r={r} ctx={{ slug, articleTitle: title }} italic={italic} text={text} /> });
    }
    // An italic word from another language (*hishtachaveh*, *proskuneo*) gets the same word card as Ask AI.
    for (const em of [...root.querySelectorAll("em")]) {
      const w = em.textContent?.trim() ?? "";
      if (w.length < 3 || /\s/.test(w) || !looksForeign(w) || em.closest("a, h1, h2, h3")) continue;
      const slot = newSlot();
      em.replaceWith(slot);
      // the paragraph names Islam, the Qur'an or Arabic: prefer the Arabic dictionary (*din*, *salah*, *ibadah*)
      const about = slot.closest("p, li, blockquote")?.textContent ?? ""; // (the slot: the <em> has left the page)
      const arabic = /\b(arabic|islam\w*|muslim\w*|qur'?an|koran|sufi\w*|allah)\b/i.test(about);
      out.push({ el: slot, node: <AiWord word={w} italic notEnglish={!/[^\x00-\x7F]/.test(w)} arabic={arabic} /> });
    }
    // References in the running text (not inside links or headings).
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const texts: Text[] = [];
    while (walk.nextNode()) {
      const t = walk.currentNode as Text;
      if (!t.parentElement?.closest("a, h1, h2, h3")) texts.push(t);
    }
    const verses: FoundRef[] = [];
    for (const t of texts) {
      const refs = findRefs(t.data);
      verses.push(...refs);
      if (!refs.length) continue;
      const frag = document.createDocumentFragment();
      let at = 0;
      for (const r of refs) {
        frag.append(t.data.slice(at, r.start));
        const slot = newSlot();
        frag.append(slot);
        out.push({ el: slot, node: <RefLink r={r} /> });
        at = r.end;
      }
      frag.append(t.data.slice(at));
      t.replaceWith(frag);
    }
    // An answer box under each question of the Reflection section (the list right after its heading).
    const questions: { q: string; key: string }[] = [];
    const head = [...root.querySelectorAll("h2")].find((h) => /^reflection$/i.test(h.textContent?.trim() ?? ""));
    if (head) {
      // a Hide / Show button on the heading: the questions and answers fold away from anyone sitting nearby (my
      // brother, hub 1e39c4d5), remembered on this device
      const slot = newSlot();
      head.append(slot);
      out.push({ el: slot, node: <ReflectionFold /> });
    }
    for (let el = head?.nextElementSibling; el && el.tagName !== "H2"; el = el.nextElementSibling) {
      el.setAttribute("data-reflection", "");
      if (el.tagName !== "UL" && el.tagName !== "OL") continue;
      [...el.children].forEach((li, n) => {
        const slot = newSlot();
        li.append(slot);
        const q = said.get(li) ?? "";
        // the question's words (case, spacing and punctuation aside): the same question in every depth, one answer
        const key = q.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().slice(0, 200);
        if (!key) return; // (an empty list item: no box)
        questions.push({ q: q.trim(), key: `${slug}/q/${key}` });
        out.push({ el: slot, node: <Answer id={`${slug}/q/${key}`} legacy={`${slug}/${depth}/${n}`} question={q} /> });
      });
    }
    setSlots(out);
    onFound(verses, questions);
  }, [html, slug, title, depth, study, onFound]);
  useEffect(() => {
    if (box.current) applyMarks(box.current, marks);
  }, [slots, marks]);
  return (
    <>
      <div ref={box} id={ARTICLE_TEXT_ID} className={PROSE} style={typeStyle} dangerouslySetInnerHTML={{ __html: html }} />
      {slots.map((s, i) => createPortal(s.node, s.el, `${depth}-${i}`))}
    </>
  );
});
const a = "underline underline-offset-2 hover:text-ink";

/** Prose styles for the article body (no typography plugin: the few elements articles use). */
const PROSE =
  "space-y-4 leading-relaxed text-ink/90 [&_a]:underline [&_a]:underline-offset-2 [&_blockquote]:border-l-4 [&_blockquote]:border-line [&_blockquote]:pl-4 [&_blockquote]:italic [&_h2]:scroll-mt-[calc(var(--bar-h)+env(safe-area-inset-top)+0.75rem)] [&_h2]:pt-4 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-ink [&_h3]:scroll-mt-[calc(var(--bar-h)+env(safe-area-inset-top)+0.75rem)] [&_h3]:pt-2 [&_h3]:font-serif [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-ink [&_hr]:my-8 [&_hr]:border-line [&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6 [&_h2]:clear-both [&_h3]:clear-both [&_hr]:clear-both [&_figure]:my-2 [&_figure]:overflow-hidden [&_figure]:rounded-xl [&_figure]:border [&_figure]:border-line [&_figure]:bg-panel md:[&_figure]:float-right md:[&_figure]:ml-6 md:[&_figure]:w-[46%] [&_img]:block [&_img]:h-auto [&_img]:w-full [&_figcaption]:px-3 [&_figcaption]:py-2 [&_figcaption]:text-xs [&_figcaption]:not-italic [&_figcaption]:text-muted [&_.art-table]:overflow-x-auto [&_.art-table]:rounded-xl [&_.art-table]:border [&_.art-table]:border-line [&_table]:w-full [&_table]:border-collapse [&_table]:text-sm [&_th]:p-2.5 [&_th]:text-left [&_th]:align-top [&_td]:p-2.5 [&_td]:align-top [&_thead_th]:bg-panel [&_thead_th]:font-semibold [&_thead_th]:text-ink [&_tbody_tr]:border-t [&_tbody_tr]:border-line [&_tbody_th]:font-semibold [&_tbody_th]:text-ink [@media_screen]:[&.reflection-hidden_[data-reflection]]:hidden";

const noSubscribe = () => () => {};
/** The widest screens, where the bookcase stands in the left margin (the min-[1760px] classes below). */
const WIDE = "(min-width: 1760px)";
const wideSubscribe = (fn: () => void) => {
  const mq = window.matchMedia(WIDE);
  // (Safari before 14 had only addListener; 15.6 has both)
  mq.addEventListener("change", fn);
  return () => mq.removeEventListener("change", fn);
};

function pickDepth(article: Article): Depth {
  const have = DEPTHS.filter((d) => article.tiers[d]);
  try {
    const q = new URLSearchParams(window.location.search).get("depth") as Depth | null;
    if (q && have.includes(q)) return q;
    const saved = localStorage.getItem(PREF) as Depth | null;
    if (saved && have.includes(saved)) return saved;
  } catch {
    /* storage blocked: defaults */
  }
  return have.includes("medium") ? "medium" : have[0];
}

/**
 * One article in up to three depths (Short / Medium / Extensive) on one page: a switch under the title, remembered
 * for the next article, shareable with ?depth=; a reading-progress bar; contents for the longer depths.
 */
/**
 * `tradition`: a doorway article's tradition page (/traditions/<id>, src/lib/tradition-hubs.ts), linked at the end:
 * the tradition in brief and every text of it on the site.
 */
export function ArticleReader({ article, library = [], tradition }: { article: Article; library?: ArticleSummary[]; tradition?: { href: string; name: string } }) {
  // counted (anonymously, once a day in this tab) for the bookcase's "Most read" shelf: published articles only
  useEffect(() => {
    if (article.status === "published") countArticle(article.slug);
  }, [article.slug, article.status]);
  // time reading here counts toward the level, like reading time (my brother, hub b7a80a20; activity.ts)
  useEffect(() => startActivityTracking(), []);
  const have = DEPTHS.filter((d) => article.tiers[d]);
  // Hydrating a fresh load: the server's default (the inline script hides the text until the switch below). Mounted
  // by a client-side navigation (no hydration, so nothing to agree with): the depth the link asked for, at once.
  const onClientNav = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [depth, setDepth] = useState<Depth>(() => {
    if (!onClientNav) return have.includes("medium") ? "medium" : have[0];
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(PREF);
    } catch {
      /* storage blocked */
    }
    return firstDepth(have, depthIntent(article.slug), saved);
  });
  useEffect(clearDepthIntent, []);
  const [progress, setProgress] = useState(0);
  const readAll = useReadArticles() as ReadMap;
  const read = (readAll[article.slug] ?? {}) as Partial<Record<Depth, string>>;
  const scroller = useRef<HTMLElement>(null);
  const [guideOpen, setGuideOpen] = useState(true);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- this browser's choice is only readable after hydration
      if (localStorage.getItem(GUIDE) === "closed") setGuideOpen(false);
    } catch {
      /* fine without */
    }
  }, []);
  const setGuide = (open: boolean) => {
    setGuideOpen(open);
    try {
      if (open) localStorage.removeItem(GUIDE);
      else localStorage.setItem(GUIDE, "closed");
    } catch {
      /* fine without */
    }
  };
  const [rereads, setRereads] = useState<Rereads>({});
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- this device's storage is only readable after hydration
    setRereads(load<Rereads>(HIST, {}));
  }, []);
  const markRead = (d: Depth, on: boolean, again = false) => {
    // this device's date, YYYY-MM-DD
    const today = new Date().toLocaleDateString("en-CA");
    const r0 = load<ReadMap>(READ, {});
    const h0 = load<Rereads>(HIST, {});
    const next = on
      ? again
        ? withReadAgain(r0, h0, article.slug, d, today)
        : { read: withRead(r0, article.slug, d, true, today), rereads: h0 }
      : withUndoRead(r0, h0, article.slug, d);
    save(HIST, next.rereads);
    save(READ, next.read);
    setRereads(next.rereads);
    progressChanged();
    articleStudyChanged(); // the bookcase greys it, My Study lists it
  };
  // what the text holds, found once it is on the page: its verses (the Study guide) and reflection questions (Share)
  const [verses, setVerses] = useState<FoundRef[]>([]);
  const [questions, setQuestions] = useState<{ q: string; key: string }[]>([]);
  const onFound = useCallback((v: FoundRef[], q: { q: string; key: string }[]) => {
    setVerses(v);
    setQuestions(q);
  }, []);
  const answers = () => {
    const all = load<Record<string, string>>(ANSWERS, {});
    return questions.map((q) => all[q.key] ?? "");
  };

  // The saved / linked depth, once on the client (the server renders the default).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address and this browser are only readable after hydration
    setDepth(pickDepth(article));
  }, [article]);
  // the linked depth is on screen: show the text the page's inline script hid (app/articles/[slug]/page.tsx)
  useEffect(() => {
    const linked = new URLSearchParams(window.location.search).get("depth");
    if (!linked || linked === depth || !article.tiers[linked as Depth]) document.documentElement.removeAttribute("data-depth-pending");
  }, [depth, article]);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const onScroll = () => setProgress(el.scrollHeight > el.clientHeight ? el.scrollTop / (el.scrollHeight - el.clientHeight) : 0);
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [depth]);

  const choose = (d: Depth) => {
    setDepth(d);
    try {
      localStorage.setItem(PREF, d);
    } catch {
      /* fine without */
    }
    const url = new URL(window.location.href);
    url.searchParams.set("depth", d);
    window.history.replaceState(null, "", url);
    scroller.current?.scrollTo({ top: 0 });
  };

  const tier = article.tiers[depth]!;
  const toc = depth !== "short" && tier.toc.length > 2 ? tier.toc : null;
  // The section being read (for the side contents): the last heading above the top of the screen.
  const [here, setHere] = useState<string | null>(null);
  useEffect(() => {
    const el = scroller.current;
    if (!el || !toc) return;
    const onScroll = () => {
      let id: string | null = null;
      for (const t of toc) {
        const h = document.getElementById(t.id);
        if (h && h.getBoundingClientRect().top < 120) id = t.id;
      }
      setHere(id);
    };
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [toc]);
  // Resume where you left off (docs/articles-review.md, 3): this device keeps how far down each depth was read and
  // the section there; coming back more than a screen down offers a pill (never a jump on its own, never a pop-up).
  const [resume, setResume] = useState<{ y: number; section?: string } | null>(null);
  const resumeFor = useRef("");
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const id = resumeId(article.slug, depth);
    // the spot as it was when this depth opened (saving below never changes the offer)
    if (resumeFor.current !== id) {
      resumeFor.current = id;
      const spot = loadSpot(id);
      const y = window.location.hash ? null : resumeTarget(spot, el.scrollHeight, el.clientHeight);
      setResume(y === null ? null : { y, section: spot?.section });
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const store = () => {
      const max = el.scrollHeight - el.clientHeight;
      if (max <= 0) return;
      // the section: the last heading above the top of the screen
      let section: string | undefined;
      for (const h of el.querySelectorAll("article h2")) if (h.getBoundingClientRect().top < 120) section = h.textContent?.trim() || undefined;
      saveSpot(id, { frac: Math.min(1, el.scrollTop / max), section, at: Date.now() });
    };
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(store, 700);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      clearTimeout(timer);
    };
  }, [article.slug, depth]);
  const goResume = () => {
    const el = scroller.current;
    if (!el || !resume) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ top: resume.y, behavior: smooth ? "smooth" : "auto" });
    setResume(null);
  };

  // Aa (docs/articles-review.md, 2): the article text's size and line spacing on this device
  const type = useArticleType();
  const typeStyle = useMemo<CSSProperties>(
    () => ({ fontSize: `${ARTICLE_SIZES.find((x) => x.id === type.size)?.rem ?? 1}rem`, lineHeight: ARTICLE_LINES[type.line].value }),
    [type.size, type.line],
  );
  // series progress (6) and the one next step at the end (1)
  const series = useMemo(() => seriesProgress(article.slug, library, readAll), [article.slug, library, readAll]);
  const next = useMemo(() => upNext(article, library, readAll), [article, library, readAll]);
  // highlights and notes (7): this article's, in the order made
  const allMarks = useArticleMarks();
  const marks = useMemo(() => Object.values(allMarks).filter((m) => m.slug === article.slug).sort((x, y) => x.at - y.at), [allMarks, article.slug]);

  // The bookcase, once per page (recs-articles-dec23: the HTML carried two full copies, ~28 KB each): nothing in the
  // server's HTML, so the article text comes first; after hydration, in the left margin on the widest screens, else
  // in the fold at the end, filled only once the fold is opened.
  const wide = useSyncExternalStore(wideSubscribe, () => window.matchMedia(WIDE).matches, () => null);
  const [caseOpen, setCaseOpen] = useState(false);

  // the day it went out (a preview shows none: its date is a plan or a draft date; hub f61090bf)
  const date = article.status === "published" && article.date ? new Date(`${article.date}T12:00:00`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : "";

  return (
    <main ref={scroller} className="h-app overflow-y-auto [--bar-h:3.3125rem] bg-paper text-muted print:h-auto print:overflow-visible">
      {/* (Download PDF prints the whole article: the page's own scroll box is lifted when printing) */}
      <div className="fixed inset-x-0 top-0 z-30 h-1 bg-transparent print:hidden" aria-hidden>
        <div className="h-full bg-accent transition-[width] duration-150" style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>
      <div className="print:hidden">
        <PageChrome fallback="/articles" />
      </div>
      {/* Home / Previous page / All articles; Share & PDF, Aa, light/dark and Colours: a slim bar that hides while reading down */}
      <ArticleTopBar
        scroller={scroller}
        fallback="/articles"
        // where the Articles tab comes back to (section-tabs.tsx, hub 531db170): this article, at the depth it's read at
        spot={`/articles/${article.slug}${have.length > 1 ? `?depth=${depth}` : ""}`}
        actions={
          <>
            <ArticleListen slug={article.slug} title={article.title} depth={depth} />
            <ShareMenu article={article} depth={depth} questions={questions.map((q) => q.q)} answers={answers} marks={marks.length} />
          </>
        }
      />
      {/* bookcase · contents · the article · Study guide (the widest screens show all four) */}
      {/* (on the widest screens the bookcase fills the whole left margin, top to bottom: my brother's ticket 7873673b) */}
      <div className="flex justify-center gap-8 px-4 md:px-8 min-[1760px]:pl-0">
      {library.length > 1 && (
        <aside className="sticky top-[calc(var(--bar-h)+env(safe-area-inset-top))] hidden h-[calc(var(--app-h,100dvh)-var(--bar-h)-env(safe-area-inset-top))] min-w-64 max-w-xl flex-[2] self-start overflow-y-auto overscroll-contain min-[1760px]:block print:hidden">
          {wide === true && <Bookcase articles={library} current={article.slug} />}
        </aside>
      )}
      {toc && (
        <nav aria-label="Contents" className="sticky top-0 hidden max-h-[var(--app-h,100dvh)] w-56 shrink-0 self-start overflow-y-auto overscroll-contain pb-8 pr-3 pt-24 text-sm [scrollbar-gutter:stable] xl:block print:hidden">
          <PanelTitle>Contents</PanelTitle>
          <ol className="space-y-1 border-l border-line">
            {toc.map((t) => (
              <li key={t.id}>
                <a
                  href={`#${t.id}`}
                  aria-current={here === t.id ? "location" : undefined}
                  className={`-ml-px block border-l-2 py-1 leading-snug ${t.level === 3 ? "pl-6" : "pl-3"} ${
                    here === t.id ? "border-accent font-medium text-ink" : "border-transparent hover:text-ink"
                  }`}
                >
                  {t.text}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <article className="w-full min-w-0 max-w-3xl space-y-6 pb-16 pt-8 print:max-w-none print:pt-0">
        {article.status !== "published" && (
          <p className="rounded-xl border border-amber-500/50 bg-amber-500/10 px-4 py-3 text-sm text-ink print:hidden">
            <strong>Preview for review — not published.</strong> This page is unlisted and hidden from search engines until it is
            approved.
          </p>
        )}
        <header className="space-y-3">
          {/* its painting, wide over the title (Articles v3, hub b7f7ef6bd6e44c97): low on a phone, a little taller from sm */}
          {article.cover && (
            <figure className="mb-5 print:hidden">
              {/* eslint-disable-next-line @next/next/no-img-element -- our own painting, already a small webp at its one size */}
              <img
                src={article.cover.src}
                alt={article.cover.alt}
                width={COVER_W}
                height={COVER_H}
                fetchPriority="high"
                decoding="async"
                className="aspect-[2/1] w-full rounded-2xl border border-line bg-raised object-cover sm:aspect-[12/5]"
              />
              <figcaption className="mt-1.5 text-sm">
                {article.cover.caption && <>{article.cover.caption} </>}
                <span className="text-faint">{article.cover.caption ? "· " : ""}AI illustration</span>
              </figcaption>
            </figure>
          )}
          <p className="text-xs uppercase tracking-wide">
            {volumeName(article.volume)}
            {article.series && (
              <>
                {" · "}
                {SERIES[article.series] ? (
                  <Link href={SERIES[article.series].href} className={a}>
                    {article.series}
                  </Link>
                ) : (
                  article.series
                )}
              </>
            )}
          </p>
          <h1 className="font-serif text-3xl font-semibold text-ink md:text-4xl">{article.title}</h1>
          {article.subtitle && <p className="font-serif text-lg">{article.subtitle}</p>}
          {/* Tradition doorways: one small surprise per tradition (my brother, hub 43d342b3) */}
          <DoorwayTouch slug={article.slug} />
          <p className="text-sm">
            The Verses Across team · {date && `${date} · `}{tier.minutes} min read
          </p>
          {/* how it was made, in one quiet line (recs-articles-dec23 #5); the full note is at the end */}
          {article.aiNote && (
            <p className="text-sm text-faint" data-ai-line>
              {aiLine(article.aiNote)}{" "}
              <a href="#about-this-article" className={`${a} print:hidden`}>
                More about how it was made
              </a>
            </p>
          )}
          {have.length > 1 && (
            <div role="tablist" aria-label="Reading depth" className="inline-flex rounded-full border border-line bg-panel p-1 text-sm print:hidden">
              {have.map((d) => (
                <button
                  key={d}
                  role="tab"
                  aria-selected={d === depth}
                  onClick={() => choose(d)}
                  className={`rounded-full px-3 py-1.5 transition ${d === depth ? "bg-ink text-paper" : "hover:text-ink"}`}
                >
                  {read[d] && (
                    <>
                      <span aria-hidden>✓ </span>
                      <span className="sr-only">Read: </span>
                    </>
                  )}
                  {DEPTH_LABEL[d]} · {article.tiers[d]!.minutes} min
                </button>
              ))}
            </div>
          )}
          {series && <SeriesLine p={series} />}
          {resume && <ResumePill section={resume.section} onGo={goResume} onDismiss={() => setResume(null)} />}
        </header>

        {/* below xl: the Contents and the Study guide in one fold, so the text starts sooner on a phone
            (docs/articles-review.md, 8); folded to start, also for the Extensive read */}
        {(toc || verses.length > 0 || (tier.study?.length ?? 0) > 0 || article.themes.length > 0) && (
          <details className="rounded-xl border border-line bg-panel px-4 py-3 text-sm xl:hidden print:hidden">
            <summary className="flex min-h-8 cursor-pointer items-center font-medium text-ink">{toc ? "Contents and study guide" : "Study guide"}</summary>
            {toc && (
              <nav aria-label="Contents" className="mt-2">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-faint">Contents</p>
                <ol className="space-y-1">
                  {toc.map((t) => (
                    <li key={t.id} className={t.level === 3 ? "pl-4" : ""}>
                      <a href={`#${t.id}`} className={`${a} inline-block py-0.5`}>
                        {t.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <div className={toc ? "mt-3 border-t border-line pt-3" : "mt-2"}>
              <StudyGuide article={article} depth={depth} verses={verses} />
            </div>
          </details>
        )}

        <ArticleBody html={tier.html} slug={article.slug} title={article.title} depth={depth} study={tier.study ?? EMPTY_STUDY} onFound={onFound} typeStyle={typeStyle} marks={marks} />
        <MarkTools slug={article.slug} title={article.title} depth={depth} marks={allMarks} />

        {/* a single-depth article has no versions to tell apart (my brother, hub 49b14379) */}
        <FinishedCard
          depth={depth}
          many={have.length > 1}
          readOn={read[depth]}
          earlier={earlierReads(rereads, article.slug, depth, read[depth])}
          onMark={(on) => markRead(depth, on)}
          onAgain={() => markRead(depth, true, true)}
        />

        {next && <UpNextCard next={next} depth={depth} read={readAll} series={next.why === "series" ? series : null} />}

        <FurtherStudy article={article} depth={depth} verses={verses} />

        <ArticleSources sources={tier.sources} />

        {library.length > 1 && wide !== true && (
          <details
            className="rounded-xl border border-line bg-panel px-4 py-3 text-sm min-[1760px]:hidden print:hidden"
            onToggle={(e) => {
              if ((e.currentTarget as HTMLDetailsElement).open) setCaseOpen(true);
            }}
          >
            <summary className="cursor-pointer font-medium text-ink">Bookcase: more articles</summary>
            <div className="mt-3">
              {caseOpen ? (
                <Bookcase articles={library} current={article.slug} />
              ) : (
                // (without JavaScript the fold opens on this, not on nothing)
                <Link href="/articles" className={a}>
                  All articles
                </Link>
              )}
            </div>
          </details>
        )}

        <footer id="about-this-article" className="scroll-mt-20 space-y-2 border-t border-line pt-6 text-sm">
          {tradition && (
            <p>
              <Link href={tradition.href} prefetch={false} className={`${a} inline-flex min-h-11 items-center font-medium text-ink`}>
                {tradition.name} in brief: beliefs, history, key passages and every text on this site →
              </Link>
            </p>
          )}
          {article.aiNote && <p>{article.aiNote}</p>}
          <p>
            {tier.sources?.length ? "Quotations are from the translations on this site listed above." : "Quotations are from the translations on this site."}{" "}
            <Link href="/articles" className={a}>
              More articles
            </Link>
          </p>
          {/* a visible way to correct us (recs-articles-dec23 #5): the site's own report form, about this article; it
              sends nothing until the reader writes and presses Send */}
          <p className="print:hidden">
            Spotted a mistake?{" "}
            <button
              type="button"
              onClick={() => openFeedback({ topic: "text", article: { slug: article.slug, title: article.title, depth } })}
              className={`${a} inline-flex min-h-11 items-center`}
            >
              Report a mistake in this article
            </button>
          </p>
        </footer>
      </article>
      <aside
        aria-label="Study guide"
        // (the same width folded or open, so folding it never moves the article: my brother's ticket 7873673b)
        className="sticky top-0 hidden max-h-[var(--app-h,100dvh)] w-72 shrink-0 self-start overflow-y-auto overscroll-contain pb-8 pr-3 pt-24 [scrollbar-gutter:stable] xl:block print:hidden"
      >
        {/* the whole panel folds to its button (remembered on this device) */}
        {(() => {
          const fold = (
            <button
              type="button"
              onClick={() => setGuide(!guideOpen)}
              aria-expanded={guideOpen}
              aria-controls="study-guide-body"
              aria-label="Study guide"
              title={guideOpen ? "Fold the Study guide away" : "Open the Study guide"}
              className={`flex shrink-0 items-center justify-center rounded text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent ${
                guideOpen ? "h-7 w-7 hover:bg-panel" : "h-11 w-11 bg-raised hover:bg-accent-soft"
              }`}
            >
              <span aria-hidden className="text-base leading-none">{guideOpen ? "–" : "+"}</span>
            </button>
          );
          return guideOpen ? <PanelTitle action={fold}>Study guide</PanelTitle> : fold;
        })()}
        <div id="study-guide-body" hidden={!guideOpen}>
          {guideOpen && <StudyGuide article={article} depth={depth} verses={verses} />}
        </div>
      </aside>
      {/* (the right margin's share of the widest screens, so the article stays near the middle) */}
      {library.length > 1 && <div aria-hidden className="hidden flex-1 min-[1760px]:block" />}
      </div>
    </main>
  );
}

"use client";
/**
 * The articles' study tools (my brother's design, hub 9c346b55 and b53fdab9, Nov 22):
 * - a Study guide beside the text: the verses, words from other languages, names, books and themes the article
 *   mentions, and related articles, each with a check mark to save it for study (My Study → Articles);
 * - a card for each word, name and book: the article's own explanation, a short summary from Wikipedia or Wiktionary
 *   (CC BY-SA, fetched ahead of time, credited and linked) and the same check mark; the first mention in the text
 *   opens it too;
 * - "Further study" at the end: related articles, the texts the article quotes, the books it names;
 * - Share (a link, with the reflection questions and, only if ticked, your answers) and Download PDF (print; with
 *   or without your answers when you have written some).
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { readHref } from "@/lib/catalog";
import type { FoundRef } from "@/lib/refs";
import { GUIDE_VERSE_ID, RefLink, versesOf } from "@/components/ref-link";
import { getItem, toggle, useStudy } from "@/lib/study";
import { toggleSaved, useReadArticles, useSavedRefs, type SavedKind, type SavedRef } from "@/lib/article-study";
import type { Article, Depth, RelatedArticle, StudyRef } from "@/lib/articles";
import { pageOf, pdfAsksAboutAnswers, PRINT_ANSWERS_ATTR, RELATED_PAGE_SIZE } from "@/lib/article-ui";
import { isRead, pdfMineLabel } from "@/lib/article-reading";
import { crossLinksOn, labLineFor } from "@/lib/cross-links";
import { SITE_SIDE } from "@/lib/site";
import { BarPopup } from "@/components/article-top-bar";
import { LabLinksSlot, ProfileSlot } from "@/components/founder-gate";
import { CheckIcon, CloseIcon, ShareIcon } from "./icons";

type Ctx = { slug: string; articleTitle: string };

/** The check mark that saves an item for study. */
export function SaveTick({ item, ctx, label }: { item: Omit<SavedRef, "at" | "slug" | "articleTitle">; ctx: Ctx; label: string }) {
  const saved = useSavedRefs();
  const on = !!saved[item.id];
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={on ? `Saved for study: ${label}. Remove` : `Save for study: ${label}`}
      title={on ? "Saved for study (My Study → Articles)" : "Save for study"}
      onClick={() => toggleSaved({ ...item, slug: ctx.slug, articleTitle: ctx.articleTitle }, !on)}
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition ${
        on ? "border-accent bg-accent text-paper" : "border-line text-transparent hover:border-accent hover:text-accent"
      }`}
    >
      <CheckIcon width={14} height={14} />
    </button>
  );
}

/**
 * A verse's tick in the study guide, kept in step with the verse card's "Study later" (my brother, Dec 6, hub
 * 473d503d): on when either is set; ticking sets both, unticking clears both.
 */
function VerseTick({ r, href, ctx }: { r: FoundRef; href: string; ctx: Ctx }) {
  const saved = useSavedRefs();
  useStudy(); // re-render when the Study marks change
  const id = GUIDE_VERSE_ID(r);
  const refs = r.verse ? versesOf(r) : [];
  const later = refs.length > 0 && refs.every((x) => getItem("later", x));
  const on = !!saved[id] || later;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={on ? `Saved for study: ${r.label}. Remove` : `Save for study: ${r.label}`}
      title={on ? "Saved for study (My Study → Articles and Study later)" : "Save for study"}
      onClick={() => {
        toggleSaved({ id, kind: "verse", label: r.label, href, slug: ctx.slug, articleTitle: ctx.articleTitle }, !on);
        for (const x of refs) if (!!getItem("later", x) !== !on) toggle("later", x);
      }}
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition ${
        on ? "border-accent bg-accent text-paper" : "border-line text-transparent hover:border-accent hover:text-accent"
      }`}
    >
      <CheckIcon width={14} height={14} />
    </button>
  );
}

const KIND_LABEL: Record<StudyRef["kind"], string> = { word: "Word", name: "Name", book: "Book" };

/** A word's, name's or book's card. */
export function RefCard({ r, ctx, onClose }: { r: StudyRef; ctx: Ctx; onClose?: () => void }) {
  const [more, setMore] = useState(false);
  const text = r.card?.text ?? "";
  const long = text.length > 420;
  return (
    <span role="region" aria-label={`${KIND_LABEL[r.kind]}: ${r.label}`} className="my-1.5 block rounded-lg border border-line bg-raised p-3 text-sm font-normal not-italic text-ink">
      <span className="mb-1 flex items-start justify-between gap-2">
        <span className="min-w-0">
          <span className="block text-xs font-semibold uppercase tracking-wide text-faint">
            {r.kind === "word" ? (r.lang ?? "Word") : r.kind === "book" ? `Book${r.by ? ` · ${r.by}` : ""}` : "Name"}
          </span>
          <span className={`block font-serif text-lg ${r.kind === "word" || r.kind === "book" ? "italic" : ""}`}>{r.label}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          <SaveTick item={{ id: r.key, kind: r.kind, label: r.label, href: r.read ?? r.card?.url }} ctx={ctx} label={r.label} />
          {onClose && (
            <button type="button" onClick={onClose} aria-label="Close" className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surface">
              <CloseIcon width={14} height={14} />
            </button>
          )}
        </span>
      </span>
      {r.gloss && (
        <span className="mb-1.5 block">
          <span className="text-muted">In this article: </span>
          {r.gloss}
        </span>
      )}
      {text && (
        <span className="block leading-snug text-ink/90">
          {long && !more ? `${text.slice(0, 400).replace(/\s+\S*$/, "")}… ` : `${text} `}
          {long && (
            <button type="button" onClick={() => setMore((m) => !m)} className="text-accent hover:underline">
              {more ? "less" : "more"}
            </button>
          )}
        </span>
      )}
      {r.card && (
        <span className="mt-1.5 block text-xs text-faint">
          From{" "}
          <a href={r.card.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
            {r.card.source}: {r.card.title} ↗
          </a>{" "}
          (CC BY-SA 4.0)
        </span>
      )}
      {r.read && (
        <span className="mt-1 block text-xs">
          <Link href={r.read} className="text-accent underline underline-offset-2">
            Read it in the library
          </Link>
        </span>
      )}
      {/* a founder's device only: the person's profile in the private lab (hub b81ba4ff) */}
      {r.kind === "name" && <ProfileSlot name={r.label} />}
      {!text && !r.gloss && <span className="block text-muted">No summary yet.</span>}
    </span>
  );
}

/** A word, name or book in the text: tap to open its card under it. */
export function RefMention({ r, ctx, italic, text }: { r: StudyRef; ctx: Ctx; italic: boolean; text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        title={r.kind === "name" ? "Who this is" : r.kind === "book" ? "About this book" : "What this word means"}
        className={`font-medium text-accent underline decoration-dotted underline-offset-4 hover:decoration-solid ${italic ? "italic" : ""}`}
      >
        {text}
      </button>
      {open && <RefCard r={r} ctx={ctx} onClose={() => setOpen(false)} />}
    </>
  );
}

/** One section of the Study guide: a title with its count, open or folded. */
function Section({ title, count, children, open }: { title: string; count: number; children: ReactNode; open?: boolean }) {
  if (!count) return null;
  return (
    <details open={open} className="group py-1.5">
      {/* (a filled bar, my brother's ticket 7873673b) */}
      <summary className="flex cursor-pointer list-none items-center [&::-webkit-details-marker]:hidden justify-between gap-2 rounded-md bg-raised px-2.5 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft">
        <span>
          {title} <span className="font-normal text-faint">{count}</span>
        </span>
        <span aria-hidden className="text-faint transition group-open:rotate-90">
          ›
        </span>
      </summary>
      <div className="mt-1.5 space-y-1 px-1">{children}</div>
    </details>
  );
}

/** A row in the guide: a tick, then the item (a link, or a button that opens its card). */
function Row({ tick, children }: { tick: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 text-sm">
      {tick}
      <div className="min-w-0 flex-1 pt-0.5">{children}</div>
    </div>
  );
}

function RefRow({ r, ctx }: { r: StudyRef; ctx: Ctx }) {
  const [open, setOpen] = useState(false);
  return (
    <Row tick={<SaveTick item={{ id: r.key, kind: r.kind, label: r.label, href: r.read ?? r.card?.url }} ctx={ctx} label={r.label} />}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="text-left hover:text-accent">
        <span className={r.kind === "name" ? "" : "italic"}>{r.label}</span>
        {r.kind === "word" && r.lang && <span className="ml-1.5 text-xs text-faint">{r.lang}</span>}
        {r.kind === "book" && r.by && <span className="ml-1.5 text-xs text-faint">{r.by}</span>}
      </button>
      {open && <RefCard r={r} ctx={ctx} onClose={() => setOpen(false)} />}
    </Row>
  );
}

/** The verses the article cites, once each, in order. */
export function uniqueVerses(found: FoundRef[]) {
  const seen = new Set<string>();
  return found.filter((r) => {
    const k = `${r.ref.work}/${r.ref.book}/${r.ref.chapter}/${r.verse ?? ""}/${r.to ?? ""}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** The Study guide: beside the text on wide screens, folded under the title on narrow ones. */
export function StudyGuide({ article, depth, verses }: { article: Article; depth: Depth; verses: FoundRef[] }) {
  const ctx = { slug: article.slug, articleTitle: article.title };
  const refs = article.tiers[depth]?.study ?? [];
  const words = refs.filter((r) => r.kind === "word");
  const names = refs.filter((r) => r.kind === "name");
  const books = refs.filter((r) => r.kind === "book");
  const vs = useMemo(() => uniqueVerses(verses), [verses]);
  const tick = (id: string, kind: SavedKind, label: string, href?: string) => <SaveTick item={{ id, kind, label, href }} ctx={ctx} label={label} />;
  const total = vs.length + refs.length + article.themes.length + (article.related?.length ?? 0);
  if (!total) return null;
  return (
    <div className="text-muted">
      <p className="mb-2 px-1 text-xs text-faint">Tick anything to save it for study (My Study → Articles).</p>
      <Section title="Verses" count={vs.length} open>
        {vs.map((r) => {
          const href = readHref(r.ref, undefined, r.verse && r.to ? `${r.verse}-${r.to}` : r.verse);
          return (
            <Row key={r.label + r.start} tick={<VerseTick r={r} href={href} ctx={ctx} />}>
              <RefLink r={r} target="va-verses" />
            </Row>
          );
        })}
      </Section>
      <Section title="Words from other languages" count={words.length} open>
        {words.map((r) => (
          <RefRow key={r.key} r={r} ctx={ctx} />
        ))}
      </Section>
      <Section title="Names" count={names.length}>
        {names.map((r) => (
          <RefRow key={r.key} r={r} ctx={ctx} />
        ))}
      </Section>
      <Section title="Books" count={books.length}>
        {books.map((r) => (
          <RefRow key={r.key} r={r} ctx={ctx} />
        ))}
      </Section>
      <Section title="Themes" count={article.themes.length}>
        {article.themes.map((t) => (
          <Row key={t} tick={tick(`t:${t}`, "theme", t, `/articles?theme=${encodeURIComponent(t)}`)}>
            <Link href={`/articles?theme=${encodeURIComponent(t)}`} className="capitalize hover:text-accent">
              {t}
            </Link>
          </Row>
        ))}
      </Section>
      <Section title="Related articles" count={article.related?.length ?? 0}>
        {article.related?.map((a) => (
          <Row key={a.slug} tick={tick(`a:${a.slug}`, "article", a.title, `/articles/${a.slug}`)}>
            <Link href={`/articles/${a.slug}`} className="hover:text-accent">
              {a.title}
            </Link>
            {a.shared.length > 0 && <span className="block text-xs text-faint">{a.shared.join(" · ")}</span>}
          </Row>
        ))}
      </Section>
    </div>
  );
}

const PAGE_BUTTON =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-paper text-xl leading-none text-ink outline-none hover:border-accent focus-visible:ring-2 focus-visible:ring-accent aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:border-line";

/**
 * The related articles, two at a time with ‹ › to page through the rest (my brother's ticket, Dec 3). The buttons are
 * 44px and use aria-disabled at the ends (a disabled button would drop the keyboard focus); the page resets for a new
 * article. A count ("3–4 of 7") is read out on each page turn.
 */
function RelatedPager({ slug, related }: { slug: string; related: RelatedArticle[] }) {
  const [at, setAt] = useState({ slug, page: 0 });
  const view = pageOf(related, at.slug === slug ? at.page : 0, RELATED_PAGE_SIZE);
  const go = (to: number) => setAt({ slug, page: to });
  const read = useReadArticles(); // this device's read marks (empty on the server, so no hydration mismatch)
  const first = view.page * RELATED_PAGE_SIZE + 1;
  const last = first + view.items.length - 1;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p id="related-articles" className="text-xs font-semibold uppercase tracking-wide text-faint">
          Related articles
        </p>
        {view.pages > 1 && (
          <div className="flex items-center gap-2">
            <span aria-live="polite" className="text-xs text-faint">
              <span className="sr-only">Showing </span>
              {first === last ? first : `${first}–${last}`} of {related.length}
            </span>
            <button type="button" aria-label="Previous related articles" aria-disabled={!view.hasPrev} onClick={() => view.hasPrev && go(view.page - 1)} className={PAGE_BUTTON}>
              <span aria-hidden>‹</span>
            </button>
            <button type="button" aria-label="Next related articles" aria-disabled={!view.hasNext} onClick={() => view.hasNext && go(view.page + 1)} className={PAGE_BUTTON}>
              <span aria-hidden>›</span>
            </button>
          </div>
        )}
      </div>
      <ul aria-labelledby="related-articles" className="grid gap-2 sm:grid-cols-2">
        {view.items.map((a) => (
          <li key={a.slug}>
            <Link href={`/articles/${a.slug}`} className="flex h-full min-h-11 flex-col rounded-xl border border-line bg-paper p-3 hover:border-accent">
              <span className="flex items-start justify-between gap-2">
                <span className="block font-serif text-ink">{a.title}</span>
                {isRead(read, a.slug) && (
                  <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-xs text-accent">
                    <CheckIcon width={12} height={12} aria-hidden />
                    Read
                  </span>
                )}
              </span>
              {a.shared.length > 0 && <span className="mt-0.5 block text-xs text-faint">{a.shared.join(" · ")}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * "Further study", at the end of the article: related articles and the books it names. (The texts it quotes, with their
 * ticks, were here too; my brother, Dec 6, hub 078cf8a8: they're all in the study guide at the side, so they went.)
 * Last, one quiet line to the Study lab, or to the lab tool the article fits (hub 21f5c6fa, src/lib/cross-links.ts).
 */
export function FurtherStudy({ article, depth }: { article: Article; depth: Depth; verses?: FoundRef[] }) {
  const ctx = { slug: article.slug, articleTitle: article.title };
  const books = (article.tiers[depth]?.study ?? []).filter((r) => r.kind === "book");
  const lab = crossLinksOn(SITE_SIDE) ? labLineFor(article, depth) : null;
  if (!article.related?.length && !books.length && !lab) return null;
  return (
    <section aria-labelledby="further-study" className="space-y-4 rounded-2xl border border-line bg-panel p-4 print:hidden">
      <h2 id="further-study" className="font-serif text-xl font-semibold text-ink">
        Further study
      </h2>
      {article.related && article.related.length > 0 && <RelatedPager slug={article.slug} related={article.related} />}
      {books.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-faint">Books it names</p>
          <div className="space-y-1">
            {books.map((r) => (
              <RefRow key={r.key} r={r} ctx={ctx} />
            ))}
          </div>
        </div>
      )}
      {lab && (
        <p className="text-sm">
          <Link href={lab.href} className="text-accent underline-offset-2 hover:underline">
            {lab.text} <span aria-hidden>→</span>
          </Link>
        </p>
      )}
      {/* a founder's device only: the private lab pages on the same subject (hub 2eb87843) */}
      <LabLinksSlot slug={article.slug} />
    </section>
  );
}

/**
 * Share and Download PDF, one button in the article's top bar (docs/articles-review.md, 8: a shorter top on phones).
 * Share sends the link (the phone's share sheet, or copied), optionally with the article's reflection questions and,
 * only if ticked, this reader's own answers (kept private otherwise). Download PDF opens the print window; when this
 * reader has written answers or made highlights and notes, it asks whether to put them in.
 */
/** `marks`: how many highlights and notes this reader has in the article (they go in the PDF only with the choice). */
export function ShareMenu({ article, depth, questions, answers, marks = 0 }: { article: Article; depth: Depth; questions: string[]; answers: () => string[]; marks?: number }) {
  const [withQs, setWithQs] = useState(true);
  const [withAnswers, setWithAnswers] = useState(false);
  const [done, setDone] = useState("");
  const share = async () => {
    const url = `${window.location.origin}/articles/${article.slug}?depth=${depth}`;
    const lines = [article.title, url];
    if (withQs && questions.length) {
      const ans = withAnswers ? answers() : [];
      lines.push("", "Reflection:");
      questions.forEach((q, i) => {
        lines.push(`${i + 1}. ${q}`);
        if (withAnswers && ans[i]?.trim()) lines.push(`   My answer: ${ans[i].trim()}`);
      });
    }
    const text = lines.join("\n");
    try {
      if (navigator.share) {
        // (the link goes in url; the text carries the questions and answers, without the link again)
        await navigator.share({ title: article.title, text: lines.length > 2 ? lines.slice(2).join("\n").trim() : undefined, url });
        setDone("Shared");
      } else {
        await navigator.clipboard.writeText(text);
        setDone("Copied, ready to paste");
      }
    } catch {
      /* the share sheet was closed */
    }
  };
  /**
   * The print window ("Save as PDF"). Answers print only under html[data-print-answers="show"] (globals.css), so a
   * left-over or missing mark can never put them in a PDF by accident. The mark goes on afterprint, after 60 s if
   * afterprint never comes, and when this menu leaves the page.
   */
  const clearPrint = useRef<(() => void) | null>(null);
  useEffect(() => () => clearPrint.current?.(), []);
  const print = (withMine: boolean, close: () => void) => {
    clearPrint.current?.();
    const root = document.documentElement;
    root.setAttribute(PRINT_ANSWERS_ATTR, withMine ? "show" : "hide");
    let timer: ReturnType<typeof setTimeout> | undefined = undefined;
    const end = () => {
      root.removeAttribute(PRINT_ANSWERS_ATTR);
      window.removeEventListener("afterprint", end);
      clearTimeout(timer);
      clearPrint.current = null;
    };
    timer = setTimeout(end, 60_000);
    window.addEventListener("afterprint", end);
    clearPrint.current = end;
    close();
    window.print();
  };
  const head = "text-xs font-semibold uppercase tracking-wide text-faint";
  return (
    <BarPopup id="article-share" label="Share or download PDF" title="Share, or download a PDF" icon={<ShareIcon width={19} height={19} />}>
      {(close) => {
        const hasAnswers = pdfAsksAboutAnswers(answers());
        const asks = hasAnswers || marks > 0;
        const withLabel = pdfMineLabel(hasAnswers, marks > 0);
        return (
          <div className="space-y-3">
            <p className={head}>Share</p>
            {questions.length > 0 && (
              <>
                <label className="flex cursor-pointer items-start gap-2">
                  <input type="checkbox" checked={withQs} onChange={(e) => setWithQs(e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--accent)]" />
                  <span>Include the reflection questions</span>
                </label>
                <label className={`flex cursor-pointer items-start gap-2 ${withQs ? "" : "opacity-50"}`}>
                  <input type="checkbox" disabled={!withQs} checked={withAnswers} onChange={(e) => setWithAnswers(e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--accent)]" />
                  <span>
                    Include my answers <span className="block text-xs text-muted">Off unless you tick it: your answers stay private.</span>
                  </span>
                </label>
              </>
            )}
            <button type="button" onClick={share} className="min-h-11 w-full rounded-lg bg-ink px-3 py-2 text-paper hover:opacity-90">
              Share link
            </button>
            {done && (
              <p role="status" className="text-xs text-muted">
                {done}
              </p>
            )}
            <div className="space-y-2 border-t border-line pt-3">
              <p className={head}>Download PDF</p>
              {asks ? (
                <>
                  <p>Your own {[hasAnswers && "answers", marks > 0 && "notes and highlights"].filter(Boolean).join(" and ")} in the PDF?</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => print(true, close)} className="min-h-11 rounded-lg bg-ink px-3 py-2 text-paper hover:opacity-90">
                      {withLabel}
                    </button>
                    <button type="button" onClick={() => print(false, close)} className="min-h-11 rounded-lg border border-line bg-paper px-3 py-2 hover:border-accent">
                      Without
                    </button>
                  </div>
                  <p className="text-xs text-muted">
                    Without: the plain article{questions.length ? ", with a blank space under each question to write by hand" : ""}.
                  </p>
                </>
              ) : (
                <button type="button" onClick={() => print(false, close)} className="min-h-11 w-full rounded-lg border border-line bg-paper px-3 py-2 hover:border-accent">
                  <span aria-hidden>⤓ </span>Download PDF
                </button>
              )}
              <p className="text-xs text-muted">Opens the print window: choose &ldquo;Save as PDF&rdquo;.</p>
            </div>
          </div>
        );
      }}
    </BarPopup>
  );
}

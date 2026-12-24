"use client";
/**
 * Echoes V2 (study lab; my brother's tickets 7a62bb28 and 522af5d0, plan docs/echoes-v2.md): where later texts quote,
 * echo or retell earlier ones.
 *
 *  - Quotations: every New Testament quotation of the Old and its clearest allusions, each labelled which it is,
 *    filtered by the book quoting or the book quoted, both texts side by side (KJV);
 *  - Across traditions: accounts and sayings told in more than one tradition, the Bible quoting books outside it, the
 *    Gospel of Thomas beside the Gospels and the Bible repeating itself, each with what is alike and what differs;
 *  - Maps (Advanced only): the Bible's books linked by the checked quotations or by closeness of meaning, and a
 *    constellation of the works that share stories.
 *
 * Third version (same ticket 522af5d0 reopened, Dec 24; docs/study-lab-design-v3.md 5.5: "very blocky", "a lot of
 * scrolling", "better use of desktop screen space"): on ToolShell and ItemBrowser, master-detail. The quotations are a
 * compact list, one line each, grouped by the New Testament book quoting (a rail of books, 20 a page); hovering or
 * focusing a row shows the first words of both texts; choosing one opens the pair in the side panel from 1280px, or
 * under its row below that. The filters (book quoted, kind) fold under the rail. The stories are a gallery grouped by
 * kind of echo, and a chosen one opens full width under it. The maps (Advanced) are full width.
 *
 * The list and the gallery come from the server without their texts (src/app/echoes/page.tsx), so the first HTML has
 * every name and link; the texts load from public/echoes/v2 (scripts/build-echoes-v2.mts) when the page opens.
 *
 * Addresses (lib/echoes.ts readEchoesAddress): ?v=bible/isa/7:14 (the verse menu's and Study Lab drawer's "Echoes")
 * names what that verse is part of above the list and opens its quotation; ?story=flood opens that story;
 * ?tab=quotes|stories|map goes to that part; ?book=mat (the quoting book, the list's group) / ?from=isa (the quoted
 * book) / ?kind=quote|allusion / ?p=2 (the list's page); ?group=thomas / ?work=quran (the gallery's group and filter).
 */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { noteLab } from "@/lib/lab-badges";
import { LabPage } from "./lab-page";
import { askAboutVerse, openAi } from "@/lib/ai-chat";
import { catalog, findBook, readHref } from "@/lib/catalog";
import { ADV } from "@/lib/mode";
import { ALL, clampPage, pageCount, type ListGroup } from "@/lib/lab-list";
import { ItemBrowser, type BrowserState } from "./lab/item-browser";
import { FlowSection, Reveal, ToolShell, type StartStep } from "./lab/tool-shell";
import {
  AI_VERSIONS,
  ECHO_BOOKS,
  ECHO_VERSION,
  NT_START,
  STORY_GROUPS,
  echoesHrefOf,
  echoesIn,
  expandRef,
  loadQuotes,
  loadStories,
  pairFor,
  parseVerse,
  readEchoesAddress,
  writeEchoesAddress,
  type EchoKind,
  type Quote,
  type QuoteRow,
  type QuotesFile,
  type StoriesFile,
  type Story,
  type StoryRow,
} from "@/lib/echoes";

/* ---------------- names and links ---------------- */

const bookName = (id: string) => findBook("bible", id)?.name ?? id;
const WORK_SHORT: Record<string, string> = {
  bible: "Bible",
  quran: "Quran",
  thomas: "Gospel of Thomas",
  "nt-apocrypha": "Early Christian writings",
  "ot-pseudepigrapha": "Pseudepigrapha",
  gilgamesh: "Gilgamesh",
  "enuma-elish": "Enuma Elish",
  hammurabi: "Code of Hammurabi",
  "mesha-stele": "Mesha Stele",
  "book-of-the-dead": "Book of the Dead",
  analects: "Analects",
  phaenomena: "Aratus",
  hesiod: "Hesiod",
  tanakh: "Tanakh",
};
function workName(work: string) {
  return WORK_SHORT[work] ?? catalog.works.find((w) => w.id === work)?.name.replace(/^The /, "") ?? work;
}

/** "Isaiah 7:14", "Mark 1:2–3", "Quran 11:37", "Gospel of Thomas, saying 20", "Gilgamesh, tablet 11" */
function labelOf(ref: string) {
  const r = parseVerse(ref);
  const vs = r.end ? `${r.verse}–${r.end}` : r.verse;
  if (r.work === "bible") return `${bookName(r.book)} ${r.chapter}:${vs}`;
  if (r.work === "quran") return `Quran ${r.chapter}:${vs}`;
  if (r.work === "thomas") return `Gospel of Thomas, saying${r.end ? "s" : ""} ${vs}`;
  if (r.work === "gilgamesh") return `Gilgamesh, tablet ${r.chapter}`;
  const book = findBook(r.work, r.book);
  const name = book?.name ?? workName(r.work);
  return book?.chapters === 1 ? `${name} ${vs}` : `${name} ${r.chapter}:${vs}`;
}
function hrefOf(ref: string) {
  const r = parseVerse(ref);
  return readHref({ work: r.work, book: r.book, chapter: r.chapter }, [ECHO_VERSION[r.work] ?? "kjv"], r.verse);
}
const unique = (list: string[]) => list.filter((w, i, a) => a.indexOf(w) === i);
const ntBook = (q: { nt: string }) => parseVerse(q.nt).book;

/* ---------------- data ---------------- */

function useFile<T>(load: () => Promise<T>, on = true) {
  const [got, setGot] = useState<{ data: T | null; failed: boolean }>({ data: null, failed: false });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!on) return;
    let live = true;
    load().then(
      (data) => live && setGot({ data, failed: false }),
      () => live && setGot({ data: null, failed: true }),
    );
    return () => {
      live = false;
    };
  }, [load, attempt, on]);
  return { ...got, retry: () => setAttempt((n) => n + 1) };
}

function Loading({ failed, retry, what }: { failed: boolean; retry: () => void; what: string }) {
  return failed ? (
    <p className="text-sm text-muted">
      Couldn&apos;t load {what}. Check the connection and{" "}
      <button type="button" onClick={retry} className="inline-flex min-h-11 items-center text-accent underline">
        try again
      </button>
      .
    </p>
  ) : (
    <p className="text-sm text-faint">Loading {what}…</p>
  );
}

/** Notes written by AI are labelled wherever they show (the site's rule for AI text). */
function AiNoteLabel() {
  return <span className="whitespace-nowrap rounded bg-raised px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-faint">AI-written</span>;
}

const chip = (on: boolean) => `min-h-11 rounded-full border px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent ${on ? "border-accent bg-accent-soft text-ink" : "border-line text-muted hover:bg-panel"}`;
const SELECT = "min-h-11 w-full rounded-xl border border-line bg-paper px-2 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent";
const LINK_BTN = "inline-flex min-h-11 items-center text-sm font-medium text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent";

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
const smooth = () => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

/* ---------------- verses ---------------- */

function Verse({ refId, text, n, sub }: { refId: string; text?: string; n?: string; sub?: string }) {
  const r = parseVerse(refId);
  const own = r.work === "quran" && n && n !== r.verse ? ` (Pickthall numbers it ${n})` : "";
  const ai = AI_VERSIONS.has(ECHO_VERSION[r.work] ?? "") ? " · our AI translation" : "";
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-xs">
        <Link href={hrefOf(refId)} prefetch={false} className="font-semibold text-accent hover:underline">
          {labelOf(refId)}
        </Link>
        <span className="text-faint">
          {own}
          {ai}
          {sub ? ` · ${sub}` : ""}
        </span>
      </p>
      <p className="whitespace-pre-line break-words font-serif text-[15px] leading-relaxed text-ink">{text ?? "Not found in this version."}</p>
    </div>
  );
}

function ask(title: string, lines: string[]) {
  askAboutVerse({
    reference: title,
    texts: [{ abbr: "Echoes", name: "The texts as Echoes shows them (Bible: KJV; Quran: Pickthall; others as named)", language: "English", text: lines.join("\n\n") }],
  });
}

/* ---------------- 1. quotations ---------------- */

const KIND_LABEL = { quote: "Quotation", allusion: "Allusion" } as const;
const KIND_TITLE = {
  quote: "Given as scripture or as spoken, or so closely that indexes of quotations list it",
  allusion: "A clear echo of the words, without quoting them",
} as const;
type KindFilter = "all" | EchoKind;
const PAGE = 20;
/** The pair the panel and "Start here" open with: Isaiah 7:14 in Matthew 1:23. */
const EXAMPLE_NT = "bible/mat/1:23";

function KindMark({ kind }: { kind: EchoKind }) {
  return (
    <span title={KIND_TITLE[kind]} className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${kind === "quote" ? "bg-accent-soft text-accent" : "border border-line text-muted"}`}>
      {KIND_LABEL[kind]}
    </span>
  );
}

/** "Matthew 1:23 ← Isaiah 7:14" (and "Romans 3:10–12 ← Psalm 14:1–3, Psalm 53:1–3"). */
const pairLabel = (q: QuoteRow) => `${labelOf(q.nt)} ← ${q.ot.map(labelOf).join(", ")}`;
/** What the search box matches: both references, the books' names and the kind. */
const pairSearch = (q: QuoteRow) => `${pairLabel(q)} ${KIND_LABEL[q.kind]} ${q.nt} ${q.ot.join(" ")}`;
/** The first few words of a text, for a row's hover line. */
const firstLine = (t: string | undefined) => {
  if (!t) return "…";
  const s = t.replace(/\s+/g, " ").trim();
  return s.length > 110 ? `${s.slice(0, 108).replace(/\s+\S*$/, "")}…` : s;
};

/** One quotation as a row: one line; hover or keyboard focus shows the first line of both texts. */
function QuoteLine({ q, on, texts, onSelect, head, headFirst, wide }: { q: QuoteRow; on: boolean; texts: QuotesFile["texts"] | null; onSelect: () => void; head?: string; headFirst?: boolean; wide: boolean }) {
  const tip = `echo-tip-${q.id}`;
  return (
    <>
      {head && <p className={`px-3 pb-1 font-serif text-base font-semibold text-ink ${headFirst ? "" : "pt-4"}`}>{head}</p>}
      <div className="relative">
        <button
          type="button"
          id={`echo-row-${q.id}`}
          // (a computer: the row picks what the side panel shows; narrower: it opens the pair under itself)
          aria-pressed={wide ? on : undefined}
          aria-expanded={wide ? undefined : on}
          aria-controls={!wide && on ? `echo-pair-${q.id}` : undefined}
          aria-describedby={texts && !on ? tip : undefined}
          onClick={onSelect}
          className={`peer flex min-h-11 w-full items-center gap-2 rounded-xl px-3 py-1.5 text-left text-sm outline-none transition hover:bg-panel focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none ${on ? "bg-accent-soft text-ink" : "text-ink"}`}
        >
          <span className="min-w-0 flex-1 truncate">
            <span className="font-medium">{labelOf(q.nt)}</span>
            <span aria-hidden className="px-1.5 text-accent">
              ←
            </span>
            <span className="sr-only"> {q.kind === "quote" ? "quotes" : "echoes"} </span>
            <span className="text-muted">{q.ot.map(labelOf).join(", ")}</span>
          </span>
          <span aria-hidden className="text-faint">
            ·
          </span>
          <KindMark kind={q.kind} />
        </button>
        {/* the first line of both texts: on hover (a mouse) or keyboard focus, never in the way of a tap */}
        {texts && !on && (
          <div id={tip} role="tooltip" className="pointer-events-none absolute inset-x-2 top-full z-20 mt-1 hidden space-y-1 rounded-xl bg-raised px-3 py-2 text-xs leading-snug shadow-lg peer-hover:block peer-focus-visible:block">
            {q.ot.map((r) => (
              <p key={r} className="truncate">
                <span className="font-semibold text-ink">{labelOf(r)}</span> <span className="font-serif text-muted">{firstLine(texts[r])}</span>
              </p>
            ))}
            <p className="truncate">
              <span className="font-semibold text-ink">{labelOf(q.nt)}</span> <span className="font-serif text-muted">{firstLine(texts[q.nt])}</span>
            </p>
          </div>
        )}
      </div>
    </>
  );
}

/** A pair opened: both texts side by side, the note, Ask AI. In the side panel on a wide screen, under its row otherwise. */
function PairDetail({ q, data, failed, retry, inPanel, onBack }: { q: QuoteRow; data: QuotesFile | null; failed: boolean; retry: () => void; inPanel?: boolean; onBack?: () => void }) {
  const full: Quote | undefined = data ? data.items.filter((x) => x.id === q.id)[0] : undefined;
  const texts = data?.texts;
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <KindMark kind={q.kind} />
        {onBack && (
          <button type="button" onClick={onBack} className={`${LINK_BTN} text-xs`}>
            ← Back to the list
          </button>
        )}
      </div>
      <h3 className="mt-2 font-serif text-xl font-semibold leading-snug text-ink">
        {labelOf(q.nt)} {q.kind === "quote" ? "quotes" : "echoes"} {q.ot.map(labelOf).join(" and ")}
      </h3>
      {!data ? (
        <div className="mt-3">
          <Loading failed={failed} retry={retry} what="the texts" />
        </div>
      ) : (
        <>
          <div className={`mt-4 grid gap-4 ${inPanel ? "grid-cols-2" : "sm:grid-cols-2"}`}>
            <div className="space-y-3">
              {q.ot.map((r) => (
                <Verse key={r} refId={r} text={texts?.[r]} sub="Old Testament" />
              ))}
            </div>
            <div className={inPanel ? "border-l border-line pl-4" : "sm:border-l sm:border-line sm:pl-4"}>
              <Verse refId={q.nt} text={texts?.[q.nt]} sub="New Testament" />
            </div>
          </div>
          {full?.note && (
            <p className="mt-4 text-sm text-muted">
              {full.note} <AiNoteLabel />
            </p>
          )}
          <button
            type="button"
            onClick={() =>
              ask(
                `${labelOf(q.nt)} and ${q.ot.map(labelOf).join(", ")}`,
                [...q.ot, q.nt].map((r) => `${labelOf(r)}: ${texts?.[r] ?? ""}`),
              )
            }
            className={`${LINK_BTN} mt-1`}
          >
            ✦ Ask AI about this {q.kind === "quote" ? "quotation" : "allusion"}
          </button>
        </>
      )}
    </div>
  );
}

/** The filters, folded under the book rail: the book quoted, the kind, the most quoted books. */
function QuoteFilters({ rows, from, kind, setFrom, setKind }: { rows: QuoteRow[]; from: string; kind: KindFilter; setFrom: (b: string) => void; setKind: (k: KindFilter) => void }) {
  const ot = useMemo(() => {
    const m = new Map<string, number>();
    for (const q of rows) for (const o of unique(q.ot.map((r) => parseVerse(r).book))) m.set(o, (m.get(o) ?? 0) + 1);
    return m;
  }, [rows]);
  const top = useMemo(() => [...ot].sort((a, b) => b[1] - a[1]).slice(0, 5), [ot]);
  const on = !!from || kind !== "all";
  return (
    <div id="echo-filters" tabIndex={-1} className="text-sm outline-none">
      {on && (
        <p className="flex flex-wrap items-center gap-x-2 text-muted" aria-live="polite">
          <span className="text-faint">Showing</span>
          {kind !== "all" && <span className="text-ink">{kind === "quote" ? "quotations" : "allusions"}</span>}
          {from && <span className="text-ink">from {bookName(from)}</span>}
          <button
            type="button"
            onClick={() => {
              setFrom("");
              setKind("all");
              // (this button goes with the filters it clears: the keyboard stays in the filters)
              window.setTimeout(() => document.getElementById("echo-filters")?.focus(), 0);
            }}
            className={LINK_BTN}
          >
            Clear
          </button>
        </p>
      )}
      <Reveal more="Filters" less="Hide filters">
        <div className="space-y-3">
          <label className="block space-y-1 text-xs text-faint">
            <span className="block">Quoting the Old Testament book</span>
            <select value={from} onChange={(e) => setFrom(e.target.value)} className={SELECT}>
              <option value="">Every book</option>
              {ECHO_BOOKS.slice(0, NT_START)
                .filter((b) => ot.has(b))
                .map((b) => (
                  <option key={b} value={b}>
                    {bookName(b)} ({ot.get(b)})
                  </option>
                ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Kind">
            {(
              [
                ["all", "All"],
                ["quote", "Quotations"],
                ["allusion", "Allusions"],
              ] as const
            ).map(([k, t]) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={chip(kind === k)}>
                {t}
              </button>
            ))}
          </div>
          {top.length > 0 && (
            <p className="text-xs text-faint">
              Most quoted:{" "}
              {top.map(([b, n], i) => (
                <span key={b}>
                  {i > 0 && ", "}
                  <button type="button" aria-pressed={from === b} onClick={() => setFrom(from === b ? "" : b)} className={`inline-flex min-h-11 items-center hover:underline ${from === b ? "font-semibold text-ink" : "text-accent"}`}>
                    {bookName(b)}
                  </button>{" "}
                  ({n})
                </span>
              ))}
              .
            </p>
          )}
        </div>
      </Reveal>
    </div>
  );
}

/* ---------------- 2. across traditions ---------------- */

const KIND_NAME: Record<Story["kind"], string> = { story: "Story", saying: "Saying", law: "Law", history: "History" };
/** (each group's longer line shows above the gallery once that group is chosen, so "All" stays short) */
const STORY_LIST_GROUPS: ListGroup[] = STORY_GROUPS.map((g) => ({ id: g.id, label: g.name }));

function verseTexts(r: string, texts: StoriesFile["texts"]) {
  const p = parseVerse(r);
  const out: { t: string; n?: string }[] = [];
  const last = Number(p.end ?? p.verse);
  for (let v = Number(p.verse); v <= last; v++) {
    const x = texts[`${p.work}/${p.book}/${p.chapter}:${v}`];
    if (x) out.push(x);
  }
  return out;
}

/** Ripples: the tool's mark (its painting is rings on still water), one ring per telling. */
function Ripples({ n, on }: { n: number; on: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 40 40" className={`hidden h-9 w-9 shrink-0 sm:block ${on ? "text-accent" : "text-faint group-hover:text-accent"}`}>
      {Array.from({ length: Math.min(4, Math.max(2, n)) }, (_, i) => (
        <circle key={i} cx={20} cy={20} r={4 + i * 5} fill="none" stroke="currentColor" strokeWidth={1.2} strokeOpacity={1 - i * 0.2} />
      ))}
    </svg>
  );
}

/** One story in the gallery: no frame, a ripple, its name and who tells it. */
function StoryTile({ s, on, onOpen }: { s: StoryRow; on: boolean; onOpen: () => void }) {
  return (
    <button
      type="button"
      id={`story-tile-${s.id}`}
      aria-pressed={on}
      aria-controls={on ? "echo-story" : undefined}
      onClick={onOpen}
      className={`group flex h-full min-h-11 w-full items-start gap-3 rounded-2xl border px-2 py-2.5 text-left sm:px-3 sm:py-3 outline-none transition hover:-translate-y-0.5 hover:bg-panel focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transform-none motion-reduce:transition-none ${on ? "border-accent bg-panel" : "border-transparent"}`}
    >
      <Ripples n={s.works.length} on={on} />
      <span className="min-w-0 flex-1">
        <span className="block font-serif text-base font-semibold leading-snug text-ink">{s.title}</span>
        <span className="mt-0.5 block truncate text-xs leading-snug text-faint" title={s.works.map(workName).join(" · ")}>
          {KIND_NAME[s.kind]} · {s.works.map(workName).join(" · ")}
        </span>
      </span>
    </button>
  );
}

/** A story opened, full width: each telling in its own column, then what is alike and what differs. */
function StoryView({ s, texts, onClose }: { s: Story; texts: StoriesFile["texts"]; onClose: () => void }) {
  useEffect(() => noteLab("echoes", `story:${s.id}`), [s.id]);
  const lines = s.tellings.flatMap((t) => t.verses.map((r) => `${labelOf(r)}: ${verseTexts(r, texts).map((x) => x.t).join(" ")}`));
  const group = STORY_GROUPS.filter((g) => g.id === s.group)[0];
  return (
    <article id="echo-story" tabIndex={-1} aria-labelledby={`story-${s.id}-title`} className="scroll-mt-24 space-y-5 outline-none">
      {/* (the old address target, kept: #story-<id>) */}
      <span id={`story-${s.id}`} className="block scroll-mt-24" />
      <span aria-hidden className="block h-px" style={{ background: "linear-gradient(to right, var(--accent), var(--line) 40%, transparent)" }} />
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">
            {group ? group.name : "Across traditions"} · {KIND_NAME[s.kind]}
          </p>
          <h3 id={`story-${s.id}-title`} className="mt-1 font-serif text-2xl font-semibold leading-tight text-ink">
            {s.title}
          </h3>
          <p className="mt-1.5 text-ink">{s.summary}</p>
        </div>
        <button type="button" onClick={onClose} className={LINK_BTN}>
          Close <span aria-hidden>&nbsp;✕</span>
        </button>
      </header>
      <div className={`grid gap-x-8 gap-y-6 ${s.tellings.length > 1 ? "md:grid-cols-2" : ""} ${s.tellings.length > 2 ? "xl:grid-cols-3" : ""}`}>
        {s.tellings.map((t, i) => (
          <div key={`${t.work}${i}`} className="min-w-0 space-y-3 border-l-2 border-line pl-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2">
              <h4 className="text-sm font-semibold text-ink">{workName(t.work)}</h4>
              <Link href={hrefOf(t.read)} prefetch={false} className="inline-flex min-h-11 items-center text-xs text-accent hover:underline">
                Read {t.where} →
              </Link>
            </div>
            {t.verses.map((r) => {
              const vs = verseTexts(r, texts);
              return <Verse key={r} refId={r} text={vs.length ? vs.map((x) => x.t).join(" ") : undefined} n={vs.length === 1 ? vs[0].n : undefined} />;
            })}
          </div>
        ))}
      </div>
      <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-accent-text">Alike</h4>
          <p className="mt-1 text-sm text-muted">{s.alike}</p>
        </div>
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-accent-text">Different</h4>
          <p className="mt-1 text-sm text-muted">{s.differ}</p>
        </div>
      </div>
      {s.scholars && (
        <p className="max-w-4xl text-sm text-muted">
          <span className="font-semibold text-ink">What scholars say: </span>
          {s.scholars}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={() => ask(`${s.title}: the tellings side by side`, lines)} className={LINK_BTN}>
          ✦ Ask AI about these tellings
        </button>
        <span className="text-[11px] text-faint">
          <AiNoteLabel /> Summary and notes written with AI, checked against the texts.
        </span>
      </div>
    </article>
  );
}

/* ---------------- 3. the maps (Advanced) ---------------- */

type BooksFile = { books: string[]; links: [number, number, number][] };
type PairsFile = Record<string, [string, string, number][]>;

let booksPromise: Promise<BooksFile> | null = null;
const loadBooks = () => {
  if (!booksPromise) {
    booksPromise = fetch("/echoes/books.json").then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<BooksFile>;
    });
    booksPromise.catch(() => {
      booksPromise = null;
    });
  }
  return booksPromise;
};
const pairFiles = new Map<string, Promise<PairsFile>>();
const loadPairs = (book: string) => {
  let p = pairFiles.get(book);
  if (!p) {
    p = fetch(`/echoes/${book}.json`).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<PairsFile>;
    });
    p.catch(() => pairFiles.delete(book));
    pairFiles.set(book, p);
  }
  return p;
};

const STEP = 10;
const PAD = 10;
const BASE = 190;
const W = PAD * 2 + STEP * (ECHO_BOOKS.length - 1);
const H = BASE + 16;
const xOf = (i: number) => PAD + i * STEP;
const arc = (a: number, b: number) => {
  const x1 = xOf(Math.min(a, b));
  const x2 = xOf(Math.max(a, b));
  const rx = (x2 - x1) / 2;
  return `M${x1} ${BASE}A${rx} ${rx * 0.55} 0 0 1 ${x2} ${BASE}`;
};

type MapMode = "meaning" | "quotes" | "traditions";

function Maps({ onStory }: { onStory: (id: string) => void }) {
  const [mode, setMode] = useState<MapMode>("quotes");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Which map">
        {(
          [
            ["quotes", "Quotations"],
            ["meaning", "Closeness of meaning"],
            ["traditions", "Traditions"],
          ] as const
        ).map(([k, t]) => (
          <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} className={chip(mode === k)}>
            {t}
          </button>
        ))}
      </div>
      {mode === "meaning" && <MeaningMap />}
      {mode === "quotes" && <QuotesMap />}
      {mode === "traditions" && <Constellation onStory={onStory} />}
    </div>
  );
}

function MeaningMap() {
  const [data, setData] = useState<BooksFile | null>(null);
  const [failed, setFailed] = useState(false);
  const [between, setBetween] = useState(false);
  useEffect(() => {
    let live = true;
    loadBooks().then(
      (d) => live && setData(d),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, []);
  const links = useMemo(() => (data ? data.links.filter(([a, b]) => !between || a < NT_START !== b < NT_START) : null), [data, between]);
  return (
    <ArcMap
      title="The Bible, linked to itself"
      intro="Each arc joins two books whose verses are closest in meaning: a thicker arc means more pairs of verses. Tap a book to light up its links."
      caveat="Worked out by a computer model from closeness of meaning, not a hand-made index: some pairs are look-alikes, not quotations."
      links={links}
      failed={failed}
      minShown={5}
      extra={
        <button type="button" aria-pressed={between} onClick={() => setBetween(!between)} className={chip(between)}>
          Old and New only
        </button>
      }
      unit="pairs of verses"
      pair={(a, b) => <MeaningPairs a={a} b={b} />}
    />
  );
}

function QuotesMap() {
  const { data, failed, retry } = useFile(loadQuotes);
  const links = useMemo(() => {
    if (!data) return null;
    const m = new Map<string, number>();
    for (const q of data.items) {
      const n = ECHO_BOOKS.indexOf(parseVerse(q.nt).book);
      for (const o of unique(q.ot.map((r) => parseVerse(r).book))) {
        const i = ECHO_BOOKS.indexOf(o);
        const k = `${Math.min(n, i)}|${Math.max(n, i)}`;
        m.set(k, (m.get(k) ?? 0) + 1);
      }
    }
    return [...m].map(([k, n]) => {
      const [a, b] = k.split("|").map(Number);
      return [a, b, n] as [number, number, number];
    });
  }, [data]);
  return (
    <ArcMap
      title="Where the New Testament quotes the Old"
      intro="Each arc joins a New Testament book to an Old Testament book it quotes or clearly echoes, from the list under Quotations: a thicker arc means more. Tap a book to light up its links."
      links={links}
      failed={failed}
      minShown={1}
      unit="quotations and allusions"
      pair={(a, b) => (data ? <PairQuotes a={a} b={b} data={data} retry={retry} /> : null)}
    />
  );
}

function PairQuotes({ a, b, data, retry }: { a: string; b: string; data: QuotesFile; retry: () => void }) {
  const list = data.items.filter((q) => {
    const n = parseVerse(q.nt).book;
    const os = q.ot.map((r) => parseVerse(r).book);
    return (n === a && os.indexOf(b) >= 0) || (n === b && os.indexOf(a) >= 0);
  });
  return (
    <ul className="divide-y divide-line">
      {list.map((q) => (
        <li key={q.id} className="py-4 first:pt-0">
          <PairDetail q={q} data={data} failed={false} retry={retry} />
        </li>
      ))}
    </ul>
  );
}

function ArcMap({
  title,
  intro,
  caveat,
  links,
  failed,
  minShown,
  extra,
  unit,
  pair,
}: {
  title: string;
  intro: string;
  caveat?: string;
  links: [number, number, number][] | null;
  failed: boolean;
  minShown: number;
  extra?: ReactNode;
  unit: string;
  pair: (a: string, b: string) => ReactNode;
}) {
  const [sel, setSel] = useState<number | null>(null);
  const [partner, setPartner] = useState<number | null>(null);
  const [allLinks, setAllLinks] = useState(false);
  const all = useMemo(() => links ?? [], [links]);
  const maxLink = Math.max(1, ...all.map((l) => l[2]));
  const widthOf = (n: number) => 0.4 + Math.sqrt(n / maxLink) * 4;
  const totals = useMemo(() => {
    const t = ECHO_BOOKS.map(() => 0);
    for (const [a, b, n] of all) {
      t[a] += n;
      t[b] += n;
    }
    return t;
  }, [all]);
  const maxTotal = Math.max(1, ...totals);
  const mine = useMemo(() => {
    if (sel === null) return [];
    return all
      .filter(([a, b]) => a === sel || b === sel)
      .map(([a, b, n]) => ({ j: a === sel ? b : a, n }))
      .sort((x, y) => y.n - x.n);
  }, [all, sel]);
  const choose = (i: number | null) => {
    setSel(i);
    setPartner(null);
    setAllLinks(false);
  };
  const faint = all.filter(([a, b, n]) => (sel === null ? n >= minShown : a !== sel && b !== sel && n >= minShown));
  const lit = sel === null ? [] : all.filter(([a, b]) => a === sel || b === sel);

  return (
    <div className="space-y-4">
      <div className="max-w-3xl space-y-1">
        <h3 className="font-serif text-xl font-semibold text-ink">{title}</h3>
        <p className="text-sm text-muted">{intro} The Old Testament runs on the left, the New on the right.</p>
        {caveat && <p className="text-xs text-faint">{caveat}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="echo-book">
          Book
        </label>
        <select id="echo-book" value={sel === null ? "" : String(sel)} onChange={(e) => choose(e.target.value === "" ? null : Number(e.target.value))} className={`${SELECT} w-auto bg-panel`}>
          <option value="">Choose a book…</option>
          <optgroup label="Old Testament">
            {ECHO_BOOKS.slice(0, NT_START).map((b, i) => (
              <option key={b} value={i}>
                {bookName(b)}
              </option>
            ))}
          </optgroup>
          <optgroup label="New Testament">
            {ECHO_BOOKS.slice(NT_START).map((b, i) => (
              <option key={b} value={i + NT_START}>
                {bookName(b)}
              </option>
            ))}
          </optgroup>
        </select>
        {extra}
        {sel !== null && (
          <button type="button" onClick={() => choose(null)} className={`${LINK_BTN} px-1`}>
            Clear
          </button>
        )}
      </div>
      <div className="rounded-3xl bg-panel p-2 sm:p-4">
        {failed ? (
          <p className="p-4 text-sm text-muted">Couldn&apos;t load the map. Check the connection and reload.</p>
        ) : !links ? (
          <p className="p-4 text-sm text-faint">Loading the map…</p>
        ) : (
          <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`Arc diagram: ${title}`}>
            <g fill="none" className="text-faint" stroke="currentColor">
              {faint.map(([a, b, n]) => (
                <path key={`${a}-${b}`} d={arc(a, b)} strokeWidth={widthOf(n)} strokeOpacity={sel === null ? 0.25 : 0.07} />
              ))}
            </g>
            <g fill="none" className="text-accent" stroke="currentColor">
              {lit.map(([a, b, n]) => {
                const other = a === sel ? b : a;
                return (
                  <path
                    key={`${a}-${b}`}
                    d={arc(a, b)}
                    strokeWidth={widthOf(n) * (partner === other ? 1.6 : 1)}
                    strokeOpacity={partner === null || partner === other ? 0.75 : 0.25}
                    className="cursor-pointer"
                    onClick={() => setPartner(other)}
                  />
                );
              })}
            </g>
            <line x1={xOf(0)} x2={xOf(NT_START - 1)} y1={BASE} y2={BASE} className="text-muted" stroke="currentColor" strokeWidth={1} />
            <line x1={xOf(NT_START)} x2={xOf(ECHO_BOOKS.length - 1)} y1={BASE} y2={BASE} className="text-accent" stroke="currentColor" strokeWidth={1} />
            {ECHO_BOOKS.map((b, i) => {
              const on = i === sel || i === partner;
              return (
                <g key={b} onClick={() => choose(i === sel ? null : i)} className="cursor-pointer">
                  <title>{bookName(b)}</title>
                  <rect x={xOf(i) - STEP / 2} y={BASE - 14} width={STEP} height={H - BASE + 14} fill="currentColor" fillOpacity={0} />
                  <circle cx={xOf(i)} cy={BASE} r={on ? 4.5 : 1.5 + Math.sqrt(totals[i] / maxTotal) * 3.5} className={on ? "text-accent" : i < NT_START ? "text-muted" : "text-ink"} fill="currentColor" />
                </g>
              );
            })}
          </svg>
        )}
        <div className="flex px-1 pt-1 text-[11px] text-faint">
          <span style={{ width: `${(NT_START / ECHO_BOOKS.length) * 100}%` }}>Old Testament: Genesis to Malachi</span>
          <span className="text-right" style={{ width: `${((ECHO_BOOKS.length - NT_START) / ECHO_BOOKS.length) * 100}%` }}>
            New: Matthew to Revelation
          </span>
        </div>
      </div>
      {sel !== null && links && (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <div className="space-y-3">
            <h4 className="font-serif text-lg font-semibold text-ink">{bookName(ECHO_BOOKS[sel])}: its links</h4>
            {mine.length === 0 ? (
              <p className="text-sm text-muted">No links here.</p>
            ) : (
              <>
                <ul className="space-y-0.5">
                  {(allLinks ? mine : mine.slice(0, 10)).map(({ j, n }) => (
                    <li key={j}>
                      <button
                        type="button"
                        aria-pressed={partner === j}
                        onClick={() => setPartner(partner === j ? null : j)}
                        className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent ${partner === j ? "bg-accent-soft text-ink" : "text-ink hover:bg-panel"}`}
                      >
                        <span className="w-32 shrink-0 truncate">
                          {bookName(ECHO_BOOKS[j])}
                          <span className="text-faint">{j < NT_START ? " · OT" : " · NT"}</span>
                        </span>
                        <span className="h-2 flex-1 overflow-hidden rounded bg-raised">
                          <span className="block h-2 rounded bg-accent" style={{ width: `${Math.max(3, (n / mine[0].n) * 100)}%` }} />
                        </span>
                        <span className="w-12 shrink-0 text-right text-xs text-muted">{n.toLocaleString()}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {mine.length > 10 && (
                  <button type="button" onClick={() => setAllLinks(!allLinks)} className={LINK_BTN}>
                    {allLinks ? "Show the top ten" : `Show all ${mine.length} books`}
                  </button>
                )}
                <p className="text-xs text-faint">The number is how many {unit} link the two books. Tap one to read them.</p>
              </>
            )}
          </div>
          <div className="min-w-0">{partner !== null ? pair(ECHO_BOOKS[sel], ECHO_BOOKS[partner]) : <p className="text-sm text-faint">Choose a book on the left to read the pairs.</p>}</div>
        </div>
      )}
    </div>
  );
}

function MeaningPairs({ a, b }: { a: string; b: string }) {
  const [got, setGot] = useState<{ key: string; pairs: [string, string, number][] | null } | null>(null);
  const key = `${a}|${b}`;
  // a pair of books opened, for the study lab's badges (either order counts once)
  useEffect(() => noteLab("echoes", [a, b].sort().join("|")), [a, b]);
  useEffect(() => {
    let live = true;
    loadPairs(a).then(
      (f) => live && setGot({ key: `${a}|${b}`, pairs: f[b] ?? [] }),
      () => live && setGot({ key: `${a}|${b}`, pairs: null }),
    );
    return () => {
      live = false;
    };
  }, [a, b]);
  const pairs = got && got.key === key ? got.pairs : undefined;
  const refs = useMemo(() => (pairs ? pairs.flatMap(([x, y]) => [`bible/${a}/${x}`, `bible/${b}/${y}`]) : []), [pairs, a, b]);
  const texts = useBibleVerses(refs);
  if (pairs === undefined) return <p className="text-sm text-faint">Loading…</p>;
  if (pairs === null) return <p className="text-sm text-muted">Couldn&apos;t load these pairs. Check the connection and try again.</p>;
  return (
    <div className="space-y-3">
      <h4 className="text-sm font-semibold text-ink">
        {bookName(a)} and {bookName(b)}: the closest pairs
      </h4>
      <ul className="divide-y divide-line">
        {pairs.map(([x, y, s]) => (
          <li key={`${x}-${y}`} className="grid gap-3 py-3 sm:grid-cols-2">
            <Verse refId={`bible/${a}/${x}`} text={texts ? texts[`bible/${a}/${x}`] : "…"} />
            <Verse refId={`bible/${b}/${y}`} text={texts ? texts[`bible/${b}/${y}`] : "…"} sub={`closeness ${s} of 100`} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** KJV texts for the closeness map's pairs (two Bible books at a time), loaded only when a pair is opened. */
function useBibleVerses(refs: string[]) {
  const key = refs.join(" ");
  const [got, setGot] = useState<{ key: string; texts: Record<string, string> } | null>(null);
  useEffect(() => {
    if (!key) return;
    let live = true;
    const list = key.split(" ");
    const books = unique(list.map((r) => parseVerse(r).book));
    void import("@/lib/chapter-store").then(({ fetchBook }) =>
      Promise.all(books.map((b) => fetchBook("bible", "kjv", b).then((f) => [b, f] as const))).then(
        (files) => {
          const byBook = new Map(files);
          const texts: Record<string, string> = {};
          for (const ref of list) {
            const r = parseVerse(ref);
            const vs = (byBook.get(r.book)?.chapters?.[String(r.chapter)]?.verses ?? []) as { v: string; t: string }[];
            const v = vs.find((x) => x.v === r.verse);
            if (v) texts[ref] = v.t;
          }
          if (live) setGot({ key, texts });
        },
        () => live && setGot({ key, texts: {} }),
      ),
    );
    return () => {
      live = false;
    };
  }, [key]);
  return got && got.key === key ? got.texts : null;
}

/**
 * The works that share stories, as a constellation: the Bible at the centre, a line for each pair of works that tell
 * the same story (thicker for more), each dot sized by how many stories it tells here. Tap a work for its stories.
 */
function Constellation({ onStory }: { onStory: (id: string) => void }) {
  const { data, failed, retry } = useFile(loadStories);
  const [sel, setSel] = useState<string | null>(null);
  const graph = useMemo(() => {
    if (!data) return null;
    const count = new Map<string, number>();
    const edges = new Map<string, number>();
    for (const s of data.items) {
      const ws = unique(s.tellings.map((t) => t.work));
      for (const w of ws) count.set(w, (count.get(w) ?? 0) + 1);
      for (let i = 0; i < ws.length; i++)
        for (let j = i + 1; j < ws.length; j++) {
          const k = [ws[i], ws[j]].sort().join("|");
          edges.set(k, (edges.get(k) ?? 0) + 1);
        }
    }
    const ring = [...count.keys()].filter((w) => w !== "bible").sort((a, b) => (count.get(b) ?? 0) - (count.get(a) ?? 0) || a.localeCompare(b));
    const pos = new Map<string, [number, number]>([["bible", [200, 200]]]);
    ring.forEach((w, i) => {
      const t = (i / ring.length) * Math.PI * 2 - Math.PI / 2;
      pos.set(w, [200 + Math.cos(t) * 140, 200 + Math.sin(t) * 140]);
    });
    return { count, edges, pos };
  }, [data]);
  if (!data || !graph) return <Loading failed={failed} retry={retry} what="the stories" />;
  const max = Math.max(1, ...graph.count.values());
  const mine = sel ? data.items.filter((s) => s.tellings.some((t) => t.work === sel)) : [];
  return (
    <div className="space-y-4">
      <div className="max-w-3xl space-y-1">
        <h3 className="font-serif text-xl font-semibold text-ink">The works that share stories</h3>
        <p className="text-sm text-muted">
          Each dot is a book or tradition on the site; a line joins two that tell the same story or saying, thicker for
          more. Tap a dot to list its stories. A shared story is a parallel, not a sign that one took from another.
        </p>
      </div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,36rem)_minmax(0,1fr)]">
        <div className="rounded-3xl bg-panel p-2">
          <svg viewBox="-60 0 520 400" className="mx-auto block h-auto w-full max-w-lg" role="img" aria-label="Constellation of the works that share stories">
            <g className="text-faint" stroke="currentColor">
              {[...graph.edges].map(([k, n]) => {
                const [a, b] = k.split("|");
                const [x1, y1] = graph.pos.get(a)!;
                const [x2, y2] = graph.pos.get(b)!;
                const on = sel === a || sel === b;
                return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={0.6 + Math.sqrt(n) * 0.9} strokeOpacity={sel ? (on ? 0.9 : 0.08) : 0.35} className={on ? "text-accent" : undefined} />;
              })}
            </g>
            {[...graph.pos].map(([w, [x, y]]) => {
              const on = sel === w;
              const r = 4 + Math.sqrt((graph.count.get(w) ?? 1) / max) * 12;
              const right = x >= 200;
              return (
                <g key={w} onClick={() => setSel(on ? null : w)} className="cursor-pointer">
                  <title>
                    {workName(w)}: {graph.count.get(w)} {graph.count.get(w) === 1 ? "story" : "stories"}
                  </title>
                  <circle cx={x} cy={y} r={Math.max(r, 14)} fill="currentColor" fillOpacity={0} />
                  <circle cx={x} cy={y} r={r} fill="currentColor" className={on ? "text-accent" : w === "bible" ? "text-ink" : "text-muted"} />
                  <text x={w === "bible" ? x : x + (right ? r + 3 : -r - 3)} y={w === "bible" ? y + r + 12 : y + 3.5} textAnchor={w === "bible" ? "middle" : right ? "start" : "end"} fontSize={11} fill="currentColor" className={on ? "text-accent" : "text-ink"}>
                    {workName(w)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <div className="min-w-0 space-y-2">
          {sel ? (
            <>
              <h4 className="font-serif text-lg font-semibold text-ink">{workName(sel)}</h4>
              <ul className="space-y-0.5">
                {mine.map((s) => (
                  <li key={s.id}>
                    <button type="button" onClick={() => onStory(s.id)} className="flex min-h-11 w-full items-baseline justify-between gap-3 rounded-xl px-2 py-2 text-left text-sm text-ink outline-none hover:bg-panel focus-visible:ring-2 focus-visible:ring-accent">
                      <span>{s.title}</span>
                      <span className="shrink-0 text-xs text-faint">
                        {unique(s.tellings.map((t) => workName(t.work)))
                          .filter((w) => w !== workName(sel))
                          .join(" · ")}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-sm text-faint">Tap a dot to list the stories it shares.</p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- a verse's echoes (?v=) ---------------- */

/** The verse an address names (?v=), and what it is part of: one line of links above the list, no box. */
function VerseEchoes({ verse, rows, onPair, onStory }: { verse: string; rows: QuoteRow[]; onPair: (id: string) => void; onStory: (id: string) => void }) {
  const s = useFile(loadStories);
  const quotes = rows.filter((q) => expandRef(q.nt).indexOf(verse) >= 0 || q.ot.some((r) => expandRef(r).indexOf(verse) >= 0));
  const stories = s.data ? echoesIn(verse, [], s.data.items).stories : [];
  if (!s.data && s.failed) return <Loading failed retry={s.retry} what="this verse's echoes" />;
  if (s.data && !quotes.length && !stories.length) return <p className="text-sm text-muted">No echoes listed for {labelOf(verse)} yet.</p>;
  const parts = [
    quotes.length ? `${quotes.length} ${quotes.length === 1 ? "quotation" : "quotations"}` : "",
    stories.length ? `${stories.length} ${stories.length === 1 ? "story" : "stories"} across traditions` : "",
  ].filter(Boolean);
  return (
    <section aria-labelledby="echo-verse-title" className="border-l-2 border-accent pl-4">
      <h3 id="echo-verse-title" className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">
        {labelOf(verse)}
        {parts.length ? `: ${parts.join(" and ")}` : ""}
      </h3>
      <ul className="mt-1 flex flex-wrap gap-x-5">
        {quotes.map((q) => (
          <li key={q.id}>
            <button type="button" onClick={() => onPair(q.id)} className={LINK_BTN}>
              {pairLabel(q)}
            </button>
          </li>
        ))}
        {stories.map((x) => (
          <li key={x.id}>
            <button type="button" onClick={() => onStory(x.id)} className={LINK_BTN}>
              {x.title} ({unique(x.tellings.map((t) => workName(t.work))).join(", ")}) →
            </button>
          </li>
        ))}
        {!s.data && <li className="flex min-h-11 items-center text-sm text-faint">Looking for stories…</li>}
      </ul>
    </section>
  );
}

/* ---------------- the page ---------------- */

export function Echoes({ quotes, stories }: { quotes: QuoteRow[]; stories: StoryRow[] }) {
  const wide = useWide();
  const q = useFile(loadQuotes);
  // the stories' texts load only once one is opened (or the address names one)
  const [story, setStory] = useState("");
  const [storyWanted, setStoryWanted] = useState(false);
  const s = useFile(loadStories, storyWanted);

  // the list: where it is (ItemBrowser reports it), and `epoch` remounts it there when something outside moves it
  const [view, setView] = useState<BrowserState>({ group: ALL, page: 1, query: "" });
  const [epoch, setEpoch] = useState(0);
  const [from, setFrom] = useState("");
  const [kind, setKind] = useState<KindFilter>("all");
  const example = useMemo(() => (quotes.filter((x) => x.nt === EXAMPLE_NT)[0] ?? quotes[0])?.id ?? "", [quotes]);
  const [sel, setSel] = useState("");
  const [verse, setVerse] = useState("");
  // the gallery
  const [sView, setSView] = useState<BrowserState>({ group: ALL, page: 1, query: "" });
  const [sEpoch, setSEpoch] = useState(0);
  const [work, setWork] = useState("");
  // where the eye and the keyboard go next (an element id; each is tabIndex -1 or a button)
  const [go, setGo] = useState<{ scroll?: string; focus?: string; block?: ScrollLogicalPosition } | null>(null);
  const [ready, setReady] = useState(false);

  const items = useMemo(() => quotes.filter((x) => (!from || x.ot.some((r) => parseVerse(r).book === from)) && (kind === "all" || x.kind === kind)), [quotes, from, kind]);
  const groups: ListGroup[] = useMemo(() => {
    const has = new Set(quotes.map(ntBook));
    return ECHO_BOOKS.slice(NT_START)
      .filter((b) => has.has(b))
      .map((b) => ({ id: b, label: bookName(b) }));
  }, [quotes]);
  const storyItems = useMemo(() => (work ? stories.filter((x) => x.works.indexOf(work) >= 0) : stories), [stories, work]);
  const works = useMemo(() => {
    const m = new Map<string, number>();
    for (const x of stories) for (const w of x.works) if (w !== "bible") m.set(w, (m.get(w) ?? 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1] || workName(a[0]).localeCompare(workName(b[0])));
  }, [stories]);

  const jump = useCallback((next: BrowserState) => {
    setView(next);
    setEpoch((n) => n + 1);
  }, []);
  /** Show one quotation: its book and page in the list, and opened (in the panel, or under its row). Filters that
   * would hide it are cleared. */
  const reveal = useCallback(
    (id: string) => {
      const shown = items.some((x) => x.id === id);
      const list = shown ? items : quotes;
      const row = list.filter((x) => x.id === id)[0];
      if (!row) return;
      if (!shown) {
        setFrom("");
        setKind("all");
      }
      const b = ntBook(row);
      const at = list.filter((x) => ntBook(x) === b).findIndex((x) => x.id === id);
      setSel(id);
      jump({ group: b, page: Math.floor(at / PAGE) + 1, query: "" });
      setGo(wide ? { scroll: "quotes", focus: "echo-panel" } : { scroll: `echo-pair-${id}`, focus: `echo-pair-${id}`, block: "center" });
    },
    [items, quotes, jump, wide],
  );
  const openStory = useCallback((id: string) => {
    setStory(id);
    setStoryWanted(true);
    setGo({ scroll: "echo-story", focus: "echo-story" });
  }, []);

  // the address, read once in the browser (the page is built ahead of time): every older link still opens its place
  useEffect(() => {
    const a = readEchoesAddress(window.location.search);
    /* eslint-disable react-hooks/set-state-in-effect -- the address is only known in the browser, after hydration */
    setReady(true);
    if (a.work) setWork(a.work);
    if (a.group || a.work) {
      setSView({ group: a.group ?? ALL, page: 1, query: "" });
      setSEpoch((n) => n + 1);
    }
    if (a.verse) setVerse(a.verse);
    const pair = a.verse ? pairFor(a.verse, quotes) : undefined;
    // the filters asked for, unless they would hide the verse's own quotation
    const f = a.from ?? "";
    const k: KindFilter = a.kind ?? "all";
    const list = quotes.filter((x) => (!f || x.ot.some((r) => parseVerse(r).book === f)) && (k === "all" || x.kind === k));
    const keep = !pair || list.some((x) => x.id === pair);
    if (keep) {
      setFrom(f);
      setKind(k);
    }
    if (a.story) {
      setStory(a.story);
      setStoryWanted(true);
    }
    if (pair) {
      const use = keep ? list : quotes;
      const row = use.filter((x) => x.id === pair)[0];
      const b = ntBook(row);
      const at = use.filter((x) => ntBook(x) === b).findIndex((x) => x.id === pair);
      setSel(pair);
      jump({ group: b, page: Math.floor(at / PAGE) + 1, query: "" });
    } else if (a.book || a.page > 1) {
      // a page past the end opens the last (and the address says so once it is written back)
      const g = a.book ?? ALL;
      const n = keep ? list.filter((x) => g === ALL || ntBook(x) === g).length : 0;
      jump({ group: g, page: clampPage(a.page, pageCount(n, PAGE)), query: "" });
    }
    /* eslint-enable react-hooks/set-state-in-effect */
    if (a.story) setGo({ scroll: "echo-story" });
    else if (a.section === "stories") setGo({ scroll: "stories" });
    else if (a.section === "maps" && document.documentElement.getAttribute("data-mode") !== "simple") setGo({ scroll: "maps" });
    else if (a.section === "quotes") setGo({ scroll: a.verse ? "echo-verse-title" : "quotes" });
    // (once: later changes are the page's own)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ... and kept in step, so the page can be shared as it is (no new history entries). Debounced: Safari throws after
  // 100 replaceState calls in 30 seconds.
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      const next =
        window.location.pathname +
        writeEchoesAddress(window.location.search, {
          book: view.group === ALL ? undefined : view.group,
          from: from || undefined,
          kind: kind === "all" ? undefined : kind,
          page: view.page,
          group: sView.group === ALL ? undefined : sView.group,
          work: work || undefined,
          story: story || undefined,
        }) +
        window.location.hash;
      if (next === window.location.pathname + window.location.search + window.location.hash) return;
      try {
        window.history.replaceState(window.history.state, "", next);
      } catch {
        // too many in a row (Safari's limit): the address catches up on the next change
      }
    }, 400);
    return () => clearTimeout(t);
  }, [ready, view, from, kind, sView, work, story]);

  // bring what was opened into view and move the keyboard there, once it is on the page
  useEffect(() => {
    if (!go) return;
    const target = go.scroll ? document.getElementById(go.scroll) : null;
    const focus = go.focus ? document.getElementById(go.focus) : null;
    if ((go.scroll && !target) || (go.focus && !focus)) return; // (not drawn yet: a later render tries again)
    if (target) target.scrollIntoView({ block: go.block ?? "start", behavior: smooth() });
    if (focus) focus.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- done once it is on the page
    setGo(null);
  }, [go, epoch, story, s.data, q.data]);

  const choose = (id: string) => {
    if (!wide && sel === id) {
      setSel("");
      return;
    }
    setSel(id);
    setGo(wide ? { focus: "echo-panel" } : { focus: `echo-pair-${id}` });
  };
  // (the list goes back to page 1 by its resetKey, not a remount: the filters stay open and keep the keyboard)
  const changeFrom = (b: string) => setFrom(b);
  const changeKind = (k: KindFilter) => setKind(k);

  const picked = quotes.filter((x) => x.id === (sel || example))[0];
  const opened = s.data && story ? s.data.items.filter((x) => x.id === story)[0] : undefined;
  const nQuotes = quotes.filter((x) => x.kind === "quote").length;
  const sGroup = STORY_GROUPS.filter((g) => g.id === sView.group)[0];

  const steps: StartStep[] = [
    { label: "Isaiah 7:14 in Matthew", hint: "A prophecy and its quotation, side by side", onClick: () => reveal(example) },
    {
      label: "The flood across traditions",
      hint: "One story, told in Genesis, Gilgamesh and more",
      onClick: () => {
        setWork("");
        openStory("flood");
      },
    },
    { label: "Pick a book", hint: "Every quotation, by the book quoting", href: "#quotes" },
  ];

  return (
    <LabPage>
      <ToolShell
        inside
        wideAside
        asideWideOnly
        kicker="Echoes"
        title="Where scriptures quote, echo and parallel one another"
        lede="A prophet's line returns in a Gospel; a flood is told in more than one tradition."
        painting="/echoes"
        about={
          <div className="max-w-xl space-y-2">
            <p>
              Scripture often looks back on itself: a prophet&apos;s line returns in a Gospel, a psalm is prayed again
              from the cross. And some stories and sayings are told, each in its own way, in more than one tradition.
            </p>
            <p>
              Here are {nQuotes} quotations and {quotes.length - nQuotes} clear allusions of the Old Testament in the
              New, and {stories.length} stories and sayings told across traditions, each with both texts side by side.
            </p>
          </div>
        }
        actions={
          <button type="button" onClick={() => openAi()} className="min-h-11 rounded-full border border-line px-4 text-sm font-medium text-ink outline-none hover:bg-panel focus-visible:ring-2 focus-visible:ring-accent">
            ✦ Ask AI
          </button>
        }
        steps={steps}
        aside={
          picked ? (
            <div id="echo-panel" role="region" aria-label="The chosen quotation" tabIndex={-1} className="hidden max-h-[calc(var(--tool-room,calc(100vh-7.625rem))-0.25rem)] overflow-y-auto rounded-3xl bg-panel p-5 outline-none focus-visible:ring-2 focus-visible:ring-accent xl:block">
              <PairDetail
                key={picked.id}
                q={picked}
                data={q.data}
                failed={q.failed}
                retry={q.retry}
                inPanel
                onBack={sel ? () => document.getElementById(`echo-row-${sel}`)?.focus() : undefined}
              />
            </div>
          ) : undefined
        }
        after={
          <>
            <FlowSection
              id="stories"
              kicker="Across traditions"
              title="One story, more than one telling"
              lede="Stories and sayings told in more than one tradition, each in its own words, side by side, with what is alike and what differs. Parallels to read and compare, not a claim that one took from another: each tradition understands its own account in its own way."
              moreLabel="About the translations"
              more={
                <p className="max-w-3xl text-sm text-muted">
                  Bible: King James Version. Quran: Pickthall&apos;s English (1930), with the standard verse numbers; where
                  his numbering differs, his own number is noted. Other texts are in the translations the site reads them
                  in; follow &ldquo;Read&rdquo; to see each one whole. Where a text is our own AI translation it says so.
                </p>
              }
            >
              {sGroup && <p className="mb-4 max-w-3xl text-sm text-muted">{sGroup.about}</p>}
              <ItemBrowser
                key={`s${sEpoch}`}
                items={storyItems}
                groups={STORY_LIST_GROUPS}
                groupOf={(x) => x.group}
                text={(x) => `${x.title} ${KIND_NAME[x.kind]} ${x.works.map(workName).join(" ")}`}
                keyOf={(x) => x.id}
                noun="stories"
                preview={4}
                pageSize={12}
                initial={sView}
                onChange={setSView}
                searchLabel="Search the stories"
                searchPlaceholder="Search stories, sayings or traditions"
                grid="grid grid-cols-2 gap-1 lg:grid-cols-3 xl:grid-cols-4"
                railExtra={
                  <label className="block space-y-1 text-xs text-faint">
                    <span className="block">Told in</span>
                    <select value={work} onChange={(e) => setWork(e.target.value)} className={SELECT}>
                      <option value="">Any tradition</option>
                      {works.map(([w, n]) => (
                        <option key={w} value={w}>
                          {workName(w)} ({n})
                        </option>
                      ))}
                    </select>
                  </label>
                }
                render={(x) => <StoryTile s={x} on={story === x.id} onOpen={() => (story === x.id ? setStory("") : openStory(x.id))} />}
              />
              {story && (
                <div className="mt-10">
                  {opened ? (
                    <StoryView
                      key={opened.id}
                      s={opened}
                      texts={s.data!.texts}
                      onClose={() => {
                        const id = story;
                        setStory("");
                        window.setTimeout(() => document.getElementById(`story-tile-${id}`)?.focus(), 0);
                      }}
                    />
                  ) : s.data ? (
                    <p className="text-sm text-muted">That story isn&apos;t in the list.</p>
                  ) : (
                    <Loading failed={s.failed} retry={s.retry} what="the story" />
                  )}
                </div>
              )}
            </FlowSection>

            <div className={ADV}>
              <FlowSection id="maps" kicker="Maps" title="The links, drawn" lede="The Bible's books joined by the quotations or by closeness of meaning, and the works that share stories.">
                <Maps onStory={openStory} />
              </FlowSection>
            </div>

            <footer className="space-y-2 text-xs text-faint">
              {/* every quotation and story by its own address, folded: reachable without the list's paging (and by search engines) */}
              <details>
                <summary className="min-h-11 cursor-pointer py-3 text-sm text-accent">Every quotation and story, as links</summary>
                <ul className="columns-1 gap-6 sm:columns-2 lg:columns-4">
                  {quotes.map((x) => (
                    <li key={x.id} className="break-inside-avoid">
                      <Link
                        href={echoesHrefOf(expandRef(x.nt)[0])}
                        prefetch={false}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; // (a new tab: the address does it)
                          e.preventDefault();
                          reveal(x.id);
                        }}
                        className="flex min-h-11 items-center py-1 text-sm text-muted hover:text-accent hover:underline">
                        {pairLabel(x)}
                      </Link>
                    </li>
                  ))}
                  {stories.map((x) => (
                    <li key={x.id} className="break-inside-avoid">
                      <Link
                        href={`/echoes?story=${x.id}`}
                        prefetch={false}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                          e.preventDefault();
                          openStory(x.id);
                        }}
                        className="flex min-h-11 items-center py-1 text-sm text-muted hover:text-accent hover:underline">
                        {x.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
              <p>
                The quotations and the stories were compiled with AI help and checked against the texts, by script and by
                a reviewing read; the short notes, summaries and &ldquo;alike&rdquo; and &ldquo;different&rdquo; lines were
                written with AI and are marked so. Where texts resemble each other, that is shown as a parallel; any view on
                how they are related is given as a scholarly view, not as fact. The quotations were also checked against
                the OpenBible.info cross references (CC BY 4.0).
              </p>
              <p>
                The closeness-of-meaning map uses the site&apos;s own cross references, the same ones as in the reader: for
                each verse, the verses closest to it in meaning, worked out by Verses Across from the World English Bible
                with the open bge-base-en-v1.5 model (BAAI); closeness of meaning is not a claim of agreement.
              </p>
              <p>
                Texts: King James Version (public domain); Pickthall, The Meaning of the Glorious Koran (1930, public domain
                in the US); and the other translations named with each passage, as the site&apos;s library lists them.
              </p>
              <p>
                <Link href="/" className="text-accent hover:underline">
                  Verses Across
                </Link>
              </p>
            </footer>
          </>
        }
      >
        <FlowSection
          id="quotes"
          kicker="Quotations"
          title="The Old Testament in the New"
          lede={
            <p className="text-sm">
              {nQuotes} quotations and {quotes.length - nQuotes} clear allusions, by the New Testament book quoting. Both
              sides in the King James Version.
            </p>
          }
          moreLabel="What counts as a quotation?"
          more={
            <p className="max-w-3xl text-sm text-muted">
              &ldquo;Quotation&rdquo; means the New Testament gives the words as scripture or as spoken, or so closely that
              indexes of quotations list it; &ldquo;allusion&rdquo; means a clear echo of the words without quoting them.
              Faint likenesses and shared ideas are left out. The wording often differs a little: the writers often quoted
              the Greek translation of their day, or gave the sense rather than the exact words. The list was compiled
              with AI help and checked pair by pair against the texts and against the OpenBible.info cross references.
            </p>
          }
        >
          {verse && (
            <div className="mb-6">
              <VerseEchoes key={verse} verse={verse} rows={quotes} onPair={reveal} onStory={openStory} />
            </div>
          )}
          <ItemBrowser
            key={epoch}
            resetKey={`${from}|${kind}`}
            items={items}
            groups={groups}
            groupOf={ntBook}
            text={pairSearch}
            keyOf={(x) => x.id}
            noun="quotations"
            pageSize={PAGE}
            pageAll
            initial={view}
            onChange={setView}
            searchLabel="Search the quotations"
            searchPlaceholder="Search a book or verse, e.g. Isaiah 53"
            grid="grid grid-cols-[minmax(0,1fr)] gap-0.5"
            railExtra={<QuoteFilters rows={quotes} from={from} kind={kind} setFrom={changeFrom} setKind={changeKind} />}
            empty={
              from || kind !== "all" ? (
                <>
                  <p className="text-ink">
                    No {kind === "all" ? "quotations or allusions" : kind === "quote" ? "quotations" : "allusions"}
                    {from ? ` from ${bookName(from)}` : ""}
                    {view.group === ALL ? "" : ` in ${bookName(view.group)}`}.
                  </p>
                  <button type="button" onClick={() => { setFrom(""); setKind("all"); window.setTimeout(() => document.getElementById("echo-filters")?.focus(), 0); }} className={`${LINK_BTN} mt-2`}>
                    Clear the filters <span aria-hidden>&nbsp;→</span>
                  </button>
                </>
              ) : undefined
            }
            render={(x, i, shown) => (
              <div>
                <QuoteLine
                  q={x}
                  on={sel === x.id}
                  texts={q.data?.texts ?? null}
                  onSelect={() => choose(x.id)}
                  head={view.group === ALL && (i === 0 || ntBook(shown[i - 1]) !== ntBook(x)) ? bookName(ntBook(x)) : undefined}
                  headFirst={i === 0}
                  wide={wide}
                />
                {!wide && sel === x.id && (
                  <div id={`echo-pair-${x.id}`} tabIndex={-1} role="region" aria-label={pairLabel(x)} className="mb-3 mt-1 scroll-mt-24 rounded-2xl bg-panel p-4 outline-none focus-visible:ring-2 focus-visible:ring-accent xl:hidden">
                    <PairDetail q={x} data={q.data} failed={q.failed} retry={q.retry} />
                  </div>
                )}
              </div>
            )}
          />
        </FlowSection>
      </ToolShell>
    </LabPage>
  );
}

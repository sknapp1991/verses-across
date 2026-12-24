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
 * Data: src/lib/echoes.ts and public/echoes/v2 (scripts/build-echoes-v2.mts), which carry the texts of every verse
 * shown, so nothing loads whole books; each part loads its own file when first opened.
 *
 * Addresses: ?v=bible/isa/7:14 (the verse menu's "Echoes") shows everything that verse is part of above the tabs;
 * ?story=flood opens that story; ?tab=quotes|stories|map; ?book=mat (the quoting book) / ?from=isa (the quoted book);
 * ?group=thomas / ?work=quran (story filters).
 */
import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { noteLab } from "@/lib/lab-badges";
import { LabPage } from "./lab-page";
import { LabTopBar } from "./lab-top-bar";
import { askAboutVerse, openAi } from "@/lib/ai-chat";
import { catalog, findBook, readHref } from "@/lib/catalog";
import { ADV } from "@/lib/mode";
import {
  AI_VERSIONS,
  ECHO_BOOKS,
  ECHO_VERSION,
  NT_START,
  STORY_GROUPS,
  echoesIn,
  isRef,
  loadQuotes,
  loadStories,
  parseVerse,
  type Quote,
  type QuotesFile,
  type StoriesFile,
  type Story,
  type StoryGroup,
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

/* ---------------- data ---------------- */

function useFile<T>(load: () => Promise<T>) {
  const [got, setGot] = useState<{ data: T | null; failed: boolean }>({ data: null, failed: false });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    load().then(
      (data) => live && setGot({ data, failed: false }),
      () => live && setGot({ data: null, failed: true }),
    );
    return () => {
      live = false;
    };
  }, [load, attempt]);
  return { ...got, retry: () => setAttempt((n) => n + 1) };
}

function Loading({ failed, retry, what }: { failed: boolean; retry: () => void; what: string }) {
  return failed ? (
    <p className="text-sm text-muted">
      Couldn&apos;t load {what}. Check the connection and{" "}
      <button type="button" onClick={retry} className="text-accent underline">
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

const chip = (on: boolean) => `min-h-9 rounded-full border px-3 text-xs ${on ? "border-accent bg-accent text-accent-ink" : "border-line text-muted hover:bg-raised"}`;

/* ---------------- verses ---------------- */

function Verse({ refId, text, n, sub }: { refId: string; text?: string; n?: string; sub?: string }) {
  const r = parseVerse(refId);
  const own = r.work === "quran" && n && n !== r.verse ? ` (Pickthall numbers it ${n})` : "";
  const ai = AI_VERSIONS.has(ECHO_VERSION[r.work] ?? "") ? " · our AI translation" : "";
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-xs">
        <Link href={hrefOf(refId)} className="font-semibold text-accent hover:underline">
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

function QuoteCard({ q, texts }: { q: Quote; texts: QuotesFile["texts"] }) {
  return (
    <li className="space-y-3 rounded-2xl border border-line bg-panel p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span
          title={KIND_TITLE[q.kind]}
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${q.kind === "quote" ? "bg-accent-soft text-accent" : "border border-line text-muted"}`}
        >
          {KIND_LABEL[q.kind]}
        </span>
        <span className="text-xs text-faint">
          {labelOf(q.nt)} {q.kind === "quote" ? "quotes" : "echoes"} {q.ot.map(labelOf).join(" and ")}
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-3">
          {q.ot.map((r) => (
            <Verse key={r} refId={r} text={texts[r]} sub="Old Testament" />
          ))}
        </div>
        <Verse refId={q.nt} text={texts[q.nt]} sub="New Testament" />
      </div>
      {q.note && (
        <p className="text-sm text-muted">
          {q.note} <AiNoteLabel />
        </p>
      )}
      <button
        type="button"
        onClick={() =>
          ask(
            `${labelOf(q.nt)} and ${q.ot.map(labelOf).join(", ")}`,
            [...q.ot, q.nt].map((r) => `${labelOf(r)}: ${texts[r] ?? ""}`),
          )
        }
        className="min-h-9 text-xs font-medium text-accent hover:underline"
      >
        ✦ Ask AI about this {q.kind === "quote" ? "quotation" : "allusion"}
      </button>
    </li>
  );
}

const PAGE = 12;
type KindFilter = "all" | "quote" | "allusion";

function Quotations({ book: book0, from: from0 }: { book?: string; from?: string }) {
  const { data, failed, retry } = useFile(loadQuotes);
  const [book, setBook] = useState(book0 ?? "");
  const [from, setFrom] = useState(from0 ?? "");
  const [kind, setKind] = useState<KindFilter>("all");
  const [shown, setShown] = useState(PAGE);

  const items = useMemo(() => data?.items ?? [], [data]);
  const counts = useMemo(() => {
    const nt = new Map<string, number>();
    const ot = new Map<string, number>();
    for (const q of items) {
      const b = parseVerse(q.nt).book;
      nt.set(b, (nt.get(b) ?? 0) + 1);
      for (const o of unique(q.ot.map((r) => parseVerse(r).book))) ot.set(o, (ot.get(o) ?? 0) + 1);
    }
    return { nt, ot };
  }, [items]);
  const topQuoted = useMemo(() => [...counts.ot].sort((a, b) => b[1] - a[1]).slice(0, 6), [counts]);
  const list = useMemo(
    () =>
      items.filter(
        (q) =>
          (!book || parseVerse(q.nt).book === book) &&
          (!from || q.ot.some((r) => parseVerse(r).book === from)) &&
          (kind === "all" || q.kind === kind),
      ),
    [items, book, from, kind],
  );
  const quotes = items.filter((q) => q.kind === "quote").length;
  const reset = () => setShown(PAGE);

  return (
    <section className="space-y-4">
      <div className="space-y-2">
        <h2 className="font-serif text-2xl font-semibold text-ink">The Old Testament in the New</h2>
        <p className="text-sm text-muted">
          {data ? `${quotes} quotations and ${items.length - quotes} clear allusions` : "The quotations and clear allusions"}: the
          places where a New Testament writer quotes the Hebrew scriptures, or echoes their words without quoting. Both
          sides in the King James Version. The wording often differs a little: the writers often quoted the Greek
          translation of their day, or gave the sense rather than the exact words.
        </p>
      </div>

      {!data ? (
        <Loading failed={failed} retry={retry} what="the quotations" />
      ) : (
        <>
          <div className="space-y-3 rounded-2xl border border-line bg-panel p-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="space-y-1 text-xs text-faint">
                <span className="block">In the New Testament book</span>
                <select
                  value={book}
                  onChange={(e) => {
                    setBook(e.target.value);
                    reset();
                  }}
                  className="min-h-11 w-full rounded-lg border border-line bg-paper px-2 text-sm text-ink"
                >
                  <option value="">Every book</option>
                  {ECHO_BOOKS.slice(NT_START)
                    .filter((b) => counts.nt.has(b))
                    .map((b) => (
                      <option key={b} value={b}>
                        {bookName(b)} ({counts.nt.get(b)})
                      </option>
                    ))}
                </select>
              </label>
              <label className="space-y-1 text-xs text-faint">
                <span className="block">Quoting the Old Testament book</span>
                <select
                  value={from}
                  onChange={(e) => {
                    setFrom(e.target.value);
                    reset();
                  }}
                  className="min-h-11 w-full rounded-lg border border-line bg-paper px-2 text-sm text-ink"
                >
                  <option value="">Every book</option>
                  {ECHO_BOOKS.slice(0, NT_START)
                    .filter((b) => counts.ot.has(b))
                    .map((b) => (
                      <option key={b} value={b}>
                        {bookName(b)} ({counts.ot.get(b)})
                      </option>
                    ))}
                </select>
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Kind">
              {(
                [
                  ["all", "All"],
                  ["quote", "Quotations"],
                  ["allusion", "Allusions"],
                ] as const
              ).map(([k, t]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={kind === k}
                  onClick={() => {
                    setKind(k);
                    reset();
                  }}
                  className={chip(kind === k)}
                >
                  {t}
                </button>
              ))}
              {(book || from || kind !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setBook("");
                    setFrom("");
                    setKind("all");
                    reset();
                  }}
                  className="min-h-9 px-1 text-xs text-accent hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
            {!book && !from && (
              <p className="text-xs text-faint">
                Most quoted:{" "}
                {topQuoted.map(([b, n], i) => (
                  <span key={b}>
                    {i > 0 && ", "}
                    <button
                      type="button"
                      onClick={() => {
                        setFrom(b);
                        reset();
                      }}
                      className="text-accent hover:underline"
                    >
                      {bookName(b)}
                    </button>{" "}
                    ({n})
                  </span>
                ))}
                .
              </p>
            )}
            <p className="text-xs text-faint" aria-live="polite">
              {list.length === items.length ? `${list.length} in all` : `${list.length} of ${items.length}`}
            </p>
          </div>

          {list.length === 0 ? (
            <p className="text-sm text-muted">None with these choices. Try another book, or clear the choices.</p>
          ) : (
            <ul className="space-y-3">
              {list.slice(0, shown).map((q, i, all) => {
                const b = parseVerse(q.nt).book;
                const head = !book && (i === 0 || parseVerse(all[i - 1].nt).book !== b);
                return (
                  <QuoteGroup key={q.id} head={head ? bookName(b) : null}>
                    <QuoteCard q={q} texts={data.texts} />
                  </QuoteGroup>
                );
              })}
            </ul>
          )}
          {shown < list.length && (
            <button type="button" onClick={() => setShown(shown + PAGE)} className="min-h-11 rounded-lg border border-line px-4 text-sm text-ink hover:bg-raised">
              Show more ({list.length - shown} left)
            </button>
          )}
          <p className="text-xs text-faint">
            &ldquo;Quotation&rdquo; means the New Testament gives the words as scripture or as spoken, or so closely that
            indexes of quotations list it; &ldquo;allusion&rdquo; means a clear echo of the words without quoting them.
            Faint likenesses and shared ideas are left out. The list was compiled with AI help and checked pair by pair
            against the texts and against the OpenBible.info cross references.
          </p>
        </>
      )}
    </section>
  );
}

function QuoteGroup({ head, children }: { head: string | null; children: ReactNode }) {
  return (
    <>
      {head && <li className="pt-2 font-serif text-lg font-semibold text-ink first:pt-0">{head}</li>}
      {children}
    </>
  );
}

/* ---------------- 2. across traditions ---------------- */

const KIND_NAME: Record<Story["kind"], string> = { story: "Story", saying: "Saying", law: "Law", history: "History" };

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

function StoryCard({ s, texts, open, onToggle }: { s: Story; texts: StoriesFile["texts"]; open: boolean; onToggle: () => void }) {
  const works = unique(s.tellings.map((t) => workName(t.work)));
  return (
    <li id={`story-${s.id}`} className="scroll-mt-16 rounded-2xl border border-line bg-panel">
      <button type="button" aria-expanded={open} onClick={onToggle} className="flex min-h-11 w-full items-start justify-between gap-3 p-4 text-left">
        <span className="min-w-0">
          <span className="block font-serif text-xl font-semibold text-ink">{s.title}</span>
          <span className="mt-1 block text-xs text-faint">
            {KIND_NAME[s.kind]} · {works.join(" · ")}
          </span>
        </span>
        <span className="text-xl leading-none text-accent" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open && <StoryBody s={s} texts={texts} />}
    </li>
  );
}

function StoryBody({ s, texts }: { s: Story; texts: StoriesFile["texts"] }) {
  useEffect(() => noteLab("echoes", `story:${s.id}`), [s.id]);
  const lines = s.tellings.flatMap((t) => t.verses.map((r) => `${labelOf(r)}: ${verseTexts(r, texts).map((x) => x.t).join(" ")}`));
  return (
    <div className="space-y-4 border-t border-line p-4">
      <p className="text-sm text-ink">{s.summary}</p>
      <div className={`grid gap-3 ${s.tellings.length > 1 ? "sm:grid-cols-2" : ""} ${s.tellings.length > 2 ? "lg:grid-cols-3" : ""}`}>
        {s.tellings.map((t, i) => (
          <div key={`${t.work}${i}`} className="min-w-0 space-y-3 rounded-xl bg-raised p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2">
              <h4 className="text-sm font-semibold text-ink">{workName(t.work)}</h4>
              <Link href={hrefOf(t.read)} className="text-xs text-accent hover:underline">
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
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-line p-3">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-accent">Alike</h4>
          <p className="mt-1 text-sm text-muted">{s.alike}</p>
        </div>
        <div className="rounded-xl border border-line p-3">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-accent">Different</h4>
          <p className="mt-1 text-sm text-muted">{s.differ}</p>
        </div>
      </div>
      {s.scholars && (
        <p className="text-sm text-muted">
          <span className="font-semibold text-ink">What scholars say: </span>
          {s.scholars}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={() => ask(`${s.title}: the tellings side by side`, lines)} className="min-h-9 text-xs font-medium text-accent hover:underline">
          ✦ Ask AI about these tellings
        </button>
        <span className="text-[11px] text-faint">
          <AiNoteLabel /> Summary and notes written with AI, checked against the texts.
        </span>
      </div>
    </div>
  );
}

function Stories({ start, group: group0, work: work0 }: { start?: string; group?: string; work?: string }) {
  const { data, failed, retry } = useFile(loadStories);
  const [group, setGroup] = useState<StoryGroup | "">(STORY_GROUPS.some((g) => g.id === group0) ? (group0 as StoryGroup) : "");
  const [work, setWork] = useState(work0 ?? "");
  const [open, setOpen] = useState<string | null>(start ?? null);
  const items = useMemo(() => data?.items ?? [], [data]);
  const found = !!start && items.some((s) => s.id === start);
  // a story asked for in the address: bring it into view once it's there
  useEffect(() => {
    if (found) document.getElementById(`story-${start}`)?.scrollIntoView({ block: "start" });
  }, [found, start]);
  const works = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of items) for (const w of unique(s.tellings.map((t) => t.work))) if (w !== "bible") m.set(w, (m.get(w) ?? 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1] || workName(a[0]).localeCompare(workName(b[0])));
  }, [items]);
  const list = items.filter((s) => (!group || s.group === group) && (!work || s.tellings.some((t) => t.work === work)));

  return (
    <section className="space-y-4">
      <div className="space-y-2">
        <h2 className="font-serif text-2xl font-semibold text-ink">One story, more than one telling</h2>
        <p className="text-sm text-muted">
          Some stories and sayings are found in more than one tradition. Here each telling is given in its own words, a
          few lines from each, side by side, with what is alike and what is different. They are parallels to read and
          compare, not a claim that one took from another: each tradition understands its own account in its own way.
        </p>
      </div>
      {!data ? (
        <Loading failed={failed} retry={retry} what="the stories" />
      ) : (
        <>
          <div className="space-y-3 rounded-2xl border border-line bg-panel p-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Kind of echo">
              {[{ id: "" as const, name: "All" }, ...STORY_GROUPS].map((g) => {
                const n = g.id ? items.filter((s) => s.group === g.id).length : items.length;
                if (!n) return null;
                return (
                  <button key={g.id || "all"} type="button" aria-pressed={group === g.id} onClick={() => setGroup(g.id)} className={chip(group === g.id)}>
                    {g.name} <span className="opacity-70">{n}</span>
                  </button>
                );
              })}
            </div>
            <label className="block space-y-1 text-xs text-faint">
              <span className="block">Told in</span>
              <select value={work} onChange={(e) => setWork(e.target.value)} className="min-h-11 w-full rounded-lg border border-line bg-paper px-2 text-sm text-ink sm:w-auto">
                <option value="">Any tradition</option>
                {works.map(([w, n]) => (
                  <option key={w} value={w}>
                    {workName(w)} ({n})
                  </option>
                ))}
              </select>
            </label>
            {group && <p className="text-xs text-muted">{STORY_GROUPS.find((g) => g.id === group)?.about}</p>}
          </div>
          {list.length === 0 ? (
            <p className="text-sm text-muted">None with these choices.</p>
          ) : (
            <ul className="space-y-3">
              {list.map((s) => (
                <StoryCard key={s.id} s={s} texts={data.texts} open={open === s.id} onToggle={() => setOpen(open === s.id ? null : s.id)} />
              ))}
            </ul>
          )}
          <p className="text-xs text-faint">
            Bible: King James Version. Quran: Pickthall&apos;s English (1930), with the standard verse numbers; where his
            numbering differs, his own number is noted. Other texts are in the translations the site reads them in;
            follow &ldquo;Read&rdquo; to see each one whole. Where a text is our own AI translation it says so.
          </p>
        </>
      )}
    </section>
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
    <section className="space-y-4">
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
    </section>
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
  const { data, failed } = useFile(loadQuotes);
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
      pair={(a, b) => (data ? <PairQuotes a={a} b={b} data={data} /> : null)}
    />
  );
}

function PairQuotes({ a, b, data }: { a: string; b: string; data: QuotesFile }) {
  const list = data.items.filter((q) => {
    const n = parseVerse(q.nt).book;
    const os = q.ot.map((r) => parseVerse(r).book);
    return (n === a && os.indexOf(b) >= 0) || (n === b && os.indexOf(a) >= 0);
  });
  return (
    <ul className="space-y-3 border-t border-line pt-3">
      {list.map((q) => (
        <QuoteCard key={q.id} q={q} texts={data.texts} />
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
      <div className="space-y-2">
        <h2 className="font-serif text-2xl font-semibold text-ink">{title}</h2>
        <p className="text-sm text-muted">{intro} The Old Testament runs on the left, the New on the right.</p>
        {caveat && <p className="text-xs text-faint">{caveat}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="echo-book">
          Book
        </label>
        <select
          id="echo-book"
          value={sel === null ? "" : String(sel)}
          onChange={(e) => choose(e.target.value === "" ? null : Number(e.target.value))}
          className="min-h-9 rounded-lg border border-line bg-panel px-2 text-sm text-ink"
        >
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
          <button type="button" onClick={() => choose(null)} className="min-h-9 px-1 text-xs text-accent hover:underline">
            Clear
          </button>
        )}
      </div>
      <div className="rounded-2xl border border-line bg-panel p-2">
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
                  <circle
                    cx={xOf(i)}
                    cy={BASE}
                    r={on ? 4.5 : 1.5 + Math.sqrt(totals[i] / maxTotal) * 3.5}
                    className={on ? "text-accent" : i < NT_START ? "text-muted" : "text-ink"}
                    fill="currentColor"
                  />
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
        <div className="space-y-3 rounded-2xl border border-line bg-panel p-4">
          <h3 className="font-serif text-xl font-semibold text-ink">{bookName(ECHO_BOOKS[sel])}: its links</h3>
          {mine.length === 0 ? (
            <p className="text-sm text-muted">No links here.</p>
          ) : (
            <>
              <ul className="space-y-1">
                {(allLinks ? mine : mine.slice(0, 10)).map(({ j, n }) => (
                  <li key={j}>
                    <button
                      type="button"
                      aria-pressed={partner === j}
                      onClick={() => setPartner(partner === j ? null : j)}
                      className={`flex min-h-9 w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm ${partner === j ? "bg-accent-soft text-ink" : "text-ink hover:bg-raised"}`}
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
                <button type="button" onClick={() => setAllLinks(!allLinks)} className="text-xs text-accent hover:underline">
                  {allLinks ? "Show the top ten" : `Show all ${mine.length} books`}
                </button>
              )}
              <p className="text-xs text-faint">The number is how many {unit} link the two books. Tap one to read them.</p>
            </>
          )}
          {partner !== null && pair(ECHO_BOOKS[sel], ECHO_BOOKS[partner])}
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
    <div className="space-y-3 border-t border-line pt-3">
      <h4 className="text-sm font-semibold text-ink">
        {bookName(a)} and {bookName(b)}: the closest pairs
      </h4>
      {pairs.map(([x, y, s]) => (
        <div key={`${x}-${y}`} className="grid gap-3 rounded-xl bg-raised p-3 sm:grid-cols-2">
          <Verse refId={`bible/${a}/${x}`} text={texts ? texts[`bible/${a}/${x}`] : "…"} />
          <Verse refId={`bible/${b}/${y}`} text={texts ? texts[`bible/${b}/${y}`] : "…"} sub={`closeness ${s} of 100`} />
        </div>
      ))}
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
      <div className="space-y-2">
        <h2 className="font-serif text-2xl font-semibold text-ink">The works that share stories</h2>
        <p className="text-sm text-muted">
          Each dot is a book or tradition on the site; a line joins two that tell the same story or saying, thicker for
          more. Tap a dot to list its stories. A shared story is a parallel, not a sign that one took from another.
        </p>
      </div>
      <div className="rounded-2xl border border-line bg-panel p-2">
        <svg viewBox="-60 0 520 400" className="mx-auto block h-auto w-full max-w-lg" role="img" aria-label="Constellation of the works that share stories">
          <g className="text-faint" stroke="currentColor">
            {[...graph.edges].map(([k, n]) => {
              const [a, b] = k.split("|");
              const [x1, y1] = graph.pos.get(a)!;
              const [x2, y2] = graph.pos.get(b)!;
              const on = sel === a || sel === b;
              return (
                <line
                  key={k}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  strokeWidth={0.6 + Math.sqrt(n) * 0.9}
                  strokeOpacity={sel ? (on ? 0.9 : 0.08) : 0.35}
                  className={on ? "text-accent" : undefined}
                />
              );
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
                <text
                  x={w === "bible" ? x : x + (right ? r + 3 : -r - 3)}
                  y={w === "bible" ? y + r + 12 : y + 3.5}
                  textAnchor={w === "bible" ? "middle" : right ? "start" : "end"}
                  fontSize={11}
                  fill="currentColor"
                  className={on ? "text-accent" : "text-ink"}
                >
                  {workName(w)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {sel && (
        <div className="space-y-2 rounded-2xl border border-line bg-panel p-4">
          <h3 className="font-serif text-xl font-semibold text-ink">{workName(sel)}</h3>
          <ul className="space-y-1">
            {mine.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => onStory(s.id)}
                  className="flex min-h-9 w-full items-baseline justify-between gap-3 rounded-lg px-2 text-left text-sm text-ink hover:bg-raised"
                >
                  <span>{s.title}</span>
                  <span className="shrink-0 text-xs text-faint">{unique(s.tellings.map((t) => workName(t.work))).filter((w) => w !== workName(sel)).join(" · ")}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ---------------- a verse's echoes (?v=) ---------------- */

function VerseEchoes({ verse, onStory }: { verse: string; onStory: (id: string) => void }) {
  const q = useFile(loadQuotes);
  const s = useFile(loadStories);
  if (!q.data || !s.data)
    return q.failed || s.failed ? (
      <Loading
        failed
        retry={() => {
          q.retry();
          s.retry();
        }}
        what="this verse's echoes"
      />
    ) : (
      <p className="text-sm text-faint">Loading {labelOf(verse)}…</p>
    );
  const e = echoesIn(verse, q.data.items, s.data.items);
  if (!e.quotes.length && !e.stories.length) return <p className="text-sm text-muted">No echoes listed for {labelOf(verse)} yet.</p>;
  const parts = [
    e.quotes.length ? `${e.quotes.length} ${e.quotes.length === 1 ? "quotation" : "quotations"}` : "",
    e.stories.length ? `${e.stories.length} ${e.stories.length === 1 ? "story" : "stories"} across traditions` : "",
  ].filter(Boolean);
  return (
    <section className="space-y-3 rounded-2xl border border-accent/40 bg-accent-soft/40 p-3">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-accent">
        {labelOf(verse)}: {parts.join(" and ")}
      </h2>
      {e.quotes.length > 0 && (
        <ul className="space-y-3">
          {e.quotes.map((x) => (
            <QuoteCard key={x.id} q={x} texts={q.data!.texts} />
          ))}
        </ul>
      )}
      {e.stories.length > 0 && (
        <ul className="space-y-1">
          {e.stories.map((x) => (
            <li key={x.id}>
              <button type="button" onClick={() => onStory(x.id)} className="min-h-9 text-left text-sm text-accent hover:underline">
                {x.title} ({unique(x.tellings.map((t) => workName(t.work))).join(", ")}) →
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ---------------- the page ---------------- */

type Tab = "quotes" | "stories" | "map";
const TABS: [Tab, string][] = [
  ["quotes", "Quotations"],
  ["stories", "Across traditions"],
  ["map", "Maps"],
];
type Asked = { verse?: string; story?: string; book?: string; from?: string; group?: string; work?: string; n: number };

export function Echoes() {
  const [tab, setTab] = useState<Tab>("quotes");
  // the address is read after hydration (the page is built ahead of time)
  const [asked, setAsked] = useState<Asked>({ n: 0 });
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const v = q.get("v") ?? "";
    const story = q.get("story") ?? "";
    const book = q.get("book") ?? "";
    const from = q.get("from") ?? "";
    const group = q.get("group") ?? "";
    const work = q.get("work") ?? "";
    const t = q.get("tab");
    const next: Asked = { n: 1 };
    if (isRef(v)) next.verse = v;
    if (/^[a-z0-9-]{1,40}$/.test(story)) next.story = story;
    if (ECHO_BOOKS.indexOf(book) >= NT_START) next.book = book;
    if (ECHO_BOOKS.indexOf(from) >= 0 && ECHO_BOOKS.indexOf(from) < NT_START) next.from = from;
    if (/^[a-z]{1,20}$/.test(group)) next.group = group;
    if (/^[a-z0-9-]{1,40}$/.test(work)) next.work = work;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable after hydration
    setAsked(next);
    if (t === "quotes" || t === "stories" || t === "map") setTab(t);
    else if (next.story || next.group || next.work || (next.verse && parseVerse(next.verse).work !== "bible")) setTab("stories");
  }, []);
  const openStory = (id: string) => {
    setAsked((a) => ({ verse: a.verse, story: id, n: a.n + 1 }));
    setTab("stories");
  };
  const choose = (k: Tab) => {
    setTab(k);
    try {
      const u = new URL(window.location.href);
      u.searchParams.set("tab", k);
      window.history.replaceState(window.history.state, "", u.pathname + u.search);
    } catch {
      /* (an address we can't rewrite: the tab still changes) */
    }
  };
  return (
    <LabPage>
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
        <header className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Echoes</p>
            <button type="button" onClick={() => openAi()} className="min-h-9 rounded-lg border border-line px-3 text-xs font-medium text-ink hover:bg-raised">
              ✦ Ask AI
            </button>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-ink">Where scriptures quote, echo and parallel one another</h1>
          <p className="text-muted">
            Scripture often looks back on itself: a prophet&apos;s line returns in a Gospel, a psalm is prayed again from
            the cross. And some stories and sayings are told, each in its own way, in more than one tradition.
          </p>
        </header>

        {asked.verse && <VerseEchoes key={asked.verse} verse={asked.verse} onStory={openStory} />}

        <nav className="flex gap-1 rounded-xl border border-line bg-panel p-1" aria-label="Parts of this page">
          {TABS.map(([k, t]) => (
            <button
              key={k}
              type="button"
              aria-pressed={tab === k}
              onClick={() => choose(k)}
              className={`min-h-11 flex-1 rounded-lg px-2 text-sm ${k === "map" ? ADV : ""} ${tab === k ? "bg-accent text-accent-ink" : "text-muted hover:bg-raised"}`}
            >
              {t}
            </button>
          ))}
        </nav>

        {tab === "quotes" && <Quotations key={`q${asked.n}`} book={asked.book} from={asked.from} />}
        {tab === "stories" && <Stories key={`s${asked.n}`} start={asked.story} group={asked.group} work={asked.work} />}
        {tab === "map" && <Maps onStory={openStory} />}

        <footer className="space-y-2 border-t border-line pt-4 text-xs text-faint">
          <p>
            The quotations and the stories were compiled with AI help and checked against the texts, by script and by a
            reviewing read; the short notes, summaries and &ldquo;alike&rdquo; and &ldquo;different&rdquo; lines were
            written with AI and are marked so. Where texts resemble each other, that is shown as a parallel; any view on how they are related is
            given as a scholarly view, not as fact. The quotations were also checked against the OpenBible.info cross
            references (CC BY 4.0).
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
      </div>
    </LabPage>
  );
}

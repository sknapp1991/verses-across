"use client";
import { useSettings } from "@/lib/settings";
/**
 * My Study: favorites, study later, highlights, notes and studied chapters (newest first),
 * each a link back to the verse. Backup / restore as a JSON file, since data lives on this device.
 */
import { StudyGroup } from "./study-group";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { catalog, defaultVersionIds, findBook, readHref } from "@/lib/catalog";
import { passageRef } from "@/lib/passage-ref";
import { fetchBook } from "@/lib/chapter-store";
import { downloadBackup, lastBackup } from "@/lib/backup";
import { EXTRA_HIGHLIGHTS, formatStamp, highlightBg, highlightColours, importJson, removeItem, useStudy, type StudyItem, type StudyKind } from "@/lib/study";
import { closePanel, toast } from "@/lib/ui-store";
import { BookIcon, CloseIcon, ClockIcon, LibraryIcon, NoteIcon, StarIcon, MarkerIcon, CheckSquareIcon } from "./icons";
import { openSyncDialog, syncSummary } from "./sync-dialog";
import { useSync } from "@/lib/sync";
import { useReaderState } from "./use-reader-state";
import { PanelHeader } from "./panel-header";
import { NoteSharedLine } from "./note-share";
import { ArticlesStudyTab } from "./articles-study-tab";
import { OTHER_NAME, SITE_SIDE } from "@/lib/site";
import { fromOtherSite, inScope, setStudyScope, useStudyScope } from "@/lib/study-scope";

const TABS: { kind: StudyKind; label: string; Icon: typeof StarIcon; empty: string }[] = [
  { kind: "favorite", label: "Saved (favorites)", Icon: StarIcon, empty: "Tap a verse number to add it to your favorites." },
  { kind: "later", label: "Study later", Icon: ClockIcon, empty: "Double-tap a verse number to save it for later." },
  { kind: "highlight", label: "Highlights", Icon: MarkerIcon, empty: "Tap a verse (or turn on highlight mode) to highlight it." },
  { kind: "note", label: "Notes", Icon: NoteIcon, empty: "Tap a verse and write a note." },
  { kind: "studied", label: "Studied", Icon: CheckSquareIcon, empty: "Tick “Mark as studied” at the end of a chapter." },
];

/** A list entry: one saved item, or in the All tab one verse with every kind saved on it. */
type Entry = StudyItem & { kinds?: StudyKind[] };
type TabId = StudyKind | "all" | "articles";
/** All is first and the default (UX study, Dec 15: five tabs hid what a reader had saved). */
let lastTab: TabId = "all";
const KIND_BADGE: Partial<Record<StudyKind, { label: string; Icon: typeof StarIcon }>> = {
  favorite: { label: "Favorite", Icon: StarIcon },
  highlight: { label: "Highlight", Icon: MarkerIcon },
  note: { label: "Note", Icon: NoteIcon },
  later: { label: "Study later", Icon: ClockIcon },
};
// which item stands for a verse in All: the note (it has text), then the highlight (it has a colour), then the rest
const KIND_RANK: StudyKind[] = ["note", "highlight", "favorite", "later"];
/** The articles are on Verses Across only (on Library Across /articles goes there). */
const ARTICLES = SITE_SIDE === "scriptures";
/** The "this site only" choice's name (hub 3398dc66), and what its empty state says. */
const OWN_LABEL = SITE_SIDE === "library" ? "Library only" : "Verses Across only";
const OWN_EMPTY = SITE_SIDE === "library" ? "Nothing from the library yet." : "Nothing from Verses Across yet.";
type Sort = "new" | "old" | "book";
let lastView: { religion: string | null; book: string | null; sort: Sort } = { religion: null, book: null, sort: "new" };

/** Reading order across the whole library (religion → collection → book), for "Book order". */
const ORDER = new Map<string, number>();
for (const rel of catalog.religions)
  for (const col of rel.collections) for (const it of col.items) if (!ORDER.has(`${it.work}/${it.id}`)) ORDER.set(`${it.work}/${it.id}`, ORDER.size);
const bookKey = (i: StudyItem) => `${i.work}/${i.book}`;
const religionOf = (i: StudyItem) => findBook(i.work, i.book)?.religion.name ?? "Other";
const bookName = (i: StudyItem) => findBook(i.work, i.book)?.name ?? i.book;

export function StudyPanel({ onNavigate }: { onNavigate?: () => void }) {
  const extra = useSettings().highlightExtra;
  const { items: allItems, ready } = useStudy();
  // this site's items by default, or everything (hub 3398dc66); an item whose site can't be told counts as both
  const scope = useStudyScope();
  const items = useMemo(() => [...allItems.values()].filter((i) => inScope(i.work, scope)), [allItems, scope]);
  const hasOther = useMemo(() => [...allItems.values()].some((i) => fromOtherSite(i.work)), [allItems]);
  // the filter: the five, the ones added with "+", and any colour a highlight still has after it was taken off the
  // palette (my brother's ticket 74253cbe: a teal highlight stays, so teal stays here too)
  const used = new Set(items.flatMap((i) => (i.kind === "highlight" && i.color ? [i.color] : [])));
  const filterColours = highlightColours([...extra, ...EXTRA_HIGHLIGHTS.map((h) => h.id).filter((id) => used.has(id) && !extra.includes(id))]);
  const [tab, setTab] = useState<TabId>(lastTab);
  const [color, setColor] = useState<string | null>(null);
  const [religion, setReligion] = useState<string | null>(lastView.religion);
  const [bookF, setBookF] = useState<string | null>(lastView.book);
  const [sort, setSort] = useState<Sort>(lastView.sort);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    lastTab = tab;
    lastView = { religion, book: bookF, sort };
  }, [tab, religion, bookF, sort]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const it of items) c[it.kind] = (c[it.kind] ?? 0) + 1;
    return c;
  }, [items]);
  // All: one entry per verse, with the kinds saved on it (studied chapters are not "saved verses")
  const merged = useMemo(() => {
    const m = new Map<string, Entry>();
    for (const it of items) {
      if (!KIND_BADGE[it.kind]) continue;
      const k = `${it.work}/${it.book}/${it.chapter}:${it.verse ?? ""}`;
      const have = m.get(k);
      if (!have) {
        m.set(k, { ...it, kinds: [it.kind] });
        continue;
      }
      const rep = KIND_RANK.indexOf(it.kind) < KIND_RANK.indexOf(have.kind) ? it : have;
      m.set(k, { ...rep, updatedAt: Math.max(it.updatedAt, have.updatedAt), kinds: [...have.kinds!, it.kind], color: rep.color ?? have.color ?? it.color });
    }
    return [...m.values()];
  }, [items]);
  const inTab = useMemo<Entry[]>(
    () => (tab === "all" ? merged : items.filter((i) => i.kind === tab && (tab !== "highlight" || !color || i.color === color))),
    [items, merged, tab, color],
  );
  // Religions and books present in this tab (for the filters), in library order.
  const religions = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of inTab) m.set(religionOf(i), (m.get(religionOf(i)) ?? 0) + 1);
    return [...m];
  }, [inTab]);
  const rel = religion && religions.some(([r]) => r === religion) ? religion : null;
  const books = useMemo(() => {
    const m = new Map<string, { name: string; n: number }>();
    for (const i of inTab)
      if (!rel || religionOf(i) === rel) {
        const k = bookKey(i);
        m.set(k, { name: bookName(i), n: (m.get(k)?.n ?? 0) + 1 });
      }
    return [...m].sort((a, b) => (ORDER.get(a[0]) ?? 1e9) - (ORDER.get(b[0]) ?? 1e9));
  }, [inTab, rel]);
  const bk = bookF && books.some(([k]) => k === bookF) ? bookF : null;
  const list = useMemo(() => {
    const l = inTab.filter((i) => (!rel || religionOf(i) === rel) && (!bk || bookKey(i) === bk));
    if (sort === "book")
      return l.sort(
        (a, b) =>
          (ORDER.get(bookKey(a)) ?? 1e9) - (ORDER.get(bookKey(b)) ?? 1e9) ||
          a.chapter - b.chapter ||
          (parseInt(a.verse ?? "0") || 0) - (parseInt(b.verse ?? "0") || 0),
      );
    return l.sort((a, b) => (sort === "old" ? a.updatedAt - b.updatedAt : b.updatedAt - a.updatedAt));
  }, [inTab, rel, bk, sort]);

  const sync = useSync();
  const download = () => downloadBackup();
  const last = lastBackup();
  const restore = async (f: File) => {
    try {
      const n = await importJson(await f.text());
      toast(`Restored ${n} item${n === 1 ? "" : "s"}`);
    } catch (e) {
      toast(`Couldn’t restore: ${(e as Error).message}`, 4000);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader icon={<LibraryIcon width={18} height={18} />} title="My Study" onClose={() => closePanel("study")} closeLabel="Close My Study" />
      {/* One scrolling page under the title (the list gets the room): the tabs stay pinned, the filters and
          the sync / backup box scroll away with the rest. */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <div role="tablist" aria-label="My Study" className="sticky top-0 z-10 flex flex-wrap gap-1 border-b border-line bg-panel px-2 py-1.5">
        <button
          role="tab"
          type="button"
          aria-selected={tab === "all"}
          onClick={() => setTab("all")}
          className={`flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-sm ${tab === "all" ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-raised"}`}
        >
          All
          {merged.length ? <span className="text-xs tabular-nums opacity-75">{merged.length}</span> : null}
        </button>
        {TABS.map(({ kind, label, Icon }) => (
          <button
            key={kind}
            role="tab"
            type="button"
            aria-selected={tab === kind}
            onClick={() => setTab(kind)}
            className={`flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-sm ${
              tab === kind ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-raised"
            }`}
          >
            <Icon width={16} height={16} />
            {label}
            {counts[kind] ? <span className="text-xs tabular-nums opacity-75">{counts[kind]}</span> : null}
          </button>
        ))}
        {/* what was saved from the articles (hub b53fdab9); Verses Across only, like the articles themselves */}
        {ARTICLES && <button
          role="tab"
          type="button"
          aria-selected={tab === "articles"}
          onClick={() => setTab("articles")}
          className={`flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-sm ${
            tab === "articles" ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-raised"
          }`}
        >
          <BookIcon width={16} height={16} />
          Articles
        </button>}
      </div>
      {/* Library only / Everything (hub 3398dc66): shown once something from the other site is saved */}
      {hasOther && (
        <div role="group" aria-label="Which items to show" className="flex gap-1 px-3 pt-2">
          {([["site", OWN_LABEL], ["all", "Everything"]] as const).map(([s, label]) => (
            <button
              key={s}
              type="button"
              aria-pressed={scope === s}
              onClick={() => setStudyScope(s)}
              className={`min-h-11 flex-1 rounded-lg border px-3 text-sm ${scope === s ? "border-accent bg-accent-soft font-medium text-accent" : "border-line text-muted hover:bg-raised"}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {tab === "highlight" && (counts.highlight ?? 0) > 0 && (
        <div className="flex flex-wrap items-center gap-1 px-3 pt-2" aria-label="Filter by colour">
          <button type="button" onClick={() => setColor(null)} className={`min-h-9 rounded-full px-3 text-xs ${!color ? "bg-raised font-medium" : "text-muted"}`}>
            All
          </button>
          {filterColours.map((h) => (
            <button
              key={h.id}
              type="button"
              aria-label={`${h.label} only`}
              aria-pressed={color === h.id}
              onClick={() => setColor(color === h.id ? null : h.id)}
              className={`flex h-9 w-9 items-center justify-center rounded-full border-2 ${color === h.id ? "border-ink" : "border-transparent"}`}
            >
              <span className="h-5 w-5 rounded-full" style={{ background: h.dot }} />
            </button>
          ))}
        </div>
      )}

      {inTab.length > 1 && (
        <div className="space-y-2 border-b border-line/70 px-3 py-2">
          {religions.length > 1 && (
            <div className="flex flex-wrap gap-1" aria-label="Filter by tradition">
              <button type="button" onClick={() => setReligion(null)} className={`min-h-9 shrink-0 rounded-full px-3 text-xs ${!rel ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-raised"}`}>
                All
              </button>
              {religions.map(([r, n]) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={rel === r}
                  onClick={() => {
                    setReligion(rel === r ? null : r);
                    setBookF(null);
                  }}
                  className={`min-h-9 shrink-0 rounded-full px-3 text-xs ${rel === r ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-raised"}`}
                >
                  {r} <span className="tabular-nums opacity-70">{n}</span>
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <select
              value={bk ?? ""}
              onChange={(e) => setBookF(e.target.value || null)}
              aria-label="Filter by book"
              className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-raised px-2 text-sm"
            >
              <option value="">All books</option>
              {books.map(([k, b]) => (
                <option key={k} value={k}>
                  {b.name} ({b.n})
                </option>
              ))}
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort" className="h-9 rounded-lg border border-line bg-raised px-2 text-base md:text-sm">
              <option value="new">Newest first</option>
              <option value="old">Oldest first</option>
              <option value="book">Book order</option>
            </select>
          </div>
        </div>
      )}

      <div className="px-2 py-2">
        {tab === "articles" && ARTICLES ? (
          <ArticlesStudyTab onNavigate={onNavigate} />
        ) : !ready ? null : !inTab.length && scope === "site" && [...allItems.values()].some((i) => (tab === "all" ? !!KIND_BADGE[i.kind] : i.kind === tab)) ? (
          <div className="px-4 py-8 text-center text-sm text-faint">
            <p>{OWN_EMPTY}</p>
            <button type="button" onClick={() => setStudyScope("all")} className="mt-3 min-h-11 rounded-lg border border-line px-4 text-ink hover:bg-raised">
              Show everything?
            </button>
            <p className="mt-2 text-xs">Items from {OTHER_NAME} open on {OTHER_NAME}.</p>
          </div>
        ) : list.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-faint">{inTab.length ? "Nothing matches these filters." : tab === "all" ? "Nothing saved yet. Tap a verse number to add a favorite, a highlight or a note." : TABS.find((t) => t.kind === tab)!.empty}</p>
        ) : (
          sort === "book" ? (
            // in book order, one folding group per book (hub ffc92c94): grouped by book wherever its items sit, and
            // keyed by tab, so a book folded in one tab stays open in the others
            <div className="space-y-2">
              {[
                ...list.reduce((m, it) => {
                  // (a Map keeps the books in the order they first appear; not Map.groupBy, too new for older iPhones)
                  const k = bookKey(it);
                  m.set(k, [...(m.get(k) ?? []), it]);
                  return m;
                }, new Map<string, typeof list>()),
              ].map(([k, g]) => (
                <StudyGroup key={`${tab}:${k}`} title={`${religionOf(g[0])} · ${bookName(g[0])}`} count={g.length}>
                  <ul className="divide-y divide-line/70">
                    {g.map((it) => (
                      <Row key={it.id} item={it} onNavigate={onNavigate} />
                    ))}
                  </ul>
                </StudyGroup>
              ))}
            </div>
          ) : (
            <ul className="divide-y divide-line/70">
              {list.map((it) => (
                <Row key={it.id} item={it} onNavigate={onNavigate} />
              ))}
            </ul>
          )
        )}
        {/* (Dec 29) the reader's prayer journal and example notes (prayers.ts, study-note-examples.ts): Verses Across only */}
        {SITE_SIDE === "scriptures" && (
          <p className="flex flex-wrap justify-center gap-x-4 px-4 pb-3 pt-1 text-sm">
            <Link href="/prayers" onClick={onNavigate} className="inline-flex min-h-11 items-center text-accent underline underline-offset-2">
              Prayer journal
            </Link>
            <Link href="/study-notes" onClick={onNavigate} className="inline-flex min-h-11 items-center text-accent underline underline-offset-2">
              Ideas for notes
            </Link>
          </p>
        )}
      </div>

      <div className="space-y-1 border-t border-line px-4 py-2 text-xs text-faint">
        <SyncLine />
        <p>
          {sync.on ? "A backup file is an extra copy you keep yourself." : "Saved on this device only; clearing the browser’s data erases it. Sync or a backup keeps it safe."}
          {last ? ` Last backup: ${new Date(last).toLocaleDateString()}.` : " No backup yet."}
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={download} className="min-h-10 flex-1 rounded-lg border border-line text-sm text-ink hover:border-faint">
            Back up
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} className="min-h-10 flex-1 rounded-lg border border-line text-sm text-ink hover:border-faint">
            Restore…
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) restore(f);
              e.target.value = "";
            }}
          />
        </div>
      </div>
      </div>
    </div>
  );
}

function SyncLine() {
  const s = useSync();
  return (
    <button
      type="button"
      onClick={openSyncDialog}
      className={`mb-1 flex min-h-10 w-full items-center justify-between gap-2 rounded-lg px-3 text-left text-sm ${s.on ? "border border-line text-ink hover:bg-raised" : "bg-accent-soft font-medium text-ink hover:opacity-90"}`}
    >
      <span className="truncate">{s.on ? syncSummary(s) : "Sync across your devices"}</span>
      <span className="shrink-0 text-xs text-accent">{s.on ? "Manage" : "Set up →"}</span>
    </button>
  );
}

function Row({ item, onNavigate }: { item: Entry; onNavigate?: () => void }) {
  const { versions, ref } = useReaderState();
  const title = passageRef(item, item.verse);
  const vs = item.work === ref.work ? versions : defaultVersionIds(item.work);
  const text = useVerseText(item, vs[0]);
  const bg = item.kind === "highlight" || item.kinds?.includes("highlight") ? highlightBg(item.color) : undefined;
  return (
    <li className="group flex items-start gap-2 py-2.5 pl-2">
      <Link href={readHref(item, vs, item.verse)} onClick={onNavigate} className="min-w-0 flex-1 rounded-md">
        <span className="flex items-baseline justify-between gap-2">
          <span className="font-semibold text-accent">{title}</span>
          <span className="shrink-0 text-[11px] tabular-nums text-faint">{formatStamp(item.kind === "studied" ? item.createdAt : item.updatedAt)}</span>
        </span>
        {item.kinds && (
          <span className="mt-0.5 flex flex-wrap gap-1">
            {KIND_RANK.filter((k) => item.kinds!.includes(k)).map((k) => {
              const { label, Icon } = KIND_BADGE[k]!;
              return (
                <span key={k} className="flex items-center gap-1 rounded-full bg-raised px-2 py-0.5 text-[11px] text-muted">
                  <Icon width={11} height={11} aria-hidden />
                  {label}
                </span>
              );
            })}
          </span>
        )}
        {item.kind === "note" && <span className="mt-0.5 block whitespace-pre-line text-sm">{item.text}</span>}
        {item.kind === "note" && <NoteSharedLine noteId={item.id} />}
        {item.verse && text && (
          <span className="mt-0.5 line-clamp-2 block rounded-sm font-serif text-sm text-muted" style={bg ? { background: bg } : undefined}>
            {text}
          </span>
        )}
        {item.kind === "studied" && (
          <span className="mt-0.5 block text-sm text-muted">
            {item.again?.length ? `Studied ${item.again.length + 1} times · last ${formatStamp(item.again[item.again.length - 1])}` : "Chapter marked as studied"}
          </span>
        )}
      </Link>
      {/* (in All a verse can hold several kinds: take them off in their own tabs) */}
      {!item.kinds && <button
        type="button"
        onClick={() => removeItem(item.id)}
        aria-label={`Remove ${title}`}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-faint hover:bg-raised hover:text-ink"
      >
        <CloseIcon width={16} height={16} />
      </button>}
    </li>
  );
}

/** Verse text for a list row, from the (cached) book file of the first version being read. */
function useVerseText(item: StudyItem, version?: string) {
  const [text, setText] = useState<{ key: string; t: string } | null>(null);
  const key = `${item.work}/${version}/${item.book}/${item.chapter}:${item.verse}`;
  useEffect(() => {
    if (!version || !item.verse) return;
    let live = true;
    fetchBook(item.work, version, item.book)
      .then((b) => {
        const t = b.chapters[String(item.chapter)]?.verses.find((v) => v.v === item.verse)?.t;
        if (live && t) setText({ key, t });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [key, item.work, item.book, item.chapter, item.verse, version]);
  return text?.key === key ? text.t : null;
}

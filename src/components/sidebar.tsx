"use client";
import { openTour } from "./tour";
import { AskHelperButton } from "./ask-helper-button";
import { findPrompt } from "@/lib/helper-showcase";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { openFeedback } from "@/lib/feedback";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { OTHER_NAME, OTHER_ORIGIN, OTHER_SHORT, SITE_NAMES, SITE_SIDE } from "@/lib/site";
import { chooseSide, LIBRARY_SHELVES, shelvesOf, sideOfWork, useSide, type Side } from "@/lib/side";
import { recentChapters } from "@/lib/reading-position";
import { getSettings, useSettings } from "@/lib/settings";
import { traditionTag } from "@/lib/palette";
import { catalog, chapterTitle, DEFAULT_VERSIONS, readHref, type BookRef } from "@/lib/catalog";
import { ALL, norm, parseJump, refJump, type Hit } from "@/lib/ref-jump";
import { DailyVerse } from "./daily-verse";
import type { CatalogItem, Collection, Religion } from "@/lib/schema";
import { ArticlesIcon, CalendarIcon, ChevronDown, ChevronRight, CloseIcon, CollapseIcon, ExpandIcon, FlaskIcon, GearIcon, HomeIcon, LibraryIcon, MoreIcon, PinIcon, SearchIcon, StarIcon, UsersIcon } from "./icons";
import { usePinch } from "./use-gestures";
import { useReaderState } from "./use-reader-state";
import { formatStamp, useStudy } from "@/lib/study";
import { ADV, SIMPLE, useMode } from "@/lib/mode";
import { hasTraditionPage, traditionHref } from "@/lib/tradition-ids";
import { ProgressGlyph } from "./trophy-icon";
import { useLevel } from "./progress-panel";
import { totalUnread, useGroupsUnread } from "@/lib/group-unread";
import { useGroups } from "@/lib/groups";
import { openPanel, openSettings, openSheet } from "@/lib/ui-store";
import { openJoinWithCode } from "./groups-section";
import { accordionNext, chosenFirst, hiddenCount, menuRows, narrowed, visibleShelves, visibleTraditions, type MenuRow } from "@/lib/my-scriptures";
import { ShowingLine, useAddonsOff, useMyScriptures } from "./my-scriptures";
import { DIRECTORY_NAME, DIRECTORY_PATH } from "@/lib/directory";
import { countLine, flatLayer, forgetForBook, hasLayers, layerCount, layerGroups, layerId, layerLabel, layerOf, layerOpen, shownCols, soleBook, type Layer, type LayerOverrides } from "@/lib/library-layers";
import { useCanonOverrides } from "./bible-canon";
import { christianityShelves, isBetween } from "@/lib/between";
import { AUTHENTICITY_LABEL, workAuthenticity } from "@/lib/authenticity";
import { bookByline, editionNames } from "@/lib/book-match";
import { BookMatches } from "./book-matches";
import { useBookLabel, useT } from "@/i18n/use-t";
import { plural } from "@/i18n";

/** Who wrote (or translated) each work, for the finder: "dante" finds the Divine Comedy, "alcott" Little Women. */
const AUTHORS = new Map<string, { names: string[]; text: string }>();
for (const v of catalog.versions) {
  const names: string[] = [];
  // a Library edition: its author and translator (book-match.ts, from "Title (Author, translated by Translator)")
  const people = editionNames(v);
  if (people.length) names.push(...people);
  // a scripture version: its translator(s) as written
  else if (v.translator) names.push(v.translator);
  const a = AUTHORS.get(v.work) ?? { names: [], text: "" };
  for (const n of names.map((x) => x.trim()).filter(Boolean))
    if (!a.names.includes(n)) {
      a.names.push(n);
      a.text += " " + norm(n);
    }
  AUTHORS.set(v.work, a);
}
/** The author or translator a search matched (shown under the book), if the match came from one. */
function authorMatch(h: Hit, q: string): string | null {
  const a = h.item.work ? AUTHORS.get(h.item.work) : undefined;
  if (!a || !a.text.includes(q)) return null;
  return a.names.find((n) => norm(n).includes(q)) ?? null;
}
const matches = (h: Hit, q: string) => norm(h.item.name).includes(q) || norm(h.collection.name).includes(q) || (q.length >= 3 && !!authorMatch(h, q));

/** A tradition's shelves in order, those with a `section` gathered under it (at the section's first shelf). */
function sectionsOf(cols: Collection[]): { section?: string; cols: Collection[] }[] {
  const out: { section?: string; cols: Collection[] }[] = [];
  for (const c of cols) {
    const g = c.section ? out.find((x) => x.section === c.section) : undefined;
    if (g) g.cols.push(c);
    else out.push({ section: c.section, cols: [c] });
  }
  return out;
}

/** The last chapter read on a side (from the saved reading positions), other than the one on screen. */
function lastRead(side: Side, now: BookRef): { ref: BookRef; item: CatalogItem } | null {
  // saved reading places (most recent first), then the open tabs (a chapter opened but not scrolled yet)
  let tabs: string[] = [];
  try {
    tabs = [...getSettings().tabs].reverse();
  } catch {
    /* settings unavailable */
  }
  for (const key of [...recentChapters(), ...tabs]) {
    const [work, book, ch] = key.split("/");
    const chapter = Number(ch);
    if (!work || !book || !chapter || sideOfWork(work) !== side) continue;
    if (work === now.work && book === now.book && chapter === now.chapter) continue;
    const item = catalog.religions.flatMap((r) => r.collections.flatMap((c) => c.items)).find((i) => i.work === work && i.id === book);
    if (item) return { ref: { work, book, chapter }, item };
  }
  return null;
}

/** Stands in for "no chapter open" (the home page). */
const NO_CHAPTER: BookRef = { work: "", book: "", chapter: 0 };

/**
 * A tradition as the menu shows it. Christianity (Verses Across) is the derived view of lib/between.ts: Old Testament,
 * Between the Testaments, New Testament, then the writings beyond the canon, already narrowed by the reader's add-ons
 * (`filtered`) and with no canon overrides (the Between shelf replaces the Catholic shelves). Others: their own shelves.
 */
type MenuView = { r: Religion; cols: Collection[]; overrides?: LayerOverrides; filtered: boolean };
function menuView(r: Religion, overrides: LayerOverrides | undefined, off: readonly string[], ref: BookRef, showAll: boolean): MenuView {
  const derived = r.id === "christianity" && SITE_SIDE !== "library" ? christianityShelves(r.collections, off, ref, showAll) : null;
  if (!derived) return { r, cols: r.collections, overrides, filtered: false };
  return { r: { ...r, layers: { ...r.layers, beyond: "Beyond the canon" } }, cols: derived, overrides: undefined, filtered: true };
}

/** (`overrides`: the reader's Bible canon, bible-canon.tsx; a book is found on its first shelf as the menu shows them) */
function whereIs(ref: BookRef, view: (r: Religion) => MenuView) {
  for (const rr of catalog.religions) {
    const { r, cols, overrides } = view(rr);
    for (const c of shownCols(r.id, cols, overrides))
      for (const it of c.items)
        if (it.work === ref.work && it.id === ref.book) {
          // (the layer, when the tradition shows layers and the book isn't in Scripture: "Christianity › Beyond the canon › …")
          const layer = layerOf(r.id, c, overrides) as Layer; // (shownCols leaves hidden shelves out)
          const shown = layer !== "scripture" && hasLayers(layerGroups(r.id, cols, overrides));
          return { religion: r, layer: shown ? layerLabel(r, layer) : null, section: c.section ?? null, collection: c.items.length === 1 ? null : c, item: it };
        }
  }
  return null;
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const t = useT();
  const names = useBookLabel();
  const { ref: readerRef, versions, home } = useReaderState();
  // The home page: no chapter is open, so nothing is "here" and no shelf opens by itself.
  const ref = home ? NO_CHAPTER : readerRef;
  const side = useSide();
  const other: Side = side === "library" ? "scriptures" : "library";
  const shelves = shelvesOf(side);
  const [query, setQuery] = useState("");
  // The book finder looks on this side only, unless asked to look on the other one too.
  const [bothSides, setBothSides] = useState(false);
  // Continue reading on this side (read from this device's saved places after the page is on screen).
  const [cont, setCont] = useState<{ ref: BookRef; item: CatalogItem } | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable in the browser
    setCont(lastRead(side, ref));
  }, [side, ref.work, ref.book, ref.chapter]); // eslint-disable-line react-hooks/exhaustive-deps
  // User toggles override the default (which is: the path to the current book is open).
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const activeRef = useRef<HTMLAnchorElement>(null);

  // Which Bible the reader reads (bible-canon.tsx): Christianity's shelves move between the layers, or are set aside.
  const overrides = useCanonOverrides();
  const addonsOff = useAddonsOff(); // (add-ons switched off inside a chosen tradition: no Apocrypha shelf for "just the Bible")
  const [showAll, setShowAll] = useState(false);
  const view = useCallback((r: Religion) => menuView(r, overrides, addonsOff, ref, showAll), [overrides, addonsOff, ref.work, ref.book, showAll]); // eslint-disable-line react-hooks/exhaustive-deps
  // The path to the current book: its first shelf only (a book on several shelves, like Pride and Prejudice in
  // Classic Novels and Romance, opens just the first; the others open if you tap them). First as the menu shows them,
  // layer by layer: Genesis opens in Scripture, not in the Catholic canon beyond it (unless that is the Scripture).
  const currentPath = useMemo(() => {
    const ids = new Set<string>();
    for (const rr of catalog.religions) {
      const { r, cols, overrides: ov } = view(rr);
      for (const c of shownCols(r.id, cols, ov))
        for (const it of c.items)
          if (it.work === ref.work && it.id === ref.book) {
            ids.add(`r:${r.id}`);
            ids.add(layerId(r.id, layerOf(r.id, c, ov) as Layer)); // (the book being read always opens its layer)
            if (c.section) ids.add(`s:${r.id}/${c.section}`);
            ids.add(`c:${r.id}/${c.id}`);
            ids.add(`b:${it.work}/${it.id}`);
            return ids;
          }
    }
    return ids;
  }, [ref.work, ref.book, view]);
  // Another book opened: its layer opens even if the reader had closed that layer row before (library-layers.ts).
  const bookKey = `${ref.work}/${ref.book}`;
  const [layersBook, setLayersBook] = useState(bookKey);
  if (layersBook !== bookKey) {
    setLayersBook(bookKey);
    setToggled((t) => forgetForBook(t, currentPath));
  }

  const { simple } = useMode();
  const { libraryAccordion, libraryLayersOpen } = useSettings();

  // "You are here": the shelf path to the chapter being read (first match, for a book on several shelves).
  const here = whereIs(ref, view);
  // Open the path to the current chapter again (whatever was collapsed) and scroll it into view.
  const showHere = () => {
    setToggled((t) => {
      const next = { ...t };
      // (accordion: the other traditions close)
      if (accordion) for (const r of shelves) next[`r:${r.id}`] = false;
      for (const id of currentPath) next[id] = true;
      return next;
    });
    requestAnimationFrame(() => requestAnimationFrame(() => activeRef.current?.scrollIntoView({ block: "center", behavior: "smooth" })));
  };

  // (on the Library side its first shelf, Literature, is open, so its sections show straight away)
  // (a layer row: Scripture open; the others closed unless they hold the book being read, or Advanced's "Show all
  // layers open" is on)
  const isOpen = (id: string): boolean =>
    id.startsWith("l:")
      ? layerOpen({ layer: id.slice(id.lastIndexOf("/") + 1) as Layer, holdsCurrent: currentPath.has(id), simple, allOpen: libraryLayersOpen, toggled: toggled[id] })
      : (toggled[id] ?? (currentPath.has(id) || (side === "library" && id === `r:${shelves[0]?.id}`)));
  // Reading progress: chapters marked studied, per book ("work/book" → count).
  const { items: studyItems } = useStudy();
  const studiedPerBook = new Map<string, number>();
  for (const [id, it] of studyItems)
    if (id.startsWith("studied:")) {
      const k = `${it.work}/${it.book}`;
      studiedPerBook.set(k, (studiedPerBook.get(k) ?? 0) + 1);
    }
  const progressOf = (list: { work?: string; id: string; chapters?: number; status?: string }[]) => {
    let done = 0;
    let total = 0;
    const seen = new Set<string>(); // a book on two shelves (1 Enoch) counts once in a tradition's total
    for (const i of list)
      if (i.work && i.chapters && i.status !== "coming-soon" && !seen.has(`${i.work}/${i.id}`) && seen.add(`${i.work}/${i.id}`)) {
        total += i.chapters;
        done += Math.min(i.chapters, studiedPerBook.get(`${i.work}/${i.id}`) ?? 0);
      }
    return { done, total };
  };
  // Accordion (phase 2): in Simple, or with Advanced's "Keep one tradition open", opening a tradition closes the
  // others and brings it to the top of the list (my-scriptures.ts accordionNext).
  const accordion = simple || libraryAccordion;
  // My scriptures (phase 2): only the chosen traditions (and the one being read), unless "Show all" is pressed.
  const chosen = useMyScriptures();
  const currentTrad = [...currentPath].find((id) => id.startsWith("r:"))?.slice(2) ?? null;
  const shelfIds = shelves.map((r) => r.id);
  const shownIds = visibleTraditions(shelfIds, chosen, currentTrad, showAll);
  const shownShelves = shelves.filter((r) => shownIds.includes(r.id));
  const moreCount = hiddenCount(shelfIds, chosen, currentTrad);
  const topIds = shelves.map((r) => `r:${r.id}`);
  const toggle = (id: string) => {
    const opening = !isOpen(id);
    setToggled((t) => accordionNext(t, id, isOpen, topIds, accordion));
    if (accordion && opening && topIds.includes(id)) {
      const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
      requestAnimationFrame(() =>
        requestAnimationFrame(() => treeRef.current?.querySelector(`[data-rid="${id}"]`)?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" })),
      );
    }
  };
  // Expand all opens every religion and collection (not every book's chapter grid);
  // collapse all closes everything, including the current book.
  const setAll = (open: boolean) => {
    const next: Record<string, boolean> = { ...toggled };
    // Accordion: "expand" (pinch out) opens inside one tradition only: the one being read, else the first open one
    const keep = open && accordion ? (shelves.find((r) => currentPath.has(`r:${r.id}`)) ?? shelves.find((r) => isOpen(`r:${r.id}`)))?.id : undefined;
    for (const r of shelves) {
      next[`r:${r.id}`] = open && (!accordion || r.id === keep);
      // layers: expand opens them all; collapse closes all but Scripture (which a tradition always shows open)
      for (const g of layerGroups(r.id, r.collections, overrides)) {
        if (g.layer === "scripture") delete next[layerId(r.id, g.layer)];
        else next[layerId(r.id, g.layer)] = open;
      }
      for (const c of r.collections) {
        if (c.section) next[`s:${r.id}/${c.section}`] = open;
        next[`c:${r.id}/${c.id}`] = open;
        // collapse closes every book too; expand forgets those, so the current book opens again by default
        for (const it of c.items) {
          if (!open) next[`b:${it.work}/${it.id}`] = false;
          else delete next[`b:${it.work}/${it.id}`];
        }
      }
    }
    setToggled(next);
  };
  const treeRef = useRef<HTMLDivElement>(null);
  usePinch(treeRef, (dir) => setAll(dir === "out"));

  // Open at the chapter being read (Psalm 23 → the Psalms grid, centred), not at the top of the list.
  // On phones the library is a <dialog> that is shown by the parent's effect, which runs after this
  // one: wait a frame so the list is laid out, or scrollIntoView does nothing.
  // Phone and short screens (phase 2): the menu opens at the top, on its labelled rows; "Show where I am" (the pin
  // line) scrolls to the chapter. A tall computer screen's list (the rows stay above it) still opens at the chapter.
  useEffect(() => {
    if (!matchMedia("(min-width: 768px) and (min-height: 900px)").matches) return; // (globals.css desktall)
    const id = requestAnimationFrame(() => activeRef.current?.scrollIntoView({ block: "center" }));
    return () => cancelAnimationFrame(id);
  }, []);

  const q = norm(query);
  const anyJump = q ? (parseJump(query, readerRef.work) ?? refJump(query, readerRef.work)) : null;
  // "John 3:16" from the Library side: only with "Include the Scriptures" (otherwise it counts as a match there)
  const jumpHere = !!anyJump && (bothSides || LIBRARY_SHELVES.has(anyJump.hit.religion.id) === (side === "library"));
  const jump = jumpHere ? anyJump : null;
  // (My scriptures: everything is still found, the chosen traditions' books first)
  const hits = q ? chosenFirst(ALL.filter((h) => (bothSides || LIBRARY_SHELVES.has(h.religion.id) === (side === "library")) && matches(h, q)), chosen, (h) => h.religion.id) : [];
  const elsewhere = q && !bothSides ? ALL.filter((h) => LIBRARY_SHELVES.has(h.religion.id) !== (side === "library") && matches(h, q)).length + (anyJump && !jumpHere ? 1 : 0) : 0;

  const href = (r: BookRef, verse?: string) => readHref(r, versions, verse);
  const router = useRouter();
  // Enter takes the first "Go to" row (the same place the row links to).
  const enterGo = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter" || !jump || e.nativeEvent.isComposing) return;
    e.preventDefault();
    router.push(href({ work: jump.hit.item.work!, book: jump.hit.item.id, chapter: jump.chapter }, jump.verse));
    onNavigate?.();
  };

  /** One shelf (collection) of a tradition: its books, or the book itself when it holds just one. */
  const renderCollection = (r: Religion, c: Collection) => {
    const cid = `c:${r.id}/${c.id}`;
    if (c.items.length === 1)
      return (
        <li key={c.id} className="pl-3">
          <ItemRow
            item={{ ...c.items[0], name: c.name }}
            sub={aboutOf(c)}
            open={isOpen(`b:${c.items[0].work}/${c.items[0].id}`)}
            onToggle={() => toggle(`b:${c.items[0].work}/${c.items[0].id}`)}
            current={ref}
            href={href}
            onNavigate={onNavigate}
            activeRef={activeRef}
          />
        </li>
      );
    const soon = c.items.every((i) => i.status === "coming-soon");
    return (
      <li key={c.id} className="pl-3">
        <InfoRow note={aboutOf(c)} name={c.name}>
          <TreeButton level={1} open={isOpen(cid)} onClick={() => toggle(cid)}>
            <span className={`font-medium ${currentPath.has(cid) ? "text-accent" : ""}`}>{names.section(c.id, c.name)}</span>
            {soon && <Soon />}
            <Progress {...progressOf(c.items)} />
          </TreeButton>
        </InfoRow>
        {isOpen(cid) && isBetween(c) && c.about && <p className="pb-1 pl-9 pr-2 text-xs leading-relaxed text-muted">{c.about}</p>}
        {isOpen(cid) && renderItems(c)}
      </li>
    );
  };

  /** A shelf's books (also shown straight under a layer row that holds just this one shelf). */
  const renderItems = (c: Collection) => (
    <ul className="space-y-0.5 pl-3">
      {c.items.map((it) => (
        <li key={it.id}>
          <ItemRow
            item={it}
            sub={it.note}
            open={isOpen(`b:${it.work}/${it.id}`)}
            onToggle={() => toggle(`b:${it.work}/${it.id}`)}
            current={ref}
            href={href}
            onNavigate={onNavigate}
            activeRef={activeRef}
          />
        </li>
      ))}
    </ul>
  );

  /** Shelves in order, those with a `section` gathered under it (Literature › Fiction; Ethiopian Orthodox canon). */
  const renderShelves = (r: Religion, cols: Collection[]) =>
    sectionsOf(cols).map((g) => {
      if (!g.section) return renderCollection(r, g.cols[0]);
      const sid = `s:${r.id}/${g.section}`;
      return (
        <li key={sid} className="pl-3">
          <InfoRow name={names.group(g.section)}>
            <TreeButton level={1} open={isOpen(sid)} onClick={() => toggle(sid)}>
              <span className={`font-medium ${currentPath.has(sid) ? "text-accent" : ""}`}>{names.group(g.section)}</span>
              <Progress {...progressOf(g.cols.flatMap((c) => c.items))} />
            </TreeButton>
          </InfoRow>
          {isOpen(sid) && <ul className="space-y-0.5">{g.cols.map((c) => renderCollection(r, c))}</ul>}
        </li>
      );
    });

  /**
   * A tradition's shelves by layer (library-layers.ts): Scripture as always, then a row for each other layer that has
   * anything ("Beyond the canon · 2 shelves, 21 books"), closed until tapped; a layer of
   * one book shows that book instead. Only scripture: just its shelves.
   */
  const renderLayers = (rr: Religion) => {
    const { r, cols, overrides: ov, filtered } = view(rr);
    // (a shelf the reader's add-ons set aside stays hidden, unless the book being read is on it, or "Show all" is on;
    // Christianity's derived view has done this already)
    const shown = filtered ? cols : visibleShelves(r.id, cols, addonsOff, (c) => c.items.some((i) => i.work === ref.work && i.id === ref.book), showAll);
    const groups = layerGroups(r.id, shown, ov);
    if (!hasLayers(groups)) return renderShelves(r, groups.flatMap((g) => g.cols));
    // A layer row the tradition places inside Scripture (layerAfter: Christianity's deuterocanon between the Testaments).
    const placed = (layer: string) => {
      const after = (r.layerAfter as Record<string, string | undefined> | undefined)?.[layer];
      const scripture = groups.find((x) => x.layer === "scripture");
      return after && scripture?.cols.some((c) => c.id === after) ? after : undefined;
    };
    const rowOf = (g: (typeof groups)[number]) => {
      const lid = layerId(r.id, g.layer);
      const label = names.group(layerLabel(r, g.layer));
      // A layer of a single book: the book itself, named with its layer (no row that hides one book).
      if (soleBook(g.cols)) {
        const c = g.cols[0];
        const it = c.items[0];
        return (
          <li key={lid} className="pl-3">
            <ItemRow
              item={{ ...it, name: c.name }}
              sub={[label, aboutOf(c)].filter(Boolean).join(". ")}
              open={isOpen(`b:${it.work}/${it.id}`)}
              onToggle={() => toggle(`b:${it.work}/${it.id}`)}
              current={ref}
              href={href}
              onNavigate={onNavigate}
              activeRef={activeRef}
            />
          </li>
        );
      }
      const open = isOpen(lid);
      const count = countLine(layerCount(g.cols, groups.slice(0, groups.indexOf(g)).flatMap((x) => x.cols)));
      const flat = flatLayer(g.cols);
      return (
        <li key={lid} className="pl-3">
          <InfoRow note={flat && aboutOf(g.cols[0]) ? `${count}. ${aboutOf(g.cols[0])}` : count} name={label}>
            <TreeButton level={1} open={open} onClick={() => toggle(lid)}>
              <span className={`min-w-0 font-medium ${currentPath.has(lid) ? "text-accent" : "text-muted"}`}>{label}</span>
              <Progress {...progressOf(g.cols.flatMap((c) => c.items))} />
            </TreeButton>
          </InfoRow>
          {open &&
            (flat ? (
              renderItems(g.cols[0])
            ) : (
              <ul className="space-y-0.5">{renderShelves(r, g.cols)}</ul>
            ))}
        </li>
      );
    };
    return groups.map((g) => {
      if (g.layer !== "scripture") return placed(g.layer) ? null : <Fragment key={g.layer}>{rowOf(g)}</Fragment>;
      // Scripture's shelves, with any placed layer row right after the shelf it follows.
      const inside = groups.filter((x) => x.layer !== "scripture" && placed(x.layer));
      if (!inside.length) return <Fragment key="scripture">{renderShelves(r, g.cols)}</Fragment>;
      const parts: React.ReactNode[] = [];
      let run: Collection[] = [];
      for (const c of g.cols) {
        run.push(c);
        const here = inside.filter((x) => placed(x.layer) === c.id);
        if (here.length) {
          parts.push(<Fragment key={`s-${c.id}`}>{renderShelves(r, run)}</Fragment>);
          for (const x of here) parts.push(<Fragment key={x.layer}>{rowOf(x)}</Fragment>);
          run = [];
        }
      }
      if (run.length) parts.push(<Fragment key="s-rest">{renderShelves(r, run)}</Fragment>);
      return <Fragment key="scripture">{parts}</Fragment>;
    });
  };

  return (
    // Phone, and a computer screen under 900px tall: the rows, the search and the list scroll as one (fixed rows would
    // squeeze the list); a taller computer screen keeps the rows fixed above a list that scrolls (globals.css desktall).
    <nav aria-label={t("side.nav")} className="flex h-full min-h-0 flex-col overflow-y-auto overscroll-contain desktall:overflow-hidden">
      <MenuRows home={home} onNavigate={onNavigate} />
      <div className="border-b border-line p-3">
        <label className="flex h-11 items-center gap-2 rounded-lg border border-line bg-raised px-3 focus-within:ring-2 focus-within:ring-accent/50">
          <SearchIcon className="shrink-0 text-faint" width={18} height={18} />
          <span className="sr-only">{t("side.searchLabel")}</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={enterGo}
            enterKeyHint={jump ? "go" : "search"}
            placeholder={t(side === "library" ? "side.searchLibrary" : "side.searchScriptures")}
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-faint md:text-sm [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={t("side.clear")}
              title={t("side.clearShort")}
              className="-mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted hover:bg-panel hover:text-ink"
            >
              <CloseIcon width={16} height={16} />
            </button>
          )}
        </label>
      </div>

      {/* (not on Home: its Today card shows the verse of the day. Simple mode only since Dec 24, my brother, hub
          87b47407: "lets remove the verse of the day from the left navigation bar in advanced mode"; hidden by CSS
          before the first paint, so neither mode's menu jumps; Home's Today card keeps it in both modes; `lazy`: its
          text is fetched only once the card is on screen, so Advanced and a closed menu never ask) */}
      {!q && side === "scriptures" && !home && (
        <div className={SIMPLE}>
          <DailyVerse lazy versionsFor={(w) => (w === ref.work ? versions : (DEFAULT_VERSIONS[w] ?? []))} onNavigate={onNavigate} />
        </div>
      )}
      {!q && cont && (
        <Link
          href={readHref(cont.ref, cont.ref.work === ref.work ? versions : (DEFAULT_VERSIONS[cont.ref.work] ?? []))}
          onClick={onNavigate}
          title={t("side.lastReadTitle", { side: SITE_NAMES[side] })}
          className="flex min-h-11 w-full items-center gap-1.5 border-b border-line px-4 text-left text-sm hover:bg-raised"
        >
          <span className="shrink-0 text-xs font-medium uppercase tracking-wide text-faint">{t("side.lastRead")}</span>
          <span className="min-w-0 truncate font-medium">{chapterTitle(names.item(cont.item), cont.ref.chapter)}</span>
        </Link>
      )}
      {!q && here && (
        <button
          type="button"
          onClick={() => {
            if (sideOfWork(ref.work) !== side) chooseSide(sideOfWork(ref.work), "/", true);
            showHere();
          }}
          title={t("side.showHere")}
          className="flex min-h-9 w-full items-center gap-1.5 border-b border-line px-4 text-left text-xs font-medium text-accent hover:bg-raised"
        >
          <PinIcon width={14} height={14} className="shrink-0" />
          <span className="min-w-0 truncate">
            {[
              t(sideOfWork(ref.work) === "library" ? "side.library" : "side.scriptures"),
              names.tradition(here.religion.id, here.religion.name),
              here.layer && names.group(here.layer),
              here.section && names.group(here.section),
              here.collection && names.section(here.collection.id, here.collection.name),
              chapterTitle(names.item(here.item), ref.chapter),
            ].filter(Boolean).join(" › ")}
          </span>
        </button>
      )}
      {!q && (
        <div className="adv-only flex gap-1 border-b border-line px-3 py-1.5">
          <button
            type="button"
            onClick={() => setAll(true)}
            className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-muted hover:bg-raised hover:text-ink"
          >
            <ExpandIcon width={16} height={16} /> {t("side.expandAll")}
          </button>
          <button
            type="button"
            onClick={() => setAll(false)}
            className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-muted hover:bg-raised hover:text-ink"
          >
            <CollapseIcon width={16} height={16} /> {t("side.collapseAll")}
          </button>
        </div>
      )}
      {/* The list's heading with its filter on the same line, right above the list it filters. */}
      {!q && <ShowingLine heading={t(side === "library" ? "side.shelves" : "side.scriptures")} filter={side === "scriptures"} />}
      <div ref={treeRef} className="shrink-0 touch-pan-y px-2 py-2 desktall:min-h-0 desktall:flex-1 desktall:shrink desktall:overflow-y-auto desktall:overscroll-contain">
        {q ? (
          <ul className="space-y-0.5">
            {jump && (
              <li>
                <Link
                  href={href({ work: jump.hit.item.work!, book: jump.hit.item.id, chapter: jump.chapter }, jump.verse)}
                  onClick={onNavigate}
                  className="flex min-h-11 items-center rounded-lg bg-accent-soft px-3 font-medium text-accent"
                >
                  {t("side.goTo", { place: `${chapterTitle(names.item(jump.hit.item), jump.chapter)}${jump.verse ? `:${jump.verse}` : ""}` })}
                </Link>
              </li>
            )}
            {hits.length === 0 && !jump && (
              <li className="px-3 pb-2 pt-6 text-center text-sm text-faint">
                {t(side === "library" ? "side.noMatchesLibrary" : "side.noMatchesScriptures")}
                {/* (opens the helper with their words in the box; not shown in Private mode or without a helper) */}
                <AskHelperButton prefill={findPrompt(query)} before={onNavigate} className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 font-medium text-accent hover:bg-raised">
                  {t("side.askHelper")}
                </AskHelperButton>
              </li>
            )}
            {hits.map((h) => (
              <li key={`${h.religion.id}/${h.collection.id}/${h.item.id}`}>
                <ItemRow
                  item={h.item}
                  sub={[authorMatch(h, q) ?? bookByline(h.item.work), names.tradition(h.religion.id, h.religion.name), names.section(h.collection.id, h.collection.name)].filter(Boolean).join(" · ")}
                  open={isOpen(`b:${h.item.work}/${h.item.id}`)}
                  onToggle={() => toggle(`b:${h.item.work}/${h.item.id}`)}
                  current={ref}
                  href={href}
                  onNavigate={onNavigate}
                  activeRef={activeRef}
                />
              </li>
            ))}
            {/* the other site's books by title or author, right here ("plato" on the Library: The Republic on Verses Across; user test Dec 23, H4) */}
            {!bothSides && elsewhere > 0 && (
              <li className="px-1 pt-3">
                <BookMatches query={query} side={side} only="other" limit={5} heading={t("side.onSite", { site: SITE_NAMES[other] })} onNavigate={onNavigate} />
              </li>
            )}
            <li className="px-1 pt-2">
              <label className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm text-muted hover:bg-raised">
                <input type="checkbox" checked={bothSides} onChange={(e) => setBothSides(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
                {t("side.include", { side: SITE_NAMES[other] })}
                {elsewhere > 0 && <span className="text-faint">{plural(t, "side.matchThere", elsewhere)}</span>}
              </label>
            </li>
          </ul>
        ) : (
          <ul className="space-y-0.5">
            {shownShelves.map((r) => {
              const rid = `r:${r.id}`;
              const available = r.collections.some((c) => c.items.some((i) => i.status !== "coming-soon"));
              return (
                <li key={r.id}>
                  <InfoRow name={names.tradition(r.id, r.name)} slot={hasTraditionPage(r.id) ? <TraditionPageButton id={r.id} name={names.tradition(r.id, r.name)} onNavigate={onNavigate} /> : undefined}>
                  <TreeButton level={0} open={isOpen(rid)} onClick={() => toggle(rid)} rid={rid}>
                    {/* the tradition's colour and tag (Warm and Calm palettes only, globals.css .trad-tag; not Library Across's shelves) */}
                    {!LIBRARY_SHELVES.has(r.id) && traditionTag(r.id) && (<span data-trad={r.id} className="trad-tag" aria-hidden="true">{traditionTag(r.id)}</span>)}
                    {/* one line per shelf (hub 68c10d30): the short name if it has one, never wrapping */}
                    <span title={r.short ? names.tradition(r.id, r.name) : undefined} className={`min-w-0 truncate font-semibold ${currentPath.has(rid) ? "text-accent" : ""}`}>
                      {names.tradition(r.id, r.short ?? r.name, true)}
                    </span>
                    {!available && <Soon />}
                    <Progress {...progressOf(r.collections.flatMap((c) => c.items))} />
                  </TreeButton>
                  </InfoRow>
                  {isOpen(rid) && r.intro && <p className="px-3 pb-1 pl-8 text-xs leading-relaxed text-muted">{r.intro}</p>}
                  {isOpen(rid) && (
                    <ul className="space-y-0.5">{renderLayers(r)}</ul>
                  )}
                </li>
              );
            })}
            {/* My scriptures: a quiet way to everything else, so a filtered list is never a dead end */}
            {(moreCount > 0 || showAll || narrowed(chosen, addonsOff)) && chosen.length > 0 && (
              <li>
                <button
                  type="button"
                  onClick={() => setShowAll((v) => !v)}
                  className="flex min-h-11 w-full items-center gap-1.5 rounded-lg px-2 pl-[1.65rem] text-left text-sm text-muted hover:bg-raised hover:text-ink"
                >
                  {showAll ? t("side.showMine") : moreCount > 0 ? t("side.showAllMore", { n: moreCount }) : t("side.showAll")}
                </button>
              </li>
            )}
          </ul>
        )}
        {!q && (
          <p className="px-2 pb-2 pt-6 text-xs leading-relaxed text-faint">
            {/* (Simple, a reader in no group: a quiet way to join one with a code; invite links open the card themselves) */}
            {simple && <NoGroupJoin onNavigate={onNavigate} />}
            {/* every book as a plain list on one page (also how search engines reach them all: docs/seo-plan.md) */}
            <Link href={DIRECTORY_PATH} onClick={onNavigate} className="underline underline-offset-2 hover:text-muted">
              {DIRECTORY_NAME}
            </Link>
            {" · "}
            <Link href="/themes" onClick={onNavigate} className="underline underline-offset-2 hover:text-muted">
              {t("side.themes")}
            </Link>
            {" · "}
            <Link href="/whats-new" onClick={onNavigate} className="underline underline-offset-2 hover:text-muted">
              {t("side.whatsNew")}
            </Link>
            {" · "}
            {/* The Study lab (my brother, Nov 28; its pages stay noindex): Verses Across only, Advanced mode only. The top
                bar has it from 1024px up; this covers the narrower computer screens (and the phone menu). */}
            {SITE_SIDE === "scriptures" && (
              <span className="adv-only">
                <Link href="/study-lab" onClick={onNavigate} className="underline underline-offset-2 hover:text-muted">
                  {t("side.studyLab")}
                </Link>
                {" · "}
              </span>
            )}
            <Link href="/about" onClick={onNavigate} className="underline underline-offset-2 hover:text-muted">
              {t("side.about")}
            </Link>
            {" · "}
            <button type="button" onClick={() => openFeedback()} className="underline underline-offset-2 hover:text-muted">
              {t("side.feedback")}
            </button>
            {" · "}
            <button type="button" onClick={() => openTour()} className="underline underline-offset-2 hover:text-muted">
              {t("side.tour")}
            </button>
            <br />
            {/* The sister site (one day a list of every "…Across" site), last in the list (my brother, Nov 28).
                A plain link: DomainMove opens links to the sister site in a new tab, with the saved data. */}
            <a href={OTHER_ORIGIN + "/"} className="mt-3 inline-block font-medium text-accent underline underline-offset-2">
              {OTHER_NAME}: {OTHER_SHORT} →
            </a>
          </p>
        )}
      </div>
    </nav>
  );
}

function Soon() {
  const t = useT();
  return (
    <span className="ml-auto shrink-0 rounded-full border border-line px-2 py-0.5 text-[11px] font-medium text-faint">
      {t("side.soon")}
    </span>
  );
}

/**
 * Quiet progress: shown only once something here is marked studied — a slim bar and the share,
 * with the exact count on hover.
 */
function Progress({ done, total }: { done: number; total: number }) {
  const t = useT();
  if (!done || !total) return null;
  const pct = (done / total) * 100;
  const all = done >= total;
  return (
    <span className="ml-auto flex shrink-0 items-center gap-1.5 pl-2" title={t("side.studiedPct", { done, total, pct: pct < 1 ? "<1" : Math.round(pct) })}>
      <span className="h-1 w-8 shrink-0 overflow-hidden rounded-full bg-line" aria-hidden>
        <span className={`block h-full rounded-full ${all ? "bg-green-600" : "bg-accent"}`} style={{ width: `${Math.max(4, pct)}%` }} />
      </span>
      <span className={`w-16 shrink-0 whitespace-nowrap text-right text-[11px] tabular-nums ${all ? "font-semibold text-green-700 dark:text-green-400" : "text-faint"}`}>
        {all ? t("side.all") : `${done.toLocaleString()}/${total.toLocaleString()}`}
      </span>
    </span>
  );
}

function TreeButton({
  open,
  onClick,
  children,
  level,
  rid,
}: {
  open: boolean;
  onClick: () => void;
  children: React.ReactNode;
  level: number;
  /** A tradition's row (the accordion scrolls it into view). */
  rid?: string;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      data-rid={rid}
      onClick={onClick}
      className={`flex min-h-11 w-full items-center gap-1.5 rounded-lg px-2 text-left hover:bg-raised ${
        level === 0 ? "text-[15px]" : "text-sm"
      }`}
    >
      {open ? (
        <ChevronDown width={16} height={16} className="shrink-0 text-faint" />
      ) : (
        <ChevronRight width={16} height={16} className="shrink-0 text-faint" />
      )}
      {children}
    </button>
  );
}

/**
 * A row with a small (i) beside it (my brother, Dec 6, hub d11fc53d: the notes under shelves and books "clutter the
 * menu by default"): the note shows under the row only when (i) is tapped, and as a tooltip on hover. No note, no (i).
 */
/**
 * A tradition's landing page, from its row (my brother, hub 7de366c3): a ring in the tradition's hue that turns and
 * fills on hover (globals.css .trad-page-btn), opening the page in the main area.
 */
function TraditionPageButton({ id, name, onNavigate }: { id: string; name: string; onNavigate?: () => void }) {
  const t = useT();
  return (
    <Link
      href={traditionHref(id)}
      onClick={onNavigate}
      data-trad={id}
      aria-label={t("side.tradHome", { name })}
      title={t("side.tradHomeTitle", { name })}
      className="trad-page-btn flex h-11 w-8 shrink-0 items-center justify-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden className="trad-page-ring">
        <circle cx="12" cy="12" r="9.5" fill="none" strokeWidth="2.2" strokeDasharray="44 16" strokeLinecap="round" />
        <path d="M8 13.2 12 9.6l4 3.6M9.4 12.2V16h5.2v-3.8" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  );
}

/** A shelf's (i) text: what it is, then any note about this shelf (hub 7de366c3). */
const aboutOf = (c: { about?: string; note?: string }) => [c.about, c.note].filter(Boolean).join(" ") || undefined;

function InfoRow({ note, name, children, slot }: { note?: string; name: string; children: React.ReactNode; slot?: React.ReactNode }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  // No note: the same row with an empty slot where (i) would be, so progress bars and counts line up down the menu
  // (my brother, Dec 6, hub d11fc53d: "making the progress bars align evenly"). `slot` fills it (a tradition's page).
  if (!note)
    return (
      <div className="flex items-center">
        <div className="min-w-0 flex-1">{children}</div>
        {slot ?? <span aria-hidden className="w-8 shrink-0" />}
      </div>
    );
  return (
    <div>
      <div className="flex items-center">
        <div className="min-w-0 flex-1">{children}</div>
        <button
          type="button"
          aria-expanded={open}
          aria-label={t("side.aboutName", { name })}
          title={note}
          onClick={() => setOpen(!open)}
          className="flex h-11 w-8 shrink-0 items-center justify-center rounded-lg text-faint outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span
            aria-hidden
            className={`flex h-[18px] w-[18px] items-center justify-center rounded-full border font-serif text-[11px] italic leading-none ${open ? "border-accent text-accent" : "border-line"}`}
          >
            i
          </span>
        </button>
      </div>
      {open && <p className="pb-1 pl-9 pr-2 text-xs leading-relaxed text-muted">{note}</p>}
    </div>
  );
}

function ItemRow({
  item,
  sub,
  open,
  onToggle,
  current,
  href,
  onNavigate,
  activeRef,
}: {
  item: CatalogItem;
  sub?: string;
  open: boolean;
  onToggle: () => void;
  current: BookRef;
  href: (r: BookRef) => string;
  onNavigate?: () => void;
  activeRef: React.RefObject<HTMLAnchorElement | null>;
}) {
  if (item.status === "coming-soon" || !item.work || !item.chapters) {
    return (
      <div className="flex min-h-11 items-center gap-2 rounded-lg px-2 pl-7 text-sm text-faint" aria-disabled="true">
        <span className="min-w-0 py-1.5 leading-snug [overflow-wrap:anywhere]" title={sub}>
          {item.name}
        </span>
        <Soon />
      </div>
    );
  }
  const isCurrentBook = current.work === item.work && current.book === item.id;
  return <BookRow item={item} sub={sub} open={open} onToggle={onToggle} current={current} href={href} onNavigate={onNavigate} activeRef={activeRef} isCurrentBook={isCurrentBook} />;
}

function BookRow({
  item,
  sub,
  open,
  onToggle,
  current,
  href,
  onNavigate,
  activeRef,
  isCurrentBook,
}: {
  item: CatalogItem;
  sub?: string;
  open: boolean;
  onToggle: () => void;
  current: BookRef;
  href: (r: BookRef) => string;
  onNavigate?: () => void;
  activeRef: React.RefObject<HTMLAnchorElement | null>;
  isCurrentBook: boolean;
}) {
  const { items } = useStudy();
  const t = useT();
  const shownName = useBookLabel().book(item.work, item.id, item.name);
  // Studied chapters of this book: chapter → time studied.
  const studied = new Map<number, number>();
  const prefix = `studied:${item.work}/${item.id}/`;
  for (const [id, it] of items) if (id.startsWith(prefix)) studied.set(it.chapter, it.createdAt);
  const chapters = item.chapters!;
  // "Authenticity disputed" (lib/authenticity.ts): a quiet word by the name, its reason behind the (i) with the shelf's note
  const disputed = item.work ? workAuthenticity(item.work, item.id) : undefined;
  const note = disputed ? [sub, `${AUTHENTICITY_LABEL}: ${disputed.note}`].filter(Boolean).join(" ") : sub;
  return (
    <div>
      <InfoRow note={note} name={item.name}>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className={`flex min-h-11 w-full items-center gap-1.5 rounded-lg px-2 text-left text-sm hover:bg-raised ${
          isCurrentBook ? "font-semibold text-accent" : ""
        }`}
      >
        {open ? (
          <ChevronDown width={16} height={16} className="shrink-0 text-faint" />
        ) : (
          <ChevronRight width={16} height={16} className="shrink-0 text-faint" />
        )}
        <span className="min-w-0 flex-1 py-1.5 leading-snug [overflow-wrap:anywhere]">
          {shownName}
          {disputed && (
            <span className="ml-1.5 whitespace-nowrap text-[11px] font-normal text-faint" title={AUTHENTICITY_LABEL}>
              · {t("side.disputed")}
            </span>
          )}
        </span>
        {studied.size > 0 && (
          <span
            className={`shrink-0 rounded-full px-1.5 text-[11px] font-medium tabular-nums ${
              studied.size >= chapters ? "bg-[rgba(22,163,74,0.15)] font-semibold text-green-700 dark:text-green-400" : "bg-accent-soft text-accent"
            }`}
            title={t("side.studiedOf", { done: studied.size, total: chapters })}
          >
            {studied.size >= chapters ? t("side.all") : `${studied.size}/${chapters}`}
          </span>
        )}
      </button>
      </InfoRow>
      {open && (
        <div className="grid grid-cols-6 gap-1 py-1 pl-7 pr-1" role="list" aria-label={t("side.chapters", { name: shownName })}>
          {Array.from({ length: chapters }, (_, i) => i + 1).map((n) => {
            const active = isCurrentBook && current.chapter === n;
            const done = studied.get(n);
            return (
              <Link
                key={n}
                role="listitem"
                ref={active ? activeRef : undefined}
                href={href({ work: item.work!, book: item.id, chapter: n })}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                aria-label={done ? t("side.chapterStudied", { n, when: formatStamp(done) }) : undefined}
                title={done ? t("side.studiedWhen", { when: formatStamp(done) }) : undefined}
                className={`relative flex h-11 items-center justify-center rounded-md text-sm tabular-nums ${
                  active ? "bg-accent font-semibold text-accent-ink" : done ? "text-accent hover:bg-raised" : "hover:bg-raised"
                }`}
              >
                {n}
                {done && (
                  <span aria-hidden className={`absolute right-1 top-0.5 text-[10px] font-bold ${active ? "text-accent-ink" : "text-accent"}`}>
                    ✓
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * The labelled rows at the top of the menu (Simple mode refinement, phase 2; both modes): Home, Study, Plans,
 * Group(s) (only for a reader in a group; Dec 1: family groups stay in Simple), Settings and More (the other tools;
 * phones only: a computer's top bar has them). One-word labels in two columns (3 x 2) on phones and computers alike
 * (my brother, Dec 6, hub d11fc53d), so the scripture list below gets more room.
 */
function MenuRows({ home, onNavigate }: { home: boolean; onNavigate?: () => void }) {
  const groups = useGroups();
  const t = useT();
  const unread = totalUnread(useGroupsUnread());
  // A computer in Advanced (my brother, hub 652ff0a9): an even grid, with Groups (also for joining one), Progress
  // (with the level), Articles and the Study lab here instead of in the top bar: 4 x 2 on Verses Across, 3 x 2 on
  // Library Across. Phones and Simple keep menuRows as it is. Themes beside Articles and the Study lab (my brother, hub
  // af30dc19: the three study tabs together), Verses Across only: nine rows there, so Settings takes the last row's two
  // columns (.menu-wide-adv in globals.css: a computer in Advanced only) and the grid stays even.
  const DESK_ADV = `hidden desk:block ${ADV}`;
  const { level } = useLevel();
  const { showProgress } = useSettings();
  // (only where the Shortcuts button shows: Simple hides it, so a fold made in Advanced must not hide the rows there)
  const gridFolded = useGridFolded();
  const { simple } = useMode();
  const folded = gridFolded && !simple;
  const rows: (MenuRow | "progress" | "articles" | "lab" | "themes")[] = [...menuRows(true)];
  rows.splice(rows.indexOf("settings"), 0, "progress", ...(SITE_SIDE === "scriptures" ? (["articles", "lab", "themes"] as const) : []));
  const go = (f: () => void) => () => {
    onNavigate?.();
    f();
  };
  // (desk: 6px gaps, so "Progress" and its level fit a 288px menu's half: it read "Progre…" on a tablet, test round Dec 28)
  const row = "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] font-medium text-ink hover:bg-raised desk:min-h-9 desk:gap-1.5 desk:rounded-lg desk:px-1.5 desk:text-sm";
  const icon = "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent desk:h-6 desk:w-6 desk:rounded-md";
  const ROW: Record<MenuRow | "progress" | "articles" | "lab" | "themes", { label: string; icon: React.ReactNode; act?: () => void; href?: string; cls?: string }> = {
    home: { label: t("menu.home"), icon: <HomeIcon width={18} height={18} /> },
    study: { label: t("menu.study"), icon: <LibraryIcon width={18} height={18} />, act: () => openPanel("study") },
    plans: { label: t("menu.guided"), icon: <CalendarIcon width={18} height={18} />, act: () => openPanel("plans") },
    group: {
      label: t(groups.length === 1 ? "menu.group" : "menu.groups"),
      icon: <UsersIcon width={18} height={18} />,
      act: () => openPanel("groups"),
      // in no group: only on a computer in Advanced (to find or start one)
      cls: groups.length ? undefined : DESK_ADV,
    },
    progress: { label: t("menu.progress"), icon: <ProgressGlyph size={18} />, act: () => openPanel("progress"), cls: DESK_ADV },
    articles: { label: t("menu.articles"), icon: <ArticlesIcon width={18} height={18} />, href: "/articles", cls: DESK_ADV },
    lab: { label: t("menu.lab"), icon: <FlaskIcon width={18} height={18} />, href: "/study-lab", cls: DESK_ADV },
    themes: { label: t("menu.themes"), icon: <StarIcon width={18} height={18} />, href: "/themes", cls: DESK_ADV },
    settings: { label: t("menu.settings"), icon: <GearIcon width={18} height={18} />, act: () => openSettings(), cls: SITE_SIDE === "scriptures" ? "menu-wide-adv" : undefined },
    more: { label: t("menu.more"), icon: <MoreIcon width={18} height={18} />, act: () => openSheet(), cls: "desk:hidden" },
  };
  return (
    <div className="border-b border-line">
    {/* fold the grid away on a computer, for more room for the library list (my brother, hub 652ff0a9 D; remembered) */}
    <button
      type="button"
      onClick={() => setGridFolded(!folded)}
      aria-expanded={!folded}
      className={`${ADV} hidden w-full items-center justify-between px-4 pt-1.5 text-[10px] font-semibold uppercase tracking-wide text-faint hover:text-muted desk:flex`}
    >
      {t("menu.shortcuts")}
      <span aria-hidden className={`transition ${folded ? "" : "rotate-90"}`}>›</span>
    </button>
    <ul aria-label={t("menu.goTo")} className={`grid grid-cols-2 gap-1 p-2 ${folded ? "desk:hidden" : ""}`}>
      {rows.map((id) => {
        const r = ROW[id];
        const inner = (
          <>
            <span className={icon} aria-hidden>
              {r.icon}
            </span>
            <span className="min-w-0 flex-1 truncate">{r.label}</span>
            {/* the level (it was the top bar's Progress button's corner badge: hub 652ff0a9 A) */}
            {id === "progress" && showProgress && level > 0 && (
              <span className="shrink-0 rounded-full bg-accent px-1.5 text-[10px] font-bold tabular-nums text-accent-ink" aria-label={t("menu.level", { n: level })}>
                {level}
              </span>
            )}
            {/* something new in a group's chat (the dot the top bar's Groups button had) */}
            {id === "group" && unread > 0 && (
              <span className="shrink-0 rounded-full bg-accent px-1.5 text-[10px] font-semibold tabular-nums text-accent-ink" aria-label={plural(t, "menu.new", unread)}>
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </>
        );
        return (
          <li key={id} className={r.cls}>
            {id === "home" || r.href ? (
              <Link href={r.href ?? "/read"} onClick={onNavigate} aria-current={id === "home" && home ? "page" : undefined} className={row}>
                {inner}
              </Link>
            ) : (
              <button type="button" onClick={go(r.act!)} className={row}>
                {inner}
              </button>
            )}
          </li>
        );
      })}
    </ul>
    </div>
  );
}

/* The shortcut grid folded away (this device; a computer only). */
const GRID_KEY = "va-menu-grid-folded:v1";
const gridSubs = new Set<() => void>();
function setGridFolded(on: boolean) {
  try {
    if (on) localStorage.setItem(GRID_KEY, "1");
    else localStorage.removeItem(GRID_KEY);
  } catch {
    /* private mode: just for now */
  }
  gridSubs.forEach((l) => l());
}
function useGridFolded() {
  return useSyncExternalStore(
    (l) => {
      gridSubs.add(l);
      return () => gridSubs.delete(l);
    },
    () => {
      try {
        return localStorage.getItem(GRID_KEY) === "1";
      } catch {
        return false;
      }
    },
    () => false,
  );
}

/** Simple, a reader in no group: "Have a group code?" in the menu's footer (the join card, groups-section.tsx). */
function NoGroupJoin({ onNavigate }: { onNavigate?: () => void }) {
  const groups = useGroups();
  const t = useT();
  if (groups.length) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => {
          onNavigate?.();
          openJoinWithCode();
        }}
        className="underline underline-offset-2 hover:text-muted"
      >
        {t("menu.groupCode")}
      </button>
      {" · "}
    </>
  );
}

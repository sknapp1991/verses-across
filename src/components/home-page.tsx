"use client";
/**
 * The home page (/read, and "/" once the page is in the browser: src/app/page.tsx; inside the reading frame). At the
 * top (Dec 1, Simple mode refinement): the Simple | Advanced switch, Simple mode's one-time note and the Today card
 * (today-card.tsx: verse of the day with its date, Continue reading, today's plan step, this week's dots in Simple),
 * and in Simple mode, for a reader in a family group, a small group card.
 * The logo at top left opens it. Ticket 72cd7cf4 (my brother's idea, the owner approved, Nov 12).
 *
 * The makeover (my brother, hub af30dc19: "give the home page a refresh/make over like the articles / study lab / theme
 * page? optimize for desktop and mobile"), in the Study lab's and Articles' family with its own colours:
 * - a soft colour wash behind the top that carries on, softer, down the page (.hm-wash, .hm-trail in globals.css);
 * - the first screen: the name and one plain line, then the Today card (Continue reading or Start reading, the verse of
 *   the day); from 1280px side by side, the name on the left and Today on the right;
 * - sections with coloured heads (a dot, the name, a fine rule in its colour): Explore (every palette but Classic: globals.css .trad-explore),
 *   Your reading (what to read next, study groups, Suggestions), Go deeper, and More;
 * - "Go deeper": Articles, the Study lab and Themes as three painted cards (my brother agreed: one strip "instead of
 *   separate scattered links"; it replaced the Themes and Articles tiles), a row each on a phone;
 * - More: the directory, the Bible's history and why Bibles differ as short rows (a grid on a desktop; Library Across:
 *   the directory and Themes), then the sister site's quiet card and the social row;
 * - the tour, a quiet link under the mode switch at the top in both modes (today-card.tsx ModeSwitch); About and
 *   Send feedback in a quiet footer, always the last thing on the
 *   page (my brother, hub 44c5dfa9: "this keeps like near like, and standardized layout of where about and send
 *   feedback would be found").
 * Nothing that was here went away (scripts/preview-home.mts checks every way in); on a phone the page is shorter.
 * Library Across has no Articles or Study lab: its Themes stays a row in More, and no Go deeper strip shows.
 */
import Link from "next/link";
import { hasHub, hubPath } from "@/lib/tradition-hubs";
import { START_HERE_PATH } from "@/lib/tradition-doorways";
import { START_PATH } from "@/lib/start-guide";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { FROM_HOME, HOME_RETURN } from "./page-chrome";
import { DEFAULT_VERSIONS, catalog, chapterTitle, findBook, readHref, serverReadHref, type BookRef } from "@/lib/catalog";
import { lastRead } from "@/lib/last-read";
import { getSettings, useSettings } from "@/lib/settings";
import { OTHER_NAME, OTHER_ORIGIN, SITE_NAME, SITE_SIDE } from "@/lib/site";
import { openFeedback } from "@/lib/feedback";
import { openPanel } from "@/lib/ui-store";
import { BookIcon, CalendarIcon, CloseIcon, ColumnsIcon, LanguagesIcon, LibraryIcon, MailIcon, SparkIcon, StarIcon, UsersIcon } from "./icons";
import { readToday, useGroups, useLastGroupView, type MyGroup } from "@/lib/groups";
import { useMode } from "@/lib/mode";
import { ModeSwitch, SimpleHeadsUp, TodayCard } from "./today-card";
import { useBookLabel, useT } from "@/i18n/use-t";
import { plural, type MsgKey } from "@/i18n";
import { DIRECTORY_NAME, DIRECTORY_PATH } from "@/lib/directory";
import { openGroupChat, openJoinWithCode } from "./groups-section";
import { useGroupsUnread } from "@/lib/group-unread";
import { SuggestionsTile } from "./home-suggestions";
import { SocialRow } from "./social-row";
import { traditionTag } from "@/lib/palette";
import { requestColoursNews } from "./colours-news";
import { exploreList, homeNote } from "@/lib/my-scriptures";
import { doorVisit } from "@/lib/front-door"; // (the front door's first visit: the one-time notes wait)
import { layerOf } from "@/lib/library-layers";
import { ScripturesCard, TRADITION_IDS, useMyScriptures } from "./my-scriptures";

const library = SITE_SIDE === "library";
const noSubscribe = () => () => {};

/** A book's first item on the shelves, by work (Library Across's suggestions). */
function bookOf(work: string) {
  for (const r of catalog.religions) for (const c of r.collections) for (const it of c.items) if (it.work === work && it.chapters) return { work, book: it.id, name: it.name };
  return null;
}
type Similar = Record<string, [string, number][]>;
const STARTERS = ["lit-pride-and-prejudice", "lit-frankenstein", "lit-adventures-of-sherlock-holmes"];

// (.hm-tile in globals.css, "Home makeover": a fine stripe in its section's colour, --g, set on the section)
const tileCls =
  "hm-tile group flex min-h-28 w-full flex-col gap-1.5 rounded-2xl bg-panel p-4 text-left shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none";

function Tile({ icon, title, children, href, onClick, newTab }: { icon: ReactNode; title: string; children: ReactNode; href?: string; onClick?: () => void; newTab?: boolean }) {
  const inner = (
    <>
      <span className="flex items-center gap-2 font-serif text-lg font-semibold text-ink">
        <span className="hm-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">{icon}</span>
        {title}
        {newTab && <span className="text-sm text-faint">↗</span>}
      </span>
      <span className="text-sm text-muted">{children}</span>
    </>
  );
  if (href)
    return (
      <Link href={href} className={tileCls}>
        {inner}
      </Link>
    );
  return (
    <button type="button" onClick={onClick} className={tileCls}>
      {inner}
    </button>
  );
}

/**
 * Study groups in one click (my brother's ticket f3779423, Nov 23): each of your groups opens straight at its chat;
 * with none yet, the tile opens the Study groups panel to start or join one.
 */
function GroupsTile() {
  const groups = useGroups();
  const unread = useGroupsUnread();
  const t = useT();
  if (!groups.length)
    return (
      <Tile icon={<UsersIcon width={18} height={18} />} title={t("home.groups")} onClick={() => openPanel("groups")}>
        {t("home.groupsLine")}
      </Tile>
    );
  return (
    <div className={tileCls}>
      <TileHead icon={<UsersIcon width={18} height={18} />} title={t("home.groups")} />
      <ul className="space-y-1">
        {groups.slice(0, 4).map((g) => (
          <li key={g.code}>
            <button type="button" onClick={() => openGroupChat(g.code)} className="flex min-h-11 w-full items-center gap-2 text-left text-sm font-medium text-accent hover:underline">
              <span className="min-w-0 truncate">{g.name}</span>
              <span className="shrink-0">· {t("home.chat")} →</span>
              {(unread[g.code] ?? 0) > 0 && (
                <span className="shrink-0 rounded-full bg-accent px-1.5 text-[10px] font-semibold tabular-nums text-accent-ink">{plural(t, "menu.new", unread[g.code] ?? 0)}</span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => openPanel("groups")} className="min-h-11 self-start text-left text-sm text-muted hover:text-ink hover:underline">
        {groups.length > 4 ? t("home.allGroups", { n: groups.length }) : t("home.anotherGroup")}
      </button>
    </div>
  );
}

/**
 * Simple mode, a reader in at least one group (Dec 1: family groups stay in Simple): each group's name and how many
 * of its members read today, from the last look at the group this page already took (groups.ts useLastGroupView; no
 * request of its own), else "Open your group". Readers in no group see nothing.
 */
function SimpleGroupCard() {
  const groups = useGroups();
  const t = useT();
  if (!groups.length) return null;
  return (
    <section aria-label={t(groups.length > 1 ? "home.myGroups" : "home.myGroup")} className="rounded-2xl border border-line bg-panel p-3 shadow-sm">
      <h2 className="flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-wide text-faint">
        <UsersIcon width={14} height={14} /> {t(groups.length > 1 ? "home.myGroups" : "home.myGroup")}
      </h2>
      <ul className="mt-1">
        {groups.slice(0, 3).map((g) => (
          <GroupRow key={g.code} g={g} />
        ))}
      </ul>
      <button type="button" onClick={openJoinWithCode} className="mt-1 min-h-11 px-1 text-left text-xs text-muted hover:text-ink hover:underline">
        {t("home.codeAnother")}
      </button>
    </section>
  );
}
function GroupRow({ g }: { g: MyGroup }) {
  const view = useLastGroupView(g.code);
  const t = useT();
  const n = view ? readToday(view) : 0;
  return (
    <li>
      <button type="button" onClick={() => openGroupChat(g.code)} className="flex min-h-11 w-full items-center gap-2 rounded-lg px-1 text-left hover:bg-raised">
        <span className="min-w-0 flex-1 truncate font-medium text-ink">{g.name}</span>
        <span className="shrink-0 text-sm text-accent">{n > 0 ? plural(t, "home.readToday", n) : t("home.openGroup")}</span>
      </button>
    </li>
  );
}

/**
 * The sister site, a quiet card last on the home page (my brother, Nov 28; it replaced the one-time pop-up about
 * the split). The × hides it for good on this device. Last in the grid, so hiding it (or a reader who hid it
 * seeing it drop away as the page wakes up) moves nothing below it.
 */
const SISTER_HIDDEN = "va-sister-card:hidden";
const SISTER_TEXT: MsgKey = library ? "home.sister.library" : "home.sister.scriptures";
let sisterListeners: (() => void)[] = [];
const sisterHidden = () => {
  try {
    return localStorage.getItem(SISTER_HIDDEN) === "1";
  } catch {
    return false;
  }
};
const subscribeSister = (fn: () => void) => {
  sisterListeners.push(fn);
  return () => {
    sisterListeners = sisterListeners.filter((f) => f !== fn);
  };
};

function SisterCard() {
  const hidden = useSyncExternalStore(subscribeSister, sisterHidden, () => false);
  const t = useT();
  if (hidden) return null;
  const hide = () => {
    try {
      localStorage.setItem(SISTER_HIDDEN, "1");
    } catch {
      /* private mode: it shows again next time, which is harmless */
    }
    sisterListeners.forEach((f) => f());
  };
  return (
    <li className="hm-sister relative flex items-start gap-3 rounded-2xl bg-raised p-3 pr-12 text-sm text-muted sm:col-span-2 xl:col-span-3">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
        <LibraryIcon width={16} height={16} />
      </span>
      {/* A plain link: DomainMove opens links to the sister site in a new tab, with the saved data. */}
      <a href={`${OTHER_ORIGIN}/`} className="min-w-0 flex-1 hover:text-ink">
        <span className="font-semibold text-ink">{OTHER_NAME}</span>: {t(SISTER_TEXT)} <span className="whitespace-nowrap font-medium text-accent">{t("home.visit")} ↗</span>
      </a>
      <button
        type="button"
        onClick={hide}
        aria-label={t("home.hideCard", { site: OTHER_NAME })}
        title={t("home.hide")}
        className="absolute right-0.5 top-0.5 flex h-11 w-11 items-center justify-center rounded-lg text-faint hover:bg-panel hover:text-ink"
      >
        <CloseIcon width={14} height={14} />
      </button>
    </li>
  );
}

/**
 * Explore (Dec 1, with the colour palettes): four traditions as tiles in their own colour with their two-letter tag
 * (palette.ts TRADITIONS). Shown with every palette but Classic (globals.css .trad-explore), so Classic's Home is as it
 * was. Each opens the tradition's first book at chapter 1.
 */
type ExploreTile = { trad: string; name: string; sub: string; ref: BookRef };
/** The curated tiles' name and book in the interface language (i18n/strings/home.ts). */
const TRAD_NAMES: Record<string, [MsgKey, MsgKey] | undefined> = {
  christianity: ["home.trad.christianity", "home.trad.christianity.sub"],
  judaism: ["home.trad.judaism", "home.trad.judaism.sub"],
  islam: ["home.trad.islam", "home.trad.islam.sub"],
  buddhism: ["home.trad.buddhism", "home.trad.buddhism.sub"],
};
const EXPLORE: ExploreTile[] = [
  { trad: "christianity", name: "Christianity", sub: "Bible", ref: { work: "bible", book: "gen", chapter: 1 } },
  { trad: "judaism", name: "Judaism", sub: "Torah", ref: { work: "tanakh", book: "gen", chapter: 1 } },
  { trad: "islam", name: "Islam", sub: "Qur'an", ref: { work: "quran", book: "quran", chapter: 1 } },
  { trad: "buddhism", name: "Buddhism", sub: "Dhammapada", ref: { work: "dhammapada", book: "dhp", chapter: 1 } },
];
/**
 * Each tradition's painting: the header of its doorway article (/articles/tradition-…, the art of commit 110ac03a9),
 * so a tile matches the tradition's own page (my brother, hub af30dc19: "add images for christianity judaism islam
 * buddhism tiles"). Every tradition has one, so a My scriptures tile gets its picture too. Decorative (alt=""): the
 * tile's words say where it goes.
 */
export const TRADITION_ART: Record<string, string> = {
  christianity: "tradition-christianity/galilee-morning",
  judaism: "tradition-judaism/jerusalem-hills",
  islam: "tradition-islam/courtyard-dawn",
  buddhism: "tradition-buddhism/bodhi-seat",
  hinduism: "tradition-hinduism/temple-dawn",
  yoga: "tradition-yoga/hermitage-dawn",
  sikhism: "tradition-sikhism/golden-temple",
  jainism: "tradition-jainism/marble-temple",
  zoroastrianism: "tradition-zoroastrianism/dawn-over-iran",
  yezidi: "tradition-yezidi/lalish-valley",
  mandaean: "tradition-mandaean/river-and-palms",
  bahai: "tradition-bahai/temple-garden",
  taoism: "tradition-taoism/mountain-way",
  confucianism: "tradition-confucianism/apricot-altar",
  shinto: "tradition-shinto/torii-forest",
  african: "tradition-african-diaspora/grove-river",
  indigenous: "tradition-indigenous/highland-milpa",
  secular: "tradition-philosophy-secular/lamp-and-stars",
  "greco-roman": "tradition-greek-roman/temple-over-sea",
  european: "tradition-european/world-ash",
  "ancient-near-east": "tradition-egypt-near-east/two-river-lands",
  psychology: "tradition-psychology/still-water-depths",
};
const artOf = (trad: string) => (TRADITION_ART[trad] ? `/article-img/${TRADITION_ART[trad]}.webp` : null);
/** Under 640px (Tailwind's sm) a tile's painting is a 44px thumbnail, so a phone gets a small copy of it
 * (scripts/build-explore-thumbs.mts makes them; run it after changing a painting above). */
const PHONE_ONLY = "not all and (min-width: 40rem)";
const thumbOf = (art: string) => art.replace(/\.webp$/, "-sm.webp");
/** A tradition without a curated tile (My scriptures): its first readable book, at chapter 1. */
function exploreFallback(trad: string): ExploreTile | null {
  const r = catalog.religions.find((x) => x.id === trad);
  // (Scripture shelves only: never a commentary or a book beyond the canon; library-layers.ts)
  for (const c of r?.collections ?? [])
    if (layerOf(trad, c) === "scripture")
      for (const it of c.items)
      if (it.work && it.chapters && it.status !== "coming-soon") return { trad, name: r!.name, sub: it.name.split(" · ")[0], ref: { work: it.work, book: it.id, chapter: 1 } };
  return null;
}
function ExploreRow() {
  // My scriptures (phase 2): the chosen traditions' tiles (the curated four when everything shows)
  const tiles = exploreList(useMyScriptures(), EXPLORE, TRADITION_IDS, exploreFallback);
  const t = useT();
  // (the four curated tiles' names in the interface language; any other tradition keeps the catalog's name)
  const tradName = (x: ExploreTile) => (TRAD_NAMES[x.trad] ? t(TRAD_NAMES[x.trad]![0]) : x.name);
  const tradSub = (x: ExploreTile) => (TRAD_NAMES[x.trad] && EXPLORE.some((e) => e.trad === x.trad && e.sub === x.sub) ? t(TRAD_NAMES[x.trad]![1]) : x.sub);
  // The server's address first (the same on hydration); once in the browser, with this reader's saved versions and
  // Simple mode's shorter address (readHref).
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  const href = (ref: BookRef) => (mounted ? readHref(ref, getSettings().versions[ref.work] ?? DEFAULT_VERSIONS[ref.work]) : serverReadHref(ref, DEFAULT_VERSIONS[ref.work]));
  return (
    <section aria-labelledby="home-explore" className="trad-explore mt-8 md:mt-10" style={tone(TONES.explore)}>
      <SectionHead id="home-explore" title={t("home.explore")} note={t("home.exploreNote")} />
      {/* (each tile a painting and the words, the whole tile the link, as Go deeper's cards: on a phone a small
          picture beside the words, so the row is no taller than before; from 640px the painting across the top,
          fading into the tile; it eases in on hover, still with reduced motion: globals.css .lab-zoom) */}
      {/* (four across from 640px, but two from 768 to 1023px, where the library menu takes the left and four tiles were
          ~108px wide: "Christi…", "Buddh…" cut off on a tablet, test round Dec 28) */}
      <div className="mt-3 grid grid-cols-2 gap-3 sm:max-md:grid-cols-4 lg:grid-cols-4">
        {tiles.map((x) => {
          const art = artOf(x.trad);
          return (
            <Link
              key={x.trad}
              href={href(x.ref)}
              data-trad={x.trad}
              className={`trad-tile hm-explore group min-h-11 rounded-2xl border border-line bg-raised shadow-sm outline-none ${
                art ? "grid grid-cols-[2.75rem_minmax(0,1fr)] items-center gap-2 overflow-hidden p-2 sm:flex sm:flex-col sm:items-stretch sm:gap-0 sm:p-0" : "flex min-h-24 flex-col justify-between gap-2 p-3"
              }`}
            >
              {art && (
                <span className="lab-clip relative block h-11 w-11 overflow-hidden rounded-lg bg-paper sm:aspect-[16/9] sm:bg-transparent sm:h-auto sm:w-full sm:rounded-none">
                  {/* (a phone takes the small copy, from 640px the full painting; the browser picks, so the server's
                      HTML is the same for both) */}
                  <picture className="absolute inset-0 block">
                    <source media={PHONE_ONLY} srcSet={thumbOf(art)} type="image/webp" />
                    <img src={art} alt="" width={1216} height={832} loading="lazy" decoding="async" className="lab-zoom hm-explore-art absolute inset-0 h-full w-full object-cover" />
                  </picture>
                </span>
              )}
              {art ? (
                // (the colour dot beside the name: the painting has the top now)
                <span className="block min-w-0 sm:px-3 sm:pb-3 sm:pt-1">
                  <span className="flex min-w-0 items-center gap-1.5">
                    {/* (the dot from 640px: on a phone the painting beside the name says the tradition, and the name
                        needs the room: "Christianity" at 360px) */}
                    <span className="trad-tag hm-explore-dot" aria-hidden="true">
                      {traditionTag(x.trad)}
                    </span>
                    <span className="truncate text-[0.9375rem] font-semibold leading-tight text-ink sm:text-base">{tradName(x)}</span>
                  </span>
                  <span className="trad-sub block truncate text-[0.8125rem] text-muted sm:text-sm">{tradSub(x)}</span>
                </span>
              ) : (
                <>
                  <span className="trad-tag" aria-hidden="true">
                    {traditionTag(x.trad)}
                  </span>
                  <span>
                    <span className="block font-semibold leading-tight text-ink">{tradName(x)}</span>
                    <span className="trad-sub block text-sm text-muted">{tradSub(x)}</span>
                  </span>
                </>
              )}
            </Link>
          );
        })}
      </div>
      {/* each tile's tradition in brief, its own page (/traditions/<id>: overview, timeline, every text; tradition-hubs.ts),
          and the list of all of them: soft chips in the tradition's colour, under the row (the owner's yes, Dec 28) */}
      <ul aria-label={t("home.inBriefLabel")} className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <li aria-hidden="true" className="text-muted">
          {t("home.inBrief")}
        </li>
        {tiles
          .filter((x) => hasHub(x.trad))
          .map((x) => (
            <li key={x.trad} data-trad={x.trad}>
              <Link href={hubPath(x.trad)} prefetch={false} className="tc-tint inline-flex min-h-11 items-center rounded-full px-3.5 font-medium text-ink hover:underline">
                {tradName(x)}
              </Link>
            </li>
          ))}
        <li>
          <Link href={START_HERE_PATH} prefetch={false} className="inline-flex min-h-11 items-center px-2 text-muted underline-offset-2 hover:text-ink hover:underline">
            {t("home.allTraditions")} →
          </Link>
        </li>
      </ul>
    </section>
  );
}

export function HomePage() {
  const { simple } = useMode();
  const t = useT();
  const names = useBookLabel();
  // One one-time note at a time (my-scriptures.ts homeNote): the scriptures card for a new reader in Simple, else
  // Simple mode's heads-up note, never both in one Home visit.
  const { scripturesAsked } = useSettings();
  const [cardThisVisit, setCardThisVisit] = useState(false);
  const note = homeNote({ simple, library, scripturesDue: !scripturesAsked, headsUpDone: false, cardShownThisVisit: cardThisVisit, doorVisit: doorVisit() });
  if (note === "scriptures" && !cardThisVisit) setCardThisVisit(true);
  // Read once on the client (the server can't know this device's reading).
  const lastKey = useSyncExternalStore(noSubscribe, () => JSON.stringify(lastRead()), () => "null"); // a string: a stable snapshot
  const last = useMemo(() => JSON.parse(lastKey) as BookRef | null, [lastKey]);
  const versions = (ref: BookRef) => getSettings().versions[ref.work] ?? DEFAULT_VERSIONS[ref.work];
  const lastEntry = last ? findBook(last.work, last.book) : undefined;

  // Library Across: books like the one being read (else a few favourites to start with).
  const [next, setNext] = useState<{ work: string; book: string; name: string }[]>([]);
  useEffect(() => {
    if (!library) return;
    let live = true;
    void import("../../data/similar-books.json").then((m) => {
      const d = m.default as unknown as Similar;
      const works = last && d[last.work] ? d[last.work].map(([w]) => w) : STARTERS;
      if (live) setNext(works.map(bookOf).filter((b): b is NonNullable<typeof b> => !!b).slice(0, 3));
    });
    return () => {
      live = false;
    };
  }, [last]);
  // The one-time "New: choose your colours" card may show here (colours-news.tsx decides whether it's due).
  useEffect(() => requestColoursNews("home"), []);
  // Coming back from a page a tile opened lands where the home page was scrolled (ticket ff8c9d5b).
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    try {
      // Only when coming back (Back on a page a tile opened); opened from the logo or a link, home starts at the top.
      const y = sessionStorage.getItem(HOME_RETURN) ? Number(sessionStorage.getItem("va-home-scroll") ?? 0) : 0;
      sessionStorage.removeItem(HOME_RETURN);
      sessionStorage.removeItem(FROM_HOME);
      if (y > 0) setTimeout(() => (el.scrollTop = y), 150); // after the tiles that load late
    } catch {}
    const save = () => {
      try {
        sessionStorage.setItem("va-home-scroll", String(Math.round(el.scrollTop)));
      } catch {}
    };
    el.addEventListener("scroll", save, { passive: true });
    return () => el.removeEventListener("scroll", save);
  }, []);
  const noteTile = (e: React.MouseEvent) => {
    const link = (e.target as HTMLElement).closest("a[href]") as HTMLAnchorElement | null;
    if (!link || link.target === "_blank") return;
    try {
      sessionStorage.setItem(FROM_HOME, new URL(link.href).pathname);
    } catch {}
  };
  const nextChapter = last && lastEntry?.chapters && last.chapter < lastEntry.chapters ? { ...last, chapter: last.chapter + 1 } : null;

  return (
    <div ref={scroller} onClickCapture={noteTile} className="absolute inset-0 overflow-y-auto overflow-x-hidden overscroll-contain bg-paper">
      <div className="relative min-h-full">
        {/* a soft wash of Home's colours behind the top, carrying on softer down the page (decoration) */}
        <span aria-hidden className="hm-trail pointer-events-none absolute inset-0" />
        <span aria-hidden className="hm-wash pointer-events-none absolute inset-x-0 top-0 h-[40rem]" />
        <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-6 md:px-8 md:pt-10">
          {/* (.hm-top in globals.css: one column, then from 1280px the name on the left and Today on the right) */}
          <div className="hm-top grid grid-cols-1 gap-x-10 gap-y-5">
            <header className="hm-top-intro min-w-0">
              <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 xl:block">
                {/* (one heading with its line under it, as the server's plain Home: src/app/page.tsx, same classes, so
                    the title doesn't move when the app takes over "/") */}
                <h1 className="min-w-0 font-serif text-4xl font-semibold leading-tight text-ink md:text-5xl">
                  {SITE_NAME}
                  <span className="sr-only">: </span>
                  {/* both lines in the server's HTML, the right one shown by html[data-mode] before the first paint (no swap on hydration) */}
                  <span className="adv-only mt-1.5 block font-sans text-base font-normal leading-snug text-muted md:text-lg">{t(library ? "home.line.library" : "home.line.adv")}</span>
                  <span className="simple-only mt-1.5 block font-sans text-base font-normal leading-snug text-muted md:text-lg">{t(library ? "home.line.library" : "home.line.simple")}</span>
                </h1>
                <div className="hm-mode xl:mt-6">
                  <ModeSwitch />
                </div>
              </div>
              {/* (a desktop's wider first screen has room for what is here; a phone goes straight to Today) */}
              <p className="mt-5 hidden max-w-xl text-sm leading-relaxed text-muted xl:block">
                {t(library ? "home.intro.library" : "home.intro")}
              </p>
            </header>
            {/* flex + order: on a phone the folded scriptures line comes after Today (verse of the day, Start reading); from md up it stays first, as before */}
            <div className="hm-top-today hm-today flex min-w-0 flex-col">
              {note === "scriptures" && (
                <div className="order-3 mt-3 md:order-1 md:mb-3 md:mt-0">
                  <ScripturesCard />
                </div>
              )}
              <SimpleHeadsUp blocked={note !== "headsup"} />
              {/* Continue reading lives here (with the verse of the day and today's plan): the one main thing to do */}
              <div className="order-2">
                <TodayCard last={last && lastEntry ? last : null} />
              </div>
              {simple && (
                <div className="order-4 mt-3">
                  <SimpleGroupCard />
                </div>
              )}
            </div>
          </div>

          {!library && <ExploreRow />}

          {/* Your reading: what to read next, study groups (Advanced), Suggestions */}
          <section aria-labelledby="home-yours" className="mt-8 md:mt-10" style={tone(TONES.yours)}>
            <SectionHead id="home-yours" title={t(simple ? "home.yourReading" : "home.yourStudy")} note={t("home.yoursNote")} />
            {/* dense: a single tile moves up into a hole left before a wide one, so no gaps show (hub 64e1ba05) */}
            <div className="mt-3 grid grid-flow-row-dense grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {library ? (
                <div className={tileCls}>
                  <TileHead icon={<CalendarIcon width={18} height={18} />} title={t("home.readNext")} />
                  <span className="text-sm text-muted">{last && lastEntry ? t("home.booksLike", { book: lastEntry.name.split(" · ")[0] }) : t("home.favourites")}</span>
                  <ul className="text-sm">
                    {next.map((b) => (
                      <li key={b.work}>
                        <Link href={readHref({ work: b.work, book: b.book, chapter: 1 }, DEFAULT_VERSIONS[b.work])} className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">
                          {b.name.split(" · ")[0]}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className={tileCls}>
                  <TileHead icon={<CalendarIcon width={18} height={18} />} title={t(simple ? "home.readNext" : "home.studyNext")} />
                  {nextChapter && lastEntry && (
                    <Link href={readHref(nextChapter, versions(nextChapter))} className="inline-flex min-h-11 items-center self-start text-sm font-medium text-accent hover:underline">
                      {t("home.nextUp", { place: chapterTitle(names.item(lastEntry), nextChapter.chapter) })} →
                    </Link>
                  )}
                  <button type="button" onClick={() => openPanel("plans")} className="min-h-11 self-start text-left text-sm font-medium text-accent hover:underline">
                    {t("home.pickPlan")} →
                  </button>
                </div>
              )}
              {/* (Advanced only: Simple mode has no study groups, src/lib/mode.ts) */}
              <div className="adv-only contents">
                <GroupsTile />
              </div>
              {/* (.hm-suggest: in Simple, with no groups tile, it fills the row beside What to read next; globals.css) */}
              <SuggestionsTile className="hm-tile hm-suggest sm:col-span-2 xl:col-span-1" />
            </div>
          </section>

          {/* Go deeper: Articles, the Study lab and Themes (Verses Across; Library Across keeps Themes in More) */}
          {!library && <GoDeeper />}

          {/* More: the rest of the ways in, as short rows */}
          <section aria-labelledby="home-more" className="mt-8 md:mt-10" style={tone(TONES.more)}>
            <SectionHead id="home-more" title={t("home.more")} note={t(library ? "home.moreNote.library" : "home.moreNote")} />
            <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {/* (Dec 29) "New here? Start here": which version, where to begin, how to keep going (src/app/start) */}
              {!library && (
                <Row icon={<BookIcon width={16} height={16} />} title={t("home.start")} href={START_PATH}>
                  {t("home.startLine")}
                </Row>
              )}
              <Row icon={<LibraryIcon width={16} height={16} />} title={DIRECTORY_NAME} href={DIRECTORY_PATH}>
                {library ? t("home.everyBook", { site: SITE_NAME }) : t("home.everyTradition")}
              </Row>
              {library && (
                <Row icon={<SparkIcon width={16} height={16} />} title={t("home.themes")} href="/themes#library">
                  {t("home.themesLine")}
                </Row>
              )}
              {!library && (
                <Row icon={<BookIcon width={16} height={16} />} title={t("home.history")} href="/bible-history">
                  {t("home.historyLine")}
                </Row>
              )}
              {!library && (
                <Row icon={<ColumnsIcon width={16} height={16} />} title={t("home.differ")} href="/differences">
                  {t("home.differLine")}
                </Row>
              )}
              <SisterCard />
            </ul>
          </section>
          <SocialRow className="mt-8" />
          {/* About and Send feedback: always the last thing on Home, in a quiet footer of their own (my brother, hub
              44c5dfa9), in both modes and on both sites */}
          <footer aria-label={t("home.footer", { site: SITE_NAME })} className="mt-6 border-t border-line pt-3">
            <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-sm">
              <li>
                <Link href="/about" data-hm-target="" className={FOOT}>
                  <StarIcon width={15} height={15} aria-hidden />
                  {t("home.about", { site: SITE_NAME })}
                </Link>
              </li>
              {/* what anyone may take to build their own (src/app/reuse; the owner, Dec 30) */}
              <li>
                <Link href="/reuse" prefetch={false} data-hm-target="" className={FOOT}>
                  <BookIcon width={15} height={15} aria-hidden />
                  {t("home.reuse")}
                </Link>
              </li>
              {/* every language we carry, each with its own page (src/app/languages; the owner, Dec 30) */}
              <li>
                <Link href="/languages" prefetch={false} data-hm-target="" className={FOOT}>
                  <LanguagesIcon width={15} height={15} aria-hidden />
                  {t("home.languages")}
                </Link>
              </li>
              <li>
                <button type="button" onClick={() => openFeedback()} data-hm-target="" className={FOOT}>
                  <MailIcon width={15} height={15} aria-hidden />
                  {t("set.feedback")}
                </button>
              </li>
            </ul>
          </footer>
        </div>
      </div>
    </div>
  );
}

/* ---------- the makeover's parts ---------- */

/**
 * Each section's colour (its dot, its fine rule, its tiles' stripe): mid tones that read on light and dark paper and
 * beside every palette's accent, Home's own set (the Study lab's gold and violet, with a rose and a teal). Decoration
 * only; text stays in the page's ink.
 */
const TONES = { explore: "#4fa39a", yours: "#e0a548", deeper: "#b48ad6", more: "#e07a6b" } as const;
const tone = (c: string) => ({ "--g": c }) as CSSProperties;

/** A section's head: a dot and a fine rule in its colour, the name, and (from 640px) a short note. */
function SectionHead({ id, title, note }: { id: string; title: string; note?: string }) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <span aria-hidden className="hm-dot block h-2.5 w-2.5 shrink-0 rounded-full" />
        <h2 id={id} className="min-w-0 font-serif text-xl font-semibold leading-tight text-ink md:text-2xl">
          {title}
        </h2>
        <span aria-hidden className="hm-rule h-px min-w-0 flex-1" />
      </div>
      {note && <p className="mt-1 hidden text-sm text-muted sm:block">{note}</p>}
    </div>
  );
}

function TileHead({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <span className="flex items-center gap-2 font-serif text-lg font-semibold text-ink">
      <span className="hm-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">{icon}</span>
      {title}
    </span>
  );
}

/** One of More's rows: an icon in the section's colour, a name and one short line; a link or a button. */
/** The footer's two links: quiet, 44px tall. */
const FOOT = "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-muted underline-offset-2 outline-none hover:text-ink hover:underline focus-visible:ring-2 focus-visible:ring-accent";

function Row({ icon, title, children, href, onClick }: { icon: ReactNode; title: string; children: ReactNode; href?: string; onClick?: () => void }) {
  const cls = "hm-row flex min-h-11 w-full items-start gap-3 rounded-xl bg-panel px-3 py-2.5 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none";
  const inner = (
    <>
      <span className="hm-icon mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg">{icon}</span>
      <span className="min-w-0">
        <span className="block font-semibold leading-snug text-ink">{title}</span>
        <span className="block text-sm leading-snug text-muted">{children}</span>
      </span>
    </>
  );
  return (
    <li className="flex">
      {href ? (
        <Link href={href} data-hm-target="" className={cls}>
          {inner}
        </Link>
      ) : (
        <button type="button" onClick={onClick} data-hm-target="" className={cls}>
          {inner}
        </button>
      )}
    </li>
  );
}

/**
 * "Go deeper" (my brother, hub af30dc19: one strip "instead of separate scattered links"): the three study sections, each
 * with its own painting (already on the site), one plain line and its link. Three across from 640px; on a phone a
 * short row each, the painting beside the words. The whole card is the link; hovering it lifts the shadow and eases
 * the painting in (still with reduced motion).
 */
// (`k`: the card's words in the interface language, i18n/strings/home.ts home.deep.<k>.*, the same English as here)
export const GO_DEEPER: { href: string; title: string; line: string; img: string; c: string; k: "articles" | "lab" | "themes" }[] = [
  { href: "/articles", title: "Articles", line: "Essays and research on the scriptures, with new ones often.", img: "/article-img/dove-and-raven/dove-with-olive-leaf.webp", c: "#e07a6b", k: "articles" },
  { href: "/study-lab", title: "Study lab", line: "Maps, word journeys, echoes and short guided courses.", img: "/lab-img/tools/study-paths.webp", c: "#e0a548", k: "lab" },
  // (Themes' own painting: src/lib/themes-browse.ts THEMES_PAINTING)
  { href: "/themes", title: "Themes", line: "Big themes, with the passages that speak to them.", img: "/lab-img/trees/more.webp", c: "#b48ad6", k: "themes" },
];

function GoDeeper() {
  const t = useT();
  return (
    <section aria-labelledby="home-deeper" className="mt-8 md:mt-10" style={tone(TONES.deeper)}>
      <SectionHead id="home-deeper" title={t("home.deeper")} note={t("home.deeperNote")} />
      <ul className="mt-3 grid grid-cols-1 gap-3 sm:mt-4 sm:grid-cols-3 sm:gap-5 xl:gap-8">
        {GO_DEEPER.map((d) => (
          <li key={d.href} className="hm-deep group relative grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-4 sm:block" style={tone(d.c)}>
            {/* (the shadow on a box of its own: .lab-clip's mask would clip it) */}
            <span className="block rounded-2xl shadow-sm transition-shadow duration-300 group-hover:shadow-lg group-focus-within:shadow-lg motion-reduce:transition-none">
              <span className="lab-clip hm-deep-art relative block aspect-[4/3] overflow-hidden rounded-2xl bg-raised sm:aspect-[16/9]">
                {/* eslint-disable-next-line @next/next/no-img-element -- our own painting, already a small webp at its one size */}
                <img src={d.img} alt="" width={1216} height={832} loading="lazy" decoding="async" className="lab-zoom absolute inset-0 h-full w-full object-cover" />
              </span>
            </span>
            <div className="min-w-0 sm:pt-3">
              <h3 className="font-serif text-xl font-semibold leading-snug text-ink">
                <Link
                  href={d.href}
                  className="outline-none transition-colors after:absolute after:inset-0 after:rounded-2xl after:content-[''] group-hover:text-accent focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-accent motion-reduce:transition-none"
                >
                  {t(`home.deep.${d.k}.title`)}
                  <span aria-hidden>&nbsp;→</span>
                </Link>
              </h3>
              <p className="mt-1 text-sm leading-snug text-muted">{t(`home.deep.${d.k}.line`)}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

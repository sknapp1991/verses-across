"use client";
/**
 * Names of God (private lab, my brother, Nov 30, hub 5b66eaa8; reworked the same day, hub a930a5bb).
 *
 * One screen on desktop: a sticky left column with the timeline (the Bible's book order with approximate years beside
 * it, the Qur'an's suras, or the scriptures by date), and a right column of tabs: Hebrew, Aramaic, Greek, Latin, the
 * YHWH compounds, Messiah and Spirit, the Qur'an, other faiths, a comprehensive view of every name with tradition
 * filters, search and sort, and the KJV capitals, Ex 34:6-7 and questions. Names are compact rows that open in place,
 * with the list and a detail pane side by side below the timeline on desktop (1024px and up). The tab, filters, search and open name
 * live in the URL hash (shareable) and localStorage; old links (#name-yhwh, #islam) still work.
 *
 * Data: src/lib/divine-names.ts (Hebrew, Aramaic, Greek, years) and src/lib/divine-names-world.ts (Latin, Qur'an,
 * other traditions). Loaded only behind the founder gate.
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { COVENANTS_PATH, PRIVATE_LAB_PATH, TEMPLES_PATH, VISIONS_PATH } from "@/lib/private-lab";
import {
  GROUPS,
  ISLAM_INTRO,
  ISLAM_PARALLELS,
  ISLAM_VIEWS,
  KJV_FORMS,
  NAMES,
  PROCLAIMED,
  PROCLAIMED_ECHOES,
  PROCLAIMED_VIEWS,
  QUESTIONS,
  SCRIPTURE_DATES,
  YEARS,
  canonPos,
  parseRef,
  quranPos,
  refHref,
  refLabel,
  type DivineName,
  type Line,
  type Ref,
  type Strong,
  type Tally,
  type View,
} from "@/lib/divine-names";
import { QURAN_INTRO_NOTE, TRADS, VERSION_LABEL, WORLD, type Trad, type WorldName } from "@/lib/divine-names-world";

const hebrewFont = { fontFamily: "var(--font-hebrew), 'SBL Hebrew', serif" };
const greekFont = { fontFamily: "var(--font-greek), var(--font-serif)" };
const arabicFont = { fontFamily: "var(--font-arabic), 'Noto Naskh Arabic', serif" };

const PAGE_PATH: Record<"covenants" | "visions" | "temples", string> = {
  covenants: COVENANTS_PATH,
  visions: VISIONS_PATH,
  temples: TEMPLES_PATH,
};

/* ---------------- tabs and items ---------------- */

type TabId = "hebrew" | "aramaic" | "greek" | "latin" | "compound" | "messiah" | "quran" | "other" | "all" | "kjv" | "proclaimed" | "questions";
type SortId = "curated" | "first" | "freq" | "az";
type Mode = "bible" | "quran" | "dates";

const TABS: { id: TabId; label: string }[] = [
  { id: "hebrew", label: "Hebrew" },
  { id: "aramaic", label: "Aramaic" },
  { id: "greek", label: "Greek" },
  { id: "latin", label: "Latin" },
  { id: "compound", label: "YHWH compounds" },
  { id: "messiah", label: "Messiah & Spirit" },
  { id: "quran", label: "Qur’an" },
  { id: "other", label: "Other faiths" },
  { id: "all", label: "Comprehensive" },
  { id: "kjv", label: "KJV capitals" },
  { id: "proclaimed", label: "Ex 34:6-7" },
  { id: "questions", label: "Questions" },
];
const LIST_TABS: TabId[] = ["hebrew", "aramaic", "greek", "latin", "compound", "messiah", "quran", "other", "all"];
const isTab = (s: string): s is TabId => TABS.some((t) => t.id === s);

const SORTS: { id: SortId; label: string }[] = [
  { id: "curated", label: "Curated order" },
  { id: "first", label: "First appearance" },
  { id: "freq", label: "Frequency" },
  { id: "az", label: "A-Z" },
];

const TAB_INTRO: Partial<Record<TabId, string>> = {
  latin:
    "The Latin of the Vulgate (Jerome, c. 390-405 CE; the Clementine edition on this site), the Bible of the Western church for a thousand years. Quotes are from the site's Vulgate; counts are of the 66 books.",
  quran: "The Qur’an's names of God, in Arabic, with Pickthall's English quoted exactly. Parallels with the Bible are noted where they exist, side by side and not ranked.",
  other:
    "Brief, attributed entries for the other traditions whose scriptures are on this site. Not all of them speak of a personal God: the Tao is a Way, and Brahman in the Upanishads is the Absolute.",
  all: "Every name on this page in one list. Choose the traditions to include, search, and sort.",
};

type Item = {
  id: string;
  tab: TabId;
  trads: Trad[];
  name: string;
  script: string;
  lang: string;
  translit: string;
  short: string;
  first: Ref;
  tally?: Tally;
  /** Curated order (position in the data). */
  idx: number;
  /** First-appearance order: Bible 0-66, then the Qur'an 100-214, then the other scriptures. */
  order: number;
  hay: string;
  bible?: DivineName;
  world?: WorldName;
};

function tradsOf(n: DivineName): Trad[] {
  const p = canonPos(n.first.ref);
  const t: Trad[] = [];
  if (p !== null && p < 39) t.push("hb");
  if (n.group === "greek" || n.group === "messiah" || n.group === "spirit" || (p !== null && p >= 39)) t.push("nt");
  return t;
}

/** The approximate date of the scripture a reference is in (SCRIPTURE_DATES), for ordering the other faiths' names. */
function textDate(ref: Ref) {
  const work = parseRef(ref)?.work;
  return SCRIPTURE_DATES.find((d) => work && d.works?.includes(work))?.at ?? 3000;
}

const ITEMS: Item[] = [
  ...NAMES.map((n, i) => ({
    id: n.id,
    tab: (n.group === "spirit" ? "messiah" : n.group) as TabId,
    trads: tradsOf(n),
    name: n.name,
    script: n.script,
    lang: n.lang,
    translit: n.translit,
    short: n.short,
    first: n.first.ref,
    tally: n.tally,
    idx: i,
    order: canonPos(n.first.ref) ?? 99,
    hay: `${n.name} ${n.translit} ${n.short} ${n.means} ${n.script}`.toLowerCase(),
    bible: n,
  })),
  ...WORLD.map((w, i) => ({
    id: w.id,
    tab: w.tab as TabId,
    trads: [w.trad],
    name: w.name,
    script: w.script,
    lang: w.lang,
    translit: w.translit,
    short: w.short,
    first: w.first.ref,
    tally: w.tally,
    idx: 1000 + i,
    order: w.tab === "quran" ? 100 + (quranPos(w.first.ref) ?? 0) : w.tab === "latin" ? (canonPos(w.first.ref) ?? 99) + 0.001 : 300 + textDate(w.first.ref) / 10000 + i / 1e6,
    hay: `${w.name} ${w.translit} ${w.short} ${w.means} ${w.script}`.toLowerCase(),
    world: w,
  })),
];
const BY_ID = new Map(ITEMS.map((x) => [x.id, x]));

/** Entries that point at a name (Latin and Qur'an cards list their Hebrew and Greek cousins); shown on both ends. */
const BACKLINKS = new Map<string, string[]>();
for (const w of WORLD)
  for (const l of w.links ?? []) {
    const a = BACKLINKS.get(l) ?? [];
    a.push(w.id);
    BACKLINKS.set(l, a);
  }

function sortItems(list: Item[], sort: SortId) {
  const a = list.slice();
  if (sort === "curated") a.sort((x, y) => x.idx - y.idx);
  else if (sort === "first") a.sort((x, y) => x.order - y.order || x.idx - y.idx);
  else if (sort === "freq") {
    // Real name counts first, then names counted only as a common word, then the uncounted.
    const band = (x: Item) => (!x.tally ? 2 : x.tally.word ? 1 : 0);
    a.sort((x, y) => band(x) - band(y) || (y.tally?.n ?? 0) - (x.tally?.n ?? 0) || x.idx - y.idx);
  }
  else {
    const key = (x: Item) => x.name.replace(/^(al-|the )/i, "");
    a.sort((x, y) => key(x).localeCompare(key(y), "en", { sensitivity: "base" }));
  }
  return a;
}

/* ---------------- the URL hash and saved choices ---------------- */

type Prefs = { tab: TabId; trads: Trad[]; q: string; sort: SortId };
const ALL_TRADS = TRADS.map((t) => t.id);
const DEFAULT_PREFS: Prefs = { tab: "hebrew", trads: ALL_TRADS, q: "", sort: "curated" };
const STORE_KEY = "lab-names-v2";
const LEGACY: Record<string, TabId> = { islam: "quran", spirit: "messiah", timeline: "hebrew", more: "questions" };

/** The hash, read defensively: a malformed one (a stray "%") is ignored, never thrown. */
function readHash(): (Partial<Prefs> & { open?: string }) | null {
  try {
    const raw = location.hash.slice(1);
    if (!raw) return null;
    if (raw.indexOf("name-") === 0) return { open: raw.slice(5) };
    if (isTab(raw)) return { tab: raw };
    if (LEGACY[raw]) return { tab: LEGACY[raw] };
    const p = new URLSearchParams(raw);
    const out: Partial<Prefs> & { open?: string } = {};
    const tab = p.get("tab");
    if (tab && isTab(tab)) out.tab = tab;
    const t = p.get("t");
    if (t !== null) out.trads = t.split(",").filter((x): x is Trad => (ALL_TRADS as string[]).includes(x));
    const q = p.get("q");
    if (q) out.q = q;
    const s = p.get("s");
    if (s && SORTS.some((x) => x.id === s)) out.sort = s as SortId;
    const open = p.get("open");
    if (open) out.open = open;
    return out;
  } catch {
    return null;
  }
}

function readStore(): Partial<Prefs> {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const v = raw ? (JSON.parse(raw) as Partial<Prefs>) : {};
    return {
      tab: v.tab && isTab(v.tab) ? v.tab : undefined,
      trads: Array.isArray(v.trads) ? v.trads.filter((x) => (ALL_TRADS as string[]).includes(x)) : undefined,
      q: typeof v.q === "string" ? v.q : undefined,
      sort: v.sort && SORTS.some((x) => x.id === v.sort) ? v.sort : undefined,
    };
  } catch {
    return {};
  }
}

/** What to show, from the hash (a shared link wins) or else this browser's saved choices. Called from effects only. */
function loadState(withStore: boolean): { prefs: Prefs; open?: string } {
  const hash = readHash();
  const stored = withStore ? readStore() : {};
  const pick = <K extends keyof Prefs>(k: K): Prefs[K] => (hash?.[k] ?? stored[k] ?? DEFAULT_PREFS[k]) as Prefs[K];
  const prefs: Prefs = { tab: pick("tab"), trads: pick("trads"), q: hash ? (hash.q ?? "") : pick("q"), sort: pick("sort") };
  const open = hash?.open && BY_ID.has(hash.open) ? hash.open : undefined;
  // An old-style #name-x link: show the tab that holds it, unless the hash chose the comprehensive view and the
  // name is in the traditions it shows.
  if (open) {
    const it = BY_ID.get(open)!;
    if (hash?.tab !== "all" || !it.trads.some((t) => prefs.trads.includes(t))) prefs.tab = it.tab;
  }
  return { prefs, open };
}

function useMedia(query: string) {
  return useSyncExternalStore(
    (on) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", on);
      return () => m.removeEventListener("change", on);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/* ---------------- small pieces ---------------- */

function RefLink({ r, versions }: { r: Ref; versions?: string[] }) {
  return (
    <Link href={refHref(r, versions)} className="whitespace-nowrap text-accent hover:underline">
      {refLabel(r)}
    </Link>
  );
}

function Refs({ refs }: { refs?: Ref[] }) {
  if (!refs?.length) return null;
  return (
    <span className="text-sm">
      {" "}
      (
      {refs.map((r, i) => (
        <span key={r}>
          {i > 0 && "; "}
          <RefLink r={r} />
        </span>
      ))}
      )
    </span>
  );
}

const LineText = ({ l }: { l: Line }) => (
  <>
    {l.t}
    <Refs refs={l.refs} />
  </>
);

function StrongLink({ s }: { s: Strong }) {
  return (
    <Link href={`/word-journeys?w=${s.n}`} className="whitespace-nowrap text-accent hover:underline">
      Strong&rsquo;s {s.n}
    </Link>
  );
}

/** A name in its own script: Hebrew and Aramaic right to left, Greek, Arabic, and the rest. */
function Script({ text, lang, className = "" }: { text: string; lang: string; className?: string }) {
  return (
    <span className={className}>
      {text.split(" · ").map((part, i) => {
        const greek = /[Ͱ-Ͽἀ-῿]/.test(part);
        const hebrew = /[֐-׿]/.test(part);
        const arabic = /[؀-ۿ]/.test(part);
        const style = greek ? greekFont : hebrew ? hebrewFont : arabic ? arabicFont : undefined;
        const l = greek ? "grc" : hebrew ? (lang === "arc" ? "arc" : "he") : arabic ? "ar" : lang === "ae" ? undefined : lang;
        return (
          <span key={part}>
            {i > 0 && " · "}
            <bdi style={style} lang={l} dir={hebrew || arabic ? "rtl" : "ltr"} className={!style && (lang === "la" || lang === "ae") ? "font-serif" : undefined}>
              {part}
            </bdi>
          </span>
        );
      })}
    </span>
  );
}

/** One verse (or a short range) from the site's own Bible files, shown exactly as written. */
const bookCache = new Map<string, Promise<Record<string, { verses: { v: string; t: string }[] }> | null>>();
function verseText(ref: Ref, version: string): Promise<string | null> {
  const p = parseRef(ref);
  if (!p || p.work !== "bible" || !p.verse) return Promise.resolve(null);
  const key = `${version}/${p.book}`;
  if (!bookCache.has(key))
    bookCache.set(
      key,
      fetch(`/texts/bible/${version}/${p.book}.json`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => (j ? j.chapters : null))
        .catch(() => null),
    );
  const from = p.verse;
  const to = p.endVerse ?? p.verse;
  return bookCache.get(key)!.then((ch) => {
    const vs = ch?.[String(p.chapter)]?.verses.filter((v) => Number(v.v) >= from && Number(v.v) <= to);
    return vs && vs.length ? vs.map((v) => v.t).join(" ") : null;
  });
}

function KeyVerse({ r, version = "kjv", label = "KJV" }: { r: Ref; version?: string; label?: string }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void verseText(r, version).then((t) => live && setText(t));
    return () => {
      live = false;
    };
  }, [r, version]);
  const arabic = version === "vandyck";
  return (
    <blockquote className="rounded-xl border-l-4 border-accent bg-raised px-3 py-2">
      <p className={arabic ? "text-right text-lg text-ink" : "font-serif text-ink"} lang={arabic ? "ar" : undefined} dir={arabic ? "rtl" : undefined}>
        {text ?? "…"}
      </p>
      <p className="mt-1 text-sm">
        <RefLink r={r} /> <span className="text-faint">{label}</span>
      </p>
    </blockquote>
  );
}

const QUOTE_LANG: Record<string, string> = { "ggs-gurmukhi": "pa", sanskrit: "sa", "ttc-zh": "zh", vulgate: "la" };

/** A quote stored in the data (checked against the texts on disk). */
function Quote({ r, t, v }: { r: Ref; t: string; v: string }) {
  const lang = QUOTE_LANG[v] ?? "en";
  return (
    <blockquote className="rounded-xl border-l-4 border-accent bg-raised px-3 py-2">
      <p className="font-serif text-ink" lang={lang}>
        {t}
      </p>
      <p className="mt-1 text-sm">
        <RefLink r={r} versions={v === "vulgate" ? ["vulgate", "kjv"] : undefined} /> <span className="text-faint">{VERSION_LABEL[v] ?? v}</span>
      </p>
    </blockquote>
  );
}

function Views({ title, views }: { title: string; views?: View[] }) {
  if (!views?.length) return null;
  return (
    <div className="space-y-1">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">{title}</h4>
      <ul className="space-y-1.5">
        {views.map((v) => (
          <li key={v.who + v.t.slice(0, 20)} className="text-sm text-muted">
            <span className="font-semibold text-ink">{v.who}:</span> {v.t}
            <Refs refs={v.refs} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`space-y-1 ${wide ? "sm:col-span-2" : ""}`}>
      <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">{label}</h4>
      <div className="text-sm text-ink">{children}</div>
    </div>
  );
}

const fmt = (n: number) => n.toLocaleString("en-US");

/** Chips to the same name or idea elsewhere on the page. */
function SeeAlso({ ids, onJump }: { ids: string[]; onJump: (id: string) => void }) {
  const list = ids.map((id) => BY_ID.get(id)).filter((x): x is Item => !!x);
  if (!list.length) return null;
  return (
    <Field label="Elsewhere on this page" wide>
      <p className="flex flex-wrap gap-1.5">
        {list.map((x) => (
          <button key={x.id} type="button" onClick={() => onJump(x.id)} className="rounded-full border border-line bg-panel px-2.5 py-0.5 text-xs text-accent hover:bg-raised">
            {x.name} <span className="text-faint">· {TABS.find((t) => t.id === x.tab)?.label}</span>
          </button>
        ))}
      </p>
    </Field>
  );
}

/* ---------------- a name's details ---------------- */

function BibleDetail({ n, onJump }: { n: DivineName; onJump: (id: string) => void }) {
  return (
    <div className="space-y-3">
      <KeyVerse r={n.keyVerse} />
      {n.kind && <p className="inline-block rounded-full bg-accent-soft px-2 py-0.5 text-xs text-ink">{n.kind}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Meaning">
          <p>{n.means}</p>
        </Field>
        <Field label="First appears">
          <p>
            <RefLink r={n.first.ref} /> <span className="text-muted">{n.first.note}</span>
          </p>
        </Field>
        <Field label="How often" wide>
          <p className="text-muted">{n.count}</p>
          {n.strongs && (
            <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
              {n.strongs.map((s) => (
                <span key={s.n}>
                  <StrongLink s={s} /> <span className="text-faint">{fmt(s.count)} in the {s.n.charAt(0) === "G" ? "Greek" : "Hebrew"}</span>
                </span>
              ))}
            </p>
          )}
        </Field>
        <Field label="Key verses" wide>
          <ul className="space-y-1">
            {n.verses.map((v) => (
              <li key={v.ref}>
                <RefLink r={v.ref} /> <span className="text-muted">{v.note}</span>
              </li>
            ))}
          </ul>
        </Field>
        {n.notes && (
          <Field label="Notes" wide>
            <ul className="list-disc space-y-1.5 pl-5">
              {n.notes.map((l) => (
                <li key={l.t.slice(0, 40)}>
                  <LineText l={l} />
                </li>
              ))}
            </ul>
          </Field>
        )}
      </div>
      <div className="space-y-3 rounded-xl bg-raised p-3">
        <Views title="In Jewish tradition" views={n.jewish} />
        <Views title="In Christian traditions" views={n.christian} />
        <Views title="Islamic parallels" views={n.islamic} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <SeeAlso ids={BACKLINKS.get(n.id) ?? []} onJump={onJump} />
      </div>
      {n.see && (
        <p className="flex flex-wrap gap-2 text-sm">
          {n.see.map((s) => (
            <Link key={s.label} href={`${PAGE_PATH[s.page]}${s.hash ? `#${s.hash}` : ""}`} className="rounded-full border border-line bg-panel px-3 py-1 text-accent hover:bg-raised">
              {s.label}
            </Link>
          ))}
        </p>
      )}
    </div>
  );
}

function WorldDetail({ w, onJump }: { w: WorldName; onJump: (id: string) => void }) {
  const links = [...(w.links ?? []), ...(BACKLINKS.get(w.id) ?? [])].filter((x, i, a) => a.indexOf(x) === i);
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {w.quotes.map((q) => (
          <Quote key={q.ref + q.v + q.t.slice(0, 12)} r={q.ref} t={q.t} v={q.v} />
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Meaning">
          <p>{w.means}</p>
        </Field>
        <Field label="First appears">
          <p>
            <RefLink r={w.first.ref} versions={w.tab === "latin" ? ["vulgate", "kjv"] : undefined} /> <span className="text-muted">{w.first.note}</span>
          </p>
        </Field>
        {w.count && (
          <Field label="How often" wide>
            <p className="text-muted">{w.count}</p>
          </Field>
        )}
        {w.parallels && (
          <Field label={w.tab === "latin" ? "Behind it" : w.tab === "quran" ? "In the Bible" : "Compare"} wide>
            <ul className="space-y-1">
              {w.parallels.map((l) => (
                <li key={l.t.slice(0, 40)} className="text-muted">
                  <LineText l={l} />
                </li>
              ))}
            </ul>
          </Field>
        )}
        {w.notes && (
          <Field label="Notes" wide>
            <ul className="list-disc space-y-1.5 pl-5">
              {w.notes.map((l) => (
                <li key={l.t.slice(0, 40)}>
                  <LineText l={l} />
                </li>
              ))}
            </ul>
          </Field>
        )}
        {w.views && (
          <div className="rounded-xl bg-raised p-3 sm:col-span-2">
            <Views title="In practice" views={w.views} />
          </div>
        )}
        <SeeAlso ids={links} onJump={onJump} />
      </div>
    </div>
  );
}

function Detail({ item, onJump }: { item: Item; onJump: (id: string) => void }) {
  return item.bible ? <BibleDetail n={item.bible} onJump={onJump} /> : <WorldDetail w={item.world!} onJump={onJump} />;
}

/* ---------------- a row ---------------- */

function Row({ item, open, selected, showTrad, onToggle, children }: { item: Item; open: boolean; selected: boolean; showTrad: boolean; onToggle: () => void; children?: ReactNode }) {
  const trad = showTrad ? item.trads.map((id) => TRADS.find((t) => t.id === id)?.short).join(" · ") : "";
  return (
    <article id={`name-${item.id}`} className={`scroll-mt-16 lg:scroll-mt-2 border-b border-line ${selected ? "bg-accent-soft" : ""}`}>
      <button type="button" onClick={onToggle} aria-expanded={open || selected} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-raised">
        <Script text={item.script} lang={item.lang} className="w-20 shrink-0 truncate text-center text-lg leading-tight text-ink sm:w-28" />
        <span className="min-w-0 flex-1">
          <span className="block truncate">
            <span className="font-semibold text-ink">{item.name}</span>
            <span className="ml-2 hidden text-xs text-faint sm:inline">{item.translit}</span>
          </span>
          <span className="block truncate text-sm text-muted">{item.short}</span>
          <span className="block truncate text-xs text-faint md:hidden">
            {refLabel(item.first)}
            {item.tally ? ` · ${fmt(item.tally.n)}× ${item.tally.of}` : ""}
            {trad ? ` · ${trad}` : ""}
          </span>
        </span>
        <span className="hidden shrink-0 text-right text-xs leading-tight md:block">
          <span className="block whitespace-nowrap text-muted">{refLabel(item.first)}</span>
          {item.tally && (
            <span className="block max-w-[10rem] truncate whitespace-nowrap text-faint" title={`${fmt(item.tally.n)} ${item.tally.of}`}>
              {fmt(item.tally.n)}&times; {item.tally.of}
            </span>
          )}
          {trad && <span className="block whitespace-nowrap text-accent">{trad}</span>}
        </span>
        <span className="shrink-0 text-accent" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {children && <div className="border-t border-line px-3 py-3">{children}</div>}
    </article>
  );
}

/* ---------------- the timeline column ---------------- */

/*
 * The tracks are drawn at the column's real size in CSS pixels (a ResizeObserver measures the column), so text stays
 * at page size: names 15px, book divisions and years 13px, date notes 12px. Names sit beside their dots, nudged down
 * only as far as needed so none overlap; each row is a 32px hit area. The line from a year to its book is drawn only
 * while that year is hovered, focused or tapped, so the track does not fill with crossing lines.
 */

const DIVISIONS: [number, string][] = [
  [0, "Law"],
  [5, "History"],
  [17, "Poetry"],
  [22, "Prophets"],
  [39, "Gospels"],
  [43, "Acts"],
  [44, "Letters"],
  [65, "Revelation"],
];

const shortName = (s: string) => s.replace(/ \(.*\)$/, "").replace(/,.*$/, "").replace(/;.*$/, "");

type Mark = { id: string; label: string; ref: string; pos: number; hollow?: boolean };

const ROW = 32;
const PAD = 22;
const NAME_PX = 15;
const SMALL_PX = 13;
const NOTE_PX = 12;

/** Push labels down just enough that none overlap; dots stay at their true place. */
function spread(ys: number[], gap: number) {
  const out = ys.slice();
  for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i], out[i - 1] + gap);
  return out;
}

/** Cut a label to fit `px` of width at `size` px (an average glyph is about 0.56em). */
function fit(text: string, px: number, size: number) {
  const n = Math.max(4, Math.floor(px / (size * 0.56)));
  return text.length > n ? `${text.slice(0, n - 1)}…` : text;
}

/** The column's width, and on desktop the height left in the column below the track's top. */
function useTrackBox(columnRef: React.RefObject<HTMLElement | null>) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const col = columnRef.current;
      const w = el.clientWidth;
      let h = 0;
      if (col && window.matchMedia("(min-width: 1024px)").matches) {
        const top = el.getBoundingClientRect().top - col.getBoundingClientRect().top + col.scrollTop;
        h = Math.max(0, col.clientHeight - top - 12);
      }
      setBox((b) => (b.w === w && b.h === h ? b : { w, h }));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (columnRef.current) ro.observe(columnRef.current);
    return () => ro.disconnect();
  }, [columnRef]);
  return { ref, ...box };
}

function NameMarks({ marks, axisX, width, yOf, selected, onPick }: { marks: Mark[]; axisX: number; width: number; yOf: (p: number) => number; selected: string | null; onPick: (id: string) => void }) {
  const sorted = marks.slice().sort((a, b) => a.pos - b.pos);
  const ys = sorted.map((m) => yOf(m.pos));
  const ly = spread(ys, ROW);
  const labelX = axisX + 18;
  return (
    <>
      {sorted.map((m, i) => {
        const on = m.id === selected;
        return (
          <g
            key={m.id}
            id={`tl-${m.id}`}
            role="button"
            tabIndex={0}
            aria-label={`${m.label}, first in ${refLabel(m.ref)}: open`}
            aria-current={on ? "true" : undefined}
            className="group cursor-pointer outline-none"
            onClick={() => onPick(m.id)}
            onKeyDown={(ev) => {
              if (ev.key === "Enter" || ev.key === " ") {
                ev.preventDefault();
                onPick(m.id);
              }
            }}
          >
            <title>{`${m.label}, first in ${refLabel(m.ref)}`}</title>
            <rect x={axisX - 12} y={ly[i] - ROW / 2} width={width - axisX + 12} height={ROW} rx={6} className={on ? "fill-accent-soft" : "fill-transparent group-hover:fill-raised group-focus:fill-raised"} />
            {Math.abs(ly[i] - ys[i]) > 1 && <path d={`M ${axisX} ${ys[i]} L ${labelX - 4} ${ly[i]}`} className="fill-none stroke-muted" strokeWidth={1.2} />}
            {on && <circle cx={axisX} cy={ys[i]} r={10} className="fill-none stroke-accent" strokeWidth={2} />}
            <circle cx={axisX} cy={ys[i]} r={on ? 7 : 5.5} className={m.hollow && !on ? "fill-paper stroke-accent" : "fill-accent stroke-accent"} strokeWidth={2} />
            <text x={labelX} y={ly[i] + NAME_PX * 0.35} className={on ? "fill-accent" : "fill-ink"} style={{ fontSize: NAME_PX, fontWeight: on ? 700 : 500 }}>
              {fit(m.label, width - labelX - 6, NAME_PX)}
            </text>
          </g>
        );
      })}
    </>
  );
}

function BibleTrack({ marks, years, selected, onPick, width, avail }: { marks: Mark[]; years: boolean; selected: string | null; onPick: (id: string) => void; width: number; avail: number }) {
  const [yearOn, setYearOn] = useState<string | null>(null);
  const YEAR_X = 10;
  const yearW = years ? Math.min(170, Math.max(140, width * 0.34)) : 0;
  const BOOK_X = yearW + 92;
  const len = Math.max(marks.length * ROW, avail - 2 * PAD, 520);
  const yOf = (pos: number) => PAD + (pos / 66) * len;
  const lastLabel = spread(
    marks.map((m) => yOf(m.pos)).sort((a, b) => a - b),
    ROW,
  ).pop();
  // Years: the beginning at the top, then 2100 BCE to 100 CE on a straight scale.
  const Y0 = -2100;
  const Y1 = 100;
  const yearY = (yr: number) => PAD + 40 + ((yr - Y0) / (Y1 - Y0)) * (len - 40);
  const ym = YEARS.map((m) => ({ m, y: m.from === null ? PAD : yearY(m.from), by: yOf(canonPos(m.ref) ?? 0) }));
  const yl = spread(
    ym.map((x) => x.y),
    SMALL_PX + NOTE_PX + 12,
  );
  const height = Math.max(PAD * 2 + len, (lastLabel ?? 0) + PAD, years ? yl[yl.length - 1] + NOTE_PX + PAD : 0);
  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="block" role="group" aria-label="Where each name first appears, from Genesis to Revelation, with approximate years">
      {DIVISIONS.map(([pos, label], i) => {
        const next = i + 1 < DIVISIONS.length ? DIVISIONS[i + 1][0] : 66;
        return (
          <g key={label}>
            {i % 2 === 0 && <rect x={BOOK_X - 86} y={yOf(pos)} width={width - BOOK_X + 86} height={yOf(next) - yOf(pos)} className="fill-panel" opacity={0.55} />}
            <line x1={BOOK_X - 86} y1={yOf(pos)} x2={width} y2={yOf(pos)} className="stroke-line" strokeWidth={1} />
            <text x={BOOK_X - 14} y={yOf(pos) + SMALL_PX + 2} textAnchor="end" className="fill-muted" style={{ fontSize: SMALL_PX, fontWeight: 600 }}>
              {label}
            </text>
          </g>
        );
      })}
      <line x1={BOOK_X} y1={PAD} x2={BOOK_X} y2={PAD + len} className="stroke-line" strokeWidth={4} strokeLinecap="round" />
      {years && (
        <g>
          <line x1={YEAR_X} y1={PAD + 40} x2={YEAR_X} y2={PAD + len} className="stroke-line" strokeWidth={4} strokeLinecap="round" />
          {ym.map(({ m, y, by }, i) => {
            const on = yearOn === m.id;
            return (
              <g
                key={m.id}
                role="button"
                tabIndex={0}
                aria-label={`${m.label}, ${m.years}: show where it falls in the books`}
                aria-pressed={on}
                className="cursor-pointer outline-none"
                onMouseEnter={() => setYearOn(m.id)}
                onMouseLeave={() => setYearOn((v) => (v === m.id ? null : v))}
                onFocus={() => setYearOn(m.id)}
                onBlur={() => setYearOn((v) => (v === m.id ? null : v))}
                onClick={() => setYearOn((v) => (v === m.id ? null : m.id))}
                onKeyDown={(ev) => {
                  if (ev.key === "Enter" || ev.key === " ") {
                    ev.preventDefault();
                    setYearOn((v) => (v === m.id ? null : m.id));
                  }
                }}
              >
                <title>{`${m.label}, ${m.years}. ${m.note}`}</title>
                <rect x={0} y={yl[i] - SMALL_PX} width={yearW} height={SMALL_PX + NOTE_PX + 10} rx={6} className={on ? "fill-accent-soft" : "fill-transparent"} />
                {m.to !== undefined && m.from !== null && <line x1={YEAR_X} y1={y} x2={YEAR_X} y2={yearY(m.to)} className="stroke-accent" strokeOpacity={0.5} strokeWidth={7} strokeLinecap="round" />}
                {m.alt !== undefined && <circle cx={YEAR_X} cy={yearY(m.alt)} r={5} className="fill-paper stroke-accent" strokeWidth={2} />}
                <circle cx={YEAR_X} cy={y} r={5} className="fill-accent" />
                {Math.abs(yl[i] - SMALL_PX * 0.35 - y) > 2 && <path d={`M ${YEAR_X + 5} ${y} L ${YEAR_X + 14} ${yl[i] - SMALL_PX * 0.35}`} className="fill-none stroke-muted" strokeWidth={1.2} />}
                <text x={YEAR_X + 16} y={yl[i]} className={on ? "fill-accent" : "fill-ink"} style={{ fontSize: SMALL_PX, fontWeight: 700 }}>
                  {fit(m.label, yearW - YEAR_X - 18, SMALL_PX)}
                </text>
                <text x={YEAR_X + 16} y={yl[i] + NOTE_PX + 3} className="fill-muted" style={{ fontSize: NOTE_PX }}>
                  {fit(m.years, yearW - YEAR_X - 18, NOTE_PX)}
                </text>
                {on && (
                  <>
                    <path
                      d={`M ${YEAR_X + 5} ${y} C ${(YEAR_X + BOOK_X) / 2} ${y}, ${(YEAR_X + BOOK_X) / 2} ${by}, ${BOOK_X} ${by}`}
                      className="fill-none stroke-accent"
                      strokeWidth={2.5}
                    />
                    <circle cx={BOOK_X} cy={by} r={7} className="fill-paper stroke-accent" strokeWidth={2.5} />
                  </>
                )}
              </g>
            );
          })}
        </g>
      )}
      <NameMarks marks={marks} axisX={BOOK_X} width={width} yOf={yOf} selected={selected} onPick={onPick} />
    </svg>
  );
}

function QuranTrack({ marks, selected, onPick, width, avail }: { marks: Mark[]; selected: string | null; onPick: (id: string) => void; width: number; avail: number }) {
  const AXIS_X = 74;
  const len = Math.max(marks.length * ROW, avail - 2 * PAD, 520);
  const yOf = (pos: number) => PAD + (pos / 114) * len;
  const last = spread(
    marks.map((m) => yOf(m.pos)).sort((a, b) => a - b),
    ROW,
  ).pop();
  const height = Math.max(PAD * 2 + len, (last ?? 0) + PAD);
  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="block" role="group" aria-label="Where each name first appears in the Qur'an, sura 1 to 114">
      <line x1={AXIS_X} y1={PAD} x2={AXIS_X} y2={PAD + len} className="stroke-line" strokeWidth={4} strokeLinecap="round" />
      {[1, 20, 40, 60, 80, 100, 114].map((s) => (
        <g key={s}>
          <line x1={AXIS_X - 6} y1={yOf(s - 1)} x2={width} y2={yOf(s - 1)} className="stroke-line" strokeWidth={1} />
          <text x={AXIS_X - 12} y={yOf(s - 1) + SMALL_PX * 0.35} textAnchor="end" className="fill-muted" style={{ fontSize: SMALL_PX, fontWeight: 600 }}>
            {s === 1 ? "Sura 1" : s}
          </text>
        </g>
      ))}
      <NameMarks marks={marks} axisX={AXIS_X} width={width} yOf={yOf} selected={selected} onPick={onPick} />
    </svg>
  );
}

function DatesTrack({ onPick, onTab, horizontal }: { onPick: (id: string) => void; onTab: (t: TabId) => void; horizontal?: boolean }) {
  const list = SCRIPTURE_DATES.slice().sort((a, b) => a.at - b.at);
  return (
    <ol className={horizontal ? "flex h-full items-start gap-5 border-t-2 border-line pt-4" : "relative space-y-4 border-l-2 border-line pl-5"}>
      {list.map((d) => {
        const trad = TRADS.find((t) => t.id === d.trad);
        const names = ITEMS.filter((x) => x.tab === "other" && !!d.works?.includes(parseRef(x.first)?.work ?? ""));
        const tab: TabId | null = d.trad === "hb" ? "hebrew" : d.trad === "nt" ? "greek" : d.trad === "islam" ? "quran" : null;
        return (
          <li key={d.title} className={horizontal ? "relative w-60 shrink-0" : "relative"}>
            <span className={`absolute h-3 w-3 rounded-full bg-accent ${horizontal ? "-top-[1.4rem] left-0" : "-left-[1.72rem] top-1.5"}`} aria-hidden />
            <p className="font-semibold text-ink">{d.title}</p>
            <p className="text-sm text-muted">
              {d.years} <span className="text-faint">· {trad?.short}</span>
            </p>
            <p className="mt-1.5 flex flex-wrap gap-1.5">
              {names.map((x) => (
                <button key={x.id} type="button" onClick={() => onPick(x.id)} className="rounded-full border border-line bg-panel px-3 py-1 text-sm text-accent hover:bg-raised">
                  {shortName(x.name)}
                </button>
              ))}
              {tab && (
                <button type="button" onClick={() => onTab(tab)} className="rounded-full border border-line bg-panel px-3 py-1 text-sm text-accent hover:bg-raised">
                  Open the {TABS.find((t) => t.id === tab)?.label} tab
                </button>
              )}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

function TimelinePanel({
  columnRef,
  mode,
  setMode,
  years,
  setYears,
  bibleMarks,
  quranMarks,
  selected,
  onPick,
  onTab,
}: {
  columnRef: React.RefObject<HTMLElement | null>;
  mode: Mode;
  setMode: (m: Mode) => void;
  years: boolean;
  setYears: (y: boolean) => void;
  bibleMarks: Mark[];
  quranMarks: Mark[];
  selected: string | null;
  onPick: (id: string) => void;
  onTab: (t: TabId) => void;
}) {
  const { ref, w, h } = useTrackBox(columnRef);
  const modes: [Mode, string][] = [
    ["bible", "Bible"],
    ["quran", "Qur’an"],
    ["dates", "Dates"],
  ];

  // Keep the selected name in view inside the column (desktop, where the column scrolls on its own).
  useEffect(() => {
    if (!selected || !window.matchMedia("(min-width: 1024px)").matches) return;
    const raf = requestAnimationFrame(() => document.getElementById(`tl-${selected}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    return () => cancelAnimationFrame(raf);
  }, [selected, mode, w]);

  return (
    <div className="space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Timeline" className="inline-flex overflow-hidden rounded-full border border-line text-sm">
          {modes.map(([m, label]) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={`px-3.5 py-1 ${mode === m ? "bg-accent text-accent-ink" : "bg-raised text-ink hover:bg-panel"}`}>
              {label}
            </button>
          ))}
        </div>
        {mode === "bible" && (
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={years} onChange={(e) => setYears(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
            Years
          </label>
        )}
      </div>
      {mode === "bible" && (
        <p className="text-sm text-muted">
          {years ? "Left: approximate years. Hover or tap one to see where it falls in the books, which are in canon order, not the order things happened. " : ""}
          Each dot is where a name first appears{bibleMarks.some((m) => m.hollow) ? " (hollow: YHWH compounds)" : ""}. Tap a name to open it.
        </p>
      )}
      {mode === "quran" && (
        <p className="text-sm text-muted">
          The suras in the Qur&rsquo;an&rsquo;s order, roughly longest to shortest, not the order in which they were revealed (610-632 CE in Muslim tradition). Tap a name to open it.
        </p>
      )}
      {mode === "dates" && <p className="text-sm text-muted">The scriptures on this page by approximate date of writing or compiling. Many dates are debated; the ranges are hedged.</p>}
      <div ref={ref}>
        {w > 0 && mode === "bible" && <BibleTrack marks={bibleMarks} years={years} selected={selected} onPick={onPick} width={w} avail={h} />}
        {w > 0 && mode === "quran" && <QuranTrack marks={quranMarks} selected={selected} onPick={onPick} width={w} avail={h} />}
        {mode === "dates" && <DatesTrack onPick={onPick} onTab={onTab} />}
      </div>
      {mode === "bible" && years && (
        <details className="text-sm text-muted">
          <summary className="cursor-pointer text-accent">About the years</summary>
          <ul className="mt-1 space-y-1">
            {YEARS.map((m) => (
              <li key={m.id}>
                <span className="font-semibold text-ink">{m.label}</span> ({m.years}): {m.note} <RefLink r={m.ref} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

/* ---------------- the horizontal timeline row (desktop) ---------------- */

/*
 * On desktop (1024px and up) the timeline is a full-width row across the top: Genesis to Revelation (or sura 1 to
 * 114) left to right, the years in a parallel band above, names in lanes above and below the track so none overlap.
 * Drawn at real pixel size; if the names need more room than the screen, the row scrolls sideways.
 */

const HPAD = 28;
const LANE = 24;

/** An element's own size, kept current. */
function useBox() {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox((b) => (b.w === el.clientWidth && b.h === el.clientHeight ? b : { w: el.clientWidth, h: el.clientHeight })));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, ...box };
}

const textW = (t: string, px: number) => t.length * px * 0.56 + 4;

/** Put each label in the first lane free at its x; if none is, the lane that frees soonest, shifted right. */
function placeLanes(items: { x: number; w: number }[], lanes: number) {
  const end: number[] = Array.from({ length: lanes }, () => -Infinity);
  return items.map((it) => {
    let lane = end.findIndex((e) => e + 10 <= it.x);
    let lx = it.x;
    if (lane < 0) {
      lane = end.indexOf(Math.min(...end));
      lx = end[lane] + 10;
    }
    end[lane] = lx + it.w;
    return { lane, lx };
  });
}

function HTrack({
  kind,
  marks,
  years,
  selected,
  onPick,
  width,
  height,
}: {
  kind: "bible" | "quran";
  marks: Mark[];
  years: boolean;
  selected: string | null;
  onPick: (id: string) => void;
  width: number;
  height: number;
}) {
  const [yearOn, setYearOn] = useState<string | null>(null);
  const total = kind === "bible" ? 66 : 114;
  const showYears = kind === "bible" && years;
  const sorted = marks.slice().sort((a, b) => a.pos - b.pos);

  // Bands from the top: years (two lanes of label and date), names above and below the track, then the division labels.
  const yearAxisY = showYears ? 8 + 2 * 30 + 8 : 0;
  const yearEnd = showYears ? yearAxisY + 12 : 4;
  const STRIP = 24;
  const room = Math.max(LANE * 2, height - yearEnd - STRIP - 12);
  const perSide = Math.max(1, Math.floor((room / 2 - 8) / LANE));
  const axisY = yearEnd + 8 + perSide * LANE + 2;
  const laneY = (lane: number) => {
    const d = Math.floor(lane / 2);
    return lane % 2 === 0 ? axisY - 14 - d * LANE : axisY + 26 + d * LANE;
  };

  // Stretch the track until the labels fit without long shifts (then the row scrolls sideways).
  const layout = (len: number) =>
    placeLanes(
      sorted.map((m) => ({ x: HPAD + (m.pos / total) * len - 6, w: textW(m.label, NAME_PX) })),
      perSide * 2,
    );
  let len = Math.max(width - 2 * HPAD, 480);
  let placed = layout(len);
  for (let guard = 0; guard < 12; guard++) {
    const shift = Math.max(0, ...placed.map((p, i) => p.lx - (HPAD + (sorted[i].pos / total) * len - 6)));
    if (shift <= 60) break;
    len *= 1.25;
    placed = layout(len);
  }
  const xOf = (pos: number) => HPAD + (pos / total) * len;
  const svgW = len + 2 * HPAD + Math.max(0, ...placed.map((p, i) => p.lx + textW(sorted[i].label, NAME_PX) - (len + HPAD)));

  // Years: the beginning at the left, then 2100 BCE to 100 CE on a straight scale.
  const Y0 = -2100;
  const Y1 = 100;
  const yearX = (yr: number) => HPAD + 60 + ((yr - Y0) / (Y1 - Y0)) * (len - 60);
  const ym = YEARS.map((m) => ({ m, x: m.from === null ? HPAD : yearX(m.from) }));
  const yPlaced = placeLanes(
    ym.map(({ m, x }) => ({ x: x - 4, w: Math.max(textW(m.label, SMALL_PX), textW(m.years, NOTE_PX)) })),
    2,
  );

  const suraTicks: [number, string][] = [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 114].map((s) => [s - 1, s === 1 ? "Sura 1" : String(s)]);

  return (
    <svg
      width={svgW}
      height={height}
      viewBox={`0 0 ${svgW} ${height}`}
      className="block"
      role="group"
      aria-label={kind === "bible" ? "Where each name first appears, Genesis to Revelation, with approximate years" : "Where each name first appears in the Qur'an, sura 1 to 114"}
    >
      {kind === "bible" &&
        DIVISIONS.map(([pos, label], i) => {
          const next = i + 1 < DIVISIONS.length ? DIVISIONS[i + 1][0] : 66;
          return (
            <g key={label}>
              {i % 2 === 0 && <rect x={xOf(pos)} y={yearEnd} width={xOf(next) - xOf(pos)} height={height - yearEnd} className="fill-panel" opacity={0.6} />}
              <line x1={xOf(pos)} y1={yearEnd} x2={xOf(pos)} y2={height} className="stroke-line" strokeWidth={1} />
              <text x={xOf(pos) + 6} y={height - 8} className="fill-muted" style={{ fontSize: SMALL_PX, fontWeight: 600 }}>
                {label}
              </text>
            </g>
          );
        })}
      {kind === "quran" &&
        suraTicks.map(([pos, label]) => (
          <g key={label}>
            <line x1={xOf(pos)} y1={yearEnd} x2={xOf(pos)} y2={height - STRIP + 4} className="stroke-line" strokeWidth={1} />
            <text x={xOf(pos)} y={height - 8} textAnchor="middle" className="fill-muted" style={{ fontSize: SMALL_PX, fontWeight: 600 }}>
              {label}
            </text>
          </g>
        ))}
      <line x1={HPAD} y1={axisY} x2={HPAD + len} y2={axisY} className="stroke-line" strokeWidth={4} strokeLinecap="round" />

      {showYears && (
        <g>
          <line x1={HPAD + 60} y1={yearAxisY} x2={HPAD + len} y2={yearAxisY} className="stroke-line" strokeWidth={4} strokeLinecap="round" />
          {ym.map(({ m, x }, i) => {
            const on = yearOn === m.id;
            const base = yearAxisY - 22 - yPlaced[i].lane * 30;
            const lx = yPlaced[i].lx;
            const bx = xOf(canonPos(m.ref) ?? 0);
            const toggle = () => setYearOn((v) => (v === m.id ? null : m.id));
            return (
              <g
                key={m.id}
                role="button"
                tabIndex={0}
                aria-label={`${m.label}, ${m.years}: show where it falls in the books`}
                aria-pressed={on}
                className="cursor-pointer outline-none"
                onMouseEnter={() => setYearOn(m.id)}
                onMouseLeave={() => setYearOn((v) => (v === m.id ? null : v))}
                onFocus={() => setYearOn(m.id)}
                onBlur={() => setYearOn((v) => (v === m.id ? null : v))}
                onClick={toggle}
                onKeyDown={(ev) => {
                  if (ev.key === "Enter" || ev.key === " ") {
                    ev.preventDefault();
                    toggle();
                  }
                }}
              >
                <title>{`${m.label}, ${m.years}. ${m.note}`}</title>
                <rect
                  x={lx - 4}
                  y={base - SMALL_PX - 2}
                  width={Math.max(textW(m.label, SMALL_PX), textW(m.years, NOTE_PX)) + 8}
                  height={30}
                  rx={6}
                  className={on ? "fill-accent-soft" : "fill-transparent"}
                />
                {m.to !== undefined && m.from !== null && <line x1={x} y1={yearAxisY} x2={yearX(m.to)} y2={yearAxisY} className="stroke-accent" strokeOpacity={0.5} strokeWidth={7} strokeLinecap="round" />}
                {m.alt !== undefined && <circle cx={yearX(m.alt)} cy={yearAxisY} r={5} className="fill-paper stroke-accent" strokeWidth={2} />}
                <circle cx={x} cy={yearAxisY} r={5} className="fill-accent" />
                <path d={`M ${x} ${yearAxisY - 5} L ${lx + 2} ${base + NOTE_PX + 4}`} className="fill-none stroke-muted" strokeWidth={1.2} />
                <text x={lx} y={base} className={on ? "fill-accent" : "fill-ink"} style={{ fontSize: SMALL_PX, fontWeight: 700 }}>
                  {m.label}
                </text>
                <text x={lx} y={base + NOTE_PX + 2} className="fill-muted" style={{ fontSize: NOTE_PX }}>
                  {m.years}
                </text>
                {on && (
                  <>
                    <path d={`M ${x} ${yearAxisY + 5} C ${x} ${(yearAxisY + axisY) / 2}, ${bx} ${(yearAxisY + axisY) / 2}, ${bx} ${axisY}`} className="fill-none stroke-accent" strokeWidth={2.5} />
                    <circle cx={bx} cy={axisY} r={7} className="fill-paper stroke-accent" strokeWidth={2.5} />
                  </>
                )}
              </g>
            );
          })}
        </g>
      )}

      {sorted.map((m, i) => {
        const on = m.id === selected;
        const x = xOf(m.pos);
        const { lane, lx } = placed[i];
        const base = laneY(lane);
        const above = lane % 2 === 0;
        const w = textW(m.label, NAME_PX);
        return (
          <g
            key={m.id}
            id={`htl-${m.id}`}
            role="button"
            tabIndex={0}
            aria-label={`${m.label}, first in ${refLabel(m.ref)}: open`}
            aria-current={on ? "true" : undefined}
            className="group cursor-pointer outline-none"
            onClick={() => onPick(m.id)}
            onKeyDown={(ev) => {
              if (ev.key === "Enter" || ev.key === " ") {
                ev.preventDefault();
                onPick(m.id);
              }
            }}
          >
            <title>{`${m.label}, first in ${refLabel(m.ref)}`}</title>
            <rect x={lx - 5} y={base - NAME_PX - 4} width={w + 10} height={LANE} rx={6} className={on ? "fill-accent-soft" : "fill-transparent group-hover:fill-raised group-focus:fill-raised"} />
            <path d={`M ${x} ${axisY} L ${lx + 3} ${above ? base + 5 : base - NAME_PX - 3}`} className="fill-none stroke-muted" strokeWidth={1.2} />
            {on && <circle cx={x} cy={axisY} r={10} className="fill-none stroke-accent" strokeWidth={2} />}
            <circle cx={x} cy={axisY} r={on ? 7 : 5.5} className={m.hollow && !on ? "fill-paper stroke-accent" : "fill-accent stroke-accent"} strokeWidth={2} />
            <text x={lx} y={base} className={on ? "fill-accent" : "fill-ink"} style={{ fontSize: NAME_PX, fontWeight: on ? 700 : 500 }}>
              {m.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function TimelineRow({
  mode,
  setMode,
  years,
  setYears,
  bibleMarks,
  quranMarks,
  selected,
  onPick,
  onTab,
}: {
  mode: Mode;
  setMode: (m: Mode) => void;
  years: boolean;
  setYears: (y: boolean) => void;
  bibleMarks: Mark[];
  quranMarks: Mark[];
  selected: string | null;
  onPick: (id: string) => void;
  onTab: (t: TabId) => void;
}) {
  const { ref, w, h } = useBox();
  const modes: [Mode, string][] = [
    ["bible", "Bible"],
    ["quran", "Qur’an"],
    ["dates", "Dates"],
  ];

  // Keep the selected name in view inside the row (it scrolls sideways when the names need the room).
  useEffect(() => {
    if (!selected) return;
    const raf = requestAnimationFrame(() => document.getElementById(`htl-${selected}`)?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }));
    return () => cancelAnimationFrame(raf);
  }, [selected, mode, w]);

  const caption =
    mode === "bible"
      ? `${years ? "Top: approximate years (hover or tap one to see where it falls in the books). " : ""}The books in canon order, which is not the order things happened. Each dot is where a name first appears${bibleMarks.some((m) => m.hollow) ? " (hollow: YHWH compounds)" : ""}.`
      : mode === "quran"
        ? "The suras in the Qur’an’s order, roughly longest to shortest, not the order in which they were revealed (610-632 CE in Muslim tradition)."
        : "The scriptures on this page by approximate date of writing or compiling; many dates are debated.";

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 px-4 pt-2 lg:px-6">
        <div role="group" aria-label="Timeline" className="inline-flex overflow-hidden rounded-full border border-line text-sm">
          {modes.map(([m, label]) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={`px-3.5 py-1 ${mode === m ? "bg-accent text-accent-ink" : "bg-raised text-ink hover:bg-panel"}`}>
              {label}
            </button>
          ))}
        </div>
        {mode === "bible" && (
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={years} onChange={(e) => setYears(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
            Years
          </label>
        )}
        <p className="min-w-0 flex-1 truncate text-sm text-muted" title={caption}>
          {caption}
        </p>
      </div>
      <div ref={ref} className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden px-2 lg:px-4">
        {w > 0 && h > 40 && mode === "bible" && <HTrack kind="bible" marks={bibleMarks} years={years} selected={selected} onPick={onPick} width={w - 16} height={h - 16} />}
        {w > 0 && h > 40 && mode === "quran" && <HTrack kind="quran" marks={quranMarks} years={false} selected={selected} onPick={onPick} width={w - 16} height={h - 16} />}
        {mode === "dates" && <DatesTrack onPick={onPick} onTab={onTab} horizontal />}
      </div>
    </div>
  );
}

/* ---------------- the non-list tabs ---------------- */

function KjvPanel() {
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        The capitals in the King James Version are a code for the Hebrew underneath. Once you know it, you can see which name is in the verse without reading Hebrew.
      </p>
      <ul className="grid gap-2 xl:grid-cols-2">
        {KJV_FORMS.map((f) => (
          <li key={f.form} className="rounded-xl border border-line bg-panel p-3">
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span className="font-serif text-lg font-semibold text-ink">{f.form}</span>
              <span className="text-sm text-muted">= {f.hebrew}</span>
            </p>
            <p className="mt-1 text-sm text-muted">
              {f.t}
              <Refs refs={f.refs} />
            </p>
          </li>
        ))}
      </ul>
      <div className="grid gap-2 sm:grid-cols-2">
        <KeyVerse r="gen 15:2" />
        <KeyVerse r="psa 110:1" />
      </div>
    </div>
  );
}

function ProclaimedPanel() {
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Moses asked to see God&rsquo;s glory. God passed by and proclaimed his own name, and what it means. Later writers quote it again and again.</p>
      <div className="grid gap-2 lg:grid-cols-2">
        <KeyVerse r="exo 34:6-7" />
        <KeyVerse r="exo 34:6" version="vandyck" label="Arabic, Van Dyck" />
      </div>
      <ol className="grid gap-2 xl:grid-cols-2">
        {PROCLAIMED.map((w) => (
          <li key={w.translit} className="rounded-xl border border-line bg-panel p-3">
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span className="text-xl text-ink" style={hebrewFont} lang="he" dir="rtl">
                {w.he}
              </span>
              <span className="text-sm text-faint">{w.translit}</span>
              <span className="font-semibold text-ink">&ldquo;{w.kjv}&rdquo;</span>
            </p>
            <p className="mt-1 text-sm text-muted">
              {w.note && <>{w.note} </>}
              {w.strongs.map((s, i) => (
                <span key={s}>
                  {i > 0 && " · "}
                  <Link href={`/word-journeys?w=${s}`} className="text-accent hover:underline">
                    {s}
                  </Link>
                </span>
              ))}
            </p>
          </li>
        ))}
      </ol>
      <div className="grid gap-3 lg:grid-cols-2">
        <div>
          <h3 className="font-serif text-lg font-semibold text-ink">Echoed through the Bible</h3>
          <ul className="mt-1 space-y-1 text-sm">
            {PROCLAIMED_ECHOES.map((e) => (
              <li key={e.ref}>
                <RefLink r={e.ref} /> <span className="text-muted">{e.note}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-3 rounded-xl bg-raised p-3">
          <Views title="How it is read" views={PROCLAIMED_VIEWS} />
        </div>
      </div>
      <p className="text-sm">
        <Link href={`${COVENANTS_PATH}#cov-sinai`} className="text-accent hover:underline">
          The covenant renewed at Sinai, in Covenants
        </Link>
      </p>
    </div>
  );
}

function QuestionsPanel() {
  return (
    <div className="space-y-4">
      <ol className="list-decimal space-y-2 pl-5 text-ink">
        {QUESTIONS.map((q) => (
          <li key={q}>{q}</li>
        ))}
      </ol>
      <div className="space-y-2">
        <h3 className="font-serif text-lg font-semibold text-ink">More in the lab</h3>
        <p className="flex flex-wrap gap-2 text-sm">
          <Link href={`${COVENANTS_PATH}#cov-abraham`} className="rounded-full border border-line bg-panel px-3 py-1 text-accent hover:bg-raised">
            Covenants: El Shaddai and Abraham
          </Link>
          <Link href={VISIONS_PATH} className="rounded-full border border-line bg-panel px-3 py-1 text-accent hover:bg-raised">
            Visions: the burning bush
          </Link>
          <Link href={TEMPLES_PATH} className="rounded-full border border-line bg-panel px-3 py-1 text-accent hover:bg-raised">
            Temples: where the name dwelt
          </Link>
        </p>
      </div>
      <Sources />
    </div>
  );
}

function Sources() {
  return (
    <footer className="space-y-1 border-t border-line pt-3 text-xs text-faint">
      <p>
        Bible text: King James Version; Latin: the Clementine Vulgate; Arabic Bible: Van Dyck. Qur&rsquo;an: Pickthall&rsquo;s English, counts from the Arabic (Tanzil) text. Hebrew and
        Greek counts: the site&rsquo;s Strong&rsquo;s data (Open Scriptures Hebrew Bible, CC BY 4.0, and the Greek Textus Receptus); KJV and Vulgate counts are of the 66 books on this site.
        Other scriptures: Sant Singh Khalsa and the Gurmukhi text; Annie Besant and the Sanskrit; Max M&uuml;ller; L. H. Mills; James Legge and the Chinese; the Bah&aacute;&rsquo;&iacute;
        World Centre and Shoghi Effendi. References to those texts use this site&rsquo;s chapter and verse numbers. Views are attributed to the traditions that hold them and are not
        ranked; dates are approximate.
      </p>
    </footer>
  );
}

function QuranIntro() {
  return (
    <details className="rounded-xl border border-line bg-panel p-3 text-sm">
      <summary className="cursor-pointer font-semibold text-ink">About Allah and the ninety-nine names</summary>
      <div className="mt-2 space-y-3">
        <ul className="list-disc space-y-2 pl-5 text-ink">
          {ISLAM_INTRO.map((l) => (
            <li key={l.t.slice(0, 40)}>
              <LineText l={l} />
            </li>
          ))}
        </ul>
        <p className="text-muted">{QURAN_INTRO_NOTE}</p>
        <KeyVerse r="gen 1:1" version="vandyck" label="Arabic, Van Dyck" />
        <h3 className="font-serif text-base font-semibold text-ink">Beautiful names beside the Bible&rsquo;s, at a glance</h3>
        <ul className="grid gap-1.5 lg:grid-cols-2">
          {ISLAM_PARALLELS.map((p) => (
            <li key={p.translit} className="rounded-lg border border-line bg-paper p-2">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-lg text-ink" style={arabicFont} lang="ar" dir="rtl">
                  {p.ar}
                </span>
                <span className="font-semibold text-ink">{p.translit}</span>
                <span className="text-xs text-muted">&ldquo;{p.pickthall}&rdquo;</span>
              </p>
              <p className="text-xs text-muted">
                {p.q.map((r, i) => (
                  <span key={r}>
                    {i > 0 && "; "}
                    <RefLink r={r} />
                  </span>
                ))}
                {" · "}
                {p.bible}
                <Refs refs={p.refs} />
              </p>
            </li>
          ))}
        </ul>
        <div className="rounded-xl bg-raised p-3">
          <Views title="Alike and different" views={ISLAM_VIEWS} />
        </div>
      </div>
    </details>
  );
}

/* ---------------- the page ---------------- */

export function DivineNamesView() {
  const [tab, setTabState] = useState<TabId>(DEFAULT_PREFS.tab);
  const [trads, setTrads] = useState<Trad[]>(DEFAULT_PREFS.trads);
  const [q, setQ] = useState(DEFAULT_PREFS.q);
  const [sort, setSort] = useState<SortId>(DEFAULT_PREFS.sort);
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [sel, setSel] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [modeChoice, setModeChoice] = useState<{ tab: TabId; mode: Mode } | null>(null);
  // The years track needs room: on unless the screen is narrower than 640px (the user can switch it).
  const narrow = useMedia("(max-width: 639px)");
  const [yearsChoice, setYears] = useState<boolean | null>(null);
  const years = yearsChoice ?? !narrow;
  const [tlOpen, setTlOpen] = useState(false);
  const asideRef = useRef<HTMLElement>(null);
  // Desktop: the timeline row on top, and the list and the detail pane side by side below it.
  const wide = useMedia("(min-width: 1024px)");

  // Read the hash and saved choices after mounting, and again whenever the hash is changed from outside (a pasted
  // link, the back button). Our own writes use replaceState, which does not fire hashchange.
  useEffect(() => {
    const apply = (withStore: boolean) => {
      const { prefs, open: o } = loadState(withStore);
      setTabState(prefs.tab);
      setTrads(prefs.trads);
      setQ(prefs.q);
      setSort(prefs.sort);
      if (o) {
        setOpen((s) => new Set(s).add(o));
        setSel(o);
        setPending(o);
      }
      setFocus(o ?? null);
      setLoaded(true);
    };
    const raf = requestAnimationFrame(() => apply(true));
    const onHash = () => apply(false);
    window.addEventListener("hashchange", onHash);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("hashchange", onHash);
    };
  }, []);

  const isList = LIST_TABS.includes(tab);

  // Keep the chosen tab visible in the scrolling tab row (phones, narrow windows).
  useEffect(() => {
    document.getElementById(`names-tab-${tab}`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [tab]);
  const setTab = (t: TabId) => {
    setTabState(t);
    setFocus(null);
  };

  const list = useMemo(() => {
    if (!isList) return [];
    const needle = q.trim().toLowerCase();
    const base = ITEMS.filter((x) => (tab === "all" ? x.trads.some((t) => trads.includes(t)) : x.tab === tab));
    return sortItems(needle ? base.filter((x) => x.hay.includes(needle)) : base, sort);
  }, [isList, tab, trads, q, sort]);

  // The open name for the detail pane (wide screens): the chosen one if it is in the list, else the first.
  const current = wide && isList ? (list.find((x) => x.id === sel) ?? list[0]) : undefined;

  // Save the choices: in the hash (shareable, no new history entries) and in this browser.
  // Debounced, so typing in the search box does not hammer history (Safari limits replaceState calls).
  useEffect(() => {
    if (!loaded) return;
    const timer = window.setTimeout(() => {
      const p = new URLSearchParams();
      p.set("tab", tab);
      if (tab === "all" && trads.length !== ALL_TRADS.length) p.set("t", trads.join(","));
      if (q) p.set("q", q);
      if (sort !== "curated") p.set("s", sort);
      if (focus) p.set("open", focus);
      try {
        history.replaceState(history.state, "", `${location.pathname}${location.search}#${p.toString()}`);
      } catch {
        // Too many history updates, or a sandboxed frame: the page still works without the hash.
      }
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify({ tab, trads, q, sort }));
      } catch {
        // Private windows and blocked storage: the hash still holds the state.
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [loaded, tab, trads, q, sort, focus]);

  // Scroll a name into view after it has been opened (from the timeline, a link, or an old #name-x address).
  useEffect(() => {
    if (!pending) return;
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        document.getElementById(`name-${pending}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
        setPending(null);
      });
    });
    return () => cancelAnimationFrame(raf);
  }, [pending, tab, wide]);

  const openItem = (id: string) => {
    const it = BY_ID.get(id);
    if (!it) return;
    const visibleHere = tab === "all" ? it.trads.some((t) => trads.includes(t)) : tab === it.tab;
    if (!visibleHere) setTabState(it.tab);
    if (q && !it.hay.includes(q.trim().toLowerCase())) setQ("");
    setOpen((s) => new Set(s).add(id));
    setSel(id);
    setFocus(id);
    setPending(id);
  };

  const toggle = (id: string) => {
    if (wide) {
      setSel(id);
      setFocus(id);
      return;
    }
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
    setFocus(open.has(id) ? null : id);
  };

  const defaultMode: Mode = tab === "quran" ? "quran" : tab === "other" ? "dates" : tab === "all" && !trads.some((t) => t === "hb" || t === "nt") ? (trads.includes("islam") ? "quran" : "dates") : "bible";
  const mode = modeChoice && modeChoice.tab === tab ? modeChoice.mode : defaultMode;

  const bibleMarks: Mark[] = useMemo(() => {
    const source = isList && ["hebrew", "aramaic", "greek", "latin", "compound", "messiah", "all"].includes(tab) ? list : ITEMS.filter((x) => x.bible);
    return source
      .map((x) => ({ id: x.id, label: shortName(x.name), ref: x.first, pos: canonPos(x.first) ?? -1, hollow: x.bible?.group === "compound" }))
      .filter((m) => m.pos >= 0);
  }, [isList, tab, list]);
  const quranMarks: Mark[] = useMemo(
    () =>
      (tab === "quran" || tab === "all" ? list : ITEMS)
        .filter((x) => x.world?.tab === "quran")
        .map((x) => ({ id: x.id, label: shortName(x.name), ref: x.first, pos: quranPos(x.first) ?? 0 })),
    [tab, list],
  );

  const group = GROUPS.find((g) => g.id === tab);
  const intro = tab === "messiah" ? `${GROUPS.find((g) => g.id === "messiah")!.intro} ${GROUPS.find((g) => g.id === "spirit")!.intro}` : (group?.intro ?? TAB_INTRO[tab]);

  const listView = (
    <>
      {list.length === 0 && <p className="p-4 text-sm text-muted">No names match. Clear the search{tab === "all" ? " or choose more traditions" : ""}.</p>}
      {list.map((x) => {
        const isOpen = !wide && open.has(x.id);
        return (
          <Row key={x.id} item={x} open={isOpen} selected={!!current && current.id === x.id} showTrad={tab === "all"} onToggle={() => toggle(x.id)}>
            {isOpen ? <Detail item={x} onJump={openItem} /> : null}
          </Row>
        );
      })}
    </>
  );

  // The intro and the tradition chips scroll away; only the search and sort row stays pinned.
  const toolbarTop = isList && (
    <div className="space-y-2 bg-paper px-3 pt-2">
      {intro && <p className="text-sm text-muted">{intro}</p>}
      {tab === "all" && (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Traditions">
          {TRADS.map((t) => {
            const on = trads.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={on}
                title={t.label}
                onClick={() => setTrads((s) => (on ? s.filter((x) => x !== t.id) : ALL_TRADS.filter((x) => x === t.id || s.includes(x))))}
                className={`rounded-full border px-2.5 py-0.5 text-xs ${on ? "border-accent bg-accent-soft text-ink" : "border-line bg-panel text-muted hover:bg-raised"}`}
              >
                {on ? "✓ " : ""}
                {t.short}
              </button>
            );
          })}
          <button type="button" onClick={() => setTrads(ALL_TRADS)} className="px-1 text-xs text-accent hover:underline">
            All
          </button>
          <button type="button" onClick={() => setTrads([])} className="px-1 text-xs text-accent hover:underline">
            None
          </button>
        </div>
      )}
    </div>
  );

  const controls = isList && (
    <div className="space-y-1 border-b border-line bg-paper px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search names and meanings"
          aria-label="Search names and meanings"
          className="min-w-0 flex-1 rounded-full border border-line bg-raised px-3 py-1 text-sm text-ink placeholder:text-faint sm:max-w-xs"
        />
        <select value={sort} onChange={(e) => setSort(e.target.value as SortId)} aria-label="Sort" className="rounded-full border border-line bg-raised px-2 py-1 text-sm text-ink">
          {SORTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <span className="text-xs text-faint">
          {list.length} {list.length === 1 ? "name" : "names"}
        </span>
        {!wide && (
          <span className="ml-auto flex gap-2 text-xs">
            <button type="button" onClick={() => setOpen((s) => new Set(Array.from(s).concat(list.map((x) => x.id))))} className="text-accent hover:underline">
              Open all
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen((s) => {
                  const n = new Set(s);
                  list.forEach((x) => n.delete(x.id));
                  return n;
                });
                setFocus(null);
              }}
              className="text-accent hover:underline"
            >
              Close all
            </button>
          </span>
        )}
      </div>
      {sort === "freq" && (
        <p className="text-xs text-faint">
          Counts are of different things (Hebrew, Greek, Arabic, KJV, Vulgate, verses); each row says which. Names counted only as a common word come last.
        </p>
      )}
      {sort === "first" && tab === "all" && <p className="text-xs text-faint">The Bible in its order first, then the Qur&rsquo;an, then the other scriptures.</p>}
    </div>
  );

  return (
    <main className="h-app overflow-y-auto bg-paper lg:flex lg:flex-col lg:overflow-hidden">
      <header className="shrink-0 border-b border-line bg-paper px-4 pt-3 lg:px-6">
        {/* (pr-12: room for the light/dark button at the top right, theme-toggle.tsx) */}
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 pr-12">
          <Link href={PRIVATE_LAB_PATH} className="text-sm text-accent hover:underline">
            ← Private lab
          </Link>
          <h1 className="font-serif text-2xl font-semibold text-ink">Names of God</h1>
          <p className="hidden min-w-0 flex-1 truncate text-sm text-muted xl:block">
            In the Bible a name tells who someone is: the names and titles of God, what they mean, where each first appears, how often, and how the traditions read them.
          </p>
        </div>
        <nav role="tablist" aria-label="Sections" className="-mb-px flex gap-1 overflow-x-auto pt-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`names-tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`shrink-0 whitespace-nowrap rounded-t-lg border px-3 py-1.5 text-sm ${
                tab === t.id ? "border-line border-b-paper bg-paper font-semibold text-ink" : "border-transparent text-muted hover:bg-panel hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="w-full lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
        {wide ? (
          <div role="region" aria-label="Timeline" className="h-[34%] min-h-[260px] shrink-0 border-b border-line">
            <TimelineRow
              selected={current?.id ?? focus ?? sel}
              mode={mode}
              setMode={(m) => setModeChoice({ tab, mode: m })}
              years={years}
              setYears={setYears}
              bibleMarks={bibleMarks}
              quranMarks={quranMarks}
              onPick={openItem}
              onTab={setTab}
            />
          </div>
        ) : (
          <aside ref={asideRef} className="border-b border-line" aria-label="Timeline">
            <button type="button" onClick={() => setTlOpen((o) => !o)} aria-expanded={tlOpen} className="flex w-full items-center justify-between px-4 py-2 text-sm font-semibold text-ink">
              Timeline <span className="text-accent">{tlOpen ? "−" : "+"}</span>
            </button>
            <div className={tlOpen ? "" : "hidden"}>
              <TimelinePanel
                columnRef={asideRef}
                selected={current?.id ?? focus ?? sel}
                mode={mode}
                setMode={(m) => setModeChoice({ tab, mode: m })}
                years={years}
                setYears={setYears}
                bibleMarks={bibleMarks}
                quranMarks={quranMarks}
                onPick={openItem}
                onTab={setTab}
              />
            </div>
          </aside>
        )}

        <section
          role="tabpanel"
          aria-label={TABS.find((t) => t.id === tab)?.label}
          className={`min-w-0 ${wide && isList ? "lg:flex lg:min-h-0 lg:flex-1 lg:overflow-hidden" : "lg:min-h-0 lg:flex-1 lg:overflow-y-auto"}`}
        >
          {isList ? (
            wide ? (
              <div className="grid min-h-0 w-full flex-1 grid-cols-2">
                <div className="flex min-h-0 flex-col border-r border-line">
                  <div className="shrink-0">
                    {toolbarTop}
                    {controls}
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto">
                    {tab === "quran" && (
                      <div className="px-3 pt-2">
                        <QuranIntro />
                      </div>
                    )}
                    {listView}
                    <div className="p-3">
                      <Sources />
                    </div>
                  </div>
                </div>
                <div className="min-h-0 overflow-y-auto p-4 lg:px-6">
                  {current ? (
                    <div className="space-y-3">
                      <div>
                        <Script text={current.script} lang={current.lang} className="text-3xl text-ink" />
                        <h2 className="font-serif text-2xl font-semibold text-ink">{current.name}</h2>
                        <p className="text-xs text-faint">
                          {current.translit} · first in {refLabel(current.first)}
                        </p>
                        <p className="mt-1 text-sm text-muted">{current.short}</p>
                      </div>
                      <Detail key={current.id} item={current} onJump={openItem} />
                    </div>
                  ) : (
                    <p className="text-sm text-muted">Pick a name from the list or the timeline.</p>
                  )}
                </div>
              </div>
            ) : (
              <>
                {toolbarTop}
                <div className="sticky top-0 z-10 bg-paper pr-12">{controls}</div>
                {tab === "quran" && (
                  <div className="px-3 pt-2">
                    <QuranIntro />
                  </div>
                )}
                <div>{listView}</div>
                <div className="p-3">
                  <Sources />
                </div>
              </>
            )
          ) : (
            <div className="space-y-4 p-4">
              <h2 className="font-serif text-2xl font-semibold text-ink">
                {tab === "kjv" ? "How the KJV shows the names" : tab === "proclaimed" ? "Ex 34:6-7, the name proclaimed" : "Questions to think about"}
              </h2>
              {tab === "kjv" && <KjvPanel />}
              {tab === "proclaimed" && <ProclaimedPanel />}
              {tab === "questions" && <QuestionsPanel />}
              {tab !== "questions" && <Sources />}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

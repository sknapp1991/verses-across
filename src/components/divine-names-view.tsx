"use client";
/**
 * Names of God (private lab, my brother, Nov 30, hub 5b66eaa8; reworked the same day, hub a930a5bb).
 *
 * Tabs: Hebrew, Aramaic, Greek, Latin, the YHWH compounds, Messiah and Spirit, the Qur'an, other faiths, a
 * comprehensive view of every name with tradition filters, search and sort, and the KJV capitals, Ex 34:6-7 and
 * questions. On desktop (1024px and up) the list and a detail pane sit side by side at full height; on phones, rows
 * open in place. An optional timeline strip (hidden until "Show timeline", remembered) shows the tab's names as evenly
 * spaced stops in first-appearance order, grouped by the Bible's sections, sura ranges or traditions. The tab,
 * filters, search and open name live in the URL hash (shareable) and localStorage; old links (#name-yhwh, #islam) still work.
 *
 * Data: src/lib/divine-names.ts (Hebrew, Aramaic, Greek, years) and src/lib/divine-names-world.ts (Latin, Qur'an,
 * other traditions). Loaded only behind the founder gate.
 */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { COVENANTS_PATH, TEMPLES_PATH, VISIONS_PATH } from "@/lib/private-lab";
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
  STRIP_PX,
  SCRIPTURE_DATES,
  YEARS,
  canonPos,
  layoutStrip,
  parseRef,
  quranPos,
  refHref,
  refLabel,
  type Band,
  type DivineName,
  type Line,
  type Ref,
  type Stop,
  type Strong,
  type Tally,
  type View,
} from "@/lib/divine-names";
import { RefText, foundRef, LAB_REF_CLASS, RefLink as VerseLink } from "./ref-link";
import { QURAN_INTRO_NOTE, TRADS, VERSION_LABEL, WORLD, type Trad, type WorldName } from "@/lib/divine-names-world";
import { LabTopBar } from "./lab-top-bar";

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
const TL_KEY = "lab-names-timeline";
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

/** A reference: hover (or tap on a phone) shows the verse in a card (in `versions`, if given); click opens it. */
function RefLink({ r, versions }: { r: Ref; versions?: string[] }) {
  const p = parseRef(r);
  if (!p)
    return (
      <Link href={refHref(r, versions)} className={LAB_REF_CLASS}>
        {refLabel(r)}
      </Link>
    );
  return <VerseLink r={foundRef(p, refLabel(r))} versions={versions} className={LAB_REF_CLASS} />;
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
    <RefText text={l.t} />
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
    <blockquote className="rounded-xl border-l-4 border-accent bg-raised px-4 py-3">
      <p className={arabic ? "text-right text-xl leading-loose text-ink" : "font-serif text-[17px] leading-relaxed text-ink"} lang={arabic ? "ar" : undefined} dir={arabic ? "rtl" : undefined}>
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
    <blockquote className="rounded-xl border-l-4 border-accent bg-raised px-4 py-3">
      <p className="font-serif text-[17px] leading-relaxed text-ink" lang={lang}>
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
      <h4 className="text-[13px] font-semibold uppercase tracking-wide text-faint">{title}</h4>
      <ul className="space-y-1.5">
        {views.map((v) => (
          <li key={v.who + v.t.slice(0, 20)} className="leading-relaxed text-muted">
            <span className="font-semibold text-ink">{v.who}:</span> <RefText text={v.t} />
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
      <h4 className="text-[13px] font-semibold uppercase tracking-wide text-faint">{label}</h4>
      <div className="leading-relaxed text-ink">{children}</div>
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
    <div className="space-y-5">
      <KeyVerse r={n.keyVerse} />
      {n.kind && <p className="inline-block rounded-full bg-accent-soft px-2 py-0.5 text-xs text-ink">{n.kind}</p>}
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <Field label="Meaning">
          <p>{n.means}</p>
        </Field>
        <Field label="First appears">
          <p>
            <RefLink r={n.first.ref} /> <span className="text-muted"><RefText text={n.first.note} /></span>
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
                <RefLink r={v.ref} /> <span className="text-muted"><RefText text={v.note} /></span>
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
      <div className="space-y-4 rounded-xl bg-raised p-4">
        <Views title="In Jewish tradition" views={n.jewish} />
        <Views title="In Christian traditions" views={n.christian} />
        <Views title="Islamic parallels" views={n.islamic} />
      </div>
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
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
    <div className="space-y-5">
      <div className="space-y-2">
        {w.quotes.map((q) => (
          <Quote key={q.ref + q.v + q.t.slice(0, 12)} r={q.ref} t={q.t} v={q.v} />
        ))}
      </div>
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <Field label="Meaning">
          <p>{w.means}</p>
        </Field>
        <Field label="First appears">
          <p>
            <RefLink r={w.first.ref} versions={w.tab === "latin" ? ["vulgate", "kjv"] : undefined} /> <span className="text-muted"><RefText text={w.first.note} /></span>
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
          <div className="rounded-xl bg-raised p-4 sm:col-span-2">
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

function Row({ item, open, selected, showTrad, pane, onToggle, children }: { item: Item; open: boolean; selected: boolean; showTrad: boolean; pane: boolean; onToggle: () => void; children?: ReactNode }) {
  const trad = showTrad ? item.trads.map((id) => TRADS.find((t) => t.id === id)?.short).join(" · ") : "";
  return (
    <article id={`name-${item.id}`} className={`scroll-mt-16 border-b border-line last:border-b-0 lg:scroll-mt-2 ${selected ? "bg-accent-soft" : ""}`}>
      <button type="button" onClick={onToggle} aria-expanded={open || selected} className="flex w-full items-center gap-4 px-4 py-3 text-left hover:bg-raised focus-visible:bg-raised focus-visible:outline-none lg:px-5">
        <Script text={item.script} lang={item.lang} className="w-20 shrink-0 truncate text-center text-xl leading-tight text-ink sm:w-28" />
        <span className="min-w-0 flex-1">
          <span className="block truncate">
            <span className="text-base font-semibold text-ink">{item.name}</span>
            <span className="ml-2 hidden text-[13px] text-faint sm:inline">{item.translit}</span>
          </span>
          <span className="mt-0.5 block truncate text-sm text-muted">{item.short}</span>
          <span className="mt-0.5 block truncate text-[13px] text-faint md:hidden">
            {refLabel(item.first)}
            {item.tally ? ` · ${fmt(item.tally.n)}× ${item.tally.of}` : ""}
            {trad ? ` · ${trad}` : ""}
          </span>
        </span>
        <span className="hidden w-40 shrink-0 space-y-0.5 text-right text-[13px] leading-snug md:block">
          <span className="block whitespace-nowrap text-muted">{refLabel(item.first)}</span>
          {item.tally && (
            <span className="block truncate whitespace-nowrap text-faint" title={`${fmt(item.tally.n)} ${item.tally.of}`}>
              {fmt(item.tally.n)}&times; {item.tally.of}
            </span>
          )}
          {trad && <span className="block whitespace-nowrap text-accent">{trad}</span>}
        </span>
        <span className={`shrink-0 ${pane ? "text-faint" : "text-accent"}`} aria-hidden>
          {pane ? "›" : open ? "−" : "+"}
        </span>
      </button>
      {children && <div className="px-4 pb-5 pt-1 lg:px-5">{children}</div>}
    </article>
  );
}

/* ---------------- the timeline strip ---------------- */

/*
 * A slim, optional strip above the list (hidden until "Show timeline"; the choice is remembered). The names of the
 * current tab are evenly spaced stops on one line, in first-appearance order, alternating above and below, each with
 * its first reference; soft bands above group them by the Bible's sections, sura ranges or traditions. With Years on,
 * each Bible band shows its approximate era. The layout is computed by layoutStrip (src/lib/divine-names.ts).
 */

/** The Bible's sections by book index (0-65), with hedged eras for the Years option. */
const DIVISIONS: { from: number; key: string; label: string; era: string }[] = [
  { from: 0, key: "law", label: "Law", era: "patriarchs to Moses, c. 2000-1250 BCE" },
  { from: 5, key: "history", label: "History", era: "Joshua to the return, c. 1400/1200-430 BCE" },
  { from: 17, key: "poetry", label: "Poetry", era: "mostly c. 1000-400 BCE" },
  { from: 22, key: "prophets", label: "Prophets", era: "c. 760-430 BCE (Daniel debated)" },
  { from: 39, key: "gospels", label: "Gospels", era: "c. 4 BCE-33 CE" },
  { from: 43, key: "acts", label: "Acts", era: "c. 30-62 CE" },
  { from: 44, key: "letters", label: "Letters", era: "c. 50-100 CE" },
  { from: 65, key: "revelation", label: "Revelation", era: "c. 95 CE (or 68-70)" },
];
const divisionOf = (pos: number) => [...DIVISIONS].reverse().find((d) => pos >= d.from) ?? DIVISIONS[0];

const SURA_BANDS: { to: number; key: string; label: string }[] = [
  { to: 9, key: "s1", label: "Suras 1-9" },
  { to: 50, key: "s2", label: "Suras 10-50" },
  { to: 114, key: "s3", label: "Suras 51-114" },
];

const shortName = (s: string) => s.replace(/ \(.*\)$/, "").replace(/,.*$/, "").replace(/;.*$/, "");

/** The approximate years (YEARS) that fall in a Bible section, for its band's tooltip. */
function yearsIn(key: string) {
  return YEARS.filter((y) => divisionOf(canonPos(y.ref) ?? 0).key === key)
    .map((y) => `${y.label}, ${y.years}: ${y.note}`)
    .join("\n");
}

/** Stops and bands for the names on show. Qur'an tab: sura ranges; Bible tabs: sections; else traditions too. */
function stripData(items: Item[], tab: TabId): { stops: Stop[]; bands: Band[] } {
  const sorted = items.slice().sort((a, b) => a.order - b.order || a.idx - b.idx);
  const bands = new Map<string, Band>();
  const stops = sorted.map((x) => {
    const pos = canonPos(x.first);
    const p = parseRef(x.first);
    let band: Band;
    if (pos !== null) {
      const d = divisionOf(pos);
      band = { key: d.key, label: d.label, era: d.era, title: yearsIn(d.key) };
    } else if (p?.work === "quran") {
      const r = tab === "quran" ? (SURA_BANDS.find((b) => p.chapter <= b.to) ?? SURA_BANDS[2]) : { key: "quran", label: "Qur’an" };
      band = { key: r.key, label: r.label };
    } else {
      const t = TRADS.find((tr) => tr.id === x.trads[0]);
      band = { key: `t-${x.trads[0]}`, label: t?.short ?? "" };
    }
    bands.set(band.key, band);
    return { id: x.id, name: shortName(x.name), sub: p?.work === "bible" || p?.work === "quran" ? refLabel(x.first).replace("Qur'an ", "") : refLabel(x.first).replace(/^.*?(\d+:\d+.*)$/, "$1"), band: band.key };
  });
  return { stops, bands: [...bands.values()] };
}

function TimelineStrip({ items, tab, years, setYears, selected, onPick }: { items: Item[]; tab: TabId; years: boolean; setYears: (y: boolean) => void; selected: string | null; onPick: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [edges, setEdges] = useState({ left: false, right: false });
  const bibleish = items.some((x) => canonPos(x.first) !== null);
  const withEra = bibleish && years;
  const { stops, bands } = useMemo(() => stripData(items, tab), [items, tab]);
  const L = useMemo(() => (w > 0 ? layoutStrip(stops, bands, w, withEra) : null), [stops, bands, w, withEra]);

  const edgesNow = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setEdges((e) => (e.left === left && e.right === right ? e : { left, right }));
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setW(el.clientWidth);
      edgesNow();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [edgesNow]);
  // Keep the selected stop in view (the strip scrolls sideways when the names need the room).
  useEffect(() => {
    if (!selected || !L) return;
    const raf = requestAnimationFrame(() => {
      document.getElementById(`stop-${selected}`)?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
      edgesNow();
    });
    return () => cancelAnimationFrame(raf);
  }, [selected, L, edgesNow]);

  return (
    <div className="relative border-b border-line">
      {bibleish && (
        <label className="absolute right-4 top-1.5 z-10 flex items-center gap-2 rounded-full bg-paper px-2 text-[13px] text-muted lg:right-6">
          <input type="checkbox" checked={years} onChange={(e) => setYears(e.target.checked)} className="h-3.5 w-3.5 accent-[var(--accent)]" />
          Years
        </label>
      )}
      <div className="relative">
        <div ref={ref} onScroll={edgesNow} className="overflow-x-auto overflow-y-hidden px-2 lg:px-4">
          {L && (
            <svg width={L.width} height={L.height} viewBox={`0 0 ${L.width} ${L.height}`} className="block" role="group" aria-label="Where each name first appears, in order">
              {L.bands.map((b) => (
                <g key={b.key}>
                  {b.title && <title>{b.title}</title>}
                  <rect x={b.x} y={2} width={b.w} height={L.height - 4} rx={12} className="fill-panel" />
                  <text x={b.x + 12} y={b.labelY} className="fill-ink" style={{ fontSize: STRIP_PX.band, fontWeight: 600 }}>
                    {b.label}
                  </text>
                  {b.era && (
                    <text x={b.x + 12} y={b.eraY} className="fill-muted" style={{ fontSize: STRIP_PX.era }}>
                      {b.era}
                    </text>
                  )}
                </g>
              ))}
              {L.bands.map((b) => (
                <line key={b.key} x1={b.x + 14} y1={L.lineY} x2={b.x + b.w - 14} y2={L.lineY} className="stroke-faint" strokeOpacity={0.6} strokeWidth={2.5} strokeLinecap="round" />
              ))}
              {L.stops.map((s) => {
                const on = s.id === selected;
                const pill = { x: s.box.x - 8, y: s.box.y - 3, w: s.box.w + 16, h: s.box.h + 4 };
                return (
                  <g
                    key={s.id}
                    id={`stop-${s.id}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${s.name}, first in ${s.sub}: open`}
                    aria-current={on ? "true" : undefined}
                    className="group cursor-pointer outline-none"
                    onClick={() => onPick(s.id)}
                    onKeyDown={(ev) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        onPick(s.id);
                      }
                    }}
                  >
                    <rect
                      x={pill.x}
                      y={pill.y}
                      width={pill.w}
                      height={pill.h}
                      rx={pill.h / 2}
                      className={on ? "fill-accent-soft" : "fill-transparent group-hover:fill-raised group-focus-visible:fill-raised"}
                    />
                    {on && <circle cx={s.x} cy={L.lineY} r={10} className="fill-none stroke-accent" strokeWidth={2} />}
                    <circle cx={s.x} cy={L.lineY} r={on ? 6.5 : 5} className={on ? "fill-accent" : "fill-paper stroke-accent group-hover:fill-accent"} strokeWidth={2} />
                    <text x={s.x} y={s.nameY} textAnchor="middle" className={on ? "fill-accent" : "fill-ink"} style={{ fontSize: STRIP_PX.name, fontWeight: on ? 700 : 500 }}>
                      {s.name}
                    </text>
                    <text x={s.x} y={s.subY} textAnchor="middle" className="fill-muted" style={{ fontSize: STRIP_PX.sub }}>
                      {s.sub}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>
        {edges.left && <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-10" style={{ background: "linear-gradient(to right, var(--paper), transparent)" }} />}
        {edges.right && <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-10" style={{ background: "linear-gradient(to left, var(--paper), transparent)" }} />}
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
              <span className="font-serif text-lg font-semibold text-ink"><RefText text={f.form} /></span>
              <span className="text-sm text-muted">= {f.hebrew}</span>
            </p>
            <p className="mt-1 text-sm text-muted">
              <RefText text={f.t} />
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
              {w.note && <><RefText text={w.note} /> </>}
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
                <RefLink r={e.ref} /> <span className="text-muted"><RefText text={e.note} /></span>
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
  // The timeline strip is optional and hidden until asked for (remembered in this browser).
  const [showTl, setShowTl] = useState(false);
  const [years, setYears] = useState(true);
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
      if (withStore) {
        try {
          setShowTl(localStorage.getItem(TL_KEY) === "1");
        } catch {
          // Blocked storage: the timeline stays hidden.
        }
      }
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
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(TL_KEY, showTl ? "1" : "0");
    } catch {
      // Blocked storage: the choice lasts for this visit only.
    }
  }, [loaded, showTl]);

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


  const group = GROUPS.find((g) => g.id === tab);
  const intro = tab === "messiah" ? `${GROUPS.find((g) => g.id === "messiah")!.intro} ${GROUPS.find((g) => g.id === "spirit")!.intro}` : (group?.intro ?? TAB_INTRO[tab]);

  const listView = (
    <>
      {list.length === 0 && <p className="p-4 text-sm text-muted">No names match. Clear the search{tab === "all" ? " or choose more traditions" : ""}.</p>}
      {list.map((x) => {
        const isOpen = !wide && open.has(x.id);
        return (
          <Row key={x.id} item={x} open={isOpen} selected={!!current && current.id === x.id} showTrad={tab === "all"} pane={wide} onToggle={() => toggle(x.id)}>
            {isOpen ? <Detail item={x} onJump={openItem} /> : null}
          </Row>
        );
      })}
    </>
  );

  // The intro and the tradition chips scroll away; only the search and sort row stays pinned.
  const toolbarTop = isList && (
    <div className="space-y-3 bg-paper px-4 pt-4 lg:px-5">
      {intro && <p className="max-w-[70ch] text-[15px] leading-relaxed text-muted">{intro}</p>}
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
    <div className="space-y-1 border-b border-line bg-paper px-4 py-3 lg:px-5">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search names and meanings"
          aria-label="Search names and meanings"
          className="min-w-0 flex-1 rounded-full border border-line bg-raised px-4 py-1.5 text-[15px] text-ink placeholder:text-faint sm:max-w-xs"
        />
        <select value={sort} onChange={(e) => setSort(e.target.value as SortId)} aria-label="Sort" className="rounded-full border border-line bg-raised px-3 py-1.5 text-[15px] text-ink">
          {SORTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <span className="text-[13px] text-faint">
          {list.length} {list.length === 1 ? "name" : "names"}
        </span>
        <button type="button" aria-pressed={showTl} onClick={() => setShowTl((v) => !v)} className="rounded-full border border-line px-3 py-1 text-[13px] text-ink hover:bg-panel">
          {showTl ? "Hide timeline" : "Show timeline"}
        </button>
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
      <LabTopBar />
      <header className="shrink-0 border-b border-line bg-paper px-4 pt-3 lg:px-6">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="font-serif text-2xl font-semibold text-ink">Names of God</h1>
          <p className="hidden min-w-0 flex-1 truncate text-sm text-muted xl:block">
            In the Bible a name tells who someone is: the names and titles of God, what they mean, where each first appears, how often, and how the traditions read them.
          </p>
        </div>
        <nav role="tablist" aria-label="Sections" className="-mx-1 flex flex-nowrap gap-1 overflow-x-auto px-1 pb-2.5 pt-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`names-tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm ${tab === t.id ? "bg-accent-soft font-semibold text-ink" : "text-muted hover:bg-panel hover:text-ink"}`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="w-full lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
        {isList && showTl && (
          <div role="region" aria-label="Timeline" className="shrink-0">
            <TimelineStrip items={list} tab={tab} years={years} setYears={setYears} selected={current?.id ?? focus ?? sel} onPick={openItem} />
          </div>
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
                <div className="min-h-0 overflow-y-auto px-6 py-5 xl:px-10">
                  {current ? (
                    <div className="mx-auto max-w-[75ch] space-y-5">
                      <div>
                        <Script text={current.script} lang={current.lang} className="text-3xl leading-snug text-ink" />
                        <h2 className="mt-1 font-serif text-xl font-semibold text-ink">{current.name}</h2>
                        <p className="mt-0.5 text-[13px] text-faint">
                          {current.translit} · first in {refLabel(current.first)}
                        </p>
                        <p className="mt-2 leading-relaxed text-muted">{current.short}</p>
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
                <div className="sticky top-0 z-10 bg-paper">{controls}</div>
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

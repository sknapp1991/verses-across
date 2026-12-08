"use client";
/**
 * People in the articles (the private lab, my brother, hub b81ba4ff: the start of a future "HistoryAcross"): every
 * name the articles' study guides know, searchable by name and other spellings, sorted A to Z, by era, by kind or by
 * tradition, with kind and tradition filters (the sort is remembered in this browser), each with a profile: who they
 * were (our own bio when it is written, else Wikipedia's summary, credited and linked, CC BY-SA 4.0), a freely
 * licensed picture from Wikimedia Commons (hotlinked, credited; an initial card where there is none), the articles
 * that name them and at which depths (articles still in review apart), their works in our library, and the Wikipedia
 * page. Data: src/lib/people-data.ts (scripts/build-people.mts). Loaded only after the founder check
 * (founder-gate.tsx), never prerendered, so the saved sort is read on the first render. Plain code for old Safari.
 */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { readHref } from "@/lib/catalog";
import { DEPTH_LABEL } from "@/lib/articles";
import { PEOPLE_PATH } from "@/lib/private-lab";
import { PEOPLE } from "@/lib/people-data";
import { datesLine, eraDetail, filterPeople, KIND_LABEL, KINDS, nameKey, sortPeople, sortYear, SORTS, type PeopleSort, type Person, type PersonKind, type PersonMention } from "@/lib/people";
import { LabTopBar } from "./lab-top-bar";

const field = "min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-ink";
const STORE_KEY = "lab-people-v1";

const profileHref = (p: Person) => `${PEOPLE_PATH}/${p.slug}`;
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** The soft card colour for each kind (light and dark), for the initial card and the kind tag. */
const KIND_TONE: Record<PersonKind | "none", string> = {
  person: "bg-[#eaf0f7] text-[#2c3e55] dark:bg-[#272c31] dark:text-[#c9d6e6]",
  deity: "bg-[#fbedd8] text-[#6b4307] dark:bg-[#38280a] dark:text-[#f3d29b]",
  spirit: "bg-[#f1ecff] text-[#4a3780] dark:bg-[#2e2641] dark:text-[#d7cbff]",
  creature: "bg-[#ddf6e9] text-[#165a3e] dark:bg-[#103324] dark:text-[#a6e6c7]",
  legendary: "bg-[#ffe9eb] text-[#7d2236] dark:bg-[#412025] dark:text-[#f5bcc6]",
  group: "bg-[#def3ff] text-[#16506e] dark:bg-[#0b2f40] dark:text-[#a9dcf5]",
  "place-thing": "bg-[#eaf3dc] text-[#435a17] dark:bg-[#263012] dark:text-[#cfe3a6]",
  none: "bg-panel text-muted",
};
const tone = (p: Person) => KIND_TONE[p.bio?.kind ?? "none"] ?? KIND_TONE.none;
const initial = (p: Person) => nameKey(p).charAt(0).toUpperCase();

/** The picture, or the initial card where there is no free one (or it fails to load). */
function Portrait({ p, size }: { p: Person; size: "thumb" | "large" }) {
  const [failed, setFailed] = useState(false);
  const box = size === "thumb" ? "h-11 w-11 shrink-0 rounded-full text-lg" : "h-40 w-32 shrink-0 rounded-2xl text-5xl sm:h-48 sm:w-40";
  if (!p.image || failed)
    return (
      <span aria-hidden="true" className={`flex items-center justify-center font-serif font-semibold ${box} ${tone(p)}`}>
        {initial(p)}
      </span>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a freely licensed picture served by Wikimedia Commons (or our own)
    <img
      src={p.image.thumbUrl}
      alt={size === "thumb" ? "" : p.image.ai ? (p.image.alt ?? p.name) : `${p.name}, ${p.image.artist}`}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${box} bg-panel object-cover object-top`}
    />
  );
}

/** The era groups for the "By era" sort. */
const ERA_GROUPS: { label: string; before: number }[] = [
  { label: "Before 1000 BCE", before: -1000 },
  { label: "1000 BCE to the year 1", before: 1 },
  { label: "1 to 1000 CE", before: 1000 },
  { label: "1000 to 1800 CE", before: 1800 },
  { label: "1800 CE on", before: Infinity },
];
function groupOf(p: Person, sort: PeopleSort): string {
  if (sort === "era") {
    const y = sortYear(p);
    return y === null ? "Undated" : ERA_GROUPS.find((g) => y < g.before)!.label;
  }
  if (sort === "kind") return p.bio ? KIND_LABEL[p.bio.kind] : "No bio yet";
  if (sort === "tradition") return p.bio?.tradition || "No bio yet";
  return initial(p);
}

const KINDS_HERE = KINDS.filter((k) => PEOPLE.some((p) => p.bio?.kind === k));
const TRADS_HERE = Array.from(new Set(PEOPLE.map((p) => p.bio?.tradition ?? "").filter(Boolean))).sort();

function readSort(): PeopleSort {
  try {
    const v = (JSON.parse(localStorage.getItem(STORE_KEY) ?? "null") as { sort?: string } | null)?.sort;
    return SORTS.some((s) => s.id === v) ? (v as PeopleSort) : "az";
  } catch {
    return "az";
  }
}

const chip = (on: boolean) =>
  `inline-flex min-h-9 items-center rounded-full border px-3 text-sm ${on ? "border-accent bg-accent-soft text-ink" : "border-line bg-panel text-muted hover:bg-raised"}`;

function Chips({ label, all, on, setOn, name }: { label: string; all: string[]; on: string[]; setOn: (v: string[]) => void; name: (v: string) => string }) {
  if (all.length < 2) return null;
  const toggle = (v: string) => setOn(on.indexOf(v) >= 0 ? on.filter((x) => x !== v) : on.concat(v));
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-sm text-muted">{label}:</span>
      {all.map((v) => (
        <button key={v} type="button" aria-pressed={on.indexOf(v) >= 0} onClick={() => toggle(v)} className={chip(on.indexOf(v) >= 0)}>
          {name(v)}
        </button>
      ))}
      {on.length > 0 && (
        <button type="button" onClick={() => setOn([])} className="ml-1 text-sm text-accent-text underline underline-offset-2">
          Clear
        </button>
      )}
    </div>
  );
}

/** The index: sorted and filtered, with a search over names and other spellings. */
export function PeopleView() {
  const [q, setQ] = useState("");
  // Loaded only in the browser, after the founder check: storage is there on the first render.
  const [sort, setSort] = useState<PeopleSort>(readSort);
  const [kinds, setKinds] = useState<string[]>([]);
  const [trads, setTrads] = useState<string[]>([]);
  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ sort }));
    } catch {
      // Private windows and blocked storage: the choice lasts for this visit.
    }
  }, [sort]);

  const groups = useMemo(() => {
    const list = sortPeople(filterPeople(PEOPLE, { q, kinds, trads }), sort);
    const out: { label: string; people: Person[] }[] = [];
    for (const p of list) {
      const g = groupOf(p, sort);
      if (!out.length || out[out.length - 1].label !== g) out.push({ label: g, people: [] });
      out[out.length - 1].people.push(p);
    }
    return out;
  }, [q, kinds, trads, sort]);
  const count = groups.reduce((n, g) => n + g.people.length, 0);
  const anchor = (label: string) => `group-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">People in the articles</h1>
          <p className="text-muted">
            The people, gods and figures the articles name, each with a short profile: who they were, the articles that mention them, and their works in
            the library. {plural(PEOPLE.length, "profile")}.
          </p>
        </header>

        <div className="space-y-3">
          <label className="block space-y-1 text-sm">
            <span className="text-muted">Search</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="A name, or another spelling (Hume, Apep…)" className={field} />
          </label>
          <div role="group" aria-label="Sort" className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-sm text-muted">Sort:</span>
            {SORTS.map((s) => (
              <button key={s.id} type="button" aria-pressed={sort === s.id} onClick={() => setSort(s.id)} className={chip(sort === s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          {(KINDS_HERE.length > 1 || TRADS_HERE.length > 1) && (
            <details className="rounded-xl border border-line bg-panel px-3 py-2">
              <summary className="min-h-9 cursor-pointer py-1.5 text-sm text-ink">
                Filter by kind or tradition{kinds.length + trads.length ? ` (${kinds.length + trads.length} on)` : ""}
              </summary>
              <div className="space-y-3 pb-2 pt-1">
                <Chips label="Kind" all={KINDS_HERE} on={kinds} setOn={setKinds} name={(k) => KIND_LABEL[k as PersonKind]} />
                <Chips label="Tradition" all={TRADS_HERE} on={trads} setOn={setTrads} name={(t) => t} />
              </div>
            </details>
          )}
        </div>

        {groups.length > 1 && (
          <nav aria-label={sort === "az" ? "Letters" : "Groups"} className="flex flex-wrap gap-1.5">
            {groups.map((g) => (
              <a key={g.label} href={`#${anchor(g.label)}`} className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-line bg-panel px-2 text-sm text-ink hover:bg-raised">
                {g.label}
              </a>
            ))}
          </nav>
        )}

        {count === 0 ? (
          <p className="text-muted">No one matches yet.</p>
        ) : (
          <div className="space-y-5">
            {groups.map((g) => (
              <section key={g.label} id={anchor(g.label)} aria-label={g.label} className="space-y-2">
                <h2 className="border-b border-line pb-1 font-serif text-xl font-semibold text-ink">{g.label}</h2>
                <ul className="divide-y divide-line">
                  {g.people.map((p) => {
                    const dates = datesLine(p.bio);
                    return (
                      <li key={p.slug}>
                        <Link href={profileHref(p)} className="flex items-start gap-3 rounded-lg px-1 py-2.5 hover:bg-raised">
                          <Portrait p={p} size="thumb" />
                          <span className="min-w-0 flex-1">
                            <span className="font-medium text-ink">{p.name}</span>
                            {p.aka.length > 0 && <span className="ml-2 text-sm text-faint">{p.aka.join(", ")}</span>}
                            {p.bio && <span className="block text-sm text-ink">{p.bio.oneLine}</span>}
                            {p.bio && (
                              <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                                <span className={`rounded-full px-2 py-0.5 ${tone(p)}`}>{KIND_LABEL[p.bio.kind]}</span>
                                {dates && <span>{dates}</span>}
                              </span>
                            )}
                            <span className="block text-xs text-muted">
                              {p.mentions.length ? plural(p.mentions.length, "article") : "No published article yet"}
                              {p.review.length ? ` · ${p.review.length} in review` : ""}
                              {p.works.length ? ` · ${plural(p.works.length, "work")} in the library` : ""}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

function Mentions({ list }: { list: PersonMention[] }) {
  return (
    <ul className="space-y-2">
      {list.map((m) => (
        <li key={m.slug} className="rounded-xl border border-line bg-panel p-3">
          <Link href={`/articles/${m.slug}`} className="font-medium text-accent hover:underline">
            {m.title}
          </Link>
          <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
            <span>Named at:</span>
            {m.depths.map((d) => (
              <Link key={d} href={`/articles/${m.slug}?depth=${d}`} className="inline-flex min-h-8 items-center rounded-full border border-line px-2.5 text-ink hover:bg-raised">
                {DEPTH_LABEL[d]}
              </Link>
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** One person's profile. */
export function PersonProfile({ slug }: { slug?: string }) {
  const p = PEOPLE.find((x) => x.slug === slug);
  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        <p className="text-sm">
          <Link href={PEOPLE_PATH} className="text-accent hover:underline">
            ← All people
          </Link>
        </p>
        {!p ? (
          <p className="text-muted">No profile here.</p>
        ) : (
          <>
            <header className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <figure className="shrink-0 space-y-1">
                <Portrait p={p} size="large" />
                {p.image?.ai && (
                  <figcaption className="max-w-40 text-xs leading-snug text-faint">
                    Illustration made with AI{p.bio?.kind === "person" ? ", not a portrait" : ""}
                  </figcaption>
                )}
                {p.image && !p.image.ai && (
                  <figcaption className="max-w-40 text-xs leading-snug text-faint">
                    <a href={p.image.pageUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
                      Image: {p.image.artist}, {p.image.license} via Wikimedia Commons ↗
                    </a>
                  </figcaption>
                )}
              </figure>
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">People in the articles</p>
                <h1 className="font-serif text-3xl font-semibold text-ink">{p.name}</h1>
                {p.aka.length > 0 && <p className="text-sm text-faint">Also written: {p.aka.join(", ")}</p>}
                {p.bio && (
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${tone(p)}`}>{KIND_LABEL[p.bio.kind]}</span>
                    {p.bio.tradition && <span>{p.bio.tradition}</span>}
                    {datesLine(p.bio) && <span>· {datesLine(p.bio)}</span>}
                  </p>
                )}
                {eraDetail(p.bio) && <p className="text-xs text-faint">{eraDetail(p.bio)}</p>}
              </div>
            </header>

            {p.bio && (
              <section className="space-y-2">
                {p.bio.bio
                  .split(/\n\s*\n/)
                  .filter((x) => x.trim())
                  .map((para, i) => (
                    <p key={i} className="font-serif text-lg leading-relaxed text-ink">
                      {para.trim()}
                    </p>
                  ))}
                <p className="text-xs text-faint">Our own bio, written for Verses Across.</p>
              </section>
            )}

            <section className="space-y-2">
              {p.summary ? (
                p.bio ? (
                  <details className="rounded-xl border border-line bg-panel p-3 text-sm">
                    <summary className="cursor-pointer font-medium text-ink">From Wikipedia</summary>
                    <p className="mt-2 leading-relaxed text-muted">{p.summary.text}</p>
                    <p className="mt-2 text-xs text-faint">
                      From{" "}
                      <a href={p.summary.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
                        {p.summary.source}: {p.summary.title} ↗
                      </a>{" "}
                      (CC BY-SA 4.0)
                    </p>
                  </details>
                ) : (
                  <>
                    <p className="font-serif text-lg leading-relaxed text-ink">{p.summary.text}</p>
                    <p className="text-xs text-faint">
                      From{" "}
                      <a href={p.summary.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
                        {p.summary.source}: {p.summary.title} ↗
                      </a>{" "}
                      (CC BY-SA 4.0)
                    </p>
                  </>
                )
              ) : (
                !p.bio && <p className="text-muted">No summary yet.</p>
              )}
            </section>

            <section className="space-y-2">
              <h2 className="border-b border-line pb-1 font-serif text-xl font-semibold text-ink">Mentioned in</h2>
              {p.mentions.length ? <Mentions list={p.mentions} /> : <p className="text-sm text-muted">Not named in a published article yet.</p>}
            </section>

            {p.review.length > 0 && (
              <section className="space-y-2">
                <h2 className="border-b border-line pb-1 font-serif text-xl font-semibold text-ink">
                  In review <span className="text-sm font-normal text-faint">(not public yet)</span>
                </h2>
                <Mentions list={p.review} />
              </section>
            )}

            {p.works.length > 0 && (
              <section className="space-y-2">
                <h2 className="border-b border-line pb-1 font-serif text-xl font-semibold text-ink">Read their work</h2>
                <ul className="space-y-2">
                  {p.works.map((w) => (
                    <li key={`${w.work}/${w.book}/${w.version ?? ""}`}>
                      <Link
                        href={readHref({ work: w.work, book: w.book, chapter: w.chapter }, w.version ? [w.version] : undefined)}
                        className="font-medium text-accent hover:underline"
                      >
                        {w.title}
                      </Link>
                      {w.note && <span className="ml-2 text-sm text-muted">{w.note}</span>}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {p.summary && (
              <p className="text-sm">
                <a href={p.summary.url} target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2">
                  {p.name} on {p.summary.source} ↗
                </a>
              </p>
            )}
          </>
        )}
      </div>
    </main>
  );
}

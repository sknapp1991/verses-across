"use client";
/**
 * People in the articles (the private lab, my brother, hub b81ba4ff: the start of a future "HistoryAcross"): every
 * name the articles' study guides know, A to Z and searchable by name and other spellings, each with a profile: who
 * they were (Wikipedia's summary, credited and linked, CC BY-SA 4.0), the articles that name them and at which depths
 * (articles still in review apart), their works in our library, and the Wikipedia page. Data: src/lib/people-data.ts
 * (scripts/build-people.mts). Loaded only after the founder check (founder-gate.tsx). Plain code for old Safari.
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import { readHref } from "@/lib/catalog";
import { DEPTH_LABEL } from "@/lib/articles";
import { PEOPLE_PATH } from "@/lib/private-lab";
import { PEOPLE } from "@/lib/people-data";
import type { Person, PersonMention } from "@/lib/people";
import { LabTopBar } from "./lab-top-bar";

const field = "min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-ink";

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
/** Sorted and filed by the name itself: "al-Khidr" under K. */
const sortKey = (p: Person) => fold(p.name).replace(/^al-/, "");
const SORTED = PEOPLE.slice().sort((a, b) => (sortKey(a) < sortKey(b) ? -1 : sortKey(a) > sortKey(b) ? 1 : 0));
const letterOf = (p: Person) => sortKey(p).charAt(0).toUpperCase();
const profileHref = (p: Person) => `${PEOPLE_PATH}/${p.slug}`;
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** The index: A to Z, with a search over names and other spellings. */
export function PeopleView() {
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const words = fold(q).split(/\s+/).filter(Boolean);
    const list = SORTED.filter((p) => {
      if (!words.length) return true;
      const hay = fold([p.name].concat(p.aka).join(" "));
      return words.every((w) => hay.indexOf(w) >= 0);
    });
    const out: { letter: string; people: Person[] }[] = [];
    for (const p of list) {
      const l = letterOf(p);
      if (!out.length || out[out.length - 1].letter !== l) out.push({ letter: l, people: [] });
      out[out.length - 1].people.push(p);
    }
    return out;
  }, [q]);
  const count = groups.reduce((n, g) => n + g.people.length, 0);

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">People in the articles</h1>
          <p className="text-muted">
            The people, gods and figures the articles name, each with a short profile: who they were, the articles that mention them, and their works in
            the library. A first version: {plural(PEOPLE.length, "profile")}.
          </p>
        </header>

        <label className="block space-y-1 text-sm">
          <span className="text-muted">Search</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="A name, or another spelling (Hume, Apep…)" className={field} />
        </label>

        {groups.length > 1 && (
          <nav aria-label="Letters" className="flex flex-wrap gap-1.5">
            {groups.map((g) => (
              <a key={g.letter} href={`#letter-${g.letter}`} className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-line bg-panel px-2 text-sm text-ink hover:bg-raised">
                {g.letter}
              </a>
            ))}
          </nav>
        )}

        {count === 0 ? (
          <p className="text-muted">No one by that name yet.</p>
        ) : (
          <div className="space-y-5">
            {groups.map((g) => (
              <section key={g.letter} id={`letter-${g.letter}`} aria-label={g.letter} className="space-y-2">
                <h2 className="border-b border-line pb-1 font-serif text-xl font-semibold text-ink">{g.letter}</h2>
                <ul className="divide-y divide-line">
                  {g.people.map((p) => (
                    <li key={p.slug}>
                      <Link href={profileHref(p)} className="block rounded-lg px-1 py-2.5 hover:bg-raised">
                        <span className="font-medium text-ink">{p.name}</span>
                        {p.aka.length > 0 && <span className="ml-2 text-sm text-faint">{p.aka.join(", ")}</span>}
                        <span className="block text-xs text-muted">
                          {p.mentions.length ? plural(p.mentions.length, "article") : "No published article yet"}
                          {p.review.length ? ` · ${p.review.length} in review` : ""}
                          {p.works.length ? ` · ${plural(p.works.length, "work")} in the library` : ""}
                        </span>
                      </Link>
                    </li>
                  ))}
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
            <header className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">People in the articles</p>
              <h1 className="font-serif text-3xl font-semibold text-ink">{p.name}</h1>
              {p.aka.length > 0 && <p className="text-sm text-faint">Also written: {p.aka.join(", ")}</p>}
            </header>

            <section className="space-y-2">
              {p.summary ? (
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
              ) : (
                <p className="text-muted">No summary yet.</p>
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

/**
 * A tradition's landing page (my brother, hub 7de366c3): "if I don't know anything about Sikhism, I could click it and
 * it would load a uniquely made homepage overviewing in detail, but segmented, clear and concise". One layout for every
 * tradition; each page wears its tradition's hue and a pattern from its decorative art (globals.css .trad-landing).
 * Server-rendered inside the reading frame (/read?tradition=<id>); the notable passages are read from the site's own
 * texts, in each work's default version, so they always match what the reader opens.
 */
import Link from "next/link";
import {
  catalog,
  chapterTitle,
  DEFAULT_VERSIONS,
  findBook,
  getVersion,
  serverReadHref,
} from "@/lib/catalog";
import { findRefs } from "@/lib/refs";
import { loadChapterServer } from "@/lib/seo";
import { TraditionNav } from "@/components/tradition-nav";
import { doorwayHref, doorwayOfTradition, START_HERE_PATH } from "@/lib/tradition-doorways";
import { GUIDE_TRADS, startHref } from "@/lib/start-guide";
import { BackLink, PageChrome } from "@/components/page-chrome";
import { SITE_SIDE } from "@/lib/site";
import { doorwayPath, doorwaysOf } from "@/lib/restricted-doorways";
import { TradFigures } from "@/components/trad-figures";
import type { TradPoint, TradRef, TraditionPage } from "@/lib/traditions";

/** The verse text of a reference ("16", or a range "1-2"), from the work's default version. */
async function passageText(
  r: TradRef,
): Promise<{ text: string; abbr: string } | null> {
  const version = DEFAULT_VERSIONS[r.work]?.[0];
  if (!version) return null;
  const ch = await loadChapterServer(r.work, version, r.book, r.chapter);
  if (!ch) return null;
  const [a, b] = r.verse.split("-").map((x) => x.trim());
  const nums = ch.verses.map((v) => String(v.v));
  const from = nums.indexOf(a);
  const to = b ? nums.indexOf(b) : from;
  if (from < 0 || to < from) return null;
  const text = ch.verses
    .slice(from, to + 1)
    .map((v) => v.t)
    .join(" ")
    .replace(/\u0001/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return { text, abbr: getVersion(version)?.abbr ?? version };
}

const href = (work: string, book: string, chapter: number, verse?: string) =>
  serverReadHref(
    { work, book, chapter },
    DEFAULT_VERSIONS[work] ?? [],
    verse?.split("-")[0],
  );

/**
 * Text with its references made into reader links ("Analects 7.1", "Yasna 28"; my brother, hub 6cd64bea): found by the
 * site's own reference finder, linked only when the book and chapter exist here.
 */
function Linked({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const r of findRefs(text)) {
    const b = findBook(r.ref.work, r.ref.book);
    if (!b?.chapters || r.ref.chapter < 1 || r.ref.chapter > b.chapters || r.start < at) continue;
    out.push(text.slice(at, r.start));
    out.push(
      <Link
        key={r.start}
        href={href(r.ref.work, r.ref.book, r.ref.chapter, r.verse)}
        className="font-medium underline decoration-1 underline-offset-2"
        style={{ color: "var(--tc, var(--accent))" }}
      >
        {text.slice(r.start, r.end)}
      </Link>,
    );
    at = r.end;
  }
  out.push(text.slice(at));
  return <>{out}</>;
}

/**
 * The page's own scroll box (TraditionNav finds it by data-trad-scroll): in the app, over the main area (as Home has:
 * the frame's <main> does not scroll; without it opening a tradition in the menu slid the top bar away, my brother,
 * hub 34737874); at the hub's own address, the page itself with the info pages' top bar.
 */
function Scroll({ hub, children }: { hub: boolean; children: React.ReactNode }) {
  if (hub)
    return (
      <main data-trad-scroll className="h-app overflow-y-auto overflow-x-hidden overscroll-contain bg-paper text-muted">
        <PageChrome fallback={START_HERE_PATH} />
        {children}
      </main>
    );
  return (
    <div data-trad-scroll className="absolute inset-0 overflow-y-auto overscroll-contain bg-paper">
      {children}
    </div>
  );
}

export function Heading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div className="mb-3 scroll-mt-32" id={id}>
      <h2 className="font-serif text-xl font-semibold text-ink md:text-2xl">
        {children}
      </h2>
      <div className="trad-rule mt-1.5 w-24" />
    </div>
  );
}

function Points({ points }: { points: TradPoint[] }) {
  return (
    <dl className="grid gap-2.5 sm:grid-cols-2">
      {points.map((p) => (
        <div
          key={p.term}
          className="rounded-xl border border-line bg-panel px-4 py-3"
        >
          <dt className="font-semibold text-ink">{p.term}</dt>
          <dd className="mt-0.5 text-sm leading-relaxed text-muted">
            <Linked text={p.text} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Branches as a family tree (my brother, hub 6cd64bea, Dec 12: "show this as a vertical branch/split like a family
 * tree in mobile version, instead of just scrollable boxes"): the trunk (the tradition's root) at the top, each branch
 * on a twig with its "when", and the ones that split from a branch indented under it (data: `parent`, `when`).
 */
/** A branch's small round painting (decorative: the name sits right beside it). */
const Pic = ({ src, size }: { src?: string; size: number }) =>
  src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={size} height={size} loading="lazy" decoding="async" className="shrink-0 rounded-full border border-line object-cover" style={{ width: size, height: size }} />
  ) : null;

function Tree({ root, rootImg, points }: { root: string; rootImg?: string; points: TradPoint[] }) {
  const byTerm = new Map(points.map((p) => [p.term, p]));
  // a branch's parent, if its chain reaches the trunk; a misspelt parent or a loop puts it on the trunk instead
  const up = (p: TradPoint): string | undefined => {
    let at: TradPoint | undefined = p;
    for (let i = 0; at?.parent && i <= points.length; i++) {
      at = byTerm.get(at.parent);
      if (!at) return undefined;
      if (!at.parent) return p.parent;
    }
    return at && !at.parent ? p.parent : undefined;
  };
  const kids = (parent: string | undefined) => points.filter((p) => up(p) === parent);
  const branch = (parent: string | undefined): React.ReactNode => {
    const list = kids(parent);
    if (!list.length) return null;
    return (
      <ul>
        {list.map((p) => (
          <li key={p.term}>
            <div className="flex gap-3 rounded-xl border border-line bg-panel px-3.5 py-2.5">
              <Pic src={p.img} size={48} />
              <div className="min-w-0">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-semibold text-ink">{p.term}</span>
                {p.when && (
                  <span className="text-xs font-medium" style={{ color: "var(--tc, var(--accent))" }}>
                    {p.when}
                  </span>
                )}
              </p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted">
                <Linked text={p.text} />
              </p>
              </div>
            </div>
            {branch(p.term)}
          </li>
        ))}
      </ul>
    );
  };
  return (
    <div className="trad-tree">
      <p
        className="tc-tint inline-flex items-center gap-2 rounded-full py-1 pr-3 text-sm font-semibold text-ink"
        style={{ paddingLeft: rootImg ? 4 : 12 }}
      >
        <Pic src={rootImg} size={36} />
        {root}
      </p>
      <div className="ml-3 pt-2">
        {branch(undefined)}
      </div>
    </div>
  );
}

const Paras = ({ text }: { text: string }) => (
  <div className="space-y-3 leading-relaxed text-ink">
    {text.split(/\n\n+/).map((p, i) => (
      <p key={i}>
        <Linked text={p} />
      </p>
    ))}
  </div>
);

/**
 * `hub`: the page at its own address, /traditions/<id> (src/app/traditions/[id]): a page of its own (not inside the
 * reading frame), with a way back to the list of traditions, and `children` (its texts, articles, themes and study
 * paths: tradition-hub.tsx) after "Start reading". In the app (/read?tradition=<id>) it is as my brother made it.
 */
export async function TraditionLanding({
  page,
  hub = false,
  more = [],
  children,
}: {
  page: TraditionPage;
  hub?: boolean;
  /** the chips for `children`'s sections in the "On this page" bar (after "Start reading") */
  more?: { id: string; title: string }[];
  children?: React.ReactNode;
}) {
  const religion = catalog.religions.find((r) => r.id === page.id);
  const passages = page.sections.find((s) => s.id === "passages");
  const texts =
    passages && "refs" in passages
      ? await Promise.all(passages.refs.map(passageText))
      : [];
  const nav = page.sections.map((s) => ({ id: s.id, title: s.title }));
  const door = doorwayOfTradition(page.id);

  return (
    // its own scroll box, as Home has (the frame's <main> does not scroll: without it the whole window scrolled, and
    // opening a tradition in the menu slid the top bar away; my brother, hub 34737874)
    <Scroll hub={hub}>
      <article
        data-trad={page.id}
        className="trad-landing mx-auto w-full max-w-4xl pb-16"
      >
        {/* ---- hero ---- */}
        <header className="trad-hero rounded-b-3xl px-5 pb-8 pt-10 md:px-10 md:pt-14">
          {hub && (
            <BackLink fallback={START_HERE_PATH} className="mb-3 text-sm leading-8 text-muted underline underline-offset-2 hover:text-ink">
              ← All traditions
            </BackLink>
          )}
          <p
            className="text-xs font-semibold uppercase tracking-[0.18em]"
            style={{ color: "var(--tc, var(--accent))" }}
          >
            A tradition in brief
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-ink md:text-5xl">
            {page.name}
          </h1>
          <p className="mt-3 max-w-2xl text-lg leading-snug text-muted">
            {page.tagline}
          </p>
          {door && (
            <Link
              href={doorwayHref(door, SITE_SIDE)}
              className="mt-4 inline-flex min-h-11 items-center rounded-full border-2 bg-panel px-4 py-1.5 text-sm font-semibold text-ink"
              style={{ borderColor: "var(--tc, var(--accent))" }}
            >
              New to {door.newTo}? Start here →
            </Link>
          )}
          <dl className="mt-6 grid grid-cols-2 gap-2 md:grid-cols-3">
            {page.glance.map((g) => (
              <div
                key={g.label}
                className="rounded-xl border border-line bg-panel/85 px-3 py-2 backdrop-blur-sm"
              >
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">
                  {g.label}
                </dt>
                <dd className="mt-0.5 text-sm font-medium leading-snug text-ink">
                  {g.value}
                </dd>
              </div>
            ))}
          </dl>
        </header>

        {/* ---- on this page ---- */}
        <TraditionNav
          trad={page.id}
          items={[...nav, { id: "start", title: "Start reading" }, ...more]}
        />

        <div className="space-y-12 px-5 pt-8 md:px-10">
          <section aria-label="Overview">
            <Paras text={page.intro} />
          </section>

          {page.sections.map((s) => (
            <section key={s.id} aria-labelledby={`${s.id}-h`}>
              <Heading id={s.id}>
                <span id={`${s.id}-h`}>{s.title}</span>
              </Heading>
              {s.id === "branches" ? (
                <Tree root={s.root ?? page.name} rootImg={s.rootImg} points={s.points} />
              ) : s.id === "figures" ? (
                <TradFigures
                  figures={s.points.map((p) => ({
                    term: p.term,
                    plain: p.text,
                    text: <Linked text={p.text} />,
                  }))}
                />
              ) : (
                "points" in s && <Points points={s.points} />
              )}
              {"body" in s && <Paras text={s.body} />}
              {s.id === "canon" && (
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {s.shelves.map((id) => {
                    const c = religion?.collections.find((x) => x.id === id);
                    // the whole group, not just its first book (hub 6cd64bea, Dec 12: "when i click the four books, it
                    // just loads one"): the card opens into the list of its books, each straight into the reader
                    const books = (c?.items ?? []).filter((i) => i.work);
                    if (!c || !books.length) return null;
                    return (
                      <li key={id}>
                        <details className="group rounded-xl border border-line bg-panel open:border-[var(--tc,var(--accent))]">
                          <summary className="cursor-pointer list-none px-4 py-3 [&::-webkit-details-marker]:hidden">
                            <span className="font-semibold text-ink">
                              {c.name}
                            </span>
                            <span className="ml-1.5 text-xs text-faint">
                              {books.length}{" "}
                              {books.length === 1 ? "book" : "books"}{" "}
                              <span className="inline-block transition-transform group-open:rotate-90">
                                ›
                              </span>
                            </span>
                            {c.about && (
                              <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-muted group-open:line-clamp-none">
                                {c.about}
                              </span>
                            )}
                          </summary>
                          <ul className="border-t border-line px-2 py-1.5">
                            {books.map((b) =>
                              b.status === "coming-soon" ? (
                                <li key={b.id} className="px-2 py-1.5 text-sm text-faint">
                                  {b.name} <span className="text-xs">(coming soon)</span>
                                </li>
                              ) : (
                                <li key={b.id}>
                                  <Link
                                    href={href(b.work!, b.id, 1)}
                                    className="block rounded-lg px-2 py-1.5 text-sm text-ink hover:bg-paper"
                                  >
                                    {b.name}{" "}
                                    <span style={{ color: "var(--tc, var(--accent))" }}>→</span>
                                  </Link>
                                </li>
                              ),
                            )}
                          </ul>
                        </details>
                      </li>
                    );
                  })}
                </ul>
              )}
              {s.id === "canon" && doorwaysOf(page.id).length > 0 && (
                <div className="mt-4">
                  <p className="text-sm font-semibold text-ink">Kept by their communities (about only, no text)</p>
                  <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                    {doorwaysOf(page.id).map((d) => (
                      <li key={d.id}>
                        <Link href={doorwayPath(d.id)} className="block h-full rounded-xl border border-dashed border-line bg-panel px-4 py-3 hover:border-[var(--tc,var(--accent))]">
                          <span className="font-semibold text-ink">{d.title} →</span>
                          <span className="mt-1 block text-xs leading-relaxed text-muted">{d.summary}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {s.id === "timeline" && (
                <ol
                  className="relative ml-2 space-y-4 border-l-2 pl-5"
                  style={{ borderColor: "var(--tc, var(--accent))" }}
                >
                  {s.events.map((e) => (
                    <li key={e.when + e.what} className="relative">
                      <span
                        aria-hidden
                        className="absolute -left-[1.72rem] top-1.5 h-3 w-3 rounded-full border-2 border-paper"
                        style={{ background: "var(--tc, var(--accent))" }}
                      />
                      <p className="text-sm font-semibold text-ink">{e.when}</p>
                      <p className="text-sm leading-relaxed text-muted">
                        <Linked text={e.what} />
                      </p>
                    </li>
                  ))}
                </ol>
              )}
              {s.id === "passages" && (
                <div className="grid gap-3">
                  {s.refs.map((r, i) => {
                    const t = texts[i];
                    const name = chapterTitle(
                      findBook(r.work, r.book),
                      r.chapter,
                      r.book,
                    );
                    return (
                      <figure
                        key={`${r.work}/${r.book}/${r.chapter}:${r.verse}`}
                        className="rounded-xl border border-line bg-panel px-5 py-4"
                      >
                        {t && (
                          <blockquote className="font-serif text-lg leading-relaxed text-ink">
                            “{t.text}”
                          </blockquote>
                        )}
                        <figcaption className="mt-2 flex flex-wrap items-baseline gap-x-2 text-sm">
                          <Link
                            href={href(r.work, r.book, r.chapter, r.verse)}
                            className="font-semibold underline-offset-2 hover:underline"
                            style={{ color: "var(--tc, var(--accent))" }}
                          >
                            {name}:{r.verse}
                          </Link>
                          {t && (
                            <span className="text-xs text-faint">{t.abbr}</span>
                          )}
                          <span className="basis-full text-muted">{r.why}</span>
                        </figcaption>
                      </figure>
                    );
                  })}
                </div>
              )}
            </section>
          ))}

          <section aria-labelledby="start-h">
            <Heading id="start">
              <span id="start-h">Start reading</span>
            </Heading>
            <ul className="grid gap-3 md:grid-cols-3">
              {page.startHere.map((s) => (
                <li key={s.label}>
                  <Link
                    href={href(s.work, s.book, s.chapter)}
                    className="flex h-full flex-col rounded-xl border-2 px-4 py-3 hover:bg-panel"
                    style={{ borderColor: "var(--tc, var(--accent))" }}
                  >
                    <span className="font-semibold text-ink">{s.label} →</span>
                    <span className="mt-1 text-sm leading-relaxed text-muted">
                      {s.why}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {/* (Dec 29) the newcomers' guide for this tradition's main text: which version, where to begin (src/app/start) */}
            {GUIDE_TRADS.has(page.id) && SITE_SIDE === "scriptures" && (
              <p className="mt-3 text-sm">
                New to reading it?{" "}
                <Link href={startHref(page.id)} prefetch={false} className="font-medium underline underline-offset-2 hover:text-ink" style={{ color: "var(--tc, var(--accent))" }}>
                  Which version to read, where to begin, and how to keep going
                </Link>
              </p>
            )}
          </section>

          {children}

          <footer className="border-t border-line pt-4 text-xs leading-relaxed text-faint">
            <p>
              An overview written for this site in neutral terms and
              fact-checked; traditions describe themselves in many ways, and
              this is a starting point, not the last word. Passages are shown in
              the site&rsquo;s default version.
            </p>
            <p className="mt-2 font-semibold text-muted">Sources</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {page.sources.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </footer>
        </div>
      </article>
    </Scroll>
  );
}

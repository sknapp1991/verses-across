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

function Heading({ id, children }: { id: string; children: React.ReactNode }) {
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

const Paras = ({ text }: { text: string }) => (
  <div className="space-y-3 leading-relaxed text-ink">
    {text.split(/\n\n+/).map((p, i) => (
      <p key={i}>
        <Linked text={p} />
      </p>
    ))}
  </div>
);

export async function TraditionLanding({ page }: { page: TraditionPage }) {
  const religion = catalog.religions.find((r) => r.id === page.id);
  const passages = page.sections.find((s) => s.id === "passages");
  const texts =
    passages && "refs" in passages
      ? await Promise.all(passages.refs.map(passageText))
      : [];
  const nav = page.sections.map((s) => ({ id: s.id, title: s.title }));

  return (
    // its own scroll box, as Home has (the frame's <main> does not scroll: without it the whole window scrolled, and
    // opening a tradition in the menu slid the top bar away; my brother, hub 34737874)
    <div
      data-trad-scroll
      className="absolute inset-0 overflow-y-auto overscroll-contain bg-paper"
    >
      <article
        data-trad={page.id}
        className="trad-landing mx-auto w-full max-w-4xl pb-16"
      >
        {/* ---- hero ---- */}
        <header className="trad-hero rounded-b-3xl px-5 pb-8 pt-10 md:px-10 md:pt-14">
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
          items={[...nav, { id: "start", title: "Start reading" }]}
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
              {"points" in s && <Points points={s.points} />}
              {"body" in s && <Paras text={s.body} />}
              {s.id === "canon" && (
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {s.shelves.map((id) => {
                    const c = religion?.collections.find((x) => x.id === id);
                    const first = c?.items.find(
                      (i) => i.work && i.status !== "coming-soon",
                    );
                    if (!c || !first?.work) return null;
                    return (
                      <li key={id}>
                        <Link
                          href={href(first.work, first.id, 1)}
                          className="block rounded-xl border border-line bg-panel px-4 py-3 hover:border-[var(--tc,var(--accent))]"
                        >
                          <span className="font-semibold text-ink">
                            {c.name}
                          </span>
                          <span className="ml-1.5 text-xs text-faint">
                            {c.items.length}{" "}
                            {c.items.length === 1 ? "book" : "books"} →
                          </span>
                          {c.about && (
                            <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-muted">
                              {c.about}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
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
          </section>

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
    </div>
  );
}

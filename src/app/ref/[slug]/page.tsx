import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { serverReadHref } from "@/lib/catalog";
import { findRefs } from "@/lib/refs";
import { pageMetadata } from "@/lib/page-meta";
import { CONFIDENCE_WORDS, REF_KIND_LABEL, REF_PUBLIC, refHref, refShard, type RefEntry, type RefIndex, type RefIndexRow, type RefLink, type RefSeeAlso, type RefShard } from "@/lib/ref";
import index from "../../../../public/ref/index.json";
import seeAlso from "../../../../data/kb/see-also.json";

/**
 * A reference entry (docs/knowledge-base-plan.md section 5; roadmap OL step 2): our own summary of a person or place,
 * its key passages, and "what links here" (articles, themes, study paths, doorways and the verses that name it), all
 * built ahead of time by scripts/kb/build.mts, so the page is static and keeps working offline once opened (sw.js).
 * Server-rendered from the entry's shard; no client code of its own. While REF_PUBLIC is false (src/lib/ref.ts) the
 * pages are noindex and out of the sitemap, and only a founder's device links to them.
 */
const ROWS = (index as RefIndex).rows;
const SEE_ALSO = (seeAlso as unknown as RefSeeAlso).n;
type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return ROWS.map((r) => ({ slug: r.s }));
}
export const dynamicParams = false;

async function entryOf(slug: string): Promise<RefEntry | null> {
  if (!ROWS.some((r) => r.s === slug)) return null;
  const shard = (await import(`../../../../public/ref/e/${refShard(slug)}.json`)).default as RefShard;
  return shard[slug] ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const e = await entryOf(slug);
  if (!e) return {};
  return {
    ...pageMetadata({ title: e.name, description: `${e.line}.`, path: `/ref/${e.slug}`, type: "article" }),
    ...(REF_PUBLIC ? {} : { robots: { index: false, follow: false } }),
  };
}

const a = "text-accent underline-offset-2 hover:underline";

/** "es" → "Spanish", "zh-hans" → "Simplified Chinese" (the code itself if the runtime can't name it). */
function languageName(code: string): string {
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code.replace(/^zh-hans$/, "zh-Hans").replace(/^zh-hant$/, "zh-Hant")) ?? code;
  } catch {
    return code;
  }
}

/** "Genesis 12:8" as a link into the reader (plain text when it isn't a reference we know). */
function Verse({ text }: { text: string }) {
  const r = findRefs(text, "bible")[0];
  if (!r || r.start !== 0) return <>{text}</>;
  return (
    <Link href={serverReadHref(r.ref, undefined, r.verse)} className={a}>
      {text}
    </Link>
  );
}

function LinkList({ id, title, links }: { id: string; title: string; links: RefLink[] }) {
  if (!links.length) return null;
  return (
    <section aria-labelledby={id} className="space-y-1">
      <h3 id={id} className="text-sm font-semibold text-ink">
        {title}
      </h3>
      <ul className="space-y-1 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className={a}>
              {l.title}
            </Link>
            {l.note && <span className="text-faint"> · {l.note}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * "See also": the entries nearest this one by meaning (data/kb/see-also.json, built offline by scripts/kb/see-also.py),
 * as quiet chips. Nothing when it has none above the threshold, or when a neighbour isn't in this build's index.
 */
function SeeAlso({ slug }: { slug: string }) {
  const rows = (SEE_ALSO[slug] ?? [])
    .map(([s]) => ROWS.filter((r) => r.s === s)[0])
    .filter((r): r is RefIndexRow => !!r);
  if (!rows.length) return null;
  return (
    <section aria-labelledby="see-also" className="space-y-2 border-t border-line pt-4">
      <h2 id="see-also" className="text-xs font-semibold uppercase tracking-wide text-faint">
        See also
      </h2>
      <ul className="flex flex-wrap gap-2">
        {rows.map((r) => (
          <li key={r.s}>
            <Link
              href={refHref(r.s)}
              className="inline-flex min-h-11 items-center rounded-full border border-line bg-panel px-4 text-sm text-accent hover:bg-raised"
            >
              {r.n}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function RefPage({ params }: Props) {
  if (SITE_SIDE !== "scriptures") notFound();
  const { slug } = await params;
  const e = await entryOf(slug);
  if (!e) notFound();
  const L = e.links;
  const anyLinks = L.articles.length + L.themes.length + L.paths.length + L.doorways.length + L.verses.length > 0;
  const labels = Object.entries(e.labels);
  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <article className="mx-auto max-w-3xl space-y-6 px-4 pb-16 pt-8 leading-relaxed md:px-8">
        <header className="space-y-2">
          <Link href="/ref" className="text-sm underline-offset-2 hover:text-ink hover:underline">
            ← Reference
          </Link>
          <p className="text-xs font-semibold uppercase tracking-wide text-faint">
            {REF_KIND_LABEL[e.kind]} · {e.tradition}
          </p>
          <h1 className="font-serif text-3xl font-semibold text-ink">{e.name}</h1>
          <p className="text-ink">{e.line}.</p>
          {e.aka.length > 0 && <p className="text-sm text-faint">Also called: {e.aka.join(", ")}</p>}
        </header>

        <p className="text-ink">{e.summary}</p>

        {(e.facts.modern || e.facts.dates || e.facts.era) && (
          <dl className="space-y-1 text-sm">
            {e.facts.modern && (
              <div>
                <dt className="inline font-semibold text-ink">Today: </dt>
                <dd className="inline">
                  {e.facts.modern} (identification {CONFIDENCE_WORDS[e.facts.confidence ?? 0]})
                </dd>
              </div>
            )}
            {e.facts.dates && (
              <div>
                <dt className="inline font-semibold text-ink">Dates: </dt>
                <dd className="inline">{e.facts.dates}</dd>
              </div>
            )}
            {e.facts.era && (
              <div>
                <dt className="inline font-semibold text-ink">When: </dt>
                <dd className="inline">{e.facts.era}</dd>
              </div>
            )}
          </dl>
        )}

        {(e.refs.length > 0 || e.works.length > 0) && (
          <section aria-labelledby="in-the-texts" className="space-y-2">
            <h2 id="in-the-texts" className="font-serif text-xl font-semibold text-ink">
              In the texts
            </h2>
            {e.refs.length > 0 && (
              <p className="text-sm">
                Key passages:{" "}
                {e.refs.map((r, i) => (
                  <span key={r}>
                    {i > 0 && ", "}
                    <Verse text={r} />
                  </span>
                ))}
              </p>
            )}
            <LinkList id="works" title="Their writings in our library" links={e.works} />
          </section>
        )}

        {anyLinks && (
          <section aria-labelledby="links-here" className="space-y-4 border-t border-line pt-4">
            <h2 id="links-here" className="font-serif text-xl font-semibold text-ink">
              What links here
            </h2>
            <LinkList id="links-articles" title="Articles" links={L.articles} />
            <LinkList id="links-themes" title="Themes" links={L.themes} />
            <LinkList id="links-paths" title="Study paths" links={L.paths} />
            <LinkList id="links-doorways" title="Doorways" links={L.doorways} />
            {L.verses.length > 0 && (
              <section aria-labelledby="links-verses" className="space-y-1">
                <h3 id="links-verses" className="text-sm font-semibold text-ink">
                  {e.kind === "place" ? `Verses that name it (${L.versesTotal})` : "Verses"}
                </h3>
                <p className="text-sm">
                  {L.verses.map((r, i) => (
                    <span key={r}>
                      {i > 0 && ", "}
                      <Verse text={r} />
                    </span>
                  ))}
                  {L.versesTotal > L.verses.length && <span className="text-faint">, and {L.versesTotal - L.verses.length} more</span>}
                </p>
              </section>
            )}
          </section>
        )}

        <SeeAlso slug={e.slug} />

        {labels.length > 0 && (
          <details className="text-sm">
            <summary className="cursor-pointer font-semibold text-ink">Names in other languages</summary>
            <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">
              {labels.map(([lang, name]) => (
                <li key={lang}>
                  <span className="text-faint">{languageName(lang)}</span>{" "}
                  <span lang={lang} dir="auto">
                    {name}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}

        <footer className="space-y-1 border-t border-line pt-4 text-xs text-faint">
          <p>
            {e.written === "bio"
              ? "Our own bio, written for Verses Across."
              : "Our own summary, written with AI help from the sources below and checked against the Bible text. It can still be wrong."}{" "}
            {e.kind === "place" ? "This summary is free to reuse (CC0); the place data keeps its credit below." : "This summary is free to reuse (CC0)."}
          </p>
          <p>Sources: {e.sources.join("; ")}.</p>
          {e.credits.length > 0 && <p>Credits: {e.credits.join("; ")}.</p>}
          <p>Spotted a mistake? Tell us with Feedback, in Settings → About &amp; help.</p>
        </footer>
      </article>
    </main>
  );
}

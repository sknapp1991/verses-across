import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink, PageChrome } from "@/components/page-chrome";
import { catalog, isLiteratureWork, serverReadHref } from "@/lib/catalog";
import { versionYear, workName } from "@/lib/landing";
import { languageDescription, languagePages, languageTitle, LANGUAGES_PATH, nativeShown, scriptLabel, scriptNote } from "@/lib/language-pages";
import { bibleSummary, versionScope } from "@/lib/language-scopes";
import { pageMetadata } from "@/lib/page-meta";
import { reuseOf } from "@/lib/reuse";
import type { Version } from "@/lib/schema";
import { SITE_NAME, SITE_SIDE } from "@/lib/site";

/**
 * /languages/<code> (Dec 30, the owner's yes): every version in one language on this site, across works, so someone
 * searching for the Bible (or another text) in their own language finds it. Each version: its name, what it covers
 * (src/lib/language-pages.ts describeScope; worked out ahead of time: language-scopes.ts), its licence in a line,
 * "Start reading" and, where we may pass it on, "Reuse this text". A language written in two scripts gets a section
 * per script. Built ahead of time (every language of this site; any other code is a 404) from the catalog and
 * data/language-scopes.json (scripts/build-language-scopes.mts): no text files are read while it builds.
 */
type Props = { params: Promise<{ code: string }> };

const PAGES = languagePages(SITE_SIDE);
const pageOf = (slug: string) => PAGES.find((p) => p.slug === slug);

export function generateStaticParams() {
  return PAGES.map((p) => ({ code: p.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = pageOf((await params).code);
  if (!p) return {};
  const b = bibleSummary(p);
  const title = languageTitle(p, SITE_SIDE, b.reach);
  return pageMetadata({ title, ogTitle: `${title} · ${SITE_NAME}`, description: languageDescription(p, SITE_SIDE, SITE_NAME, b.best), path: `${LANGUAGES_PATH}/${p.slug}` });
}

const a = "underline underline-offset-2 hover:text-ink";
const n = (x: number) => x.toLocaleString("en-US");
/** The works in the catalog's order (the Bible first on Verses Across). */
const WORK_ORDER = new Map(catalog.works.map((w, i) => [w.id, i]));

/** Library books are one work each: they share one group ("Books") rather than a heading per book. */
const LIT = "lit";
const groupOf = (v: Version) => (isLiteratureWork(v.work) ? LIT : v.work);
const groupName = (g: string) => (g === LIT ? "Books" : workName(g));

/** The versions of a page by work, in catalog order. */
function byWork(versions: readonly Version[]): [string, Version[]][] {
  const out = new Map<string, Version[]>();
  for (const v of [...versions].sort((x, y) => (WORK_ORDER.get(x.work) ?? 0) - (WORK_ORDER.get(y.work) ?? 0))) out.set(groupOf(v), [...(out.get(groupOf(v)) ?? []), v]);
  return [...out];
}

/**
 * How each version is shown: in full; over 60 versions (English on Verses Across), one line each; over 300 (English on
 * Library Across: a thousand books), just its name as a link to start reading and its year, plain links, so the page
 * stays light (each book's licence and "Reuse this text" are on its own page).
 */
type Mode = "full" | "compact" | "list";
const modeOf = (count: number): Mode => (count > 300 ? "list" : count > 60 ? "compact" : "full");

/** A name written in letters beyond Latin (a Cyrillic or Arabic title): it carries its language, for screen readers and fonts. */
const OWN_SCRIPT = /[^\u0000-\u02FF\u1E00-\u1EFF\u2000-\u206F\u2190-\u21FF]/;
const nameLang = (v: Version) => (OWN_SCRIPT.test(v.name) ? { lang: v.language, dir: v.dir } : {});

/** A gap filler shown in this version's column (our AI translation of books it lacks), if any. */
const gapFillOf = (id: string) => catalog.versions.find((g) => g.fillsGap?.of === id);

function Actions({ start, reuse, id }: { start: string | null; reuse: boolean; id: string }) {
  return (
    <>
      {start && (
        <Link href={start} prefetch={false} className="font-medium text-accent-text underline-offset-2 hover:underline">
          Start reading →
        </Link>
      )}
      {reuse && (
        <Link href={`/reuse/${id}`} prefetch={false} className={a}>
          Reuse this text
        </Link>
      )}
    </>
  );
}

function VersionItem({ v, deep, mode }: { v: Version; deep: boolean; mode: Mode }) {
  const H = deep ? "h4" : "h3";
  const s = versionScope(v);
  const reuse = reuseOf(v);
  const gap = gapFillOf(v.id);
  const start = s.start ? serverReadHref({ work: v.work, book: s.start.book, chapter: s.start.chapter }, [v.id]) : null;
  if (mode === "list")
    return (
      <li className="py-0.5 text-sm">
        {start ? (
          <a href={start} {...nameLang(v)} className="text-ink underline-offset-2 hover:underline">
            {v.name}
          </a>
        ) : (
          <span {...nameLang(v)}>{v.name}</span>
        )}{" "}
        · {versionYear(v)}
      </li>
    );
  if (mode === "compact")
    return (
      <li className="border-t border-line py-2 text-sm first:border-t-0">
        <span {...nameLang(v)} className="font-medium text-ink">
          {v.name}
        </span>{" "}
        · {versionYear(v)}
        {v.kind === "ai" ? " · AI translation" : ""}
        {s.line ? ` · ${s.line}` : ""} · {v.license}
        <span className="ml-3 inline-flex flex-wrap gap-x-4">
          <Actions start={start} reuse={reuse.ok} id={v.id} />
        </span>
      </li>
    );
  return (
    <li className="border-t border-line py-4 first:border-t-0 first:pt-1">
      <H className="font-serif text-lg font-semibold leading-snug text-ink">
        <span {...nameLang(v)}>{v.name}</span>
        {v.abbr && v.abbr !== v.name && <span className="ml-2 align-middle text-xs font-normal tracking-wide text-faint">{v.abbr}</span>}
      </H>
      <p className="text-sm">
        {versionYear(v)}
        {v.translator ? ` · ${v.translator}` : ""}
        {v.kind === "ai" ? " · AI translation" : ""}
      </p>
      {s.line && <p className="mt-1 text-sm text-ink">{s.line}</p>}
      {gap && (
        <p className="mt-1 text-sm">
          The books it lacks ({gap.fillsGap!.books.length}) can be read beside it in our own labelled AI translation.
        </p>
      )}
      <p className="mt-1 text-sm">Licence: {v.license}</p>
      <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <Actions start={start} reuse={reuse.ok} id={v.id} />
      </p>
    </li>
  );
}

export default async function LanguagePageView({ params }: Props) {
  const p = pageOf((await params).code);
  if (!p) notFound();
  const native = nativeShown(p);
  const works = byWork(p.versions);
  const scripts = p.codes.length > 1 || p.codes.some((c) => scriptLabel(c));
  const title = languageTitle(p, SITE_SIDE, bibleSummary(p).reach).replace(/ — .*$/, "");
  const mode = modeOf(p.versions.length);
  const workCount = new Set(p.versions.map((v) => v.work)).size;
  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <PageChrome fallback={LANGUAGES_PATH} />
      <div className="mx-auto max-w-3xl space-y-8 px-4 pb-16 pt-8 leading-relaxed md:px-8">
        <header className="space-y-2">
          <BackLink fallback={LANGUAGES_PATH} className={`text-sm ${a}`}>
            ← Back
          </BackLink>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">
            <Link href={LANGUAGES_PATH} className="underline-offset-2 hover:underline">
              Languages
            </Link>
          </p>
          <h1 className="font-serif text-3xl font-semibold leading-tight text-ink md:text-4xl">{title}</h1>
          {native && (
            <p className="font-serif text-2xl text-ink">
              <span lang={p.lang} dir={p.dir} className="lang-name">
                {native}
              </span>
            </p>
          )}
          <p>
            {`${n(p.versions.length)} ${p.versions.length === 1 ? "text" : "texts"} in ${p.name}${scriptNote(p) ? `, ${scriptNote(p)}` : ""} on ${SITE_NAME}${workCount > 1 ? `, from ${n(workCount)} works` : ""}, free to read.`} Each says{" "}
            {mode === "list" ? "where to start: each title opens its first chapter, and each book’s page has its licence." : "what it covers, its licence and where to start."}
          </p>
        </header>

        {works.map(([work, versions]) => {
          // a language in two scripts: a heading per script inside the work
          const sections = scripts ? p.codes.map((c) => [c, versions.filter((v) => v.language === c)] as const).filter(([, vs]) => vs.length) : [[p.codes[0], versions] as const];
          return (
            <section key={work} aria-labelledby={`w-${work}`} className="space-y-2">
              <h2 id={`w-${work}`} className="border-b border-line pb-1 font-serif text-2xl font-semibold text-ink">
                {groupName(work)}
              </h2>
              {sections.map(([code, vs]) => (
                <div key={code}>
                  {scripts && scriptLabel(code) && <h3 className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-faint">{scriptLabel(code)}</h3>}
                  <ul>
                    {vs.map((v) => (
                      <VersionItem key={v.id} v={v} deep={!!(scripts && scriptLabel(code))} mode={mode} />
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          );
        })}

        <p className="border-t border-line pt-4 text-sm">
          <Link href={LANGUAGES_PATH} className={a}>
            Every language on {SITE_NAME}
          </Link>
          {" · "}
          <Link href="/reuse" className={a}>
            Take a text and build your own
          </Link>
        </p>
      </div>
    </main>
  );
}

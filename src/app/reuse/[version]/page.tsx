import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink, PageChrome } from "@/components/page-chrome";
import { ReuseBox } from "@/components/reuse-box";
import { getVersion, sideOfWork } from "@/lib/catalog";
import { workLandingPath, workName, versionYear } from "@/lib/landing";
import { getLanguage } from "@/lib/languages";
import { languagePathOf } from "@/lib/language-pages";
import { pageMetadata } from "@/lib/page-meta";
import { reuseOf } from "@/lib/reuse";
import { SITE_SIDE } from "@/lib/site";

/**
 * /reuse/<version>: one version's "Reuse this text" (src/components/reuse-box.tsx): downloads, licence, the credit to
 * copy, its fixes. Linked from the version's credits on its work's page and in the reader. Rendered per request (it
 * reads nothing but the catalog; ~500 small pages aren't worth building ahead), kept an hour by shared caches
 * (next.config.ts), and left out of search results: the work's own page is the one to find.
 */
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ version: string }> };

function versionOf(id: string) {
  const v = getVersion(id);
  return v && sideOfWork(v.work) === SITE_SIDE ? v : undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const v = versionOf((await params).version);
  if (!v) notFound();
  return {
    ...pageMetadata({
      title: `Reuse ${v.abbr}: ${v.name}`,
      description: reuseOf(v).ok
        ? `Download ${v.name} whole, with its licence and the credit to copy.`
        : `Why ${v.name} can't be downloaded here, and where to find it.`,
      path: `/reuse/${v.id}`,
    }),
    robots: { index: false, follow: true },
  };
}

const a = "underline underline-offset-2 hover:text-ink";

export default async function ReuseVersionPage({ params }: Props) {
  const v = versionOf((await params).version);
  if (!v) notFound();
  const work = workLandingPath(v.work);
  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <PageChrome fallback="/reuse" />
      <div className="mx-auto max-w-3xl space-y-6 px-4 pb-16 pt-8 leading-relaxed md:px-8">
        <header className="space-y-2">
          <BackLink fallback="/reuse" className={`text-sm ${a}`}>
            ← Back
          </BackLink>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">Reuse this text</p>
          <h1 className="font-serif text-3xl font-semibold leading-tight text-ink">{v.name}</h1>
          <p className="text-sm">
            {v.abbr} ·{" "}
            <Link href={languagePathOf(v)} prefetch={false} className={a}>
              {getLanguage(v.language).name}
            </Link>{" "}
            · {versionYear(v)}
            {v.kind === "ai" ? " · AI translation" : ""} · {workName(v.work)}
            {work && (
              <>
                {" · "}
                <Link href={work} prefetch={false} className={a}>
                  Read it
                </Link>
              </>
            )}
          </p>
        </header>
        <ReuseBox v={v} />
        {v.kind === "ai" && (
          <p className="text-sm">
            How it was made and checked, and its known limits:{" "}
            <Link href="/about/ai-translations" className={a}>
              how we make our AI translations
            </Link>
            .
          </p>
        )}
        <p className="border-t border-line pt-4 text-sm">
          Everything else you can take (all the texts at once, our data, the code), and how to tell us about a mistake:{" "}
          <Link href="/reuse" className={a}>
            take it and build your own
          </Link>
          .
        </p>
      </div>
    </main>
  );
}

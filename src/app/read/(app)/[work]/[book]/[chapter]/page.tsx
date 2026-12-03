import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { ReaderFallback, ReaderView } from "@/components/reader";
import { ChapterSeed } from "@/lib/chapter-store";
import { chapterJsonLd, chapterMetadata, initialChapters } from "@/lib/seo";
import { parseChapter } from "@/lib/seo-shared";
import { sideOfWork } from "@/lib/catalog";
import { ORIGINS, SITE_NAMES, SITE_SIDE } from "@/lib/site";
import { MovedAway } from "@/components/moved-away";
import { chapterThemeLinks } from "@/lib/landing-server";

type Props = PageProps<"/read/[work]/[book]/[chapter]">;
/** Search engines and link-preview fetchers (they never carry saved data, so they get a real redirect). */
const BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|preview|whatsapp|telegram|discord|mediapartners|lighthouse|headless/i;
const vOf = (sp: Record<string, string | string[] | undefined>) => (typeof sp.v === "string" ? sp.v : undefined);

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ work, book, chapter }, sp] = await Promise.all([params, searchParams]);
  if (!parseChapter(work, book, chapter)) notFound();
  return chapterMetadata(work, book, chapter, vOf(sp));
}

export default async function ReadPage({ params, searchParams }: Props) {
  const [{ work, book, chapter }, sp] = await Promise.all([params, searchParams]);
  // A book or chapter that isn't in the library (/read/bible/jhn/99, /read/meqabyan/1/1): a real 404, with the
  // not-found page (src/app/not-found.tsx), not a "Passage not found" page that answers 200 (docs/seo-plan.md plan #2).
  // This runs before anything is sent: the reading frame has no Suspense boundary above it (src/app/read/(app)/layout.tsx).
  if (!parseChapter(work, book, chapter)) notFound();
  // A book of the other site (Verses Across / Library Across): send the reader there with their saved data.
  const side = sideOfWork(work);
  if (side !== SITE_SIDE) {
    // Search engines: a permanent redirect, so the page's place in results moves to the other site. People: a
    // forward in the browser that takes their saved data along (it lives only in this site's storage).
    const ua = (await headers()).get("user-agent") ?? "";
    const query = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : Array.isArray(v) ? v.map((x) => [k, x]) : []))).toString();
    if (BOT.test(ua)) permanentRedirect(`${ORIGINS[side]}/read/${work}/${book}/${chapter}${query ? `?${query}` : ""}`);
    return <MovedAway origin={ORIGINS[side]} name={SITE_NAMES[side]} />;
  }
  const ld = chapterJsonLd(work, book, chapter);
  // The first versions' text comes with the page (search engines read it; the reader shows it at once).
  // …and the themes its verses are in (a line under the chapter, linking each theme; docs/seo-plan.md plan #10)
  const [chapters, themes] = await Promise.all([initialChapters(work, book, chapter, vOf(sp)), chapterThemeLinks(work, book, Number(chapter))]);
  return (
    <>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />}
      <ChapterSeed chapters={chapters}>
        <Suspense fallback={<ReaderFallback />}>
          <ReaderView themes={{ chapter: `${work}/${book}/${Number(chapter)}`, list: themes }} />
        </Suspense>
      </ChapterSeed>
    </>
  );
}

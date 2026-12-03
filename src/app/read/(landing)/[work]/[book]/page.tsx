import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { resolveLanding } from "@/lib/landing";
import { LandingPage, landingMetadata } from "@/components/landing-page";

/**
 * /read/<work>/<book>: a book's own page, for a work of several books (/read/bible/jhn). A work of one book has its
 * page at /read/<work> (/read/quran/quran forwards there, 308); an unknown book is a real 404 (src/lib/landing.ts).
 * Chapters are one level down, in the reading app: src/app/read/(app)/[work]/[book]/[chapter].
 */
export const dynamic = "force-dynamic";

type Props = PageProps<"/read/[work]/[book]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { work, book } = await params;
  const l = resolveLanding(work, book);
  if (!l) notFound();
  if (l.kind === "redirect") return {};
  return landingMetadata(l);
}

export default async function BookPage({ params }: Props) {
  const { work, book } = await params;
  const l = resolveLanding(work, book);
  if (!l) notFound();
  if (l.kind === "redirect") permanentRedirect(l.to);
  return <LandingPage l={l} />;
}

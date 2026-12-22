import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { BackLink, PageChrome } from "@/components/page-chrome";
import { WhoSaidIt, type WhoItem } from "@/components/who-said-it";
import pool from "@/data/who-said-it.json";

/**
 * "Who said it?" (roadmap GQ, the first small game): one line from a scripture, four traditions to choose from, then
 * the source and a link to read it in context. Every line is copied from the texts on this site (src/data/who-said-it.json).
 * Unlisted for now: not in the sitemap, not indexed, until Skylar and my brother have played it.
 */
export const metadata: Metadata = {
  title: "Who said it?",
  description: "One line from the world's scriptures: guess which tradition it comes from, then read it in context.",
  robots: { index: false, follow: false },
};

export default function WhoSaidItPage() {
  if (SITE_SIDE !== "scriptures") notFound();
  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <PageChrome fallback="/read" />
      <div className="mx-auto max-w-2xl space-y-6 px-4 pb-16 pt-8 leading-relaxed md:px-8">
        <header className="space-y-3">
          <BackLink fallback="/read" className="text-sm underline underline-offset-2 hover:text-ink">
            ← Back to reading
          </BackLink>
          <h1 className="font-serif text-3xl font-semibold text-ink">Who said it?</h1>
          <p>
            Ten lines from the world&rsquo;s scriptures. Guess which tradition each one comes from, then read it where it
            belongs. Many of them sound like they could come from anywhere, which is part of the point.
          </p>
        </header>
        <WhoSaidIt pool={pool as WhoItem[]} />
      </div>
    </main>
  );
}

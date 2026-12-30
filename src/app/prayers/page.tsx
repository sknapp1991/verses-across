import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/page-meta";
import { SITE_SIDE } from "@/lib/site";
import { BackLink, PageChrome } from "@/components/page-chrome";
import { PrayerJournal } from "@/components/prayer-journal";

/**
 * Prayer journal (/prayers, Dec 29): the reader's own prayers, a "pick one" prayer jar, answered prayers with
 * their date. Kept on this device only (lib/prayers.ts); not synced yet. Not indexed: it is the reader's own page.
 * English only for now.
 */
export const metadata: Metadata = {
  ...pageMetadata({
    title: "Prayer journal",
    description: "Write your prayers, pick one to pray today like a prayer jar, and keep the ones that were answered.",
    path: "/prayers",
  }),
  robots: { index: false, follow: false },
};

export default function PrayersPage() {
  if (SITE_SIDE !== "scriptures") notFound();
  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <PageChrome fallback="/" />
      <div className="mx-auto max-w-2xl space-y-6 px-4 pb-16 pt-8 leading-relaxed md:px-8">
        <header className="space-y-3">
          <BackLink fallback="/" className="text-sm underline underline-offset-2 hover:text-ink">
            ← Back
          </BackLink>
          <h1 className="font-serif text-3xl font-semibold text-ink">Prayer journal</h1>
          <p className="text-ink">Write what&rsquo;s on your heart, pick one to pray today, and keep a record of the answers.</p>
          <p className="text-sm">
            Your prayers stay on this device only. They aren&rsquo;t sent anywhere, and they don&rsquo;t move to your other devices with sync (yet).
            Clearing this browser&rsquo;s data clears them too.
          </p>
        </header>
        <PrayerJournal />
        <footer className="flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-4 text-sm">
          <Link href="/study-notes" className="underline underline-offset-2 hover:text-ink">
            Ideas for study notes
          </Link>
          <Link href="/hard-days" className="underline underline-offset-2 hover:text-ink">
            Hard days
          </Link>
        </footer>
      </div>
    </main>
  );
}

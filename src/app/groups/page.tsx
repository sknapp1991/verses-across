import type { Metadata } from "next";
import { FindGroup } from "@/components/find-group";
import { BackLink, PageChrome } from "@/components/page-chrome";

/**
 * The open groups directory (Social phase 1, my brother's ask, hub 8b52699996be4a81): study groups whose leaders chose
 * to list them, to browse and join. Reached from Study groups → Find a group; not in the sitemap, not indexed (the list
 * changes all the time and is for readers, not search engines).
 */
export const metadata: Metadata = {
  title: "Find a study group",
  description: "Open study groups you can join: read a book together, see each other's progress, and talk it over.",
  robots: { index: false, follow: false },
};

export default function GroupsPage() {
  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <PageChrome fallback="/read" />
      <div className="mx-auto max-w-2xl space-y-6 px-4 pb-16 pt-8 leading-relaxed md:px-8">
        <header className="space-y-3">
          <BackLink fallback="/read" className="text-sm underline underline-offset-2 hover:text-ink">
            ← Back to reading
          </BackLink>
          <h1 className="font-serif text-3xl font-semibold text-ink">Find a study group</h1>
          <p>Open groups anyone can join: read a book together, see each other&rsquo;s progress, and talk it over in the group&rsquo;s chat.</p>
        </header>
        <FindGroup />
      </div>
    </main>
  );
}

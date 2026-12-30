import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/page-meta";
import { SITE_SIDE } from "@/lib/site";
import { EXAMPLE_PASSAGE, NOTE_STYLES, exampleHref } from "@/lib/study-note-examples";
import { BackLink, PageChrome } from "@/components/page-chrome";
import { HighlightKeyList } from "@/components/highlight-key";

/**
 * Ideas for study notes (/study-notes, Dec 29): example notes WE wrote, in a few styles, all on one passage so
 * they are easy to compare, and an optional what-to-highlight key. No reader's notes are shown or shared here. Data:
 * lib/study-note-examples.ts. Not indexed yet. English only for now.
 */
export const metadata: Metadata = {
  ...pageMetadata({
    title: "Ideas for study notes",
    description: "Example Bible study notes in a few styles, and simple ideas for what to highlight. There's no wrong way.",
    path: "/study-notes",
  }),
  robots: { index: false, follow: false },
};

const link = "font-medium text-accent underline underline-offset-2";

export default function StudyNotesPage() {
  if (SITE_SIDE !== "scriptures") notFound();
  const v = EXAMPLE_PASSAGE;
  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <PageChrome fallback="/" />
      <div className="mx-auto max-w-2xl space-y-8 px-4 pb-16 pt-8 leading-relaxed md:px-8">
        <header className="space-y-3">
          <BackLink fallback="/" className="text-sm underline underline-offset-2 hover:text-ink">
            ← Back
          </BackLink>
          <h1 className="font-serif text-3xl font-semibold text-ink">Ideas for study notes</h1>
          <p className="text-ink">
            There&rsquo;s no right way to take notes. If you already write down what catches your attention, you&rsquo;re already studying. Here are a
            few styles people use, all on the same two verses, so you can borrow what helps.
          </p>
          <p className="text-sm">These are examples we wrote. Your own notes stay private: tap a verse and choose Note to write one.</p>
        </header>

        <figure className="space-y-1 rounded-2xl border border-line bg-panel p-4">
          <blockquote className="font-serif text-lg text-ink">&ldquo;{v.text}&rdquo;</blockquote>
          <figcaption className="text-sm">
            <Link href={exampleHref(v)} className={link}>
              {v.bookName} {v.chapter}:{v.verses}
            </Link>{" "}
            <span className="text-faint">(BSB)</span>
          </figcaption>
        </figure>

        <section aria-labelledby="styles" className="space-y-5">
          <h2 id="styles" className="font-serif text-2xl font-semibold text-ink">
            Example notes
          </h2>
          {NOTE_STYLES.map((s) => (
            <article key={s.id} aria-labelledby={`style-${s.id}`} className="space-y-2 rounded-2xl border border-line bg-panel p-4">
              <h3 id={`style-${s.id}`} className="font-serif text-xl font-semibold text-ink">
                {s.name}
              </h3>
              <p className="text-sm">{s.what}</p>
              <div className="space-y-1 rounded-xl bg-raised px-4 py-3 text-ink">
                <p className="text-xs uppercase tracking-wide text-faint">Example</p>
                {s.lines.map((l, i) => (
                  <p key={i}>
                    {l.label && <strong className="font-semibold">{l.label} </strong>}
                    {l.text}
                  </p>
                ))}
              </div>
            </article>
          ))}
        </section>

        <section aria-labelledby="highlight-title" id="highlight" className="space-y-3">
          <h2 id="highlight-title" className="font-serif text-2xl font-semibold text-ink">
            What to highlight
          </h2>
          <p className="text-sm">One idea for the five highlight colours. It doesn&rsquo;t change anything in the app.</p>
          <HighlightKeyList />
        </section>

        <section aria-labelledby="next" className="space-y-2">
          <h2 id="next" className="font-serif text-xl font-semibold text-ink">
            Starting small
          </h2>
          <p>
            One short passage and one line a day is plenty. Ask the helper (Ask, at the top) for &ldquo;a 7-day starter, one small habit a day&rdquo; and it
            can set up a plan you save with one tap. Prayers can go in your{" "}
            <Link href="/prayers" className={link}>
              prayer journal
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  );
}

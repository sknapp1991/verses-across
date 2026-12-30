import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/page-meta";
import { SITE_SIDE } from "@/lib/site";
import { KID_PRAYERS, MORE_HELP, PARENT_PRAYER, PEOPLE, TIPS, VERSES, VERSIONS, verseHref, verseLabel } from "@/lib/child-grief";
import { BackLink, PageChrome } from "@/components/page-chrome";

/**
 * When a child is grieving (/hard-days/children, Dec 29). A plain static page beside Hard days: a few verses in
 * plain open English versions, short prayers we wrote (labelled, never called scripture), honest tips for parents and
 * where to find real people. No requests of its own, so it works in Private mode. Data and wording: lib/child-grief.ts.
 * Not indexed yet, like /hard-days. English only for now.
 */
export const metadata: Metadata = {
  ...pageMetadata({
    title: "When a child is grieving",
    description: "A few Bible verses in plain words, short prayers for children, and honest tips for parents and caregivers.",
    path: "/hard-days/children",
  }),
  robots: { index: false, follow: false },
};

const link = "font-medium text-accent underline underline-offset-2";
const quiet = "text-sm text-muted underline underline-offset-2 hover:text-ink";

export default function ChildGriefPage() {
  if (SITE_SIDE !== "scriptures") notFound();
  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <PageChrome fallback="/hard-days" />
      <div className="mx-auto max-w-2xl space-y-8 px-4 pb-16 pt-8 leading-relaxed md:px-8">
        <header className="space-y-3">
          <BackLink fallback="/hard-days" className="text-sm underline underline-offset-2 hover:text-ink">
            ← Back
          </BackLink>
          <h1 className="font-serif text-3xl font-semibold text-ink">When a child is grieving</h1>
          <p className="text-ink">
            Children grieve too, often in their own way and their own time. Here are a few verses in plain words, some short prayers, and things many
            parents and caregivers find helpful. Take what fits your child.
          </p>
          <p>
            <Link href="/help" className={quiet}>
              Need to talk to someone?
            </Link>
          </p>
        </header>

        <section aria-labelledby="kid-verses" className="space-y-4">
          <h2 id="kid-verses" className="font-serif text-2xl font-semibold text-ink">
            Verses to read together
          </h2>
          <p className="text-sm">From the Bible, in plain English versions we can share freely. Tap a reference to read it in its chapter.</p>
          <ul className="space-y-4">
            {VERSES.map((v) => (
              <li key={`${v.book}${v.chapter}:${v.verse}`} className="space-y-1 rounded-2xl border border-line bg-panel p-4">
                <p className="font-serif text-lg text-ink">&ldquo;{v.text}&rdquo;</p>
                <p className="text-sm">
                  <Link href={verseHref(v)} className={link}>
                    {verseLabel(v)}
                  </Link>{" "}
                  <span className="text-faint">({VERSIONS[v.version]})</span>
                </p>
                <p className="text-sm">{v.when}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="kid-prayers" className="space-y-3">
          <h2 id="kid-prayers" className="font-serif text-2xl font-semibold text-ink">
            Prayers we wrote
          </h2>
          <p className="text-sm">
            These are not scripture: they are short prayers we wrote in plain words, for a child to say with you or in their own words. Where you see
            &ldquo;___&rdquo;, they can say the name.
          </p>
          <ul className="space-y-2">
            {KID_PRAYERS.map((p) => (
              <li key={p} className="rounded-xl border border-line bg-raised px-4 py-3 text-ink">
                {p}
              </li>
            ))}
          </ul>
          <p className="text-sm">
            And one for you: <span className="text-ink">{PARENT_PRAYER}</span>
          </p>
        </section>

        <section aria-labelledby="kid-tips" className="space-y-3">
          <h2 id="kid-tips" className="font-serif text-2xl font-semibold text-ink">
            For parents and caregivers
          </h2>
          <ul className="space-y-3">
            {TIPS.map((t) => (
              <li key={t.title}>
                <strong className="font-semibold text-ink">{t.title}</strong> {t.text}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="kid-help" className="space-y-2 rounded-2xl border border-line bg-raised p-4">
          <h2 id="kid-help" className="font-serif text-lg font-semibold text-ink">
            People who can help
          </h2>
          <p>{PEOPLE}</p>
          <p>
            {MORE_HELP}{" "}
            <Link href="/help" className={link}>
              Where to get help now
            </Link>
          </p>
          <p className="text-sm">These are general ideas, not medical or counseling advice.</p>
        </section>

        <footer className="flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-4">
          <Link href="/hard-days#grief" className={quiet}>
            Hard days: grief
          </Link>
          <Link href="/help" className={quiet}>
            Need to talk to someone?
          </Link>
        </footer>
      </div>
    </main>
  );
}

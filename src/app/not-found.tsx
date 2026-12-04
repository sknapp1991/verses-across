import type { Metadata } from "next";
import Link from "next/link";
import { DIRECTORY_NAME, DIRECTORY_PATH } from "@/lib/directory";
import { SITE_NAME, SITE_SIDE } from "@/lib/site";
import { BookFinder } from "@/components/book-finder";
import { AskToFind } from "@/components/ask-helper-button";

export const metadata: Metadata = { title: "Not found" };

const a = "underline underline-offset-2 hover:text-ink";

/**
 * Any address that isn't on the site, including a chapter that isn't in the library (/read/bible/jhn/99): answered
 * with a 404 status (Next.js adds noindex), and a way on: find a book by name, the list of every book, or Home.
 */
export default function NotFound() {
  const lib = SITE_SIDE === "library";
  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <div className="mx-auto max-w-2xl space-y-6 px-4 pb-16 pt-12 leading-relaxed md:px-8">
        <header className="space-y-2">
          <p className="font-serif text-lg font-semibold text-ink">{SITE_NAME}</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Not found</h1>
          <p>
            That page isn&rsquo;t here. If it was a {lib ? "book or chapter" : "scripture, book or chapter"}, it may not be in the library
            (yet), or the address may be mistyped.
          </p>
        </header>
        <BookFinder />
        {/* (only when the helper is on: not in Private mode, not without a helper service) */}
        <AskToFind className="inline-flex min-h-11 items-center rounded-lg border border-line bg-raised px-4 font-medium text-accent hover:border-accent" />
        <ul className="space-y-2">
          <li>
            <Link href={DIRECTORY_PATH} className={`font-medium text-accent ${a}`}>
              {DIRECTORY_NAME}
            </Link>
            : {lib ? "every book, shelf by shelf." : "every tradition and every book on the site."}
          </li>
          <li>
            <Link href="/" className={a}>
              Home
            </Link>
            {" · "}
            <Link href="/themes" className={a}>
              Themes
            </Link>
            {" · "}
            <Link href="/about" className={a}>
              About
            </Link>
          </li>
        </ul>
      </div>
    </main>
  );
}

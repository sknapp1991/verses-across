/**
 * "Sources" at the end of an article (recs-articles-dec23 #5, my brother's "proceed with others", hub e81cf735): the
 * works this depth cites, each in the translation on this site it quotes, with translator and date, linked to the
 * first chapter cited. Built from the text's own links and references (scripts/article-sources.mts), never typed by
 * hand; nothing is shown when there is nothing to list.
 */
import Link from "next/link";
import type { ArticleSource } from "@/lib/articles";

export function ArticleSources({ sources }: { sources?: ArticleSource[] }) {
  if (!sources?.length) return null;
  return (
    <section aria-labelledby="sources" className="space-y-2 border-t border-line pt-5 text-sm">
      <h2 id="sources" className="font-serif text-lg font-semibold text-ink">
        Sources
      </h2>
      <p className="text-faint">The texts this article cites or points to, in the translations on this site:</p>
      <ul className="space-y-1.5" data-sources>
        {sources.map((s) => (
          <li key={`${s.work}/${s.version}`} className="leading-snug">
            <Link href={s.href} className="font-medium text-ink underline-offset-2 hover:underline">
              {s.title}
            </Link>
            {s.books?.length ? <span className="text-faint"> ({s.books.join("; ")}{s.more ? `; and ${s.more} more` : ""})</span> : null}
            <span>
              {" "}
              · {s.credit}
              {s.year && `, ${s.year}`}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

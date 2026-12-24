/**
 * The chapters on a book's own page (landing-page.tsx). Without lines: a grid of every chapter number. With lines
 * (lib/chapter-summaries.ts): a list, each chapter's number and its one line, the whole row the link; a stretch of
 * chapters that has no line yet stays a number grid, so the order holds. Plain links, no script.
 */
import Link from "next/link";
import { serverReadHref, type BookEntry } from "@/lib/catalog";
import { chapterLabel } from "@/lib/landing";
import type { ChapterSummaries } from "@/lib/chapter-summaries";

type Props = { work: string; book: BookEntry };

function Grid({ work, book, chapters }: Props & { chapters: number[] }) {
  return (
    <ol className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(3rem,1fr))] gap-1.5 text-sm">
      {chapters.map((c) => (
        <li key={c}>
          <Link
            href={serverReadHref({ work, book: book.id, chapter: c })}
            prefetch={false}
            title={chapterLabel(book, c)}
            aria-label={chapterLabel(book, c)}
            className="flex min-h-11 items-center justify-center rounded-lg border border-line bg-raised text-ink hover:border-faint"
          >
            {c}
          </Link>
        </li>
      ))}
    </ol>
  );
}

export function ChapterList({ work, book, summaries }: Props & { summaries?: ChapterSummaries }) {
  const all = Array.from({ length: book.chapters ?? 0 }, (_, i) => i + 1);
  if (!summaries) return <Grid work={work} book={book} chapters={all} />;
  // runs of chapters with a line, and without
  const runs: { lined: boolean; chapters: number[] }[] = [];
  for (const c of all) {
    const lined = !!summaries.lines[String(c)];
    const last = runs[runs.length - 1];
    if (last && last.lined === lined) last.chapters.push(c);
    else runs.push({ lined, chapters: [c] });
  }
  return (
    <>
      <p className="mt-1 text-xs text-faint">
        The line beside each chapter is written with AI. {summaries.checkedBy ? "Checked against the chapters by a second reader." : "Not yet checked by a second reader."}
      </p>
      {runs.map((r) =>
        r.lined ? (
          <ol key={r.chapters[0]} className="mt-2 divide-y divide-line text-sm">
            {r.chapters.map((c) => (
              <li key={c}>
                {/* the row's name for a screen reader is what it shows: the chapter, then its line */}
                <Link href={serverReadHref({ work, book: book.id, chapter: c })} prefetch={false} className="group flex min-h-11 items-center gap-3 py-1.5">
                  <span className="w-8 shrink-0 text-right font-medium tabular-nums text-accent">
                    <span className="sr-only">{chapterLabel(book, c).replace(new RegExp(`${c}$`), "")}</span>
                    {c}
                  </span>
                  <span className="min-w-0 text-ink group-hover:underline">{summaries.lines[String(c)]}</span>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <Grid key={r.chapters[0]} work={work} book={book} chapters={r.chapters} />
        ),
      )}
    </>
  );
}

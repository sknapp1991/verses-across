"use client";
/**
 * "Speed read this chapter" (Dec 23, my brother's hub 2b39107e; docs/recs-study-lab-dec23.md #10 asked for the Speed
 * reader one tap from the passage): one quiet row at the end of the reader's Aa panel (desktop) and Aa sheet (phone),
 * the same in Simple and Advanced. It opens the Speed reader at this chapter, in the version on screen first.
 * Verses Across only, and only for works the Speed reader can show.
 */
import Link from "next/link";
import { SITE_SIDE } from "@/lib/site";
import { speedReadable, speedReadHref } from "@/lib/speed-reader";
import { closeSheet } from "@/lib/ui-store";
import { useReaderState } from "./use-reader-state";

export function SpeedReadRow({ onGo }: { onGo?: () => void } = {}) {
  const { ref, versions } = useReaderState();
  if (SITE_SIDE !== "scriptures" || !speedReadable(ref.work) || !versions[0]) return null;
  return (
    <Link
      href={speedReadHref({ work: ref.work, version: versions[0], book: ref.book, chapter: ref.chapter })}
      onClick={() => {
        closeSheet();
        onGo?.();
      }}
      className="flex min-h-12 w-full items-center gap-3 rounded-xl border border-line px-3 text-left hover:bg-raised"
    >
      <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-base text-accent">
        ⚡
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-ink">Speed read this chapter</span>
        <span className="block text-xs text-muted">Word by word or a phrase at a time, at your pace</span>
      </span>
    </Link>
  );
}

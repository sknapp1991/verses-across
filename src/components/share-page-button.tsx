"use client";
/**
 * "Share" on a work's or a book's own page (landing-page.tsx; Skylar, Dec 23): the page's clean address
 * (/read/enoch/1en) through the share sheet, so the message shows the page's preview picture (a book's own on
 * Verses Across; the site's picture for a work of several books and on Library Across). Without a share sheet the
 * link is copied, and the button says so (these pages have no toast).
 */
import { useState } from "react";
import { shareLink } from "@/lib/share-link";
import { ShareIcon } from "./icons";

export function SharePageButton({ path, title, text, className = "" }: { path: string; title: string; text: string; className?: string }) {
  const [said, setSaid] = useState<string | null>(null);
  const share = async () => {
    const url = window.location.origin + path;
    const r = await shareLink({ title, text, url });
    if (r === "shared") return;
    if (r === "failed") {
      window.prompt("Copy this link:", url);
      return;
    }
    setSaid("Link copied");
    setTimeout(() => setSaid(null), 2200);
  };
  return (
    <button
      type="button"
      onClick={() => void share()}
      title="Send a link to this page"
      className={`inline-flex min-h-11 min-w-[9.5rem] items-center justify-center gap-2 rounded-lg border border-line bg-raised px-4 font-medium text-ink hover:border-faint ${className}`}
    >
      <ShareIcon width={18} height={18} />
      <span aria-live="polite">{said ?? "Share"}</span>
    </button>
  );
}

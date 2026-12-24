"use client";
/**
 * Share, in the top bar of every Study lab tool and the Articles landing (my brother, hub fee6cfd5: "get rid of copy a
 * link to this count. a share option at top nav bar would be better. if done make consistent across study lab /
 * articles"). The same round 44px button, the same share icon and the same place as an article's Share (the first of
 * the bar's right-hand buttons, article-study.tsx ShareMenu). It shares the page's address as it is now, query and
 * #section included, so a tool that keeps its state in the address (Letters as numbers: ?w=…&s=…#count) shares that
 * state: the share sheet where there is one (phones, some computers), else the link is copied and a short note says
 * so (a toast of its own: lab pages have no app toast). If copying fails too, the link is shown to copy by hand.
 */
import { useEffect, useRef, useState } from "react";
import { shareLink } from "@/lib/share-link";
import { BAR_BUTTON } from "./article-top-bar";
import { ShareIcon } from "./icons";

export function BarShareButton() {
  const [said, setSaid] = useState("");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const share = async () => {
    const url = window.location.href;
    const r = await shareLink({ title: document.title, url });
    if (r === "shared") return;
    if (r === "failed") {
      window.prompt("Copy this link:", url);
      return;
    }
    setSaid("Link copied");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaid(""), 2200);
  };
  return (
    <>
      <button type="button" onClick={() => void share()} aria-label="Share this page" title="Share: send a link to this page, as it is now" className={`${BAR_BUTTON} bg-panel text-ink`}>
        <ShareIcon width={19} height={19} />
      </button>
      {/* (always in the page, so a screen reader hears the change) */}
      <span role="status" className="sr-only">
        {said}
      </span>
      {said && (
        <span
          aria-hidden
          className="pointer-events-none fixed inset-x-0 top-[calc(4.5rem+env(safe-area-inset-top))] z-50 mx-auto w-fit max-w-[90vw] rounded-full bg-ink px-4 py-2 text-center text-sm text-paper shadow-lg"
        >
          {said}
        </span>
      )}
    </>
  );
}

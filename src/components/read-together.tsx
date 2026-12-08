"use client";
/**
 * Read together: a link that opens this chapter, in these versions, at the verse on screen. The friend
 * taps it and is at the same place; the talking happens in whatever app you send it with.
 * Desktop: a pop-up in the top bar (ReadTogether); phone: a tile in the More sheet (useShareHere).
 */
import { SITE_NAME } from "@/lib/site";
import { chapterTitle, findBook, fullReadHref } from "@/lib/catalog";
import { toast } from "@/lib/ui-store";
import { ChatIcon, CopyIcon, MailIcon, ShareIcon } from "./icons";
import { openEmail, type MailWith } from "@/lib/email-with";
import { useReaderState } from "./use-reader-state";

/** The verse at the top of the reading area (what a friend should land on), if any. */
function topVerse(): string | undefined {
  const els = document.querySelectorAll<HTMLElement>("[data-v]");
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.height && r.bottom > 120) return el.dataset.v;
  }
}

/**
 * Read together: a link that opens this chapter, in these versions, at the verse on screen. The friend
 * taps it and is at the same place; the talking happens in whatever app you send it with.
 */
/** This spot's link and a one-line invitation (worked out when sharing, so it's the verse on screen then). */
function useHere() {
  const { ref, versions, home } = useReaderState();
  return () => {
    const v = topVerse();
    // The home page has no chapter: share the site itself.
    const url = home ? window.location.origin + "/" : fullReadHref(ref, versions, v && v !== "1" ? v : undefined);
    const where = `${chapterTitle(findBook(ref.work, ref.book), ref.chapter, ref.book)}${v && v !== "1" ? `:${v}` : ""}`;
    const text = home ? `Read with me on ${SITE_NAME}` : `Read ${where} with me on ${SITE_NAME}`;
    return { url, text };
  };
}

export function useShareHere() {
  const here = useHere();
  return async () => {
    const { url, text } = here();
    if (navigator.share) {
      try {
        await navigator.share({ title: "Read together", text, url });
        return;
      } catch (e) {
        if ((e as DOMException)?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}: ${url}`);
      toast("Link copied — paste it in a message to a friend");
    } catch {
      window.prompt("Copy this link:", url);
    }
  };
}

/** Where else to send it (my brother, hub 652ff0a9: "more options to share"). Opened in a new tab; nothing is sent by us. */
const SENDS: { id: string; label: string; href: (text: string, url: string) => string }[] = [
  { id: "sms", label: "Text message", href: (t, u) => `sms:?&body=${encodeURIComponent(`${t}: ${u}`)}` },
  { id: "whatsapp", label: "WhatsApp", href: (t, u) => `https://wa.me/?text=${encodeURIComponent(`${t}: ${u}`)}` },
  { id: "facebook", label: "Facebook", href: (_t, u) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}` },
  { id: "x", label: "X", href: (t, u) => `https://x.com/intent/post?text=${encodeURIComponent(t)}&url=${encodeURIComponent(u)}` },
];
const MAILS: { id: MailWith; label: string }[] = [
  { id: "gmail", label: "Gmail" },
  { id: "outlook", label: "Outlook" },
  { id: "yahoo", label: "Yahoo" },
  { id: "app", label: "Mail app" },
];

export function ReadTogether() {
  const share = useShareHere();
  const here = useHere();
  const opt = "flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-line px-2 text-xs font-medium text-ink hover:bg-raised";
  const copy = async () => {
    const { url } = here();
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied");
    } catch {
      window.prompt("Copy this link:", url);
    }
  };
  return (
    <div className="space-y-2 text-sm">
      <p className="flex items-center gap-2 font-semibold">
        <ShareIcon width={16} height={16} className="text-accent" /> Read together
      </p>
      <p className="text-muted">Send a friend a link to this exact spot: the same chapter, the same versions side by side, at the verse you’re on.</p>
      <button type="button" onClick={share} className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-accent px-3 font-medium text-accent-ink">
        <ShareIcon width={16} height={16} /> Share this page
      </button>
      <div className="grid grid-cols-2 gap-1.5">
        <button type="button" onClick={() => void copy()} className={`${opt} col-span-2`}>
          <CopyIcon width={14} height={14} /> Copy link
        </button>
        {MAILS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              const { url, text } = here();
              openEmail(m.id, text, `${text}:
${url}`);
            }}
            className={opt}
          >
            <MailIcon width={14} height={14} /> {m.label}
          </button>
        ))}
        {SENDS.map((x) => (
          <a
            key={x.id}
            href="#"
            onClick={(e) => {
              e.preventDefault();
              const { url, text } = here();
              const h = x.href(text, url);
              if (h.startsWith("sms:")) window.location.assign(h);
              else window.open(h, "_blank", "noopener,noreferrer");
            }}
            className={opt}
          >
            {x.label}
          </a>
        ))}
      </div>
      <p className="flex items-center gap-1.5 text-xs text-faint">
        <ChatIcon width={12} height={12} /> Chatting inside the site may come later.
      </p>
    </div>
  );
}


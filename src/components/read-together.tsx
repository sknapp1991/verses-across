"use client";
/**
 * Read together: a link that opens this chapter, in these versions, at the verse on screen. The friend
 * taps it and is at the same place; the talking happens in whatever app you send it with.
 * Desktop: a pop-up in the top bar (ReadTogether); phone: a tile in the More sheet (useShareHere).
 */
import { SITE_NAME } from "@/lib/site";
import { findBook, fullReadHref } from "@/lib/catalog";
import { passageRef } from "@/lib/passage-ref";
import { toast } from "@/lib/ui-store";
import { ChatIcon, CopyIcon, MailIcon, ShareIcon } from "./icons";
import { openEmail, type MailWith } from "@/lib/email-with";
import { useReaderState } from "./use-reader-state";
import { bookPageUrl, copyLink, shareLink } from "@/lib/share-link";
import { bookLandingPath } from "@/lib/landing";
import { pdfVersionFor, printHref } from "@/lib/print-book";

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
    const where = passageRef(ref, v && v !== "1" ? v : undefined);
    const text = home ? `Read with me on ${SITE_NAME}` : `Read ${where} with me on ${SITE_NAME}`;
    // the share sheet's title (an email's subject in most apps): "1 Enoch 1 · Verses Across"
    const title = home ? SITE_NAME : `${where} · ${SITE_NAME}`;
    return { url, text, title };
  };
}

/** Send a link through the share sheet (url in its own field, so the message shows the book's picture), else copy it. */
async function sendLink(o: { title: string; text: string; url: string }) {
  const r = await shareLink(o);
  if (r === "copied") toast("Link copied — paste it in a message to a friend");
  else if (r === "failed") window.prompt("Copy this link:", o.url);
}

export function useShareHere() {
  const here = useHere();
  return async () => {
    const { url, text, title } = here();
    await sendLink({ title, text, url });
  };
}

/** The book being read, as its own page (/read/enoch/1en: its intro and every chapter); null on Home or a work of one chapter. */
function useBookPage(): { name: string; url: () => string | null } | null {
  const { ref, home } = useReaderState();
  if (home) return null;
  const entry = findBook(ref.work, ref.book);
  if (!entry || !bookLandingPath(ref.work, ref.book)) return null;
  // (the address is worked out on the tap: it needs this window's origin)
  return { name: entry.name, url: () => bookPageUrl(ref.work, ref.book) };
}

/**
 * Share the whole book's page rather than this chapter (the top bar's popover; the phone's More sheet, the owner Dec 23).
 * null when there is no book page to share (Home, a work of one chapter): then only the chapter is offered.
 */
export function useShareBook(): { name: string; share: () => Promise<void> } | null {
  const book = useBookPage();
  if (!book) return null;
  return {
    name: book.name,
    share: async () => {
      const url = book.url();
      if (url) await sendLink({ title: `${book.name} · ${SITE_NAME}`, text: `Read ${book.name} on ${SITE_NAME}`, url });
    },
  };
}

/**
 * "Save as PDF" for the book being read, in the version on screen when it may be copied (else the first that may);
 * null on Home or when no version may. The print page lets the reader change version.
 */
export function usePdfBook(): { name: string; href: string } | null {
  const { ref, versions, home } = useReaderState();
  if (home) return null;
  const entry = findBook(ref.work, ref.book);
  const version = entry && pdfVersionFor(ref.work, versions);
  return entry && version ? { name: entry.name, href: printHref([{ version: version.id, books: [ref.book] }]) } : null;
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
  const bookPage = useShareBook();
  const pdf = usePdfBook();
  const here = useHere();
  const opt = "flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-line px-2 text-xs font-medium text-ink hover:bg-raised";
  const copy = async () => {
    const { url } = here();
    if (await copyLink(url)) toast("Link copied");
    else window.prompt("Copy this link:", url);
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
      {bookPage && (
        <button type="button" onClick={() => void bookPage.share()} className={`${opt} w-full`} title={`A link to ${bookPage.name}'s own page: its intro and every chapter`}>
          <ShareIcon width={14} height={14} /> Share the whole book: {bookPage.name}
        </button>
      )}
      {pdf && (
        <a href={pdf.href} className={`${opt.replace("min-h-9 ", "")} min-h-11 w-full`}>
          Save {pdf.name} as PDF
        </a>
      )}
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


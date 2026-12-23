/**
 * Sharing a page's link (Skylar, Dec 23: "there wasn't any picture with it"). The address goes in the share sheet's
 * own `url` field, not buried in the text: iOS Messages, WhatsApp and most apps only draw the preview card (the
 * book's picture, /og/<work>/<book>.png) for a link given that way. Without the Web Share API (most computers),
 * the link is copied instead. Client only.
 */
import { sideOfWork } from "./catalog";
import { bookLandingPath } from "./landing";
import { ORIGINS, SITE_SIDE } from "./site";

/** What happened: shared (or the sheet was closed), copied, or nothing worked (the caller shows the link). */
export type ShareResult = "shared" | "copied" | "failed";

export async function copyLink(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // older browsers / an insecure origin: a hidden textarea
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length); // iOS selects nothing with select() alone
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/**
 * The share sheet with title, text and url; else `copy` (default: the link) copied. A cancelled sheet, or a second
 * tap while the sheet is still open (InvalidStateError), counts as "shared": nothing to say over the open sheet.
 */
export async function shareLink(o: { title: string; text?: string; url: string; copy?: string }): Promise<ShareResult> {
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ title: o.title, text: o.text, url: o.url });
      return "shared";
    } catch (e) {
      const name = (e as DOMException)?.name;
      if (name === "AbortError" || name === "InvalidStateError") return "shared";
      // NotAllowedError etc.: fall through to copying
    }
  }
  return (await copyLink(o.copy ?? o.url)) ? "copied" : "failed";
}

/** The full address of a page on this site, or the other site's address when the work lives there. */
export function fullPageUrl(work: string, path: string): string {
  const side = sideOfWork(work);
  return (side === SITE_SIDE ? window.location.origin : ORIGINS[side]) + path;
}

/** A book's own page (/read/enoch/1en; /read/<work> for a work of one book), full address; null when it has none. */
export function bookPageUrl(work: string, book: string): string | null {
  const path = bookLandingPath(work, book);
  return path ? fullPageUrl(work, path) : null;
}

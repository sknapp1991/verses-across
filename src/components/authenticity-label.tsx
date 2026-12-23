/**
 * The "Authenticity disputed" label (src/lib/authenticity.ts): a small quiet pill that opens to its note on tap.
 * A plain <details>/<summary>, so it needs no script and works on the server, in the reader and on old Safari (15.6).
 */
import { AUTHENTICITY_LABEL, noteText, type AuthenticityNote } from "@/lib/authenticity";

export function AuthenticityLabel({
  notes,
  advOnly = [],
  className = "",
}: {
  notes: readonly AuthenticityNote[];
  /** Notes for versions Simple mode doesn't show (the reader's second and later columns): hidden there. */
  advOnly?: readonly AuthenticityNote[];
  className?: string;
}) {
  const all = [...notes, ...advOnly];
  if (!all.length) return null;
  return (
    <details data-authenticity className={`group max-w-prose text-xs ${notes.length ? "" : "adv-only"} ${className}`}>
      <summary
        className="inline-flex min-h-8 cursor-pointer list-none items-center gap-1 rounded-full border border-line px-2 font-medium text-muted hover:text-ink [&::-webkit-details-marker]:hidden"
        title="Why this label is here"
      >
        {AUTHENTICITY_LABEL}
        {/* (one mark that turns when open, as articles-landing does: if a browser lacks the variant it just stays put) */}
        <span aria-hidden className="inline-block text-faint transition-transform group-open:rotate-90 motion-reduce:transition-none">
          ›
        </span>
      </summary>
      {all.map((n) => (
        <p key={noteText(n)} className={`mt-1 leading-relaxed text-muted ${notes.includes(n) ? "" : "adv-only"}`}>
          {noteText(n)}
        </p>
      ))}
    </details>
  );
}

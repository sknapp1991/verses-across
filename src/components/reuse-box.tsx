/**
 * "Reuse this text" (the owner, Dec 30: "anything else to help people take from us to build their own"): the body of a
 * version's own reuse page (src/app/reuse/[version]/page.tsx), which every version's credits link to (the work's page,
 * the reader's Sources & credits). It offers the whole version to download (plain text, JSON, and USFM for Bibles),
 * the licence in a line, the credit to copy (the publisher's own first; ours optional), and the log of fixes when there
 * is one. A version whose licence doesn't let us pass on copies says why instead. Drawn on the server; only the copy
 * buttons run script.
 */
import type { Version } from "@/lib/schema";
import { errataOf, FORMAT_LABEL, licenceUrl, reuseHref, reuseOf } from "@/lib/reuse";
import { SITE_ORIGIN } from "@/lib/site";
import { CopyTextButton } from "./copy-text-button";

const a = "underline underline-offset-2 hover:text-ink";
const BTN = "inline-flex min-h-11 items-center rounded-lg border border-line bg-raised px-4 font-medium text-ink hover:border-faint";

export function ReuseBox({ v }: { v: Version }) {
  const r = reuseOf(v, SITE_ORIGIN);
  const errata = errataOf(v.id);
  return (
      <div className="space-y-4">
        {r.ok ? (
          <>
            <div>
              <p className="text-ink">Take the whole {v.abbr}:</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {r.formats.map((f) => (
                  <a key={f} href={reuseHref(v, f)} download rel="nofollow" className={BTN}>
                    {f === "usfm" ? "USFM (zip, one file per book)" : FORMAT_LABEL[f]}
                  </a>
                ))}
              </div>
              {r.formats.includes("usfm") && <p className="mt-2 text-sm">USFM is the standard format that Bible software and Bible app makers import.</p>}
            </div>
            <p>
              <span className="text-ink">Licence:</span>{" "}
              {r.licenceUrl ? (
                <a href={r.licenceUrl} target="_blank" rel="noopener noreferrer" className={a}>
                  {v.license}
                </a>
              ) : (
                v.license
              )}
              . {r.terms}
            </p>
            <div>
              <p className="text-ink">Credit to copy:</p>
              <p className="mt-1 break-words font-mono text-sm leading-relaxed">{r.credit}</p>
              {r.ours && (
                <p className="mt-2 text-sm">
                  If you like, add:{" "}
                  <span className="font-mono">{r.ours}</span>
                </p>
              )}
              <div className="mt-2 flex flex-wrap gap-2">
                <CopyTextButton text={r.credit} label="Copy the credit" />
                {r.ours && <CopyTextButton text={`${r.credit}\n${r.ours}`} label="Copy both lines" />}
              </div>
            </div>
            {errata && (
              <p>
                <a href={errata.href} target="_blank" rel="noopener noreferrer" className={a}>
                  {errata.scope === "version" ? "What we found and fixed in this text" : "Errors we logged in texts from this source"}
                </a>
              </p>
            )}
          </>
        ) : (
          <>
            <p>
              {r.why}{" "}
              <a href={v.sourceUrl} target="_blank" rel="noopener noreferrer" className={a}>
                Its source
              </a>
            </p>
            {/* shown as published: its licence (linked, as CC asks) and its credit; the faults we found are logged, not
                fixed (docs/shown-as-published.md) */}
            {v.asPublished && (
              <>
                <p>
                  <span className="text-ink">Licence:</span>{" "}
                  {licenceUrl(v.license) ? (
                    <a href={licenceUrl(v.license)!} target="_blank" rel="noopener noreferrer" className={a}>
                      {v.license}
                    </a>
                  ) : (
                    v.license
                  )}
                  .
                </p>
                {v.attribution && (
                  <p>
                    <span className="text-ink">Credit:</span> {v.attribution}
                  </p>
                )}
              </>
            )}
            {v.asPublished && errata && (
              <p>
                <a href={errata.href} target="_blank" rel="noopener noreferrer" className={a}>
                  {errata.scope === "version" ? "Faults we found in this text (left as published)" : "Errors we logged in texts from this source"}
                </a>
              </p>
            )}
          </>
        )}
      </div>
  );
}

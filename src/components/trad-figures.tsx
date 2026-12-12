"use client";
/**
 * Key figures on a tradition landing page (my brother, hub 6cd64bea, Dec 12: "Key figures can be linked to a pop up of
 * them - which can be followed to profile page"). Each figure is a compact card (its name and two lines), so the
 * section takes less room on a phone; tapping it opens a popup with the whole text (references already linked by the
 * server) and, on a founder's device only, a link to the person's profile in the private lab when one exists
 * (useProfileIndex: the names and the lab's addresses load only after the founder check, as in Ask AI).
 * Native <dialog> (Safari 15.4+): Escape and a tap outside close it.
 */
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { useProfileIndex } from "@/components/founder-gate";
import { entityProfile } from "@/lib/profile-match";

export type Figure = { term: string; plain: string; text: ReactNode };

function ProfileLink({ term }: { term: string }) {
  const idx = useProfileIndex();
  if (!idx) return null;
  // "Mary (Maryam)", "Siddhartha Gautama, the Buddha", "Bahá'u'lláh (1817 to 1892)": the name before any note
  const name = term.replace(/\s*\([^)]*\)\s*$/, "").trim();
  const key = entityProfile(idx, name, name.split(",")[0].trim());
  const t = key ? idx.targets[key] : null;
  if (!t) return null;
  return (
    <p className="mt-3 text-sm">
      <Link href={t.href} className="font-medium text-accent underline underline-offset-2">
        Profile →
      </Link>{" "}
      <span className="text-xs text-faint">(private lab)</span>
    </p>
  );
}

export function TradFigures({ figures }: { figures: Figure[] }) {
  const box = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const f = open === null ? null : figures[open];

  const show = (i: number) => {
    setOpen(i);
    const d = box.current;
    if (d && !d.open) d.showModal();
  };
  const close = () => {
    box.current?.close();
    setOpen(null);
  };

  return (
    <>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {figures.map((x, i) => (
          <li key={x.term}>
            <button
              type="button"
              onClick={() => show(i)}
              aria-haspopup="dialog"
              className="flex h-full w-full flex-col rounded-xl border border-line bg-panel px-3 py-2.5 text-left hover:border-[var(--tc,var(--accent))]"
            >
              <span className="text-sm font-semibold leading-snug text-ink">{x.term}</span>
              <span className="mt-0.5 line-clamp-2 text-xs leading-snug text-muted">{x.plain}</span>
            </button>
          </li>
        ))}
      </ul>
      <dialog
        ref={box}
        onClose={() => setOpen(null)}
        onClick={(e) => {
          // a tap on the dimmed backdrop (the dialog itself, outside its panel) closes it
          if (e.target === e.currentTarget) close();
        }}
        aria-label={f?.term}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-line bg-paper p-0 text-ink shadow-xl backdrop:bg-black/40"
      >
        {f && (
          <div className="px-5 pb-5 pt-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-serif text-xl font-semibold" style={{ color: "var(--tc, var(--accent))" }}>
                {f.term}
              </h3>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="-mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-lg text-muted hover:bg-panel"
              >
                ×
              </button>
            </div>
            <p className="mt-2 leading-relaxed">{f.text}</p>
            <ProfileLink term={f.term} />
          </div>
        )}
      </dialog>
    </>
  );
}

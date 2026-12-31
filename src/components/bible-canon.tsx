"use client";
/**
 * Which books are in your Bible? (hub ef46f2c8): the reader's canon decides which of Christianity's shelves the menu shows
 * as Scripture (src/lib/library-layers.ts CANONS and canonOverrides, checked by scripts/test-layers.mts). Picking
 * Catholic also makes the Douay-Rheims the Bible version, when the reader hasn't saved versions of their own.
 * In Settings (My scriptures) only: it was also in Display options, and two copies under two names read as two
 * settings. Verses Across only.
 */
import { useId, useMemo } from "react";
import { DEFAULT_VERSIONS, scriptureShelves } from "@/lib/catalog";
import { SITE_SIDE } from "@/lib/site";
import { getSettings, updateSettings, useSettings } from "@/lib/settings";
import { effectiveCanon, effectiveChoice, optionOf } from "@/lib/my-scriptures";
import { CANONS, canonOverrides, canonVersions, type Canon, type LayerOverrides } from "@/lib/library-layers";

/** The menu's overrides for the reader's canon (none on Library Across). */
export function useCanonOverrides(): LayerOverrides | undefined {
  const { bibleCanon, myScriptures, addonsOff } = useSettings();
  // (a canon whose add-on is switched off reads as "any": my-scriptures.ts effectiveCanon)
  return useMemo(() => {
    const canon = effectiveCanon(bibleCanon, effectiveChoice(myScriptures, scriptureShelves.map((r) => r.id)), addonsOff);
    return SITE_SIDE === "library" || canon === "any" ? undefined : canonOverrides(canon);
  }, [bibleCanon, myScriptures, addonsOff]);
}

/** Picks a canon (and, for Catholic, the Douay-Rheims when no Bible versions are saved yet). */
export function setBibleCanon(bibleCanon: Canon) {
  const s = getSettings();
  const bible = canonVersions(bibleCanon, s.versions.bible, DEFAULT_VERSIONS.bible ?? []);
  updateSettings({ bibleCanon, ...(bible ? { versions: { ...s.versions, bible } } : {}) });
}

export function BibleCanonControl() {
  const { bibleCanon, myScriptures, addonsOff } = useSettings();
  const id = useId();
  // (no Christianity among the chosen traditions and no list picked: nothing to set. A saved list still applies when
  // Christianity is opened through Show all scriptures or a Bible book, so it stays changeable)
  const chosen = effectiveChoice(myScriptures, scriptureShelves.map((r) => r.id));
  if (SITE_SIDE === "library" || (bibleCanon === "any" && chosen.length > 0 && !chosen.includes("christianity"))) return null;
  // the Latter-day Saint preset reads the Protestant canon's 66 books: say so on that choice
  // (Christianity's own part of the choice, so the label holds with another tradition chosen too)
  const lds = chosen.includes("christianity") && optionOf("christianity", addonsOff) === "latter-day-saint";
  const labelOf = (c: (typeof CANONS)[number]) => (lds && c.id === "protestant" ? "Bible (66 books) with the Latter-day Saint standard works" : c.label);
  const now = CANONS.find((c) => c.id === bibleCanon) ?? CANONS[0];
  return (
    <div className="space-y-2">
      <h3 id={id} className="text-xs font-semibold uppercase tracking-wide text-faint">
        Which books are in your Bible?
      </h3>
      <p className="text-sm text-muted">
        Only changes the list of books under Christianity, not which traditions show. Catholic also sets Douay-Rheims if
        you haven&rsquo;t picked versions. The Bible choices at the top set this for you.
      </p>
      <div role="radiogroup" aria-labelledby={id} className="grid gap-0.5 rounded-lg border border-line bg-raised p-0.5">
        {CANONS.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={bibleCanon === c.id}
            onClick={() => setBibleCanon(c.id)}
            className={`min-h-10 rounded-md px-3 text-left text-sm ${bibleCanon === c.id ? "bg-accent-soft font-medium text-accent" : "text-muted hover:text-ink"}`}
          >
            {labelOf(c)}
          </button>
        ))}
      </div>
      <p className="text-xs text-faint">
        {now.hint}
      </p>
    </div>
  );
}

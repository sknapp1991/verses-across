/**
 * Themes' tiny graphics (round 3, my brother, hub d8512f88: "some color, flair, maybe tiny graphics"):
 *
 *   GroupMark      a small line drawing for each group of themes (a heart for Love and mercy, scales for Right and wrong…),
 *                  in the group's colour (data-thg, the "Themes" block in globals.css); plain shapes, no figures
 *   TraditionMark  a tradition's own pattern (the one its page wears, globals.css .trad-landing[data-trad]) in a small
 *                  round badge, in the tradition's hue
 *
 * Both are decoration (aria-hidden): the words beside them say it all. Server-safe (no hooks), old Safari safe (inline
 * SVG; the badge's pattern is a -webkit-mask).
 */
import type { CSSProperties } from "react";

/** Each group's drawing: SVG path data on a 24 x 24 grid, stroked. */
const GROUP_PATHS: Record<string, string> = {
  // scriptures
  "love-and-mercy": "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
  "right-and-wrong": "M12 4v16M8 20h8M5 7h14M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z",
  "life-and-death": "M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9",
  "god-and-the-world": "M12 8a4 4 0 1 1 0 8a4 4 0 1 1 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",
  "the-spiritual-life": "M12 3c3 4 4 6 4 9a4 4 0 0 1-8 0c0-3 1-5 4-9zM12 11c1.3 1.6 1.6 2.4 1.6 3.4a1.6 1.6 0 0 1-3.2 0c0-1 .3-1.8 1.6-3.4zM6 21h12",
  "wisdom-and-knowledge": "M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5c2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6v13",
  "people-together": "M8.5 5.5a2.75 2.75 0 1 0 0 5.5a2.75 2.75 0 1 0 0-5.5zM15.5 5.5a2.75 2.75 0 1 0 0 5.5a2.75 2.75 0 1 0 0-5.5zM3 20c0-3.3 2.7-6 6-6c1.2 0 2.2.3 3 .8c.8-.5 1.8-.8 3-.8c3.3 0 6 2.7 6 6",
  "images-and-symbols": "M12 3l2.4 5.6L20 9.2l-4.3 3.9L17 19l-5-3l-5 3l1.3-5.9L4 9.2l5.6-.6z",
  // Library
  "growing-up": "M12 21v-9M12 12c0-4-3-6-7-6c0 4 3 6 7 6zM12 15c0-4 3-6 7-6c0 4-3 6-7 6z",
  "love-and-family": "M4 11l8-7l8 7M6 9.5V20h12V9.5M12 17.5s-3-1.9-3-4.2a1.6 1.6 0 0 1 3-.9a1.6 1.6 0 0 1 3 .9c0 2.3-3 4.2-3 4.2z",
  adventure: "M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18zM15.5 8.5l-2 5l-5 2l2-5z",
  "crime-and-justice": "M8 12a4 4 0 1 1 0 8a4 4 0 1 1 0-8zM10.8 13.2L20 4M16.5 7.5l2 2M14 10l2 2",
  society: "M3 21h18M5 21V10l4-3v14M9 21V5l6-2v18M15 21V9l4 2v10",
  "ideas-and-imagination": "M9 18h6M10 21h4M12 3a6 6 0 0 1 3.6 10.8c-.7.6-1.1 1.4-1.1 2.2H9.5c0-.8-.4-1.6-1.1-2.2A6 6 0 0 1 12 3z",
  // (a spider's web: not a crescent, which with a star reads as a faith's symbol)
  "dark-and-strange": "M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4M12 7l3.5 1.5L17 12l-1.5 3.5L12 17l-3.5-1.5L7 12l1.5-3.5z",
  "the-inner-life": "M12 12a1 1 0 1 1 1 1a3 3 0 0 1-4-3a5 5 0 0 1 7 -4a7 7 0 0 1 1 11a8 8 0 0 1-12-3",
};
/** A group with no drawing of its own: three dots. */
const DOTS = "M6 12h.01M12 12h.01M18 12h.01";

/** A group's drawing, `size` px, in the current colour. */
export function GroupMark({ id, size = 18, className = "" }: { id: string; size?: number; className?: string }) {
  const d = GROUP_PATHS[id] ?? DOTS;
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={GROUP_PATHS[id] ? 1.6 : 3} strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      <path d={d} />
    </svg>
  );
}

/** Whether a group has a drawing of its own (tests). */
export const hasGroupMark = (id: string) => !!GROUP_PATHS[id];

/**
 * A tradition's badge: its pattern (from its page) in a small circle of its hue. Put it inside an element with
 * data-trad (and class trad-landing, which carries the patterns); the "Themes" block in globals.css draws it.
 */
export function TraditionMark({ size = 28, style }: { size?: number; style?: CSSProperties }) {
  return <span aria-hidden="true" className="th-trad-mark" style={{ width: size, height: size, ...style }} />;
}

/**
 * The soft wash of colour behind the top of Themes (round 4, my brother: "slight background gradient in likeness to
 * articles/studylab but make unique to themes"): on /themes the groups' colours blended (globals.css .th-wash), on a
 * theme page its own group's (`tone`, data-thg). Put it right after the top bar in ToolShell's `bar`: a zero-height
 * anchor, so the bar stays the shell's first child and nothing moves; the CSS lays the hero and content over it and
 * lets the hero's painting fade into it instead of into plain paper. Decoration.
 */
export function ThemesWash({ tone }: { tone?: string }) {
  return (
    <div aria-hidden="true" className="th-wash-at" data-thg={tone}>
      <span className={tone ? "th-wash th-wash-one" : "th-wash"} />
    </div>
  );
}

/** What a passage marked "chosen" means, said once on each page that marks them (the notes in theme-view, -compare, -tradition). */
export const CHOSEN_NOTE =
  "Passages marked “chosen” were picked in a review as classic passages of their tradition on the theme (the review was done with AI and checked against the texts); the rest were found by AI comparing meaning.";

/**
 * The quiet "chosen" tag beside a passage's reference: picked in a review as one of the tradition's classic passages on
 * the theme (data/themes-curation.json), not found by similarity. Words, not a symbol, so it reads the same everywhere.
 */
export function ChosenMark() {
  return (
    <span className="th-chosen inline-flex items-center text-xs text-faint" title="Picked in a review (done with AI, checked against the texts) as a classic passage of this tradition on the theme">
      chosen
      <span className="sr-only"> as a classic passage on this theme</span>
    </span>
  );
}

/**
 * "AI translation" beside a passage's reference when its words come from an AI translation (data/catalog.json kind
 * "ai": the theme build writes "ai": true), so a passage, chosen or not, never passes for a published translation.
 */
export function AiMark() {
  return (
    <span className="th-ai inline-flex items-center text-xs text-faint" title="These words are from an AI translation (the site's own), not a published one">
      AI translation
    </span>
  );
}

/** The quiet tags after a passage's reference: "AI translation", then "chosen" (nothing when neither). */
export function PassageTags({ p }: { p: { chosen?: boolean; ai?: boolean } }) {
  if (!p.chosen && !p.ai) return null;
  return (
    <>
      {p.ai && <AiMark />}
      {p.chosen && <ChosenMark />}
    </>
  );
}

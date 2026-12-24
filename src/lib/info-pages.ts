/**
 * The info pages' colours (How the Bible came to be, Why Bibles differ, About; my brother, hub 9a91230c: "a facelift
 * like we did for articles/studylab/themes"). Plain data, so the server pages can use it (the components are in
 * src/components/info-page.tsx, a client module).
 *
 * Mid tones that read on light and dark paper and beside every palette's accent, the Study lab landing's family
 * (study-lab-landing.tsx GROUP_COLOUR) and Home's (globals.css .hm-*): fixed in every palette, Classic included, as
 * theirs are. Decoration only (a section's number ring, its fine rule, its soft band, a timeline's dots, the light on a
 * jump); text stays in the page's ink.
 */
import type { CSSProperties } from "react";

export type Hue = { c: string; soft: string };

export const HUE = {
  gold: { c: "#e0a548", soft: "rgba(224, 165, 72, 0.2)" },
  teal: { c: "#3fa39a", soft: "rgba(63, 163, 154, 0.2)" },
  rose: { c: "#e07a6b", soft: "rgba(224, 122, 107, 0.2)" },
  violet: { c: "#a884d6", soft: "rgba(168, 132, 214, 0.2)" },
  blue: { c: "#5b9bd5", soft: "rgba(91, 155, 213, 0.2)" },
  wine: { c: "#c9607a", soft: "rgba(201, 96, 122, 0.2)" },
  sky: { c: "#3fb0d9", soft: "rgba(63, 176, 217, 0.2)" },
  orange: { c: "#e48a3a", soft: "rgba(228, 138, 58, 0.2)" },
  green: { c: "#6fae5c", soft: "rgba(111, 174, 92, 0.2)" },
} satisfies Record<string, Hue>;

export type HueName = keyof typeof HUE;

/** A hue's CSS custom properties (--g, --g-soft), read by the .ip-* rules and the Study lab's .lab-flash. */
export const hueVars = (name: HueName) => ({ "--g": HUE[name].c, "--g-soft": HUE[name].soft }) as CSSProperties;

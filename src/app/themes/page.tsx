import type { Metadata } from "next";
import index from "../../../public/themes/index.json";
import { ThemesIndex } from "@/components/themes-list";
import type { ThemeSummary } from "@/lib/themes";
import { SITE_SIDE } from "@/lib/site";
import { pageMetadata } from "@/lib/page-meta";

export const metadata: Metadata = pageMetadata({
  title: "Themes",
  ogTitle: SITE_SIDE === "library" ? "Themes across the classic books" : "Themes across the world's scriptures",
  description:
    SITE_SIDE === "library"
      ? "Coming of age, revenge, voyages at sea and more across the classic books: each theme with a passage from the books that carry it most."
      : "Forgiveness, the flood, exile and mercy across the world's scriptures: over 60 themes, the passages from each tradition side by side.",
  path: "/themes",
});

// This site's themes (the other site's are there: /themes/<id> forwards).
const THEMES = (index as ThemeSummary[]).filter((t) => (t.side ?? "scriptures") === SITE_SIDE);

/**
 * Themes (TH): scripture themes and Library themes (public/themes/, scripts/themes/build.py); each theme opens
 * /themes/<id>. On the Study lab v3 layout (my brother, hub d8512f88; docs/study-lab-design-v3.md 5.7): Themes' own top bar
 * (ThemesTopBar), a hero, "Start here", the groups as a word cloud or a list, and a chapter's themes (src/components/themes-list.tsx).
 */
export default function ThemesPage() {
  return <ThemesIndex themes={THEMES} />;
}

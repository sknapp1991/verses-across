/**
 * /themes/<id>/<tradition>: all of one tradition's passages on a theme (up to 8, the theme build's PER_TRADITION) (the owner, Dec 28: "building it out within the
 * texts too ... so someone can further deep dive within a specific faith/text"), grouped by the tradition's own
 * shelves in catalog order (Old Testament, New Testament; Vedas, Upanishads, the Gita…), so the theme can be followed
 * through that faith's texts (src/components/theme-tradition.tsx; grouping in src/lib/theme-compare.ts).
 *
 * Built ahead of time for every tradition with DEEP_MIN (3) passages or more on one of this site's scripture themes
 * (src/lib/themes-server.ts deepDiveParams; Library themes have none, on purpose: their traditions only echo them);
 * any other address is a 404. The params come from this page alone, both segments at once: [id] has no layout, so a
 * parent's params never reach a child's generateStaticParams (scripts/test-theme-compare.mts checks the list). Offered to search engines only from DEEP_INDEX_MIN (6) passages, more than the theme page itself
 * shows of a tradition (fewer would mostly repeat it); not in the sitemap (the theme page links to each).
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_NAME, SITE_SIDE } from "@/lib/site";
import index from "../../../../../public/themes/index.json";
import type { Theme, ThemeSummary } from "@/lib/themes";
import { deepDiveParams, deepDiveSide, loadThemeServer, relatedThemesServer } from "@/lib/themes-server";
import { DEEP_INDEX_MIN, groupByShelf, hasDeepDive } from "@/lib/theme-compare";
import { pageMetadata } from "@/lib/page-meta";
import { ThemeTraditionPage } from "@/components/theme-tradition";

const THEMES = index as ThemeSummary[];
type Props = { params: Promise<{ id: string; tradition: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return deepDiveParams(SITE_SIDE, THEMES);
}

async function find(id: string, tradition: string) {
  const s = THEMES.find((x) => x.id === id);
  if (!s || (s.side ?? "scriptures") !== SITE_SIDE || !deepDiveSide(s)) return null;
  const t = await loadThemeServer(s.id);
  const tr = t?.traditions.find((x) => x.id === tradition);
  if (!t || !tr || !hasDeepDive(tr.passages.length)) return null;
  return { s, t, tr };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, tradition } = await params;
  const f = await find(id, tradition);
  if (!f) return {};
  const { s, tr } = f;
  const books = groupByShelf(tr.passages).flatMap((g) => g.books.map((b) => b.name));
  const title = `${s.name} in ${tr.name}: ${tr.passages.length} passages`;
  const description = `${tr.passages.length} passages on ${s.name.toLowerCase()} from ${tr.name}'s texts, in the order they stand (${books.slice(0, 4).join(", ")}${books.length > 4 ? "…" : ""}), each opening in the reader.`;
  const image = { url: `/og/themes/${s.id}.png`, width: 1200, height: 630, alt: `${title}: a theme on ${SITE_NAME}` };
  return {
    ...pageMetadata({ title, ogTitle: title, description, path: `/themes/${s.id}/${tr.id}`, image }),
    ...(tr.passages.length >= DEEP_INDEX_MIN ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function TraditionOnThemePage({ params }: Props) {
  const { id, tradition } = await params;
  const f = await find(id, tradition);
  if (!f) notFound();
  const { s, t, tr } = f;
  // related themes: this tradition's own page on them where it has one, else the theme itself
  const related = await relatedThemesServer(s, THEMES, 6);
  const rel = await Promise.all(
    related.map(async (r) => {
      const full: Theme | null = await loadThemeServer(r.id);
      const has = full?.traditions.find((x) => x.id === tr.id);
      return { id: r.id, name: r.name, deep: deepDiveSide(r) && !!has && hasDeepDive(has.passages.length) };
    }),
  );
  return (
    <ThemeTraditionPage
      theme={{ id: s.id, name: s.name, group: s.group, text: s.text }}
      tradition={{ id: tr.id, name: tr.name }}
      groups={groupByShelf(tr.passages.map((p) => ({ ref: p.ref, text: p.text, ...(p.chosen ? { chosen: p.chosen } : {}), ...(p.ai ? { ai: p.ai } : {}) })))}
      others={t.traditions.filter((x) => x.id !== tr.id).map((x) => ({ id: x.id, name: x.name }))}
      related={rel}
    />
  );
}

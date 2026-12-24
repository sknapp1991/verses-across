import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ORIGINS, SITE_NAME, SITE_SIDE } from "@/lib/site";
import index from "../../../../public/themes/index.json";
import { ThemeToolPage } from "@/components/theme-view";
import { nextInGroup, themeWayOn } from "@/lib/themes-browse";
import type { ThemeSummary } from "@/lib/themes";
import { loadThemeServer, relatedThemesServer, themeDescription, themeJsonLd, themeSeed } from "@/lib/themes-server";
import { themeQueryTitle, themeSearchTitle } from "@/lib/theme-titles";
import { pageMetadata, SITE_IMAGE } from "@/lib/page-meta";

/** A scripture theme's share picture, made at build time (scripts/build-theme-og.tsx). */
const themeOgImage = (id: string) => `/og/themes/${id}.png`;

const THEMES = index as ThemeSummary[];
type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return THEMES.filter((t) => (t.side ?? "scriptures") === SITE_SIDE).map((t) => ({ id: t.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const t = THEMES.find((x) => x.id === id);
  if (!t) return {};
  const side = t.side ?? "scriptures";
  // The other site's theme: its address there is the one to index (the page forwards).
  if (side !== SITE_SIDE) return { alternates: { canonical: `${ORIGINS[side]}/themes/${t.id}` } };
  const full = await loadThemeServer(t.id);
  // Scripture themes: the topic, then the question people search ("Forgiveness: what the Bible, the Quran and 13 more
  // traditions say", about 65 characters), from the traditions in its passages (src/lib/theme-titles.ts)
  const title = t.side === "library" ? `${t.name} in literature` : full ? themeSearchTitle(full) : `${t.name} across the world's scriptures`;
  const description = themeDescription(t, full);
  // its own share picture (scripts/build-theme-og.tsx); Library Across's themes use its site picture
  const image = side === "scriptures" ? { url: themeOgImage(t.id), width: 1200, height: 630, alt: `${title}: a theme on ${SITE_NAME}` } : SITE_IMAGE;
  return pageMetadata({ title, ogTitle: title, description, path: `/themes/${t.id}`, image });
}

export default async function ThemePage({ params }: Props) {
  const { id } = await params;
  const t = THEMES.find((x) => x.id === id);
  if (!t) notFound();
  // A theme of the other site (Verses Across / Library Across): it lives there.
  const side = t.side ?? "scriptures";
  if (side !== SITE_SIDE) permanentRedirect(`${ORIGINS[side]}/themes/${t.id}`);
  // previous / next within the same side (scripture themes, or Library themes), and the next in the same group
  const same = THEMES.filter((x) => x.side === t.side);
  const i = same.indexOf(t);
  const named = (x?: ThemeSummary) => (x ? { id: x.id, name: x.name } : undefined);
  // The passages shown at first come with the page (read at build time; the full list still loads in the browser).
  const full = await loadThemeServer(t.id);
  const ld = themeJsonLd(t);
  // Scripture themes: the H1 asks the theme's question (its name stays in the line above); "Related themes" below
  const heading = t.side !== "library" && full ? themeQueryTitle(full, 4) : t.name;
  // Related themes, previous / next and the next in the group, each said once (a few extra asked for, to fill in for
  // the ones dropped as repeats; my brother, hub d8512f88)
  const way = themeWayOn(
    (await relatedThemesServer(t, THEMES, 8)).map((r) => ({ id: r.id, name: r.name })),
    named(same[i - 1]),
    named(same[i + 1]),
    named(nextInGroup(THEMES, t.id)),
  );
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <ThemeToolPage theme={t} heading={heading} initial={full && themeSeed(full)} {...way} />
    </>
  );
}

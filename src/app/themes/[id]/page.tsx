import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ORIGINS, SITE_NAME, SITE_SIDE } from "@/lib/site";
import index from "../../../../public/themes/index.json";
import { ThemeView } from "@/components/theme-view";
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
  // previous / next within the same side (scripture themes, or Library themes)
  const same = THEMES.filter((x) => x.side === t.side);
  const i = same.indexOf(t);
  const prev = same[i - 1];
  const next = same[i + 1];
  const a = "underline underline-offset-2 hover:text-ink";
  // The passages shown at first come with the page (read at build time; the full list still loads in the browser).
  const full = await loadThemeServer(t.id);
  const ld = themeJsonLd(t);
  // Scripture themes: the H1 asks the theme's question (its name stays in the line above); "Related themes" below
  const heading = t.side !== "library" && full ? themeQueryTitle(full, 4) : t.name;
  const related = await relatedThemesServer(t, THEMES);
  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-3xl space-y-6 px-4 pb-16 pt-8 leading-relaxed md:px-8">
        <header className="space-y-2">
          <Link href={`/themes#${t.side}`} className={`text-sm ${a}`}>
            ← All themes
          </Link>
          <p className="text-xs font-semibold uppercase tracking-wide text-faint">
            {t.side === "library" ? "Library" : "Scriptures"} · {t.group}
            {heading !== t.name && <> · {t.name}</>}
          </p>
          <h1 className="font-serif text-3xl font-semibold text-ink">{heading}</h1>
          <p>{t.text}</p>
        </header>
        <ThemeView id={t.id} librarySide={t.side === "library"} initial={full && themeSeed(full)} />
        {related.length > 0 && (
          <nav aria-labelledby="related-themes" className="border-t border-line pt-4">
            <h2 id="related-themes" className="text-sm font-semibold text-ink">
              Related themes
            </h2>
            <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
              {related.map((r) => (
                <li key={r.id}>
                  <Link href={`/themes/${r.id}`} className="text-accent underline-offset-2 hover:underline">
                    {r.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <nav className="flex justify-between gap-4 border-t border-line pt-4 text-sm">
          {prev ? (
            <Link href={`/themes/${prev.id}`} className={a}>
              ← {prev.name}
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={`/themes/${next.id}`} className={a}>
              {next.name} →
            </Link>
          )}
        </nav>
      </div>
    </main>
  );
}

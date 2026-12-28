/**
 * /side-by-side?a=<ref>&b=<ref>[&c=<ref>][&theme=<id>]: two or three passages' whole chapters next to each other
 * (src/components/side-by-side.tsx; the owner, Dec 28: compare on a theme). The refs are checked here against the
 * catalog (fewer than two good ones is a 404). Each column's chapter, in the work's default version, comes with the
 * page (read on the server, as the reader's own pages do: test round Dec 28, the verses showed 5 s after the first
 * paint on a slow phone); another version the reader picked loads in the browser from the book files. Any
 * combination can be asked for, so these addresses are never indexed (the theme pages are the ones to find).
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SideBySide } from "@/components/side-by-side";
import { ChapterSeed } from "@/lib/chapter-store";
import { defaultVersionIds, sideOfWork } from "@/lib/catalog";
import { SITE_SIDE } from "@/lib/site";
import { loadChapterServer } from "@/lib/seo";
import type { Chapter } from "@/lib/schema";
import { parseSideBySide } from "@/lib/theme-compare";
import type { ThemeSummary } from "@/lib/themes";
import index from "../../../public/themes/index.json";

export const dynamic = "force-dynamic";

type Search = Promise<Record<string, string | string[] | undefined>>;

const THEMES = index as ThemeSummary[];

async function read(searchParams: Search) {
  const s = parseSideBySide(await searchParams);
  if (!s) return null;
  const t = s.theme ? THEMES.find((x) => x.id === s.theme) : undefined;
  return { refs: s.refs, theme: t ? { id: t.id, name: t.name } : undefined };
}

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const s = await read(searchParams);
  if (!s) notFound();
  return {
    title: `${s.refs.map((r) => r.label).join(" · ")}: side by side${s.theme ? ` (${s.theme.name})` : ""}`,
    robots: { index: false, follow: true },
  };
}

export default async function SideBySidePage({ searchParams }: { searchParams: Search }) {
  const s = await read(searchParams);
  if (!s) notFound();
  // (all the columns at once; a book of the other site loads in the browser from there)
  const chapters = await Promise.all(
    s.refs.map(async (r): Promise<Chapter | null> => {
      const version = defaultVersionIds(r.work)[0];
      if (!version || sideOfWork(r.work) !== SITE_SIDE) return null;
      const c = await loadChapterServer(r.work, version, r.book, r.chapter).catch(() => null);
      return c ? ({ work: r.work, version, book: r.book, chapter: r.chapter, ...c } as Chapter) : null;
    }),
  );
  return (
    <ChapterSeed chapters={chapters.filter((c): c is Chapter => !!c)}>
      <SideBySide refs={s.refs} theme={s.theme} seeded={chapters.map((c) => c?.version ?? "")} />
    </ChapterSeed>
  );
}

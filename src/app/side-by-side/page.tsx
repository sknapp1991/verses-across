/**
 * /side-by-side?a=<ref>&b=<ref>[&c=<ref>][&theme=<id>]: two or three passages' whole chapters next to each other
 * (src/components/side-by-side.tsx; the owner, Dec 28: compare on a theme). The refs are checked here against the
 * catalog (fewer than two good ones is a 404); the texts load in the browser from the reader's own book files. Any
 * combination can be asked for, so these addresses are never indexed (the theme pages are the ones to find).
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SideBySide } from "@/components/side-by-side";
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
  return <SideBySide refs={s.refs} theme={s.theme} />;
}

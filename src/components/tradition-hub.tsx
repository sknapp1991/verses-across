/**
 * The parts a tradition's own page (/traditions/<id>) adds after "Start reading" (src/app/traditions/[id]): every text
 * of the tradition on the site (each to its own page), its articles (the doorway first), the themes with passages from
 * its texts, and the study paths that read from it. Flowing lists in the tradition's colour (var(--tc), from data-trad
 * on the page), not boxes; every link at least 44px tall. Server-rendered, no script.
 */
import Link from "next/link";
import { Heading } from "./tradition-landing";
import type { HubArticle, HubWork } from "@/lib/tradition-hub-data";
import type { ThemeLink } from "@/lib/landing-server";

const n = (x: number) => x.toLocaleString("en-US");
const size = (w: HubWork) => `${w.books > 1 ? `${n(w.books)} books · ` : ""}${n(w.chapters)} ${w.chapters === 1 ? "chapter" : "chapters"}`;
const hue = { color: "var(--tc, var(--accent))" } as const;

type Paths = { id: string; title: string; blurb: string; href: string }[];

/** The "On this page" chips for the sections TraditionHubMore shows (only those it has something for). */
export function hubSectionChips(o: { works: unknown[]; articles: unknown[]; themes: unknown[]; paths: unknown[] }): { id: string; title: string }[] {
  return [
    ...(o.works.length ? [{ id: "texts", title: "Every text here" }] : []),
    ...(o.articles.length ? [{ id: "articles", title: "Articles" }] : []),
    ...(o.themes.length ? [{ id: "themes", title: "Themes" }] : []),
    ...(o.paths.length ? [{ id: "paths", title: "Study paths" }] : []),
  ];
}

export function TraditionHubMore({
  name,
  works,
  articles,
  themes,
  paths,
}: {
  name: string;
  works: HubWork[];
  articles: HubArticle[];
  themes: ThemeLink[];
  paths: Paths;
}) {
  return (
    <>
      {works.length > 0 && (
        <section aria-labelledby="texts-h">
          <Heading id="texts">
            <span id="texts-h">Every text here</span>
          </Heading>
          <p className="mb-2 text-sm text-muted">
            {works.length === 1 ? `The one text of ${name} on this site` : `All ${works.length} texts of ${name} on this site`}, each with its
            books, chapters and versions:
          </p>
          <ul className="grid gap-x-8 sm:grid-cols-2">
            {works.map((w) => (
              <li key={w.work} className="border-b border-line">
                <Link href={w.href} prefetch={false} className="flex min-h-11 items-baseline justify-between gap-3 py-2.5 hover:text-ink">
                  <span className="font-medium text-ink underline-offset-2 hover:underline">{w.name}</span>
                  <span className="shrink-0 text-xs text-faint">{size(w)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {articles.length > 0 && (
        <section aria-labelledby="articles-h">
          <Heading id="articles">
            <span id="articles-h">Articles</span>
          </Heading>
          <ul className="space-y-1">
            {articles.map((a) => (
              <li key={a.slug}>
                <Link href={a.href} className="group block min-h-11 py-1.5">
                  <span className="font-serif text-lg font-semibold text-ink group-hover:underline" style={{ textDecorationColor: "var(--tc, var(--accent))" }}>
                    {a.title} <span style={hue}>→</span>
                  </span>
                  <span className="block text-sm leading-relaxed text-muted">{a.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {themes.length > 0 && (
        <section aria-labelledby="themes-h">
          <Heading id="themes">
            <span id="themes-h">Themes</span>
          </Heading>
          <p className="mb-3 text-sm text-muted">Big themes with passages from {name}&rsquo;s texts, read beside the other traditions:</p>
          <ul className="flex flex-wrap gap-2">
            {themes.map((t) => (
              <li key={t.id}>
                <Link href={`/themes/${t.id}`} className="tc-tint inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-ink hover:underline">
                  {t.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {paths.length > 0 && (
        <section aria-labelledby="paths-h">
          <Heading id="paths">
            <span id="paths-h">Study paths</span>
          </Heading>
          <p className="mb-2 text-sm text-muted">Guided lessons that read from {name}&rsquo;s texts, at your own pace:</p>
          <ul className="space-y-1">
            {paths.map((p) => (
              <li key={p.id}>
                <Link href={p.href} prefetch={false} className="group block min-h-11 py-1.5">
                  <span className="font-semibold text-ink group-hover:underline">
                    {p.title} <span style={hue}>→</span>
                  </span>
                  <span className="block text-sm leading-relaxed text-muted">{p.blurb}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

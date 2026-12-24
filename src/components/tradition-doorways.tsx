/**
 * "Start here: the world's traditions": the 20 doorway articles as tiles in their traditions' colours (my brother,
 * hub 70070689). Compact on the Articles page, with a line of description on /traditions. The picture is the
 * article's own cover: its painting once it has one (build-articles picks it up), the drawn pattern until then.
 * No hooks: rendered by the Articles page (client) and /traditions (server).
 */
import Link from "next/link";
import type { ArticleSummary } from "@/lib/articles";
import { coverSvg } from "@/lib/article-cover";
import { TRADITION_DOORWAYS } from "@/lib/tradition-doorways";

export function TraditionDoorwayGrid({ articles, detail = false, read }: { articles: ArticleSummary[]; detail?: boolean; read?: (slug: string) => boolean }) {
  const bySlug = new Map(articles.map((a) => [a.slug, a]));
  return (
    <ul className={`grid gap-2 sm:gap-3 ${detail ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-2 md:grid-cols-4 xl:grid-cols-5"}`}>
      {TRADITION_DOORWAYS.map((t) => {
        const a = bySlug.get(t.slug);
        if (!a) return null;
        // (phones: the compact tiles leave the picture out, so long names have the width)
        const size = detail ? "block h-20 w-20" : "hidden h-14 w-14 sm:block";
        return (
          <li key={t.slug} data-trad={t.id}>
            <Link
              href={`/articles/${t.slug}`}
              aria-label={read?.(t.slug) ? `${t.name}, read` : undefined}
              className="group flex h-full min-h-16 items-center gap-2 overflow-hidden rounded-xl border border-l-4 border-line bg-panel p-2 outline-none transition hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none sm:gap-3 sm:p-3"
              style={{ borderLeftColor: "var(--tc, var(--accent))" }}
            >
              <span aria-hidden className={`relative shrink-0 overflow-hidden rounded-lg bg-raised ${size}`}>
                {a.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element -- our own painting, already a small webp
                  <img src={a.cover.src} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <span className="absolute inset-0 [&>svg]:block" dangerouslySetInnerHTML={{ __html: coverSvg(a, { w: 112, h: 112, ground: "var(--raised)", ring: "var(--line)" }) }} />
                )}
              </span>
              <span className="min-w-0 break-words [hyphens:manual]">
                <span className={`block font-serif font-semibold leading-snug text-ink ${detail ? "text-lg" : "text-sm sm:text-base"}`}>{t.name.replace("Zoroastrianism", "Zoroas\u00adtrianism")}</span>
                {detail && <span className="mt-0.5 block text-sm leading-snug text-muted">{a.description ?? a.summary}</span>}
                {read?.(t.slug) && (
                  <span className="block text-xs text-accent">
                    <span aria-hidden>✓ </span>Read
                  </span>
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

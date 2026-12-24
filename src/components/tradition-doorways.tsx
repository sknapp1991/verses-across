/**
 * "Start here: the world's traditions": the 20 doorway articles as tiles in their traditions' colours (my brother,
 * hub 70070689). Compact on the Articles page, with a line of description on /traditions. The picture is the
 * article's own cover: its painting once it has one (build-articles picks it up), the drawn pattern until then.
 * No hooks: rendered by the Articles page (client) and /traditions (server).
 *
 * The Articles page shows them as medium tiles (TraditionDoorwayTiles; hub e81cf735: the first big grid was "too
 * big/much space on desktop", the slim strip after it "now too small"), with "About each one" opening in place
 * (TraditionDoorwayAbout). Styles: "Articles landing refresh" in globals.css (al-door*, al-about*).
 */
import Link from "next/link";
import type { ArticleSummary } from "@/lib/articles";
import { coverSvg } from "@/lib/article-cover";
import { doorwayShortName, TRADITION_DOORWAYS } from "@/lib/tradition-doorways";

export function TraditionDoorwayGrid({
  articles,
  detail = false,
  read,
}: {
  articles: ArticleSummary[];
  detail?: boolean;
  read?: (slug: string) => boolean;
}) {
  const bySlug = new Map(articles.map((a) => [a.slug, a]));
  return (
    <ul
      className={`grid gap-2 sm:gap-3 ${detail ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-2 md:grid-cols-4 xl:grid-cols-5"}`}
    >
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
              <span
                aria-hidden
                className={`relative shrink-0 overflow-hidden rounded-lg bg-raised ${size}`}
              >
                {a.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element -- our own painting, already a small webp
                  <img
                    src={a.cover.src}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <span
                    className="absolute inset-0 [&>svg]:block"
                    dangerouslySetInnerHTML={{
                      __html: coverSvg(a, {
                        w: 112,
                        h: 112,
                        ground: "var(--raised)",
                        ring: "var(--line)",
                      }),
                    }}
                  />
                )}
              </span>
              <span className="min-w-0 break-words [hyphens:manual]">
                <span
                  className={`block font-serif font-semibold leading-snug text-ink ${detail ? "text-lg" : "text-sm sm:text-base"}`}
                >
                  {t.name.replace("Zoroastrianism", "Zoroas\u00adtrianism")}
                </span>
                {detail && (
                  <span className="mt-0.5 block text-sm leading-snug text-muted">
                    {a.description ?? a.summary}
                  </span>
                )}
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

/** A doorway's painting (its cover), or the drawn pattern until it has one. Decorative. */
function DoorArt({ a, size }: { a: ArticleSummary; size: number }) {
  return a.cover ? (
    // eslint-disable-next-line @next/next/no-img-element -- our own painting, already a small webp
    <img src={a.cover.src} alt="" loading="lazy" decoding="async" />
  ) : (
    <span dangerouslySetInnerHTML={{ __html: coverSvg(a, { w: size, h: size, ground: "var(--raised)", ring: "var(--line)" }) }} />
  );
}

/**
 * The 20 doorways as medium tiles (the Articles page, hub e81cf735 round 2, my brother: the slim strip was "now too
 * small. Can we find a better inbetween"): a painting with its tradition's colour under it, and the short name. Two
 * rows of ten from 1024px; below that the two rows scroll sideways (in reading order, row by row).
 */
export function TraditionDoorwayTiles({
  articles,
  read,
}: {
  articles: ArticleSummary[];
  read?: (slug: string) => boolean;
}) {
  const bySlug = new Map(articles.map((a) => [a.slug, a]));
  return (
    <div className="al-doors-scroll">
      <ul className="al-doors">
        {TRADITION_DOORWAYS.map((t) => {
          const a = bySlug.get(t.slug);
          if (!a) return null;
          const done = !!read?.(t.slug);
          const short = doorwayShortName(t);
          return (
            <li key={t.slug} data-trad={t.id}>
              <Link href={`/articles/${t.slug}`} title={a.description ?? a.summary} className="al-door">
                <span aria-hidden className="al-door-art">
                  <DoorArt a={a} size={128} />
                </span>
                <span className="al-door-name">
                  <span>
                    {short.replace("Zoroastrianism", "Zoroas\u00adtrianism").replace("Confucianism", "Confu\u00adcianism")}
                    {/* (the short name read aloud first, so the name heard matches the one seen) */}
                    {short !== t.name && <span className="sr-only">: {t.name}</span>}
                  </span>
                </span>
                {done && (
                  <span className="al-door-read">
                    <span aria-hidden>✓</span>
                    <span className="sr-only">, read</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * "About each one", opened in place on the Articles page (my brother: "when clicking about each one, can it not open a
 * new page? Lets try to keep everything within same view / panel"): each doorway's one line, and its link. The same
 * words as /traditions, which stays its own page (linked from the panel).
 */
export function TraditionDoorwayAbout({ articles }: { articles: ArticleSummary[] }) {
  const bySlug = new Map(articles.map((a) => [a.slug, a]));
  return (
    <ul className="al-about-list">
      {TRADITION_DOORWAYS.map((t) => {
        const a = bySlug.get(t.slug);
        if (!a) return null;
        return (
          <li key={t.slug} data-trad={t.id} className="al-about-item">
            <span aria-hidden className="al-about-art">
              <DoorArt a={a} size={80} />
            </span>
            <span className="min-w-0">
              <Link href={`/articles/${t.slug}`} className="al-about-name">
                {t.name}
              </Link>
              <span className="block text-sm leading-snug">{a.description ?? a.summary}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

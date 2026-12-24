/**
 * A doorway page (src/lib/restricted-doorways.ts): about a text its community keeps private, with no text, excerpt,
 * "Start reading" button or chapter grid. Server rendered, at /read/<id>.
 */
import Link from "next/link";
import type { Metadata } from "next";
import { DIRECTORY_NAME, DIRECTORY_PATH, directoryHref } from "@/lib/directory";
import { pageMetadata } from "@/lib/page-meta";
import { doorwayPath, type Doorway } from "@/lib/restricted-doorways";
import { catalog } from "@/lib/catalog";
import { BackLink, PageChrome } from "./page-chrome";

const a = "text-accent underline underline-offset-2 hover:text-ink";
const h2 = "font-serif text-xl font-semibold text-ink";

export const doorwayMetadata = (d: Doorway): Metadata =>
  pageMetadata({ title: `${d.title}: why it isn't here`, description: `${d.summary} Who they are, why the text isn't published here, and where to read about it.`, path: doorwayPath(d.id) });

export function DoorwayPage({ d }: { d: Doorway }) {
  const tradition = catalog.religions.find((r) => r.id === d.religion);
  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <PageChrome fallback={DIRECTORY_PATH} />
      <div className="mx-auto max-w-2xl space-y-7 px-4 pb-16 pt-8 leading-relaxed md:px-8">
        <header className="space-y-3">
          <BackLink fallback={directoryHref(d.religion)} className="text-sm underline underline-offset-2 hover:text-ink">
            ← Back
          </BackLink>
          <nav aria-label="Breadcrumb" className="text-sm">
            <Link href={DIRECTORY_PATH} className="underline underline-offset-2 hover:text-ink">
              {DIRECTORY_NAME}
            </Link>
            {tradition && (
              <>
                {" › "}
                <Link href={directoryHref(d.religion)} className="underline underline-offset-2 hover:text-ink">
                  {tradition.name}
                </Link>
              </>
            )}
          </nav>
          <h1 className="font-serif text-3xl font-semibold text-ink">{d.title}</h1>
          <p className="rounded-xl border border-line bg-panel px-4 py-3 text-ink">
            <span className="font-semibold">The text is not published here.</span> {d.why}
          </p>
        </header>
        <section className="space-y-3">
          <h2 className={h2}>{d.community}</h2>
          {d.about.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </section>
        <section className="space-y-3">
          <h2 className={h2}>What is publicly known</h2>
          <p>{d.text}</p>
        </section>
        <section className="space-y-3">
          <h2 className={h2}>Read about it</h2>
          <ul className="space-y-3">
            {d.links.map((l) => (
              <li key={l.url}>
                <a href={l.url} target="_blank" rel="noopener noreferrer" className={a}>
                  {l.label}
                </a>
                <span className="block text-sm">{l.note}</span>
              </li>
            ))}
            {d.books.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </section>
        {d.here.length > 0 && (
          <section className="space-y-3">
            <h2 className={h2}>{d.hereTitle ?? "What you can read here"}</h2>
            <ul className="space-y-3">
              {d.here.map((x) => (
                <li key={x.href}>
                  <Link href={x.href} className={a}>
                    {x.label}
                  </Link>
                  <span className="block text-sm">{x.note}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}

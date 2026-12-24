/**
 * A book's overview on its own page (landing-page.tsx, under the title; src/lib/book-overviews.ts). Closed: what the
 * book is, in a few sentences. Opened: where to start, where it comes from (the tradition's view and historians' view,
 * side by side and labelled), how it's laid out, key passages, themes, people and places, what to read next, the
 * sources actually read, and further reading (named, not leaned on), under the "Written with AI" label.
 * A phone in Simple mode gets the short version (globals.css .ov-*): the first sentence closed; opened, without the
 * outline, people and places and further reading.
 * A plain <details>: no script, rendered on the server.
 */
import Link from "next/link";
import type { OverviewView } from "@/lib/book-overviews";

const a = "text-accent underline-offset-2 hover:underline";
const h3 = "text-sm font-semibold text-ink";
const KIND: Record<OverviewView["sources"][number]["kind"], string> = {
  text: "the text",
  "public-domain": "public domain",
  modern: "modern study",
};

/** "Galilee, Cana and Samaria", each a link when it has one. */
function Names({ list }: { list: { name: string; href?: string }[] }) {
  return (
    <>
      {list.map((x, i) => (
        <span key={x.name}>
          {i > 0 && (i === list.length - 1 ? " and " : ", ")}
          {x.href ? (
            <Link href={x.href} prefetch={false} className={a}>
              {x.name}
            </Link>
          ) : (
            x.name
          )}
        </span>
      ))}
    </>
  );
}

function SourceList({ title, list }: { title: string; list: OverviewView["sources"] }) {
  return (
    <div>
      <h3 className={h3}>{title}</h3>
      <ul className="mt-1.5 space-y-1 text-xs text-faint">
        {list.map((s) => (
          <li key={s.title}>
            {s.href ? (
              s.href.startsWith("http") ? (
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
                  {s.title}
                </a>
              ) : (
                <Link href={s.href} prefetch={false} className="underline underline-offset-2 hover:text-ink">
                  {s.title}
                </Link>
              )
            ) : (
              s.title
            )}{" "}
            <span>({KIND[s.kind]})</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BookOverview({ view, id = "overview-h" }: { view: OverviewView; id?: string }) {
  return (
    <section aria-labelledby={id} className="rounded-xl border border-line px-4 pb-1 pt-3">
      <h2 id={id} className="font-serif text-lg font-semibold text-ink">
        Overview
      </h2>
      <p className="mt-1">
        {view.lead}
        {view.rest && <span className="ov-rest"> {view.rest}</span>}
      </p>
      <p className="mt-1 text-xs text-faint">Written with AI.</p>
      <details>
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-accent">More about this book</summary>
        <div className="space-y-5 pb-3 pt-1">
          {view.rest && <p className="ov-rest-again">{view.rest}</p>}
          <p className="text-xs text-faint">
            Written with AI. Sources read are listed below. {view.checked ? "Checked against them by a second reader." : "Not yet checked by a second reader."}
          </p>

          <div>
            <h3 className={h3}>Where to start</h3>
            <p className="mt-1 text-sm">
              <Link href={view.start.href} prefetch={false} className={a}>
                {view.start.label}
              </Link>
              <span className="block">{view.start.why}</span>
            </p>
          </div>

      <div>
        <h3 className={h3}>Where it comes from</h3>
        <div className="mt-2 grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-lg border border-line bg-raised p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-faint">What the tradition says</p>
            <p className="mt-1">{view.tradition}</p>
          </div>
          <div className="rounded-lg border border-line bg-raised p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-faint">What historians think</p>
            <p className="mt-1">{view.historians}</p>
          </div>
        </div>
      </div>

      <div className="ov-extra">
        <h3 className={h3}>How it&rsquo;s laid out</h3>
        <ol className="mt-1.5 space-y-1 text-sm">
          {view.outline.map((s) => (
            <li key={s.range} className="flex flex-wrap items-baseline gap-x-2">
              <Link href={s.href} prefetch={false} className={`${a} shrink-0`}>
                {s.label}
              </Link>
              <span>{s.title}</span>
            </li>
          ))}
        </ol>
      </div>

      <div>
        <h3 className={h3}>Key passages</h3>
        <ul className="mt-1.5 space-y-2 text-sm">
          {view.passages.map((p) => (
            <li key={p.ref}>
              <Link href={p.href} prefetch={false} className={a}>
                {p.label}
              </Link>
              <span className="block">{p.why}</span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className={h3}>Themes</h3>
        <ul className="mt-1.5 flex flex-wrap gap-1.5 text-sm">
          {view.themes.map((t) => (
            <li key={t} className="rounded-full border border-line px-2.5 py-0.5">
              {t}
            </li>
          ))}
        </ul>
      </div>

      {(view.people.length > 0 || view.places.length > 0) && (
        <div className="ov-extra space-y-1 text-sm">
          <h3 className={h3}>People and places</h3>
          {view.people.length > 0 && (
            <p>
              <span className="text-faint">People: </span>
              <Names list={view.people} />.
            </p>
          )}
          {view.places.length > 0 && (
            <p>
              <span className="text-faint">Places: </span>
              <Names list={view.places} />.
            </p>
          )}
        </div>
      )}

      {view.readNext.length > 0 && (
        <div>
          <h3 className={h3}>Read next</h3>
          <ul className="mt-1.5 space-y-2 text-sm">
            {view.readNext.map((r) => (
              <li key={r.href}>
                <Link href={r.href} prefetch={false} className={a}>
                  {r.name}
                </Link>
                <span className="block">{r.why}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <SourceList title="Sources" list={view.sources} />
      {view.furtherReading.length > 0 && (
            <div className="ov-extra">
              <SourceList title="For further reading" list={view.furtherReading} />
            </div>
          )}
        </div>
      </details>
    </section>
  );
}

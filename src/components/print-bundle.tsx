"use client";
/**
 * "Make a PDF bundle": choose a work and a version, the whole work or some of its books, Add; reorder or remove; Save
 * as PDF opens them in that order on /print. The list is kept in the address (?p=), so it can be bookmarked or sent.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { booksOfWork, catalog, getVersion, sideOfWork, versionsForWork } from "@/lib/catalog";
import { shelvesOf, workName, type OfflineIndex } from "@/lib/landing";
import { booksFor, formatSelection, LARGE_BYTES, MAX_BYTES, MAX_ITEMS, pdfBlocked, pdfVersionFor, selectionBytes, type Item } from "@/lib/print-book";
import { itemName } from "@/lib/print-title";
import { SITE_SIDE } from "@/lib/site";

const WORKS = catalog.works.filter((w) => sideOfWork(w.id) === SITE_SIDE && booksOfWork(w.id).length > 0);
/** The works by tradition, each once, under the first shelf it is on. */
const GROUPS: { name: string; works: { id: string; name: string }[] }[] = [];
for (const w of WORKS) {
  const name = shelvesOf(booksOfWork(w.id))[0]?.religion.name ?? "Other";
  let g = GROUPS.filter((x) => x.name === name)[0];
  if (!g) GROUPS.push((g = { name, works: [] }));
  g.works.push(w);
}

const BTN = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-3 text-sm font-medium disabled:opacity-40";
const FIELD = "min-h-11 w-full rounded-lg border border-line bg-raised px-2 text-sm text-ink";

export function PrintBundle({ initial, work: startWork }: { initial: Item[]; work?: string }) {
  const first = WORKS.filter((w) => w.id === startWork)[0]?.id ?? WORKS.filter((w) => w.id === "bible")[0]?.id ?? WORKS[0].id;
  const [work, setWork] = useState(first);
  const [version, setVersion] = useState(() => pdfVersionFor(first)?.id ?? "");
  const [some, setSome] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [items, setItems] = useState<Item[]>(initial);
  const [index, setIndex] = useState<OfflineIndex | null>(null);

  useEffect(() => {
    fetch("/offline/index.json")
      .then((r) => (r.ok ? r.json() : null))
      .then(setIndex, () => {});
  }, []);

  const change = (next: Item[]) => {
    setItems(next);
    window.history.replaceState(window.history.state, "", next.length ? `/print/bundle?p=${formatSelection(next)}` : "/print/bundle");
  };
  const pickWork = (id: string) => {
    setWork(id);
    setVersion(pdfVersionFor(id, [], index)?.id ?? "");
    setPicked([]);
    setSome(false);
  };

  const versions = versionsForWork(work);
  const has = index?.texts[`${work}/${version}`]?.books;
  const books = booksOfWork(work).filter((b) => !has || !!has[b.id]);
  const canAdd = !!version && items.length < MAX_ITEMS && (!some || picked.length > 0);
  const add = () => {
    change([...items, some ? { version, books: books.filter((b) => picked.indexOf(b.id) >= 0).map((b) => b.id) } : { version }]);
    setPicked([]);
  };
  const move = (i: number, by: number) => {
    const next = items.slice();
    const [it] = next.splice(i, 1);
    next.splice(i + by, 0, it);
    change(next);
  };

  const resolved = items.map((i) => booksFor(i, index)!);
  const bytes = selectionBytes(resolved, index);
  const blocked = items.some((i) => pdfBlocked(getVersion(i.version)!));
  const tooBig = bytes > MAX_BYTES;
  const notPdf = versions.filter((v) => pdfBlocked(v));

  return (
    <main className="h-app overflow-y-auto bg-paper text-ink">
      <div className="mx-auto max-w-2xl space-y-6 px-4 pb-16 pt-6">
        <Link href="/read" className={`${BTN} border border-line bg-raised`}>
          ← Back to reading
        </Link>
        <header>
          <h1 className="font-serif text-3xl font-semibold">Make a PDF bundle</h1>
          <p className="mt-1 text-sm text-muted">Add whole works or single books. They print in the order listed, with one contents page and the credits.</p>
        </header>

        <section className="space-y-3 rounded-xl border border-line bg-panel p-3">
          <label className="block text-sm font-medium">
            Work
            <select value={work} onChange={(e) => pickWork(e.target.value)} className={FIELD}>
              {GROUPS.map((g) => (
                <optgroup key={g.name} label={g.name}>
                  {g.works.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Version
            <select value={version} onChange={(e) => { setVersion(e.target.value); setPicked([]); }} className={FIELD}>
              {!version && <option value="">No version can be saved as PDF</option>}
              {versions.map((v) => (
                <option key={v.id} value={v.id} disabled={!!pdfBlocked(v)}>
                  {v.abbr} · {v.name}
                  {pdfBlocked(v) ? " (no PDF)" : ""}
                </option>
              ))}
            </select>
          </label>
          {notPdf.map((v) => (
            <p key={v.id} className="text-xs text-muted">
              {v.abbr} is left out: {pdfBlocked(v)}.
            </p>
          ))}
          {booksOfWork(work).length > 1 && (
            <fieldset className="flex flex-wrap gap-x-5 text-sm">
              <legend className="sr-only">What to add</legend>
              <label className="flex min-h-11 items-center gap-2">
                <input type="radio" name="what" checked={!some} onChange={() => setSome(false)} className="h-5 w-5" /> The whole work
              </label>
              <label className="flex min-h-11 items-center gap-2">
                <input type="radio" name="what" checked={some} onChange={() => setSome(true)} className="h-5 w-5" /> Choose books
              </label>
            </fieldset>
          )}
          {some && (
            <div className="grid max-h-72 grid-cols-1 gap-x-4 overflow-y-auto rounded-lg border border-line px-2 sm:grid-cols-2">
              {books.map((b) => (
                <label key={b.id} className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={picked.indexOf(b.id) >= 0}
                    onChange={(e) => setPicked((p) => (e.target.checked ? [...p, b.id] : p.filter((x) => x !== b.id)))}
                    className="h-5 w-5 shrink-0"
                  />
                  {b.name}
                </label>
              ))}
            </div>
          )}
          <button type="button" onClick={add} disabled={!canAdd} className={`${BTN} w-full bg-accent text-accent-ink`}>
            Add
          </button>
          {items.length >= MAX_ITEMS && <p className="text-xs text-muted">A bundle holds up to {MAX_ITEMS} items.</p>}
        </section>

        <section className="space-y-2" aria-label="In your bundle">
          <h2 className="font-serif text-xl font-semibold">In your bundle</h2>
          {!items.length && <p className="text-sm text-muted">Nothing yet. Choose a work above and tap Add.</p>}
          <ol className="space-y-2">
            {resolved.map((r, i) => (
              <li key={`${i}-${items[i].version}`} className="flex items-center gap-2 rounded-lg border border-line bg-panel p-2">
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block font-medium">{itemName(r)}</span>
                  <span className="block text-muted">
                    {r.version.abbr}
                    {r.books.length === 1 && workName(r.version.work) !== r.books[0].name ? ` · ${workName(r.version.work)}` : ""}
                    {pdfBlocked(r.version) ? " · can't be saved as PDF" : ""}
                  </span>
                </span>
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${itemName(r)} up`} className={`${BTN} border border-line bg-raised`}>
                  ↑
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={`Move ${itemName(r)} down`} className={`${BTN} border border-line bg-raised`}>
                  ↓
                </button>
                <button type="button" onClick={() => change(items.filter((_, k) => k !== i))} aria-label={`Remove ${itemName(r)}`} className={`${BTN} border border-line bg-raised`}>
                  ✕
                </button>
              </li>
            ))}
          </ol>
        </section>

        {tooBig && <p className="text-sm">Too large for one PDF. Remove something.</p>}
        {!tooBig && bytes > LARGE_BYTES && <p className="text-sm text-muted">Large: works best on a computer.</p>}
        {blocked && <p className="text-sm">Remove the item that can&rsquo;t be saved as PDF.</p>}
        {items.length > 0 && !tooBig && !blocked ? (
          <a href={`/print?p=${formatSelection(items)}`} className={`${BTN} w-full bg-accent text-accent-ink`}>
            Save as PDF
          </a>
        ) : (
          <button type="button" disabled className={`${BTN} w-full bg-accent text-accent-ink`}>
            Save as PDF
          </button>
        )}
      </div>
    </main>
  );
}

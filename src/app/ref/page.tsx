import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { pageMetadata } from "@/lib/page-meta";
import { REF_KIND_LABEL, REF_PUBLIC, type RefIndex, type RefIndexRow } from "@/lib/ref";
import index from "../../../public/ref/index.json";

/**
 * The reference shelf (docs/knowledge-base-plan.md section 5): every entry, places and people, A to Z, each with its
 * one line. Static (scripts/kb/build.mts writes the index). Noindex while REF_PUBLIC is false (src/lib/ref.ts).
 */
export const metadata: Metadata = {
  ...pageMetadata({ title: "Reference", description: "Short entries of our own for people and places in the world's scriptures.", path: "/ref" }),
  ...(REF_PUBLIC ? {} : { robots: { index: false, follow: false } }),
};

const ROWS = (index as RefIndex).rows;

function Group({ id, title, rows }: { id: string; title: string; rows: RefIndexRow[] }) {
  return (
    <section aria-labelledby={id} className="space-y-2">
      <h2 id={id} className="font-serif text-xl font-semibold text-ink">
        {title} <span className="text-sm font-normal text-faint">({rows.length})</span>
      </h2>
      <ul className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
        {rows.map((r) => (
          <li key={r.s}>
            <Link href={`/ref/${r.s}`} className="font-medium text-accent underline-offset-2 hover:underline">
              {r.n}
            </Link>
            {r.k !== "place" && r.k !== "person" && <span className="text-faint"> · {REF_KIND_LABEL[r.k]}</span>}
            <span className="block text-muted">{r.l}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function RefIndexPage() {
  if (SITE_SIDE !== "scriptures") notFound();
  const places = ROWS.filter((r) => r.k === "place");
  const people = ROWS.filter((r) => r.k !== "place");
  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <div className="mx-auto max-w-3xl space-y-8 px-4 pb-16 pt-8 leading-relaxed md:px-8">
        <header className="space-y-2">
          <h1 className="font-serif text-3xl font-semibold text-ink">Reference</h1>
          <p>Short entries of our own for people and places, each with the passages that name it and the pages on this site that link to it.</p>
        </header>
        <Group id="ref-places" title="Places in the Bible" rows={places} />
        <Group id="ref-people" title="People, gods and other figures" rows={people} />
      </div>
    </main>
  );
}

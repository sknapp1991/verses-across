"use client";
/**
 * Sacred trees (private lab, my brother, hub 2eb87843): trees across religions, grouped by theme (world trees, trees
 * of life and knowledge, awakening, the cross, Islam, the Tree of Peace, groves, parables and more). Each with the
 * passage from the site's own books, how it is shown in art and ritual, and its meaning as the tradition explains it.
 * A group's painting shows at its top once it exists (`image` in src/lib/trees.ts). Loaded only behind the founder gate.
 */
import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { ALL_TREES, GROUPS, type TextRef, type Tree, type TreeGroup } from "@/lib/trees";
import { ART_PATH, PARABLES_PATH } from "@/lib/private-lab";
import { RefLink, foundRef } from "./ref-link";
import { LabTopBar } from "./lab-top-bar";

const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Where a group points on to another lab page. */
const SEE_ALSO: Record<string, { href: string; label: string }> = {
  parables: { href: PARABLES_PATH, label: "Parables and teaching stories: all of Jesus' parables and the Old Testament fables" },
  cross: { href: ART_PATH, label: "Sacred art across the ages: the cross, Eden and the Tree of Jesse in art" },
  more: { href: ART_PATH, label: "Sacred art across the ages" },
};

/** A passage in the site's books: hover (or tap on a phone) shows it in a card; click opens it in the reader. */
function TextLink({ r }: { r: TextRef }) {
  return <RefLink r={foundRef({ work: r.w, book: r.b, chapter: r.c, verse: r.v, endVerse: r.to }, r.l)} className="text-accent hover:underline" />;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-0.5">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">{label}</h4>
      <div className="text-sm text-ink">{children}</div>
    </div>
  );
}

function TreeCard({ t }: { t: Tree }) {
  return (
    <li id={`t-${t.id}`} className="mb-4 inline-flex w-full scroll-mt-16 break-inside-avoid flex-col gap-3 rounded-2xl border border-line bg-panel p-4">
      <header className="space-y-0.5">
        <h3 className="font-serif text-xl font-semibold leading-snug text-ink">{t.name}</h3>
        <p className="text-sm text-muted">{t.from}</p>
      </header>
      {t.quote && (
        <blockquote className="rounded-xl border-l-4 border-accent bg-raised px-4 py-3">
          <p className="font-serif text-ink">&ldquo;{t.quote.text}&rdquo;</p>
          <p className="mt-1 text-sm">
            <TextLink r={t.quote.ref} />
          </p>
        </blockquote>
      )}
      <Field label="The story">{t.story}</Field>
      <Field label="In art and ritual">{t.art}</Field>
      <Field label="What it means">{t.meaning}</Field>
      {(t.read?.length || t.library) && (
        <Field label="Read more">
          <ul className="space-y-1">
            {t.read?.map((r) => (
              <li key={r.l}>
                <TextLink r={r} />
              </li>
            ))}
            {t.library && (
              <li>
                <a href={t.library.href} className="text-accent hover:underline">
                  {t.library.label}
                </a>{" "}
                <span className="text-faint">(Library Across)</span>
              </li>
            )}
          </ul>
        </Field>
      )}
    </li>
  );
}

function Group({ g }: { g: TreeGroup }) {
  const see = SEE_ALSO[g.id];
  return (
    <section id={g.id} className="scroll-mt-16 space-y-3">
      {g.image && (
        <figure className="space-y-1">
          {/* eslint-disable-next-line @next/next/no-img-element -- the group's own painting, a fixed file in public/lab-img */}
          <img src={g.image} alt="" className="aspect-[16/7] w-full rounded-2xl border border-line object-cover" loading="lazy" />
          <figcaption className="text-xs text-faint">Illustration made with AI.</figcaption>
        </figure>
      )}
      <h2 className="font-serif text-2xl font-semibold text-ink">{g.title}</h2>
      <p className="text-muted">{g.intro}</p>
      <ul className="gap-4 md:columns-2">
        {g.trees.map((t) => (
          <TreeCard key={t.id} t={t} />
        ))}
      </ul>
      {see && (
        <p className="text-sm text-muted">
          See also:{" "}
          <Link href={see.href} className="text-accent hover:underline">
            {see.label}
          </Link>
        </p>
      )}
    </section>
  );
}

export function TreesView() {
  // open at a linked group or tree (#world, #t-bodhi): the view loads after the gate, so the browser's own jump has passed
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, []);
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-5xl space-y-10 px-4 py-6">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Sacred trees</h1>
          <p className="max-w-3xl text-muted">
            {ALL_TREES.length} trees from scripture, myth and ritual across many traditions: world trees, trees of life, trees of awakening, the cross, the trees
            of the Qur&rsquo;an, the Tree of Peace, holy groves and the trees of parables. Each with the passage from the site&rsquo;s own books where we have
            it, how it is shown in art and ritual, and what it means as the tradition itself explains it.
          </p>
          <nav aria-label="On this page" className="flex flex-wrap gap-2 pt-1">
            {GROUPS.map((g) => (
              <button key={g.id} type="button" onClick={() => goTo(g.id)} className="min-h-11 rounded-full border border-line bg-panel px-4 text-sm text-ink hover:bg-raised">
                {g.title}
              </button>
            ))}
          </nav>
        </header>

        {GROUPS.map((g) => (
          <Group key={g.id} g={g} />
        ))}

        <p className="border-t border-line pt-4 text-xs text-faint">
          Quotations are from the site&rsquo;s own public-domain texts, as printed there (the King James Version, Pickthall&rsquo;s Qur&rsquo;an, Bellows&rsquo;
          Poetic Edda, Besant&rsquo;s Gita, M&uuml;ller&rsquo;s Upanishads, SuttaCentral&rsquo;s translations, Chamberlain&rsquo;s Kojiki and others). Where a
          tree comes from hadith, folklore or a text not in the library, the card says so. Readings are given as each tradition or its scholars give them.
        </p>
      </div>
    </main>
  );
}

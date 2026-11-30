"use client";
/**
 * Names of God (private lab, my brother, Nov 30, hub 5b66eaa8): the Hebrew names and titles, the YHWH compound names
 * (marked honestly as place, altar or devotional names), Aramaic and Greek, titles of the Messiah and of the Spirit,
 * how the KJV prints them, Exodus 34:6-7, a comparison with Islam's beautiful names, a timeline of first appearances
 * that jumps to each card, and questions. Data: src/lib/divine-names.ts. Loaded only behind the founder gate.
 */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { COVENANTS_PATH, PRIVATE_LAB_PATH, TEMPLES_PATH, VISIONS_PATH } from "@/lib/private-lab";
import {
  GROUPS,
  ISLAM_INTRO,
  ISLAM_PARALLELS,
  ISLAM_VIEWS,
  KJV_FORMS,
  NAMES,
  PROCLAIMED,
  PROCLAIMED_ECHOES,
  PROCLAIMED_VIEWS,
  QUESTIONS,
  canonPos,
  parseRef,
  refHref,
  refLabel,
  type DivineName,
  type Line,
  type Ref,
  type Strong,
  type View,
} from "@/lib/divine-names";

const hebrewFont = { fontFamily: "var(--font-hebrew), 'SBL Hebrew', serif" };
const greekFont = { fontFamily: "var(--font-greek), var(--font-serif)" };

const PAGE_PATH: Record<"covenants" | "visions" | "temples", string> = {
  covenants: COVENANTS_PATH,
  visions: VISIONS_PATH,
  temples: TEMPLES_PATH,
};

/* ---------------- small pieces ---------------- */

function RefLink({ r }: { r: Ref }) {
  return (
    <Link href={refHref(r)} className="whitespace-nowrap text-accent hover:underline">
      {refLabel(r)}
    </Link>
  );
}

function Refs({ refs }: { refs?: Ref[] }) {
  if (!refs?.length) return null;
  return (
    <span className="text-sm">
      {" "}
      (
      {refs.map((r, i) => (
        <span key={r}>
          {i > 0 && "; "}
          <RefLink r={r} />
        </span>
      ))}
      )
    </span>
  );
}

const LineText = ({ l }: { l: Line }) => (
  <>
    {l.t}
    <Refs refs={l.refs} />
  </>
);

function Section({ id, title, children, intro }: { id: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-4 space-y-3">
      <h2 className="font-serif text-2xl font-semibold text-ink">{title}</h2>
      {intro && <p className="text-muted">{intro}</p>}
      {children}
    </section>
  );
}

function StrongLink({ s }: { s: Strong }) {
  return (
    <Link href={`/word-journeys?w=${s.n}`} className="whitespace-nowrap text-accent hover:underline">
      Strong&rsquo;s {s.n}
    </Link>
  );
}

/** One verse (or a short range) from the site's own files, shown exactly as written. */
const bookCache = new Map<string, Promise<Record<string, { verses: { v: string; t: string }[] }> | null>>();
function verseText(ref: Ref, version: string): Promise<string | null> {
  const p = parseRef(ref);
  if (!p || p.work !== "bible" || !p.verse) return Promise.resolve(null);
  const key = `${version}/${p.book}`;
  if (!bookCache.has(key))
    bookCache.set(
      key,
      fetch(`/texts/bible/${version}/${p.book}.json`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => (j ? j.chapters : null))
        .catch(() => null),
    );
  const from = p.verse;
  const to = p.endVerse ?? p.verse;
  return bookCache.get(key)!.then((ch) => {
    const vs = ch?.[String(p.chapter)]?.verses.filter((v) => Number(v.v) >= from && Number(v.v) <= to);
    return vs && vs.length ? vs.map((v) => v.t).join(" ") : null;
  });
}

function KeyVerse({ r, version = "kjv", label = "KJV" }: { r: Ref; version?: string; label?: string }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void verseText(r, version).then((t) => live && setText(t));
    return () => {
      live = false;
    };
  }, [r, version]);
  const arabic = version === "vandyck";
  return (
    <blockquote className="rounded-xl border-l-4 border-accent bg-raised px-4 py-3">
      <p className={arabic ? "text-right text-lg text-ink" : "font-serif text-ink"} lang={arabic ? "ar" : undefined} dir={arabic ? "rtl" : undefined}>
        {text ?? "…"}
      </p>
      <p className="mt-1 text-sm">
        <RefLink r={r} /> <span className="text-faint">{label}</span>
      </p>
    </blockquote>
  );
}

function Views({ title, views }: { title: string; views?: View[] }) {
  if (!views?.length) return null;
  return (
    <div className="space-y-1">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">{title}</h4>
      <ul className="space-y-1.5">
        {views.map((v) => (
          <li key={v.who + v.t.slice(0, 20)} className="text-sm text-muted">
            <span className="font-semibold text-ink">{v.who}:</span> {v.t}
            <Refs refs={v.refs} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">{label}</h4>
      <div className="text-sm text-ink">{children}</div>
    </div>
  );
}

/* ---------------- the timeline of first appearances ---------------- */

const DIVISIONS: [number, string][] = [
  [0, "Law"],
  [5, "History"],
  [17, "Poetry"],
  [22, "Prophets"],
  [39, "Gospels"],
  [43, "Acts"],
  [44, "Letters"],
  [65, "Revelation"],
];

const shortName = (n: DivineName) => n.name.replace(/ \(.*\)$/, "").replace(/,.*$/, "");

const GAP = 17;
const TOP = 16;
const AXIS_X = 74;

/** Dots at their true place on the line; labels pushed down just enough not to overlap. */
function layoutTimeline() {
  const items = NAMES.map((n) => ({ n, pos: canonPos(n.first.ref) }))
    .filter((x): x is { n: DivineName; pos: number } => x.pos !== null)
    .sort((a, b) => a.pos - b.pos);
  const len = Math.max(items.length * GAP, 520);
  const yOf = (pos: number) => TOP + (pos / 66) * len;
  const placed: { n: DivineName; y: number; ly: number }[] = [];
  let last = -Infinity;
  for (const x of items) {
    const y = yOf(x.pos);
    const ly = Math.max(y, last + GAP);
    last = ly;
    placed.push({ n: x.n, y, ly });
  }
  return { len, yOf, placed, height: Math.max(TOP + len, last) + 16 };
}

function Timeline({ onPick }: { onPick: (id: string) => void }) {
  const { len, yOf, placed, height } = layoutTimeline();
  return (
    <figure className="space-y-2 rounded-2xl border border-line bg-panel p-3">
      <svg viewBox={`0 0 340 ${height}`} className="mx-auto block w-full max-w-md" role="group" aria-label="Where each name first appears, from Genesis to Revelation">
        <line x1={AXIS_X} y1={TOP} x2={AXIS_X} y2={TOP + len} className="stroke-line" strokeWidth={3} strokeLinecap="round" />
        {DIVISIONS.map(([pos, label]) => (
          <g key={label}>
            <line x1={AXIS_X - 5} y1={yOf(pos)} x2={AXIS_X + 5} y2={yOf(pos)} className="stroke-muted" strokeWidth={1} />
            <text x={AXIS_X - 9} y={yOf(pos) + 3} textAnchor="end" className="fill-faint" style={{ fontSize: 9 }}>
              {label}
            </text>
          </g>
        ))}
        <line x1={AXIS_X - 5} y1={TOP + len} x2={AXIS_X + 5} y2={TOP + len} className="stroke-muted" strokeWidth={1} />
        {placed.map(({ n, y, ly }) => (
          <g
            key={n.id}
            role="button"
            tabIndex={0}
            aria-label={`${n.name}, first in ${refLabel(n.first.ref)}: open its card`}
            className="cursor-pointer"
            onClick={() => onPick(n.id)}
            onKeyDown={(ev) => {
              if (ev.key === "Enter" || ev.key === " ") {
                ev.preventDefault();
                onPick(n.id);
              }
            }}
          >
            <path d={`M ${AXIS_X} ${y} L ${AXIS_X + 18} ${y} L ${AXIS_X + 30} ${ly} L ${AXIS_X + 34} ${ly}`} className="fill-none stroke-muted" strokeWidth={0.8} />
            <circle cx={AXIS_X} cy={y} r={3.5} className={n.group === "compound" ? "fill-raised stroke-accent" : "fill-accent stroke-accent"} strokeWidth={1.5} />
            <text x={AXIS_X + 38} y={ly + 3.5} className="fill-ink" style={{ fontSize: 11, fontWeight: 600 }}>
              {shortName(n)}
              <tspan className="fill-muted" style={{ fontWeight: 400 }}>
                {"  "}
                {refLabel(n.first.ref)}
              </tspan>
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="text-sm text-muted">
        The line runs from Genesis (top) to Revelation (bottom), placed by book and chapter. Each dot is where a name or title first appears in the Bible&rsquo;s order; hollow dots are the
        YHWH compound names. Most of the great names arrive in Genesis and Exodus; the prophets add the Holy One of Israel (first in 2 Kings, then mostly Isaiah) and Daniel the Ancient of days; the Gospels bring Father,
        Word and Comforter. Tap a name to open its card.
      </figcaption>
    </figure>
  );
}

/* ---------------- a name's card ---------------- */

function NameCard({ n, open, onToggle }: { n: DivineName; open: boolean; onToggle: () => void }) {
  return (
    <article id={`name-${n.id}`} className="scroll-mt-4 rounded-2xl border border-line bg-panel">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-2xl text-ink">
              {n.script.split(" · ").map((part, i) => {
                const greek = /[Ͱ-Ͽἀ-῿]/.test(part);
                return (
                  <span key={part}>
                    {i > 0 && " · "}
                    <bdi style={greek ? greekFont : hebrewFont} lang={greek ? "grc" : "he"} dir={greek ? "ltr" : "rtl"}>
                      {part}
                    </bdi>
                  </span>
                );
              })}
            </span>
            <span className="font-serif text-xl font-semibold text-ink">{n.name}</span>
          </span>
          <span className="mt-0.5 block text-xs text-faint">
            {n.translit} · first in {refLabel(n.first.ref)}
          </span>
          <span className="mt-1 block text-sm text-muted">{n.short}</span>
          {n.kind && <span className="mt-1.5 inline-block rounded-full bg-accent-soft px-2 py-0.5 text-xs text-ink">{n.kind}</span>}
        </span>
        <span className="mt-1 text-accent" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open && (
        <div className="space-y-4 border-t border-line p-4">
          <KeyVerse r={n.keyVerse} />
          <Field label="Meaning">
            <p>{n.means}</p>
          </Field>
          <Field label="First appears">
            <p>
              <RefLink r={n.first.ref} /> <span className="text-muted">{n.first.note}</span>
            </p>
          </Field>
          <Field label="How often">
            <p className="text-muted">{n.count}</p>
            {n.strongs && (
              <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                {n.strongs.map((s) => (
                  <span key={s.n}>
                    <StrongLink s={s} />{" "}
                    <span className="text-faint">
                      {s.count.toLocaleString("en-US")} in the {s.n.charAt(0) === "G" ? "Greek" : "Hebrew"}
                    </span>
                  </span>
                ))}
              </p>
            )}
          </Field>
          <Field label="Key verses">
            <ul className="space-y-1">
              {n.verses.map((v) => (
                <li key={v.ref}>
                  <RefLink r={v.ref} /> <span className="text-muted">{v.note}</span>
                </li>
              ))}
            </ul>
          </Field>
          {n.notes && (
            <Field label="Notes">
              <ul className="list-disc space-y-1.5 pl-5">
                {n.notes.map((l) => (
                  <li key={l.t.slice(0, 40)}>
                    <LineText l={l} />
                  </li>
                ))}
              </ul>
            </Field>
          )}
          <div className="space-y-3 rounded-xl bg-raised p-3">
            <Views title="In Jewish tradition" views={n.jewish} />
            <Views title="In Christian traditions" views={n.christian} />
            <Views title="Islamic parallels" views={n.islamic} />
          </div>
          {n.see && (
            <p className="flex flex-wrap gap-2 text-sm">
              {n.see.map((s) => (
                <Link
                  key={s.label}
                  href={`${PAGE_PATH[s.page]}${s.hash ? `#${s.hash}` : ""}`}
                  className="rounded-full border border-line bg-panel px-3 py-1 text-accent hover:bg-raised"
                >
                  {s.label}
                </Link>
              ))}
            </p>
          )}
        </div>
      )}
    </article>
  );
}

/* ---------------- the page ---------------- */

const CONTENTS: [string, string][] = [
  ["timeline", "Timeline"],
  ["hebrew", "Hebrew names"],
  ["compound", "YHWH compounds"],
  ["kjv", "How the KJV shows them"],
  ["proclaimed", "Ex 34:6-7"],
  ["greek", "Aramaic and Greek"],
  ["messiah", "Messiah"],
  ["spirit", "Spirit"],
  ["islam", "Allah and the 99 names"],
  ["questions", "Questions"],
];

export function DivineNamesView() {
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const jumpTo = (id: string) => {
    setOpen((s) => new Set(s).add(id));
    requestAnimationFrame(() => document.getElementById(`name-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  // Links from other lab pages (#name-yhwh, #islam): the gate mounts this view after load, so the browser's own jump
  // to the hash has already passed. Open the card if it is one, then scroll to it.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (!hash) return;
    let raf = requestAnimationFrame(() => {
      if (hash.indexOf("name-") === 0) setOpen((s) => new Set(s).add(hash.slice(5)));
      raf = requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }));
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const groupSection = (gid: string) => {
    const g = GROUPS.find((x) => x.id === gid)!;
    const list = NAMES.filter((n) => n.group === g.id);
    return (
      <Section key={g.id} id={g.id} title={g.title} intro={g.intro}>
        <div className="flex flex-wrap gap-2 text-sm">
          <button type="button" onClick={() => setOpen((s) => new Set(Array.from(s).concat(list.map((n) => n.id))))} className="text-accent hover:underline">
            Open all
          </button>
          <span className="text-faint">·</span>
          <button
            type="button"
            onClick={() =>
              setOpen((s) => {
                const n = new Set(s);
                list.forEach((x) => n.delete(x.id));
                return n;
              })
            }
            className="text-accent hover:underline"
          >
            Close all
          </button>
        </div>
        <div className="space-y-3">
          {list.map((n) => (
            <NameCard key={n.id} n={n} open={open.has(n.id)} onToggle={() => toggle(n.id)} />
          ))}
        </div>
      </Section>
    );
  };

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
        <p className="text-sm">
          <Link href={PRIVATE_LAB_PATH} className="text-accent hover:underline">
            ← Private lab
          </Link>
        </p>
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Names of God</h1>
          <p className="text-muted">
            In the Bible a name tells who someone is. Here are the names and titles of God: the Hebrew, what they mean (and where the meaning is debated), where each first
            appears, how often, and how Jewish, Christian and Muslim readers use them. Every reference opens in the reader; quoted verses are the KJV.
          </p>
          <nav aria-label="On this page" className="flex flex-wrap gap-2 pt-1">
            {CONTENTS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => goTo(id)}
                className="rounded-full border border-line bg-panel px-3 py-1 text-sm text-ink hover:bg-raised"
              >
                {label}
              </button>
            ))}
          </nav>
        </header>

        <Section id="timeline" title="Names timeline">
          <Timeline onPick={jumpTo} />
        </Section>

        {groupSection("hebrew")}
        {groupSection("compound")}

        <Section
          id="kjv"
          title="How the KJV shows the names"
          intro="The capitals in the King James Version are a code for the Hebrew underneath. Once you know it, you can see which name is in the verse without reading Hebrew."
        >
          <ul className="space-y-2">
            {KJV_FORMS.map((f) => (
              <li key={f.form} className="rounded-xl border border-line bg-panel p-3">
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="font-serif text-lg font-semibold text-ink">{f.form}</span>
                  <span className="text-sm text-muted">= {f.hebrew}</span>
                </p>
                <p className="mt-1 text-sm text-muted">
                  {f.t}
                  <Refs refs={f.refs} />
                </p>
              </li>
            ))}
          </ul>
          <div className="grid gap-2 sm:grid-cols-2">
            <KeyVerse r="gen 15:2" />
            <KeyVerse r="psa 110:1" />
          </div>
        </Section>

        <Section id="proclaimed" title="Ex 34:6-7, the name proclaimed" intro="Moses asked to see God's glory. God passed by and proclaimed his own name, and what it means. Later writers quote it again and again.">
          <KeyVerse r="exo 34:6-7" />
          <ol className="space-y-2">
            {PROCLAIMED.map((w) => (
              <li key={w.translit} className="rounded-xl border border-line bg-panel p-3">
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="text-xl text-ink" style={hebrewFont} lang="he" dir="rtl">
                    {w.he}
                  </span>
                  <span className="text-sm text-faint">{w.translit}</span>
                  <span className="font-semibold text-ink">&ldquo;{w.kjv}&rdquo;</span>
                </p>
                <p className="mt-1 text-sm text-muted">
                  {w.note && <>{w.note} </>}
                  {w.strongs.map((s, i) => (
                    <span key={s}>
                      {i > 0 && " · "}
                      <Link href={`/word-journeys?w=${s}`} className="text-accent hover:underline">
                        {s}
                      </Link>
                    </span>
                  ))}
                </p>
              </li>
            ))}
          </ol>
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">Echoed through the Bible</h3>
          <ul className="space-y-1 text-sm">
            {PROCLAIMED_ECHOES.map((e) => (
              <li key={e.ref}>
                <RefLink r={e.ref} /> <span className="text-muted">{e.note}</span>
              </li>
            ))}
          </ul>
          <div className="space-y-3 rounded-xl bg-raised p-3">
            <Views title="How it is read" views={PROCLAIMED_VIEWS} />
          </div>
          <KeyVerse r="exo 34:6" version="vandyck" label="Arabic, Van Dyck" />
          <p className="text-sm">
            <Link href={`${COVENANTS_PATH}#cov-sinai`} className="text-accent hover:underline">
              The covenant renewed at Sinai, in Covenants
            </Link>
          </p>
        </Section>

        {groupSection("greek")}
        {groupSection("messiah")}
        {groupSection("spirit")}

        <Section id="islam" title="Allah and the ninety-nine names" intro="A comparison, respectfully and side by side. Qur'an quotations are Pickthall's English.">
          <ul className="list-disc space-y-2 pl-5 text-sm text-ink">
            {ISLAM_INTRO.map((l) => (
              <li key={l.t.slice(0, 40)}>
                <LineText l={l} />
              </li>
            ))}
          </ul>
          <KeyVerse r="gen 1:1" version="vandyck" label="Arabic, Van Dyck" />
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">Beautiful names beside the Bible&rsquo;s</h3>
          <ul className="space-y-2">
            {ISLAM_PARALLELS.map((p) => (
              <li key={p.translit} className="rounded-xl border border-line bg-panel p-3">
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="text-2xl text-ink" lang="ar" dir="rtl">
                    {p.ar}
                  </span>
                  <span className="font-semibold text-ink">{p.translit}</span>
                  <span className="text-sm text-muted">&ldquo;{p.pickthall}&rdquo;</span>
                </p>
                <div className="mt-1 grid gap-1 text-sm sm:grid-cols-2">
                  <p className="text-muted">
                    <span className="font-semibold text-ink">Qur&rsquo;an: </span>
                    {p.q.map((r, i) => (
                      <span key={r}>
                        {i > 0 && "; "}
                        <RefLink r={r} />
                      </span>
                    ))}
                  </p>
                  <p className="text-muted">
                    <span className="font-semibold text-ink">Bible: </span>
                    {p.bible}
                    <Refs refs={p.refs} />
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <div className="space-y-3 rounded-xl bg-raised p-3">
            <Views title="Alike and different" views={ISLAM_VIEWS} />
          </div>
        </Section>

        <Section id="more" title="More in the lab">
          <p className="flex flex-wrap gap-2 text-sm">
            <Link href={`${COVENANTS_PATH}#cov-abraham`} className="rounded-full border border-line bg-panel px-3 py-1 text-accent hover:bg-raised">
              Covenants: El Shaddai and Abraham
            </Link>
            <Link href={VISIONS_PATH} className="rounded-full border border-line bg-panel px-3 py-1 text-accent hover:bg-raised">
              Visions: the burning bush
            </Link>
            <Link href={TEMPLES_PATH} className="rounded-full border border-line bg-panel px-3 py-1 text-accent hover:bg-raised">
              Temples: where the name dwelt
            </Link>
          </p>
        </Section>

        <Section id="questions" title="Questions to think about">
          <ol className="list-decimal space-y-2 pl-5 text-ink">
            {QUESTIONS.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        </Section>

        <footer className="space-y-1 border-t border-line pt-4 text-xs text-faint">
          <p>
            Bible text: King James Version; Arabic: Van Dyck. Qur&rsquo;an references: Pickthall&rsquo;s translation. Hebrew and Greek counts: the site&rsquo;s Strong&rsquo;s data
            (Open Scriptures Hebrew Bible, CC BY 4.0, and the Greek Textus Receptus); KJV counts are of the 66 books on this site. Views are attributed to the traditions that
            hold them and are not ranked.
          </p>
        </footer>
      </div>
    </main>
  );
}

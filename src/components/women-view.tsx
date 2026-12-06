"use client";
/**
 * Women of the Bible (private lab, my brother, Nov 30, hub 5b66eaa8): ninety women of both testaments, named and
 * unnamed, with roles, era, key verses, their story from the text, "first and only" facts, how traditions remember
 * them, filters, an era timeline that jumps to each card, the women in Jesus' genealogy, themed sections and the
 * debated passages with attributed readings. Data: src/lib/women.ts; women with a full profile in characters.ts get a
 * compact card that links to it. Loaded only behind the founder gate (founder-gate.tsx).
 */
import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { CHARACTERS_PATH } from "@/lib/private-lab";
import { CHAR_BY_ID } from "@/lib/characters";
import {
  CHURCH,
  CROSS,
  CROSS_NOTES,
  DEBATED,
  DEBATED_VIEWS,
  GENEALOGY,
  GENEALOGY_NOTE,
  PRAYERS,
  QUESTIONS,
  SONGS,
  SPOKE,
  SPOKE_MORE,
  WOMAN_BY_ID,
  WOMEN,
  W_ERAS,
  W_ROLE_NAME,
  parseRef,
  refHref,
  refLabel,
  type Line,
  type Ref,
  type View,
  type WEra,
  type WRole,
  type Woman,
} from "@/lib/women";
import { RefText, foundRef, LAB_REF_CLASS, RefLink as VerseLink } from "./ref-link";
import { LabTopBar } from "./lab-top-bar";

/* ---------------- small pieces ---------------- */

/** A reference: hover (or tap on a phone) shows the verse in a card; click opens it in the reader. */
function RefLink({ r }: { r: Ref }) {
  const p = parseRef(r);
  if (!p)
    return (
      <Link href={refHref(r)} className={LAB_REF_CLASS}>
        {refLabel(r)}
      </Link>
    );
  return <VerseLink r={foundRef(p, refLabel(r))} className={LAB_REF_CLASS} />;
}

function Refs({ refs }: { refs?: Ref[] }) {
  if (!refs?.length) return null;
  return (
    <span className="text-sm">
      {" "}
      (
      {refs.map((r, i) => (
        <span key={r + i}>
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
    <RefText text={l.t} />
    <Refs refs={l.refs} />
  </>
);

function Section({ id, title, children, intro }: { id: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-16 space-y-3">
      <h2 className="font-serif text-2xl font-semibold text-ink">{title}</h2>
      {intro && <p className="text-muted">{intro}</p>}
      {children}
    </section>
  );
}

/** The KJV text of one verse, fetched from the site's own files and shown exactly as written. */
const bookCache = new Map<string, Promise<Record<string, { verses: { v: string; t: string }[] }> | null>>();
function kjvVerse(ref: Ref): Promise<string | null> {
  const p = parseRef(ref);
  if (!p || p.work !== "bible" || !p.verse) return Promise.resolve(null);
  if (!bookCache.has(p.book))
    bookCache.set(
      p.book,
      fetch(`/texts/bible/kjv/${p.book}.json`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => (j ? j.chapters : null))
        .catch(() => null),
    );
  return bookCache.get(p.book)!.then((ch) => ch?.[String(p.chapter)]?.verses.find((v) => v.v === String(p.verse))?.t ?? null);
}

function KeyVerse({ r }: { r: Ref }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void kjvVerse(r).then((t) => live && setText(t));
    return () => {
      live = false;
    };
  }, [r]);
  return (
    <blockquote className="rounded-xl border-l-4 border-accent bg-raised px-4 py-3">
      <p className="font-serif text-ink">{text ?? "…"}</p>
      <p className="mt-1 text-sm">
        <RefLink r={r} /> <span className="text-faint">KJV</span>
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
            <span className="font-semibold text-ink">{v.who}:</span> <RefText text={v.t} />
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

/** A person: a card here (jumps to it), a profile on the characters page, or plain text. */
function Who({ id, onJump }: { id: string; onJump: (id: string) => void }) {
  const w = WOMAN_BY_ID[id];
  if (w)
    return (
      <button type="button" onClick={() => onJump(id)} className="rounded-full border border-line bg-raised px-2.5 py-0.5 text-sm text-ink hover:bg-paper">
        {w.tl ?? w.name}
      </button>
    );
  const c = CHAR_BY_ID[id];
  if (c)
    return (
      <Link href={`${CHARACTERS_PATH}#c=${id}`} className="rounded-full border border-line px-2.5 py-0.5 text-sm text-accent hover:bg-raised">
        {c.name} ↗
      </Link>
    );
  return <span className="text-sm text-muted">{id}</span>;
}

const eraName = (e: WEra) => W_ERAS.find((x) => x.id === e)?.name ?? e;

/** Traditions from a characters.ts profile, in this page's shape. */
function profileViews(id: string): View[] {
  const t = CHAR_BY_ID[id]?.traditions;
  if (!t) return [];
  const out: View[] = [];
  if (t.jewish) out.push({ who: "Jewish", t: t.jewish });
  if (t.christian) out.push({ who: "Christian", t: t.christian });
  if (t.islam) out.push({ who: "Islamic", t: t.islam.note, refs: t.islam.quran?.map((q) => `q ${q}`) });
  return out;
}

/* ---------------- a woman's card ---------------- */

function WomanCard({ w, open, onToggle, onJump }: { w: Woman; open: boolean; onToggle: () => void; onJump: (id: string) => void }) {
  const profile = w.profile ? CHAR_BY_ID[w.profile] : undefined;
  const views = [...(w.profile ? profileViews(w.profile) : []), ...(w.traditions ?? [])];
  return (
    <article id={`w-${w.id}`} className="scroll-mt-16 rounded-2xl border border-line bg-panel">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-xl font-semibold text-ink">
            {w.name}
            {!w.named && <span className="ml-2 align-middle text-xs font-normal uppercase tracking-wider text-faint">unnamed</span>}
            {w.hard && <span className="ml-2 align-middle text-xs font-normal uppercase tracking-wider text-faint">a hard story</span>}
          </span>
          {w.also && <span className="block text-sm text-muted">{w.also}</span>}
          <span className="mt-0.5 block text-xs text-faint">
            {eraName(w.era)}
            {w.roles.length > 0 && ` · ${w.roles.map((r) => W_ROLE_NAME[r]).join(", ")}`}
          </span>
          <span className="mt-1 block text-sm text-muted">{w.short}</span>
        </span>
        <span className="mt-1 text-accent" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open && (
        <div className="space-y-4 border-t border-line p-4">
          <KeyVerse r={w.keyVerse} />
          {profile && (
            <div className="space-y-2 rounded-xl bg-raised p-3 text-sm">
              <p className="text-ink"><RefText text={profile.summary} /></p>
              <Link href={`${CHARACTERS_PATH}#c=${profile.id}`} className="inline-block font-semibold text-accent hover:underline">
                Open her full profile: family, key moments, places →
              </Link>
            </div>
          )}
          {w.story && w.story.length > 0 && (
            <Field label="Her story in the text">
              <ul className="list-disc space-y-1 pl-5">
                {w.story.map((l) => (
                  <li key={l.t}>
                    <LineText l={l} />
                  </li>
                ))}
              </ul>
            </Field>
          )}
          {w.firsts && w.firsts.length > 0 && (
            <Field label="First and only">
              <ul className="list-disc space-y-1 pl-5">
                {w.firsts.map((l) => (
                  <li key={l.t}>
                    <LineText l={l} />
                  </li>
                ))}
              </ul>
            </Field>
          )}
          {w.verses && w.verses.length > 0 && (
            <Field label="Key verses">
              <p className="flex flex-wrap gap-x-3 gap-y-1">
                {[w.keyVerse, ...w.verses.filter((r) => r !== w.keyVerse)].map((r) => (
                  <RefLink key={r} r={r} />
                ))}
              </p>
            </Field>
          )}
          {views.length > 0 && (
            <div className="rounded-xl bg-raised p-3">
              <Views title="How traditions remember her" views={views} />
            </div>
          )}
          {w.note && <p className="text-sm text-muted"><RefText text={w.note} /></p>}
          {w.related && w.related.length > 0 && (
            <Field label="Related people">
              <p className="flex flex-wrap gap-1.5">
                {w.related.map((id) => (
                  <Who key={id} id={id} onJump={onJump} />
                ))}
              </p>
            </Field>
          )}
        </div>
      )}
    </article>
  );
}

/* ---------------- the timeline ---------------- */

const TL_W = 360;
const LABEL_W = 92;
const COL_X = [98, 230];
const ROW = 17;

/** One band per era, laid out once (the data never changes). */
const BANDS = (() => {
  let y = 6;
  const bands = W_ERAS.map((e, i) => {
    const ws = WOMEN.filter((w) => w.era === e.id);
    const rows = Math.max(2, Math.ceil(ws.length / 2));
    const h = rows * ROW + 12;
    const band = { e, ws, y, h, i };
    y += h + 4;
    return band;
  });
  return { bands, height: y };
})();

function Timeline({ onPick }: { onPick: (id: string) => void }) {
  const { bands, height } = BANDS;
  return (
    <figure className="space-y-2 rounded-2xl border border-line bg-panel p-3">
      <svg viewBox={`0 0 ${TL_W} ${height}`} className="mx-auto block w-full max-w-lg" role="group" aria-label="Women of the Bible placed by era">
        {bands.map(({ e, ws, y: by, h, i }) => (
          <g key={e.id}>
            <rect x={0} y={by} width={TL_W} height={h} rx={8} className={i % 2 ? "fill-panel" : "fill-raised"} />
            <text x={8} y={by + 18} className="fill-ink" style={{ fontSize: 11, fontWeight: 600 }}>
              {e.short}
            </text>
            <text x={8} y={by + 32} className="fill-muted" style={{ fontSize: 9.5 }}>
              {ws.length} {ws.length === 1 ? "woman" : "women"}
            </text>
            <line x1={LABEL_W} y1={by + 6} x2={LABEL_W} y2={by + h - 6} className="stroke-line" strokeWidth={1} />
            {ws.map((w, j) => {
              const x = COL_X[j % 2];
              const cy = by + 14 + Math.floor(j / 2) * ROW;
              return (
                <g
                  key={w.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${w.name}: open her card`}
                  className="cursor-pointer"
                  onClick={() => onPick(w.id)}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter" || ev.key === " ") {
                      ev.preventDefault();
                      onPick(w.id);
                    }
                  }}
                >
                  <rect x={x - 6} y={cy - 8} width={128} height={16} className="fill-transparent" />
                  <circle cx={x} cy={cy} r={3.5} className={w.named ? "fill-accent stroke-accent" : "fill-paper stroke-accent"} strokeWidth={1.5} />
                  <text x={x + 8} y={cy + 3.5} className="fill-ink" style={{ fontSize: 10 }}>
                    {w.tl ?? w.name}
                  </text>
                </g>
              );
            })}
          </g>
        ))}
      </svg>
      <figcaption className="text-sm text-muted">
        Top to bottom follows the order of the story, not exact dates (most are uncertain). A filled dot is a named woman, a hollow one unnamed. The
        wisdom books are not tied to a date. Tap a name to open her card.
      </figcaption>
    </figure>
  );
}

/* ---------------- the page ---------------- */

const CONTENTS: [string, string][] = [
  ["timeline", "Timeline"],
  ["women", "The women"],
  ["genealogy", "In Jesus' genealogy"],
  ["spoke", "Spoke for God"],
  ["cross", "Cross and tomb"],
  ["church", "Early church"],
  ["prayers", "Mothers and prayers"],
  ["debated", "Debated passages"],
  ["questions", "Questions"],
];

const ROLES = Object.keys(W_ROLE_NAME) as WRole[];
const fold = (s: string) => s.toLowerCase().replace(/[’']/g, "'");

export function WomenView() {
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [q, setQ] = useState("");
  const [role, setRole] = useState<"" | WRole>("");
  const [era, setEra] = useState<"" | WEra>("");
  const [named, setNamed] = useState<"" | "named" | "unnamed">("");
  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const jumpTo = (id: string) => {
    setQ("");
    setRole("");
    setEra("");
    setNamed("");
    setOpen((s) => new Set(s).add(id));
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(`w-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" })));
  };
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  // Links from other lab pages (#w-ruth, #debated): the gate mounts this view after load, so the browser's own jump
  // to the hash has already passed. Open the card if it is one, then scroll to it.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (!hash) return;
    let raf = requestAnimationFrame(() => {
      if (hash.indexOf("w-") === 0) setOpen((s) => new Set(s).add(hash.slice(2)));
      raf = requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }));
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const shown = useMemo(() => {
    const f = fold(q.trim());
    return WOMEN.filter((w) => {
      if (role && w.roles.indexOf(role) < 0) return false;
      if (era && w.era !== era) return false;
      if (named === "named" && !w.named) return false;
      if (named === "unnamed" && w.named) return false;
      if (f && fold([w.name, w.also ?? "", w.short].join(" ")).indexOf(f) < 0) return false;
      return true;
    });
  }, [q, role, era, named]);

  const countNamed = WOMEN.filter((w) => w.named).length;
  const selectCls = "rounded-lg border border-line bg-raised px-2 py-1.5 text-sm text-ink";

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Women of the Bible</h1>
          <p className="text-muted">
            {WOMEN.length} women from Genesis to the letters, {countNamed} named and {WOMEN.length - countNamed} unnamed: what the text tells of each, the
            firsts and onlys, and how Jewish, Christian and Muslim traditions remember them. Every reference opens in the reader; quoted verses are the KJV.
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

        <Section id="timeline" title="Through the story">
          <Timeline onPick={jumpTo} />
        </Section>

        <Section id="women" title="The women" intro="In the order the story meets them. Tap one to open her card. Some stories here are hard; they are told briefly, from the text.">
          <div className="space-y-2 rounded-2xl border border-line bg-panel p-3">
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name"
              aria-label="Search by name"
              className="w-full rounded-lg border border-line bg-raised px-3 py-1.5 text-sm text-ink"
            />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <select value={role} onChange={(e) => setRole(e.target.value as "" | WRole)} aria-label="Role" className={selectCls}>
                <option value="">Every role</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {W_ROLE_NAME[r]}
                  </option>
                ))}
              </select>
              <select value={era} onChange={(e) => setEra(e.target.value as "" | WEra)} aria-label="Era" className={selectCls}>
                <option value="">Every era</option>
                {W_ERAS.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
              <select value={named} onChange={(e) => setNamed(e.target.value as "" | "named" | "unnamed")} aria-label="Named or unnamed" className={selectCls}>
                <option value="">Named and unnamed</option>
                <option value="named">Named</option>
                <option value="unnamed">Unnamed</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted">
                {shown.length} of {WOMEN.length}
              </span>
              <span className="text-faint">·</span>
              <button type="button" onClick={() => setOpen(new Set(shown.map((w) => w.id)))} className="text-accent hover:underline">
                Open all
              </button>
              <span className="text-faint">·</span>
              <button type="button" onClick={() => setOpen(new Set())} className="text-accent hover:underline">
                Close all
              </button>
            </div>
          </div>
          <div className="space-y-3">
            {shown.map((w) => (
              <WomanCard key={w.id} w={w} open={open.has(w.id)} onToggle={() => toggle(w.id)} onJump={jumpTo} />
            ))}
            {shown.length === 0 && <p className="text-muted">No one matches. Try another filter.</p>}
          </div>
        </Section>

        <Section id="genealogy" title="Women in Jesus' genealogy" intro="Matthew's list of fathers names five women.">
          <ol className="space-y-2">
            {GENEALOGY.map((g) => (
              <li key={g.id} className="rounded-xl border border-line bg-panel p-3">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <button type="button" onClick={() => jumpTo(g.id)} className="font-semibold text-ink hover:underline">
                    {WOMAN_BY_ID[g.id].name}
                  </button>
                  <span className="text-sm">
                    <RefLink r={g.ref} />
                  </span>
                </p>
                <p className="text-sm text-muted"><RefText text={g.t} /></p>
              </li>
            ))}
          </ol>
          <div className="rounded-xl bg-raised p-3">
            <Views title="Why these women?" views={GENEALOGY_NOTE} />
          </div>
        </Section>

        <Section id="spoke" title="Women who spoke for God" intro="The women the Bible calls prophetesses, or says prophesied.">
          <ul className="space-y-2">
            {SPOKE.map((s) => (
              <li key={s.name} className="rounded-xl border border-line bg-panel p-3">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  {s.id ? (
                    <button type="button" onClick={() => jumpTo(s.id!)} className="font-semibold text-ink hover:underline">
                      {s.name}
                    </button>
                  ) : (
                    <span className="font-semibold text-ink">{s.name}</span>
                  )}
                  <span className="text-sm">
                    <RefLink r={s.ref} />
                  </span>
                </p>
                <p className="text-sm text-muted"><RefText text={s.t} /></p>
              </li>
            ))}
          </ul>
          <ul className="list-disc space-y-2 pl-5 text-sm text-ink">
            {SPOKE_MORE.map((l) => (
              <li key={l.t}>
                <LineText l={l} />
              </li>
            ))}
          </ul>
        </Section>

        <Section id="cross" title="Women at the cross and the tomb" intro="The four Gospels side by side. Women are at the cross and the empty tomb in every one, and at the burial in three.">
          <div className="space-y-3">
            {CROSS.map((c) => (
              <div key={c.gospel} className="space-y-2 rounded-2xl border border-line bg-panel p-3">
                <h3 className="font-serif text-lg font-semibold text-ink">{c.gospel}</h3>
                <div className="grid gap-2 text-sm sm:grid-cols-2">
                  {(
                    [
                      ["At the cross", c.cross],
                      ["At the burial", c.burial],
                      ["At the tomb", c.tomb],
                      ["Meeting the risen Jesus", c.risen],
                    ] as [string, Line][]
                  ).map(([label, l]) => (
                    <div key={label} className="rounded-lg bg-raised p-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-faint">{label}</p>
                      <p className="text-ink">
                        <LineText l={l} />
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
            {CROSS_NOTES.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </Section>

        <Section id="church" title="Women in the early church" intro="Hosts, workers, a servant (diakonos) of a church and, on one reading, an apostle.">
          <ul className="space-y-2">
            {CHURCH.map((c) => (
              <li key={c.name} className="rounded-xl border border-line bg-panel p-3">
                {c.id ? (
                  <button type="button" onClick={() => jumpTo(c.id!)} className="font-semibold text-ink hover:underline">
                    {c.name}
                  </button>
                ) : (
                  <span className="font-semibold text-ink">{c.name}</span>
                )}
                <p className="text-sm text-muted">
                  <RefText text={c.t} />
                  <Refs refs={c.refs} />
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="prayers" title="Mothers and prayers" intro="Hannah's song and Mary's song, about a thousand years apart, sound alike. Read them side by side.">
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold uppercase tracking-wider text-faint">
              <p>Hannah (1 Sam 2)</p>
              <p>Mary (Luke 1)</p>
            </div>
            {SONGS.map((s) => (
              <div key={s.theme} className="space-y-1">
                <h4 className="text-sm font-semibold text-ink">{s.theme}</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <p className="rounded-lg bg-raised p-2 font-serif text-ink">
                    <LineText l={s.hannah} />
                  </p>
                  <p className="rounded-lg bg-raised p-2 font-serif text-ink">
                    <LineText l={s.mary} />
                  </p>
                </div>
              </div>
            ))}
          </div>
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">Other mothers&rsquo; prayers and cries</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-ink">
            {PRAYERS.map((l) => (
              <li key={l.t}>
                <LineText l={l} />
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="debated"
          title="Debated passages about women's roles"
          intro="Churches and traditions read these verses differently. The readings are set out here as their holders put them, without ranking them."
        >
          <ul className="space-y-2">
            {DEBATED.map((d) => (
              <li key={d.ref} className="rounded-xl border border-line bg-panel p-3 text-sm">
                <RefLink r={d.ref} /> <span className="text-ink"><RefText text={d.t} /></span>
              </li>
            ))}
          </ul>
          <div className="rounded-xl bg-raised p-3">
            <Views title="How they are read" views={DEBATED_VIEWS} />
          </div>
        </Section>

        <Section id="questions" title="Questions to think about">
          <ol className="list-decimal space-y-2 pl-5 text-ink">
            {QUESTIONS.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
        </Section>

        <footer className="space-y-1 border-t border-line pt-4 text-xs text-faint">
          <p>
            Bible text: King James Version. Qur&rsquo;an references: Pickthall&rsquo;s translation. Rabbinic, church and scholarly sources are named where they
            are drawn on. Views are attributed to the traditions that hold them and are not ranked.
          </p>
        </footer>
      </div>
    </main>
  );
}

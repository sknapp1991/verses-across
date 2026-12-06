"use client";
/**
 * Angels and spiritual beings (private lab, my brother, Nov 30): the word "messenger", the angel of the LORD, the
 * named angels, the kinds (cherubim, seraphim, living creatures, host, sons of God, watchers), what angels do with a
 * table of appearances, the satan and Satan across the texts with Jewish, Christian and Islamic readings, demons and
 * spirits with a table of exorcisms, art versus the text, what the Bible doesn't say, the words, and questions.
 * Data: src/lib/angels.ts. Loaded only behind the founder gate (founder-gate.tsx).
 */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { CHARACTERS_PATH, TEMPLES_PATH, VISIONS_PATH } from "@/lib/private-lab";
import {
  ANGEL_OF_LORD,
  ANGEL_OF_LORD_VIEWS,
  APPEARANCES,
  ARABIC,
  ART,
  AZAZEL,
  DEVIL_LINES,
  EXORCISMS,
  KINDS,
  LATER,
  MESSENGER,
  NAMED,
  NOT_SAID,
  OTHER_NAMES,
  QUESTIONS,
  ROLES,
  SATAN_NAMES,
  SATAN_STEPS,
  SATAN_VIEWS,
  SPIRITS,
  SPIRITS_TODAY,
  WORDS,
  parseRef,
  refHref,
  refLabel,
  type Kind,
  type LabLink,
  type Line,
  type Moment,
  type Named,
  type Ref,
  type Row,
  type View,
} from "@/lib/angels";
import { RefText, foundRef, LAB_REF_CLASS, RefLink as VerseLink } from "./ref-link";
import { LabTopBar } from "./lab-top-bar";

const hebrewFont = { fontFamily: "var(--font-hebrew), 'SBL Hebrew', serif" };
const greekFont = { fontFamily: "var(--font-greek), var(--font-serif)" };

const LAB_PATH: Record<LabLink["page"], string> = { visions: VISIONS_PATH, temples: TEMPLES_PATH, characters: CHARACTERS_PATH };
const labHref = (l: LabLink) => `${LAB_PATH[l.page]}${l.hash ? `#${l.hash}` : ""}`;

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

const Sub = ({ children }: { children: ReactNode }) => <h3 className="pt-2 font-serif text-lg font-semibold text-ink">{children}</h3>;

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

function Views({ title, views }: { title?: string; views?: View[] }) {
  if (!views?.length) return null;
  return (
    <div className="space-y-1">
      {title && <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">{title}</h4>}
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

function Lines({ lines }: { lines: Line[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5">
      {lines.map((l) => (
        <li key={l.t}>
          <LineText l={l} />
        </li>
      ))}
    </ul>
  );
}

function Chip({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="rounded-full border border-line bg-panel px-3 py-1 text-sm text-accent hover:bg-raised">
      {children}
    </Link>
  );
}

function LabLinks({ links }: { links?: LabLink[] }) {
  if (!links?.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {links.map((l) => (
        <Chip key={l.label} href={labHref(l)}>
          {l.label}
        </Chip>
      ))}
    </div>
  );
}

function RowList({ rows }: { rows: Row[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.name} className="rounded-xl border border-line bg-panel p-3">
          <p className="font-semibold text-ink">{r.name}</p>
          <p className="text-sm text-muted">
            <RefText text={r.t} />
            <Refs refs={r.refs} />
          </p>
        </li>
      ))}
    </ul>
  );
}

function MomentList({ items, numbered }: { items: Moment[]; numbered?: boolean }) {
  return (
    <ol className="space-y-2">
      {items.map((m, i) => (
        <li key={m.name} className="rounded-xl border border-line bg-panel p-3">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-semibold text-ink">
              {numbered && `${i + 1}. `}
              {m.name}
            </span>
            <span className="text-sm">
              <RefLink r={m.ref} />
            </span>
          </p>
          <p className="text-sm text-muted">
            <RefText text={m.t} />
            <Refs refs={m.more} />
          </p>
        </li>
      ))}
    </ol>
  );
}

/** An open-and-close card, for the named angels and the kinds. */
function Card({
  id,
  title,
  tag,
  sub,
  short,
  open,
  onToggle,
  children,
}: {
  id: string;
  title: string;
  tag?: string;
  sub?: string;
  short: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <article id={id} className="scroll-mt-16 rounded-2xl border border-line bg-panel">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-xl font-semibold text-ink">
            {title}
            {tag && <span className="ml-2 align-middle text-xs font-normal uppercase tracking-wider text-faint">{tag}</span>}
          </span>
          {sub && <span className="mt-0.5 block text-xs text-faint">{sub}</span>}
          <span className="mt-1 block text-sm text-muted">{short}</span>
        </span>
        <span className="mt-1 text-accent" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open && <div className="space-y-4 border-t border-line p-4">{children}</div>}
    </article>
  );
}

function NamedCard({ a, open, onToggle }: { a: Named; open: boolean; onToggle: () => void }) {
  return (
    <Card
      id={`named-${a.id}`}
      title={a.name}
      tag={a.outside ? "outside the Protestant canon" : undefined}
      sub={`${a.meaning} · ${a.canon}`}
      short={a.short}
      open={open}
      onToggle={onToggle}
    >
      <Field label="In the text">
        <Lines lines={a.lines} />
      </Field>
      <div className="rounded-xl bg-raised p-3">
        <Views title="How traditions remember him" views={a.views} />
      </div>
      <LabLinks links={a.links} />
    </Card>
  );
}

function KindCard({ k, open, onToggle }: { k: Kind; open: boolean; onToggle: () => void }) {
  return (
    <Card id={`kind-${k.id}`} title={k.name} sub={k.hebrew} short={k.short} open={open} onToggle={onToggle}>
      <Field label="Form in the text">
        <p className="text-muted"><RefText text={k.form} /></p>
      </Field>
      <Field label="Where they appear">
        <Lines lines={k.lines} />
      </Field>
      {k.views?.length ? (
        <div className="rounded-xl bg-raised p-3">
          <Views title="Readings" views={k.views} />
        </div>
      ) : null}
      <LabLinks links={k.links} />
    </Card>
  );
}

/* ---------------- tables ---------------- */

const NT = new Set(["mat", "mrk", "luk", "jhn", "act", "rom", "1co", "2co", "eph", "col", "1th", "1ti", "2ti", "heb", "jas", "1pe", "2pe", "1jn", "jud", "rev"]);
const testament = (r: Ref) => (NT.has(r.split(" ")[0]) ? "nt" : "ot");

function Appearances() {
  const [show, setShow] = useState<"all" | "ot" | "nt">("all");
  const rows = APPEARANCES.filter((a) => show === "all" || testament(a.ref) === show);
  const pick = (v: typeof show, label: string) => (
    <button
      type="button"
      onClick={() => setShow(v)}
      aria-pressed={show === v}
      className={`rounded-full border border-line px-3 py-1 text-sm ${show === v ? "bg-accent text-accent-ink" : "bg-panel text-ink hover:bg-raised"}`}
    >
      {label}
    </button>
  );
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {pick("all", `All (${APPEARANCES.length})`)}
        {pick("ot", "Old Testament")}
        {pick("nt", "New Testament")}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-panel">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead className="text-xs uppercase tracking-wider text-faint">
            <tr className="border-b border-line">
              <th className="p-2 font-semibold">Who</th>
              <th className="p-2 font-semibold">Where</th>
              <th className="p-2 font-semibold">What form</th>
              <th className="p-2 font-semibold">Verse</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.ref + a.who} className="border-b border-line align-top last:border-0">
                <td className="p-2 font-semibold text-ink">
                  {a.person ? (
                    <Link href={`${CHARACTERS_PATH}#c=${a.person}`} className="text-accent hover:underline" title="Open the character profile">
                      {a.who}
                    </Link>
                  ) : (
                    a.who
                  )}
                </td>
                <td className="p-2 text-muted">{a.where}</td>
                <td className="p-2 text-muted"><RefText text={a.form} /></td>
                <td className="p-2">
                  <RefLink r={a.ref} />
                  {a.more?.map((r) => (
                    <span key={r} className="block">
                      <RefLink r={r} />
                    </span>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-faint">Names link to Character profiles where there is one.</p>
    </div>
  );
}

function Exorcisms() {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-panel">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <thead className="text-xs uppercase tracking-wider text-faint">
          <tr className="border-b border-line">
            <th className="p-2 font-semibold">Who</th>
            <th className="p-2 font-semibold">Where</th>
            <th className="p-2 font-semibold">Verse</th>
            <th className="p-2 font-semibold">Notes</th>
          </tr>
        </thead>
        <tbody>
          {EXORCISMS.map((e) => (
            <tr key={e.ref} className="border-b border-line align-top last:border-0">
              <td className="p-2 font-semibold text-ink">{e.who}</td>
              <td className="p-2 text-muted">{e.where}</td>
              <td className="p-2">
                <RefLink r={e.ref} />
                {e.parallels?.map((r) => (
                  <span key={r} className="block">
                    <RefLink r={r} />
                  </span>
                ))}
              </td>
              <td className="p-2 text-muted"><RefText text={e.note} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- the page ---------------- */

const CONTENTS: [string, string][] = [
  ["text", "Angels in the text"],
  ["kinds", "Kinds"],
  ["roles", "What they do"],
  ["appearances", "Appearances"],
  ["satan", "The satan"],
  ["spirits", "Demons and spirits"],
  ["art", "Art and the text"],
  ["not-said", "Not in the Bible"],
  ["words", "Words"],
  ["questions", "Questions"],
];

export function AngelsView() {
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  // Links from other lab pages (#kind-cherubim, #named-michael, #satan): the gate mounts this view after load, so the
  // browser's own jump to the hash has already passed. Open the card if it is one, then scroll to it.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (!hash) return;
    let raf = requestAnimationFrame(() => {
      if (hash.indexOf("kind-") === 0 || hash.indexOf("named-") === 0) setOpen((s) => new Set(s).add(hash));
      raf = requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }));
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">Angels and spiritual beings</h1>
          <p className="text-muted">
            What the Bible says about angels, cherubim and seraphim, the satan, and demons: where each appears, what they look like and do in the
            text, how the picture grows from the first books to the last, and how Jewish, Christian and Muslim traditions understand them. Later traditions
            are marked as later. Every reference opens in the reader; quoted verses are the KJV.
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

        <KeyVerse r="heb 1:14" />

        <Section id="text" title="Angels in the text">
          <Sub>The word means &ldquo;messenger&rdquo;</Sub>
          <ul className="list-disc space-y-2 pl-5 text-sm text-ink">
            {MESSENGER.map((l) => (
              <li key={l.t}>
                <LineText l={l} />
              </li>
            ))}
          </ul>

          <Sub>The angel of the LORD</Sub>
          <p className="text-muted">
            In some stories &ldquo;the angel of the LORD&rdquo; speaks as God himself, and the people who meet him say they have seen God. Readers have
            understood this in several ways.
          </p>
          <MomentList items={ANGEL_OF_LORD} />
          <div className="rounded-xl bg-raised p-3">
            <Views title="The readings, side by side" views={ANGEL_OF_LORD_VIEWS} />
          </div>

          <Sub>Named angels</Sub>
          <p className="text-muted">Only two good angels are named in the Protestant Bible, Michael and Gabriel (Revelation also names Abaddon, the angel of the bottomless pit). Two more are named in books outside it, and are marked so.</p>
          <div className="flex flex-wrap gap-2 text-sm">
            <button type="button" onClick={() => setOpen((s) => new Set([...s, ...NAMED.map((a) => `named-${a.id}`)]))} className="text-accent hover:underline">
              Open all
            </button>
          </div>
          <div className="space-y-3">
            {NAMED.map((a) => (
              <NamedCard key={a.id} a={a} open={open.has(`named-${a.id}`)} onToggle={() => toggle(`named-${a.id}`)} />
            ))}
          </div>
          <Sub>Other names and titles</Sub>
          <RowList rows={OTHER_NAMES} />
        </Section>

        <Section id="kinds" title="Kinds of heavenly beings" intro="The Bible names several kinds, and describes most of them only briefly. Tap one to open it.">
          <div className="flex flex-wrap gap-2 text-sm">
            <button type="button" onClick={() => setOpen((s) => new Set([...s, ...KINDS.map((k) => `kind-${k.id}`)]))} className="text-accent hover:underline">
              Open all
            </button>
            <span className="text-faint">·</span>
            <button type="button" onClick={() => setOpen(new Set())} className="text-accent hover:underline">
              Close all
            </button>
          </div>
          <div className="space-y-3">
            {KINDS.map((k) => (
              <KindCard key={k.id} k={k} open={open.has(`kind-${k.id}`)} onToggle={() => toggle(`kind-${k.id}`)} />
            ))}
          </div>
          <Sub>Later hierarchies (later tradition, not in the Bible)</Sub>
          <p className="text-sm text-muted">
            The Bible never lists ranks of angels. These orderings were built later from its scattered names, and differ from each other.
          </p>
          <RowList rows={LATER} />
        </Section>

        <Section id="roles" title="What angels do in the text">
          <RowList rows={ROLES} />
        </Section>

        <Section id="appearances" title="Appearances" intro="Who saw an angel, where, and what the text says they looked like. Most descriptions are short; many say nothing about form at all.">
          <Appearances />
        </Section>

        <Section
          id="satan"
          title="The satan and Satan"
          intro="The Hebrew word satan means adversary. It is used as a common noun, then of an accuser in God's court, and in the New Testament of the devil. Here are those texts, then the passages later read of Satan, and how three traditions understand them."
        >
          <KeyVerse r="job 1:6" />
          <MomentList items={SATAN_STEPS} numbered />
          <Sub>The devil in the New Testament</Sub>
          <ul className="list-disc space-y-2 pl-5 text-sm text-ink">
            {DEVIL_LINES.map((l) => (
              <li key={l.t}>
                <LineText l={l} />
              </li>
            ))}
          </ul>
          <Sub>Names and titles</Sub>
          <RowList rows={SATAN_NAMES} />
          <Sub>How the traditions understand it</Sub>
          <div className="space-y-3">
            {SATAN_VIEWS.map((g) => (
              <div key={g.tradition} className="rounded-xl border border-line bg-panel p-3">
                <Views title={g.tradition} views={g.views} />
              </div>
            ))}
          </div>
        </Section>

        <Section id="spirits" title="Demons and spirits" intro="The Old Testament says little about demons; the Gospels say much more. Here is what the texts say, plainly.">
          <RowList rows={SPIRITS} />
          <Sub>Azazel and the scapegoat</Sub>
          <p className="text-sm text-ink">
            <LineText l={AZAZEL.intro} />
          </p>
          <div className="rounded-xl bg-raised p-3">
            <Views title="What 'Azazel' means: the readings" views={AZAZEL.views} />
          </div>
          <Sub>Exorcisms in the Gospels and Acts</Sub>
          <Exorcisms />
          <Sub>How traditions understand them today</Sub>
          <div className="rounded-xl bg-raised p-3">
            <Views views={SPIRITS_TODAY} />
          </div>
        </Section>

        <Section id="art" title="Angels in art and in the text" intro="Much of what people picture comes from centuries of painting. Here is how the pictures compare with the words.">
          <RowList rows={ART} />
        </Section>

        <Section id="not-said" title="What the Bible doesn't say" intro="Common ideas about angels, and what the text itself does and does not support.">
          <RowList rows={NOT_SAID} />
        </Section>

        <Section
          id="words"
          title="Hebrew and Greek words"
          intro="Tap a Strong's number to follow the word through the whole Bible in Word journeys. Counts are verses in the site's interlinear (STEP Bible) data; printed concordances may differ a little."
        >
          <ul className="space-y-2">
            {WORDS.map((w) => (
              <li key={w.strong} className="rounded-xl border border-line bg-panel p-3">
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="text-2xl text-ink" style={w.strong.startsWith("G") ? greekFont : hebrewFont} lang={w.strong.startsWith("G") ? "grc" : "he"}>
                    {w.script}
                  </span>
                  <span className="font-semibold text-ink">{w.word}</span>
                  <span className="text-sm text-muted">&ldquo;{w.means}&rdquo;</span>
                </p>
                <p className="mt-1 text-xs text-faint">
                  {w.translit}
                  {" · "}
                  <Link href={`/word-journeys?w=${w.strong}`} className="text-accent hover:underline">
                    Strong&rsquo;s {w.strong}
                  </Link>
                  {w.count ? ` · ${w.count} ${w.count === 1 ? "verse" : "verses"}` : ""}
                </p>
                <p className="mt-1 text-sm text-muted">
                  <RefText text={w.t} />
                  <Refs refs={w.refs} />
                </p>
              </li>
            ))}
          </ul>
          <Sub>Arabic, for comparison</Sub>
          <ul className="space-y-2">
            {ARABIC.map((w) => (
              <li key={w.word} className="rounded-xl border border-line bg-panel p-3">
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="text-2xl text-ink" lang="ar" dir="rtl">
                    {w.script}
                  </span>
                  <span className="font-semibold text-ink">{w.word}</span>
                </p>
                <p className="mt-1 text-sm text-muted">
                  <RefText text={w.t} />
                  <Refs refs={w.refs} />
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="questions" title="Questions to think about">
          <ol className="list-decimal space-y-2 pl-5 text-ink">
            {QUESTIONS.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        </Section>

        <section className="space-y-2">
          <h2 className="font-serif text-lg font-semibold text-ink">Elsewhere in the lab</h2>
          <div className="flex flex-wrap gap-2">
            <Chip href={`${VISIONS_PATH}#see-isaiah6`}>Visions: Isaiah 6</Chip>
            <Chip href={`${VISIONS_PATH}#see-ezekiel1`}>Visions: Ezekiel 1</Chip>
            <Chip href={`${VISIONS_PATH}#see-daniel8-12`}>Visions: Daniel</Chip>
            <Chip href={TEMPLES_PATH}>Tabernacle and Temples: the cherubim on the ark</Chip>
            <Chip href={CHARACTERS_PATH}>Character profiles</Chip>
          </div>
        </section>

        <footer className="space-y-1 border-t border-line pt-4 text-xs text-faint">
          <p>
            Bible text: King James Version, with its Apocrypha for Tobit and Wisdom. Qur&rsquo;an references: Pickthall&rsquo;s translation. Hebrew and Greek
            words: STEP Bible interlinear data (Tyndale House, CC BY 4.0) and Strong&rsquo;s dictionary. Views are attributed to the traditions that hold them
            and are not ranked.
          </p>
        </footer>
      </div>
    </main>
  );
}

"use client";
/**
 * Food and daily life (private lab, my brother, Nov 30, hub 5b66eaa8): what people ate, the food laws and how
 * traditions keep them today, meals and hospitality, the farming year, houses, clothes, water, travel, work, marriage,
 * burial and time, money and measures with a conversion table, and a reconstructed day in a Galilean village.
 * Data: src/lib/daily-life.ts. Loaded only behind the founder gate (founder-gate.tsx).
 */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { FEASTS_PATH, PARABLES_PATH, TEMPLES_PATH } from "@/lib/private-lab";
import {
  DAY,
  DAY_NOTE,
  FOOD,
  HALAL,
  LAWS,
  LIFE,
  MEALS,
  MONEY,
  QUESTIONS,
  TABLE,
  TODAY,
  YEAR,
  parseRef,
  refHref,
  refLabel,
  type Group,
  type Item,
  type Ref,
} from "@/lib/daily-life";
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
        <span key={r}>
          {i > 0 && "; "}
          <RefLink r={r} />
        </span>
      ))}
      )
    </span>
  );
}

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
  if (p.work !== "bible" || !p.verse) return Promise.resolve(null);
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
  // undefined while loading; null if the verse couldn't be fetched (then the reference link stands in for it)
  const [text, setText] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void kjvVerse(r).then((t) => live && setText(t));
    return () => {
      live = false;
    };
  }, [r]);
  return (
    <blockquote className="rounded-xl border-l-4 border-accent bg-raised px-4 py-3">
      <p className="font-serif text-ink">
        {text === undefined ? "…" : text === null ? (
          <>
            Read <RefLink r={r} /> in the reader.
          </>
        ) : (
          text
        )}
      </p>
      <p className="mt-1 text-sm">
        <RefLink r={r} /> <span className="text-faint">KJV</span>
      </p>
    </blockquote>
  );
}

function ItemRow({ i }: { i: Item }) {
  return (
    <li className="rounded-xl border border-line bg-panel p-3">
      <p className="font-semibold text-ink">{i.name}</p>
      <p className="text-sm text-muted">
        <RefText text={i.t} />
        <Refs refs={i.refs} />
      </p>
      {i.note && (
        <p className="mt-2 rounded-lg bg-raised p-2 text-sm text-muted">
          <span className="font-semibold text-ink">Archaeology and scholarship: </span>
          <RefText text={i.note} />
        </p>
      )}
    </li>
  );
}

const ItemList = ({ items }: { items: Item[] }) => (
  <ul className="space-y-2">
    {items.map((i) => (
      <ItemRow key={i.name} i={i} />
    ))}
  </ul>
);

/** A topic group that opens and closes (id dl-<group id>, so other pages can link to it). */
function GroupCard({ g, open, onToggle }: { g: Group; open: boolean; onToggle: () => void }) {
  return (
    <article id={`dl-${g.id}`} className="scroll-mt-16 rounded-2xl border border-line bg-panel">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-xl font-semibold text-ink">{g.title}</span>
          <span className="mt-1 block text-sm text-muted">{g.items.map((i) => i.name).join(" · ")}</span>
        </span>
        <span className="mt-1 text-accent" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open && (
        <div className="space-y-3 border-t border-line p-4">
          {g.intro && <p className="text-sm text-muted"><RefText text={g.intro} /></p>}
          {g.keyVerse && <KeyVerse r={g.keyVerse} />}
          <ItemList items={g.items} />
        </div>
      )}
    </article>
  );
}

function Groups({ groups, open, toggle, setOpen }: { groups: Group[]; open: Set<string>; toggle: (id: string) => void; setOpen: (fn: (s: Set<string>) => Set<string>) => void }) {
  const ids = groups.map((g) => g.id);
  return (
    <>
      <div className="flex flex-wrap gap-2 text-sm">
        <button type="button" onClick={() => setOpen((s) => new Set([...Array.from(s), ...ids]))} className="text-accent hover:underline">
          Open all
        </button>
        <span className="text-faint">·</span>
        <button type="button" onClick={() => setOpen((s) => new Set(Array.from(s).filter((x) => ids.indexOf(x) < 0)))} className="text-accent hover:underline">
          Close all
        </button>
      </div>
      <div className="space-y-3">
        {groups.map((g) => (
          <GroupCard key={g.id} g={g} open={open.has(g.id)} onToggle={() => toggle(g.id)} />
        ))}
      </div>
    </>
  );
}

/* ---------------- the conversion table ---------------- */

const KINDS = ["All", "Weight", "Coin", "Money", "Liquid", "Dry", "Length"];

function ConversionTable() {
  const [kind, setKind] = useState("All");
  const rows = TABLE.filter((u) => kind === "All" || u.kind.indexOf(kind) === 0 || (kind === "Length" && u.kind === "Distance"));
  return (
    <div className="space-y-3 rounded-2xl border border-line bg-panel p-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
        {KINDS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            aria-pressed={kind === k}
            className={`rounded-full border border-line px-3 py-1 text-sm ${kind === k ? "bg-accent text-accent-ink" : "bg-raised text-ink"}`}
          >
            {k}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wider text-faint">
              <th className="py-2 pr-3 font-semibold">Unit</th>
              <th className="py-2 pr-3 font-semibold">Kind</th>
              <th className="py-2 pr-3 font-semibold">Equals</th>
              <th className="py-2 pr-3 font-semibold">Approximately</th>
              <th className="py-2 font-semibold">Verse</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.unit} className="border-b border-line align-top">
                <td className="py-2 pr-3 font-semibold text-ink">{u.unit}</td>
                <td className="py-2 pr-3 text-muted">{u.kind}</td>
                <td className="py-2 pr-3 text-ink">{u.equals}</td>
                <td className="py-2 pr-3 text-ink">{u.approx}</td>
                <td className="py-2">
                  <RefLink r={u.ref} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-muted">
        Every figure is approximate. Weights and measures changed over the centuries and differed between regions (Ezekiel himself sets a standard), and the
        Bible never gives them in modern units. Wages are a rough guide based on Matthew 20:2.
      </p>
    </div>
  );
}

/* ---------------- the page ---------------- */

const CONTENTS: [string, string][] = [
  ["food", "Food"],
  ["laws", "Food laws"],
  ["meals", "Meals"],
  ["year", "The farming year"],
  ["life", "Daily life"],
  ["money", "Money and measures"],
  ["table", "Conversion table"],
  ["day", "A day in the life"],
  ["questions", "Questions"],
];

export function DailyLifeView() {
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  // Links from other lab pages (#dl-fish, #year): the gate mounts this view after load, so the browser's own jump to
  // the hash has already passed. Open the group if it is one, then scroll to it.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (!hash) return;
    let raf = requestAnimationFrame(() => {
      if (hash.indexOf("dl-") === 0) setOpen((s) => new Set(s).add(hash.slice(3)));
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
          <h1 className="font-serif text-3xl font-semibold text-ink">Food and daily life</h1>
          <p className="text-muted">
            What people in the Bible ate and how they ate it, the food laws, the farming year, and the houses, clothes, work, money and customs behind the
            stories. Every reference opens in the reader; quoted verses are the KJV. Archaeology and money values are approximate, and scholars differ.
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

        <Section id="food" title="Food" intro="From the everyday (bread, oil, lentils) to the rare (the fatted calf) and the miraculous (manna). Tap a group to open it.">
          <Groups groups={FOOD} open={open} toggle={toggle} setOpen={setOpen} />
        </Section>

        <Section
          id="laws"
          title="Food laws"
          intro="What the Torah allows and forbids, how Jewish tradition developed it, the New Testament debate, and how traditions keep it today."
        >
          <Groups groups={LAWS} open={open} toggle={toggle} setOpen={setOpen} />
          <p className="text-sm text-muted">
            For the four Hebrew words behind &ldquo;clean&rdquo; and &ldquo;pure&rdquo;, and the strongest case on each side of the
            Christian debate over pork, read the article{" "}
            <Link href="/articles/clean-vs-pure" className="text-accent hover:underline">
              Clean, Pure, and the Pork Question
            </Link>
            .
          </p>
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">How the food laws are kept today</h3>
          <ul className="space-y-1.5 rounded-xl bg-raised p-3">
            {TODAY.map((v) => (
              <li key={v.who} className="text-sm text-muted">
                <span className="font-semibold text-ink">{v.who}:</span> <RefText text={v.t} />
                <Refs refs={v.refs} />
              </li>
            ))}
          </ul>
          <h3 className="pt-2 font-serif text-lg font-semibold text-ink">Halal in Islam, for comparison</h3>
          <ItemList items={HALAL} />
        </Section>

        <Section id="meals" title="Meals and hospitality" intro="In a world of walkers and deserts, feeding a guest was a duty and a bond.">
          <KeyVerse r="heb 13:2" />
          <ItemList items={MEALS} />
        </Section>

        <Section id="year" title="The farming year" intro="The year turned on two rains and three harvests: barley, wheat, then grapes and olives.">
          <KeyVerse r="deu 11:14" />
          <ol className="space-y-2">
            {YEAR.map((s, i) => (
              <li key={s.name} className="rounded-xl border border-line bg-panel p-3">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold text-ink">
                    {i + 1}. {s.name}
                  </span>
                  <span className="text-xs text-faint">{s.when}</span>
                </p>
                <p className="text-sm text-muted">
                  <RefText text={s.t} />
                  <Refs refs={s.refs} />
                </p>
                {s.note && (
                  <p className="mt-2 rounded-lg bg-raised p-2 text-sm text-muted">
                    <span className="font-semibold text-ink">Archaeology and scholarship: </span>
                    <RefText text={s.note} />
                  </p>
                )}
              </li>
            ))}
          </ol>
          <p className="text-sm text-muted">
            Months are approximate and shifted with the weather. The feasts follow the same harvests: see{" "}
            <Link href={FEASTS_PATH} className="text-accent hover:underline">
              Feasts and the sacred calendar
            </Link>{" "}
            for the calendar, the pilgrim feasts and the Sabbath years, and{" "}
            <Link href={`${TEMPLES_PATH}#daily`} className="text-accent hover:underline">
              the daily service
            </Link>{" "}
            in Tabernacle and Temples for the offerings of grain, oil and wine.
          </p>
        </Section>

        <Section id="life" title="Daily life" intro="Houses, lamps, clothes, water, travel, work, family, burial and time. Tap a group to open it.">
          <Groups groups={LIFE} open={open} toggle={toggle} setOpen={setOpen} />
          <p className="text-sm text-muted">
            For distances between places, open{" "}
            <Link href="/time-and-place" className="text-accent hover:underline">
              Time and place
            </Link>{" "}
            and choose How far. For the farming, fishing and money behind Jesus&rsquo; stories, see{" "}
            <Link href={`${PARABLES_PATH}#life`} className="text-accent hover:underline">
              everyday life behind the parables
            </Link>
            .
          </p>
        </Section>

        <Section id="money" title="Money, weights and measures" intro="All values are approximate: they varied over time and between places.">
          <Groups groups={MONEY} open={open} toggle={toggle} setOpen={setOpen} />
        </Section>

        <Section id="table" title="Conversion table">
          <ConversionTable />
        </Section>

        <Section id="day" title="A day in the life">
          <p className="rounded-xl border border-line bg-raised p-3 text-sm text-muted">
            <span className="font-semibold text-ink">A reconstruction. </span>
            {DAY_NOTE}
          </p>
          <ol className="space-y-2">
            {DAY.map((d) => (
              <li key={d.time} className="rounded-xl border border-line bg-panel p-3">
                <p className="font-semibold text-ink">{d.time}</p>
                <p className="text-sm text-muted">
                  <RefText text={d.t} />
                  <Refs refs={d.refs} />
                </p>
              </li>
            ))}
          </ol>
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
            Bible text: King James Version. Qur&rsquo;an references: Pickthall&rsquo;s translation. Archaeological dates and values are mainstream estimates and
            are given as approximate. Views are attributed to the traditions that hold them and are not ranked.
          </p>
        </footer>
      </div>
    </main>
  );
}

"use client";
/**
 * Character profiles (the private lab, my brother's ask: "Character profiles of all major biblical characters").
 * A searchable list of one hundred people (A to Z, by era, or as a family tree), each opening a profile: the name's
 * meaning, roles, era, family (tappable), key events with verse links, places (opening the place pages on Time and
 * place), KJV mentions, traits shown in the text, and how Jewish, Christian and Islamic traditions remember them.
 * Data: src/lib/characters.ts and src/lib/character-mentions.ts. The open profile lives in the address (#c=abraham),
 * so Back closes it. Plain code for old Safari (no lookbehind, no .at, no :has).
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { findBook } from "@/lib/catalog";
import { CHARACTERS, CHAR_BY_ID, ERAS, ROLE_NAME, inIslam, kinName, namedInQuran, parseRef, type CharEra, type CharRole, type Character } from "@/lib/characters";
import { MENTIONS } from "@/lib/character-mentions";
import { LIVES } from "@/lib/time-and-place-lives";
import { LabTopBar } from "./lab-top-bar";
import { RefText, foundRef, LAB_REF_CLASS, RefLink as VerseLink } from "./ref-link";

const field = "min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-ink";
const chip = "inline-flex min-h-9 items-center rounded-full border border-line bg-panel px-3 text-sm";

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** "gen 12:1-3" → "Genesis 12:1-3" */
function refLabel(r: string) {
  const p = parseRef(r);
  return `${findBook("bible", p.book)?.name ?? p.book} ${p.chapter}:${p.verse}${p.to ? `-${p.to}` : ""}`;
}

/** A reference: hover (or tap on a phone) shows the verse in a card; click opens it in the reader. */
function Ref({ r }: { r: string }) {
  const p = parseRef(r);
  return <VerseLink r={foundRef({ book: p.book, chapter: p.chapter, verse: p.verse, endVerse: p.to }, refLabel(r))} className={LAB_REF_CLASS} />;
}

/** The Time and place page opens on its last tab; this sets it to "When they lived" before going there. */
function toLivesTab() {
  try {
    const k = "va-time-place:v1";
    const saved = JSON.parse(localStorage.getItem(k) ?? "null") as Record<string, unknown> | null;
    localStorage.setItem(k, JSON.stringify({ ...(saved ?? {}), tab: "lives" }));
  } catch {
    // (not kept: the page opens on its usual tab)
  }
}

type View = "az" | "era" | "tree";
type Tradition = "" | "quran" | "islam" | "three";

const TREE_DEFAULT = "abraham";
const hasFamily = (c: Character) => !!(c.parents?.some((p) => CHAR_BY_ID[p]) || c.children?.length || c.spouses?.some((s) => CHAR_BY_ID[s]));

export function CharactersView() {
  const [q, setQ] = useState("");
  const [testament, setTestament] = useState<"" | "ot" | "nt">("");
  const [role, setRole] = useState<"" | CharRole>("");
  const [era, setEra] = useState<"" | CharEra>("");
  const [trad, setTrad] = useState<Tradition>("");
  const [view, setView] = useState<View>("az");
  const [treeId, setTreeId] = useState(TREE_DEFAULT);
  const [open, setOpen] = useState<string | null>(null);
  const pushed = useRef(false);
  const top = useRef<HTMLElement>(null);

  // the open profile is in the address, so Back closes it
  useEffect(() => {
    const sync = () => {
      const m = /^#c=([a-z-]+)$/.exec(location.hash);
      const id = m && CHAR_BY_ID[m[1]] ? m[1] : null;
      if (!id) pushed.current = false;
      setOpen(id);
      if (top.current) top.current.scrollTop = 0;
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const openProfile = (id: string) => {
    pushed.current = true;
    location.hash = `c=${id}`;
  };
  const closeProfile = () => {
    if (pushed.current) {
      pushed.current = false;
      history.back();
    } else {
      history.replaceState(history.state, "", location.pathname + location.search);
      setOpen(null);
    }
  };

  const list = useMemo(() => {
    const words = fold(q).split(/\s+/).filter(Boolean);
    return CHARACTERS.filter((c) => {
      if (testament && c.testament !== testament) return false;
      if (role && c.roles.indexOf(role) < 0) return false;
      if (era && c.era !== era) return false;
      if (trad === "quran" && !namedInQuran(c)) return false;
      if (trad === "islam" && !inIslam(c)) return false;
      if (trad === "three" && !(c.traditions.jewish && c.traditions.christian && c.traditions.islam)) return false;
      if (!words.length) return true;
      const hay = fold([c.name, c.also ?? "", c.traditions.islam?.name ?? "", c.summary, c.meaning].join(" "));
      return words.every((w) => hay.indexOf(w) >= 0);
    });
  }, [q, testament, role, era, trad]);

  const roles = useMemo(() => {
    const seen = new Set<CharRole>();
    for (const c of CHARACTERS) for (const r of c.roles) seen.add(r);
    return (Object.keys(ROLE_NAME) as CharRole[]).filter((r) => seen.has(r));
  }, []);

  const current = open ? CHAR_BY_ID[open] : null;

  return (
    <main ref={top} className="h-app overflow-y-auto bg-paper">
      <LabTopBar />
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
        {current && (
          <p className="text-sm">
            <button type="button" onClick={closeProfile} className="text-accent hover:underline">
              ← All characters
            </button>
          </p>
        )}
        {current ? (
          <Profile c={current} onOpen={openProfile} />
        ) : (
          <>
            <header className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Private lab</p>
              <h1 className="font-serif text-3xl font-semibold text-ink">Character profiles</h1>
              <p className="text-muted">
                One hundred people of the Bible, from Adam to Paul: what their names are often taken to mean, their families, the moments the text
                tells, the places on the map, and how Jews, Christians and Muslims remember them. Every verse link was checked against the King James
                Version.
              </p>
            </header>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="View">
              {(
                [
                  ["az", "A to Z"],
                  ["era", "By era"],
                  ["tree", "Family tree"],
                ] as [View, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={view === id}
                  onClick={() => setView(id)}
                  className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${view === id ? "border-accent bg-accent text-accent-ink" : "border-line bg-panel text-ink hover:bg-raised"}`}
                >
                  {label}
                </button>
              ))}
            </div>

            {view === "tree" ? (
              <section className="space-y-3">
                <label className="block space-y-1 text-sm">
                  <span className="text-muted">Centred on</span>
                  <select value={treeId} onChange={(e) => setTreeId(e.target.value)} className={field}>
                    {CHARACTERS.filter(hasFamily)
                      .slice()
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </label>
                <p className="text-sm text-muted">Tap a highlighted name to centre the tree on that person. Grey names have no profile here.</p>
                <FamilyTree id={treeId} onPick={setTreeId} />
                <p>
                  <button type="button" onClick={() => openProfile(treeId)} className="text-accent hover:underline">
                    Open {CHAR_BY_ID[treeId].name}&apos;s profile →
                  </button>
                </p>
              </section>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block space-y-1 text-sm sm:col-span-2">
                    <span className="text-muted">Search</span>
                    <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="A name, or Ibrahim, Musa, Maryam…" className={field} />
                  </label>
                  <label className="block space-y-1 text-sm">
                    <span className="text-muted">Testament</span>
                    <select value={testament} onChange={(e) => setTestament(e.target.value as "" | "ot" | "nt")} className={field}>
                      <option value="">Both</option>
                      <option value="ot">Old Testament</option>
                      <option value="nt">New Testament</option>
                    </select>
                  </label>
                  <label className="block space-y-1 text-sm">
                    <span className="text-muted">Role</span>
                    <select value={role} onChange={(e) => setRole(e.target.value as "" | CharRole)} className={field}>
                      <option value="">Any role</option>
                      {roles.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_NAME[r]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1 text-sm">
                    <span className="text-muted">Era</span>
                    <select value={era} onChange={(e) => setEra(e.target.value as "" | CharEra)} className={field}>
                      <option value="">Any era</option>
                      {ERAS.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1 text-sm">
                    <span className="text-muted">Shared across traditions</span>
                    <select value={trad} onChange={(e) => setTrad(e.target.value as Tradition)} className={field}>
                      <option value="">Anyone</option>
                      <option value="quran">Named in the Quran</option>
                      <option value="islam">Remembered in Islam (named or not)</option>
                      <option value="three">Jewish, Christian and Islamic notes</option>
                    </select>
                  </label>
                </div>
                <p className="text-sm text-muted" aria-live="polite">
                  {list.length === CHARACTERS.length ? `${list.length} people` : `${list.length} of ${CHARACTERS.length} people`}
                </p>
                {list.length === 0 ? (
                  <p className="text-muted">No one matches. Try fewer filters.</p>
                ) : view === "az" ? (
                  <AZ list={list} onOpen={openProfile} />
                ) : (
                  <ByEra list={list} onOpen={openProfile} />
                )}
              </>
            )}
            <p className="text-xs text-faint">
              Name meanings are traditional explanations; scholars often differ. Counts are KJV verses that name the person; where a name is shared,
              only the passages about this person are counted, and a count marked &quot;about&quot; still has some doubt. Quran references follow the
              usual verse numbering.
            </p>
          </>
        )}
      </div>
    </main>
  );
}

/* ---------------- the list ---------------- */

function Card({ c, onOpen }: { c: Character; onOpen: (id: string) => void }) {
  return (
    <li>
      <button type="button" onClick={() => onOpen(c.id)} className="block w-full rounded-2xl border border-line bg-panel p-4 text-left hover:bg-raised">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-serif text-lg font-semibold text-ink">{c.name}</span>
          {c.traditions.islam?.name ? <span className="text-sm text-muted">{c.traditions.islam.name}</span> : null}
        </span>
        <span className="mt-1 block text-sm text-muted">{c.summary}</span>
        <span className="mt-2 block text-xs text-faint">
          {c.roles.map((r) => ROLE_NAME[r]).join(" · ")} · {c.testament === "ot" ? "Old Testament" : "New Testament"}
        </span>
      </button>
    </li>
  );
}

function AZ({ list, onOpen }: { list: Character[]; onOpen: (id: string) => void }) {
  const groups = useMemo(() => {
    const sorted = list.slice().sort((a, b) => a.name.localeCompare(b.name));
    const out: { letter: string; items: Character[] }[] = [];
    for (const c of sorted) {
      const l = c.name.charAt(0).toUpperCase();
      if (!out.length || out[out.length - 1].letter !== l) out.push({ letter: l, items: [] });
      out[out.length - 1].items.push(c);
    }
    return out;
  }, [list]);
  return (
    <div className="space-y-5">
      {groups.length > 4 && (
        <nav aria-label="Letters" className="flex flex-wrap gap-1">
          {groups.map((g) => (
            <a key={g.letter} href={`#letter-${g.letter}`} onClick={(e) => jump(e, `letter-${g.letter}`)} className="min-w-9 rounded-lg border border-line bg-panel px-2 py-1 text-center text-sm text-accent hover:bg-raised">
              {g.letter}
            </a>
          ))}
        </nav>
      )}
      {groups.map((g) => (
        <section key={g.letter} id={`letter-${g.letter}`} className="space-y-2">
          <h2 className="font-serif text-xl font-semibold text-ink">{g.letter}</h2>
          <ul className="space-y-2">
            {g.items.map((c) => (
              <Card key={c.id} c={c} onOpen={onOpen} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Letter links scroll the page without touching the address (which carries the open profile). */
function jump(e: MouseEvent, id: string) {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function ByEra({ list, onOpen }: { list: Character[]; onOpen: (id: string) => void }) {
  return (
    <div className="space-y-6">
      {ERAS.map((e) => {
        const items = list.filter((c) => c.era === e.id);
        if (!items.length) return null;
        return (
          <section key={e.id} className="space-y-2">
            <h2 className="font-serif text-xl font-semibold text-ink">
              {e.name} <span className="text-sm font-normal text-muted"><RefText text={e.note} /></span>
            </h2>
            <ul className="space-y-2">
              {items.map((c) => (
                <Card key={c.id} c={c} onOpen={onOpen} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/* ---------------- a profile ---------------- */

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{title}</h2>
      {children}
    </section>
  );
}

function Kin({ label, items, onOpen }: { label: string; items?: string[]; onOpen: (id: string) => void }) {
  if (!items?.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-24 shrink-0 text-sm text-muted">{label}</span>
      {items.map((s) => (
        <PersonChip key={s} s={s} onOpen={onOpen} />
      ))}
    </div>
  );
}

function PersonChip({ s, onOpen }: { s: string; onOpen: (id: string) => void }) {
  return CHAR_BY_ID[s] ? (
    <button type="button" onClick={() => onOpen(s)} className={`${chip} text-accent hover:bg-raised`}>
      {kinName(s)}
    </button>
  ) : (
    <span className={`${chip} text-muted`}>{s}</span>
  );
}

function Profile({ c, onOpen }: { c: Character; onOpen: (id: string) => void }) {
  const era = ERAS.filter((e) => e.id === c.era)[0];
  const life = c.life ? LIVES.filter((l) => l.id === c.life)[0] : undefined;
  const m = MENTIONS[c.id];
  const islam = c.traditions.islam;
  const hasFam = !!(c.parents?.length || c.spouses?.length || c.children?.length || c.siblings?.length || c.kin?.length);
  return (
    <article className="space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{c.roles.map((r) => ROLE_NAME[r]).join(" · ")}</p>
        <h1 className="font-serif text-3xl font-semibold text-ink">{c.name}</h1>
        {c.also ? <p className="text-sm text-muted">Also: {c.also}</p> : null}
        <p className="text-ink"><RefText text={c.summary} /></p>
      </header>

      <Section title="The name">
        <p className="text-ink"><RefText text={c.meaning} /></p>
      </Section>

      <Section title="When">
        <p className="text-ink">
          {era.name} <span className="text-muted">(<RefText text={era.note} />), {c.testament === "ot" ? "Old Testament" : "New Testament"}</span>
        </p>
        {life ? (
          <p className="text-sm text-muted">
            {life.when}.{" "}
            <Link href="/time-and-place" onClick={toLivesTab} className="text-accent hover:underline">
              See {c.name.split(",")[0]} on the &quot;When they lived&quot; timeline →
            </Link>
          </p>
        ) : null}
      </Section>

      {hasFam ? (
        <Section title="Family">
          <div className="space-y-2">
            <Kin label="Parents" items={c.parents} onOpen={onOpen} />
            <Kin label={c.spouses && c.spouses.length > 1 ? "Spouses" : "Spouse"} items={c.spouses} onOpen={onOpen} />
            <Kin label="Children" items={c.children} onOpen={onOpen} />
            <Kin label="Siblings" items={c.siblings} onOpen={onOpen} />
            {(c.kin ?? []).map(([rel, who]) => (
              <Kin key={rel + who} label={rel.charAt(0).toUpperCase() + rel.slice(1)} items={[who]} onOpen={onOpen} />
            ))}
          </div>
          {c.familyNote ? <p className="text-sm text-muted">{c.familyNote}</p> : null}
          {hasFamily(c) ? <FamilyTree id={c.id} onPick={onOpen} /> : null}
        </Section>
      ) : c.familyNote ? (
        <Section title="Family">
          <p className="text-sm text-muted">{c.familyNote}</p>
        </Section>
      ) : null}

      <Section title="Key events">
        <ol className="space-y-2">
          {c.events.map(([t, r]) => (
            <li key={r + t} className="rounded-xl border border-line bg-panel px-3 py-2">
              <span className="text-ink">{t}</span> <span className="text-sm">· <Ref r={r} /></span>
            </li>
          ))}
        </ol>
      </Section>

      {c.places?.length ? (
        <Section title="Places">
          <div className="flex flex-wrap gap-2">
            {c.places.map(([label, id]) => (
              <a key={id + label} href={`/time-and-place#place=${id.split("/")[0]}`} className={`${chip} text-accent hover:bg-raised`}>
                ⌖ {label}
              </a>
            ))}
          </div>
          <p className="text-xs text-faint">Each opens the place page on Time and place.</p>
        </Section>
      ) : null}

      {m ? (
        <Section title="In the KJV">
          <p className="text-ink">
            {m.approx ? "About " : ""}
            {m.n} {m.n === 1 ? "verse names" : "verses name"} {c.name.split(",")[0]}. First: <Ref r={m.first} />. Last: <Ref r={m.last} />.
          </p>
          {m.note ? <p className="text-sm text-muted"><RefText text={m.note} /></p> : null}
        </Section>
      ) : null}

      {c.traits?.length ? (
        <Section title="Shown in the text">
          <ul className="space-y-2">
            {c.traits.map(([t, r]) => (
              <li key={r + t} className="text-ink">
                {t} <span className="text-sm">· <Ref r={r} /></span>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {c.traditions.jewish || c.traditions.christian || islam ? (
        <Section title="How traditions remember them">
          <dl className="space-y-3">
            {c.traditions.jewish ? (
              <div>
                <dt className="text-sm font-semibold text-ink">Jewish tradition</dt>
                <dd className="text-muted">{c.traditions.jewish}</dd>
              </div>
            ) : null}
            {c.traditions.christian ? (
              <div>
                <dt className="text-sm font-semibold text-ink">Christian tradition</dt>
                <dd className="text-muted">{c.traditions.christian}</dd>
              </div>
            ) : null}
            {islam ? (
              <div>
                <dt className="text-sm font-semibold text-ink">
                  Islamic tradition{islam.name ? `: ${islam.name}` : ""}
                  {islam.named ? <span className="font-normal text-muted"> (named in the Quran)</span> : null}
                </dt>
                <dd className="text-muted">
                  <RefText text={islam.note} />
                  {islam.quran?.length ? (
                    <>
                      {" "}
                      Read:{" "}
                      {islam.quran.map((q, i) => {
                        const [s, v] = q.split(":");
                        return (
                          <span key={q}>
                            {i ? ", " : ""}
                            <VerseLink
                              r={foundRef({ work: "quran", book: "quran", chapter: Number(s), verse: v?.split("-")[0], endVerse: v?.split("-")[1] }, `Quran ${q}`)}
                              className="text-accent hover:underline"
                            />
                          </span>
                        );
                      })}
                      .
                    </>
                  ) : null}
                </dd>
              </div>
            ) : null}
          </dl>
        </Section>
      ) : null}

      {c.history ? (
        <Section title="Historical sources">
          <p className="text-muted">{c.history}</p>
        </Section>
      ) : null}

      {c.note ? (
        <Section title="Worth knowing">
          <p className="text-muted"><RefText text={c.note} /></p>
        </Section>
      ) : null}

      {c.related?.length ? (
        <Section title="Related">
          <div className="flex flex-wrap gap-2">
            {c.related.map((s) => (
              <PersonChip key={s} s={s} onOpen={onOpen} />
            ))}
          </div>
        </Section>
      ) : null}
    </article>
  );
}

/* ---------------- the family tree (an SVG drawn from the family links) ---------------- */

const NW = 104; // node width
const NH = 32; // node height
const GX = 10; // gap between nodes
const ROW = 64; // row height
const MAX_GRAND = 6; // grandchildren shown under one child before "+N more"

type TNode = { key: string; s: string; x: number; y: number; kind: "self" | "kin" | "more" };
type TEdge = { d: string; dashed?: boolean };

const short = (s: string) => {
  const n = kinName(s).replace(/^"|"$/g, "");
  return n.length > 15 ? `${n.slice(0, 14)}…` : n;
};

function layout(id: string) {
  const c = CHAR_BY_ID[id];
  const slot = NW + GX;
  const parents = c.parents ?? [];
  const spouses = c.spouses ?? [];
  const kids = (c.children ?? []).map((k) => {
    const g = CHAR_BY_ID[k]?.children ?? [];
    const shown = g.length > MAX_GRAND ? g.slice(0, MAX_GRAND - 1) : g;
    return { k, grand: shown, more: g.length - shown.length };
  });
  const kidSlots = kids.map((k) => Math.max(1, k.grand.length + (k.more ? 1 : 0)));
  const kidWidth = kidSlots.reduce((a, b) => a + b, 0);
  const selfRow = 1 + spouses.length;
  const cols = Math.max(kidWidth, parents.length, selfRow, 1);
  const width = cols * slot;
  const rows = 2 + (kids.length ? 1 : 0) + (kids.some((k) => k.grand.length) ? 1 : 0);
  const rowY = (r: number) => 8 + r * ROW;
  const parentRow = parents.length ? 0 : -1;
  const sr = parents.length ? 1 : 0;
  const nodes: TNode[] = [];
  const edges: TEdge[] = [];
  const cx = (n: TNode) => n.x + NW / 2;

  // the person and spouses, centred
  const selfStart = (width - selfRow * slot) / 2 + GX / 2;
  const self: TNode = { key: "self", s: id, x: selfStart, y: rowY(sr), kind: "self" };
  nodes.push(self);
  spouses.forEach((s, i) => {
    const n: TNode = { key: `sp${i}`, s, x: selfStart + (i + 1) * slot, y: rowY(sr), kind: "kin" };
    nodes.push(n);
    edges.push({ d: `M${self.x + NW} ${self.y + NH / 2}H${n.x}`, dashed: true });
  });
  // parents above
  if (parentRow === 0) {
    const ps = (width - parents.length * slot) / 2 + GX / 2;
    const bar = rowY(0) + NH + (ROW - NH) / 2;
    parents.forEach((p, i) => {
      const n: TNode = { key: `p${i}`, s: p, x: ps + i * slot, y: rowY(0), kind: "kin" };
      nodes.push(n);
      edges.push({ d: `M${cx(n)} ${n.y + NH}V${bar}` });
    });
    const xs = parents.map((_, i) => ps + i * slot + NW / 2).concat(cx(self));
    edges.push({ d: `M${Math.min(...xs)} ${bar}H${Math.max(...xs)}` });
    edges.push({ d: `M${cx(self)} ${bar}V${self.y}` });
  }
  // children and grandchildren
  if (kids.length) {
    const kr = sr + 1;
    const ks = (width - kidWidth * slot) / 2;
    const bar = rowY(sr) + NH + (ROW - NH) / 2;
    let at = 0;
    const kidX: number[] = [];
    kids.forEach((k, i) => {
      const span = kidSlots[i] * slot;
      const left = ks + at * slot;
      const n: TNode = { key: `k${i}`, s: k.k, x: left + (span - slot) / 2 + GX / 2, y: rowY(kr), kind: "kin" };
      nodes.push(n);
      kidX.push(cx(n));
      edges.push({ d: `M${cx(n)} ${bar}V${n.y}` });
      if (k.grand.length) {
        const gbar = n.y + NH + (ROW - NH) / 2;
        const gx: number[] = [];
        const all = k.more ? k.grand.concat(`+${k.more} more`) : k.grand;
        all.forEach((g, j) => {
          const gn: TNode = { key: `g${i}-${j}`, s: g, x: left + j * slot + GX / 2, y: rowY(kr + 1), kind: k.more && j === all.length - 1 ? "more" : "kin" };
          nodes.push(gn);
          gx.push(cx(gn));
          edges.push({ d: `M${cx(gn)} ${gbar}V${gn.y}` });
        });
        edges.push({ d: `M${cx(n)} ${n.y + NH}V${gbar}` });
        edges.push({ d: `M${Math.min(...gx, cx(n))} ${gbar}H${Math.max(...gx, cx(n))}` });
      }
      at += kidSlots[i];
    });
    edges.push({ d: `M${cx(self)} ${self.y + NH}V${bar}` });
    edges.push({ d: `M${Math.min(...kidX, cx(self))} ${bar}H${Math.max(...kidX, cx(self))}` });
  }
  return { nodes, edges, width, height: rowY(rows - (parents.length ? 0 : 1)) + 8 };
}

function FamilyTree({ id, onPick }: { id: string; onPick: (id: string) => void }) {
  const { nodes, edges, width, height } = useMemo(() => layout(id), [id]);
  const c = CHAR_BY_ID[id];
  return (
    <figure className="space-y-1">
      <div className="overflow-x-auto rounded-2xl border border-line bg-panel p-2">
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Family tree of ${c.name}`} className="mx-auto block">
          {edges.map((e, i) => (
            <path key={i} d={e.d} className="stroke-line" strokeWidth={1.5} fill="none" strokeDasharray={e.dashed ? "4 3" : undefined} />
          ))}
          {nodes.map((n) => {
            const linked = n.kind === "kin" && !!CHAR_BY_ID[n.s];
            const rectCls = n.kind === "self" ? "fill-accent stroke-accent" : linked ? "fill-raised stroke-accent" : "fill-paper stroke-line";
            const textCls = n.kind === "self" ? "fill-accent-ink" : linked ? "fill-accent" : "fill-muted";
            const body = (
              <>
                <rect x={n.x} y={n.y} width={NW} height={NH} rx={8} className={rectCls} strokeWidth={1} />
                <text x={n.x + NW / 2} y={n.y + NH / 2 + 4} textAnchor="middle" className={textCls} style={{ fontSize: 12, fontWeight: n.kind === "self" || linked ? 600 : 400 }}>
                  {n.kind === "more" ? n.s : short(n.s)}
                </text>
                <title>{n.kind === "more" ? n.s : kinName(n.s)}</title>
              </>
            );
            return linked ? (
              <g
                key={n.key}
                role="button"
                tabIndex={0}
                aria-label={kinName(n.s)}
                onClick={() => onPick(n.s)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onPick(n.s);
                  }
                }}
                style={{ cursor: "pointer" }}
              >
                {body}
              </g>
            ) : (
              <g key={n.key}>{body}</g>
            );
          })}
        </svg>
      </div>
      <figcaption className="text-xs text-faint">Parents above, spouses beside (dashed), children and grandchildren below. Drawn from the family links in these profiles.</figcaption>
    </figure>
  );
}

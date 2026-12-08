"use client";
/**
 * What the profile window shows (profile-window.tsx; my brother, hub 1e7e3859). Loaded with import() only when a
 * window opens, and the window is mounted only on a founder's device: this chunk carries the people and character
 * data, so no public page loads it. It names no lab address (the caller hands that in with the target).
 *
 * People (people-data.ts, as people-view.tsx PersonProfile shows them) and Character profiles (characters.ts, as
 * characters-view.tsx shows them): a header band in the tradition's hue and pattern (tradition-landing.tsx), then
 * sections that fold open, the first one open, empty ones left out. A link to a verse, a book or an article opens it
 * behind the window and closes the window. Plain code for old Safari.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type MouseEvent, type ReactNode } from "react";
import { DEPTH_LABEL } from "@/lib/articles";
import { minimizeAi } from "@/lib/ai-chat";
import { DEFAULT_LOCATION, defaultVersionIds, findBook, readHref } from "@/lib/catalog";
import { CHAR_BY_ID, ERAS, ROLE_NAME, kinName, parseRef, type Character } from "@/lib/characters";
import { MENTIONS } from "@/lib/character-mentions";
import { PEOPLE } from "@/lib/people-data";
import { datesLine, eraDetail, KIND_LABEL, KIND_TONE, nameKey, type Person, type PersonMention } from "@/lib/people";
import type { ProfileTarget } from "@/lib/profile-match";
import { WIDE_QUERY } from "@/lib/settings";
import { LIVES } from "@/lib/time-and-place-lives";

export type ProfileBodyProps = {
  target: ProfileTarget;
  /** a link inside was followed: close the window (the page behind changes) */
  onNavigate: () => void;
  /** show another profile in the same window (a family member, a related person) */
  onShow: (t: ProfileTarget) => void;
};

/**
 * A profile's tradition (people-data.ts bio.tradition) to a tradition page's id, for its hue and pattern
 * (globals.css [data-trad], .trad-landing[data-trad]). Anything not listed (Modern scholarship, Science, History,
 * Literature) gets the plain look.
 */
const TRADITION_ID: Record<string, string> = {
  Christianity: "christianity",
  Judaism: "judaism",
  Islam: "islam",
  Hinduism: "hinduism",
  Yoga: "yoga",
  Buddhism: "buddhism",
  Sikhism: "sikhism",
  Jainism: "jainism",
  Zoroastrianism: "zoroastrianism",
  "Bahá'í Faith": "bahai",
  "Baha'i Faith": "bahai",
  Taoism: "taoism",
  "Chinese folk religion": "taoism",
  Confucianism: "confucianism",
  Shinto: "shinto",
  "Yoruba religion": "african",
  "African religion": "african",
  "Mesoamerican religion": "indigenous",
  "Aztec religion": "indigenous",
  "Maya religion": "indigenous",
  "Native American religion": "indigenous",
  Philosophy: "secular",
  "Greek religion": "greco-roman",
  "Roman religion": "greco-roman",
  "Greek mythology": "greco-roman",
  "Norse religion": "european",
  "Finnish religion": "european",
  "Celtic religion": "european",
  "Egyptian religion": "ancient-near-east",
  "Canaanite religion": "ancient-near-east",
  "Mesopotamian religion": "ancient-near-east",
  Psychology: "psychology",
};
const traditionId = (tradition: string | undefined) => (tradition ? (TRADITION_ID[tradition] ?? null) : null);

/* ---------------- links that open behind the window ---------------- */

/** The chapter open in the reader, from the address (as ref-link.tsx reads it). */
function readerAt(pathname: string | null) {
  const m = /^\/read\/([^/]+)\/([^/]+)\/(\d+)\/?$/.exec(pathname ?? "");
  return m ? { work: m[1], book: m[2], chapter: Number(m[3]) } : null;
}

/**
 * A link out of the window: the page behind goes there and the window closes; on a phone the Ask AI sheet is tucked
 * away so the reader shows (as a verse link in an answer does). Ctrl, cmd, shift or a middle click: a new tab, the
 * window stays.
 */
function Go({ href, onNavigate, className, children }: { href: string; onNavigate: () => void; className?: string; children: ReactNode }) {
  const here = readerAt(usePathname());
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    onNavigate();
    if (!window.matchMedia(WIDE_QUERY).matches) minimizeAi();
    // the same chapter: only the #hash changes, which the router doesn't treat as a move (reader.tsx listens for va-jump)
    const at = readerAt(href.split(/[?#]/)[0]);
    if (here && at && at.work === here.work && at.book === here.book && at.chapter === here.chapter) {
      e.preventDefault();
      window.history.pushState(window.history.state, "", href.indexOf("#") >= 0 ? href.slice(href.indexOf("#")) : "#v1");
      window.dispatchEvent(new Event("va-jump"));
    }
  };
  return (
    <Link href={href} scroll={false} onClick={onClick} className={className ?? "font-medium text-accent underline-offset-2 hover:underline"}>
      {children}
    </Link>
  );
}

/** A verse's address as the profile page's verse links make it (ref-link.tsx refHref): the reader's own versions for
 * the work being read, else the work's defaults. */
function useVerseHref() {
  const readingWork = readerAt(usePathname())?.work ?? DEFAULT_LOCATION.work;
  return (work: string, book: string, chapter: number, verse?: string) =>
    readHref({ work, book, chapter }, work === readingWork ? undefined : defaultVersionIds(work), verse);
}

/** "gen 12:1-3" → "Genesis 12:1-3" */
function refLabel(r: string) {
  const p = parseRef(r);
  return `${findBook("bible", p.book)?.name ?? p.book} ${p.chapter}:${p.verse}${p.to ? `-${p.to}` : ""}`;
}

/* ---------------- the frame: header band and folding sections ---------------- */

type Head = {
  trad: string | null;
  portrait: ReactNode;
  name: string;
  also?: string;
  chip?: { text: string; tone: string };
  tradition?: string;
  era?: string;
  eraNote?: string;
  oneLine?: string;
};

function Header({ h }: { h: Head }) {
  return (
    <header className={`${h.trad ? "trad-hero" : "border-b border-line bg-panel"} px-5 pb-5 pt-6 sm:px-7 sm:pt-7`}>
      {/* the grabber on a phone's sheet */}
      <span aria-hidden className="mx-auto -mt-3 mb-3 block h-1 w-10 rounded-full bg-line sm:hidden" />
      <div className="flex items-start gap-4">
        {h.portrait}
        <div className="min-w-0 flex-1 space-y-1.5">
          <h2 className="font-serif text-2xl font-semibold leading-tight text-ink sm:text-3xl">{h.name}</h2>
          {h.also && <p className="text-xs text-faint">{h.also}</p>}
          {(h.chip || h.tradition || h.era) && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
              {h.chip && <span className={`rounded-full px-2 py-0.5 text-xs ${h.chip.tone}`}>{h.chip.text}</span>}
              {h.tradition && (
                <span className="font-medium" style={h.trad ? { color: "var(--tc, var(--accent))" } : undefined}>
                  {h.tradition}
                </span>
              )}
              {h.era && <span>{h.tradition ? "· " : ""}{h.era}</span>}
            </p>
          )}
          {h.eraNote && <p className="text-xs text-faint">{h.eraNote}</p>}
        </div>
      </div>
      {h.oneLine && <p className="mt-3 leading-snug text-ink">{h.oneLine}</p>}
    </header>
  );
}

type Fold = { id: string; title: string; count?: number; body: ReactNode };

/** The sections: each folds open on its own; the first starts open. */
function Folds({ folds, uid }: { folds: Fold[]; uid: string }) {
  const [open, setOpen] = useState<string[]>(folds.length ? [folds[0].id] : []);
  const toggle = (id: string) => setOpen((o) => (o.indexOf(id) >= 0 ? o.filter((x) => x !== id) : o.concat(id)));
  return (
    <div className="divide-y divide-line border-b border-line">
      {folds.map((f) => {
        const on = open.indexOf(f.id) >= 0;
        const panelId = `${uid}-${f.id}`;
        return (
          <section key={f.id}>
            <h3>
              <button
                type="button"
                aria-expanded={on}
                aria-controls={panelId}
                onClick={() => toggle(f.id)}
                className="flex min-h-12 w-full items-center gap-2 px-5 text-left hover:bg-raised sm:px-7"
              >
                <span className="flex-1 font-serif text-lg font-semibold text-ink">
                  {f.title}
                  {f.count ? <span className="ml-1.5 font-sans text-xs font-normal text-faint">{f.count}</span> : null}
                </span>
                <span aria-hidden className={`text-faint transition-transform ${on ? "rotate-90" : ""}`}>
                  ›
                </span>
              </button>
            </h3>
            {on && (
              <div id={panelId} className="space-y-3 px-5 pb-5 pt-1 sm:px-7">
                {f.body}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

const Wrap = ({ trad, children }: { trad: string | null; children: ReactNode }) =>
  trad ? (
    <div data-trad={trad} className="trad-landing">
      {children}
    </div>
  ) : (
    <div>{children}</div>
  );

const Paras = ({ text, className = "leading-relaxed text-ink" }: { text: string; className?: string }) => (
  <>
    {text
      .split(/\n\s*\n/)
      .filter((x) => x.trim())
      .map((p, i) => (
        <p key={i} className={className}>
          {p.trim()}
        </p>
      ))}
  </>
);

const linkRow = "block rounded-xl border border-line bg-panel px-3 py-2";

/* ---------------- People ---------------- */

/** The picture, or an initial card where there is no free one (or it fails to load). */
function Portrait({ p, tone }: { p: Person; tone: string }) {
  const [failed, setFailed] = useState(false);
  const box = "h-28 w-24 shrink-0 rounded-xl sm:h-32 sm:w-28";
  const pic =
    !p.image || failed ? (
      <span aria-hidden="true" className={`flex items-center justify-center font-serif text-4xl font-semibold ${box} ${tone}`}>
        {nameKey(p).charAt(0).toUpperCase()}
      </span>
    ) : (
      // eslint-disable-next-line @next/next/no-img-element -- a freely licensed picture served by Wikimedia Commons (or our own)
      <img
        src={p.image.thumbUrl}
        alt={p.image.ai ? (p.image.alt ?? p.name) : `${p.name}, ${p.image.artist}`}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${box} border border-line bg-panel object-cover object-top`}
      />
    );
  return (
    <figure className="w-24 shrink-0 space-y-1 sm:w-28">
      {pic}
      {p.image && !failed && p.image.ai && (
        <figcaption className="text-[11px] leading-snug text-faint">Illustration made with AI{p.bio?.kind === "person" ? ", not a portrait" : ""}</figcaption>
      )}
      {p.image && !failed && !p.image.ai && (
        <figcaption className="text-[11px] leading-snug text-faint">
          <a href={p.image.pageUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
            Image: {p.image.artist}, {p.image.license} via Wikimedia Commons ↗
          </a>
        </figcaption>
      )}
    </figure>
  );
}

function Mentions({ list, onNavigate }: { list: PersonMention[]; onNavigate: () => void }) {
  return (
    <ul className="space-y-2">
      {list.map((m) => (
        <li key={m.slug} className="rounded-xl border border-line bg-panel px-3 py-2">
          <Go href={`/articles/${m.slug}`} onNavigate={onNavigate}>
            {m.title}
          </Go>
          {m.depths.length > 0 && (
            <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
              <span>Named at:</span>
              {m.depths.map((d) => (
                <Go key={d} href={`/articles/${m.slug}?depth=${d}`} onNavigate={onNavigate} className="inline-flex min-h-8 items-center rounded-full border border-line px-2.5 text-ink hover:bg-raised">
                  {DEPTH_LABEL[d]}
                </Go>
              ))}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

function PersonBody({ p, onNavigate }: { p: Person; onNavigate: () => void }) {
  const trad = traditionId(p.bio?.tradition);
  const tone = KIND_TONE[p.bio?.kind ?? "none"] ?? KIND_TONE.none;
  const wiki = p.summary ? (
    <p className="text-xs text-faint">
      From{" "}
      <a href={p.summary.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
        {p.summary.source}: {p.summary.title} ↗
      </a>{" "}
      (CC BY-SA 4.0)
    </p>
  ) : null;
  const folds: Fold[] = [];
  if (p.bio || p.summary)
    folds.push({
      id: "about",
      title: "About",
      body: p.bio ? (
        <>
          <Paras text={p.bio.bio} className="font-serif text-[1.05rem] leading-relaxed text-ink" />
          <p className="text-xs text-faint">Our own bio, written for Verses Across.</p>
          {p.summary && (
            <details className="rounded-xl border border-line bg-panel p-3 text-sm">
              <summary className="cursor-pointer font-medium text-ink">From Wikipedia</summary>
              <p className="mt-2 leading-relaxed text-muted">{p.summary.text}</p>
              <div className="mt-2">{wiki}</div>
            </details>
          )}
        </>
      ) : (
        <>
          <p className="font-serif text-[1.05rem] leading-relaxed text-ink">{p.summary!.text}</p>
          {wiki}
        </>
      ),
    });
  if (p.works.length)
    folds.push({
      id: "works",
      title: "Read their works",
      count: p.works.length,
      body: (
        <ul className="grid gap-2 sm:grid-cols-2">
          {p.works.map((w) => (
            <li key={`${w.work}/${w.book}/${w.version ?? ""}`}>
              <Go
                href={readHref({ work: w.work, book: w.book, chapter: w.chapter }, w.version ? [w.version] : undefined)}
                onNavigate={onNavigate}
                className={`${linkRow} h-full hover:border-accent`}
              >
                <span className="font-medium text-ink">{w.title} →</span>
                {w.note && <span className="mt-0.5 block text-xs text-muted">{w.note}</span>}
              </Go>
            </li>
          ))}
        </ul>
      ),
    });
  if (p.mentions.length || p.review.length)
    folds.push({
      id: "articles",
      title: "In the articles",
      count: p.mentions.length + p.review.length,
      body: (
        <>
          {p.mentions.length > 0 && <Mentions list={p.mentions} onNavigate={onNavigate} />}
          {p.review.length > 0 && (
            <>
              <p className="text-xs font-semibold uppercase tracking-wide text-faint">In review (not public yet)</p>
              <Mentions list={p.review} onNavigate={onNavigate} />
            </>
          )}
        </>
      ),
    });
  return (
    <Wrap trad={trad}>
      <Header
        h={{
          trad,
          portrait: <Portrait p={p} tone={tone} />,
          name: p.name,
          also: p.aka.length ? `Also written: ${p.aka.join(", ")}` : undefined,
          chip: p.bio ? { text: KIND_LABEL[p.bio.kind], tone } : undefined,
          tradition: p.bio?.tradition || undefined,
          // the window's text has no en dashes: "c. 470-399 BCE", "4 BCE to 30 CE"
          era: datesLine(p.bio).replace(/ – /g, " to ").replace(/–/g, "-") || undefined,
          eraNote: eraDetail(p.bio) || undefined,
          oneLine: p.bio?.oneLine,
        }}
      />
      {folds.length ? <Folds folds={folds} uid={`p-${p.slug}`} /> : <p className="px-5 py-5 text-muted sm:px-7">No more on this profile yet.</p>}
      {p.summary && (
        <p className="px-5 py-3 text-sm sm:px-7">
          <a href={p.summary.url} target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2">
            {p.name} on {p.summary.source} ↗
          </a>
        </p>
      )}
    </Wrap>
  );
}

/* ---------------- Character profiles ---------------- */

/** The Bible's people wear the hue of the scripture they belong to: the Hebrew Bible's Judaism, the New Testament's
 * Christianity (the tradition pages' ids). */
const testamentTrad = (c: Character) => (c.testament === "ot" ? "judaism" : "christianity");

function CharacterBody({ c, target, onNavigate, onShow }: { c: Character; target: ProfileTarget; onNavigate: () => void; onShow: (t: ProfileTarget) => void }) {
  const verse = useVerseHref();
  const trad = testamentTrad(c);
  const era = ERAS.filter((e) => e.id === c.era)[0];
  const life = c.life ? LIVES.filter((l) => l.id === c.life)[0] : undefined;
  const m = MENTIONS[c.id];
  const islam = c.traditions.islam;
  const short = c.name.split(",")[0];

  const ref = (r: string) => {
    const p = parseRef(r);
    return (
      <Go href={verse("bible", p.book, p.chapter, p.to ? `${p.verse}-${p.to}` : String(p.verse))} onNavigate={onNavigate} className="whitespace-nowrap text-accent hover:underline">
        {refLabel(r)}
      </Go>
    );
  };
  const who = (s: string) =>
    CHAR_BY_ID[s] ? (
      <button
        key={s}
        type="button"
        onClick={() => onShow({ key: `character:${s}`, name: kinName(s), href: target.href.replace(/#c=[^#]*$/, `#c=${s}`), set: "character" })}
        className="inline-flex min-h-9 items-center rounded-full border border-line bg-panel px-3 text-sm text-accent hover:bg-raised"
      >
        {kinName(s)}
      </button>
    ) : (
      <span key={s} className="inline-flex min-h-9 items-center rounded-full border border-line bg-panel px-3 text-sm text-muted">
        {s}
      </span>
    );
  const kin: [string, string[] | undefined][] = [
    ["Parents", c.parents],
    [c.spouses && c.spouses.length > 1 ? "Spouses" : "Spouse", c.spouses],
    ["Children", c.children],
    ["Siblings", c.siblings],
  ];
  for (const [rel, who] of c.kin ?? []) kin.push([rel.charAt(0).toUpperCase() + rel.slice(1), [who]]);
  const family = kin.filter(([, l]) => l && l.length);

  const folds: Fold[] = [];
  folds.push({
    id: "about",
    title: "About",
    body: (
      <>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-faint">The name</p>
          <p className="text-ink">{c.meaning}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-faint">When</p>
          <p className="text-ink">
            {era.name} <span className="text-muted">({era.note})</span>
          </p>
          {life && <p className="text-sm text-muted">{life.when}.</p>}
        </div>
        {(family.length > 0 || c.familyNote) && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-faint">Family</p>
            {family.map(([label, list]) => (
              <div key={label + list!.join()} className="flex flex-wrap items-center gap-2">
                <span className="w-20 shrink-0 text-sm text-muted">{label}</span>
                {list!.map(who)}
              </div>
            ))}
            {c.familyNote && <p className="text-sm text-muted">{c.familyNote}</p>}
          </div>
        )}
        {c.history && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-faint">Historical sources</p>
            <p className="text-muted">{c.history}</p>
          </div>
        )}
        {c.note && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-faint">Worth knowing</p>
            <p className="text-muted">{c.note}</p>
          </div>
        )}
      </>
    ),
  });
  if (c.events.length || m || c.traits?.length)
    folds.push({
      id: "texts",
      title: "In the texts",
      count: c.events.length + (c.traits?.length ?? 0),
      body: (
        <>
          {m && (
            <p className="text-sm text-muted">
              {m.approx ? "About " : ""}
              {m.n} KJV {m.n === 1 ? "verse names" : "verses name"} {short}. First: {ref(m.first)}. Last: {ref(m.last)}.
              {m.note ? ` ${m.note}` : ""}
            </p>
          )}
          {c.events.length > 0 && (
            <ol className="space-y-2">
              {c.events.map(([t, r]) => (
                <li key={r + t} className="rounded-xl border border-line bg-panel px-3 py-2">
                  <span className="text-ink">{t}</span> <span className="text-sm">· {ref(r)}</span>
                </li>
              ))}
            </ol>
          )}
          {c.traits && c.traits.length > 0 && (
            <>
              <p className="pt-1 text-xs font-semibold uppercase tracking-wide text-faint">Shown in the text</p>
              <ul className="space-y-1.5">
                {c.traits.map(([t, r]) => (
                  <li key={r + t} className="text-ink">
                    {t} <span className="text-sm">· {ref(r)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      ),
    });
  if (c.traditions.jewish || c.traditions.christian || islam)
    folds.push({
      id: "traditions",
      title: "How traditions remember them",
      body: (
        <dl className="space-y-3">
          {c.traditions.jewish && (
            <div>
              <dt className="text-sm font-semibold text-ink">Jewish tradition</dt>
              <dd className="text-muted">{c.traditions.jewish}</dd>
            </div>
          )}
          {c.traditions.christian && (
            <div>
              <dt className="text-sm font-semibold text-ink">Christian tradition</dt>
              <dd className="text-muted">{c.traditions.christian}</dd>
            </div>
          )}
          {islam && (
            <div>
              <dt className="text-sm font-semibold text-ink">
                Islamic tradition{islam.name ? `: ${islam.name}` : ""}
                {islam.named ? <span className="font-normal text-muted"> (named in the Quran)</span> : null}
              </dt>
              <dd className="text-muted">
                {islam.note}
                {islam.quran?.length ? (
                  <>
                    {" "}
                    Read:{" "}
                    {islam.quran.map((q, i) => {
                      const [s, v] = q.split(":");
                      return (
                        <span key={q}>
                          {i ? ", " : ""}
                          <Go href={verse("quran", "quran", Number(s), v)} onNavigate={onNavigate} className="whitespace-nowrap text-accent hover:underline">
                            Quran {q}
                          </Go>
                        </span>
                      );
                    })}
                    .
                  </>
                ) : null}
              </dd>
            </div>
          )}
        </dl>
      ),
    });
  if (c.places?.length)
    folds.push({
      id: "places",
      title: "Places",
      count: c.places.length,
      body: (
        <>
          <div className="flex flex-wrap gap-2">
            {c.places.map(([label, id]) => (
              <Go key={id + label} href={`/time-and-place#place=${id.split("/")[0]}`} onNavigate={onNavigate} className="inline-flex min-h-9 items-center rounded-full border border-line bg-panel px-3 text-sm text-accent hover:bg-raised">
                ⌖ {label}
              </Go>
            ))}
          </div>
          <p className="text-xs text-faint">Each opens the place page on Time and place.</p>
        </>
      ),
    });
  if (c.related?.length)
    folds.push({
      id: "related",
      title: "Related",
      count: c.related.length,
      body: (
        <div className="flex flex-wrap gap-2">
          {c.related.map(who)}
        </div>
      ),
    });

  return (
    <Wrap trad={trad}>
      <Header
        h={{
          trad,
          portrait: (
            <span aria-hidden="true" className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 bg-paper font-serif text-4xl font-semibold text-ink" style={{ borderColor: "var(--tc, var(--accent))" }}>
              {c.name.charAt(0)}
            </span>
          ),
          name: c.name,
          also: c.also ? `Also: ${c.also}` : undefined,
          chip: { text: c.roles.map((r) => ROLE_NAME[r]).join(" · "), tone: "bg-panel text-ink border border-line" },
          tradition: c.testament === "ot" ? "Hebrew Bible (Old Testament)" : "New Testament",
          era: era.name,
          eraNote: islam?.name ? `In Islam: ${islam.name}` : undefined,
          oneLine: c.summary,
        }}
      />
      <Folds folds={folds} uid={`c-${c.id}`} />
    </Wrap>
  );
}

export function ProfileBody({ target, onNavigate, onShow }: ProfileBodyProps) {
  const id = target.key.slice(target.key.indexOf(":") + 1);
  if (target.set === "person") {
    const p = PEOPLE.find((x) => x.slug === id);
    if (p) return <PersonBody p={p} onNavigate={onNavigate} />;
  } else {
    const c = CHAR_BY_ID[id];
    if (c) return <CharacterBody c={c} target={target} onNavigate={onNavigate} onShow={onShow} />;
  }
  return (
    <div className="px-5 py-6">
      <p className="font-serif text-2xl font-semibold text-ink">{target.name}</p>
      <p className="mt-2 text-muted">This profile isn&rsquo;t here yet. The full profile may have it.</p>
    </div>
  );
}

"use client";
/**
 * Issued badges on the page (src/lib/issued-badges.ts): the small mark next to a name (⟨Steward⟩), what a mark means
 * when tapped, and the /badge page that opens a badge link (the token and its holder key are in the address's
 * fragment, never sent to a server), checks it and offers to keep it on this device. In a group, a mark shows only when
 * the team's signature AND the holder's proof for that member verify.
 */
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Modal } from "./modal";
import { checkLink, groupBadges, issuedOn, keepBadge, keptVerified, savedBadges, tokenId, BADGES_EVENT, type BadgeDef, type Kept, type Verified } from "@/lib/issued-badges";

/** The short mark, e.g. ⟨Steward⟩, as a solid chip that reads in both themes. */
export function BadgeChip({ def, big = false }: { def: BadgeDef; big?: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full font-semibold ${big ? "px-4 py-1.5 text-lg" : "px-1.5 text-[10px] leading-4"}`}
      style={{ background: def.bg, color: def.ink }}
    >
      <span aria-hidden>{def.icon}</span>⟨{def.mark}⟩
    </span>
  );
}

/* ---------------- the gilded medal (inline SVG artwork) ---------------- */

/** Each kind's emblem, drawn as paths (not a font glyph, so it looks the same in every browser), centred on 0,0 and
 * about 30 units across. */
function Emblem({ id }: { id: string }) {
  switch (id) {
    case "founder": // ◆ a cut gem
      return (
        <>
          <path d="M0 -15 L12 0 L0 15 L-12 0 Z" />
          <path d="M0 -15 L12 0 L0 0 Z M0 0 L-12 0 L0 15 Z" fill="#000000" fillOpacity={0.18} stroke="none" />
          <path d="M0 -15 L-12 0 L0 0 Z" fill="#ffffff" fillOpacity={0.22} stroke="none" />
        </>
      );
    case "moderator": // ⚑ a flag on a pole
      return (
        <>
          <rect x={-10} y={-15} width={3} height={30} rx={1.5} />
          <path d="M-7 -13.5 C-2 -16 3 -10.5 11 -13 L11 1 C3 3.5 -2 -2 -7 0.5 Z" />
        </>
      );
    case "partner": // ❖ four diamonds
      return (
        <>
          {[0, 90, 180, 270].map((r) => (
            <path key={r} d="M0 -15.5 L6.2 -8.7 L0 -1.9 L-6.2 -8.7 Z" transform={`rotate(${r})`} />
          ))}
        </>
      );
    case "tester": // ◎ a target
      return (
        <>
          <path fillRule="evenodd" d="M0 -14 A14 14 0 1 1 0 14 A14 14 0 1 1 0 -14 Z M0 -10.2 A10.2 10.2 0 1 0 0 10.2 A10.2 10.2 0 1 0 0 -10.2 Z" />
          <circle r={5.6} />
        </>
      );
    case "publisher": // ✒ a quill
      return (
        <>
          <path d="M-11 15 L-8.6 9.6 C-7 0 1 -10 13 -15.5 C11 -5.5 4.4 3.4 -5.6 8.6 Z" />
          <path d="M-8.6 11.6 L11.4 -14 L-6.4 10.2 Z" fill="#000000" fillOpacity={0.3} stroke="none" />
          <path d="M-4 1.5 L-0.6 -0.6 M-1 -3.8 L2.6 -5.4 M2.4 -8.8 L5.8 -9.8" fill="none" stroke="#000000" strokeOpacity={0.25} strokeWidth={0.9} />
        </>
      );
    default: // ✦ (steward, and kinds this app doesn't know yet) a four-point star
      return <path d="M0 -16 C1.6 -4.4 4.4 -1.6 16 0 C4.4 1.6 1.6 4.4 0 16 C-1.6 4.4 -4.4 1.6 -16 0 C-4.4 -1.6 -1.6 -4.4 0 -16 Z" />;
  }
}

/**
 * A badge as a gilded medal: a gold rim with a coined edge, the badge's own colour as the field, its emblem in the
 * middle and a ribbon with its name. Inline SVG, crisp at any size; the colours are the artwork's own, so it reads the
 * same in light and dark themes. Decorative: whatever holds it gives the name to screen readers.
 */
export function BadgeMedal({ def, size = 64 }: { def: BadgeDef; size?: number }) {
  // gradient ids must be unique on the page (React's ids can hold characters that don't belong in url(#…))
  const uid = `bm${useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
  const rim = `${uid}r`;
  const edge = `${uid}e`;
  const shine = `${uid}s`;
  const shade = `${uid}d`;
  const text = def.mark;
  const n = Array.from(text).length;
  // bold serif runs about 0.72 em a letter: sized to fit the band's ~68 units without leaning on textLength (which
  // some renderers ignore); textLength stays as a backstop for wide fonts
  const font = Math.min(13, 68 / (Math.max(1, n) * 0.72));
  const wide = n > 8;
  return (
    <svg width={size} height={Math.round((size * 88) / 96)} viewBox="0 0 96 88" aria-hidden focusable="false" className="block shrink-0">
      <defs>
        <linearGradient id={rim} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0" stopColor="#fff4c7" />
          <stop offset="0.22" stopColor="#f1c94f" />
          <stop offset="0.45" stopColor="#a87412" />
          <stop offset="0.62" stopColor="#e9bc45" />
          <stop offset="0.8" stopColor="#fbe7a1" />
          <stop offset="1" stopColor="#8a5c0c" />
        </linearGradient>
        <linearGradient id={edge} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#fff0b0" />
          <stop offset="0.5" stopColor="#9c6a10" />
          <stop offset="1" stopColor="#fff6d2" />
        </linearGradient>
        <radialGradient id={shine} cx="0.36" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.42} />
          <stop offset="0.45" stopColor="#ffffff" stopOpacity={0.06} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.3} />
        </radialGradient>
        <linearGradient id={shade} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.3} />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.25} />
        </linearGradient>
      </defs>
      {/* a soft shadow under the medal */}
      <ellipse cx={48} cy={64} rx={26} ry={5} fill="#000000" fillOpacity={0.18} />
      {/* the rim: gold, a coined edge, a dark inner line */}
      <circle cx={48} cy={33} r={31} fill={`url(#${rim})`} />
      <circle cx={48} cy={33} r={30.2} fill="none" stroke={`url(#${edge})`} strokeWidth={1.2} />
      <circle cx={48} cy={33} r={27.6} fill="none" stroke="#7a520c" strokeOpacity={0.55} strokeWidth={1.4} strokeDasharray="1.2 1.9" />
      <circle cx={48} cy={33} r={24.4} fill="#5e3f07" />
      {/* the field: the badge's own colour, lit from the top left */}
      <circle cx={48} cy={33} r={23.4} fill={def.bg} />
      <circle cx={48} cy={33} r={23.4} fill={`url(#${shine})`} />
      {/* the emblem, with a little depth */}
      <g transform="translate(48 34.2)" fill="#000000" fillOpacity={0.28}>
        <Emblem id={def.id} />
      </g>
      <g transform="translate(48 33)" fill={def.ink} stroke={`url(#${rim})`} strokeWidth={0.9} strokeLinejoin="round">
        <Emblem id={def.id} />
      </g>
      {/* a highlight across the top of the rim */}
      <path d="M24.5 22 A26 26 0 0 1 66 11.5" fill="none" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={1.6} strokeLinecap="round" />
      {/* the ribbon: tails behind, then the band with the name */}
      <path d="M4 63 H18 V81 H4 L9 72 Z M92 63 H78 V81 H92 L87 72 Z" fill={def.bg} />
      <path d="M4 63 H18 V81 H4 L9 72 Z M92 63 H78 V81 H92 L87 72 Z" fill="#000000" fillOpacity={0.32} />
      <path d="M18 77 L18 81 L13 77 Z M78 77 L78 81 L83 77 Z" fill="#000000" fillOpacity={0.45} />
      <rect x={12} y={58} width={72} height={19} rx={1.5} fill={def.bg} />
      <rect x={12} y={58} width={72} height={19} rx={1.5} fill={`url(#${shade})`} />
      <rect x={12} y={58} width={72} height={19} rx={1.5} fill="none" stroke={`url(#${rim})`} strokeWidth={1.3} />
      <text
        x={48}
        y={72}
        textAnchor="middle"
        fill={def.ink}
        fontSize={font}
        fontWeight={700}
        letterSpacing={0.3}
        className="font-serif"
        {...(wide ? { textLength: 70, lengthAdjust: "spacingAndGlyphs" } : {})}
      >
        {text}
      </text>
    </svg>
  );
}

/** The badges the team gave this reader, as gilded medals (Progress, after the level and rank). Only kept badges whose
 * signature checks out and that aren't revoked; nothing at all while checking or when there are none (most readers).
 * Tap one for what it is. */
export function KeptBadgeMedals() {
  const [list, setList] = useState<Verified[]>([]);
  const [open, setOpen] = useState<Verified | null>(null);
  useEffect(() => {
    let live = true;
    const load = () => {
      if (!savedBadges().length) {
        setList([]);
        return;
      }
      void keptVerified().then(
        (l) => live && setList(l),
        () => live && setList([]),
      );
    };
    load();
    window.addEventListener(BADGES_EVENT, load);
    return () => {
      live = false;
      window.removeEventListener(BADGES_EVENT, load);
    };
  }, []);
  if (!list.length) return null;
  return (
    <>
      <ul aria-label="Badges given to you" className="flex flex-wrap gap-2">
        {list.map((b) => (
          <li key={b.id}>
            <button
              type="button"
              onClick={() => setOpen(b)}
              aria-label={`${b.def.label} badge, tap for details`}
              className="block rounded-lg p-1 hover:bg-panel focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <BadgeMedal def={b.def} size={72} />
            </button>
          </li>
        ))}
      </ul>
      <Modal open={!!open} onClose={() => setOpen(null)} variant="card" label="Badge">
        {open && (
          <div className="space-y-4 p-5">
            <BadgeDetails b={open} />
            <button type="button" onClick={() => setOpen(null)} className="min-h-11 w-full rounded-xl border border-line text-sm font-medium text-ink hover:bg-raised">
              Close
            </button>
          </div>
        )}
      </Modal>
    </>
  );
}

/** What a badge is and who gave it. */
export function BadgeDetails({ b }: { b: Verified }) {
  return (
    <div className="space-y-2">
      <BadgeMedal def={b.def} size={72} />
      <p className="text-ink">
        <span className="font-semibold">{b.def.label}</span>, issued to <span className="font-semibold">{b.n}</span> on {issuedOn(b.i)}.
      </p>
      <p className="text-sm text-muted">{b.def.description}</p>
      <p className="text-xs text-faint">Issued by the Verses Across team. Its signature checks out, so it can&apos;t have been made up or changed.</p>
    </div>
  );
}

/** The marks next to a member's name in a study group: only the ones that verify, with a proof from the badge's
 * holder for this group and this member id; tap one to see what it is. */
export function BadgeMarks({ list: raw, gid, mid, who, max = 3 }: { list: unknown; gid: string; mid: string; who: string; max?: number }) {
  const key = Array.isArray(raw) && raw.length ? `${gid}|${mid}|${JSON.stringify(raw.slice(0, 5))}` : "";
  const [got, setGot] = useState<{ key: string; list: Verified[] } | null>(null);
  const [open, setOpen] = useState<Verified | null>(null);
  useEffect(() => {
    if (!key) return;
    let live = true;
    void groupBadges(JSON.parse(key.slice(gid.length + mid.length + 2)), gid, mid).then((list) => live && setGot({ key, list }));
    return () => {
      live = false;
    };
  }, [key, gid, mid]);
  const list = got && got.key === key ? got.list : [];
  if (!list.length) return null;
  // At most `max` chips by a name, then "+N" (my brother, hub 9e229ae8: with many badges the name itself was squeezed out)
  const more = list.slice(max);
  return (
    <>
      {list.slice(0, max).map((b) => (
        <button key={b.id} type="button" onClick={() => setOpen(b)} aria-label={`${who}: ${b.def.label} badge. What is this?`} className="shrink-0 rounded-full">
          <BadgeChip def={b.def} />
        </button>
      ))}
      {more.length > 0 && (
        <button
          type="button"
          onClick={() => setOpen(more[0])}
          title={more.map((b) => b.def.label).join(", ")}
          aria-label={`${who}: ${more.length} more ${more.length === 1 ? "badge" : "badges"}: ${more.map((b) => b.def.label).join(", ")}`}
          className="shrink-0 rounded-full bg-raised px-1.5 text-[10px] font-semibold text-muted"
        >
          +{more.length}
        </button>
      )}
      <Modal open={!!open} onClose={() => setOpen(null)} variant="card" label="Badge">
        {open && (
          <div className="space-y-4 p-5">
            <BadgeDetails b={open} />
            <p className="text-xs text-faint">The name on a badge is the one it was issued to; it can differ from the name used in this group.</p>
            <button type="button" onClick={() => setOpen(null)} className="min-h-11 w-full rounded-xl border border-line text-sm font-medium text-ink hover:bg-raised">
              Close
            </button>
          </div>
        )}
      </Modal>
    </>
  );
}

/* ---------------- the /badge page ---------------- */

/** The address's fragment (decoded, trimmed), then taken out of the address bar. Empty when there is none. */
function takeHash(): string {
  if (window.location.hash.length <= 1) return "";
  let f = window.location.hash.slice(1);
  try {
    f = decodeURIComponent(f);
  } catch {
    /* a broken escape: checked as it is, and refused */
  }
  try {
    window.history.replaceState(null, "", window.location.pathname);
  } catch {
    /* fine */
  }
  return f.trim();
}

type LinkState = { ok: true; badge: Verified; kept: Kept } | { ok: false; why: "unset" | "invalid" | "revoked" };

export function BadgeView() {
  const [state, setState] = useState<LinkState | "none" | null>(null);
  const [kept, setKept] = useState(false);
  /** The link being shown: only in memory (gone after Keep, or when the page closes). */
  const link = useRef<string | null>(null);
  /** Bumped when another badge link is opened in this tab. */
  const [round, setRound] = useState(0);
  useEffect(() => {
    const on = () => {
      if (window.location.hash.length <= 1) return;
      link.current = takeHash();
      setRound((n) => n + 1);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  useEffect(() => {
    if (window.location.hash.length > 1) link.current = takeHash();
    const f = link.current ?? "";
    if (!f) {
      setState((s) => (s === null ? "none" : s));
      return;
    }
    setState(null);
    setKept(false);
    let live = true;
    void checkLink(f).then((check) => {
      if (!live) return;
      setState(check);
      if (check.ok) setKept(savedBadges().some((x) => x.t === check.kept.t));
    });
    return () => {
      live = false;
    };
  }, [round]);
  useEffect(() => {
    const on = () => setKept(state !== null && state !== "none" && state.ok && savedBadges().some((x) => tokenId(x.t) === state.badge.id));
    window.addEventListener(BADGES_EVENT, on);
    return () => window.removeEventListener(BADGES_EVENT, on);
  }, [state]);

  const keep = () => {
    if (!state || state === "none" || !state.ok || !state.kept.k) return;
    keepBadge(state.kept);
    setKept(true);
    // the holder key now lives only in the kept badges: drop this page's copy
    link.current = null;
    setState({ ...state, kept: { t: state.kept.t, k: "" } });
  };

  return (
    <main className="h-app overflow-y-auto bg-paper">
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Verses Across</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">A badge</h1>
        </header>
        {state === null ? (
          <p role="status" className="text-sm text-muted">
            Checking the badge…
          </p>
        ) : state === "none" ? (
          <p className="text-muted">There&apos;s no badge in this link. A badge link comes from the Verses Across team.</p>
        ) : !state.ok ? (
          <p className="rounded-2xl border border-line bg-panel p-5 text-ink">
            {state.why === "revoked"
              ? "This badge has been withdrawn by the Verses Across team, so it isn't shown any more."
              : state.why === "unset"
                ? "Badges aren't switched on here yet. Try this link again later."
                : "This link is broken or incomplete. Ask the person who sent it for a fresh one."}
          </p>
        ) : (
          <section className="space-y-4 rounded-2xl border border-line bg-panel p-6 text-center">
            <div className="flex justify-center">
              <BadgeMedal def={state.badge.def} size={112} />
            </div>
            <h2 className="font-serif text-2xl font-semibold text-ink">
              {state.badge.def.label}, issued to {state.badge.n} on {issuedOn(state.badge.i)}
            </h2>
            <div className="flex justify-center">
              <span className="inline-flex">
                <BadgeChip def={state.badge.def} big />
              </span>
            </div>
            <p className="text-muted">{state.badge.def.description}</p>
            <p className="text-xs text-faint">Issued by the Verses Across team. Its signature checks out, so it can&apos;t have been made up or changed.</p>
            {kept ? (
              <p className="text-sm font-medium text-accent">Kept on this device. It shows next to your name in your study groups.</p>
            ) : (
              <button type="button" onClick={keep} className="min-h-11 rounded-xl bg-accent px-5 text-sm font-semibold text-accent-ink">
                Keep this badge
              </button>
            )}
            <p className="text-xs text-faint">The badge is kept on this device. It shows to the people in your study groups, and goes to your other devices if you use a sync code.</p>
          </section>
        )}
        <p className="text-xs text-faint">
          <Link href="/" className="text-accent hover:underline">
            Verses Across
          </Link>
        </p>
      </div>
    </main>
  );
}

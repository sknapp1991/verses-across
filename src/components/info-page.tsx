"use client";
/**
 * The info pages' shared look: How the Bible came to be (/bible-history), Why Bibles differ (/differences) and About
 * (/about), given the facelift Articles, the Study lab and Themes had (my brother, hub 9a91230c: "Give the 'how the bible
 * came to be', 'why bibles differ', and 'about verses across' a facelift like we did for articles/studylab/themes").
 * The north star is the Study lab landing (study-lab-landing.tsx); the CSS is the "Info pages facelift" block at the end
 * of globals.css (prefix ip-).
 *
 *   InfoPage     the page: the slim top bar (Home / Previous page, Share, Colours), a soft colour wash that carries on
 *                down the whole page, the hero, then the section rail (sticky on a computer, a chip row on a phone:
 *                the Study lab's shared SectionNav, lighting the chosen section and fading) beside the sections
 *   InfoHero     the top: kicker, title and words on the left, a picture or fact cards on the right (under them on a phone)
 *   InfoSection  a section with a coloured head (its number in a ring of its colour, a fine rule, a small painting where
 *                one fits) and a soft band of its colour fading down; it folds away as before (Fold, page-chrome.tsx)
 *   Fact         a fact card: a big number or word, a line under it; a link to its section lights that section
 *   JumpLink     a link to a part of the page: scrolls there, moves focus there, lights it briefly (still with reduced motion)
 *   ScrollRow    a row that scrolls sideways on a phone (the timeline, the three Bibles), reachable by keyboard only
 *                while it actually scrolls
 *
 * Everything is drawn on the server; nothing depends on this device until after hydration (no mismatch).
 * Safari 15.6: no :has, no color-mix, no Array.at; masks carry their -webkit- twin.
 */
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { BarPopup, SlimTopBar } from "./article-top-bar";
import { BarShareButton } from "./bar-share-button";
import { ColoursControl } from "./controls";
import { PaletteIcon } from "./icons";
import { PageChrome } from "./page-chrome";
import { SectionNav, type ShellSection } from "./lab/tool-shell";
import { hueVars, type HueName } from "@/lib/info-pages";

/** The slim bar: ⌂ Home / ← Previous page on the left; Share first, then Colours (as on Articles, the lab and Themes). */
export function InfoTopBar({ fallback }: { fallback: string }) {
  return (
    <SlimTopBar fallback={fallback}>
      <BarShareButton />
      <BarPopup id="info-colours" label="Colours" title="Colours: the site's looks" wide icon={<PaletteIcon width={20} height={20} />}>
        {() => <ColoursControl />}
      </BarPopup>
    </SlimTopBar>
  );
}

/**
 * The page. `wash` picks the page's colours (globals.css .ip-wash-<name>). `railOnPhone`: false where the hero's fact
 * cards already lead to the sections on a phone (Why Bibles differ), so the phone gets one way, not two.
 */
export function InfoPage({
  fallback,
  wash,
  sections,
  railOnPhone = true,
  hero,
  children,
  after,
  quiet = false,
}: {
  fallback: string;
  wash: "history" | "differences" | "about";
  sections: ShellSection[];
  railOnPhone?: boolean;
  hero: ReactNode;
  children: ReactNode;
  /** Full width under the columns (a closing note). */
  after?: ReactNode;
  /** A calmer page (About; my brother, hub 9a91230c: "keep the about toned down though"): a fainter wash at the top only, no trail down the page. */
  quiet?: boolean;
}) {
  // arriving at a part of the page (/differences#mat-17-21 from the reader's "Not in every Bible" mark): light it, as a
  // jump from the page does (after hydration; the browser has already scrolled there)
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const t = window.setTimeout(() => {
      if (document.getElementById(id)) jumpTo(id);
    }, 250);
    return () => window.clearTimeout(t);
  }, []);
  return (
    // (--tool-top / --tool-room: where the rail sticks under the 53px bar, and the height left for it; tool-shell.tsx)
    <main className="h-app overflow-y-auto overflow-x-hidden bg-paper text-muted [--tool-room:calc(100vh-var(--tool-top)-1rem)] [--tool-top:calc(3.3125rem+0.75rem)]">
      <InfoTopBar fallback={fallback} />
      <PageChrome fallback={fallback} />
      <div className="relative">
        {/* a soft wash of the page's colours behind the top, and a softer trail of them the whole way down (decoration) */}
        {!quiet && <span aria-hidden className={`ip-trail ip-trail-${wash} pointer-events-none absolute inset-0`} />}
        <span aria-hidden className={`ip-wash ip-wash-${wash} ${quiet ? "ip-wash-quiet h-[28rem]" : "h-[40rem]"} pointer-events-none absolute inset-x-0 top-0`} />
        <div className="relative mx-auto max-w-[76rem] px-4 pb-16 leading-relaxed md:px-8">
          {hero}
          <div className="mt-6 md:mt-8 lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-12">
            {/* (the rail's own box stretches the grid row, so the rail inside can stick all the way down) */}
            <div className={railOnPhone ? "" : "hidden lg:block"}>
              <SectionNav sections={sections} flash wrap />
            </div>
            <div className="min-w-0 space-y-10 md:space-y-12">{children}</div>
          </div>
          {after && <div className="mt-12 lg:ml-[15rem]">{after}</div>}
        </div>
      </div>
    </main>
  );
}

/** The top: words on the left, `aside` (a picture, fact cards) on the right from 1024px, under the words below that. */
export function InfoHero({ kicker, title, children, aside, asideFirstOnPhone = false, quiet = false }: { kicker: string; title: ReactNode; children?: ReactNode; aside?: ReactNode; asideFirstOnPhone?: boolean; /** a smaller title (About) */ quiet?: boolean }) {
  return (
    <header className="grid grid-cols-1 gap-6 pt-6 md:pt-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center lg:gap-12">
      <div className={`min-w-0 ${asideFirstOnPhone ? "order-2 lg:order-1" : ""}`}>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">{kicker}</p>
        <h1 className={`mt-1 font-serif font-semibold leading-tight text-ink ${quiet ? "text-3xl md:text-4xl" : "text-4xl md:text-5xl"}`}>{title}</h1>
        <div className="mt-3 space-y-3 md:text-lg">{children}</div>
      </div>
      {aside && <div className={`min-w-0 ${asideFirstOnPhone ? "order-1 lg:order-2" : ""}`}>{aside}</div>}
    </header>
  );
}

/** A painting beside the hero's words (existing art only): a rounded window, ringed faintly, its edges fading. Lazy: hidden on a phone (display: none), so a phone never downloads it. */
export function HeroPainting({ src, width, height, hue, className = "" }: { src: string; width: number; height: number; hue: HueName; className?: string }) {
  return (
    <span aria-hidden className={`ip-paint lab-clip relative block overflow-hidden rounded-3xl bg-raised ${className}`} style={hueVars(hue)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- our own painting, already a small webp at its one size */}
      <img src={src} alt="" width={width} height={height} loading="lazy" decoding="async" className="ip-paint-img absolute inset-0 h-full w-full object-cover" />
    </span>
  );
}

/** A plain section's light after a jump: the palette's own accent. */
const ACCENT = { "--g": "var(--accent)", "--g-soft": "var(--accent-soft)" } as CSSProperties;

let flashTimer = 0;
/** Every light off (this page's jumps and the rail's), so a quick second jump leaves only one lit. */
function unlight() {
  const lit = document.querySelectorAll("[data-flash][data-ip-flash], [data-flash][data-rail-flash]");
  for (let i = 0; i < lit.length; i++) lit[i].removeAttribute("data-flash");
}
/**
 * Go to a part of the page: unfold it if it's folded, scroll it in (at once with reduced motion), move focus there and
 * light it in its colour (.lab-flash), fading out. Returns false when there's no such part (the plain link then works).
 */
export function jumpTo(id: string): boolean {
  const el = document.getElementById(id);
  if (!el) return false;
  const fold = el.closest("[data-fold]");
  if (fold && fold.getAttribute("data-open") !== "1") fold.dispatchEvent(new CustomEvent("va-unfold"));
  const still = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // (after an unfold has drawn)
  window.requestAnimationFrame(() => {
    el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
    el.focus({ preventScroll: true });
  });
  if (history.replaceState) history.replaceState(history.state, "", `#${id}`);
  window.clearTimeout(flashTimer);
  unlight();
  el.classList.add("lab-flash");
  el.setAttribute("data-ip-flash", "");
  void el.offsetWidth;
  el.setAttribute("data-flash", "");
  flashTimer = window.setTimeout(unlight, 1600);
  return true;
}

/** A link to a part of this page that lights it (jumpTo); a plain #anchor without script. */
export function JumpLink({ to, className, style, children, hidden = false, label }: { to: string; className?: string; style?: CSSProperties; children: ReactNode; /** a mouse shortcut beside a real link (kept out of Tab and screen readers) */ hidden?: boolean; label?: string }) {
  return (
    <a
      href={`#${to}`}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        if (jumpTo(to)) e.preventDefault();
      }}
      tabIndex={hidden ? -1 : undefined}
      aria-hidden={hidden || undefined}
      aria-label={label}
      className={className}
      style={style}
    >
      {children}
    </a>
  );
}

/** A fact card: a big number or word and a line under it, edged in its colour; with `to`, a link that lights that part. */
export function Fact({ to, hue, big, small, label }: { to?: string; hue: HueName; big: ReactNode; small: ReactNode; label?: string }) {
  const inner = (
    <>
      <span className="ip-fact-big">{big}</span>
      <span className="ip-fact-small">{small}</span>
      {to && (
        <span aria-hidden className="ip-fact-go">
          →
        </span>
      )}
    </>
  );
  return to ? (
    <JumpLink to={to} className="ip-fact" style={hueVars(hue)} label={label}>
      {inner}
    </JumpLink>
  ) : (
    <div className="ip-fact" style={hueVars(hue)}>
      {inner}
    </div>
  );
}

/**
 * A section with a coloured head and a soft band of its colour, folding away as the old Fold did (data-fold, data-open
 * and the va-unfold event that PageChrome sends when a #link points inside it). `num`: its number, shown in a ring (and
 * read out before the title); `art`: a small round painting at the end of the head (decoration).
 */
export function InfoSection({
  id,
  title,
  num,
  hue,
  art,
  wide = false,
  plain = false,
  children,
}: {
  id: string;
  title: string;
  num?: string;
  /** Its colour; left out with `plain`. */
  hue?: HueName;
  /** A neutral head (About, toned down): a grey dot and rule, no band; the light after a jump in the accent colour. */
  plain?: boolean;
  art?: string;
  /** Full width (a timeline, the Bibles side by side); otherwise a reading measure. */
  wide?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(true);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    const unfold = () => setOpen(true);
    el?.addEventListener("va-unfold", unfold);
    return () => el?.removeEventListener("va-unfold", unfold);
  }, []);
  return (
    <section
      ref={ref}
      id={id}
      tabIndex={-1}
      aria-labelledby={`${id}-title`}
      data-fold
      data-open={open ? "1" : "0"}
      className={`ip-sec ${plain ? "ip-sec-plain" : ""} lab-flash scroll-mt-20 outline-none`}
      style={plain || !hue ? ACCENT : hueVars(hue)}
    >
      <div className="ip-sec-head">
        {num ? (
          <span aria-hidden className="ip-num">
            {num}
          </span>
        ) : (
          <span aria-hidden className="ip-dot" />
        )}
        <h2 id={`${id}-title`} className="min-w-0 font-serif text-xl font-semibold leading-snug text-ink md:text-2xl">
          <button type="button" aria-expanded={open} aria-controls={`${id}-body`} onClick={() => setOpen((o) => !o)} className="ip-fold group/f">
            {num && <span className="sr-only">{num}. </span>}
            {title}
            <span aria-hidden className={`ip-chev ${open ? "ip-chev-open" : ""}`}>
              ▸
            </span>
          </button>
        </h2>
        <span aria-hidden className="ip-rule" />
        {art && (
          <span aria-hidden className="ip-lens">
            {/* eslint-disable-next-line @next/next/no-img-element -- our own small round painting */}
            <img src={art} alt="" width={192} height={192} loading="lazy" decoding="async" />
          </span>
        )}
      </div>
      <div id={`${id}-body`} hidden={!open} className={`ip-body ${wide ? "" : "ip-measure"} space-y-3`}>
        {children}
      </div>
    </section>
  );
}

/**
 * A row that scrolls sideways on a phone and lays out flat on a computer (by its CSS). It takes keyboard focus (and a
 * name) only while it actually scrolls, so a computer's Tab doesn't stop on it. Set in the browser after hydration,
 * straight on the element (no state: nothing to mismatch).
 */
export function ScrollRow({ as = "div", className, label, children }: { as?: "div" | "ol"; className?: string; label: string; children: ReactNode }) {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => {
      if (el.scrollWidth > el.clientWidth + 1) el.setAttribute("tabindex", "0");
      else el.removeAttribute("tabindex");
    };
    set();
    window.addEventListener("resize", set);
    return () => window.removeEventListener("resize", set);
  }, []);
  const props = { className: `${className ?? ""} overflow-x-auto`, "aria-label": label, "data-no-swipe": "" };
  return as === "ol" ? (
    <ol ref={(n) => void (ref.current = n)} {...props}>
      {children}
    </ol>
  ) : (
    <div ref={(n) => void (ref.current = n)} role="group" {...props}>
      {children}
    </div>
  );
}

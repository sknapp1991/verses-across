"use client";
/**
 * The article page's top row (my brother's ticket, Dec 3): "⌂ Home / ← Previous page / All articles" on the left;
 * on the right the page's own buttons (Listen, Share & PDF: `actions`), Aa (text size and line spacing), light/dark
 * and Colours. A slim bar that stays reachable: it slides away while reading down and comes back on any scroll up,
 * and at the top (article-ui.ts nextBarState). With reduced motion it shows and hides without sliding. Safe-area
 * insets keep it clear of a phone's notch and rounded corners.
 * Phones (under 640px): light/dark and Colours move into Aa (as on a Kindle), so the row fits a 360px screen.
 * Safari 15.6: position sticky, transforms, env() and max() only; no color-mix or backdrop blur (a solid bar).
 */
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { HomeAndBack } from "@/components/page-chrome";
import { ThemeToggle } from "@/components/theme-toggle";
import { ColoursControl } from "@/components/controls";
import { PaletteIcon } from "@/components/icons";
import { nextBarState, type BarState } from "@/lib/article-ui";
import { ARTICLE_LINES, ARTICLE_SIZES, type ArticleType } from "@/lib/article-reading";
import { setArticleType, useArticleType } from "@/lib/article-study";
import { useDismiss } from "@/lib/use-dismiss";

/** A round 44px button in the bar. */
export const BAR_BUTTON =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line shadow-sm outline-none hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent";

/** Tells the bar a pop-up of `id` opened or closed (the bar stays while one is open). */
export type Pin = (id: string, open: boolean) => void;
const PinContext = createContext<Pin>(() => {});

/**
 * A bar button with a small pop-up under it. The pop-up is placed against the bar's right-hand group (not the
 * button), so on a phone it never runs off the left edge. Closes on a tap outside or Escape (focus back on the button).
 */
export function BarPopup({
  id,
  label,
  title,
  icon,
  wide = false,
  children,
}: {
  id: string;
  label: string;
  title: string;
  icon: ReactNode;
  wide?: boolean;
  children: (close: () => void) => ReactNode;
}) {
  const pin = useContext(PinContext);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const set = useCallback(
    (v: boolean) => {
      setOpen(v);
      pin(id, v);
    },
    [pin, id],
  );
  const close = useCallback(() => set(false), [set]);
  useDismiss(open, close, wrap, button);
  return (
    <div ref={wrap}>
      <button
        ref={button}
        type="button"
        onClick={() => set(!open)}
        aria-expanded={open}
        aria-controls={id}
        aria-label={label}
        title={title}
        className={`${BAR_BUTTON} ${open ? "bg-accent-soft text-accent" : "bg-panel text-ink"}`}
      >
        {icon}
      </button>
      {open && (
        <div
          id={id}
          role="dialog"
          aria-label={label}
          className={`absolute right-0 top-full z-30 mt-2 max-h-[calc(var(--app-h,100dvh)-6rem)] ${wide ? "w-80" : "w-72"} max-w-[calc(100vw-1.5rem)] overflow-y-auto overscroll-contain rounded-xl border border-line bg-panel p-4 text-sm text-ink shadow-xl`}
        >
          {children(close)}
        </div>
      )}
    </div>
  );
}

/** A row of choices where one is on (aria-pressed buttons, 44px tall). */
function Choices<T extends string | number>({ label, value, options, onPick }: { label: string; value: T; options: { v: T; text: ReactNode; name: string }[]; onPick: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="space-y-1.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-faint">{label}</p>
      <div className="flex overflow-hidden rounded-lg border border-line">
        {options.map((o) => (
          <button
            key={String(o.v)}
            type="button"
            aria-pressed={o.v === value}
            aria-label={o.name}
            title={o.name}
            onClick={() => onPick(o.v)}
            className={`flex min-h-11 flex-1 items-center justify-center border-l border-line first:border-l-0 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${
              o.v === value ? "bg-ink text-paper" : "bg-paper text-ink hover:bg-raised"
            }`}
          >
            {o.text}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Aa: the article's text size and line spacing (this device), and on phones light/dark and Colours too. */
function TypeButton() {
  const t = useArticleType();
  const set = (patch: Partial<ArticleType>) => setArticleType({ ...t, ...patch });
  return (
    <BarPopup id="article-type" label="Text size and spacing" title="Aa: text size and line spacing" icon={<span aria-hidden className="font-serif text-base leading-none">Aa</span>}>
      {() => (
        <div className="space-y-4">
          <Choices
            label="Text size"
            value={t.size}
            onPick={(size) => set({ size })}
            options={ARTICLE_SIZES.map((s) => ({
              v: s.id,
              name: s.label,
              text: (
                <span aria-hidden className="font-serif leading-none" style={{ fontSize: `${0.8 + s.id * 0.18}rem` }}>
                  A
                </span>
              ),
            }))}
          />
          <Choices
            label="Line spacing"
            value={t.line}
            onPick={(line) => set({ line })}
            options={(Object.keys(ARTICLE_LINES) as ArticleType["line"][]).map((k) => ({ v: k, name: ARTICLE_LINES[k].label, text: ARTICLE_LINES[k].label }))}
          />
          <p className="text-xs text-muted">For the article&rsquo;s text, kept on this device.</p>
          {/* phones: the bar has no room for these two, so they live here */}
          <div className="space-y-3 border-t border-line pt-3 sm:hidden">
            <div className="flex items-center justify-between gap-2">
              <span>Light or dark</span>
              <ThemeToggle inline />
            </div>
            <ColoursControl />
          </div>
        </div>
      )}
    </BarPopup>
  );
}

export function ArticleTopBar({
  scroller,
  fallback,
  actions,
}: {
  scroller: RefObject<HTMLElement | null>;
  fallback: string;
  /** The page's own buttons, before Aa (a BarPopup among them keeps the bar while it is open). */
  actions?: ReactNode;
}) {
  return (
    <SlimTopBar scroller={scroller} fallback={fallback} allHref="/articles" allLabel="All articles" hideAllOnPhone>
      {actions}
      <TypeButton />
      <span className="hidden sm:contents">
        <ThemeToggle inline />
        <BarPopup id="article-colours" label="Colours" title="Colours: the site's looks" wide icon={<PaletteIcon width={20} height={20} />}>
          {() => <ColoursControl />}
        </BarPopup>
      </span>
    </SlimTopBar>
  );
}

/** The nearest ancestor that scrolls (overflow-y auto or scroll), or null for the page itself. */
function scrollParent(el: HTMLElement | null): HTMLElement | null {
  for (let p = el?.parentElement ?? null; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if (o === "auto" || o === "scroll") return p;
  }
  return null;
}

/**
 * The slim sticky bar itself, shared by the articles (ArticleTopBar) and the Study lab (lab-top-bar.tsx): ⌂ Home /
 * ← Previous page / an "all" link on the left (the all link hides under 480px), `children` on the right. Without
 * `scroller` it follows the nearest scrolling ancestor (a page's own <main>); put it first inside that element.
 */
export function SlimTopBar({
  scroller,
  fallback,
  allHref,
  allLabel,
  hideAllOnPhone = false,
  children,
}: {
  scroller?: RefObject<HTMLElement | null>;
  fallback: string;
  allHref?: string;
  allLabel?: string;
  /** Articles only: "All articles" tucks away under 480px (Previous page goes there anyway). The lab keeps "All tools". */
  hideAllOnPhone?: boolean;
  /** The right-hand group (a BarPopup among them keeps the bar while it is open). */
  children?: ReactNode;
}) {
  const [hidden, setHidden] = useState(false);
  const state = useRef<BarState>({ hidden: false, lastY: 0 });
  const pinned = useRef(new Set<string>()); // the pop-ups open now: the bar stays
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    /** A keyboard user is on one of its controls: the bar stays (:focus-visible is Safari 15.4+; older: no hold). */
    const holdsFocus = () => {
      try {
        return !!bar.current?.querySelector(":focus-visible");
      } catch {
        return false;
      }
    };
    const el = scroller ? scroller.current : scrollParent(bar.current);
    if (!el) return;
    const onScroll = () => {
      const next = nextBarState(state.current, el.scrollTop, el.scrollHeight - el.clientHeight);
      state.current = next;
      setHidden(next.hidden && !pinned.current.size && !holdsFocus()); // (React skips the render when it did not change)
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [scroller]);
  const show = () => {
    state.current = { ...state.current, hidden: false };
    setHidden(false);
  };
  const pin = useCallback<Pin>((id, open) => {
    if (open) pinned.current.add(id);
    else pinned.current.delete(id);
    if (open) setHidden(false);
  }, []);
  return (
    <div
      // a keyboard user tabbing into the hidden bar brings it back
      ref={bar}
      onFocusCapture={show}
      className={`sticky top-0 z-30 border-b border-line bg-paper pt-[env(safe-area-inset-top)] transition-transform duration-200 ease-out motion-reduce:transition-none print:hidden ${
        hidden ? "-translate-y-full" : ""
      }`}
    >
      <div className="mx-auto flex min-h-[calc(var(--bar-h,3.3125rem)-1px)] max-w-[120rem] items-center justify-between gap-2 py-1 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] md:pl-8">
        {/* (taller tap targets for the text links, without changing HomeAndBack elsewhere) */}
        <div className="min-w-0 [&_a]:inline-block [&_a]:py-2.5 [&_button]:py-2.5">
          <HomeAndBack fallback={fallback}>
            {allHref && (
              <Link href={allHref} className={`underline underline-offset-2 hover:text-ink ${hideAllOnPhone ? "max-[479px]:hidden!" : ""}`}>
                {allLabel}
              </Link>
            )}
          </HomeAndBack>
        </div>
        {/* (relative: the pop-ups line up with this group's right edge) */}
        <div className="relative flex shrink-0 items-center gap-1.5 sm:gap-2">
          <PinContext.Provider value={pin}>{children}</PinContext.Provider>
        </div>
      </div>
    </div>
  );
}

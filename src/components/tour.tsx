"use client";
/**
 * The guided tour: a short swipeable deck of cards showing what the app can do. In Advanced it opens by itself
 * once, for someone visiting for the first time (never for returning readers; never in Simple, which has its own
 * three cards from Home's "Take a 30-second tour" link), and can be replayed from Settings (About & help), Display
 * options, Home and the menu's footer. Skip closes it; with "Don't show this again" (on by
 * default) it never opens by itself again, without it a first-time visitor sees it once more next visit.
 * Keyboard: ← →, Esc; focus stays on Next. Swipe on touch screens. Respects reduced motion.
 * Replaces the old one-time "Quick tips" card (first-tips.tsx), which it marks as seen.
 */
import { SITE_NAME } from "@/lib/site";
import { SITE_SIDE } from "@/lib/site";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { openAi, useAiChat } from "@/lib/ai-chat";
import { usePrivate } from "@/lib/privacy";
import { getUi, openPanel, openSettings } from "@/lib/ui-store";
import { openDownloads } from "./downloads-dialog";
import { BookIcon, ColumnsIcon, GearIcon, HeadphonesIcon, LanguagesIcon, LibraryIcon, SparkIcon, StarIcon, TrophyIcon } from "./icons";
import { Modal } from "./modal";
import { openSyncDialog } from "./sync-dialog";
import { updateSettings, useMediaQuery, useSettings, WIDE_QUERY } from "@/lib/settings";
import { toast } from "@/lib/ui-store";
import { isSimple, useMode } from "@/lib/mode";
import { FRONT_DOOR_KEY, doorVisit, tourMayAutoOpen } from "@/lib/front-door";

const SunIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);

const KEY = "va-tour:v1"; // "done" = don't open by itself again
const TIPS = "gs:tips:v1"; // the old Quick tips card: shown once, so the tour counts as it

let open = false;
const subs = new Set<() => void>();
const setOpen = (v: boolean) => {
  open = v;
  subs.forEach((l) => l());
};
export const openTour = () => setOpen(true);
const useOpen = () =>
  useSyncExternalStore(
    (l) => {
      subs.add(l);
      return () => subs.delete(l);
    },
    () => open,
    () => false,
  );

const get = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return "1"; // storage blocked: behave as a returning reader (never pop up)
  }
};
const put = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* private mode */
  }
};

/**
 * Where things are differs by screen: a computer (the desk layout), a phone with the bottom tabs (bottom-tabs.tsx: no ☰
 * or house in the top bar), or a phone without them. A step's "Where" line says what that reader has in front of them.
 */
type Device = "desk" | "tabs" | "phone";
type Where = string | ((d: Device) => string);
const on = (desk: string, tabs: string, phone: string) => (d: Device) => (d === "desk" ? desk : d === "tabs" ? tabs : phone);
const SETTINGS_AT = on("Settings, in the menu on the left (or ☰ at the top)", "More in the bar at the bottom, then Settings", "The menu ☰ at the top left, then Settings");

/**
 * `advanced`: a step about something Simple mode hides (src/lib/mode.ts).
 * `simple`: Simple mode's own tour (three cards, phase 2, Dec 1); Advanced's tour skips these, and Simple shows only these.
 */
type Step = {
  icon: ReactNode;
  title: string;
  body: string;
  where: Where;
  tryIt?: { label: string; go?: () => void; href?: string };
  /** The card's title and text while the helper is on (a service set up, not Private mode). */
  withHelper?: { title: string; body: string; where: Where };
  advanced?: boolean;
  simple?: boolean;
};

const ALL_STEPS: Step[] = [
  // Simple mode's tour (phase 2, Dec 1): three short cards, opened only from Home's "Take a 30-second tour" link or
  // Settings (Simple never opens a tour by itself).
  {
    icon: <SunIcon />,
    title: "Here's your Today",
    simple: true,
    body:
      SITE_SIDE === "library"
        ? "Home opens with a big Continue reading button, today's step of your reading plan and this week's reading as dots. A quiet week is just empty dots."
        : "Home opens with today's verse, a big Continue reading button, today's step of your reading plan and this week's reading as dots. A quiet week is just empty dots.",
    where: on("Home: the logo at the top left.", "Home: More in the bar at the bottom, then Home.", "Home: the house at the top, or the first row in the menu ☰."),
  },
  {
    icon: <StarIcon />,
    title: SITE_SIDE === "library" ? "Tap a passage to save or share" : "Tap a verse to save or share",
    simple: true,
    body: SITE_SIDE === "library"
      ? "Tap any passage for its menu: highlight it, add a note, save it as a favorite, copy it or share it. It all stays on this device, in My Study."
      : "Tap any verse for its menu: highlight it, add a note, save it as a favorite, copy it or share it. It all stays on this device, in My Study.",
    where: on("Any verse while you read. My Study is the bookmark at the top.", "Any verse while you read. My Study is in the bar at the bottom.", "Any verse while you read. My Study is a row in the menu ☰."),
    tryIt: { label: "Open My Study", go: () => openPanel("study") },
  },
  {
    icon: <GearIcon />,
    title: "Change anything in Settings",
    simple: true,
    body: SITE_SIDE === "library"
      ? "Text size, light or dark, colours, and Simple or Advanced. Nothing is lost when you switch."
      : "Text size, light or dark, colours, which scriptures show, and Simple or Advanced. Nothing is lost when you switch.",
    where: (d) => `${SETTINGS_AT(d)}.`,
    // (Dec 3, helper-showcase.ts: the helper can take you there, so the third card says so, keeping the tour at three)
    withHelper: {
      title: "Change anything, or just ask",
      body:
        (SITE_SIDE === "library"
          ? "Settings has text size, light or dark, colours, and Simple or Advanced."
          : "Settings has text size, light or dark, colours, which scriptures show, and Simple or Advanced.") +
        " Tap Ask at the top and ask anything, even where something is. It'll open it for you.",
      where: (d) => `${SETTINGS_AT(d)}. Ask is in the bar at the top.`,
    },
    tryIt: { label: "Open Settings", go: () => openSettings() },
  },
  {
    icon: <ColumnsIcon />,
    title: SITE_SIDE === "library" ? "Classic books, free" : "Scriptures side by side",
    advanced: true,
    body:
      SITE_SIDE === "library"
        ? "Novels, poetry, drama, children's books, Freethought and Psychology: over a thousand public-domain classics, and editions side by side where there are several (a translation next to the original)."
        : "Read the Bible, Quran, Torah, Gita, Pali Canon and more, with several translations and the original language next to each other.",
    where: "Versions (at the top, or the versions chip under the chapter name on a phone) adds or removes columns. Swipe sideways for the next chapter.",
  },
  {
    icon: <LibraryIcon />,
    title: "Verses Across and Library Across",
    body:
      SITE_SIDE === "library"
        ? "Library Across has the classic books; its sister site Verses Across has the world's scriptures. Your places, highlights and notes come along when you switch."
        : "Verses Across has the world's scriptures; its sister site Library Across has the classic books (novels, poetry, drama, children's books and more). Your places, highlights and notes come along when you switch.",
    where: on("The link at the bottom of the Library list, in the menu on the left (or ☰ at the top).", "More in the bar at the bottom, then the link at the end of the Library list.", "The menu ☰, then the link at the bottom of the Library list."),
  },
  {
    icon: <HeadphonesIcon />,
    title: "Listen as you read",
    body: SITE_SIDE === "library"
      ? "Read-along highlights each passage as it's read, and recorded voices keep playing with the screen locked."
      : "Read-along highlights each verse as it's read. Several versions can take turns, and recorded voices keep playing with the screen locked.",
    where: SITE_SIDE === "library" ? "The headphones button at the top. Tap any passage to start from there." : "The headphones button at the top. Tap any verse to start from there.",
  },
  {
    icon: <LanguagesIcon />,
    title: SITE_SIDE === "library" ? "Tap a word for its meaning" : "Tap a word for the original",
    advanced: true,
    body: SITE_SIDE === "library"
      ? "In Words mode, tap a word to see what it means in a dictionary, handy for old or unusual words."
      : "In Words mode, tap a word to see its Hebrew or Greek original and meaning, with the same word lit up in every version on screen.",
    where: SITE_SIDE === "library"
      ? "The Tap a verse button above the text (on a phone, beside Aa; it works on every passage), choose Words, then tap any word."
      : "The Tap a verse button above the text (on a phone, beside Aa), choose Words, then tap any word.",
  },
  {
    icon: <StarIcon />,
    title: "Favorites, highlights and notes",
    body: SITE_SIDE === "library"
      ? "Tap a passage to highlight it, write a note, save it as a favorite or for later. It all stays on your device, in My Study."
      : "Tap a verse to highlight it, write a note, save it as a favorite or for later. It all stays on your device, in My Study.",
    where: (d) =>
      `${SITE_SIDE === "library" ? "Tap a passage" : "Tap a verse"}, or open My Study ${on("in the menu on the left (or ☰ at the top)", "in the bar at the bottom", "in the menu ☰")(d)}.`,
    tryIt: { label: "Open My Study", go: () => openPanel("study") },
  },
  {
    icon: <SparkIcon />,
    title: SITE_SIDE === "library" ? "Ask about a passage" : "Ask the helper",
    advanced: true,
    body: SITE_SIDE === "library"
      ? "Ask a question about what you're reading: a character, an old word, what a chapter means. AI can be wrong, so check the text."
      : "Ask about what you're reading, or where anything is in the app: the helper can open a chapter, a setting or a page for you and set up a reading plan. AI can be wrong, so check the text.",
    where: SITE_SIDE === "library" ? "Ask at the top, or Ask the helper in a passage's menu." : "Ask at the top, or Ask about this verse in a verse's menu.",
    tryIt: { label: "Open the helper", go: openAi },
  },
  {
    icon: <TrophyIcon />,
    title: "Levels, plans and sync",
    advanced: true,
    body: "Follow a reading plan or set a daily goal, and read with family in a study group. If you like, there are also badges and levels as you read; they stay quiet, and you can turn them off in Settings. Sync keeps your notes the same on your phone and computer, encrypted, with no account.",
    where: on(
      "In the menu on the left (or ☰ at the top), under Shortcuts: Progress (level and badges; tap the trophy there to give it another icon) and Guided (plans, goals, paths, themes). Sync is in My Study.",
      "Guided (plans, goals, paths, themes) is in the bar at the bottom. For level and badges, tap More there, then More again, then Progress (tap the trophy in it to give it another icon). Sync is in My Study.",
      "In the menu ☰: Guided (plans, goals, paths, themes), and More, then Progress (level and badges; tap the trophy in it to give it another icon). Sync is in My Study.",
    ),
    tryIt: { label: "Set up sync", go: openSyncDialog },
  },
  {
    icon: <BookIcon />,
    title: "Private by default",
    body: "No account, no ads, no tracking. Apart from anonymous counts, nothing is collected unless you send it, for example a feedback report or a question to the helper. Want none of that? Private mode switches it all off, and nothing leaves your device.",
    where: on("Settings (in the menu on the left, or Display options at the top, then All settings), then Privacy.", "More in the bar at the bottom, then Settings, then Privacy.", "The menu ☰, then Settings, then Privacy."),
    tryIt: {
      label: "Turn on Private mode",
      go: () => {
        updateSettings({ privateMode: true });
        toast("Private mode is on: nothing leaves this device", 4000);
      },
    },
  },
  {
    icon: <BookIcon />,
    title: "Read with no signal",
    body: "Save any version, and its read-along audio, on this device. The size shows first, and you can delete it anytime.",
    where: on("Settings (in the menu on the left, or Display options at the top, then All settings), then Offline & install.", "More in the bar at the bottom, then Settings, then Offline & install.", "The menu ☰, then Settings, then Offline & install."),
    tryIt: { label: "Open Offline downloads", go: openDownloads },
  },
];

/** Opens the tour once for a first-time visitor, ten seconds after Home appears. */
function useAutoOpen() {
  useEffect(() => {
    if (get(KEY) || get(TIPS) || get("gs:settings:v1")) return; // returning reader, or already shown
    // The front door is a first visit's welcome (front-door.ts): the tour never opens by itself for a reader the door
    // was for (this visit or a later one); Home's "Take a 30-second tour" link and Settings still open it.
    if (!tourMayAutoOpen(get(FRONT_DOOR_KEY), doorVisit())) return;
    // Simple mode (Skylar, Dec 1: "keep popups to a minimum"): never by itself; Home has a "Take a 30-second tour" link
    if (isSimple()) return;
    // Only on Home (UX study, Dec 15: it popped up over a reading panel on a chapter page), and not in the first
    // moments of the visit: ten seconds, then only if nothing else is open.
    const t = setTimeout(() => {
      if (window.location.pathname !== "/") return;
      if (!tourMayAutoOpen(get(FRONT_DOOR_KEY), doorVisit())) return; // (checked again: the door may have opened since)
      const ui = getUi();
      const panelOpen = !!ui.panel || ui.tabs.length > 0 || ui.sheet !== null || !!ui.menu || ui.settingsSection !== null;
      const busy = panelOpen || document.querySelector("dialog[open], [role=dialog]") || (document.activeElement && document.activeElement !== document.body);
      if (!busy) openTour();
    }, 10000);
    return () => clearTimeout(t);
  }, []);
}

export function Tour() {
  useAutoOpen();
  const isOpen = useOpen();
  const { simple } = useMode();
  const { ready } = useAiChat();
  const privateMode = usePrivate();
  const helperOn = !!ready && !privateMode;
  const STEPS = (simple ? ALL_STEPS.filter((x) => x.simple) : ALL_STEPS.filter((x) => !x.simple)).map((x) => (helperOn && x.withHelper ? { ...x, ...x.withHelper } : x));
  const desk = useMediaQuery(WIDE_QUERY, true);
  const { bottomTabs } = useSettings(); // (Verses Across only: bottom-tabs.tsx)
  const device: Device = desk ? "desk" : bottomTabs && SITE_SIDE === "scriptures" ? "tabs" : "phone";
  const [step, setStep] = useState(0);
  const [dontShow, setDontShow] = useState(true);
  const live = useRef<HTMLParagraphElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  // Keep focus on Next when the tour opens and on every step (so ← → keep working and Enter moves on).
  useEffect(() => {
    if (!isOpen) return;
    const r = requestAnimationFrame(() => next.current?.focus());
    return () => cancelAnimationFrame(r);
  }, [isOpen, step]);

  const close = () => {
    if (dontShow) {
      put(KEY, "done");
      put(TIPS, "1");
    }
    setOpen(false);
    setStep(0);
  };
  const go = (n: number) => setStep(Math.max(0, Math.min(STEPS.length - 1, n)));

  // Swipe between cards (a horizontal drag; vertical scrolling is left alone).
  const start = useRef<{ x: number; y: number } | null>(null);

  const s = STEPS[step] ?? STEPS[0]; // (the list is shorter in Simple mode)
  const last = step === STEPS.length - 1;
  return (
    <Modal open={isOpen} onClose={close} variant="card" label={`Tour of ${SITE_NAME}`}>
      <div
        className="flex max-h-[85dvh] flex-col gap-4 overflow-y-auto overscroll-contain px-5 pb-4 pt-4 desk:max-h-[80vh]"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(step + 1);
          if (e.key === "ArrowLeft") go(step - 1);
        }}
        onPointerDown={(e) => (start.current = e.pointerType === "touch" ? { x: e.clientX, y: e.clientY } : null)}
        onPointerUp={(e) => {
          if (e.pointerType !== "touch") return; // a mouse drag selects text instead
          const p = start.current;
          start.current = null;
          if (!p) return;
          const dx = e.clientX - p.x;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - p.y) * 1.5) go(step + (dx < 0 ? 1 : -1));
        }}
      >
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Tour · {step + 1} of {STEPS.length}
          </p>
          <button type="button" onClick={close} className="min-h-10 rounded-lg px-3 text-sm text-muted hover:bg-raised hover:text-ink">
            Skip
          </button>
        </div>

        <div key={step} role="group" aria-roledescription="slide" aria-label={`${step + 1} of ${STEPS.length}: ${s.title}`} className="tour-card space-y-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent [&>svg]:h-7 [&>svg]:w-7" aria-hidden>
            {s.icon}
          </div>
          <h2 className="font-serif text-2xl font-semibold text-ink">{s.title}</h2>
          <p className="text-[0.95rem] leading-relaxed text-ink/90">{s.body}</p>
          <p className="rounded-lg border border-line px-3 py-2 text-sm text-muted">
            <span className="font-medium text-ink">Where: </span>
            {typeof s.where === "function" ? s.where(device) : s.where}
          </p>
          {s.tryIt?.href && (
            <Link
              href={s.tryIt.href}
              onClick={() => close()}
              className="flex min-h-10 items-center justify-center rounded-lg border border-accent/60 px-3 text-sm font-medium text-ink hover:bg-accent-soft"
            >
              {s.tryIt.label}
            </Link>
          )}
          {s.tryIt?.go && (
            <button
              type="button"
              onClick={() => {
                close();
                s.tryIt!.go!();
              }}
              className="min-h-10 rounded-lg border border-accent/60 px-3 text-sm font-medium text-ink hover:bg-accent-soft"
            >
              {s.tryIt.label}
            </button>
          )}
        </div>
        <p ref={live} className="sr-only" aria-live="polite">
          {`Step ${step + 1} of ${STEPS.length}: ${s.title}`}
        </p>

        <div className="flex items-center justify-center gap-1.5" role="group" aria-label="Choose a step">
          {STEPS.map((x, i) => (
            <button
              key={x.title}
              type="button"
              onClick={() => go(i)}
              aria-label={`Step ${i + 1}: ${x.title}`}
              aria-current={i === step ? "step" : undefined}
              className="flex h-8 w-6 items-center justify-center"
            >
              <span className={`block h-2 rounded-full transition-all motion-reduce:transition-none ${i === step ? "w-5 bg-accent" : "w-2 bg-line"}`} />
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2">
          {/* (Simple's tour never opens by itself: nothing to switch off) */}
          <label className={`${simple ? "invisible" : ""} flex min-h-10 items-center gap-2 text-xs text-muted`}>
            <input type="checkbox" checked={dontShow} onChange={(e) => setDontShow(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
            Don&rsquo;t show this again
          </label>
          <div className="flex gap-2">
            {step > 0 && (
              <button type="button" onClick={() => go(step - 1)} className="min-h-11 rounded-lg border border-line px-4 text-sm hover:bg-raised">
                Back
              </button>
            )}
            <button
              ref={next}
              type="button"
              onClick={() => (last ? close() : go(step + 1))}
              className="min-h-11 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink"
            >
              {last ? (simple ? "Done" : "Start reading") : "Next"}
            </button>
          </div>
        </div>
        <p className="text-center text-xs text-muted">Replay anytime: Settings, then About &amp; help.</p>
      </div>
    </Modal>
  );
}

/** "Take the tour" for settings, the sidebar and About. */
export function TourButton({ className = "flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-line px-3 text-sm hover:border-faint" }: { className?: string }) {
  return (
    <button type="button" onClick={openTour} className={className}>
      Take the tour
    </button>
  );
}

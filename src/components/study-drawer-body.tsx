"use client";
/**
 * What is inside the Study Lab drawer: the sections for one verse. No layout of its own beyond a header and a
 * scrolling list, so a phone sheet can hold it too. Empty sections are left out.
 */
import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { passageRef } from "@/lib/passage-ref";
import { useSettings } from "@/lib/settings";
import { openVerseMenu } from "@/lib/ui-store";
import { hasJourney, journeyHref } from "@/lib/journey-words";
import { DRAWER_TOGGLE_ID, setStudyDrawer, takeDrawerFocus, type DrawerVerse } from "@/lib/study-drawer";
import { drawerLoaders, drawerRef, type DrawerData, type DrawerLink } from "@/lib/study-drawer-data";
import { loadInterlinearChapter, showInterlinear } from "./interlinear-panel";
import { CloseIcon } from "./icons";

export type Loaded = Partial<DrawerData> & { failed?: boolean };
const SECTIONS = 6;

export function StudyDrawerBody({ verse }: { verse: DrawerVerse | null }) {
  const key = verse ? drawerRef(verse) : "";
  const { uiMode } = useSettings();
  const [attempt, setAttempt] = useState(0);
  const [got, setGot] = useState<{ key: string; data: Loaded; done: number }>({ key: "", data: {}, done: 0 });

  useEffect(() => {
    if (!verse) return;
    setGot({ key: "", data: {}, done: 0 });
    let live = true;
    const loaders = drawerLoaders(verse, loadInterlinearChapter);
    const put = (part: Loaded) => {
      if (!live) return;
      setGot((g) => (g.key === key ? { key, data: { ...g.data, ...part }, done: g.done + 1 } : { key, data: part, done: 1 }));
    };
    (Object.keys(loaders) as (keyof DrawerData)[]).forEach((name) => {
      loaders[name].then(
        (value) => put({ [name]: value }),
        () => put({ failed: true }),
      );
    });
    return () => {
      live = false;
    };
    // the verse's fields are all in key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (takeDrawerFocus()) heading.current?.focus();
  }, []);

  const mine = got.key === key;
  return (
    <StudyDrawerView
      verse={verse}
      data={mine ? got.data : {}}
      loading={!!verse && (!mine || got.done < SECTIONS)}
      simple={uiMode === "simple"}
      heading={heading}
      retry={() => setAttempt((n) => n + 1)}
    />
  );
}

/** Same chapter: only the #hash changes, so tell the reader to move (reader.tsx listens for va-jump). */
function jumpHere(e: MouseEvent<HTMLAnchorElement>, href: string) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  const [path, hash] = href.split("#");
  if (!hash || path.split("?")[0] !== window.location.pathname) return;
  e.preventDefault();
  window.history.pushState(window.history.state, "", `#${hash}`);
  window.dispatchEvent(new Event("va-jump"));
}

const linkClass = "inline-flex min-h-9 items-center text-accent underline-offset-2 hover:underline";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="border-t border-line pt-3 first:border-t-0 first:pt-0">
      <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-faint">{title}</h3>
      {children}
    </section>
  );
}

function Links({ items }: { items: DrawerLink[] }) {
  return (
    <ul>
      {items.map((x, i) => (
        <li key={`${x.href}|${x.label}|${i}`} className="leading-snug">
          {x.tag && <span className="mr-1.5 text-xs text-muted">{x.tag}</span>}
          <Link href={x.href} prefetch={false} onClick={(e) => jumpHere(e, x.href)} className={linkClass}>
            {x.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The drawer as drawn from what has arrived (pure: the test renders it). */
export function StudyDrawerView({
  verse,
  data,
  loading,
  simple = false,
  heading,
  retry,
}: {
  verse: DrawerVerse | null;
  data: Loaded;
  loading: boolean;
  simple?: boolean;
  heading?: React.Ref<HTMLHeadingElement>;
  retry?: () => void;
}) {
  const label = verse ? passageRef(verse, verse.verse) : "";
  const { echoes, words, places, articles, pop, themes, failed } = data;
  const any = !!(echoes?.length || words?.length || places || articles?.length || pop?.length || themes?.length);
  const hebrew = !!words?.[0] && words[0][3].charAt(0) === "H";
  return (
    <>
      <div className="flex items-start justify-between gap-2 border-b border-line py-1 pl-4 pr-1">
        <div className="min-w-0 py-1">
          <h2 ref={heading} tabIndex={-1} className="font-serif text-lg font-semibold leading-tight">
            Study Lab
          </h2>
          <p role="status" className="truncate text-sm text-muted">
            {label}
          </p>
          {verse && (
            <button type="button" onClick={() => openVerseMenu(verse)} className="min-h-8 text-xs text-accent underline-offset-2 hover:underline">
              Highlight, note, share…
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            setStudyDrawer(false);
            document.getElementById(DRAWER_TOGGLE_ID)?.focus();
          }}
          aria-label="Close Study Lab"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-raised"
        >
          <CloseIcon />
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-3 text-sm">
        {!verse ? (
          <p className="text-muted">Tap a verse to see what the Study Lab has on it.</p>
        ) : (
          <>
            {!!echoes?.length && (
              <Section title="Echoes">
                <Links items={echoes} />
                <Link href={`/echoes?v=${drawerRef(verse)}`} prefetch={false} className={`${linkClass} text-xs`}>
                  See them side by side
                </Link>
              </Section>
            )}
            {!!words?.length && (
              <Section title="Original words">
                <ul dir={hebrew ? "rtl" : "ltr"} className="flex flex-wrap gap-1.5">
                  {words.map((w, i) => {
                    const chip = (
                      <>
                        <span lang={hebrew ? "he" : "grc"} dir={hebrew ? "rtl" : "ltr"} className="block text-base text-ink" style={{ fontFamily: hebrew ? "var(--font-hebrew)" : "var(--font-greek)" }}>
                          {w[0]}
                        </span>
                        <span dir="ltr" className="block text-[11px] text-muted">
                          {w[2]}
                        </span>
                      </>
                    );
                    const box = "block rounded-lg border px-2 py-1 text-center";
                    return (
                      <li key={i}>
                        {hasJourney(w[3]) ? (
                          <Link href={journeyHref(w[3])} prefetch={false} title={`${w[1]}: follow this word (Word journeys)`} className={`${box} border-accent/60 hover:bg-accent-soft`}>
                            {chip}
                          </Link>
                        ) : (
                          <span title={w[1]} className={`${box} border-line`}>
                            {chip}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-1 text-xs text-muted">Outlined words have a Word journey.</p>
                {!simple && (
                  <button type="button" onClick={() => showInterlinear(verse)} className={`${linkClass} text-xs`}>
                    Open the interlinear
                  </button>
                )}
              </Section>
            )}
            {places && (
              <Section title="Places named">
                <p>{places.names.join(", ")}</p>
                <Link href={places.href} prefetch={false} className={linkClass}>
                  On the map
                </Link>
              </Section>
            )}
            {!!articles?.length && (
              <Section title="Articles citing this chapter">
                <Links items={articles} />
              </Section>
            )}
            {!!pop?.length && (
              <Section title="In pop culture">
                <Links items={pop} />
              </Section>
            )}
            {!!themes?.length && (
              <Section title="Themes">
                <Links items={themes} />
              </Section>
            )}
            {loading && <p className="animate-pulse text-muted">Looking…</p>}
            {!loading && failed && (
              <p className="text-muted">
                Some of it couldn’t load. Check the connection.{" "}
                <button type="button" onClick={retry} className={linkClass}>
                  Try again
                </button>
              </p>
            )}
            {!loading && !failed && !any && <p className="text-muted">Nothing in the Study Lab for this verse yet.</p>}
          </>
        )}
      </div>
    </>
  );
}

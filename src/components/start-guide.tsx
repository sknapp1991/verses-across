"use client";
/**
 * /start, "New here? Start here" (src/lib/start-guide.ts has the words and the rules). One scripture at a time, picked
 * from a row of pills at the top, so the page stays short (my brother's taste: flowy, a clear start, little scrolling).
 * Every guide is in the server's HTML, each section's id the same as its pill's #hash: without JavaScript a <noscript>
 * style shows them all and the pills jump to them; with it, the browser shows the one the address's #hash names
 * (/start#quran, /start#islam), else the Bible.
 *
 * Links are made as the server makes them (serverReadHref), so the first client render matches the server's HTML.
 * Safari 15.6: no :has, color-mix, Array.at, container units or Tailwind /NN colours here.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { getVersion, serverReadHref } from "@/lib/catalog";
import { hubPath } from "@/lib/tradition-hubs";
import { starterById, starterDays } from "@/lib/starter-plans";
import { openPanel } from "@/lib/ui-store";
import { GUIDES, guideFromHash, OTHERS_ID, type Guide, type GuideRef } from "@/lib/start-guide";
import { begin } from "./start-here";

/** A tradition without a guide of its own: its page and its first suggested reading (data/traditions/<id>.json). */
export type OtherTradition = { id: string; name: string; href: string; pick?: { label: string; href: string; why: string } };

const link = "font-medium underline-offset-2 hover:underline";
const accent = { color: "var(--tc, var(--accent))" };
const href = (ref: GuideRef, versions?: string | string[]) => serverReadHref(ref, versions === undefined ? undefined : Array.isArray(versions) ? versions : [versions]);

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="relative pl-11">
      <span
        aria-hidden
        className="absolute left-0 top-0 flex h-8 w-8 items-center justify-center rounded-full font-serif text-base font-semibold"
        style={{ background: "var(--tc-soft, var(--accent-soft))", color: "var(--tc, var(--accent))" }}
      >
        {n}
      </span>
      <h3 className="font-serif text-xl font-semibold leading-8 text-ink">{title}</h3>
      <div className="mt-2 space-y-3">{children}</div>
    </section>
  );
}

function Versions({ g }: { g: Guide }) {
  const first = g.steps[0].ref;
  return (
    <>
      <p>{g.versionsIntro}</p>
      <ul className="space-y-2.5">
        {g.versions.map((v) => {
          const ver = getVersion(v.id);
          if (!ver) return null;
          return (
            <li key={v.id} className="border-l-2 pl-3" style={{ borderColor: "var(--tc, var(--accent))" }}>
              <Link href={href(v.at ?? first, v.id)} prefetch={false} className={`${link} text-ink`}>
                <span className="font-semibold" style={accent}>
                  {ver.abbr}
                </span>{" "}
                {ver.name}
              </Link>
              <span className="block text-sm">{v.line}</span>
            </li>
          );
        })}
      </ul>
      {g.versionsMore && <p className="text-sm">{g.versionsMore}</p>}
      {g.sample && (
        <figure className="space-y-1.5 py-1">
          <figcaption className="text-sm font-semibold text-ink">Same verse, different wording: {g.sample.label}</figcaption>
          {g.sample.quotes.map((q) => (
            <blockquote key={q.version} className="font-serif text-ink">
              <span className="mr-2 font-sans text-xs font-semibold" style={accent}>
                {getVersion(q.version)?.abbr ?? q.version}
              </span>
              {q.text}
            </blockquote>
          ))}
          <p className="text-sm">{g.sample.note}</p>
        </figure>
      )}
      <p className="text-sm">
        To switch versions while you read, tap the version&rsquo;s letters under the chapter title (on a computer, Versions at the top).
        {g.sideBySide && (
          <>
            {" "}
            Two side by side can help, an older one beside a plainer one:{" "}
            <Link href={href(g.sideBySide.ref, [...g.sideBySide.versions])} prefetch={false} className={link} style={accent}>
              {g.sideBySide.label} in {g.sideBySide.versions.map((id) => getVersion(id)?.abbr ?? id).join(" and ")}
            </Link>
            . Phones in Simple mode show one at a time.
          </>
        )}
      </p>
    </>
  );
}

function Steps({ g }: { g: Guide }) {
  return (
    <>
      <p>{g.stepsIntro}</p>
      <ol className="space-y-2">
        {g.steps.map((s) => (
          <li key={s.title}>
            <Link href={href(s.ref, s.ref.work === g.work ? g.stepVersion : undefined)} prefetch={false} className={`${link} font-semibold`} style={accent}>
              {s.title} →
            </Link>{" "}
            <span>{s.why}</span>
          </li>
        ))}
      </ol>
      {g.custom && <p className="text-sm">{g.custom}</p>}
    </>
  );
}

function KeepGoing({ g, pathTitle }: { g: Guide; pathTitle?: string }) {
  const router = useRouter();
  const starter = g.starter ? starterById(g.starter) : undefined;
  return (
    <>
      <p>{g.pace}</p>
      <ul className="space-y-1.5">
        {starter && (
          <li>
            <Link href={serverReadHref(starterDays(starter)[0].refs[0])} prefetch={false} onClick={() => begin(starter)} className={`${link} inline-flex min-h-11 items-center`} style={accent}>
              Start the plan: {starter.name}
            </Link>
            <span className="block text-sm">{starter.blurb}</span>
          </li>
        )}
        {g.path && (
          <li>
            <Link href={`/study-paths?path=${encodeURIComponent(g.path)}&day=1`} prefetch={false} className={`${link} inline-flex min-h-11 items-center`} style={accent}>
              {pathTitle ?? "A study path"}
            </Link>
            <span className="block text-sm">Each with a note on what you&rsquo;re reading and one question to think over.</span>
          </li>
        )}
        <li>
          <button
            type="button"
            onClick={() => {
              openPanel("plans");
              router.push("/read");
            }}
            className={`${link} inline-flex min-h-11 items-center text-left`}
            style={accent}
          >
            {g.id === "bible" ? "Reading plans, including the Bible in a year (in Bible order or M'Cheyne's)" : "More reading plans"}
          </button>
        </li>
      </ul>
    </>
  );
}

function GuidePanel({ g, shown, pathTitle }: { g: Guide; shown: boolean; pathTitle?: string }) {
  return (
    <section id={g.id} data-guide="" data-trad={g.trad} aria-labelledby={`guide-${g.id}-h`} hidden={!shown} className="space-y-8">
      <header className="flex items-center gap-4">
        {/* decoration only: the tradition's small painting */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={g.img} alt="" width={72} height={72} loading="lazy" className="h-16 w-16 shrink-0 rounded-full object-cover md:h-[72px] md:w-[72px]" />
        <div className="min-w-0">
          <h2 id={`guide-${g.id}-h`} className="font-serif text-2xl font-semibold leading-tight text-ink">
            {g.title}
          </h2>
          <p className="mt-1">{g.intro}</p>
        </div>
      </header>
      <Step n={1} title="Pick a version you can read">
        <Versions g={g} />
      </Step>
      <Step n={2} title="Where to start">
        <Steps g={g} />
      </Step>
      <Step n={3} title="Keep going, a little at a time">
        <KeepGoing g={g} pathTitle={pathTitle} />
      </Step>
      <p className="text-sm">
        <Link href={hubPath(g.trad)} prefetch={false} className={link} style={accent}>
          More about this tradition: what it holds, its history and every text here →
        </Link>
      </p>
    </section>
  );
}

function Others({ list, shown }: { list: OtherTradition[]; shown: boolean }) {
  return (
    <section id={OTHERS_ID} data-guide="" aria-labelledby={`guide-${OTHERS_ID}-h`} hidden={!shown} className="space-y-4">
      <h2 id={`guide-${OTHERS_ID}-h`} className="font-serif text-2xl font-semibold leading-tight text-ink">
        Other traditions
      </h2>
      <p>Each has a page of its own with what it holds and every text here. One reading to start with, for each:</p>
      <ul className="space-y-3">
        {list.map((t) => (
          <li key={t.id} data-trad={t.id} className="border-l-2 pl-3" style={{ borderColor: "var(--tc, var(--accent))" }}>
            <Link href={t.href} prefetch={false} className={`${link} font-semibold text-ink`}>
              {t.name}
            </Link>
            {t.pick && (
              <span className="block text-sm">
                <Link href={t.pick.href} prefetch={false} className={link} style={accent}>
                  {t.pick.label} →
                </Link>{" "}
                {t.pick.why}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** `pathTitles`: the study paths' titles by id, read on the server (study-paths.ts stays out of the browser bundle). */
export function StartGuide({ others, pathTitles }: { others: OtherTradition[]; pathTitles: Record<string, string> }) {
  const [active, setActive] = useState<string>(GUIDES[0].id);
  useEffect(() => {
    const read = () => {
      const id = guideFromHash(location.hash);
      if (id) setActive(id);
    };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);
  const pick = (id: string) => {
    setActive(id);
    try {
      history.replaceState(history.state, "", `#${id}`);
    } catch {
      /* (a sandboxed frame) */
    }
  };
  const tabs = [...GUIDES.map((g) => ({ id: g.id, trad: g.trad, tab: g.tab, img: g.img })), { id: OTHERS_ID, trad: "", tab: "Other traditions", img: "" }];
  return (
    <div className="space-y-8">
      <nav aria-label="Choose what to read">
        <ul className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const on = t.id === active;
            return (
              <li key={t.id} data-trad={t.trad || undefined}>
                <a
                  href={`#${t.id}`}
                  aria-current={on ? "true" : undefined}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    pick(t.id);
                  }}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full border-2 py-1 pr-4 text-sm font-medium text-ink ${on ? "" : "border-transparent"} ${t.img ? "pl-1.5" : "pl-4"}`}
                  style={{ background: "var(--tc-soft, var(--accent-soft))", borderColor: on ? "var(--tc, var(--accent))" : undefined }}
                >
                  {t.img && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={t.img} alt="" width={28} height={28} loading="lazy" className="h-7 w-7 rounded-full object-cover" />
                  )}
                  {t.tab}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
      {/* without JavaScript: every guide shows, and the pills' #links jump to them */}
      <noscript dangerouslySetInnerHTML={{ __html: "<style>section[data-guide][hidden]{display:block!important}</style>" }} />
      {GUIDES.map((g) => (
        <GuidePanel key={g.id} g={g} shown={g.id === active} pathTitle={g.path ? pathTitles[g.path] : undefined} />
      ))}
      <Others list={others} shown={active === OTHERS_ID} />
    </div>
  );
}

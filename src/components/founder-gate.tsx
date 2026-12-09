"use client";
/**
 * The private lab's gate (my brother, Nov 28: "synced to my snoopwiggy founder id"). The site has no accounts, so the
 * lab opens only on a device that keeps a valid Founder badge (issued-badges.ts keptFounder: the team's signature, not
 * revoked, and the badge's own holder key). Everyone else sees "This lab is private." and nothing more: the lab's pages
 * and Garland's code are separate chunks loaded only after the check passes.
 *
 * GarlandSlot is the Progress entry: for now only a founder's device sees it; GARLAND_LAUNCHED opens it to everyone
 * (greyed with the unlock table below level 5). The same gate holds Garland v2's finds watcher (FindsSlot, app-wide:
 * milestone, world and secret finds and their quiet toast) and the small garland on the reader's own study-group card
 * (GroupGarlandSlot): nothing of either loads for anyone else. ProfileSlot is the founder-only Profile link on an
 * article's name card (People in the articles, hub b81ba4ff). useProfileIndex gives Ask AI the names that have a
 * profile (hub 65500de8), the same way.
 */
import Link from "next/link";
import { useEffect, useState, type ComponentType } from "react";
import { BADGES_EVENT, keptFounder } from "@/lib/issued-badges";
import { SITE_SIDE } from "@/lib/site";
import type { GraduatingPage } from "@/lib/private-lab";
import type { ProfileIndex } from "@/lib/profile-match";
import type { LabPageIndex } from "@/lib/own-pages";
import { LabHome } from "./lab-home";

/**
 * Launch switch: true shows Garland in Progress for every reader on Verses Across.
 * Before launching: an existing reader's first visit grants every milestone find they already reached at once, so
 * finds-watcher.tsx should then show one summary toast ("You found 3 things") instead of naming the first.
 */
const GARLAND_LAUNCHED = false;

/** Is this device a founder's? null while checking. Re-checked when kept badges change (a badge kept, or synced in). */
function useFounder(): boolean | null {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    const check = () => {
      void keptFounder().then(
        (b) => live && setOk(!!b),
        () => live && setOk(false),
      );
    };
    check();
    window.addEventListener(BADGES_EVENT, check);
    return () => {
      live = false;
      window.removeEventListener(BADGES_EVENT, check);
    };
  }, []);
  return ok;
}

/**
 * The study tools waiting to graduate (private-lab.ts GRADUATING_PAGES, my brother Dec 2): gated at their own
 * top-level addresses, loaded only after the check like the rest of the private lab.
 */
const GRADUATING: Record<GraduatingPage, () => Promise<ComponentType>> = {
  "translation-lab": () => import("./translation-lab").then((m) => m.TranslationLab),
  "learn-alphabets": () => import("./learn-alphabets").then((m) => m.LearnAlphabets),
  memorize: () => import("./memorize").then((m) => m.Memorize),
  "slow-reading": () => import("./slow-reading").then((m) => m.SlowReading),
  "literary-shape": () => import("./literary-shape").then((m) => m.LiteraryShape),
  commentary: () => import("./commentary").then((m) => m.Commentary),
};

type Page = "index" | "garland" | "covenants" | "music" | "kingdoms" | "sin" | "characters" | "feasts" | "visions" | "temples" | "names" | "genealogies" | "women" | "parables" | "angels" | "miracles" | "daily-life" | "numbers" | "battles" | "art" | "sacred-music" | "learning" | "people" | "person" | "today" | "councils" | "trees" | GraduatingPage;
/** What a page is handed: a person's profile gets its slug (src/app/[lab]/people/[person]/page.tsx); the rest nothing. */
type ViewProps = { slug?: string };
const load = (page: Page): Promise<ComponentType<ViewProps>> =>
  page in GRADUATING
    ? GRADUATING[page as GraduatingPage]()
    : page === "councils"
    ? import("./councils-view").then((m) => m.CouncilsView)
    : page === "trees"
    ? import("./trees-view").then((m) => m.TreesView)
    : page === "today"
    ? import("./today-view").then((m) => m.TodayView)
    : page === "people"
    ? import("./people-view").then((m) => m.PeopleView)
    : page === "person"
    ? import("./people-view").then((m) => m.PersonProfile)
    : page === "learning"
    ? import("./learning-paths-view").then((m) => m.LearningPathsView)
    : page === "art"
    ? import("./sacred-art-view").then((m) => m.SacredArtView)
    : page === "sacred-music"
    ? import("./sacred-music-view").then((m) => m.SacredMusicView)
    : page === "battles"
    ? import("./battles-view").then((m) => m.BattlesView)
    : page === "numbers"
    ? import("./bible-numbers-view").then((m) => m.BibleNumbersView)
    : page === "daily-life"
    ? import("./daily-life-view").then((m) => m.DailyLifeView)
    : page === "miracles"
    ? import("./miracles-view").then((m) => m.MiraclesView)
    : page === "angels"
    ? import("./angels-view").then((m) => m.AngelsView)
    : page === "parables"
    ? import("./parables-view").then((m) => m.ParablesView)
    : page === "women"
    ? import("./women-view").then((m) => m.WomenView)
    : page === "genealogies"
    ? import("./genealogies-view").then((m) => m.GenealogiesView)
    : page === "names"
    ? import("./divine-names-view").then((m) => m.DivineNamesView)
    : page === "temples"
    ? import("./temples-view").then((m) => m.TemplesView)
    : page === "visions"
    ? import("./visions-view").then((m) => m.VisionsView)
    : page === "feasts"
    ? import("./feasts-view").then((m) => m.FeastsView)
    : page === "characters"
    ? import("./characters-view").then((m) => m.CharactersView)
    : page === "sin"
    ? import("./sin-view").then((m) => m.SinView)
    : page === "kingdoms"
    ? import("./kingdoms-view").then((m) => m.KingdomsView)
    : page === "garland"
    ? import("./garland-view").then((m) => m.GarlandView)
    : page === "covenants"
      ? import("./covenants-view").then((m) => m.CovenantsView)
      : page === "music"
        ? import("./bible-music-view").then((m) => m.BibleMusicView)
        : import("./private-lab-index").then((m) => m.PrivateLabIndex);

export function FounderGate({ page, slug }: { page: Page; slug?: string }) {
  const ok = useFounder();
  const [View, setView] = useState<ComponentType<ViewProps> | null>(null);
  const [home, setHome] = useState<string | null>(null);
  useEffect(() => {
    if (!ok) return;
    let live = true;
    void load(page).then((C) => live && setView(() => C));
    // the private index's address for the lab top bar's All tools (lab-top-bar.tsx), only after the check
    void import("@/lib/private-lab").then((m) => live && setHome(m.PRIVATE_LAB_PATH));
    // a secret find (Garland v2): the key for opening the lab
    void import("@/lib/finds").then((m) => live && m.grant(["lab-key"]));
    return () => {
      live = false;
    };
  }, [ok, page]);
  // each page draws the lab top bar (lab-top-bar.tsx: Home, Previous page, All tools, light/dark, Colours)
  if (ok && View && home)
    return (
      <LabHome.Provider value={home}>
        <View slug={slug} />
      </LabHome.Provider>
    );
  return (
    <main className="h-app overflow-y-auto bg-paper">
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">{ok === false && (
          <div className="space-y-3 text-muted">
            <p>This page isn&rsquo;t open to everyone yet. It will be back in the Study lab when it&rsquo;s ready.</p>
            <p>Anything you saved with it on this device is kept and will be here when it returns.</p>
            <p>
              <Link href="/study-lab" className="font-medium text-accent-text underline underline-offset-2">
                Go to the Study lab
              </Link>
            </p>
          </div>
        )}</div>
    </main>
  );
}

/** Garland in Progress: nothing at all unless this device is a founder's (or Garland has launched). */
export function GarlandSlot({ level, xp }: { level: number; xp: number }) {
  const ok = useFounder();
  const [Entry, setEntry] = useState<ComponentType<{ level: number; xp: number }> | null>(null);
  const open = SITE_SIDE === "scriptures" && (GARLAND_LAUNCHED || ok === true);
  useEffect(() => {
    if (!open) return;
    let live = true;
    void import("./garland-entry").then((m) => live && setEntry(() => m.GarlandEntry));
    return () => {
      live = false;
    };
  }, [open]);
  return open && Entry ? <Entry level={level} xp={xp} /> : null;
}

/** Is Garland open on this device (launched, or a founder's)? */
function useGarlandOpen() {
  const ok = useFounder();
  return SITE_SIDE === "scriptures" && (GARLAND_LAUNCHED || ok === true);
}

/** Garland's finds watcher (finds-watcher.tsx), app-wide: nothing at all unless Garland is open on this device. */
export function FindsSlot() {
  const open = useGarlandOpen();
  const [W, setW] = useState<ComponentType | null>(null);
  useEffect(() => {
    if (!open) return;
    let live = true;
    void import("./finds-watcher").then((m) => live && setW(() => m.FindsWatcher));
    return () => {
      live = false;
    };
  }, [open]);
  return open && W ? <W /> : null;
}

/** A small garland on the reader's own card in a study group (garland-card.tsx): only on a device where Garland is open. */
export function GroupGarlandSlot() {
  const open = useGarlandOpen();
  const [C, setC] = useState<ComponentType | null>(null);
  useEffect(() => {
    if (!open) return;
    let live = true;
    void import("./garland-card").then((m) => live && setC(() => m.GarlandCard));
    return () => {
      live = false;
    };
  }, [open]);
  return open && C ? <C /> : null;
}

/**
 * The Profile link on an article's name card (article-study.tsx RefCard; my brother, hub b81ba4ff): nothing at all
 * unless this device is a founder's, the same check as the lab's gate. The lab's address and the people helpers load
 * only after it passes, so no public bundle names them. Its own small component, so the name card reads no search
 * params and still prerenders.
 */
export function ProfileSlot({ name }: { name: string }) {
  const ok = useFounder();
  const [href, setHref] = useState<string | null>(null);
  const open = SITE_SIDE === "scriptures" && ok === true;
  useEffect(() => {
    if (!open) return;
    let live = true;
    void Promise.all([import("@/lib/private-lab"), import("@/lib/people")]).then(([lab, people]) => live && setHref(`${lab.PEOPLE_PATH}/${people.personSlug(name)}`));
    return () => {
      live = false;
    };
  }, [open, name]);
  return open && href ? (
    <span className="mt-1 block text-xs print:hidden">
      <Link href={href} className="text-accent underline underline-offset-2">
        Profile
      </Link>{" "}
      <span className="text-faint">(private lab)</span>
    </span>
  ) : null;
}

/**
 * The names with a profile, for Ask AI's answers (ai-window.tsx; my brother, hub 65500de8): null unless this device is
 * a founder's, the same check as ProfileSlot. The names, their rules and the lab's addresses (profile-index.ts) load
 * only after it passes, built once, so no public bundle carries them and everyone else sees the answers as before.
 */
export function useProfileIndex(): ProfileIndex | null {
  const ok = useFounder();
  const [idx, setIdx] = useState<ProfileIndex | null>(null);
  const open = SITE_SIDE === "scriptures" && ok === true;
  useEffect(() => {
    if (!open) return;
    let live = true;
    void import("@/lib/profile-index").then((m) => live && setIdx(m.profileIndex()));
    return () => {
      live = false;
    };
  }, [open]);
  return open ? idx : null;
}

/**
 * The private lab's pages a name in Ask AI can open (own-pages-lab.ts: Councils and creeds, Sacred trees; roadmap OL,
 * hub 8c87ee80): null unless this device is a founder's, the same check as useProfileIndex. The names and the lab's
 * addresses load only after it passes, so no public bundle carries them.
 */
export function useLabPageIndex(): LabPageIndex | null {
  const ok = useFounder();
  const [idx, setIdx] = useState<LabPageIndex | null>(null);
  const open = SITE_SIDE === "scriptures" && ok === true;
  useEffect(() => {
    if (!open) return;
    let live = true;
    void import("@/lib/own-pages-lab").then((m) => live && setIdx(m.labPageIndex()));
    return () => {
      live = false;
    };
  }, [open]);
  return open ? idx : null;
}

/**
 * An article's links to the private Study lab pages on its subject (article-lab-links.ts; my brother, hub 2eb87843):
 * nothing unless this device is a founder's, the same check as ProfileSlot. The map names the lab's addresses, so it
 * loads only after the check passes.
 */
export function LabLinksSlot({ slug }: { slug: string }) {
  const ok = useFounder();
  const [links, setLinks] = useState<{ href: string; text: string }[] | null>(null);
  const open = SITE_SIDE === "scriptures" && ok === true;
  useEffect(() => {
    if (!open) return;
    let live = true;
    void import("@/lib/article-lab-links").then((m) => live && setLinks(m.ARTICLE_LAB_LINKS[slug] ?? []));
    return () => {
      live = false;
    };
  }, [open, slug]);
  if (!open || !links?.length) return null;
  return (
    <>
      {links.map((l) => (
        <p key={l.href} className="text-sm">
          <Link href={l.href} className="text-accent underline-offset-2 hover:underline">
            {l.text} <span aria-hidden>→</span>
          </Link>{" "}
          <span className="text-xs text-faint">(private lab)</span>
        </p>
      ))}
    </>
  );
}

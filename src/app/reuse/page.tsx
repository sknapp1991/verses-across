import type { Metadata } from "next";
import Link from "next/link";
import { FeedbackButton } from "@/components/feedback-dialog";
import { InfoHero, InfoPage, InfoSection } from "@/components/info-page";
import { catalog, sideOfWork } from "@/lib/catalog";
import { workName } from "@/lib/landing";
import { pageMetadata } from "@/lib/page-meta";
import { FORMAT_LABEL, REPO, REPO_ZIP, reuseHref, reuseOf } from "@/lib/reuse";
import { ORIGINS, SITE_NAME, SITE_ORIGIN, SITE_SIDE } from "@/lib/site";

const LIB = SITE_SIDE === "library";

export const metadata: Metadata = pageMetadata({
  title: "Take it and build your own",
  description: `What you can take from ${SITE_NAME}: whole texts in plain text, JSON and USFM, our AI translations, verse maps, word data and the code, with the licence and the credit for each.`,
  path: "/reuse",
});

const a = "underline underline-offset-2 hover:text-ink";
const ext = { target: "_blank", rel: "noopener noreferrer", className: a } as const;
const folder = (p: string) => `${REPO}/tree/main/${p}`;
const file = (p: string) => `${REPO}/blob/main/${p}`;

const SECTIONS = [
  ["texts", "The texts"],
  ...(LIB ? [] : ([["ai", "Our AI translations"]] as const)),
  ["data", "Data we made"],
  ["code", "The code"],
  ["credit", "How to credit"],
  ["mistakes", "Found a mistake?"],
] as const;

/** Our AI translations (both kinds: whole texts and the gap fillers shown inside another version's column). */
const AI = catalog.versions.filter((v) => v.kind === "ai");

/** This site's versions by what their licence asks (the hero's counts), and the ones not offered, by name. */
const MINE = catalog.versions.filter((v) => sideOfWork(v.work) === SITE_SIDE);
const COUNT = { pd: 0, by: 0, sa: 0, no: 0 };
for (const v of MINE) {
  const r = reuseOf(v, SITE_ORIGIN);
  COUNT[r.ok ? r.kind : "no"]++;
}
/** Every version not offered for reuse, both sites (the repository holds them all). */
const HELD = catalog.versions.filter((v) => !reuseOf(v).ok);
/** Of those, the ones shown exactly as published (NC/ND licences; docs/shown-as-published.md), named apart. */
const SHOWN = HELD.filter((v) => v.asPublished);
const n = (x: number) => x.toLocaleString("en-US");

/**
 * /reuse (the owner, Dec 30: "anything else to help people take from us to build their own, this is for God not us"):
 * what anyone may take, under what licence, how to credit it, and how to tell us about a mistake. Short, in the About
 * page's quiet look. The downloads themselves are on each version's own page (src/app/reuse/[version], reuse-box.tsx).
 */
export default function ReusePage() {
  return (
    <InfoPage
      fallback="/"
      wash="about"
      quiet
      sections={SECTIONS.map(([id, label]) => ({ id, label }))}
      hero={
        <InfoHero kicker="Reuse" title="Take it and build your own" quiet>
          <p className="text-ink">
            Everything here that we&rsquo;re allowed to pass on is yours to take: the texts, {LIB ? "" : "our AI translations, "}the data we made and
            the code. No account, no asking. Build a reading app, a study tool, a print edition or something we haven&rsquo;t thought of.
          </p>
          <p>
            Each text keeps its own licence. Of the {n(MINE.length)} versions here, {n(COUNT.pd)} are public domain, {n(COUNT.by)} ask for credit
            (CC BY), {n(COUNT.sa)} ask for credit and the same licence on what you make from them (CC BY-SA), and {n(COUNT.no)} can&rsquo;t be passed on. Every version&rsquo;s page says which, in one line.
          </p>
        </InfoHero>
      }
    >
      <InfoSection id="texts" title="The texts" plain>
        <p>
          Every version has a <strong className="text-ink">Reuse this text</strong> link: on its work&rsquo;s page, under its name in the list of
          versions, and at the bottom of each chapter, under Sources &amp; credits. It gives you the whole version as plain text or JSON, and
          Bibles also as USFM, the standard format Bible software imports (one file per book, in a zip).
        </p>
        <p>
          The texts are the publishers&rsquo; and translators&rsquo; work, shown as published. We only fix transcription errors, apply a
          book&rsquo;s own printed errata and remove stray marks, and each fix is written down. Bibles are lined up on one verse grid so versions
          sit side by side; where a version numbers a verse its own way, the downloads keep its own number too. A text whose licence allows
          no changes gets no fixes at all: it carries a &ldquo;Shown as published&rdquo; note, and any fault we notice is listed, not changed.
        </p>
        {!LIB && (
        <p>
          The ones that can&rsquo;t be passed on are shared for non-commercial use only, or allowed only unchanged (texts under a no-changes
          licence are shown here exactly as published), shared without a formal licence, kept on this site (one AI translation), or of a public-domain status we haven&rsquo;t been able to confirm.
          Their page says which and points to the source.
        </p>
        )}
        <p>
          Want everything at once? The{" "}
          <a href={REPO_ZIP} {...ext}>
            whole project as one zip
          </a>{" "}
          (GitHub&rsquo;s own download) has every text, one file per chapter, in{" "}
          <a href={folder("data/texts")} {...ext}>
            data/texts
          </a>
          , with each version&rsquo;s licence and credit in{" "}
          <a href={file("data/catalog.json")} {...ext}>
            data/catalog.json
          </a>{" "}
          and{" "}
          <a href={file("LICENSES.md")} {...ext}>
            LICENSES.md
          </a>
          .
        </p>
        <p>
          The repository also holds the texts we don&rsquo;t offer for reuse here. Every file in data/texts keeps its own licence (not the
          code&rsquo;s AGPL), and those terms still apply to them, so leave them out of what you share unless you follow them:{" "}
          {HELD.filter((v) => !v.asPublished).map((v) => `${v.name} (${v.id})`).join("; ")}.
        </p>
        {SHOWN.length > 0 && (
          <p>
            And these, shown here exactly as published under licences that allow sharing only unchanged, with credit and not for profit
            (their source is the better place to get them, and their own terms apply to any copy):{" "}
            {SHOWN.map((v) => `${v.name} (${v.id}, ${v.license})`).join("; ")}.
          </p>
        )}
      </InfoSection>

      {!LIB && (
        <InfoSection id="ai" title="Our AI translations" plain>
          <p>
            Where we found no free translation, we made one with AI (Claude, by Anthropic), checked it against its source, and labelled it. Those
            made from public-domain sources are CC0: no rights reserved. Those made from share-alike sources are CC BY-SA 4.0. We ask, but don&rsquo;t require, that you keep
            the label &ldquo;AI translation&rdquo;. How each was made and checked, with its known limits:{" "}
            <Link href="/about/ai-translations" className={a}>
              how we make our AI translations
            </Link>
            .
          </p>
          <ul className="space-y-2 text-sm">
            {AI.map((v) => {
              const r = reuseOf(v, SITE_ORIGIN);
              const origin = sideOfWork(v.work) === SITE_SIDE ? "" : ORIGINS[sideOfWork(v.work)];
              return (
                <li key={v.id}>
                  <Link href={`${origin}/reuse/${v.id}`} prefetch={false} className={`text-ink ${a}`}>
                    {v.fillsGap ? v.name : `${workName(v.work)}, ${v.abbr}`}
                  </Link>
                  {" · "}
                  {r.ok ? (
                    <>
                      {v.license.replace(/\s*\(.*\)$/, "")}
                      {" · "}
                      {r.formats.map((f, i) => (
                        <span key={f}>
                          {i > 0 && ", "}
                          <a href={`${origin}${reuseHref(v, f)}`} download rel="nofollow" className={a}>
                            {f === "usfm" ? "USFM" : FORMAT_LABEL[f]}
                          </a>
                        </span>
                      ))}
                    </>
                  ) : (
                    "shown on this site only, not offered for reuse"
                  )}
                </li>
              );
            })}
          </ul>
        </InfoSection>
      )}

      <InfoSection id="data" title="Data we made" plain>
        <p>
          <strong className="text-ink">Verse maps.</strong> How each Bible&rsquo;s own verse numbers line up with the shared grid, one file per
          version, in{" "}
          <a href={folder("data/versification")} {...ext}>
            data/versification
          </a>
          . CC0.
        </p>
        <p>
          <strong className="text-ink">Word numbers.</strong> Our machine alignment of Strong&rsquo;s numbers to the words of several
          translations, in{" "}
          <a href={folder("data/strongs")} {...ext}>
            data/strongs
          </a>
          . CC0 for our work; the Old Testament numbers come from the Open Scriptures Hebrew Bible, CC BY 4.0, so credit it. Which versions are
          ours and which are the publishers&rsquo; own tags is in LICENSES.md, under &ldquo;Word study data&rdquo;. The exception is the
          Bhagavad Gita&rsquo;s Sanskrit (a beta, chapters 1-12 so far: data/strongs/sanskrit and data/lexicon/sanskrit-va.json): its ids,
          links and per-place meanings (gita.here.json, chosen by AI) are free to reuse with credit, and its lemmas and meanings come from the{" "}
          <a href="https://github.com/OliverHellwig/sanskrit" {...ext}>
            Digital Corpus of Sanskrit
          </a>{" "}
          (Oliver Hellwig), CC BY 4.0, so credit it. How they were made, every round included:{" "}
          <a href={folder("workbench/gita-word-numbers")} {...ext}>
            workbench/gita-word-numbers
          </a>
          . The Tao Te Ching&rsquo;s Chinese (a beta: data/strongs/ttc-zh and data/lexicon/kangxi-ttc.json) numbers each character by
          its page in the standard Zhonghua edition of the Kangxi Dictionary (as Unihan gives it), with readings and meanings from Unicode&rsquo;s{" "}
          <a href="https://www.unicode.org/charts/unihan.html" {...ext}>
            Unihan
          </a>{" "}
          (© Unicode, Inc.,{" "}
          <a href="https://www.unicode.org/license.txt" {...ext}>
            Unicode License V3
          </a>
          : keep that notice with copies). How they were placed and checked:{" "}
          <a href={folder("workbench/ttc-word-numbers")} {...ext}>
            workbench/ttc-word-numbers
          </a>
          .
        </p>
        <p>
          <strong className="text-ink">Corrections.</strong> Every error we found in a source, with the evidence, in{" "}
          <a href={folder("docs/errata")} {...ext}>
            docs/errata
          </a>
          , ready to send back to the projects we took the texts from. CC0, for our corrections only; texts shared under a share-alike licence
          keep it.
        </p>
        <p>
          <strong className="text-ink">Recordings.</strong> The human readings are LibriVox&rsquo;s, in the public domain: get them at{" "}
          <a href="https://librivox.org" {...ext}>
            librivox.org
          </a>
          . Our computer-voice recordings and their verse timings aren&rsquo;t packaged for download yet.
        </p>
      </InfoSection>

      <InfoSection id="code" title="The code" plain>
        <p>
          The whole site is open source on{" "}
          <a href={REPO} {...ext}>
            GitHub
          </a>
          , under the{" "}
          <a href="https://www.gnu.org/licenses/agpl-3.0.html" {...ext}>
            GNU AGPL v3
          </a>
          : use it, change it, run your own, as long as your version stays open source too. The tools that may help most:
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <a href={file("scripts/import-ebible.ts")} {...ext}>
              The Bible importer
            </a>
            : reads a translation from eBible.org or Door43 into one file per chapter, with its clean-up rules written out.
          </li>
          <li>
            <a href={file("scripts/check-ebible-import.mts")} {...ext}>
              The import checker
            </a>
            : compares every verse we keep with the publisher&rsquo;s own files and lists each difference.
          </li>
          <li>
            <a href={file("scripts/validate-data.ts")} {...ext}>
              The data checker
            </a>{" "}
            and{" "}
            <a href={file("scripts/suggest-versification.ts")} {...ext}>
              the verse-map helper
            </a>
            , which proposes how a version&rsquo;s numbers line up with the grid.
          </li>
        </ul>
        <p>
          The names {SITE_NAME}&trade; and its sister site&rsquo;s, and their logos, aren&rsquo;t covered by the licence: give your version its own
          name.
        </p>
      </InfoSection>

      <InfoSection id="credit" title="How to credit" plain>
        <p>
          Credit the people who made the text first: each version&rsquo;s page has the publisher&rsquo;s own credit ready to copy, with any
          notice the publisher asks every copy to carry. For a text under CC BY or CC BY-SA, that credit also says our copy was cleaned up, as
          those licences require, so copy it whole; for CC BY-SA, share what you make from it under the same licence. For a public-domain
          text, mentioning us is optional. A few names come with a rule: a changed World English Bible or Berean Standard Bible must not use
          that name.
        </p>
        <p>
          You don&rsquo;t need to ask us, and you don&rsquo;t need to tell us. But if you build something, we&rsquo;d be glad to hear about it.
        </p>
        <p>
          Others are sharing this way too. Most of our Bibles come from{" "}
          <a href="https://ebible.org" {...ext}>
            eBible.org
          </a>{" "}
          and{" "}
          <a href="https://door43.org" {...ext}>
            Door43
          </a>
          , which share their texts openly too.
        </p>
      </InfoSection>

      <InfoSection id="mistakes" title="Found a mistake?" plain>
        <p>
          Tell us, so everyone&rsquo;s copy gets better: tap or click the verse, then &ldquo;Report it&rdquo;, or send feedback below, or{" "}
          <a href={`${REPO}/issues`} {...ext}>
            open an issue on GitHub
          </a>
          . When we fix it, the downloads have the fix too.
        </p>
        <FeedbackButton className="min-h-11 rounded-xl bg-accent px-5 font-medium text-accent-ink">Send feedback</FeedbackButton>
      </InfoSection>
    </InfoPage>
  );
}

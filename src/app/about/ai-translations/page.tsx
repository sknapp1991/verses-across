import type { Metadata } from "next";
import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import { FeedbackButton } from "@/components/feedback-dialog";
import { ORIGINS, SITE_SIDE } from "@/lib/site";
import { pageMetadata } from "@/lib/page-meta";
import { InfoHero, InfoPage, InfoSection } from "@/components/info-page";
import { AI_TRANSLATIONS, CC0_SCOPE, CC0_URL, REPO, repoFile, SHARE_ALIKE_NOTE, WORD_LINKS } from "@/lib/ai-translation-methods";

export const metadata: Metadata = pageMetadata({
  title: "How we make our AI translations",
  description:
    "The rules we follow for the AI translations on Verses Across, and for each of them: its source, whether a brief was written, how much of it was checked against the source, and its known limits.",
  path: "/about/ai-translations",
  type: "article",
});

const a = "underline underline-offset-2 hover:text-ink";
const SECTIONS = [
  ["rules", "The rules"],
  ["some-only", "Rules for some only"],
  ["each", "Each translation"],
  ["word-links", "Word links"],
  ["machine-check", "The machine comparison"],
  ["labels", "How they are labelled"],
  ["report", "Report an error"],
  ["corrections", "Our corrections: CC0"],
] as const;
const N = AI_TRANSLATIONS.length;
const ext = { target: "_blank", rel: "noopener noreferrer", className: a } as const;

/**
 * How we make our AI translations (the owner's ask, Dec 29): numbered plain rules, then one row per translation, built
 * only from the written records (src/lib/ai-translation-methods.ts says where each comes from). A Verses Across page, in
 * the About page's quiet look; Library Across sends visitors on, as /differences does.
 */
export default function AiTranslationsPage() {
  if (SITE_SIDE !== "scriptures") permanentRedirect(`${ORIGINS.scriptures}/about/ai-translations`); // a Verses Across page
  return (
    <InfoPage
      fallback="/about"
      wash="about"
      quiet
      sections={SECTIONS.map(([id, label]) => ({ id, label }))}
      hero={
        <InfoHero kicker="About Verses Across" title="How we make our AI translations" quiet>
          <p className="text-ink">
            {N} of the versions on Verses Across are our own AI translations. This page says how they were made and how
            much of each was checked, from our own working records. The records are not equally thorough: where one is
            thin, we say so.
          </p>
          <p>
            Every one was translated by Claude (Anthropic&rsquo;s AI model). None has been checked by a human translator.
            They can contain mistakes: for anything important, compare with the original text or a human translation.
          </p>
        </InfoHero>
      }
    >
      <InfoSection id="rules" title="The rules" plain>
        <p>These hold for all {N} of them; exceptions are named in the rule.</p>
        <ol className="list-decimal space-y-2 pl-6">
          <li>
            We make an AI translation where we found no free translation of the whole text in that language, or to fill a
            book that our copy of an old Bible lacks. Older translations of the Deuterocanon do exist in all five of those
            languages (Luther translated these books, Diodati&rsquo;s 1641 Bible and full Synodal Bibles printed them, and
            free older ones exist in Spanish and French); ours fill the column of the edition we carry, which lacks them, in
            its style. The exception is Mencius: James Legge&rsquo;s complete English
            translation exists (we carry only its first part), and ours is a new, plain one.
          </li>
          <li>
            We translate from a text that is public domain or under an open licence. The credits at the end of every
            chapter name that source and link to it.
          </li>
          <li>The translator is Claude (Anthropic&rsquo;s AI model).</li>
          <li>
            The translation keeps the source&rsquo;s divisions: one verse for each verse or paragraph of the source, with
            the same numbers, so the two line up.
          </li>
          <li>
            The source text is on the site too, so you can read the two side by side. One exception: the Greek of the
            Letter of Jeremiah (Baruch 6) is not on the site yet, so that chapter of the Deuterocanon translations has no
            source beside it.
          </li>
          <li>
            An AI translation is always a separate version, never mixed into a human translation, and it is always labelled
            as an AI translation (see below).
          </li>
          <li>
            Every check we record was done by AI reviewers or by scripts. No human translator has checked any of them.
          </li>
          <li>
            We write down how much of each was checked, and say so here, including where the answer is &ldquo;none
            recorded&rdquo;.
          </li>
          <li>
            If the source is public domain, the translation is released under{" "}
            <a href={CC0_URL} {...ext}>
              CC0 1.0
            </a>{" "}
            (no rights reserved; credit appreciated). If the source is share-alike, the translation is CC BY-SA 4.0, as its
            source. The hadith trial is not released for reuse elsewhere.
          </li>
        </ol>
      </InfoSection>

      <InfoSection id="some-only" title="Rules for some only" plain>
        <p>These were written down for some of the translations, not all. Each says which.</p>
        <ul className="ip-list">
          <li>
            <strong className="text-ink">Match an existing Bible&rsquo;s style.</strong> For the five Deuterocanon
            translations only: the vocabulary, spelling and the rule for the divine name are taken from the Bible whose
            column they fill, as it renders the Greek in its own New Testament.
          </li>
          <li>
            <strong className="text-ink">Don&rsquo;t copy another translation.</strong> Written into the brief for the
            German, Italian and Russian Deuterocanon (not to reproduce from memory the translation of these books printed
            in that Bible&rsquo;s full editions), the Huainanzi (not to read or borrow from any modern English translation) and the hadith (from the
            Arabic only, without the copyrighted English translations).
          </li>
          <li>
            <strong className="text-ink">Translate what the source on our site says.</strong> For the five Deuterocanon
            translations: other readings go in chapter notes, and where the Greek has an evident slip, the translation keeps
            the sense and a chapter note says what the Greek has. For 1-3 Meqabyan and the Sinodos: the verse translates the
            Ge&apos;ez as it stands (an obvious one-letter slip of a common word may be read as meant), and suggested
            corrections go only in chapter notes. For the Qalēmentos: translate what the French says, with corrections
            only in chapter notes.
          </li>
          <li>
            <strong className="text-ink">Added words in [square brackets].</strong> For 1-3 Meqabyan, the Sinodos, the
            Galilee discourse, the Qalēmentos and the Huainanzi.
          </li>
          <li>
            <strong className="text-ink">Never drop or add a negative.</strong> A written rule for the second pass of 1-3
            Meqabyan, the Sinodos and the Galilee discourse; the Russian Deuterocanon reviewers&rsquo; checklist named lost
            negations too.
          </li>
          <li>
            <strong className="text-ink">Check every number.</strong> For the five Deuterocanon translations: every number
            written in tens of thousands (myriads, 28 places) was checked against the Greek.
          </li>
          <li>
            <strong className="text-ink">Test the reviewers.</strong> For the Russian Deuterocanon (December 28): the first
            two reviews came back fast with few changes, so 77 errors were planted at random across all its parts and those
            two parts were reviewed again by new reviewers. All 77 plants were caught. In the December 29 second pass, about
            40 errors were planted before each full check of the Spanish, French and German Deuterocanon, the Mencius, the
            Popol Vuh and the Huainanzi; the table gives each result. The Huainanzi&rsquo;s reviewers caught 33 of 40, below
            the 90% set beforehand.
          </li>
          <li>
            <strong className="text-ink">A final random sample.</strong> For the Italian and Russian Deuterocanon
            (December 28): after all fixes, a new reviewer read 200 random verses against the Greek and found 0 errors. That
            puts the remaining error rate at about 1.5% or less (95% confidence); it does not show there are none. In the
            December 29 second pass: 200 random verses each for the Spanish, French and German Deuterocanon, the Mencius
            and the Huainanzi, and all 160 paragraphs of the Popol Vuh (which passed on the third round); the table gives
            each result.
          </li>
        </ul>
      </InfoSection>

      <InfoSection id="each" title="Each translation" plain wide>
        <p className="ip-measure">
          <strong className="text-ink">Written brief:</strong> &ldquo;Yes&rdquo; means a brief or style guide was written
          before translating and its rules are on record; &ldquo;Thin&rdquo; means only a short policy is on record.{" "}
          <strong className="text-ink">Checked:</strong> &ldquo;Every verse&rdquo; means every verse was read again
          against the source by a reviewer who had not translated it; &ldquo;(plant bar missed)&rdquo; means the reviewers
          caught fewer of the planted test errors than the 90% set beforehand; &ldquo;Sample&rdquo; means only part was, or that every verse was read but the final random sample has not yet passed the bar set beforehand. Our
          records name the translator as Claude; the work log adds which Claude model only for the Italian and Russian
          Deuterocanon (an Opus helper ran each) and the Huainanzi.
        </p>
        <div role="region" aria-label="Each AI translation" tabIndex={0} className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[60rem] border-collapse text-left text-sm leading-snug">
            <thead className="bg-raised text-ink">
              <tr>
                <th scope="col" className="p-2 font-semibold">Translation</th>
                <th scope="col" className="p-2 font-semibold">Translated from</th>
                <th scope="col" className="p-2 font-semibold">Model</th>
                <th scope="col" className="p-2 font-semibold">Written brief</th>
                <th scope="col" className="p-2 font-semibold">Checked against the source</th>
                <th scope="col" className="p-2 font-semibold">Known limits</th>
                <th scope="col" className="p-2 font-semibold">Licence</th>
              </tr>
            </thead>
            <tbody>
              {AI_TRANSLATIONS.map((r) => (
                <tr key={r.id} id={`t-${r.id}`} className="border-t border-line align-top">
                  <th scope="row" className="p-2 font-medium text-ink">
                    {r.title}
                    <span className="mt-1 block text-xs font-normal text-faint">Added {r.added}</span>
                    {r.record && (
                      <a href={repoFile(r.record.path)} {...ext} className={`${a} mt-1 block text-xs font-normal`}>
                        {r.record.label}
                      </a>
                    )}
                  </th>
                  <td className="p-2">{r.source}</td>
                  <td className="p-2">{r.model}</td>
                  <td className="p-2">
                    <strong className="text-ink">{r.spec}.</strong> {r.specNote}
                  </td>
                  <td className="p-2">
                    <strong className="text-ink">{r.check}.</strong> {r.checkNote}
                  </td>
                  <td className="p-2">{r.limits}</td>
                  <td className="p-2">{r.licence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </InfoSection>

      <InfoSection id="word-links" title="Word links (word numbers)" plain>
        <p>
          In some of our AI translations you can tap a word, or the small number after it when &ldquo;Original-word
          numbers&rdquo; is on, to see the word it translates in the original language, that word&rsquo;s dictionary form,
          a number that is the same wherever the word appears (Strong&rsquo;s number where it has one), and a definition.
          These links are made and checked by AI. The plan for other texts is in{" "}
          <a href={repoFile("docs/word-numbers-plan.md")} {...ext}>
            docs/word-numbers-plan.md
          </a>
          .
        </p>
        <ul className="ip-list">
          {WORD_LINKS.map((w) => (
            <li key={w.id} id={`w-${w.id}`}>
              <strong className="text-ink">{w.title}.</strong> {w.made} {w.check} {w.limits}{" "}
              <a href={repoFile(w.record.path)} {...ext}>
                {w.record.label}
              </a>
              .
            </li>
          ))}
        </ul>
      </InfoSection>

      <InfoSection id="machine-check" title="The machine comparison" plain>
        <p>
          On December 25, 2026, 11 of the {N} were compared with their sources by machine (every one except the Italian and
          Russian Deuterocanon, which were made after it). Two open multilingual models (bge-m3 and LaBSE) scored each verse
          against its source verse and flagged the ones that matched poorly, or matched another verse better. A flag is a
          lead to look at, not a verdict.
        </p>
        <ul className="ip-list">
          <li>Galilee discourse 0 of 16 flagged; Popol Vuh 0 of 160; Qalēmentos 1 of 552 and Huainanzi 2 of 819, all judged faithful; Mencius 2 of 259.</li>
          <li>
            Spanish, French and German Deuterocanon: 11, 18 and 18 verses flagged, of the 3,981 the check could pair with the
            Greek (the 4,082 less the Letter of Jeremiah, whose Greek is not on the site yet, and 28 verses
            with lettered numbers such as 1:1a).
          </li>
          <li>
            The 30 flags that a local model called mistranslations (from these and the hadith) were then judged by Claude:
            none was a real error. Two slightly loose renderings were noted: the Spanish of Sirach 25:4, and Bukhari 1:47
            in the hadith (since trimmed).
          </li>
          <li>
            Hadith: 23 of its 24 flags were verses whose chain of narrators is shortened. The version&rsquo;s note now says
            so.
          </li>
          <li>
            1-3 Meqabyan and the Sinodos: the models cannot really read Ge&apos;ez, so their flags mean little. These books
            rely on the full second pass described above.
          </li>
        </ul>
        <p>
          That comparison came before the December 29 checks. Those added a cross-family check by a local model of
          another family (not Claude), with every flag ruled by a Claude reviewer; each row of the table says how it went.
        </p>
        <p>
          The script is{" "}
          <a href={repoFile("scripts/audit/ai-translation-check.py")} {...ext}>
            scripts/audit/ai-translation-check.py
          </a>
          .
        </p>
      </InfoSection>

      <InfoSection id="labels" title="How they are labelled" plain>
        <ul className="ip-list">
          <li>
            In the reader, an AI translation has an <strong className="text-ink">AI translation</strong> badge beside its
            name over its column, and its full name says &ldquo;AI translation&rdquo;.
          </li>
          <li>
            The credits at the end of each chapter give its name, licence, source and a link to the source. Book pages,
            printouts and side-by-side views add &ldquo;AI translation&rdquo; after its name.
          </li>
          <li>
            The Deuterocanon translations appear only in the column of the Bible they fill (Reina-Valera 1909, Louis Segond
            1910, Luther Bible 1912, Diodati, Synodal), only for those seven books, and only after you press &ldquo;Show our
            AI translation into Spanish&rdquo; (or that column&rsquo;s language); the column then says it is &ldquo;Not part of&rdquo; that Bible. They are not offered in
            the version picker.
          </li>
          <li>The hadith opens in Arabic alone; the English is added from the version picker.</li>
        </ul>
      </InfoSection>

      <InfoSection id="report" title="Report an error" plain>
        <p>
          The quickest way: tap or click the verse, then &ldquo;Report it&rdquo; at the bottom of its menu. The verse and
          versions are filled in for you. Or send feedback here, no account needed:
        </p>
        <FeedbackButton className="min-h-11 rounded-xl bg-accent px-5 font-medium text-accent-ink">Send feedback</FeedbackButton>
        <p className="text-sm">
          You can also{" "}
          <a href={`${REPO}/issues`} {...ext}>
            open an issue on GitHub
          </a>
          , or email{" "}
          <a href="mailto:feedback@versesacross.com" className={a}>
            feedback@versesacross.com
          </a>
          . It helps to say which verse, what the source says, and what you think it should say.
        </p>
      </InfoSection>

      <InfoSection id="corrections" title="Our corrections: CC0" plain>
        <p>
          Many public-domain texts here were corrected by us: OCR mistakes fixed against the page images, printed errata
          applied, stray marks removed. Our corrections to public-domain texts (the errata lists, fix logs and correction
          data we made) are dedicated to the public domain under{" "}
          <a href={CC0_URL} {...ext}>
            CC0 1.0
          </a>
          . {CC0_SCOPE} {SHARE_ALIKE_NOTE}
        </p>
        <p>
          The licence of every text is on the{" "}
          <Link href="/about" className={a}>
            About page
          </Link>{" "}
          and in{" "}
          <a href={repoFile("LICENSES.md")} {...ext}>
            LICENSES.md
          </a>
          .
        </p>
      </InfoSection>
    </InfoPage>
  );
}

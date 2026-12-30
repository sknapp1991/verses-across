import type { Metadata } from "next";
import Link from "next/link";
import { FeedbackButton } from "@/components/feedback-dialog";
import { ORIGINS, SITE_NAME, SITE_SIDE } from "@/lib/site";
import { pageMetadata } from "@/lib/page-meta";
import { Fact, InfoHero, InfoPage, InfoSection } from "@/components/info-page";
import { LISTING } from "@/lib/open-groups";
import { SocialRow } from "@/components/social-row";
import { SupportBlock } from "@/components/support-block";
import { SUPPORT_URL } from "@/lib/support";
import { CC0_SCOPE, CC0_URL, SHARE_ALIKE_NOTE } from "@/lib/ai-translation-methods";

const LIB = SITE_SIDE === "library";

export const metadata: Metadata = pageMetadata({
  title: "About, terms and privacy",
  description: `Who makes ${SITE_NAME}, the terms of use, privacy, and credits for every text.`,
  path: "/about",
});

const REPO = "https://github.com/sknapp1991/verses-across";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <InfoSection id={sectionId(title)} title={title} plain>
      {children}
    </InfoSection>
  );
}

const a = "underline underline-offset-2 hover:text-ink";

/**
 * About, terms and privacy, on both sites. The facelift (my brother, hub 9a91230c; src/components/info-page.tsx), then
 * toned down (same hub: "keep the about toned down though"): the slim top bar with Share, a faint wash at the top only,
 * four quiet fact cards (two lead to their parts), plain section heads beside the rail on a computer. Every privacy item stays in full view (searchable, nothing folded). Every
 * word as it was.
 */
export default function AboutPage() {
  return (
    <InfoPage
      fallback="/"
      wash="about"
      quiet
      sections={SECTIONS.map((t) => ({ id: sectionId(t), label: t }))}
      hero={
        <InfoHero
          kicker="About, terms and privacy"
          title={<>About {SITE_NAME}&trade;</>}
          quiet
        >
          {LIB ? (
            <p className="text-ink">
              Library Across lets you read the classic books (novels, poetry, drama, children&rsquo;s books, Freethought and
              Psychology) with read-aloud, word help and notes. It is the sister site of{" "}
              <a href={ORIGINS.scriptures} className={a}>
                Verses Across
              </a>
              , which keeps the world&rsquo;s scriptures. It is free, and always will be: no ads, no purchases, no account.
            </p>
          ) : (
            <p className="text-ink">
              Verses Across lets you read the world&rsquo;s scriptures side by side, in many languages. Its sister site{" "}
              <a href={ORIGINS.library} className={a}>
                Library Across
              </a>{" "}
              keeps the classic books. It is free, and always will be: no ads, no purchases, no account.
            </p>
          )}
          {/* the promises in four words, quietly (one muted colour, no lift), the last two a way to the part that says more */}
          <div className="ip-facts ip-facts-4 ip-facts-quiet pt-1">
            <Fact hue="gold" big="Free" small="and always will be" />
            <Fact hue="teal" big="No ads" small="no purchases, no account" />
            <Fact to="privacy" hue="blue" big="Private" small="no cookies or tracking" />
            <Fact to="copyright-and-license" hue="violet" big="Open" small="source, under the AGPL" />
          </div>
        </InfoHero>
      }
      after={<SocialRow />}
    >
        <Section title="Copyright and license">
          <p>
            <strong className="text-ink">© 2026 {SITE_NAME}</strong>
          </p>
          <p>
            The app&rsquo;s code is free software under the{" "}
            <a href="https://www.gnu.org/licenses/agpl-3.0.html" target="_blank" rel="noopener noreferrer" className={a}>
              GNU Affero General Public License v3.0
            </a>{" "}
            or later. You may use, change and share it, as long as your version stays open source under the same license.
            The code is on{" "}
            <a href={REPO} target="_blank" rel="noopener noreferrer" className={a}>
              GitHub
            </a>
            .
          </p>
          <p>
            The names Verses Across&trade; and Library Across&trade; and their logos are trademarks and are not covered by that license. If you
            share a modified version, please give it its own name and logo.
          </p>
          <p>
            Want to build your own? Take the texts, our data and the code:{" "}
            <Link href="/reuse" className={a}>
              what you can take, and how to credit it
            </Link>
            .
          </p>
          <p>
            Looking for a text in your own language? Every language here has its own page, with what each version covers and where to start:{" "}
            <Link href="/languages" className={a}>
              all the languages
            </Link>
            .
          </p>
        </Section>

        <Section title="The texts and recordings">
          {LIB ? (
            <>
              <p>
                The books are public domain in the United States, almost all from Project Gutenberg; each one is credited, with
                a link to its source, at the bottom of every chapter. The texts are shown as published: we don&rsquo;t change
                the wording, except to correct transcription errors against the printed page, apply a book&rsquo;s own printed errata and fix plain misprints.
              </p>
              <p>
                <strong className="text-ink">Audio.</strong> The human readings (Pride and Prejudice, Moby-Dick, Alice&rsquo;s
                Adventures in Wonderland and other books where a reading exists) are by LibriVox volunteers, and each one names
                its reader; LibriVox recordings are in the public domain (
                <a href="https://librivox.org" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
                  librivox.org
                </a>
                ). We cut them into chapters and leave out the spoken LibriVox introductions, so each chapter starts with the
                text. A few books are read by a computer voice (Kokoro, an open text-to-speech model), named as such in the voice
                menu. Where there is no recording, your phone or computer&rsquo;s own built-in voice reads the text aloud.
              </p>
            </>
          ) : (
            <>
          <p>
            The scriptures are not ours. Every text is public domain, shared under an open licence by its translators
            and publishers, or free to use on a site like this one, and each one is credited, with a link to its source, at the bottom of every chapter. A few are
            shared for non-commercial use only: the William Davidson Talmud, the Hebrew Midrash Rabbah (Torat Emet) and
            Eliyahu Touger&rsquo;s Mishneh Torah (Moznaim), all via Sefaria, Julio Cort&eacute;s&rsquo;s Spanish Quran (from
            Tanzil) and the Bah&aacute;&rsquo;&iacute; writings (&copy; Bah&aacute;&rsquo;&iacute; International Community). Dr. Sant Singh
            Khalsa&rsquo;s Guru Granth Sahib is freely shared without a formal licence. Please respect each text&rsquo;s own licence if
            you copy it.
          </p>
          <p>
            The texts are shown as published: we don&rsquo;t change the wording, except to correct transcription errors against the printed page, apply a book&rsquo;s own printed errata and fix plain misprints. Every translation is the work of
            its human translators, with one clearly marked exception below.
          </p>
          <p>
            <strong className="text-ink">AI translations.</strong> For a few texts we found no free English translation, or
            only part of one. For those we made an English version with AI (Claude, by Anthropic), currently{" "}
            <em>Mencius</em> (James Legge&rsquo;s complete translation exists, but we carry only its first part; ours is a new, plain one), the <em>Huainanzi</em> (from the Chinese), the complete <em>Popol Vuh</em>, 1-3 <em>Meqabyan</em> and three parts of the <em>Sinodos</em> of the Ethiopian Bible (from the Ge&apos;ez), its Galilee discourse (from Guerrier&apos;s French) and books 1-3 of the 7 of its <em>Clement</em> (from Grébaut&apos;s French; book 3 stops at chapter 10, where the published instalments of his translation that we have end), and the start of each Hadith collection (a trial: book 1, or its first 50 hadith). Where our copy of an old Bible lacks a book, we may also offer our own AI translation of it in that Bible&apos;s language, so far the Deuterocanon in Spanish, French, German, Italian and Russian, in the style of the Reina-Valera 1909, the Louis Segond 1910, the Luther Bible 1912, the Diodati and the Russian Synodal (from the Greek Septuagint); it appears in that column only when you ask for it, marked &ldquo;Not part of&rdquo; that Bible. These are always separate versions, never mixed into a
            human translation: each is named &ldquo;AI translation&rdquo;, carries an <strong className="text-ink">AI</strong>{" "}
            badge above its column, and sits beside the text it was translated from so you can compare (one exception: the Greek of the Letter of Jeremiah is not on the site yet).
            They can contain mistakes. We may add more where nothing else exists, always labelled the same way.{" "}
            <Link href="/about/ai-translations" className={a}>
              How we make and check them
            </Link>
            , one by one.
          </p>
          <p>
            <strong className="text-ink">Audio.</strong> The human readings (nearly all of the King James Version, and other Bibles and
            books where a reading exists) are by LibriVox volunteers; LibriVox recordings are in the public domain (
            <a href="https://librivox.org" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
              librivox.org
            </a>
            ). We cut them into chapters and leave out the spoken LibriVox introductions, so each chapter starts with the text.
            The other recorded voices are computer voices (Kokoro and, for one Greek voice, Piper, both open text-to-speech
            models). Where there is no recording, your
            phone or computer&rsquo;s own built-in voice reads the text aloud.
          </p>
            </>
          )}
        </Section>

        <Section title="Terms of use">
          <ul className="ip-list">
            <li>You are welcome to use {SITE_NAME} for {LIB ? "reading, study, teaching" : "personal study, teaching, worship"} and sharing.</li>
            <li>
              It is provided &ldquo;as is&rdquo;, without warranty of any kind. We work hard to keep texts, verse numbers
              and audio accurate, but mistakes can happen. Check an authoritative printed edition for anything important.
            </li>
            <li>
              AI translations and computer-voice audio are made by a computer and can contain mistakes. Compare with the
              original-language text or a human translation for anything important.
            </li>
            <li>
              Answers from the helper (an AI, usually Anthropic&rsquo;s Claude) are generated by a computer and can be wrong. They are not religious, legal,
              medical or professional advice.
            </li>
            {!LIB && <li>Study group chat is for ages 13 and up.</li>}
            <li>Please don&rsquo;t misuse the service, for example by flooding it with automated requests.</li>
            <li>We may change or improve the app, and these terms, at any time.</li>
          </ul>
        </Section>

        <Section title="Privacy">
          <ul className="ip-list">
            <li>There are no accounts, ads, cookies or tracking.</li>
            {SUPPORT_URL && (
              <li>
                If you choose to support us (under Contact), you pay on Stripe&rsquo;s own page: we never see your card, and
                Stripe&rsquo;s privacy policy applies there. This site loads nothing from Stripe.
              </li>
            )}
            <li>
              <strong className="text-ink">Private mode.</strong> Apart from the anonymous totals below, nothing is collected unless you send it
              (for example a feedback report or a question to the helper). To switch even that off, turn on Private mode (Settings, from the menu ☰ on a phone or Display options on a computer, then Privacy): the helper, the
              feedback form, the anonymous counts, {LIB ? "sync and study groups" : "sync, study groups, the daily verse notification and the testers’ chat"} stop, and nothing leaves your device, except two requests that only remove something: leaving a study group, and taking back a note you shared to one. Each sends the group&rsquo;s id, your member key for that group and, for a take-back, the message&rsquo;s id; like any request, it also reaches our server with your IP address.
            </li>
            <li>
              When you open or hover over a name in one of the helper&rsquo;s answers (a person or place in blue), your browser asks Wikipedia for
              it directly, so Wikipedia (and Wikimedia, for the picture) sees that name and your IP address, as with any website
              you visit. The short description shown is Wikipedia&rsquo;s (CC BY-SA 4.0). If Wikipedia has no
              article for a name, the name and the text around it are sent to Google Gemini (or GPT-OSS on Cloudflare Workers AI) for
              a short AI note instead.
            </li>
            <li>
              We count, anonymously, how many visit each day and how often chapters are read, read-along audio is played, versions are downloaded and
              articles are opened: only daily totals per site (visits), per work, version and language, and per article (those pick the
              articles&rsquo; &ldquo;Most read&rdquo; shelf). Nothing about you is stored with them (no IP address, no ID, no
              cookie), so the totals can&rsquo;t be linked to anyone.
            </li>
            <li>
              Your notes, highlights, bookmarks, plans and settings are stored only on your device. We never see them. Clearing
              your browser data deletes them.
            </li>
            <li>
              Offline downloads (versions and read-along audio you save to read or listen without a signal) are stored only
              on your device. Downloading them sends nothing about you; you can delete them at any time.
            </li>
            {!LIB && (
              <li id="notification-privacy" className="scroll-mt-20">
                <strong className="text-ink">Daily verse notification.</strong> Off unless you turn it on (Settings, then
                Notifications). To send it, we keep your browser&rsquo;s notification address for this device, the hour you
                picked, your time zone, the day you turned it on and the last day it was sent, nothing about you. The notification itself carries no information about you; your
                device shows the day&rsquo;s verse. Turning it off (in Settings, from the notification, or with Private mode)
                deletes them (if you&rsquo;re offline at that moment, they&rsquo;re deleted at the next send). Your browser&rsquo;s push service (Google, Apple, Mozilla or Microsoft) delivers it.
              </li>
            )}
            <li>
              Progress, goals and badges (reading and listening time, verses and chapters read, streaks) are worked out
              and stored on your device too.
            </li>
            <li>
              <strong className="text-ink">Sync (optional).</strong> If you turn on sync, your study data, progress, goals,
              plans, some settings, articles and reflection answers, and your study groups (with their member keys) are locked (encrypted) on your device with your private sync code before they are
              uploaded. We store only that locked copy and can&rsquo;t read it; without the code it&rsquo;s meaningless. You
              can delete it from the server at any time (My Study → Sync).
            </li>
            <li>
              <strong className="text-ink">Study groups (optional).</strong> In a group you join, the other members see the
              name you choose and, unless you turn it off, your streak, reading time and chapters this week, your progress
              in the group&rsquo;s book (chapters studied and chapters listened to) and a scorecard: your level, badges and
              totals (chapters read, heard and studied, best streak, time, books finished, traditions explored). Badges can
              show other activity too, such as notes, highlights, favourites, articles read, reflections, plans and goals
              finished and groups joined (never what you wrote). If you turn it on, they also see the chapter you&rsquo;re
              reading. This is encrypted with the
              group&rsquo;s code, so only people with the code can see it. Leaving a group removes your card. Messages in a
              group&rsquo;s chat are encrypted the same way before they leave your device; a whisper (/w) is encrypted so
              only you and the person you whisper to can read it. The server keeps a group&rsquo;s newest 300 messages
              (it shows none older than 90 days and removes them the next time someone writes; a group that moved to a new code
              takes no more messages, so its old chat stays stored, still unreadable to us, though never shown past 90 days), can&rsquo;t read any of
              them, and sees only when each was sent, by which anonymous member number, and to whom a whisper goes.
              Messages stay after you leave a group. A note you send to a group (Send to a group, under a note) is a chat message like the others, encrypted the same way; you can take it back, which deletes its words from the server, though anyone who already saw it may have read it (taking back is limited to 20 messages a day per person and 20 a minute per network, and can be refused for up to 90 days if a group has had very many messages taken back). We then keep a record of it without its words for 90 days: the message&rsquo;s id, when it was sent and taken back, the sender&rsquo;s anonymous member number, a whisper&rsquo;s recipient, and a fingerprint of it. That lets anyone who was in the group when it was taken back (someone removed from the group too; for a whisper, only the person it was sent to) still report it, even after closing the app: when they open the chat, it shows the newest 50 of these records that concern them (who took it back and when it was sent, never its words) until they dismiss them, and a report of a taken-back message also keeps the sender&rsquo;s anonymous member number; after 90 days the record is ignored, and it is removed the next time anyone in the group takes a message back. A report of it keeps its words only if the reporter ticked the box, for 90 days from the report (reports and these records age separately). If you report a message, we keep the reason, your note, and the
              message&rsquo;s words only if you tick the box, for 90 days, with a scrambled form of your member number so each
              person counts once.
            </li>
            <li>
              <strong className="text-ink">Open groups (optional).</strong> A group&rsquo;s leader can list it in the open groups
              directory (Find a group), so anyone can find it and join. For a listed group the server keeps what the leader
              types for the listing (its name, tradition, book, plan and description, shown to everyone), the group&rsquo;s
              code (handed to someone only when they tap Join, to at most {LISTING.joinsPerHour} different people an hour, and
              never shown in the list), and counts worked out from the storage list: how many people are in it and the day
              someone was last there. Nothing encrypted is opened to list a group. Anyone who gets an open group&rsquo;s code
              from the directory can read the members&rsquo; cards and the chat from the last {LISTING.chatDays} days, even
              without showing up as a member. Taking a group out of the directory forgets its code, but people who already
              have it keep it. Reports of a listing are anonymous: we keep the reason and the note, and a scrambled (hashed)
              form of the reporter&rsquo;s network address (an IPv4 address, or the first half of an IPv6 one) mixed with
              the listing, only so one person counts once; never the address itself. To stop floods, new listings are counted
              per person the same way, for that day only ({LISTING.newPerDay} a day at most). When you tap Join, the same
              kind of scrambled form of your network address is kept with the time for about {LISTING.joinKeepMin / 60} hours,
              only to count how many different people were given a group&rsquo;s code in the last hour.
            </li>
            {!LIB && (
              <li>
                <strong className="text-ink">Testers&rsquo; chat (optional).</strong> If you post in the Android testers&rsquo; chat
                (/testers), the display name you pick and your messages are stored and shown to everyone with the chat&rsquo;s link, and
                deleted after 30 days. To stop abuse we keep a random ID from your browser and a scrambled (hashed) form of your IP
                address with each message, used only to block someone and never shown.
              </li>
            )}
            <li id="helper-privacy" className="scroll-mt-20">
              When you ask the helper a question, your question, the earlier questions and answers in that conversation,
              where you are in the app (the chapter and versions on screen), a verse you attach (&ldquo;Ask about this
              verse&rdquo;) and the text of the chapter on screen are sent to Anthropic&rsquo;s Claude to get an answer. As a
              backup, when Claude is unavailable or busy, they go to Google Gemini or to OpenAI&rsquo;s open model (GPT-OSS)
              on Cloudflare Workers AI instead. We don&rsquo;t store the conversation: it stays in your browser tab and is gone when you close
              it. Don&rsquo;t include personal information you want to keep private.
            </li>
            <li>
              Cross references (&ldquo;similar verses&rdquo;) are worked out in advance and stored with the app; looking
              them up sends nothing about you anywhere.
            </li>
            <li>
              If you send feedback, we receive what you write (anonymously: no name or email is asked for) and (unless you untick
              it) the page you were on, the verse and versions on screen, your device and browser type, your reading
              settings and any recent error messages. You can see all of it before sending. We store reports privately and
              email a copy to the maintainer&rsquo;s inbox, use them only to fix and improve {SITE_NAME}, and never share or sell them. Ask us and we&rsquo;ll delete
              yours:{" "}
              <a href="mailto:privacy@versesacross.com" className={a}>
                privacy@versesacross.com
              </a>
              .
            </li>
            <li id="delete-data" className="scroll-mt-20">
              <strong className="text-ink">Deleting your data.</strong> No account is needed to ask. Feedback reports: email{" "}
              <a href="mailto:privacy@versesacross.com" className={a}>
                privacy@versesacross.com
              </a>{" "}
              with roughly what you sent and when, and we&rsquo;ll delete it within 30 days. Your locked sync copy (with your study groups):
              delete it yourself in My Study → Sync. A note you shared to a group: take it back from the note or from its ⋯ menu in the chat. Kept only for a set time, then deleted automatically:{!LIB && " testers’ chat posts after 30 days and"} reports
              of a group message after 90 days; group chat messages, which we can&rsquo;t read, stop being shown after 90 days. Helper
              conversations are never stored. The anonymous counts can&rsquo;t be deleted for one person, because nothing in them points to you;
              Private mode stops them.
            </li>
            <li>
              Like every website, our host (Cloudflare) briefly handles standard technical data such as your IP address, to
              deliver pages and to limit abuse.
            </li>
            {!LIB && (
            <li>
              The Android app is this same website in an app window, so everything above applies to it too. The only
              permission it asks for is to show notifications, and it collects nothing extra.
            </li>
            )}
          </ul>
        </Section>

        <Section title="Contact">
          <p>
            Found a mistake in a text, a problem with the audio, or a bug? Or have an idea? Tell us, no account needed:
          </p>
          <FeedbackButton className="min-h-11 rounded-xl bg-accent px-5 font-medium text-accent-ink">Send feedback</FeedbackButton>
          <p className="text-sm">
            The quickest way to report a problem with one verse: tap or click the verse, then &ldquo;Report it&rdquo; at the
            bottom of its menu. The verse and versions are filled in for you. You can also{" "}
            <a href={`${REPO}/issues`} target="_blank" rel="noopener noreferrer" className={a}>
              open an issue on GitHub
            </a>
            , or email{" "}
            <a href="mailto:feedback@versesacross.com" className={a}>
              feedback@versesacross.com
            </a>
            .
          </p>
          <ul className="space-y-1 text-sm">
            <li>
              Something not working, or need help:{" "}
              <a href="mailto:support@versesacross.com" className={a}>
                support@versesacross.com
              </a>
            </li>
            <li>
              Privacy and your data:{" "}
              <a href="mailto:privacy@versesacross.com" className={a}>
                privacy@versesacross.com
              </a>
            </li>
            <li>
              Anything else, including business:{" "}
              <a href="mailto:contact@versesacross.com" className={a}>
                contact@versesacross.com
              </a>
            </li>
          </ul>
          <p className="text-sm">
            Our corrections to public-domain texts (the errata lists, fix logs and correction data we made) are dedicated
            to the public domain under{" "}
            <a href={CC0_URL} target="_blank" rel="noopener noreferrer" className={a}>
              CC0 1.0
            </a>
            . {CC0_SCOPE} {SHARE_ALIKE_NOTE}
          </p>
          <SupportBlock />
        </Section>
    </InfoPage>
  );
}

/** The parts, in order; down here so the first "The texts and recordings" in this file is its section (scripts/test-library-fixes.mts reads the file). */
const SECTIONS = ["Copyright and license", "The texts and recordings", "Terms of use", "Privacy", "Contact"];
const sectionId = (title: string) => title.toLowerCase().replace(/[^a-z]+/g, "-");

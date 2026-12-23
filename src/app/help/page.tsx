import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-meta";
import { BackLink, PageChrome } from "@/components/page-chrome";

export const metadata: Metadata = pageMetadata({
  title: "Need to talk to someone?",
  description: "Free, confidential help, any time: crisis lines in the US, Canada and most other countries, and what to do in an emergency.",
  path: "/help",
});

/**
 * /help (Dec 22): where the Ask AI helpline card (src/lib/helper/care.ts) leads. A plain static page with no requests
 * of its own, so it works in Private mode and offline once seen. Keep it short, calm and practical; no scripture here.
 */
const a = "font-medium text-accent underline underline-offset-2";

export default function HelpPage() {
  return (
    <main className="h-app overflow-y-auto bg-paper text-muted">
      <PageChrome fallback="/" />
      <div className="mx-auto max-w-2xl space-y-6 px-4 pb-16 pt-8 leading-relaxed md:px-8">
        <header className="space-y-3">
          <BackLink fallback="/" className="text-sm underline underline-offset-2 hover:text-ink">
            ← Back
          </BackLink>
          <h1 className="font-serif text-3xl font-semibold text-ink">Need to talk to someone?</h1>
          <p className="text-ink">
            You don&rsquo;t have to have the right words. &ldquo;I&rsquo;m not okay&rdquo; is enough.
          </p>
        </header>

        <section className="space-y-2 rounded-2xl border border-line bg-raised/40 p-4">
          <h2 className="font-serif text-lg font-semibold text-ink">In danger right now</h2>
          <p>Call your local emergency number (911 in the US and Canada, 112 across Europe, 999 in the UK, 000 in Australia, 111 in New Zealand).</p>
        </section>

        <section className="space-y-2 rounded-2xl border border-line bg-raised/40 p-4">
          <h2 className="font-serif text-lg font-semibold text-ink">In the United States and Canada</h2>
          <p>
            Call or text{" "}
            <a href="tel:988" className={a}>
              988
            </a>
            , the suicide and crisis line in both countries: free, confidential, any time of day or night. In the US you can also chat at{" "}
            <a href="https://988lifeline.org" target="_blank" rel="noopener noreferrer" className={a}>
              988lifeline.org
            </a>
            .
          </p>
          <p>
            In the US, under 18 and not safe at home: the Childhelp hotline (call or text),{" "}
            <a href="tel:18004224453" className={a}>
              1-800-422-4453
            </a>
            , or a trusted adult or school counselor.
          </p>
        </section>

        <section className="space-y-2 rounded-2xl border border-line bg-raised/40 p-4">
          <h2 className="font-serif text-lg font-semibold text-ink">Anywhere else</h2>
          <p>
            <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer" className={a}>
              findahelpline.com
            </a>{" "}
            lists free, confidential helplines for most countries, by phone, text or chat.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-lg font-semibold text-ink">Someone near you</h2>
          <p>
            A friend, a family member, a pastor, imam, rabbi or other faith leader, a doctor or a counselor. If it&rsquo;s
            hard to say out loud, you can show them this page.
          </p>
          <p className="text-sm">
            This site&rsquo;s helper is an AI. It can listen and help you find words, but it can&rsquo;t check on you later
            or call anyone for you. You&rsquo;re welcome back any time.
          </p>
        </section>
      </div>
    </main>
  );
}

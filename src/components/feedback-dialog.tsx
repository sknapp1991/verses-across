"use client";
/**
 * "Report a problem / send feedback": pick what it's about, say what happened, send. The page, the
 * verse, the versions on screen, device and recent errors are attached automatically (and shown
 * before sending, with a switch to leave them out). Mounted once in the root layout.
 */
import { SITE_NAME } from "@/lib/site";
import { usePrivate, WHERE } from "@/lib/privacy";
import { useEffect, useMemo, useState } from "react";
import { captureErrors, closeFeedback, gatherDetails, openFeedback, useFeedback, type FeedbackRequest, type FeedbackTopic } from "@/lib/feedback";
import { CloseIcon } from "./icons";
import { Modal } from "./modal";

const TOPICS: { id: FeedbackTopic; label: string; hint: string }[] = [
  { id: "text", label: "Text or translation", hint: "What’s wrong? For example a missing or wrong word, a verse out of place, a typo…" },
  { id: "audio", label: "Audio", hint: "What did you hear? For example the wrong verse, a skip, a word said wrong…" },
  { id: "bug", label: "Something broken", hint: "What were you doing, and what happened instead?" },
  { id: "idea", label: "Idea", hint: `What would make ${SITE_NAME} better for you?` },
  { id: "other", label: "Other", hint: "Tell us anything." },
];

const ARTICLE_HINT = "What’s wrong? For example a misquote, a wrong name or date, a claim that needs a source, or something unfair to a tradition…";

export function FeedbackHost() {
  const req = useFeedback();
  const privateMode = usePrivate();
  useEffect(captureErrors, []);
  return (
    <Modal open={!!req} onClose={closeFeedback} variant="card" label="Send feedback">
      {req && (privateMode ? <PrivateFeedback req={req} /> : <FeedbackBody req={req} />)}
    </Modal>
  );
}

/** Private mode (src/lib/privacy.ts): the form sends nothing; the reader gets our address to write from their own email. */
function PrivateFeedback({ req }: { req: FeedbackRequest }) {
  const [copied, setCopied] = useState(false);
  const address = "feedback@versesacross.com";
  const subject = req.verse
    ? `${SITE_NAME} feedback: ${req.verse.reference}`
    : req.article
      ? `${SITE_NAME}: a mistake in the article "${req.article.slug}"`
      : `${SITE_NAME} feedback`;
  // a crash report or a prefilled message: shown to copy into the email (and put in it), since the form can't send it
  const extra = [req.message, req.error ? `Error: ${req.error}` : ""].filter(Boolean).join("\n\n");
  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-lg font-semibold">Send feedback</h2>
        <button type="button" onClick={closeFeedback} aria-label="Close" className="-mr-3 flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-raised">
          <CloseIcon />
        </button>
      </div>
      <p className="text-sm text-muted">
        Private mode is on, so this form doesn&rsquo;t send anything. Write to us from your own email instead
        {req.verse ? <> (mention <strong className="text-ink">{req.verse.reference}</strong>)</> : req.article ? <> (mention the article <strong className="text-ink">{req.article.title}</strong>)</> : null}:
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="select-all rounded-lg border border-line bg-raised px-3 py-2 font-medium text-ink">{address}</span>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(address);
              setCopied(true);
            } catch {
              /* the address is selectable */
            }
          }}
          className="min-h-10 rounded-lg border border-line px-3 text-sm hover:bg-raised"
        >
          {copied ? "Copied" : "Copy"}
        </button>
        <a href={`mailto:${address}?subject=${encodeURIComponent(subject)}${extra ? `&body=${encodeURIComponent(extra.slice(0, 1500))}` : ""}`} className="min-h-10 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-accent-ink">
          Open my email
        </a>
      </div>
      {extra && (
        <div className="space-y-1">
          <p className="text-xs text-faint">Details to include:</p>
          <pre className="max-h-40 select-all overflow-auto whitespace-pre-wrap rounded-lg border border-line bg-raised p-2 text-xs text-muted">{extra}</pre>
        </div>
      )}
      <p className="text-xs text-faint">Or turn Private mode off ({WHERE}) to use the form, which can add the page and device details for you.</p>
    </div>
  );
}

function FeedbackBody({ req }: { req: FeedbackRequest }) {
  const [topic, setTopic] = useState<FeedbackTopic>(req.topic ?? (req.verse ? "text" : req.error ? "bug" : "other"));
  const [message, setMessage] = useState(req.message ?? "");
  const [withDetails, setWithDetails] = useState(true);
  const [state, setState] = useState<"idle" | "sending" | "sent" | { error: string }>("idle");
  // Spam checks (see /api/feedback): when the form opened, and a hidden field only bots fill in.
  const [openedAt] = useState(() => Date.now());
  const [website, setWebsite] = useState("");
  // Gathered once, when the form opens (what was on screen at that moment).
  const details = useMemo(() => gatherDetails(req), [req]);
  // a report on an article: about its writing, not a verse's text
  const hint = req.article && topic === "text" ? ARTICLE_HINT : TOPICS.find((t) => t.id === topic)!.hint;

  const payload = () => ({
    topic,
    message: message.trim(),
    page: withDetails ? details.page : "",
    details: withDetails ? details : null,
  });

  const send = async () => {
    if (!message.trim() || state === "sending") return;
    setState("sending");
    try {
      const res = await fetch("/api/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...payload(), website, openMs: req.message ? -1 : Date.now() - openedAt }) });
      if (res.ok) return setState("sent");
      const j = (await res.json().catch(() => null)) as { error?: string } | null;
      setState({ error: j?.error ?? "Couldn’t send right now." });
    } catch {
      setState({ error: navigator.onLine ? "Couldn’t send right now." : "You’re offline." });
    }
  };
  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload(), null, 2));
      setState({ error: "Copied. You can paste it into a GitHub issue (link below)." });
    } catch {
      /* ignore */
    }
  };

  const field = "block w-full rounded-lg border border-line bg-raised px-3 text-base outline-none focus:ring-2 focus:ring-accent/50 md:text-sm";
  return (
    <div className="flex max-h-[85dvh] flex-col desk:max-h-[80vh]">
      <div className="flex items-center justify-between border-b border-line py-1 pl-4 pr-1">
        <h2 className="font-serif text-lg font-semibold">
          {req.verse ? `Report a problem · ${req.verse.reference}` : req.article ? `Report a mistake · ${req.article.title.split(":")[0]}` : "Send feedback"}
        </h2>
        <button type="button" onClick={closeFeedback} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-raised">
          <CloseIcon />
        </button>
      </div>

      {state === "sent" ? (
        <div className="space-y-4 px-4 py-8 text-center">
          <p className="font-serif text-xl text-ink">Thank you!</p>
          <p className="text-sm text-muted">
            Your report reached us{withDetails ? ", with the details we need to look into it" : ""}. We read every one.
          </p>
          <button type="button" onClick={closeFeedback} className="min-h-11 rounded-xl bg-accent px-6 font-medium text-accent-ink">
            Done
          </button>
        </div>
      ) : (
        <form
          className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          {req.verse?.texts[0] && <p className="line-clamp-2 font-serif text-sm text-muted">{req.verse.texts[0].text}</p>}

          {/* Spam trap: hidden from people and screen readers; bots that fill every field fill this one. */}
          <input
            type="text"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden
            className="absolute -left-[9999px] h-px w-px opacity-0"
          />

          <div role="radiogroup" aria-label="What is it about?" className="flex flex-wrap gap-2">
            {TOPICS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={topic === t.id}
                onClick={() => setTopic(t.id)}
                className={`min-h-9 rounded-full border px-3 text-sm ${topic === t.id ? "border-accent bg-accent-soft font-medium text-ink" : "border-line text-muted hover:bg-raised"}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            autoFocus
            rows={4}
            maxLength={5000}
            placeholder={hint}
            aria-label="What happened"
            className={`${field} resize-y py-2`}
          />

          <div className="space-y-1 text-sm">
            <label className="flex items-start gap-2">
              <input type="checkbox" checked={withDetails} onChange={(e) => setWithDetails(e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--accent)]" />
              <span className="text-muted">
                Include the page, {req.verse ? "the verse in each version, " : req.article ? "the article and the length you’re reading, " : ""}your device and recent errors, so we can see what you saw
              </span>
            </label>
            <details className="pl-6">
              <summary className="cursor-pointer text-xs text-faint underline-offset-2 hover:underline">See exactly what’s sent</summary>
              <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-raised p-2 text-[11px] text-muted">
                {JSON.stringify(payload(), null, 2)}
              </pre>
            </details>
          </div>

          {typeof state === "object" && (
            <div role="alert" className="space-y-2 rounded-lg border border-line bg-raised px-3 py-2 text-sm text-ink">
              <p>{state.error}</p>
              <p className="flex flex-wrap gap-x-4 gap-y-1 text-muted">
                <button type="button" onClick={copyReport} className="underline underline-offset-2">
                  Copy the report
                </button>
                <a href={`mailto:feedback@versesacross.com?subject=${encodeURIComponent(SITE_NAME)}%20feedback`} className="underline underline-offset-2">
                  Email it to feedback@versesacross.com
                </a>
                <a href="https://github.com/sknapp1991/snoopwiggy/issues/new" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                  Open a GitHub issue
                </a>
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={!message.trim() || state === "sending"}
            className="min-h-11 w-full rounded-xl bg-accent font-medium text-accent-ink disabled:opacity-50"
          >
            {state === "sending" ? "Sending…" : "Send"}
          </button>
          <p className="text-center text-xs text-faint">Goes straight to the two people who make {SITE_NAME}. No account needed.</p>
        </form>
      )}
    </div>
  );
}

/** A button that opens the form (for server-rendered pages such as About). */
export function FeedbackButton({ className, children, onOpen }: { className?: string; children: React.ReactNode; onOpen?: () => void }) {
  return (
    <button
      type="button"
      onClick={() => {
        onOpen?.(); // e.g. close the sheet it sits in, so the form isn't behind it
        openFeedback();
      }}
      className={className}
    >
      {children}
    </button>
  );
}

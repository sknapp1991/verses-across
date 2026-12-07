"use client";
/**
 * "Story reader" on a language path (private lab, hub 78e33bc6): the stories of a public-domain school reader in order
 * of difficulty, each with a link to its page in the library, a "read" tick (KEYS.read, synced with the other "lp:"
 * entries) and its study guide (src/lib/reader-guides.ts), or "guide coming". Shown inside the full path view of
 * learning-paths-view.tsx; private like the rest of the page.
 * Old Safari safe: native details and checkboxes, no :has, no .at; lists instead of wide tables on phones.
 */
import { readHref } from "@/lib/catalog";
import { setLabEntries } from "@/lib/lab-badges";
import { KEYS, readerCounts, type LearningPath } from "@/lib/learning-paths";
import { GUIDE_BY, LEVELS, type StoryGuide, type StoryReader } from "@/lib/reader-guides";

const GENDER = { m: "masculine", f: "feminine" } as const;

function Guide({ g, r }: { g: StoryGuide; r: StoryReader }) {
  const h = "mt-4 text-base font-semibold text-ink";
  return (
    <div className="pb-3 text-sm leading-relaxed">
      <h5 className={h}>Key words</h5>
      <ul className="mt-1 grid gap-x-4 gap-y-1 sm:grid-cols-2">
        {g.vocab.map((v) => (
          <li key={v.w}>
            <span lang={r.lang} className="font-medium text-ink">
              {v.w}
            </span>
            {v.noun && (
              <abbr title={GENDER[v.noun]} className="ml-1 text-xs text-muted no-underline">
                {v.noun}.
              </abbr>
            )}{" "}
            <span className="text-muted">{v.en}</span>
          </li>
        ))}
      </ul>

      <h5 className={h}>Grammar in the story</h5>
      <ol className="mt-1 space-y-3">
        {g.grammar.map((x) => (
          <li key={x.title}>
            <p className="font-medium text-ink">{x.title}</p>
            <p className="text-muted">{x.note}</p>
            <blockquote className="mt-1 border-l-2 border-accent pl-3">
              <p lang={r.lang} className="italic text-ink">
                {x.example}
              </p>
              <p className="text-muted">{x.en}</p>
            </blockquote>
          </li>
        ))}
      </ol>

      <h5 className={h}>The story&rsquo;s verbs</h5>
      <ul className="mt-1 space-y-1">
        {g.verbs.map((v) => (
          <li key={v.form + v.tense}>
            <span lang={r.lang} className="font-medium text-ink">
              {v.form}
            </span>{" "}
            <span className="text-muted">
              (<span lang={r.lang}>{v.inf}</span>, {v.tense}): {v.en}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-3">
        {g.tables.map((t) => (
          <table key={t.inf + t.tense} className="rounded-xl border border-line bg-panel text-left">
            <caption className="px-3 pt-2 text-left font-medium text-ink">
              <span lang={r.lang}>{t.inf}</span> <span className="font-normal text-muted">({t.en}), {t.tense}</span>
            </caption>
            <tbody>
              {t.forms.map((f, i) => (
                <tr key={i}>
                  <th scope="row" lang={r.lang} className="px-3 py-0.5 font-normal text-muted">
                    {r.persons[i]}
                  </th>
                  <td lang={r.lang} className="px-3 py-0.5 text-ink">
                    {f}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>

      <h5 className={h}>Theme and lesson</h5>
      <p className="mt-1 text-ink">{g.theme}</p>

      <h5 className={h}>Questions</h5>
      <ol className="mt-1 list-decimal space-y-1 pl-5">
        {g.questions.map((q) => (
          <li key={q.q}>
            <span lang={r.lang} className="text-ink">
              {q.q}
            </span>
            <span className="block text-muted">{q.en}</span>
          </li>
        ))}
      </ol>

      <h5 className={h}>Say it aloud</h5>
      <p className="mt-1 text-ink">{g.task}</p>
      <p className="mt-3 text-xs text-faint">{GUIDE_BY}</p>
    </div>
  );
}

export function StoryReaderSection({ p, store, today }: { p: LearningPath; store: Record<string, string>; today: string }) {
  const r = p.readers;
  if (!r) return null;
  const { done, total } = readerCounts(store, p);
  return (
    <div className="space-y-2">
      <h3 className="text-lg font-semibold text-ink">
        Story reader <span className="text-sm font-normal text-muted">({done} of {total} read)</span>
      </h3>
      <p className="text-sm text-muted">
        <span lang={r.lang} className="italic">
          {r.title}
        </span>
        , {r.by}: old school-reader stories, easiest first. Each opens in the library; tick it when you&rsquo;ve read it.
      </p>
      <ol className="space-y-2">
        {r.stories.map((s, i) => {
          const k = KEYS.read(p.id, s.n);
          return (
            <li key={s.n} className="rounded-xl border border-line bg-paper px-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3">
                  <input type="checkbox" checked={!!store[k]} onChange={() => setLabEntries({ [k]: store[k] ? null : today })} className="h-5 w-5 shrink-0 accent-accent" />
                  <span>
                    <span className="text-muted">{i + 1}. </span>
                    <span lang={r.lang} className="font-medium text-ink">
                      {s.title}
                    </span>{" "}
                    <span className="text-sm text-muted">
                      ({s.en}; {LEVELS[s.level]})
                    </span>
                  </span>
                </label>
                <a href={readHref({ work: r.work, book: r.book, chapter: s.n })} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center text-sm font-medium text-accent-text underline underline-offset-2">
                  Read the story
                </a>
              </div>
              {s.guide ? (
                <details className="border-t border-line">
                  <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium text-ink">Study guide</summary>
                  <Guide g={s.guide} r={r} />
                </details>
              ) : (
                <p className="border-t border-line py-2 text-sm text-muted">Study guide coming.</p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

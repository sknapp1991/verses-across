"use client";
/**
 * Share part of an AI conversation: the chosen questions and answers as plain text, then a
 * "Verses mentioned" postscript that writes out each passage the answers refer to, so whoever
 * receives it can read them without looking them up. An answer's Sources (the app's list, src/lib/helper/sources.ts)
 * go under it as a plain line with full addresses.
 */
import { SITE_HOST, SITE_NAME } from "@/lib/site";
import { stripEntities } from "./entities";
import { defaultVersionIds, getVersion } from "./catalog";
import { passageRef } from "./passage-ref";
import { fetchBook } from "./chapter-store";
import { findRefs, type FoundRef } from "./refs";
import { REF_PUBLIC } from "./ref";
import { MODEL_SOURCES_LINE, type Source } from "./helper/protocol";

/**
 * A "Sources:" line's [Name](/ref/slug) (helper/honesty.ts): just the name while the reference pages aren't public
 * (REF_PUBLIC), else the name with the page's full address.
 */
const sourceLinks = (t: string) => t.replace(/\[([^\]\n]{1,80})\]\((\/ref\/[a-z0-9-]{1,80})\)/g, (_, name: string, path: string) => (REF_PUBLIC ? `${name} (${SITE_HOST}${path})` : name));

/** Messages and email show markdown as-is: drop the **bold** / *italic* markers and ### headings. */
const plain = (t: string) =>
  sourceLinks(stripEntities(t))
    .trim()
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/(^|[\s(])\*([^*\s][^*]*)\*(?=[\s.,;:!?)]|$)/g, "$1$2")
    .replace(/^#{1,4}\s+/gm, "");

/**
 * `sources`: the app's list for this answer (undefined for an answer from before Dec 23: its own "Sources:" line, if
 * any, stays in the text; an array: that line is dropped and the list is written instead).
 */
export type SharePair = { question?: string; ref?: string; answer: string; sources?: Source[] };

/**
 * The app's sources as one plain line: each page's name and full address. Reference entries only while those pages
 * are public (REF_PUBLIC), as in the row on screen for readers. Empty when there are none.
 */
export function sourcesLine(sources: readonly Source[] | undefined): string {
  const shown = (sources ?? []).filter((s) => s.kind !== "ref" || REF_PUBLIC);
  if (!shown.length) return "";
  return `Pages on this site: ${shown.map((s) => `${s.label} (${SITE_HOST}${s.href})`).join(" · ")}`;
}

/** The answer without a "Sources:" line the model wrote itself (the window's test: MODEL_SOURCES_LINE). */
const withoutModelSources = (t: string) =>
  t
    .split("\n")
    .filter((line) => !MODEL_SOURCES_LINE.test(line.trimEnd()))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");

const MAX_REFS = 15;
const MAX_VERSES = 8; // per passage

/** A version shown as published (NC/ND licence, docs/shown-as-published.md): never written into a share. */
const asPublished = (id: string | undefined) => !!id && !!getVersion(id)?.asPublished;

async function passageText(r: FoundRef, versionsHere: string[], workHere?: string) {
  // the reader's first version, unless it is shown as published: then the work's default (which never is)
  const here = r.ref.work === workHere ? versionsHere.find((v) => !asPublished(v)) : undefined;
  const id = here ?? defaultVersionIds(r.ref.work).find((v) => !asPublished(v));
  if (!id) return null;
  try {
    const book = await fetchBook(r.ref.work, id, r.ref.book);
    const from = r.verse ? parseInt(r.verse, 10) : 1;
    const to = r.to ? parseInt(r.to, 10) : r.verse ? from : from + 2;
    const verses = (book.chapters[String(r.ref.chapter)]?.verses ?? []).filter(
      (x) => !x.cont && x.t && parseInt(x.v, 10) >= from && parseInt(x.v, 10) <= Math.min(to, from + MAX_VERSES - 1),
    );
    if (!verses.length) return null;
    const title = passageRef(r.ref, r.verse, r.to);
    const more = r.to && parseInt(r.to, 10) > from + MAX_VERSES - 1 ? " …" : "";
    const body = verses.length === 1 ? verses[0].t : verses.map((x) => `[${x.v}] ${x.t}`).join(" ");
    return `${title} (${getVersion(id)?.abbr ?? id}): ${body}${more}`;
  } catch {
    return null;
  }
}

/** Letters only, lower case: to spot a verse quoted inside an answer whatever its punctuation and spacing. */
const bare = (s: string) => s.toLowerCase().replace(/[^\p{L}]/gu, "");

/**
 * The versions shown as published (src/lib/as-published.ts) that an answer quotes: a verse of at least 30 letters, from a
 * passage the answer names, found inside it. Such an answer isn't shared: an AI answer may have reworded part of it,
 * and these texts may be passed on only exactly as published.
 */
async function quotesShownAsPublished(answer: string, versionsHere: string[], workHere?: string): Promise<string[]> {
  const ids = versionsHere.filter(asPublished);
  if (!ids.length) return [];
  const text = bare(answer);
  const found = new Set<string>();
  for (const r of findRefs(stripEntities(answer), workHere).slice(0, MAX_REFS))
    for (const id of ids) {
      if (found.has(id) || r.ref.work !== workHere) continue;
      try {
        const book = await fetchBook(r.ref.work, id, r.ref.book);
        for (const x of book.chapters[String(r.ref.chapter)]?.verses ?? []) {
          const b = bare(x.t ?? "");
          if (b.length >= 30 && text.includes(b.slice(0, 30))) found.add(id);
        }
      } catch {
        /* not in this version */
      }
    }
  return [...found];
}

export async function buildShareText(pairs: SharePair[], opts: { versionsHere: string[]; workHere?: string; reference?: string }) {
  const parts: string[] = [];
  // an answer quoting a text shown as published is left out, with a pointer to read it on the site (docs/shown-as-published.md)
  pairs = await Promise.all(
    pairs.map(async (p) => {
      const ids = await quotesShownAsPublished(p.answer, opts.versionsHere, opts.workHere);
      if (!ids.length) return p;
      const names = ids.map((id) => getVersion(id)?.abbr ?? id).join(", ");
      return { ...p, answer: `(This answer quotes ${names}, which may be shared only exactly as its publisher published it, so it isn't copied here. Read it on ${SITE_HOST}.)`, sources: p.sources };
    }),
  );
  if (opts.reference) parts.push(`From my study of ${opts.reference} on ${SITE_NAME}`);
  for (const p of pairs) {
    if (p.question) parts.push(`Q${p.ref ? ` (${p.ref})` : ""}: ${p.question.replace(/^\[About [^\]]*\]\s*/, "")}`);
    const answer = p.sources ? withoutModelSources(p.answer) : p.answer;
    const src = sourcesLine(p.sources);
    parts.push(`A: ${plain(answer)}${src ? `\n${src}` : ""}`);
  }
  // Every passage the answers mention, once each, in order.
  const seen = new Set<string>();
  const refs: FoundRef[] = [];
  for (const p of pairs)
    for (const r of findRefs(stripEntities(p.answer), opts.workHere)) {
      const k = `${r.ref.work}/${r.ref.book}/${r.ref.chapter}:${r.verse ?? ""}-${r.to ?? ""}`;
      if (seen.has(k) || refs.length >= MAX_REFS) continue;
      seen.add(k);
      refs.push(r);
    }
  const texts = (await Promise.all(refs.map((r) => passageText(r, opts.versionsHere, opts.workHere)))).filter(Boolean);
  if (texts.length) parts.push(`P.S. Verses mentioned:\n${texts.map((t) => `• ${t}`).join("\n")}`);
  parts.push(`— ${SITE_HOST}`);
  return parts.join("\n\n");
}

/** The phone's share sheet when there is one, else the clipboard. Returns what happened. */
export async function shareText(text: string, title: string): Promise<"shared" | "copied" | "cancelled" | "failed"> {
  if (navigator.share && matchMedia("(pointer: coarse)").matches) {
    try {
      await navigator.share({ title, text });
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "cancelled";
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch {
    return "failed";
  }
}

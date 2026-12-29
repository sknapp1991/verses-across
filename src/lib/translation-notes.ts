/**
 * Translator's notes for our AI translations (Dec 29, owner's OK). A critic of AI Bible translation put the point
 * plainly: "the hard part is who makes the judgment calls, and whether the reader ever sees them". So the real choices
 * made while drafting and reviewing (variants, corrections, rulings, key terms, notes on the source) are shown beside
 * the verse, as the NET Bible's notes are, and clearly marked as AI-made.
 *
 * Data: data/translation-notes/<version>.json, written by the translation pipeline (scripts/translate/run.mts --stage
 * notes). Schema 1, and schema 2, which adds `verses` (every verse the note covers, `verse` being the first; identical
 * notes in a chapter are merged into one), `earlier` (what the earlier draft said: a string, "" unless the note is a
 * correction) and may name the `model` (per note or per file); `chosen` and `earlier` are trimmed spans with "…" where
 * cut, and `from` is a committed file. In schema 1 a correction's `alternatives` ARE its earlier drafts; this file
 * turns both into the same served form, filed under every verse the note covers. scripts/build-translation-notes.mts compacts them into
 * public/translation-notes/<version>/<book>.json (+ index.json); translation-notes.tsx shows them. This file is the
 * pure part (no React, no fetch), shared by the build, the reader, the data release and
 * scripts/test-translation-notes.mts.
 */

export const NOTE_KINDS = ["variant", "correction", "ruling", "key-term", "source-note"] as const;
/** xfam: a cross-check by a model from another family (not Claude), planned. */
export const NOTE_STAGES = ["draft", "review", "ruling", "xfam"] as const;
export const SCHEMAS = [1, 2] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];
export type NoteStage = (typeof NOTE_STAGES)[number];

/** One note as the pipeline writes it. `verse` is a verse id as in data/texts, or "note" for the chapter's note. */
export type Note = {
  book: string;
  chapter: number;
  verse: string;
  source: string;
  chosen: string;
  alternatives: string[];
  why: string;
  kind: NoteKind;
  stage: NoteStage;
  from: string;
  /** schema 2: every verse the note covers (`verse` is the first) */
  verses?: string[];
  /** schema 2: what the earlier draft said, "" = none (only a correction has one) */
  earlier?: string;
  /** schema 2: the model that made the note, when known */
  model?: string;
};
export type NotesFile = { schema: 1 | 2; version: string; work: string; generated: string; about: string; model?: string; notes: Note[] };

/** What the site serves per note: no `from` (the repo path of the log it came from); `earlier` always a list. */
export type ShownNote = Pick<Note, "kind" | "stage" | "source" | "chosen" | "alternatives" | "why"> & { earlier?: string[]; model?: string };
/** A book's notes as served: "<chapter>:<verse>" (or "<chapter>:note") → its notes, in the file's order. */
export type BookNotes = Record<string, ShownNote[]>;

export const CHAPTER_NOTE = "note";
export const noteKey = (chapter: number, verse: string) => `${chapter}:${verse}`;

const isStr = (x: unknown): x is string => typeof x === "string";

/** Schema problems with one note ([] = fine). Whether its verse exists is checked by the caller (it needs data/texts). */
export function noteProblems(n: unknown, schema: number = 1): string[] {
  const out: string[] = [];
  if (!n || typeof n !== "object") return ["not an object"];
  const x = n as Record<string, unknown>;
  for (const k of ["book", "verse", "source", "chosen", "why", "from"]) if (!isStr(x[k])) out.push(`${k} is not a string`);
  if (!Number.isInteger(x.chapter) || (x.chapter as number) < 0) out.push("chapter is not a whole number");
  if (!Array.isArray(x.alternatives) || !x.alternatives.every(isStr)) out.push("alternatives is not a list of strings");
  if (!NOTE_KINDS.includes(x.kind as NoteKind)) out.push(`kind "${String(x.kind)}" is not one of ${NOTE_KINDS.join(", ")}`);
  if (!NOTE_STAGES.includes(x.stage as NoteStage)) out.push(`stage "${String(x.stage)}" is not one of ${NOTE_STAGES.join(", ")}`);
  if (schema < 2) {
    if ("earlier" in x) out.push("earlier is a schema 2 field");
    if ("model" in x) out.push("model is a schema 2 field");
  } else {
    if (!Array.isArray(x.verses) || !x.verses.length || !x.verses.every((v) => isStr(v) && v)) out.push("verses is not a list of verse ids");
    else {
      if (x.verses[0] !== x.verse) out.push(`verses starts with "${String(x.verses[0])}", not verse "${String(x.verse)}"`);
      if (new Set(x.verses).size !== x.verses.length) out.push("verses lists a verse twice");
    }
    if (!isStr(x.earlier)) out.push("earlier is not a string");
    else if (x.earlier.trim() && x.kind !== "correction") out.push(`earlier is set on a ${String(x.kind)}, not a correction`);
    if ("model" in x && (!isStr(x.model) || !x.model.trim())) out.push("model is not a name");
  }
  if (isStr(x.book) && !x.book) out.push("book is empty");
  if (isStr(x.verse) && !x.verse) out.push("verse is empty");
  // a note must say something to a reader
  if (isStr(x.why) && isStr(x.chosen) && isStr(x.source) && !x.why.trim() && !x.chosen.trim() && !x.source.trim()) out.push("nothing to show (no source, chosen or why)");
  return out;
}

/** Schema problems with a whole file ([] = fine). */
export function fileProblems(f: unknown, expectVersion?: string): string[] {
  if (!f || typeof f !== "object") return ["not an object"];
  const x = f as Record<string, unknown>;
  const out: string[] = [];
  if (!SCHEMAS.includes(x.schema as 1 | 2)) out.push(`schema is ${String(x.schema)}, not ${SCHEMAS.join(" or ")}`);
  for (const k of ["version", "work", "generated", "about"]) if (!isStr(x[k])) out.push(`${k} is not a string`);
  if ("model" in x && (x.schema === 1 || !isStr(x.model) || !x.model.trim())) out.push(x.schema === 1 ? "model is a schema 2 field" : "model is not a name");
  if (expectVersion && x.version !== expectVersion) out.push(`version "${String(x.version)}" but the file is named for "${expectVersion}"`);
  if (!Array.isArray(x.notes)) out.push("notes is not a list");
  else x.notes.forEach((n, i) => noteProblems(n, x.schema as number).forEach((p) => out.push(`notes[${i}]: ${p}`)));
  return out;
}

/** The verses a note covers: schema 2's `verses`, else its one `verse`. */
export const versesOf = (n: Note, schema: number): string[] => (schema >= 2 && n.verses?.length ? n.verses : [n.verse]);

/**
 * One note in its served form. Schema 1: a correction's alternatives were its earlier drafts, so they become
 * `earlier`. Schema 2: `earlier` when it isn't "", alternatives as given. `model`: the note's own, or the file's.
 */
export function shownNote(n: Note, schema: number, fileModel?: string): ShownNote {
  const trim = (l: string[]) => l.map((a) => a.trim());
  const s: ShownNote = { kind: n.kind, stage: n.stage, source: n.source.trim(), chosen: n.chosen.trim(), alternatives: trim(n.alternatives), why: n.why.trim() };
  if (schema < 2) {
    if (n.kind === "correction") {
      s.earlier = s.alternatives;
      s.alternatives = [];
    }
  } else if (n.earlier?.trim()) s.earlier = [n.earlier.trim()];
  const model = (schema >= 2 ? n.model : undefined) ?? fileModel;
  if (model?.trim()) s.model = model.trim();
  return s;
}

/**
 * The served form: by book, then "<chapter>:<verse>", a note filed under every verse it covers. `exists(book, chapter,
 * verse)` says whether the verse is in the text (or, for "note", whether the chapter has a note); a note failing the
 * schema or pointing at any verse that isn't there is left out and listed in `skipped`, so a bad line in a log never
 * breaks the reader.
 */
export function compactNotes(notes: unknown[], exists: (book: string, chapter: number, verse: string) => boolean, schema: number = 1, fileModel?: string) {
  const books: Record<string, BookNotes> = {};
  const skipped: { i: number; why: string }[] = [];
  notes.forEach((raw, i) => {
    const bad = noteProblems(raw, schema);
    if (bad.length) return skipped.push({ i, why: bad.join("; ") });
    const n = raw as Note;
    const vs = versesOf(n, schema);
    const missing = vs.filter((v) => !exists(n.book, n.chapter, v));
    if (missing.length) return skipped.push({ i, why: `${n.book} ${n.chapter}:${missing.join(",")} not in the text` });
    const shown = shownNote(n, schema, fileModel);
    for (const v of vs) ((books[n.book] ??= {})[noteKey(n.chapter, v)] ??= []).push(shown);
  });
  return { books, skipped };
}

/**
 * The pieces of `chosen` that must be in the text: split at "…" (a note may quote a fragment, "…he returned him…").
 * Spaces are folded and the text NFC-normalised on both sides.
 */
export function chosenInText(chosen: string, text: string): boolean {
  const norm = (s: string) => s.normalize("NFC").replace(/\s+/g, " ").trim();
  const t = norm(text);
  return chosen
    .split(/…|\.\.\./)
    .map(norm)
    .filter(Boolean)
    .every((piece) => t.includes(piece));
}

/* ---------- the reader ---------- */

/**
 * Whether the notes show (the Settings switch "Translator's notes"). A saved choice wins; never chosen (null): on in
 * Advanced, off in Simple (Simple keeps study extras out of the way and popups to a minimum: docs/simple-mode-review.md;
 * the switch is in Simple's Settings too). Only AI versions have them.
 */
export function notesOn(saved: boolean | null | undefined, simple: boolean): boolean {
  return typeof saved === "boolean" ? saved : !simple;
}

/** How many notes this verse's marker stands for (0: no marker). Only AI versions, only with the notes on, and not on Library Across (its Settings have no switch). */
export function showMarker(p: { kind: string; on: boolean; notes: BookNotes | null | undefined; chapter: number; v: string; library?: boolean }): number {
  if (p.kind !== "ai" || !p.on || !p.notes || p.library) return 0;
  return p.notes[noteKey(p.chapter, p.v)]?.length ?? 0;
}

/**
 * One note as the card shows it: only the parts it has. `others` (other ways to render it) and `earlier` (earlier
 * drafts): null is "leave it out" / "nothing there".
 */
export type CardItem = { kind: NoteKind; source: string | null; wrote: string | null; others: (string | null)[]; earlier: (string | null)[]; why: string | null };
/** How the card's footer says who made it: `made` from the stages; `model` named only when every note's model is known and the same. */
export type Made = "draft" | "review" | "both" | "xfam" | "all";
export type CardModel = { items: CardItem[]; made: Made; model: string | null };

/** Models the pipeline's own stages used before notes named one (schema 1): drafting and review were done by Claude. */
const STAGE_MODEL: Partial<Record<NoteStage, string>> = { draft: "Claude", review: "Claude", ruling: "Claude" };

function distinct(list: string[], chosen: string, keepEmpty: boolean): (string | null)[] {
  const seen = new Set<string>();
  const out: (string | null)[] = [];
  for (const a of list) {
    const k = a.trim();
    if (k === chosen || seen.has(k)) continue;
    seen.add(k);
    out.push(k || null);
  }
  // nothing but "leave it out", for a note that wrote nothing either: no line
  return keepEmpty || out.some((o) => o !== null) ? out : [];
}

export function cardModel(notes: ShownNote[]): CardModel {
  const items = notes.map((n) => {
    const chosen = n.chosen.trim();
    return {
      kind: n.kind,
      source: n.source.trim() || null,
      wrote: chosen || null,
      others: distinct(n.alternatives, chosen, !!chosen),
      earlier: distinct(n.earlier ?? [], chosen, !!chosen),
      why: n.why.trim() || null,
    };
  });
  const draft = notes.some((n) => n.stage === "draft");
  const review = notes.some((n) => n.stage === "review" || n.stage === "ruling"); // a ruling is made in review
  const xfam = notes.some((n) => n.stage === "xfam");
  const made: Made = xfam ? (draft || review ? "all" : "xfam") : draft && review ? "both" : draft ? "draft" : "review";
  const models = new Set(notes.map((n) => n.model ?? STAGE_MODEL[n.stage] ?? ""));
  const model = models.size === 1 && !models.has("") ? [...models][0] : null;
  return { items, made, model };
}

import { z } from "zod";

/** Lowercase slug used for work/version/book ids (safe for URLs and file paths). */
export const idSchema = z.string().regex(/^[a-z0-9][a-z0-9-]*$/);

/**
 * "Authenticity disputed" (src/lib/authenticity.ts): only for a text whose provenance as a document is in doubt (a
 * forgery, an interpolation, a text of unclear origin), never for a faith's scripture over traditional authorship. The
 * note says why in a sentence or two, plain and neutral; the reader, the book pages, the library and Ask AI show it.
 */
export const authenticitySchema = z.literal("disputed");
export const authenticityNoteSchema = z.string().min(20).max(300);

export const versionSchema = z.object({
  id: idSchema,
  work: idSchema,
  abbr: z.string().min(1),
  name: z.string().min(1),
  /** BCP-47-ish language code, see src/lib/languages.ts */
  language: z.string().min(2),
  /** "native" = a published translation; "ai" = machine translation (Phase 2). */
  kind: z.enum(["native", "ai"]),
  dir: z.enum(["ltr", "rtl"]),
  year: z.number().int(),
  yearNote: z.string().optional(),
  translator: z.string().min(1),
  /** A short credit line for article Sources when "tr. <translator>" would be wrong ("retold by Lewis Spence"). */
  credit: z.string().min(1).optional(),
  license: z.string().min(1),
  licenseNote: z.string().optional(),
  attribution: z.string().optional(),
  sourceUrl: z.url(),
  /** true = copyrighted text used under a commercial licence (none yet). */
  licensed: z.boolean(),
  versification: z.string().min(1),
  /** This version's own text is of doubtful provenance (Ignatius's longer letters): see authenticitySchema. */
  authenticity: authenticitySchema.optional(),
  authenticityNote: authenticityNoteSchema.optional(),
  /**
   * A gap filler (roadmap row AX): our own labelled AI translation of books that version `of` lacks (e.g. the
   * Deuterocanon in Reina-Valera 1909), in that version's language and style. Never mixed into `of`'s own text: the
   * reader offers it in `of`'s column only where `of` has no such book, with a note saying what it is.
   */
  fillsGap: z.object({ of: idSchema, books: z.array(idSchema).min(1), offer: z.string().min(1), note: z.string().min(1) }).optional(),
  /**
   * Shown exactly as published (docs/shown-as-published.md; the owner, Dec 30): a text whose licence allows no changes
   * (ND) and/or no commercial use (NC). Its words and punctuation are never cleaned up (the importer refuses any fix for
   * it), known faults are only logged in docs/errata, it is never offered as a site download (src/lib/reuse.ts; the repository holds its files under its own licence), and readers
   * see a "Shown as published" note. The value is the licence kind and must agree with `license`
   * (scripts/validate-data.ts): "nc-nd" CC BY-NC-ND, "nd" CC BY-ND, "nc" CC BY-NC.
   */
  asPublished: z.enum(["nc-nd", "nd", "nc"]).optional(),
  import: z
    .object({
      /**
       * "bsb": the Berean Standard Bible's own plain-text file (eBible's copy is an older edition). "door43": a repo's
       * USFM on git.door43.org at one release tag (scripts/door43.ts), with `repo`, `ref` and `commit`.
       */
      provider: z.enum(["ebible", "bsb", "door43"]),
      /** Door43: "owner/name", the release tag, and the commit that tag names (a moved tag fails the import). */
      repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/).optional(),
      ref: z.string().min(1).optional(),
      commit: z.string().regex(/^[0-9a-f]{40}$/).optional(),
      /** eBible translation id for a whole-Bible source… */
      id: z.string().min(1).optional(),
      /** …or one source per collection, e.g. [{id:"grcbrent",collection:"ot"},{id:"grctr",collection:"nt"}] */
      parts: z.array(z.object({ id: z.string().min(1), collection: z.string().min(1) })).optional(),
      stripBrackets: z.boolean().optional(),
      /** Source book codes to treat as our book ids, e.g. {"DNG":"dan","ESG":"est"} (Greek Daniel/Esther). */
      bookAliases: z.record(z.string(), z.string()).optional(),
      /** Source chapters left out because their order differs from the reference (e.g. LXX Jeremiah 25–51). */
      skipChapters: z.array(z.object({ book: z.string(), from: z.number().int(), to: z.number().int().optional(), reason: z.string() })).optional(),
      /** A note shown with a chapter that has verses (the chapter's "note"), where its layout needs a word of explanation:
       *  extra rows after the last verse, a publisher's query left in the text. */
      chapterNotes: z.array(z.object({ book: z.string(), chapter: z.number().int().positive(), note: z.string().min(1) })).optional(),
      /** Move a chapter range to another book, e.g. LXX "Esdras B" 11–23 → Nehemiah 1–13. */
      chapterMoves: z
        .array(z.object({ book: z.string(), fromChapter: z.number().int(), toBook: z.string(), offset: z.number().int() }))
        .optional(),
    })
    .optional(),
});

export const itemSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  work: idSchema.optional(),
  chapters: z.number().int().positive().optional(),
  /** Singular used before a chapter number, e.g. "Psalm" for Psalms ("Psalm 23"). */
  chapterName: z.string().optional(),
  status: z.enum(["available", "coming-soon"]).optional(),
  /** A short note shown under the book's name on this shelf (4 Ezra: which chapters the Ethiopic book has). */
  note: z.string().optional(),
});

export const collectionSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  /** A group inside the tradition/shelf (Literature › Fiction › Romance); the library shows it as one more level. */
  section: z.string().min(1).optional(),
  /**
   * Which layer of its tradition the shelf is in (src/lib/library-layers.ts): "scripture" (the default when absent),
   * "beyond" (Beyond the canon) or "teaching" (Teaching & commentary).
   */
  layer: z.enum(["scripture", "beyond", "teaching"]).optional(),
  /** A short neutral note shown under the shelf when it is open (Ethiopian Orthodox canon: whose scripture it is). */
  note: z.string().min(1).optional(),
  /**
   * What the shelf or work is, behind the (i) by its name in the library menu (my brother, hub 7de366c3: every shelf has
   * one, "precise yet comprehensive"). Neutral, 1-3 sentences.
   */
  about: z.string().min(1).max(400).optional(),
  items: z.array(itemSchema),
});

export const religionSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  /**
   * A shorter name for the library menu, so every shelf there fits on one line (my brother, hub 68c10d30: "Taoism &
   * Chinese Folk Religion" wrapped). The full name stays everywhere else and is the row's tooltip.
   */
  short: z.string().min(1).max(20).optional(),
  /** One or two neutral sentences shown under the name in the library when it is open (Freethought). */
  intro: z.string().optional(),
  /** The tradition's own names for its layers, when the defaults don't fit (Judaism: "Oral Torah, commentary & later writings"). */
  layers: z
    .object({ scripture: z.string().min(1).optional(), beyond: z.string().min(1).optional(), teaching: z.string().min(1).optional() })
    .strict()
    .optional(),
  /**
   * Where a layer's row sits when it shouldn't come after all of Scripture: the id of the Scripture shelf it follows
   * (Christianity, the owner, Dec 2: the deuterocanon and the Ethiopian canon between the Old and New Testaments, where
   * Catholic and Orthodox Bibles put them).
   */
  layerAfter: z
    .object({ beyond: idSchema.optional(), teaching: idSchema.optional() })
    .strict()
    .optional(),
  collections: z.array(collectionSchema),
});

export const catalogSchema = z.object({
  $comment: z.string().optional(),
  works: z.array(
    z.object({
      id: idSchema,
      name: z.string(),
      versification: z.string(),
      /** The whole work is of doubtful provenance (the Yezidi books): see authenticitySchema. */
      authenticity: authenticitySchema.optional(),
      authenticityNote: authenticityNoteSchema.optional(),
      /** Only these books carry the label (the Yezidi books, not the hymns printed with them); absent = every book. */
      authenticityBooks: z.array(idSchema).min(1).optional(),
    }),
  ),
  versions: z.array(versionSchema),
  religions: z.array(religionSchema),
});

/**
 * A printed instruction (rubric) that belongs with a verse but is not part of its words ("To be said three times:—",
 * "The Reader says Kaddish, p. 37."). It is kept OUT of `t`, so search, read-aloud, copy, share and everything else
 * that reads `t` skips it; only the reader shows it. `at` = how many lines of `t` come before it.
 */
export const instructionSchema = z.object({ at: z.number().int().min(0), t: z.string().min(1) });

export const verseSchema = z
  .object({
    /** Canonical verse id (in the work's versification). String so split verses ("3a") are possible. */
    v: z.string().regex(/^\d+[a-z]{0,2}$/),
    /** Verse text. Empty only for continuation slots (see `cont`). */
    t: z.string(),
    /** This cell also covers canonical verses up to here: "26" (same chapter) or "40:5". */
    to: z.string().regex(/^(\d+:)?\d+[a-z]?$/).optional(),
    /** The version's own verse label when it differs from the canonical one, e.g. "13:1" or "10:25–26". */
    n: z.string().optional(),
    /** Continuation slot: this canonical verse's text is inside the cell at this "c:v". */
    cont: z.string().regex(/^\d+:\d+[a-z]?$/).optional(),
    /** Instruction lines shown with the verse, in printed order: see instructionSchema. */
    ins: z.array(instructionSchema).min(1).optional(),
  })
  .refine((x) => (x.cont ? x.t === "" : x.t.length > 0), { message: "text required unless cont" })
  .refine((x) => !x.ins || (!x.cont && x.ins.every((n, i) => n.at <= x.t.split("\n").length && (!i || n.at >= x.ins![i - 1].at))), {
    message: "instructions must stand in order, within the verse's lines",
  });

export const chapterSchema = z.object({
  work: idSchema,
  version: idSchema,
  book: idSchema,
  chapter: z.number().int().positive(),
  verses: z.array(verseSchema),
  /** The chapter's own name in this version, e.g. a sutta title ("Mindfulness Meditation"). */
  title: z.string().optional(),
  /** An unnumbered line printed before verse 1, e.g. the basmala that opens surahs 2-114 (not 9) of the Arabic
   *  Qur'an: Tanzil's text carries it at the start of verse 1, the importer moves it here word for word. */
  head: z.string().optional(),
  /** Why this chapter has no verses in this version (e.g. a section the source orders differently). */
  note: z.string().optional(),
}).refine((c) => c.verses.length > 0 || !!c.note, { message: "empty chapter needs a note" });

export type Version = z.infer<typeof versionSchema>;
export type CatalogItem = z.infer<typeof itemSchema>;
export type Collection = z.infer<typeof collectionSchema>;
export type Religion = z.infer<typeof religionSchema>;
export type Catalog = z.infer<typeof catalogSchema>;
export type Verse = z.infer<typeof verseSchema>;
export type Chapter = z.infer<typeof chapterSchema>;

# Word numbers for the Quran, Juz ʿAmma (surahs 78-114): pilot

**Start here.** This folder is the open record of how we gave every Arabic word of the last 37 surahs of the Quran a
number, a dictionary form (lemma), a root and a short meaning, and how we checked them. Everything we started from,
every round, every mistake found and what we did about it is here, so anyone can check our work or redo it.

## What it is

On the site, with the "Original-word numbers" switch on, a reader can tap a word in the Arabic (Tanzil) Quran and see:
- its number (an id like `VA-ARA0012`, the same everywhere that dictionary word appears),
- its dictionary form in Arabic, with a transliteration made by rule,
- its root (ر ح م),
- a short meaning, and where that meaning has several senses, the one that fits this verse,
- the other verses of Juz ʿAmma where it appears.

One printed Arabic word often holds several dictionary words (وَٱلْجِبَالَ = "and" + "mountains"), so one tap can show
two or three numbers.

**The text is never changed.** The Tanzil text is shown verbatim, as its licence asks. The numbers only point at its
words.

## Status: AI-built, beta

- No open lemma or root data for the Quran exists that we may use: the Quranic Arabic Corpus forbids changes, and
  Tarteel QUL's roots and lemmas turned out to be the Corpus's own data under the same terms (`SOURCES.md`).
- So **two separate AI passes** (Claude helpers that never saw each other's work) tagged every word from the Arabic
  alone. Where they disagreed, a third helper ruled, with a reason for each ruling.
- Short meanings were written by AI after the lemmas were settled; where one has several senses, the sense for each
  place was chosen by one AI helper and ruled by another.
- A **full check** of every word was made by fresh AI helpers, with 20 deliberately wrong tags hidden in their copy to
  prove they can catch errors.
- **30 words** were checked against the printed **Lane's Arabic-English Lexicon** (1863-1893, page scans), and **30
  places** were read strictly against the verse. Both by AI readers (Claude); no person read them.
- **No fluent reader of Arabic has checked any of it yet.** It says so wherever it shows: "AI-built, beta: not checked
  by a fluent reader; report a word". It is never on by default. It is not a translation and not an authority of the
  tradition.

## Respect for the text

Muslims hold the Quran to be God's word. So: plain dictionary sense only, never a school's reading or a doctrinal
gloss; the key terms keep one fixed wording (`FORMAT.md`, "Meanings"); the name ٱللَّه is always "Allah"; pronouns
are lowercase, also for God, so that we never decide who is meant where the verse leaves it open.

## How it was done (in order)

0. **Freeze** (this README, `FORMAT.md`, `passbar.json`, `SOURCES.md`, `plants/key.sha256`, hashed in
   `freeze.sha256`): written before any tagging. The pass bar is never moved after results are seen. Step 0: the
   licence findings (`SOURCES.md`) and the text check (`step0/text.json`: every verse joins back exactly).
1. **Pass A** and **pass B** (`rounds/a-pass-a/`, `rounds/b-pass-b/`).
2. **Compare and rule** (`rounds/c-compare/`, `rounds/d-rulings/`).
3. **Meanings** (`rounds/e-glosses/`) and **per-place meanings** (`rounds/f-here/`).
4. **Full check with planted errors** (`rounds/g-check/`, `rounds/h-check-rulings/`).
5. **Lane sample** (`rounds/i-lane-sample/`) and **per-place sample** (`rounds/j-place-sample/`).
6. **Result**: `current/`, `RESULTS.md`, `RESULTS.json`.

## The bar (from `passbar.json`)

| Check | Must reach |
|---|---|
| Every word has a number | 100%, no skips |
| Pass A and pass B give the same lemma | at least 85% of components |
| ... and the same root, where both give that lemma | at least 90% |
| Planted errors caught by the full check | at least 18 of 20 |
| Lane sample of 30 words (root, lemma, meaning here) | at most 2 wrong (not found counts as wrong) |
| Per-place sample of 30 places, strict | at most 2 wrong |

If any line fails, the data is **not** shown on the site, and the result is reported here as it is.

## Results

(Written after the checks ran; see `RESULTS.md`.)

## Reusing this

- Ids, links, lemmas, roots and meanings are ours (AI-built). For now they are "on this site; not yet offered for reuse
  elsewhere", like the Quran glosses pilot; whether they are released as CC0 once the bar is passed is the owner's
  call (`docs/word-numbers-every-tradition-plan.md` decision 2). We ask, as a request and not a condition, that the
  "AI-built, beta" label travel with them.
- The Arabic text is Tanzil's (CC BY 3.0, verbatim); this folder copies it only as the packets the helpers read.
- Found a wrong word? Use "report a word" on the card, or open an issue on the repository, with the verse and the word.

## Freeze

Written 2026-12-31 (UTC) before any tagging. This helper was not allowed to commit, so git history alone cannot prove
the order; `freeze.sha256` records the hashes taken at the freeze, and the frozen files must match them.

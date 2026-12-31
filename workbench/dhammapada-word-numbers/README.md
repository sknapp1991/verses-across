# Word numbers for the Dhammapada (Pali): pilot

**Start here.** This folder is the open record of how we gave every Pali word of the Dhammapada (26 chapters, 423
verses, the Mahāsaṅgīti text from SuttaCentral) a number, a dictionary form (lemma) and a short meaning, and how we
checked them. Everything we started from, every round, every mistake found and what we did about it is here, so anyone
can check our work or redo it.

## What it is

On the site, with the "Original-word numbers" switch on, a reader can tap a word in the Pali and see:
- its number (an id like `VA-PLI0012`, the same everywhere that dictionary word appears),
- its dictionary form,
- a short meaning, and where that meaning has several senses (and at every pronoun), the one that fits this verse,
- the other verses where it appears.

One printed Pali word often holds several dictionary words (a compound, or two words joined by sandhi: `cakkaṁva` =
"wheel" + "like"), so one tap can show two or three numbers.

**The text is never changed.** The numbers only point at its words.

## Status: AI-built, beta

- The only full lemma data for Pali we know of, the Digital Pāḷi Dictionary, is CC BY-NC-SA, so we may not merge it.
  So **two separate AI passes** (Claude Opus and Claude Sonnet helpers that never saw each other's work) tagged every
  word from the Pali alone. Where they disagreed, a third helper ruled, with a reason for each ruling.
- Short meanings were written by AI after the lemmas were settled; where one has several senses, the sense for each
  place was chosen by one AI helper and ruled by another.
- A **full check** of every word was made by fresh AI helpers, with 20 deliberately wrong tags hidden in their copy to
  prove they can catch errors.
- Look-alike entries were ruled before any sample: one word, one id.
- **Two samples of 30** were read against the page images of the Pali Text Society's *Pali-English Dictionary*
  (1921-25): 30 places, strictly, and 30 AI-written meanings. Both by AI readers (Claude); no person read them.
- **No fluent reader of Pali has checked any of it yet.** It says so wherever it shows: "AI-built, beta: not checked by
  a fluent reader". It is never on by default. It is not a translation and not an authority of the tradition.

## Respect for the text

The Dhammapada is held as the Buddha's word by Theravada Buddhists. So: plain dictionary sense only, never one school's
reading; the key terms keep one wording (`FORMAT.md`, "Meanings"), with the Pali word where English has no fair
equivalent (Dhamma, nibbana, kamma).

## How it was done (in order)

0. **Freeze** (this README, `FORMAT.md`, `passbar.json`, `SOURCES.md`, `plants/key.sha256`, hashed in
   `freeze.sha256`): written before any tagging. The pass bar is never moved after results are seen. Step 0: the
   licence findings (`SOURCES.md`) and the text checks (`step0/`).
1. **Pass A** (Opus) and **pass B** (Sonnet) (`rounds/a-pass-a/`, `rounds/b-pass-b/`).
2. **Compare and rule** (`rounds/c-compare/`, `rounds/d-rulings/`).
3. **Meanings** (`rounds/e-glosses/`) and **per-place meanings** (`rounds/f-here/`).
4. **Full check with planted errors** (`rounds/g-check/`, `rounds/h-check-rulings/`).
5. **One word, one id** (`rounds/i-homographs/`).
6. **Sample 1** (`rounds/j-sample-1/`) and **sample 2** (`rounds/k-sample-2/`) on the PED page images.
7. **Result**: `current/`, `RESULTS.md`, `RESULTS.json`.

## The bar (from `passbar.json`)

| Check | Must reach |
|---|---|
| Every word has a number | 100%, no skips |
| Pass A and pass B give the same lemma | at least 85% of components |
| Planted errors caught by the full check | at least 18 of 20 |
| Every several-sense and pronoun place has a here meaning | all |
| Sample 1: 30 places, strict, PED page images, at least 20 content words | at most 2 wrong (not found counts as wrong) |
| Sample 2: 30 AI-written meanings, PED page images | at most 2 wrong (not found counts as wrong) |

If any line fails, the data is **not** shown on the site, and the result is reported here as it is.

## Reusing this

- Ids, links, lemmas and meanings are ours (AI-built). For now they are "on this site; not yet offered for reuse
  elsewhere", like the Quran pilot; whether they are released as CC0 once the bar is passed is the owner's call
  (`docs/word-numbers-every-tradition-plan.md` decision 2). We ask, as a request and not a condition, that the
  "AI-built, beta" label travel with them.
- The Pali text is SuttaCentral's (CC0).
- Found a wrong word? Open an issue on the repository, with the verse and the word.

## Freeze

Written 2026-12-31 (UTC) before any tagging. This helper was not allowed to commit, so git history alone cannot prove
the order; `freeze.sha256` records the hashes taken at the freeze, and the frozen files must match them.

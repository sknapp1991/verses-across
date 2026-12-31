# Short meanings for every lemma (and joining look-alikes)

Every Arabic word of Juz ʿAmma (surahs 78-114, Tanzil text) now has a ruled lemma, root and part of speech. You write
one short English meaning for each lemma. You tagged none of the words.

## Rules for the meanings

- Read `workbench/quran-word-numbers/FORMAT.md`, section "Meanings", and follow it.
- **The dictionary sense of the word in general**, plain modern English, 1-6 words. No interpretation, no
  commentary, no school's reading, no doctrinal gloss. No thee/thou/hath.
- **Several senses** go in one meaning separated by `; ` (semicolon and space) only when the word really has distinct
  senses, and list first the sense(s) these surahs use (the packet shows up to two places). Every lemma with `; ` will
  later get a per-place meaning at each of its places, so don't add senses for show. A comma inside one sense is fine
  ("cover, wrap").
- Verbs as English verbs in the base form ("know", "ask one another", "be cut off"); nouns as nouns ("mountain");
  adjectives as adjectives ("great"); particles by their function ("and; by (in oaths)", "in", "not").
- **Pronouns** lowercase, also where God may be meant: هُوَ "he; him; his; it, its" style, by what the pronoun can be.
- **Fixed key terms** (exact wording): ٱللَّه **Allah** (never "God"); رَبّ **Lord**; إِلَٰه **god**; دِين **judgment;
  religion, way of life**; كُفْر **disbelief**; كَافِر **disbeliever**; تَقْوَى **mindfulness (of Allah)**; صَلَاة
  **prayer**; زَكَاة **alms**; آيَة **sign; verse**; جِنّ **jinn**; إِسْلَام **submission**; جِهَاد **striving**;
  ٱلرَّحْمَٰن **the All-Merciful**; رَحِيم **merciful**. Names: the usual English name (Pharaoh, Thamud, ʿAd,
  Quraysh, Abraham, Moses).
- Work from the Arabic and your own knowledge. No browsing. Never use or recall the Quranic Arabic Corpus, Tarteel QUL,
  any word-by-word Quran, or any modern copyrighted translation (Sahih International and the like). Do not read
  `data/quran-words/` or other folders under `workbench/quran-word-numbers/rounds/`.

## Look-alikes

At the end of the packet are groups of lemmas with the same letters and root but different vowels or part of speech.
If two in a group are **the same dictionary word written two ways**, join them: the one with fewer places goes into
the other. If they are different words (a verb and its verbal noun, مَلِك "king" and مُلْك "dominion"), leave them.
You may also join any other pair you notice in the list that is one word written two ways.

## Input

`packet.txt` in this folder: each lemma as `lemma~root~pos<TAB>count`, then up to two places
(`place word | verse`), then the look-alike groups.

## Output (UTF-8, tab-separated, in this folder)

- `glosses.tsv`, header `lemma	root	pos	gloss`, one line per lemma of the packet (copy `lemma`, `root`, `pos` exactly
  from the packet), every lemma, in packet order.
- `joins.tsv`, header `from	to	reason`: `from` and `to` as `lemma~root~pos` copied exactly from the packet. Write the
  header even if there are no joins. Don't write a meaning line for a lemma you joined away (its meaning is the
  target's).

Reply with one line: `glosses: <n> lemmas, <n> with several senses, joins: <n>`.

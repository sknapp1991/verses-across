# Errata: eBible.org, Brenton's Septuagint Greek (grcbrent)

NOT SENT. Nothing here goes to anyone without the owner's yes on the exact text (see README.md).

## How to report

eBible.org (https://ebible.org/Scriptures/details.php?id=grcbrent), from the project's own account, as for the other
eBible.org texts (ebible.md). Say plainly that these were noticed by software and an AI's reading, not by a person
checking page images. Re-check each row against eBible's current USFM before sending.

## Errors in 1 Maccabees (10 rows: 0 high, 7 medium, 3 low)

Locations are the book's own chapter and verse (Verses Across shows the same numbers). "Upstream has" is the word as it
stands in the Greek column of Verses Across (`data/texts/bible/greek/1ma`), imported from eBible's grcbrent; check the
live USFM before sending.

Found while linking each Greek word of 1 Maccabees to our AI translations (December 29, 2026; record:
`docs/wordlinks-rvr1909-ai-deut-1ma.md`). The aligners (AI) flagged 9; the 10th (15:10 δυνάσεις) was noticed while this
list was made. Evidence: each "upstream" form is either not a Greek word or does not fit the sentence, and where our Spanish
AI translation (made from this Greek) shows the word, it reads the intended one. Not read on page images of Brenton's 1851 edition: some
of these may be the printed edition's own misprints, which the README says are not reported. Sureness: **Medium** where
the upstream form is not a word at all; **Low** where it is a real word that could be the edition's own reading. The
Greek in Verses Across is left as imported; the word links give the intended word's dictionary form.

| Location | Upstream has | Should be | Note | Sure |
|---|---|---|---|---|
| 1 Maccabees 8:8 | `Αυδίαν` | `Λυδίαν` | Lydia, in a list of lands (India, Media, Lydia); Α for Λ, and no breathing | Medium |
| 1 Maccabees 9:69 | `ὠργίσθηθυμῷ` | `ὠργίσθη θυμῷ` | two words run together | Medium |
| 1 Maccabees 10:82 | `φάραγγα` | `φάλαγγα` | "ravine" for "phalanx": Simon engages the enemy's line; the Spanish AI translation ("escuadrón") and its translator's note read φάλαγγα | Low |
| 1 Maccabees 12:40 | `ἀπολυσαι` | `ἀπολέσαι` | "to destroy him" (the Spanish AI translation: "destruirle"); the form has no accent and reads as "release" | Medium |
| 1 Maccabees 12:45 | `χειρῶν` | `χρειῶν` | "those in charge of affairs"; "hands" does not fit | Low |
| 1 Maccabees 12:52 | `τᾶς` | `πᾶς` | "all Israel mourned"; τ for π | Medium |
| 1 Maccabees 13:1 | `ἐκ ρίψαι` | one word: `ἐκρῖψαι` ("to cast out"), as our word links read it, or `ἐκτρῖψαι` ("to destroy"), as the Spanish AI translation's "destruirla" could suggest | the word is split; which word was meant needs a page image | Medium |
| 1 Maccabees 15:10 | `τσὺς` | `τοὺς` | the article; σ for ο | Medium |
| 1 Maccabees 15:10 | `δυνάσεις` | `δυνάμεις` | "the forces"; σ for μ; not a word. Its lemma in our links was already δύναμις | Medium |
| 1 Maccabees 16:17 | `κατὰ` | `κακὰ` | "repaid evil for good"; κατὰ "according to" does not fit before ἀντὶ ἀγαθῶν | Low |

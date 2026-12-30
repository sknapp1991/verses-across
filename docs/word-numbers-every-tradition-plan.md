# Word numbers for every tradition: plan (Dec 30, 2026)

The owner's ask (Dec 30): "every text of faith in every language - the same care we give to the bible ... like the
strongs system of our own for all the other faiths from the original. Including the original text or pictures or
whatever ... as expansive as possible ... even if it is AI ... share everything inbetween to allow and enable everyone
else to help us".

So, for each tradition's core texts we want four things the Bible already has:
1. **The original** beside the translations.
2. **Word numbers**: tap a word and see the original word, its dictionary form (lemma) and root, a meaning, and every
   other place it appears.
3. **Pictures of the original** (manuscripts, old printings) where they are openly licensed.
4. **Everything in the open**: sources, rounds, problems found, the method and its changes.

This plan builds on `docs/word-numbers-plan.md` (the data format, the numbering namespaces, the 1 Maccabees pilot) and
`docs/quran-word-by-word-plan.md` (the Quran gloss pilot). It does not repeat them. The workbench this plan publishes
into is the one in `docs/open-translations-plan.md` (committed in 5438a5a); where the two differ, that plan decides
the workbench and this one decides the word data.

Tags: **(seen)** = I read it in our repo; **(sourced: URL)** = I read the licence at that link today; **(guess)** = not
checked, treat it as a lead.

## 1. Where each tradition stands

"Open enough" means public domain, CC0, CC BY or CC BY-SA. We can merge those into our data, credited (share-alike kept
in its own file, as the plan for Chinese already does). Non-commercial (NC) or "no changes" data we never merge. At
most we show it as published, with its notice, or link to it.

### Islam: Quran, hadith
- **Original we have:** Tanzil Uthmani, CC BY 3.0, verbatim only (seen: catalog `tanzil`). Hadith Arabic, public
  domain (seen: `hadith-ar`). The word glosses for surahs 1 and 112-114 are done, but hidden (seen:
  `data/quran-words/`).
- **Morphology:** the Quranic Arabic Corpus is GPL, and its file header says "CHANGING IT IS NOT ALLOWED"
  (sourced: https://corpus.quran.com/download/). **Not usable.** Tarteel's QUL sets a licence for each resource. On
  Dec 21 its maintainer wrote that "most of resources we've mention here have CC by 4.0 licence" and that the roots
  and stems are "ready for production usage" (sourced:
  https://github.com/TarteelAI/quranic-universal-library/issues/1239). The morphology page's licence tab showed no
  licence text when fetched without signing in (sourced: https://qul.tarteel.ai/resources/morphology?tab=licence).
  Whether QUL's roots trace back to the GPL Corpus, and how its English word-by-word is licensed: (guess, unread).
  **A real lead, but not usable until the roots, lemma and stem resources' own licence tabs say CC BY 4.0 (or
  similar) and name where the data came from.** If they do, our roots could be checked against them, and even taken
  from them, credited.
- **Our path:** roots worked out by rule from the vowelled Arabic plus a hand-checked exception list, as section 3 of
  the Quran plan already proposes. A root id (`VA-ARA` + a number, the root kept in the entry; see the prefix table
  in section 2) is the "number". The dictionary is Lane's Lexicon (1863-93; public domain by date, guess), used for
  sample checks and short definitions. The hadith reuses the same roots.
- **Images:** Birmingham Quran folio 2 recto on Wikimedia Commons is tagged as "a faithful photographic reproduction
  of a two-dimensional, public domain work of art", with the Public Domain Mark 1.0. The same page notes a missing US
  tag, and the photographs came from the library's Flickr set (sourced:
  https://commons.wikimedia.org/wiki/File:Birmingham_Quran_manuscript_folio_2_recto.jpg). Check each other folio's
  page, and the library's own Flickr licence, before hosting. The PD-art rule may not hold in the UK (guess). Corpus
  Coranicum and library manuscripts: link out only (guess).

### Judaism: Tanakh, Mishnah, Talmud, Midrash, Mishneh Torah
- **Tanakh:** done. The Masoretic Text has Strong's numbers through OSHB (CC BY 4.0) and STEP (CC BY 4.0) (seen).
- **Mishnah:** Hebrew Vilna 1913, public domain (seen). **Talmud:** Wikisource, CC BY-SA (seen). **Yerushalmi:**
  Guggenheimer, CC BY (seen). **Midrash Rabbah:** CC BY-NC (seen): show only; no word data built on it is released.
- **Lexicon:** Jastrow (1903; the print is public domain by date, guess). Sefaria's digital copy is labelled public domain by some
  re-users and CC BY-NC by one (sourced, second-hand: https://github.com/menachemshapiro/Jastrow-Book). **Check the
  licence field on Sefaria's own record before use.** Strong's H numbers cover biblical Hebrew words in the Mishnah.
  Rabbinic words and Aramaic would get `VA-H` ids (Aramaic as `VA-ARC` if kept apart; see the table in section 2), with Jastrow's page as the crosswalk.
- **Effort:** L for the Talmud. M for the Mishnah (its Hebrew is close to biblical Hebrew).

### Buddhism: Dhammapada, Pali Canon
- **Original we have:** the Mahāsaṅgīti Pali from SuttaCentral, CC0 (seen: `pli`, `sc-pli`, `abh-pli`). Sujato's
  English is also on the site, also CC0, and makes a strong word-level witness.
- **Morphology/lexicon:** the Digital Pāḷi Dictionary is CC BY-NC-SA 4.0
  (sourced: https://github.com/digitalpalidictionary/dpd-db). **Not mergeable.** It is the best tool there is, so
  link to it from the card. The PTS Pali-English Dictionary (1921-25) is probably public domain in the US by date
  (guess: published before 1931). In the UK it may stay protected until about 2029 (guess: co-editor Stede died 1958).
  Online copies carry "free distribution / non-profit" notices (sourced:
  https://github.com/suttacentral/sc-data/issues/460). Use the archive.org scan, not those copies.
- **Our path:** `VA-PLI` lemma ids made by AI from the CC0 text, checked against Sujato and sampled against the PED scan.
- **Images:** Burmese and Sinhalese palm-leaf manuscripts on Commons (guess).

### Hindu traditions: Bhagavad Gita (then Upanishads, Vedas, epics)
- **Original we have:** the Gita in Devanagari, public domain (seen: `sanskrit`, from Wikisource's Besant 4th
  edition). Besant's English is on the site, public domain (seen). No original yet for the Upanishads, Vedas,
  Ramayana or Mahabharata (seen: those works are English-only).
- **Morphology:** the Digital Corpus of Sanskrit (DCS) CoNLL-U data is CC BY 4.0
  (sourced: https://github.com/OliverHellwig/sanskrit/tree/master/dcs/data/conllu, readme). The DCS website says
  CC BY 3.0 for the older dump. `samskritam` publishes a word-by-word Gita built on the DCS, with data under CC BY 4.0
  (sourced: https://github.com/ssriramhere/samskritam). Its per-word fields are not yet read. If we use it, take
  only the fields that come from the DCS: its verse translations are AI-made and labelled unchecked by its own README. Whether the DCS covers
  the Mahabharata, Rigveda and Upanishads: **(guess: yes)**.
- **Lexicon:** Monier-Williams (1899) is public domain in print, but the Cologne digital edition is CC BY-NC-SA 3.0
  (sourced: https://raw.githubusercontent.com/sanskrit-lexicon/csl-orig/main/v02/mw/mwheader.xml). **We can't merge
  Cologne's data.** Use it only as a link, and do sample checks against the archive.org scan.
- **Our path:** use DCS lemma ids as the crosswalk, with our own `VA-SAN` ids as the stable number. Definitions are
  short AI glosses checked against Besant and the MW scan.
- **Images:** Gita manuscripts on Commons (guess).

### Sikhism: Guru Granth Sahib
- **Original we have:** the Gurmukhi, public domain, one line per verse, angs as chapters (seen: `ggs-gurmukhi`).
  Shabad OS's README hedges: "most gurbani and panthic texts are free of known copyright restrictions", and "We
  identify it as being in the public domain". It names a licence only for its code (MIT), not for the data. It also
  sets a condition: "The honor and reputation of the original works are to be maintained", and changing the words in
  a way that "distorts or mutilates the original work is forbidden" (sourced: https://github.com/shabados/database).
  Khalsa's English has no formal licence (seen), so we never build data on it.
- **Lexicon:** Mahan Kosh (Bhai Kahn Singh Nabha, 1930). It is public domain in the US by date (1930 works entered
  US public domain in Jan 2026) and probably in India (guess: author died 1938). A JSON edition exists
  (sourced: https://github.com/redroyals/mahan-kosh-multilingual). Its licence file could not be read; a re-user
  calls it CC BY 4.0 (second-hand). Its machine translations are not the author's words. Use only the original
  Gurmukhi entries, and only after reading the licence file.
- **Our path:** `VA-PAN` ids (section 2 table). The Mahan Kosh headword is the crosswalk. Pilot on Japji Sahib.
  Word links are an overlay: the Gurmukhi is never changed, split or re-spelled in what we show or release. That
  keeps Shabad OS's no-distortion condition, and it matches what the Tanzil Quran requires.
- **Images:** early birs are not openly photographed (guess). This tradition is sensitive about images of the
  Granth, so ask first (decision 7).

### Chinese traditions: Tao Te Ching, Analects, Mencius, Great Learning, Mean, I Ching, Huainanzi, Zhuangzi
- **Originals we have:** all except the Zhuangzi and the Liezi (seen). Public domain, except the Huainanzi, which is
  CC BY-SA (seen).
- **Numbers:** the Kangxi dictionary position, from Unihan `kKangXi`, under the Unicode License V3 (sourced:
  https://www.unicode.org/license.txt; seen: `data/raw/unihan`). One character is one id, so numbering costs almost
  nothing. The work is the gloss in context. Compounds come from CC-CEDICT (CC BY-SA, seen in word-numbers-plan).
  Kanripo texts are CC BY-SA 4.0 (sourced: https://github.com/kanripo) and can supply a Zhuangzi original.
- **Images:** the Mawangdui and Guodian Laozi on Commons (guess).

### Japanese: Kojiki, Nihongi
- **Original we have:** the Kojiki in kanbun, CC BY-SA from Wikisource (seen). A Nihongi kanbun is in progress
  (seen: untracked `data/texts/nihongi/shoki-kanbun/`).
- **Corpus:** the Oxford-NINJAL Corpus of Old Japanese is CC BY 4.0. It includes all 112 Kojiki songs with
  annotation (sourced: https://oncoj.ninjal.ac.jp/ and https://github.com/ONCOJ/data). The GitHub release says the
  CC BY 4.0 covers "the corpus annotation", so the song text itself we take from our own public-domain kanbun, and
  only the annotation from ONCOJ.
- **Our path:** the songs come from ONCOJ. The prose uses the Chinese-character method. Characters used only for
  their sound (man'yōgana) are marked "sound", not glossed.
- **Images:** the Shinpukuji manuscript of the Kojiki (guess: NDL or Commons).

### Egyptian: Book of the Dead (and Ptah-hotep)
- **Original we have:** none. Renouf's English only (seen).
- **Corpus:** the Thesaurus Linguae Aegyptiae (TLA) is CC BY-SA 4.0. It has hieroglyphs, transliteration, TLA lemma
  ids and glosses (German translation) (sourced:
  https://huggingface.co/datasets/thesaurus-linguae-aegyptiae/tla-Earlier_Egyptian_original-v18-premium). **But
  that dataset "only contains text witnesses from before the start of the New Kingdom"**: 12,773 intact sentences
  of 55,026 in corpus v18. So it very likely has none of the Book of the Dead, which is New Kingdom and later (the
  dataset card doesn't name it). Whether another open TLA release has the Book of the Dead, or whether TLA lemma ids
  alone could number it: coverage unconfirmed. If they can, TLA lemma ids would be the crosswalk, with credit, in a
  share-alike file. The Instruction of Ptah-hotep (Middle Kingdom) is more likely to be in this dataset (guess).
- **Images:** Budge's Papyrus of Ani facsimiles (1890 and 1894), public domain, on archive.org and Commons (sourced:
  https://archive.org/details/papyrusofanirepr01budg). Budge also printed the Ani text with an interlinear
  transliteration and translation (1895) (guess: check the scan). That would be a public-domain answer key.
- **Effort:** L. The hieroglyphs need a font, or images of the signs.

### Zoroastrian: Gathas, Yasna, Yashts, Vendidad
- **Original we have:** none. English only (seen; `data/raw/avesta/yasna.htm` is English, seen).
- **Text and lexicon:** Geldner's edition (1886-96) and Bartholomae's Altiranisches Wörterbuch (1904), both public
  domain by age (guess). No open lemmatised Avestan corpus is known to us (guess).
- **Images:** for the Avestan Digital Archive, "The copyrights of the pictures of manuscripts remain by their
  respective Libraries" (sourced: http://ada.usal.es/pages/isbn). **Link only.**
- **Effort:** L.

### Others
- **Ethiopian (Ge'ez):** the text is CC BY-SA from Beta maṣāḥǝft (seen). For the Dillmann lexicon, the dictionary
  application's record says CC BY 4.0, but the TraCES corpus record says CC BY-NC-ND and also tags itself "cc-by"
  (sourced: https://www.fdr.uni-hamburg.de/record/702 and /record/707). **Blocked until that is clarified**, as the
  earlier plan said.
- **Maya (Popol Vuh):** only Ximénez's Spanish is on the site. The K'iche' would come from the Newberry manuscript
  (Ayer MS 1515, digitised; rights not stated; sourced:
  https://www.newberry.org/collection/research-guide/popol-vuh) or the World Digital Library copy. Effort L, and there
  is no open K'iche' lexicon. Keep the earlier plan: key names and terms only.
- **Bahá'í:** the originals and translations are under the Bahá'í Reference Library's non-commercial, unaltered terms
  (seen). **No word data.** Show as published only.
- **Jain, Tamil (Tirukkural), Persian poetry (Hafez, Khayyam, Masnavi), Nahuatl, Finnish:**
  - Jain: Prakrit originals not on the site.
  - Tirukkural: Tamil original not on the site (guess: Project Madurai has it, with distribution terms to check).
  - Persian: Wikisource CC BY-SA (seen); Steingass's dictionary (1892) is public domain (guess).
  - Later waves.

## 2. Where no open dataset exists: how we build our own

The same skeleton as the 1 Maccabees pilot (seen: `docs/wordlinks-rvr1909-ai-deut-1ma.md`), per text:

1. **Freeze the record first.** Before any tagging, write `docs/wordlinks-<text>.md` with:
   - the source edition, its licence and its hash
   - the lemma rules (where to cut words, sandhi, prefixes)
   - the pass bar (for example: planted errors caught at least 90%; final 100-word sample at most 2 wrong)
   - the key-terms list (divine names and loaded words, one rendering each), as the ai-translation-standard skill
     asks.
2. **Lemma list.** Start from an open list where there is one (DCS, TLA, ONCOJ, Unihan, Strong's/STEP). Otherwise
   Claude proposes lemmas in batches, from the original only, with no browsing of NC sources. Every new id is
   checked against the open lists first. Ids are never reused or renumbered (rule kept from word-numbers-plan).
3. **Two independent passes.** Two taggers that can't see each other, ideally different model families (Claude
   plus a local model, where one reads the language). Where they agree, the tag stands. Where they disagree, a third
   reader rules and the ruling is logged. The agreement rate is published.
4. **Planted errors.** Hide known wrong tags (wrong root, wrong person, a neighbour's lemma) and score the checkers.
   A checker that catches under the bar fails the round.
5. **Sample against a public-domain printed lexicon.** A reader checks a random sample against the page scan of
   MW 1899, the PED, Lane, Jastrow, Kangxi, the Mahan Kosh or Bartholomae, and logs the page number. This is the one
   check not made by AI alone.
6. **Label.** "AI-built word data, beta. Made and checked by AI; no fluent person has checked it yet." It shows on
   the card, the methods page and the download. It stays until a fluent person signs a sample.
7. **Corrections flow back.**
   - A "Report this word" link on every card files a ticket (the hub, or a GitHub issue once decided) carrying the
     verse, the word index and the current tag.
   - A ruling edits the source JSON. The verse hash keeps stale links out of the reader. The change goes into
     `docs/errata/<text>.md`.
   - People who send corrections are credited by the handle they choose (decision 6).
8. **One id scheme.** An id is `VA-` + a fixed tag + a four-digit number, read by the rule
   `^VA-([A-Z]{1}|[A-Z]{3})(\d{4,})$`. The tag is always letters and the number always digits, so no id can be
   mistaken for another. Shipped and planned single-letter tags stay as `docs/word-numbers-plan.md` set them, never
   renumbered. Every new tag is three letters, from the ISO 639-3 code.

   | Tag | Language | Status |
   |---|---|---|
   | G | Greek | shipped (1 Maccabees) |
   | H | Hebrew | planned (word-numbers-plan) |
   | Z | Chinese | planned there; Kangxi ids (`KX`) used first |
   | E | Ge'ez | planned there; blocked (section 1) |
   | L | Latin | planned there |
   | ARA | Arabic (Quran, hadith) | new |
   | ARC | Aramaic (Talmud), if kept apart from H | new |
   | PLI | Pali | new |
   | SAN | Sanskrit | new |
   | PAN | Gurmukhi / Punjabi and the Granth's other languages | new |
   | OJP | Old Japanese | new |
   | EGY | Egyptian | new |
   | AVE | Avestan | new |
   | QUC | K'iche' | new |

   This table is the one list; `docs/word-numbers-plan.md`'s namespace table should point here once the owner
   agrees.
9. **Publish everything.** The source hash, every round's input and output, rulings, failed samples and the method
   changelog all go into the workbench of `docs/open-translations-plan.md`. The ids and the links we make are CC0.
   Anything built on share-alike inputs (TLA, CEDICT, Wiktionary, Kanripo) sits in its own file under that licence.

## 3. Ranked order (benefit to readers per hour)

| # | Text | Why first | Effort | Licence state |
|---|---|---|---|---|
| 1 | **Bhagavad Gita** (pilot) | widely read; ~700 verses; open lemma data (DCS, CC BY 4.0); a public-domain English beside it on the site | M | clean (sourced) |
| 2 | Tao Te Ching, then Analects, Great Learning, Mean | ids are free (Kangxi); 81 short chapters; originals already in place | S each | clean (sourced) |
| 3 | Dhammapada | 423 verses; CC0 text and English; our own lemma list (DPD is NC) | M | clean text, own lemmas |
| 4 | Quran, Juz ʿAmma then onward | most readers of all; glosses pilot done; roots must be ours | L (weeks) | Tanzil verbatim, OK as an overlay (seen) |
| 5 | Guru Granth Sahib, Japji Sahib first | text is public domain; Mahan Kosh 1930 | M for the pilot, L in all | Mahan Kosh JSON licence unread |
| 6 | Kojiki songs, then prose | ONCOJ annotation is CC BY 4.0 | M | annotation open (sourced); text from our own kanbun |
| 7 | Mishnah | close to biblical Hebrew; Strong's covers much of it | M | Jastrow digital licence unconfirmed |
| 8 | Upanishads and the Rigveda (add originals first) | DCS reuse after the Gita | M-L | (guess) DCS coverage |
| 9 | Book of the Dead | public-domain Ani facsimile; TLA open but its released dataset stops before the New Kingdom | L | coverage unconfirmed |
| 10 | Avesta, Popol Vuh (K'iche'), Talmud, hadith, Ge'ez | big, or no open lexicon, or blocked | L | mixed / blocked |

Images run alongside, from the start of each text. They cost little: a page on the work linking public-domain scans.

**The pilot (recommended): the Bhagavad Gita, chapter 2 first, then all 18 chapters.**
- Gita chapter 2 is the most-read chapter (guess). It is 72 verses, about 900 words (guess).
- Inputs:
  - the Gita text we already have (seen)
  - DCS lemmas and grammar (CC BY 4.0, sourced)
  - Besant's English (public domain, seen) for the word-to-word alignment
  - the MW 1899 scan for the printed-lexicon sample
- The main risk is that our Wikisource text and the DCS edition differ, and that sandhi joins words in print. So
  step 0 is a text diff between the two editions.
- Output in the existing format: `data/wordlinks/besant/gita.json`, numbers on the Sanskrit column too.
- Estimate: chapter 2 in a day of helper runs. The whole Gita in about a week at the current budget (guess, scaled
  from 1 Maccabees: about 18,000 Greek words took about 60 helper runs).
- In parallel and cheap: **Tao Te Ching chapter 1-81 Kangxi numbers** (S), because the ids need no AI.

## 4. Honest limits

- **Licences that block us:**
  - the Quranic Arabic Corpus (GPL, no changes)
  - DPD and Cologne MW (NC-SA)
  - Midrash Rabbah (NC)
  - the Bahá'í texts (NC, unaltered)
  - Khalsa's English (no licence)
  - the TraCES corpus (conflicting records)
  - Avestan manuscript photos (held by the libraries)
  - possibly the Newberry Popol Vuh images and the Mahan Kosh JSON (unread)

  We link to these. We don't copy them.
- **Scripts and fonts:**
  - Gurmukhi, Devanagari, Ge'ez and Arabic are fine with web fonts.
  - Egyptian hieroglyphs need a font (Noto Sans Egyptian Hieroglyphs (guess)) or sign images.
  - Avestan script needs Noto Sans Avestan (guess); transliteration is safer at first.
  - Old Safari (the brother's test device) must still render all of these.
- **AI blind spots:**
  - The same model family proposes and checks, so they can share blind spots. The 1 Maccabees record shows two
    readers of one sample finding different faults (seen).
  - Claude's Ge'ez, Avestan, K'iche' and Egyptian are weak. Its Pali and Sanskrit are better but miss sandhi and
    compounds.
  - The planted-error rate proves the checkers can fail, not that the data is right.
- **Theology:** loaded words (Allah, dharma, nirvana, Waheguru, dao) get one fixed rendering per text, from the
  key-terms list, plus a note on the range of meaning. Gloss the plain sense; never pick one school's reading.
- **What "beta" must say to readers:**
  - the data was made and checked by AI
  - how it was checked (link)
  - that no fluent person has checked it yet
  - that it may contain errors
  - how to report a word
  - that it is not a translation and not an authority of the tradition

## 5. Decisions only the owner can make

1. **Pilot.** Gita (clean licences, medium size), the Quran (most readers, but its roots must be ours and it runs for
   weeks), or the Dhammapada. *Recommend:* the Gita now, plus Tao Te Ching Kangxi numbers alongside; the Quran's
   Juz ʿAmma next.
2. **Licence for what we make.** The Quran glosses and the AI hadith are now "site only" (seen). That conflicts with
   "share everything inbetween", and it is our choice, not a licence limit: the hadith Arabic is public domain
   (LICENSES.md), and Tanzil's verbatim rule covers its Arabic, not our glosses. But the AI hadith's final samples
   failed (3, then 14, then 52 errors; its chains of narrators are shortened), so it is not ready to give away as a
   finished text. *Recommend:*
   - CC0 for our own ids, links and glosses, text by text, **only after that text passes its frozen bar**. Until
     then it stays site-only, as now.
   - CC0 can't require anyone to keep the AI label. So the files carry the label and ask that it be kept, as a
     request, not a condition.
   - Share-alike inputs stay in their own CC BY-SA files.
   - When a text is released, `src/lib/reuse.ts` (its terms, around line 123) and `docs/quran-word-by-word-plan.md`
     (the licence line, around line 215) change with it.
3. **NC datasets (DPD, Cologne MW, Midrash).** *Recommend:* link from the card, never merge. Optionally the owner
   writes to the DPD and Cologne maintainers asking for a CC BY grant for our use. That is his message to send.
4. **Numbers: ours or theirs.** *Recommend:* public-domain systems where they exist (Strong's, Kangxi). Otherwise our
   own `VA-` ids as the stable spine, with a crosswalk column to DCS, TLA, ONCOJ, Mahan Kosh and Jastrow, because
   others' ids can change and their licences differ. Agree the one id scheme in section 2 (single-letter tags kept,
   three-letter ISO 639-3 tags for every new language).
5. **Where beta word data shows.** *Recommend:* only behind the existing # switch, with the beta line on every card;
   never on by default until a fluent person signs a sample.
6. **Outside correctors.** A "Report this word" path that goes public (GitHub issues) or stays private (hub).
   *Recommend:* GitHub issues on the public repo, credit by chosen handle, rulings logged in errata; the owner sets
   it up on his account.
7. **Images.** Host copies (R2) or link to the holders' viewers. And whether to show images of the Guru Granth Sahib
   at all, given how it is revered. *Recommend:* host only public-domain/CC0/CC BY images; link everything else. For
   the Granth, show the printed text only until a Sikh reader is asked.
8. **Seeking human checkers.** Whether to ask fluent readers (scholars, communities) to sign samples, and how
   public that ask is. *Recommend:* yes, one text at a time, starting with the pilot; the ask goes out under the
   site's name, his click.

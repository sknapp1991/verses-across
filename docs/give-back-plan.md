# Give-back plan: sharing what we made (research, Dec 22, 2026)

Goal: what Verses Across made that others can use goes back to open repositories, freely, honestly labelled.
Covers roadmap rows **SH** (AI translations) and **AU** (audio), and works beside `docs/multilingual-plan.md`.

Research only. Nothing was uploaded, no accounts were made, nobody was contacted.

**How sure:** "checked" = the page was read on Dec 22, 2026 (mostly through a summarising fetch tool, so re-read a page
before relying on exact wording). "snippet" = search result only. "memory" = general knowledge, not checked.
Counts were measured from the repo and the local audio cache that day. This is not legal advice.

## 0. The short version

1. **Send fixes upstream first.** We have already corrected errors in other projects' files. Small, checkable, welcome,
   and no licence decision needed.
2. **Internet Archive** takes nearly everything we made, under our own labels.
3. **The most original items are small:** English from Ge'ez (Meqabyan, Sinodos), from French (Qalēmentos 1-3,
   Galilee) and from Ximénez's Spanish (Popol Vuh), plus hand-corrected old books.
4. **LibriVox can take neither our computer voices nor our AI translations.** We can still help them (section 6).
5. **Licence:** CC0 for our AI translations from public-domain sources; CC BY-SA 4.0 stays for the Ge'ez ones.

Not "firsts", so don't present them that way (memory, check before any claim): free older Spanish (Reina 1569), French
(Crampon 1923) and German (Luther) Deuterocanons exist, and Legge translated all of Mencius. Our versions are still
worth sharing as new, plain, labelled translations.

## 1. Inventory

| # | What | Size | Where it lives | Licence today | State |
|---|---|---|---|---|---|
| a1 | AI translations, "little or nothing free in English" (our read, not proven): 1-3 Meqabyan (1,385 verses), Sinodos 3 parts (212), Qalēmentos 1-3 (552), Testament in Galilee 1-11 (16), Popol Vuh from Ximénez (160) | ~150k words | `data/texts/*/ai-*` | CC BY-SA 4.0 (the first two), CC0 1.0 (rest, since Dec 22) | Live |
| a2 | AI translations, other: Deuterocanon into Spanish, French, German (4,082 verses each); Mencius (259); Hadith, first book of each collection (413) | ~370k words | `data/texts/` | CC0 1.0 (Deuterocanon, Mencius, since Dec 22); hadith: on this site only; not offered for reuse elsewhere (Dec 29) | Live |
| a3 | Huainanzi from the Chinese | drafts for 20 chapters | `data/ai-translations/huainanzi` | not set | In progress |
| b1 | Public-domain books we corrected from rough OCR, typed or rebuilt: Odeberg 3 Enoch (19.8k words), Harden Didascalia (59k), Testament of Our Lord (23.7k), Manilius (42.9k, typed), Ptolemy's star catalogue (1,028 stars, typed), Ximénez Spanish (34k), Grébaut and Guerrier French (46.7k), Kojiki without footnotes (45.3k), Mair's Callimachus, Lycophron, Aratus (37.6k), Pindar (45k), Fasti (114k), Surya Siddhanta and Panchasiddhantika (34k), Alchemy of Happiness, Bird-Parliament, Liezi, Woods' Yoga Sutras, Mesha Stele, Egyptian-Hittite treaty, Cuentos y leyendas | ~23 books, ~600k words | `data/texts/`, method in `LICENSES.md` | Public domain (in the US) | Live; checking depth varies a lot |
| b2 | Trent catechism (~185k words), Markandeya Purana (~160k), Garuda Purana (~241k) | ~586k words | folders in `data/texts/` | to be settled in `LICENSES.md` | **Not in the catalog yet; do not share until reviewed** |
| b3 | Corrections to other projects' files (list in section 5, phase 1) | hundreds of fixes | the `FIXES` lists in `scripts/` | facts, nothing to license | Ready to draft |
| c1 | Verse-aligned Bibles on one numbering grid + versification maps | 26 versions, 779,850 verses, 11 languages; 13 maps | `data/texts/bible`, `data/versification` | per version (mostly PD) | Live |
| c2 | Aligned pairs outside the Bible: Ge'ez-English 1,597 verses; Chinese-English classics; French-English 568; Spanish-English 160; Sanskrit-English Gita 701 | small | `data/texts/` | per side | Live |
| d1 | Computer-voice read-along + verse timings (11 voice/text sets: Bibles in en, es, fr, it, pt, el, la; 1 Enoch) | 12,901 chapter MP3s, 14.0 GB | `.cache-audio`, R2 | follows the text; voices Apache-2.0 / CC0 | Live |
| d2 | Verse and word timings for **human** LibriVox readings | 8,448 chapter files, 63 versions, 26.7 GB of cut audio | `.cache-audio/*/librivox`, R2 | audio PD (LibriVox); timings ours | Live |
| e | Cross references (991 MB JSON, includes Library books), 111 themes, echoes, word journeys, places, word data (61 MB) | | `.cache-xref`, `data/`, `public/` | ours, except word data CC BY-SA 4.0 and places CC BY 4.0 (+ OpenStreetMap ODbL) | Live |
| f | The code | | public GitHub repo | AGPL-3.0-or-later (`LICENSE`, `README.md`) | Already shared |

## 2. Destinations

Effort: S (an evening of prep), M (a few sessions), L (weeks). "Owner" = the owner makes the account, logs in, runs any
`configure` step himself and presses publish. Claude prepares files and metadata.

| Destination | Takes | Licence needed | Labelling / rules | Account (owner) | Effort | Verdict |
|---|---|---|---|---|---|---|
| **Internet Archive** (texts and audio) | a1, a2, b1, d1, data zips | any; give `licenseurl` or `rights` | No AI rule found. Needs identifier, mediatype, title, description, subjects | yes + `ia configure` | S-M | **Yes, first** |
| **GitHub releases** (our repo) | data dumps of all of it | per file | Each file under 2 GiB, up to 1,000 assets (checked) | existing | S | **Yes** |
| **Hugging Face Datasets** | c, d2, d1 | a licence id in the card | Dataset card required; mark machine translations and computer voices | new | M | **Yes, phase 2** |
| **Zenodo** | versioned data snapshot with a DOI | a licence is required for public files | 50 GB per record; no AI rule found for depositors. A published record is effectively permanent (memory) | new | S | Yes, phase 2 |
| **Upstream projects** | b3 | n/a | Each has its own route (section 3) | per site | S | **Yes, first** |
| **Wikimedia Commons** | selected audio, page scans | free only (PD, CC0, CC BY, BY-SA; no NC) | `{{PD-algorithm}}` / AI-voice category; quality matters | Wikimedia | M | Small, careful samples |
| **Wikisource** | human editions proofread against a scan | CC BY-SA compatible or PD | No second-hand transcriptions | Wikimedia | L | Only for chosen books |
| **Project Gutenberg / Distributed Proofreaders** | complete published PD books | US clearance | Not contemporary works, so not our translations | PG/DP | L | Only for chosen books |
| **Wikidata** | records linking works and editions | CC0 | One item per edition; bulk needs bot approval (memory) | Wikimedia | S-M | Phase 3 |
| **OpenSLR** | speech datasets | open | Says it welcomes resources others created (checked); synthetic not addressed | contact | S | Maybe, for d2 |
| **LibriVox** | human volunteers only | PD | No AI audio, AI summaries or AI texts | forum | - | Help, don't upload |

## 3. What the rules say

### Internet Archive (checked)
- Upload guide: free account; title, identifier (5-80 characters), description, up to 10 subject tags.
  <https://help.archive.org/help/uploading-a-basic-guide/>
- `ia` tool: `ia upload --spreadsheet=list.csv` for bulk; default collection is Community Texts; `mediatype` "cannot be
  changed afterwards"; `test_collection` is a sandbox. <https://archive.org/developers/internetarchive/cli.html>
- Limits: 500 files or 500 GB per item, 5,000 files a day, related files grouped in one item. It does not want mirrors
  of other online content, so upload only what is ours or new, never copies of Gutenberg or LibriVox.
  <https://help.archive.org/help/uploading-what-is-not-ok-or-not-ok-to-upload/>
- Our own collection: after 50+ related items of one media type, ask info@archive.org.
  <https://help.archive.org/help/how-to-request-a-collection/>
- AI-generated uploads: no rule found. The current terms page could not be read (**unverified**).
- **Privacy (memory):** item metadata shows the uploader's account email publicly. Use a project address.

### Project Gutenberg and Distributed Proofreaders
- PG takes older published works with US copyright clearance (title-page scans to copy.pglaf.org); 2026 cut-off is
  published 1930 or earlier (checked). <https://www.gutenberg.org/help/copyright.html>
- "Contemporary works are not being accepted for the collection" (checked), which rules out our AI translations.
  <https://www.gutenberg.org/help/submitting_your_own_work.html>
- Our e-texts leave out introductions and footnotes and are split into verses, so they are not PG-ready books. The route
  would be a full production, alone or through DP (page images + OCR text per page, snippet; DP's own FAQ needs a login).
- Errata to existing PG books go by email with the eBook number and the exact line (checked).
  <https://www.gutenberg.org/help/errata.html>

### Wikisource (checked)
- "Wikisource no longer accepts any new texts from Project Gutenberg, or similar second-hand transcriptions of any
  sort." Proofread against a scan instead. <https://en.wikisource.org/wiki/Wikisource:What_Wikisource_includes>
- User translations are allowed in the Translation namespace, need a scan-backed original on that language's
  Wikisource, one translation per work, developed by consensus. Nothing found either way on AI translation.
  <https://en.wikisource.org/wiki/Wikisource:Translations>
- **Recommendation:** do not upload AI translations without asking at the Scriptorium first. Other-language
  Wikisources set their own rules (not checked).

### Wikimedia Commons (checked)
- Files must be free and "realistically useful for an educational purpose".
  <https://commons.wikimedia.org/wiki/Commons:Project_scope>
- June 2026, synthetic spoken-Wikipedia files were **kept**: "clear consensus against a broad categorical deletion",
  though poor ones can be deleted.
  <https://commons.wikimedia.org/wiki/Commons:Deletion_requests/Files_in_Category:Spoken_Wikipedia_articles_using_English-language_speech_synthesis>
- Nov 2025, a commercial TTS file was deleted because the provider had not released possible sound-recording rights
  (German law). Ours runs locally on an Apache-2.0 model, so we can state the release ourselves.
- The 2026 AI-media policy vote covered visual files; audio was left out.
  <https://commons.wikimedia.org/wiki/Commons:Requests_for_comment/Policy_update_for_AI_content>

### Data repositories
- Hugging Face: the card's YAML holds `license`, `language`, tags (checked,
  <https://huggingface.co/docs/hub/datasets-cards>). Free public storage is best-effort; be a reusable dataset, not a
  file dump (checked, <https://huggingface.co/docs/hub/storage-limits>). Content policy bans deceptive content; nothing
  specific on synthetic voices (checked).
- Zenodo: "Users must specify a license for all publicly available files" (checked,
  <https://about.zenodo.org/policies/>).
- GitHub release limits (checked): <https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases>
- OPUS parallel corpora: no self-service submission found; write to the maintainers (snippet). Our non-Bible pairs are
  too small to matter there yet, and Bible parallel corpora already exist at scale (BibleNLP / eBible corpus, snippet:
  <https://github.com/BibleNLP/ebible>).

### Scripture and classics projects
| Project | Rule found | What we can give |
|---|---|---|
| SuttaCentral | "AI may not be used in any way to create translations, including first drafts, proofreading, or summaries" (checked, [post](https://discourse.suttacentral.net/t/bilara-tamil-translation-permission-request/45303)). It also asks that its content not be used to build AI datasets (see multilingual plan D4) | Nothing AI-touched. Leave their texts out of our datasets |
| Sefaria | Discourages machine translation; typos to corrections@sefaria.org or the feedback panel (checked, [FAQ](https://developers.sefaria.org/docs/general-faq)) | Typo reports only |
| Beta maṣāḥǝft | Outside contributions by GitHub to `BetaMasaheft/Works`; no translation rules found (snippet, [guidelines](https://betamasaheft.eu/Guidelines/)) | 19 places where a numeral was read as a verse number; ask before offering English |
| Perseus | Small fixes by issue + pull request (snippet, [wiki](https://github.com/PerseusDL/canonical-greekLit/wiki/Submit-a-correction-using-GitHub-pull-requests)) | Pausanias (3 slips), Hippocrates (9 notes, 3 Greek words), Apollodorus |
| CCEL | Volunteers proofread; asks for significant Greek, Latin or Hebrew e-texts (snippet, <https://www.ccel.org/volunteer>) | Little |
| GRETIL | Closed to additions since July 2025 (snippet) | Nothing |
| Standard Ebooks | "Religious texts from modern world religions... won't be accepted"; AI not addressed (checked, [policy](https://standardebooks.org/contribute/collections-policy)) | At most suggest non-scripture classics |
| Open Library | Imports must not be "synthesized by LLMs" and need human review; bots need approval (checked, [FAQ](https://openlibrary.org/help/faq/editing)) | A few editions added by hand |
| eBible.org | Takes PD or openly licensed Bibles and screens who supplies them; no AI rule found (snippet, <https://ebible.org/about.php>) | Not our gap-fills |

## 4. Licences

### Recommendation
- **AI translations from public-domain sources: CC0 1.0** (what roadmap SH already says). Today `LICENSES.md` says
  "free to read and share with credit", which is not a licence any repository recognises.
  - Purely AI-written text is likely not copyrightable in the US (US Copyright Office, Jan 2025, snippet:
    <https://www.copyright.gov/ai/>), so a "you must credit us" condition may not be enforceable. CC0 is honest about that.
  - Anthropic's consumer terms assign us whatever rights there are in outputs (checked,
    <https://www.anthropic.com/legal/consumer-terms>). Those terms also restrict using outputs to build competing AI
    models; read that section before publishing a dataset aimed at training.
  - Cost: nobody is obliged to keep the "AI translation" label. So put the label **inside** every file and filename,
    and ask for credit as a request.
  - If the owner wants credit legally asked for, CC BY 4.0 is the fallback.
- **Meqabyan and Sinodos: CC BY-SA 4.0** (required; credit Beta maṣāḥǝft).
- **Corrected PD books:** state "public domain in the US; no rights claimed by Verses Across", plus edition and method.
  Don't add a CC licence: LibriVox rejects third-party sources that carry one.
- **Our own data** (versification maps, timings, cross references, themes): CC0.

### What may go where
| Item | IA / GitHub / Zenodo | Hugging Face | Commons | Notes |
|---|---|---|---|---|
| AI translations from PD sources | yes, CC0 | yes, flagged machine | no (text), except as scans/PDF | Not PG; Wikisource only if they agree |
| Meqabyan, Sinodos (text, Ge'ez, any audio) | yes, BY-SA | yes, BY-SA, own folder | BY-SA | Never relicense |
| Hadith AI translation | owner's call | no | no | The multilingual plan advises care with AI on Hadith; recommend leaving it out |
| Corrected PD books | yes, PD statement | optional | scans | US PD is not worldwide: Odeberg died 1973 (memory), so likely protected in life+70 countries until 2044. Say so |
| Perseus-derived (Hippocrates, Apollodorus, Pausanias) | keep BY-SA | keep BY-SA | BY-SA | Better: just send fixes upstream |
| avesta.org-derived (Dadestan, Zadspram) | CC BY, carry credit | CC BY | CC BY | |
| Computer audio of PD Bibles and Enoch | yes, CC0 | yes | CC0 | KJV printing rights in the UK; BBE status outside the US unclear |
| Computer audio of Bíblia Livre | yes, CC BY 4.0 + credit | yes | CC BY | French voice: credit SIWIS (CC BY 4.0) |
| William Davidson Talmud (CC BY-NC) | **no** | no | never | Stays at Sefaria |
| Tanzil translations, Bahá'í texts, Guru Granth Sahib English | **no** | no | no | Non-commercial, unaltered-only or no formal licence |
| Quran Arabic (Tanzil) | leave it at Tanzil | no | no | Not ours; must stay verbatim with credit; never a computer voice |
| CCEL-derived commentaries (MHC, JFB) | **no** | no | no | Permission still pending |
| Word data | BY-SA | BY-SA | - | Already derived from Wiktionary |

## 5. Phases

### Before anything is uploaded
- Clean the files: the debris audit (`docs/library-audit-2026-12-22.md`) found stray markers, OCR junk and notes mixed
  into verses in some published texts.
- Package from one tagged commit, not from a working tree that is mid-edit.
- Give each book a "how checked" line (full second pass / sample / script fixes only / not proofread).
- Spot-check AI translations against well-known modern copyrighted wording; a model can echo it.
- Usual Fable review.

### Phase 1: quickest, high value
1. **Upstream corrections** (Claude drafts each report with the exact line and the scan page; the owner sends):
   Gutenberg (Josephus faults, Kalevala volume 1 umlauts, Aesop "Tee Kites"), Perseus, Beta maṣāḥǝft, sacred-texts
   (Kern's Lotus Sutra ~260, Kebra Nagast 9, Taylor's Avot ~20; how they take reports was not checked), and others listed
   in `LICENSES.md`. Each must be
   re-checked against the source first. Say how they were found. Nothing to SuttaCentral.
2. **Internet Archive: AI translations**, set a1 then a2, one item per work per language, as TXT + EPUB + JSON with a
   README. Try one in `test_collection` first.
3. **Internet Archive: corrected books**, the strongest first: 3 Enoch, Didascalia, Testament of Our Lord, Manilius,
   star catalogue (CSV).
4. **GitHub release** with the same bundle.

### Phase 2
5. Hugging Face: "scripture-aligned-pairs" (Ge'ez-English first; human and machine pairs in separate configs) and
   "librivox-verse-timings".
6. Zenodo DOI for the data snapshot.
7. Internet Archive audio (computer voice); rest of the corrected books; ask for a "Verses Across" collection.

### Phase 3
8. Pronunciation lexicon (section 6), multilingual translations as they are made (multilingual plan, Shelf A).
9. Chosen books on Wikisource (proofread against scans) or through DP, only if someone will see it through.
10. Wikidata records; a few Commons audio samples.

### Who does what
| Claude prepares | Owner does |
|---|---|
| TXT/EPUB/JSON/CSV packages, README per item, `ia` spreadsheet, dataset cards, Zenodo metadata, errata and pull-request drafts, licence and source lines, checksums | Choose licences and names; create accounts; log in; run `ia configure` / `hf auth login` himself (keys never go through Claude); send emails and posts; press publish (or OK each batch once logged in) |

Suggested metadata (IA): `identifier: versesacross-meqabyan-en-ai`, `title: 1-3 Meqabyan, English (AI translation from
Ge'ez)`, `creator: Verses Across (AI translation by Claude)`, `mediatype: texts`, `collection: opensource`,
`language: eng`, `subject: AI translation; Ethiopian Orthodox; Ge'ez`, `source:` the edition and URL,
`licenseurl:` the CC link. One item per book-set, ASCII filenames.

## 6. Voice and audio

### LibriVox (checked)
- "LibriVox recordings are made by volunteers using their own voices." AI is barred for recordings, summaries and cover
  art, and AI-generated texts can't be recorded.
  <https://wiki.librivox.org/index.php/Recording_&_Text_Policies>,
  <https://wiki.librivox.org/index.php?title=LibriVox_and_Artificial_Intelligence_%28AI%29>
- So: **no Kokoro audio, and no recordings of our AI translations.**
- Sources they accept: published US-PD books, scans, Gutenberg and HathiTrust; other websites only if they name the
  edition and add no CC-style licence.

What we can do:
- **Offer corrected e-texts as a reading aid**, edition named, no licence claim, with the scan linked (the scan remains
  the source of record). Suggest a title on their Book Suggestions forum.
- **Start a project** (a person, not Claude): generate the template, post in New Projects Launch Pad; a Meta Coordinator
  sets it up. The summary must be written by a person.
  <https://wiki.librivox.org/index.php/How_To_Become_A_Book_Coordinator>
- **Volunteer:** read a section, proof-listen or coordinate. <https://librivox.org/pages/volunteer-for-librivox/>
- Text preparation by us: chapter splits with word counts per section are easy to make and useful to a coordinator.
  Ask them first whether they want AI-assisted prep.

### Our recordings
- **Internet Archive:** yes. Put "computer voice" in the title, description, subjects and filenames, and add one spoken
  line at the start of each file in the share copy, since files travel without their page. Keep each item under 500
  files (for example one item per voice per group of books); 12,901 MP3s plus timings takes several days at 5,000
  files a day. Do not put them in any LibriVox collection.
- **Commons:** only a few good chapters that fill a real gap, each listened to first.
- **Hugging Face:** as a labelled synthetic set, if anyone would use it; human speech is far more valuable for training.
- **Common Voice:** no synthetic voices (snippet:
  <https://discourse.mozilla.org/t/low-quality-russian-script-speech-dataset-synthesized-voices/149364>).

### The most useful speech gift: human-reading timings
8,448 chapters of public-domain human readings with verse and word times. Release the timings (CC0) with the cut audio
(LibriVox audio is PD; credit the readers anyway) on Hugging Face, maybe OpenSLR. State that the timings are
machine-made (Whisper + text matching) with interpolated gaps, and not hand-checked.

### Voice tech
- **Kokoro-82M** is Apache-2.0 (checked, <https://huggingface.co/hexgrad/Kokoro-82M>): derivatives and fine-tunes may be
  shared, keeping the licence and saying what changed; some training audio is CC BY and needs credit. We have no
  fine-tune of our own today, so there is nothing to donate yet. Use a model card if we ever do.
- **Pronunciation lexicon** (does not exist yet): names and terms from Hebrew, Greek, Sanskrit, Arabic, Pali, Ge'ez and
  Chinese with language, spelling, IPA, reading tradition, source and "checked by a person" flag. Publish CC0 on Hugging
  Face and GitHub. Don't copy Wiktionary pronunciations into it (CC BY-SA). Never present a guess as the tradition's
  pronunciation.
  - eSpeak NG takes dictionary pull requests reviewed by a language maintainer (checked,
    <https://github.com/espeak-ng/espeak-ng/blob/master/docs/contributing.md>). It has Hebrew, Ancient Greek, Arabic,
    Latin, Amharic; **no Sanskrit, Pali, Ge'ez, Classical Chinese or Tibetan** (checked, its `docs/languages.md`).
  - misaki (Kokoro's text-to-sound step, Apache-2.0): no contribution guide; open an issue first (checked,
    <https://github.com/hexgrad/misaki>).
  - Piper (now <https://github.com/OHF-Voice/piper1-gpl>, GPL-3.0) takes its pronunciations from eSpeak NG (checked).
  - Coqui forks: not checked.

### Voices for more languages
Tier 1 in the multilingual plan: es, pt-BR, fr, hi, ar, zh, id, ru.

| Engine | Tier 1 covered | Licence / caution |
|---|---|---|
| Kokoro | es, pt-BR, fr, hi (grade C), zh (grade D) (checked, `VOICES.md`) | Apache-2.0 |
| Piper | ar, ru, zh, es, pt, fr. Hindi and Indonesian voices are reported by third parties (snippet) but are not in the voices card we read; the multilingual plan lists Hindi and no Indonesian, so check the voice list before relying on either | Voices repo tagged MIT, but **check each voice's model card**: some are reported non-commercial or research-only (snippet) |
| Qwen3-TTS | zh, es, pt, fr, ru (snippet) | Apache-2.0 (snippet) |
| Chatterbox Multilingual | about 23 languages (snippet; reported retired Aug 2026) | MIT (snippet) |
| Meta MMS-TTS | 1,000+ | CC BY-NC (**unverified**): don't use for audio we give away |
| eSpeak NG | ar, ru, hi, zh, es, pt, fr, id | robotic; output fine, last resort |

Mandarin and Hindi voices are weak; have a native listener judge a chapter before publishing. Latin is currently read by
an Italian voice and Koine Greek by a modern Greek one: say so on those files. No computer voice for Quran Arabic or
other sacred recitation.

## 7. Labels (short and honest)

**AI translation** (top of every file, description, and in the title):
> AI translation. Translated from [language, edition] into [language] by Claude, an AI made by Anthropic, for Verses
> Across ([month year]). Not checked by a human translator or scholar. [Checked a second time by AI: all / a sample of
> N% / not yet.] It will contain mistakes; compare with the source. CC0 1.0. Credit and corrections are welcome:
> [repo issues link].

For the Ge'ez texts replace the licence sentence with: "CC BY-SA 4.0. Ge'ez text: Beta maṣāḥǝft (Universität Hamburg),
CC BY-SA 4.0."

**Corrected book:**
> [Title], [translator], [publisher, year]. Public domain in the US; check your own country. Text prepared by Verses
> Across from [scan id] by [OCR + AI-assisted and script correction / typed]; [how checked]. Introductions and footnotes
> left out. No rights claimed. Where it differs from the scan, the scan is right.

**Computer voice:**
> Computer voice, not a person. Generated with [Kokoro-82M, voice X] from [text]. Names may be mispronounced.

## 8. Owner's decisions

1. CC0 (recommended) or CC BY 4.0 for the AI translations, and update `LICENSES.md` and the app's notes to match.
2. Whose name and email appear publicly (project address recommended; see the privacy note in section 3).
3. Include the Hadith AI translation? (Recommended: no.)
4. Approve accounts in this order: Internet Archive, then Hugging Face, then Zenodo; Wikimedia and LibriVox only if wanted.
5. Who, if anyone, writes to Beta maṣāḥǝft, the Internet Archive or LibriVox. Claude contacts no one.
6. Timing: the multilingual plan puts SH in its Phase 3. This plan suggests releasing the existing translations sooner
   and adding languages as they arrive.

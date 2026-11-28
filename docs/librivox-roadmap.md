# LibriVox read-along audio for Library Across: research and roadmap

Research only (Nov 28, 2026). No audio downloaded, no site code changed, nothing committed.
Data files sit next to this one: `matches.csv`, `best-per-book.csv`, `candidates.csv`, plus `tools/` (the scripts that made them) and `raw/` (the LibriVox and archive.org metadata pages).

## Summary

- **We can use LibriVox freely.** Its recordings are public domain in the US and LibriVox says anyone may use them "however they wish (even to sell them)". Credit isn't required but LibriVox prefers it. Outside the US the question is the text's copyright, the same question we already answer for every Gutenberg book.
- **Most of the Library is already read.** 682 of our 1,071 books (64%) have at least one LibriVox reading; 673 have a finished one. **484 books have a solo reading of the exact Gutenberg text we show** (3,826 hours of audio). There are 1,325 matching projects in all (1,178 matched by Gutenberg number, 147 by title and author).
- **There's lots more to add.** About 8,500 more finished English LibriVox projects read a Gutenberg text we don't have. The top 100 by archive.org downloads are in `candidates.csv` (Bleak House, Uncle Tom's Cabin, King Solomon's Mines, Anne of Avonlea, Tarzan of the Apes…).
- **We already have the tool.** The Whisper-plus-text-matching pipeline that put LibriVox readings on 50+ Verses Across and Library works (Nov 12-21) gives chapter audio, paragraph highlight and word highlight. It needs one small change before it can read the literature catalog. No new aligner is needed.
- **Recommendation:** a 5-book pilot (about 19 hours of audio, about 2 GPU hours, 0.55 GB in R2), then word timings, then solo readings in nightly batches, then group readings and new books. Host in R2 as today. Streaming from archive.org can't serve our trimmed per-chapter files.
- **Cost at full scale:** about 5,550 hours of audio, about 158 GB in R2 (about $2.40 a month), and about 550 GPU hours (my estimate from the November batch speed). The GPU time is the real limit, not money.

## 1. What exists today

**The Library catalog.** `data/literature-catalog.json` lists 1,071 books. Each one is a work `lit-<slug>` with one book id and one or more editions `[Gutenberg number, language, label, year, author, translator, note]`. `scripts/import-literature.ts` turns each Gutenberg file into `data/texts/lit-<slug>/pg<N>/<book>/<chapter>.json`. Paragraphs are stored as "verses" (`{"v":"3","t":"..."}`), so every highlight, note and audio timing that works for a verse already works for a paragraph. Chapter numbers come from the importer's heading detection.

**Library books have no recorded audio yet.** The literature shelf uses the phone's own voice (`src/lib/speech.ts`, the Web Speech API) to read aloud. There is no `.cache-audio/pg*` folder.

**The human-reading pipeline is built and proven.** It already runs on 50+ LibriVox projects for Verses Across and for the non-literature Library works (Plato's Republic, Descartes, Hume, Kant, Hobbes, Locke, Mill, Spinoza, William James, Freud, Jung, Nietzsche, Emerson and more, live since Nov 21):

| Step | Script | What it does |
|---|---|---|
| Find projects | `scripts/tts/librivox-sets.py` (`projects()`) | LibriVox API by title (`/api/feed/audiobooks?title=^…`), reads the archive.org item id from `url_zip_file` |
| Download | `librivox-sets.py fetch` | `https://archive.org/metadata/<item>`, then the `_64kb.mp3` files from `archive.org/download/<item>/…` |
| Listen | `librivox-sets.py align` | Whisper **large-v3-turbo on the GPU**, word timestamps, cached in `.cache-audio/librivox-<set>/transcripts/` |
| Match | same | Finds which chapters a file holds (shared three-word runs), then lines up heard words with our text (difflib) and gives each verse/paragraph the time of its first heard word; gaps are interpolated |
| Cut | same (`cut()`) | ffmpeg re-encode to **64 kbps mono MP3**, one file per chapter + a timing JSON `{"verses":[{"v","s","e"}]}` |
| Trim intros | `scripts/tts/trim-intros.py` | Whisper "base" on the **CPU** listens to the first 40 s and cuts "This is a LibriVox recording…" and "Read by…" |
| Word times | `scripts/tts/word-times.py` | CPU only, re-uses the transcripts, adds `"w"` (start of each word) so the reader highlights the word being read |
| Index + upload | `scripts/tts/catalog.ts`, `scripts/tts/upload.ts` | `.cache-audio/index.json`, then wrangler to the R2 bucket `snoopwiggy-audio`, served by `/api/audio`; `hold.txt` keeps voices back until checked |

Labels today: voice "LibriVox volunteers · human readers", licence line "Read by LibriVox volunteers, public domain" (`scripts/tts/catalog.ts`), plus an About-page paragraph saying LibriVox recordings are public domain and that the spoken introductions are trimmed. `LICENSES.md` ("Recorded audio (audio v2)") notes the KJV reading the same way.

Lessons already paid for (from `Claude HQ/state/VersesAcross.md`, Nov 18-21): join drift from `-c copy` (fixed: re-encode joins); a chapter's last words spilling into the next chapter, or clipped (fixed in `cut()`); spoken chapter headings confusing the matcher; word timing coverage from 35% (Spinoza) to 99% (Bibles) depending on how close the reading is to our text; and the low-memory reaper stopping two overlapping heavy jobs. All Whisper runs are heavy jobs and go through `Claude HQ/state/heavy-jobs.md`, one at a time.

**Roadmap rows already there.** `ROADMAP-LIBRARY.md` has `LA1 LibriVox audio with read-along (top pick)` under Later, `LA2` (computer-narrated Gutenberg audiobooks) and `LA3` (our own Kokoro voices). `ROADMAP.md` `AU` notes LibriVox only takes human readers, so it can't take our Kokoro audio. This plan is LA1 made concrete; the row below can replace LA1 and move to Next.

**One code gap.** `librivox-sets.py` builds its list of works and chapters from `data/catalog.json` only. The literature works are expanded from `data/literature-catalog.json` inside `src/lib/catalog.ts`, so the script can't see `lit-*` works yet. It needs to read the literature file too (work `lit-<slug>`, version `pg<N>`, one book) and to take a LibriVox project **id** instead of a title regex (titles repeat: "Pride and Prejudice" has 7 projects).

## 2. LibriVox facts (checked Nov 28, 2026)

- **Licence.** LibriVox: "all our recordings are public domain in the USA, but not necessarily in other countries." Readers release their recordings into the public domain. "Anyone can use all our recordings however they wish (even to sell them)." ([librivox.org/pages/public-domain](https://librivox.org/pages/public-domain/), [wiki: Copyright and Public Domain](https://wiki.librivox.org/index.php/Copyright_and_Public_Domain))
- **Outside the US.** The reading is PD; the problem is the **text**. LibriVox follows US law and tells non-US listeners to check their own country. Same position as our Gutenberg texts already (Library Across already serves US-PD Gutenberg texts worldwide). Books from authors who died less than 70 years ago (e.g. Fitzgerald, d. 1940, is fine in the EU; some 1920s authors who died after 1955 are not) are the risky ones. Keep the per-book check we already use for texts.
- **Credit.** Not required. LibriVox "much prefer[s]" credit with a link to librivox.org. Readers are not owed credit either, but naming them is the decent thing and costs nothing.
- **Source text.** The API field `url_text_source` links the text the reader used. 12,180 of 22,524 LibriVox projects (54%) link a Gutenberg ebook there; others link archive.org scans, Bartleby, Wikisource or nothing. Many projects also put the scanned/used text in the archive.org item (e.g. a "Text PDF"). Readers sometimes use a different edition, a different translation, or an abridged text: the Gutenberg number match is the best signal we have, but alignment coverage is the real test.
- **Formats.** Each project is an archive.org item in the `librivoxaudio` collection: per-section **64 kbps MP3** (`*_64kb.mp3`), the original **VBR/128 kbps MP3**, **Ogg Vorbis**, and one **M4B** audiobook; the API's `url_zip_file` is a zip of the 64 kbps files. Example: Frankenstein (`frankenstein_shelley`) has 22 sections in each format and 239 MB of 64 kbps MP3. 64 kbps mono is about 28-29 MB per hour.
- **Sections.** One file per section, usually one chapter each (`num_sections` in the API; with `extended=1` each section has title, playtime, reader and listen URL). Long books sometimes put two or three chapters in one file, or split one chapter across files; prefaces and intros are often section 0. The existing matcher already handles files holding several chapters.
- **Solo, group, dramatic.** The API has no "type" field. Count the distinct readers over the sections (`extended=1`): one reader = solo; several = group ("collaborative"). Dramatic readings say so in the title ("(Dramatic Reading)", "version 6, dramatic reading") and have many voices per section. Several readings of a book are titled "(version 2)", "(version 3)" and so on.
- **API limits.** `limit` is capped at 500 since Sep 2026; LibriVox asks for a delay between paged requests. The full catalogue was 45 pages here.
- **Popularity.** The LibriVox API has no download counts. archive.org's search API does (`collection:librivoxaudio`, sorted by `downloads`), and maps to LibriVox through the item id. These counts favour older projects, so treat them as a rough guide.

## 3. Matching results

How: the whole LibriVox catalogue (22,524 projects, 45 API pages of 500, about 1 request a second) was matched to `data/literature-catalog.json`. The first test was the Gutenberg number in `url_text_source`, which 12,180 projects (54%) link. When that failed, the test was the same normalised title, language and author or translator surname. Reader counts come from one `extended=1` lookup per project (1,505 lookups). Popularity is archive.org downloads per item.

| | Count |
|---|---|
| Our books | 1,071 |
| Books with at least one LibriVox project | **682** (64%) |
| …with a finished reading | 673 (33 matched projects are still in progress) |
| Matching projects | 1,325 (1,178 by Gutenberg number, 147 by title + author) |
| Projects by type | 844 solo, 10 mostly solo (one reader for 90%+ of the time), 390 group, 81 dramatic |
| Best reading per book (`best-per-book.csv`: solo > group > dramatic, then same Gutenberg number, then downloads) | 525 solo, 4 mostly solo, 141 group, 3 dramatic only |
| Best reading reads our exact Gutenberg number | 619 of 673 (54 only match by title and author) |
| **Solo reading of our exact Gutenberg text** | **484 books, 3,826 hours** |
| All best readings | 5,551 hours |
| Best reading has about one file per chapter of ours (within 1) | 394 of 673 (the rest combine or split chapters, which the matcher handles) |
| Candidates: finished English projects with a Gutenberg text we don't have | about 8,500 distinct Gutenberg numbers; top 100 in `candidates.csv` (55 solo, 43 group, 2 dramatic) |

Files (all in this folder):
- `matches.csv`: every matching project. Columns: our id, title, chapters, Gutenberg number, LibriVox id, LibriVox title, type (solo / mostly solo / group / dramatic), reader count, readers, sections, total time, status, how matched, text source, archive.org item, downloads, LibriVox page.
- `best-per-book.csv`: one row per book, the reading to use.
- `candidates.csv`: top 100 books to add, with Gutenberg id, LibriVox id, type, readers, sections, time, downloads.

Notes:
- "Downloads" is archive.org's count. It favours projects from 2006-2010, and some items show 0 where the id didn't map. Use it as a rough guide only.
- Candidates leave out anything already on either site (by Gutenberg number or title), Bibles, and magazines or collections like "Astounding Stories". A few are self-help or non-fiction (As a Man Thinketh, The Art of Public Speaking); keep or drop them by shelf.
- A title + author match can be a different translation or an abridgement (e.g. a 1-hour Alice). Check those before use.

## 4. How to sync the audio to our text

| Option | What the reader sees | Quality | Work to build | Compute on this PC | Edition mismatches |
|---|---|---|---|---|---|
| **A. Chapter-level only** | Play a chapter; no highlight, or a rough guess from paragraph length | Fine for listening, weak for read-along | Small: cut by section, map section to chapter | Almost none if one section = one chapter (no Whisper); a CPU Whisper "base" pass if we want to check | Invisible, which is the problem: a wrong edition is never caught |
| **B. Whisper transcript + text matching (what we have)** | Paragraph highlight and word highlight | Proven: 89-99% of verses for close texts, 35-70% for loose ones; fails gracefully (interpolates) | Small: our scripts already do it; add the literature catalog + project ids | Heavy: GPU, large-v3-turbo; about 10x faster than real time on the RTX 4070 (my estimate: batch 2 was ~350 h of audio in ~36 h wall time, with stops) | Handles extra or missing sentences, preambles and spoken headings; coverage % tells us when the edition differs |
| **C. aeneas** (TTS + DTW on the known text) | Paragraph highlight | Good when audio and text match exactly; drifts badly on added or skipped text | Medium: new tool, eSpeak, Python 3 build pain on Windows | CPU only, light | Poor: needs the preamble and any mismatched text cut first |
| **D. WhisperX** (Whisper + wav2vec2 phoneme alignment) | Word highlight, tighter word times | Better word edges than B | Medium: new environment, pyannote/torch versions | GPU, a bit heavier than B | Same as B (still text matching on top) |
| **E. Montreal Forced Aligner** | Word highlight | Very precise, if text is exact | Large: dictionary + acoustic model, needs clean transcripts per chapter | CPU, slow at book scale | Poor without cleanup |

**Recommendation: B, the pipeline we already run, in phases.** It is the only option that copes with LibriVox's real-world mess (preambles, "End of chapter 5", a different printing) and it already gives paragraph **and** word timings. Option A is a fallback for a book whose alignment fails (still play it per chapter, with no highlight). aeneas, WhisperX and MFA add new tools and give little over what we have.

Handling mismatches, step by step:
1. Pick projects whose `url_text_source` is the same Gutenberg number as our edition.
2. The matcher finds each chapter by its words, not by section number, so combined or split sections are fine.
3. `trim-intros.py` already cuts the LibriVox preamble and the reader's credit; the end-of-section disclaimer ("End of chapter…, this recording is in the public domain") is cut at the last matched word.
4. Gate on coverage: a chapter goes live only if at least ~85% of its paragraphs got a heard start (the script already reports this). Under that, keep the chapter audio but no highlight (option A), or drop the book and try another reading.
5. Spot-listen to 3 chapters per book (the start, a middle, the end), as was done for the scripture sets.

## 5. Hosting and cost

| | R2 (what we do now) | Stream from archive.org |
|---|---|---|
| Allowed? | Yes: the recordings are PD | Linking is fine, but archive.org has no stated policy for apps streaming its files at scale; it is a nonprofit paying for bandwidth |
| Fits our features? | Yes: our cut, intro-trimmed chapter files and timing JSON | **No**: their files are LibriVox sections, with the preamble, not our chapters. Our timings would have to be offsets inside their files, and the "trim the intro" work would be wasted |
| Offline downloads, lock-screen play | Yes (already built on `/api/audio`) | Cross-origin, slower, offline harder |
| Reliability | Ours | archive.org was down for weeks in Oct 2024 after an attack; it also throttles |
| Cost | ~28.5 MB per hour of audio at 64 kbps mono. A 10-hour novel is ~290 MB. 10 books ~3 GB, 100 books ~25-30 GB, every matched book (best reading of each, 5,550 h) ~158 GB. R2 is $0.015/GB-month after 10 GB free, no egress fee | Free |

**Recommendation: R2**, the same bucket and layout as today: `.cache-audio/pg<N>/librivox/<book>/<chapter>.mp3 + .json`. The site's audio is very likely already past the free 10 GB (I'm guessing from the local `.cache-audio` folder, about 52 GB, which includes raw downloads), so new books cost the full rate: 100 books is about $0.40 a month; every matched book about $2.40 a month (5,550 hours, ~158 GB). Option to halve it later: 48 kbps mono is still clear for speech (re-encode once; test on one book first). Keep archive.org as the source we download from, once per book.

## 6. Credit and labels

- LibriVox doesn't require credit but prefers it, with a link. We already credit it on the About page; add per-book credit in the reader.
- In the voice picker, keep human readings first (as `scripts/tts/catalog.ts` already sorts them) and name the reader for solo books: "Read by Elizabeth Klett · human reader (LibriVox)". For group readings: "LibriVox volunteers · human readers", with the chapter's reader in the "about this recording" line (the API gives the reader per section).
- Beside it, our generated voices stay "Generated with Kokoro-82M (Apache-2.0)". One plain word on each: **Human reader** vs **Computer voice**.
- One line under the player or in the book's info: "Recording: LibriVox (librivox.org), public domain. Read by …" with a link to the project page (`url_librivox`).
- Never imply the reader endorses the site. No reader photos or bios.

## 7. Phases

**Phase 0: setup (light, about a day of session work, no GPU).**
- Teach `librivox-sets.py` the literature catalog and LibriVox project ids (section 8).
- Pick the reading per book from `best-per-book.csv`: solo first, same Gutenberg number, finished, most downloaded.
- Skylar picks the 5 pilot books from the 10 below and says go.

**Phase 1: pilot, 5 books, chapter audio with paragraph highlight (1 heavy job, about one evening).**
- Download the 64 kbps sections (about 19 h of audio, ~0.55 GB) from archive.org, once.
- Whisper large-v3-turbo on the GPU (about 2 GPU hours), one heavy job, listed in `heavy-jobs.md`.
- Cut one MP3 per **our** chapter, trim intros, timing JSON with paragraph starts. A chapter whose coverage is low still plays, with no highlight (that is the "chapter-level" floor).
- Hold in `hold.txt`, spot-listen 3 chapters per book, Fable review of the labels, then upload to R2 and announce.
- Note: the pilot gets paragraph highlight from day one because the existing tool already does it. If any pilot book aligns badly, ship it chapter-level only and log why.

**Phase 2: word highlight and polish (light, CPU).**
- `word-times.py` on the pilot books (re-uses the transcripts, no new listening).
- Reader credit per book and per chapter in the player (section 6).
- A "Human reader" filter or badge on the shelf so people can find books with a human reading.
- Measure: coverage per book, any chapters cut wrong, what listeners report through the feedback button.

**Phase 3: scale.**
- 3a. Every book we already have with a **solo** reading of the same Gutenberg text: 484 books, about 3,826 hours of audio, ~380 GPU hours, ~109 GB. In batches of ~100 hours of audio (~10 GPU hours each, one per night, only when no other heavy job is listed).
- 3b. Group readings of the rest (about 140 more books, ~1,300 hours), after checking how a mixed set of voices sounds chapter to chapter.
- 3c. New books: add the most-listened LibriVox books we don't have (`candidates.csv`) to `data/literature-list.json` and run `import-literature.ts` for their Gutenberg numbers, then audio as above. Start with the obvious ones: Bleak House, Uncle Tom's Cabin, King Solomon's Mines, Return of the Native, Anne of Avonlea, Tarzan of the Apes, Lord Jim, The Age of Innocence, Little Men, Canterbury Tales.
- Skip dramatic readings at first (many voices per section, sound effects, character lines read out of order); maybe later as a second option.

## 8. Pipeline steps and scripts to write

1. **`scripts/tts/librivox-lit.py` (new, small; or a mode of `librivox-sets.py`)**: reads `data/literature-catalog.json`, takes a list of `lit-<slug>=<LibriVox id>` pairs (from `best-per-book.csv`), and builds set entries `{work: "lit-<slug>", version: "pg<N>", books: [<book>], lv_id: <id>}`. In `librivox-sets.py`: let `WORK_BOOKS` include the literature works, and let `projects()` take an id (`/api/feed/audiobooks?id=<id>&extended=1`) instead of a title search.
2. **Fetch**: unchanged (`archive.org/metadata/<item>`, `_64kb.mp3` files), into `.cache-audio/librivox-lit-<slug>/`. Light on CPU, uses disk and network only.
3. **Align**: unchanged Whisper large-v3-turbo + matching. Heavy: one job, line in `heavy-jobs.md`, keep the Windows no-console fix and kill child processes by command line after a stop (`feedback-stop-process-trees`).
4. **Report** (new, small): per book, chapters found, paragraphs with a heard start (%), chapters under 85%, total length. Writes `.cache-audio/lit-report.csv`. Decide: full highlight, chapter-only, or drop.
5. **Trim intros**: `trim-intros.py` (CPU), plus check the end-of-section LibriVox disclaimer is gone.
6. **Word times**: `word-times.py` (CPU).
7. **Labels**: `scripts/tts/catalog.ts` gets a reader name per recording (from the API section readers), so the picker can say "Read by …" for solo books. Bump `REV` only when files are redone under the same names.
8. **QA**: the existing scan/judge scripts on head and tail of each chapter, then spot-listen.
9. **Publish**: `upload.ts` to R2 (`hold.txt` first), What's New line, hub Shipped note.
10. **Adding new texts (3c)**: append Gutenberg numbers to `data/literature-list.json`, run `npx tsx scripts/import-literature.ts <numbers>` (downloads from the PGLAF mirror), check chapters, then steps 1-9. Mind the Worker's static-file limit (LG row): a large catalog may move texts to R2.

## 9. Risks

- **GPU time.** All 673 matched books are about 5,550 hours of audio, so roughly 550 GPU hours at ~10x real time: weeks of nights, one batch at a time, always behind other sessions' heavy jobs. Solo-only first keeps it to about 380 GPU hours.
- **Low-memory reaper.** Whisper's model load spiked memory and the reaper stopped jobs on Nov 18-21. Keep one heavy job PC-wide, wait for ~10 GB free, resumable runs (already built: cached transcripts, skip finished files).
- **Edition differences.** Same Gutenberg number doesn't guarantee the same words (Gutenberg files get revised; readers skip footnotes, prefaces, epigraphs, or read chapter titles we left out). Coverage gating catches it. 147 of the 1,325 matches are title+author only, and those need a closer look.
- **Chapter mapping.** Our chapter split is automatic. A book where our importer found the wrong chapters will cut audio at the wrong places. Fix the text first (LIT row: chapter cleanup).
- **Audio quality.** LibriVox quality varies (old 2006-2008 recordings, room noise, volume jumps). Prefer recent solo readings by well-known readers; listen before publishing.
- **Group readings.** A new voice every chapter, and sometimes a different accent or volume. Label it plainly.
- **Non-US copyright of the text.** Same exposure as our texts already; the recording adds nothing new.
- **Storage creep.** ~28.5 MB per hour adds up (see section 5). Still cents to a few dollars a month.
- **archive.org availability.** Only needed at download time. If it is down, wait.
- **Shared PC disk.** Raw downloads plus cut files are about 2x the final size during a batch; delete each batch's raw MP3s after it is published (the transcripts are small and worth keeping).

## 10. Proposed first 10 pilot books

All ten are solo readings of the exact Gutenberg text we show, with one LibriVox file per chapter (or within one). The first five are the Phase 1 pilot: short, well-loved, and different kinds of text (children's prose with poems, a novella, a thriller). Together they're about 19 hours of audio, ~0.55 GB and ~2 GPU hours.

| # | Book (our id) | Reader (LibriVox id) | Our chapters / files | Length | Why |
|---|---|---|---|---|---|
| 1 | Alice's Adventures in Wonderland (`lit-alices-adventures-in-wonderland`, PG 11) | Kara Shallenberg (4139) | 12 / 12 | 2:47 | Most-loved; poems inside test line handling |
| 2 | A Christmas Carol (`lit-christmas-carol`, PG 46) | Kara Shallenberg (7314); alt. Cori Samuel (9239) | 5 / 5 | 3:09 | Short, five staves, ready for December |
| 3 | The Wonderful Wizard of Oz (`lit-wonderful-wizard-of-oz`, PG 55) | J. Hall (332) | 25 / 25 | 3:45 | Children's shelf, clean 1:1 chapters |
| 4 | The Railway Children (`lit-railway-children`) | Karen Savage (599) | 14 / 14 | 5:01 | Children's shelf, a strong reader |
| 5 | The Thirty-Nine Steps (`lit-thirty-nine-steps`) | Adrian Praetzellis (2258) | 10 / 10 | 4:21 | Adult thriller, a male voice |
| 6 | Pride and Prejudice (`lit-pride-and-prejudice`, PG 1342) | Karen Savage (1480); alt. Elizabeth Klett (4023) | 62 / 61 | 10:23 | A top novel; tests a combined section |
| 7 | Anne of Green Gables (`lit-anne-of-green-gables`, PG 45) | Karen Savage (1168) | 38 / 38 | 8:38 | Well-loved, 1:1 |
| 8 | The War of the Worlds (`lit-war-of-the-worlds`) | Rebecca Dittman (552) | 27 / 27 | 6:36 | Science fiction, 1:1 |
| 9 | The Memoirs of Sherlock Holmes (`lit-memoirs-of-sherlock-holmes`) | David Clarke (9557) | 12 / 12 | 8:53 | Stories as chapters, 1:1 |
| 10 | The Great Gatsby (`lit-great-gatsby`, PG 64317) | Scotty Smith (19251) | 9 / 9 | 4:57 | Newest public-domain classic (1925), big interest |

Alternates: The Secret Garden (Kara Shallenberg, 56, 27/27, 9:08), Dracula (Kara Shallenberg, 10747, 27/27, 15:59), Peter Pan (Phil Chenevert, 50382, 17/17, 5:32), The Wind in the Willows (Adrian Praetzellis, 1035, 12/12, 6:55).
All ten together are about 58 hours, ~1.7 GB and ~6 GPU hours.

Before the pilot: Kara Shallenberg died in 2023 (LibriVox shows her years). Credit her as LibriVox does: "Read by Kara Shallenberg (1969-2023)".

## 11. Proposed roadmap row (for ROADMAP-LIBRARY.md)

Same table and style as `ROADMAP-LIBRARY.md` (its Now/Next tables are `| # | Item | Status | Notes |`). It can replace `LA1` under Later.

```
| LV | **Human readings from LibriVox, with read-along** (Skylar, Nov 28) | next (replaces LA1) | Skylar: "Add books whose LibriVox recordings we can use as read-along audio, with the matching text, at scale." LibriVox recordings are public domain and free to use. 484 of our books have a solo reading of the exact Gutenberg text we show; 682 have some reading. Same tool as the scripture readings: chapter audio, the paragraph highlighted as it is read, then word by word. Pilot: 5 books (Alice, A Christmas Carol, The Wizard of Oz, The Railway Children, The Thirty-Nine Steps). Then solo readings in nightly batches, one GPU job at a time. Then group readings, and new books LibriVox has that we don't (Bleak House, Uncle Tom's Cabin and more). Stored in R2 like today's audio. Each book says who read it. |
```


## Follow-up: try faster-whisper before the big batch (Skylar, Nov 28)
The pilot's align step (openai-whisper large-v3-turbo, fp16) reserved ~8.7 GB of commit per book and pushed the PC to ~52-54 GB, the house limit. faster-whisper (CTranslate2) can run the same model in int8 or int8_float16 with roughly a third of the memory, and usually faster. Before Phase 3 (the 484 solo books, ~550 GPU hours): install it in .venv-tts, run one pilot book both ways, and compare memory, speed and alignment quality (paragraphs heard, words matched, word-timed share). Switch only if quality holds.

### Result (Nov 28): faster-whisper wins
Alice (12 chapters, 2:47 h), same audio, same matcher: faster-whisper 1.2.1 int8_float16 took 4.5 min vs ~17 min, peak commit 3.1 GB vs 8.7 GB, working set 1.4 GB vs 3.7 GB, VRAM ~1.35 GB. Quality identical on every gate: paragraphs heard per chapter, 98% words matched, 97% word-timed. Paragraph starts: median 0.04 s apart (6.5% over 0.5 s; spot checks split evenly between the engines). Plan: use `--engine faster` for Phase 3 (~550 GPU hours becomes ~150); keep `--engine openai` as the fallback; test one Hebrew or Greek set before switching scripture sets.

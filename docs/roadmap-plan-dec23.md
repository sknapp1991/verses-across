# Verses Across: the whole remaining roadmap (plan, Dec 23 2026)

For my brother's ask on hub 70070689 (Dec 23): "Lets work out entirety of roadmap now that Skylar has increased tokens
and usage." The usage lift runs to **Jan 3 2027** (10 days). After that we're back to one Sonnet helper at a time, so
big builds go first. This file is a plan only; ROADMAP.md and ROADMAP-LIBRARY.md stay the source of truth and change
once the questions at the end are answered.

Sources read: ROADMAP.md, ROADMAP-LIBRARY.md, Claude HQ/state/VA-work-queue.md, the end of Claude HQ/state/VersesAcross.md,
docs/articles-volume-plan.md, pop-culture-roadmap.md, missing-texts-gap-list.md, knowledge-base-plan.md,
open-voices-plan.md, the hub's Roadmap and Question tickets (67b9b000 in full), and `git log`.

Marks used below: **[S]** = needs Skylar himself (money, his accounts, paid Cloudflare features, uploads to
archive.org / Hugging Face / Zenodo, messages to outside people). **[B]** = needs my brother's decision or taste.
**[GPU]** = runs on the home PC's graphics card (one job at a time, heavy-jobs line).
Size: **S** = under a day of one helper, **M** = 1-3 days, **L** = a week or more / many batches.
"Fits" = can be finished (or a useful first slice finished) before Jan 3.

---

## 1. Where we are (December so far, in numbers)

- **317 commits** in December; **64 on Dec 22-23 alone** (the lift started Dec 22).
- **Library: 231 works, 306 versions** in the catalog (Dec 22's gap list counted 158 works / 218 versions, so about
  **73 works were added in two days**). New shelves since Dec 22 include Neoplatonism, Hermetica, Zulu, Mandaean,
  Yezidi, Tamil Scripture, Vedanta, Mahayana Treatises, Jewish Philosophy, Puranas grown to four (Vishnu, Markandeya,
  Garuda, Matsya), the whole Jerusalem Talmud (39 tractates), Midrash Rabbah, Mishneh Torah, the Book of Concord,
  BCP 1928, Christian mystics, City of God, newer movements (Book of Mormon set, Science and Health, Swedenborg, Holy
  Piby), 18 psychology classics, Bibles in 8 more languages.
- **Of the gap list's top 25**, about 9 are done (Midrash Rabbah, Yerushalmi, Mishneh Torah, Christian mystics,
  Protestant confessions + BCP, Tirukkural, Vivekachudamani, Corpus Hermeticum, City of God from the NPNF) and 3 are
  partly done (Awakening of Faith from Mahayana core, Masnavi Book I only, Tamil hymns but not Pope's Tiruvacagam).
- **Audio:** Kokoro read-aloud for 11 new books (1,152 files) and then **26 versions / 2,282 chapters / ~194 hours**
  uploaded Dec 23; 112 recordings in the live index. Gap batch 8 renders running now (upload waits on Skylar).
- **Articles:** 19 published, **31 previews waiting** (all 20 tradition doorways, 6 volume articles, 4 pop-culture
  articles, If I Were the Devil). Every volume now has at least one published or ready article.
- **Features shipped Dec 22-23:** knowledge base first slice (unlisted: 77 people, 100 places, /ref), Ask AI care
  rules + Sources row, Hard days page (48 passages), reading access (spacing, Atkinson Hyperlegible, honest speed
  reader, private reflection), XP for depth, read-a-book-in-N-days plans, Share on book pages, book overviews pilot
  (6 drafts, founder-only), study-group safety (mute/hide/report) and member removal steps 1-5, cross references
  rebuilt for 89 more works (3.9M book-to-book links), CC0 licence for our AI translations.
- **Apps:** Android 1.0.2 **live on Google Play in 178 countries since Dec 21** (~10 installs). 1.0.3 (widget) built,
  waiting.

---

## 2. Everything left, by area

### 2.1 Texts (Verses Across library)

| Item | What | Size | Needs | Fits by Jan 3 |
|---|---|---|---|---|
| GL3 top-25, rest | Siddur (Singer), Zohar (Mathers' *Kabbalah Unveiled*), Charles' Pseudepigrapha vol. 2, M. R. James' NT Apocrypha, more NPNF Fathers (Athanasius, Eusebius), Mandukya + Hume's Upanishads, Tulsidas (Growse), Tiruvacagam (Pope), Shankara's Brahma Sutras (Thibaut, big), Heart / Pure Land sutras (SBE 49), Platform Sutra, Tibetan Book of the Dead + Milarepa, Tattvartha Sutra, more Bahá'í, Masnavi II-IV (Nicholson), rest of the Avesta, Taoist tractates | L (~15 batches) | Order [B]; Sacred Texts items one a day via Chrome | Most of it, at 2-3 texts a batch and ~3 batches a day |
| GL3, contested licences | Sumerian literature (ETCSL, CC BY-NC-SA), Pyramid Texts (Mercer 1952, renewal check), Masnavi V-VI (1934, check) | M | NC licence call [S]/[B] | Yes, if approved |
| GL3, the long tail | ~300 more rows in 21 traditions (docs/missing-texts-gap-list.md section 3) | L | — | No; continues slowly after |
| Held for OCR | Cowell's Jataka (6 vols), Keith's Yajur Veda, Eggeling's Satapatha, Legge's Li Ki, Fragments of a Faith Forgotten, the rest of the Pahlavi texts | L | Sacred Texts lane (Chrome, one a day) | Two or three of them |
| Blocked | Kumulipo (no 1897 scan anywhere; needs a library copy or the 1978 facsimile) | S | Someone to find a scan | No |
| PU | Devi Bhagavatam, Agni, Brahmavaivarta Puranas (scan search under way) | M each | — | One, maybe two |
| CT (hub ef46f2c8, option B) | Trent's Canons and Decrees (Waterworth 1848), Rule of St Benedict; then more Catholic books | M | — | Yes |
| Histories (hub 9cbee2db) | Diodorus vol. 2 (Booth, half built, uncommitted), then the core 8: Herodotus, Plutarch, Polybius, Livy, Tacitus, Suetonius, Arrian, Eusebius | L | Still wanted now? [B] | Diodorus + 3-4 of the 8 |
| ET | Ethiopic Clement books 1-3 (ready since Dec 3 on a branch, never merged); Josippon (maybe) | S / M | — | Clement yes |
| AX | Deuterocanon gap-fill in Italian (Diodati) and Russian (Synodal); then any book any version lacks | M each | — | Italian + Russian yes |
| AT | AI translations where no English exists: Tafsir al-Jalalayn, Jain Agamas, Dasam Granth, more Zohar, Liezi, Shia texts (Nahj al-Balagha, Sahifa) | L | Which first [B] | One of them |
| TX 2-4 | How the Bible became what it is: manuscript witness pages, PD Greek editions (Westcott-Hort, Tischendorf, Swete), the canon story | L | — | Phase 2 (witness pages) yes |
| Overviews | Book overviews for every book (pilot: 6 drafts, founder-only) + chapter one-line summaries, labelled | L | Pilot OK from both of you [B][S] | Bible + top 50 works, if OK'd by ~Dec 26 |
| QR | Quran word by word (option C: our own labelled gloss), Lane's lexicon root cards, more PD translations (Yusuf Ali 1934, Rodwell, Sale, Palmer), human reciters | L | Option C confirm [B]; reciter permissions [S] | Translations + word-by-word first slice |

### 2.2 Audio and voices

| Item | What | Size | Needs | Fits |
|---|---|---|---|---|
| Kokoro for new books | Read-aloud for each new English book (batch 8 rendering now) | S per batch [GPU] | Skylar's yes per upload [S] | Yes, ongoing |
| Voices phase 0-1 | Listening test (ZONOS3 / VoxCPM2 / Kokoro); then male Bibles in es/pt/it (~6 GPU h), then de/ru/hi/zh… | L [GPU] | Local AI Claude's test results; Skylar judges the sound [S]; native listeners | Phase 0 + es/pt/it male |
| Pronunciation lexicon | Names like Melchizedek, Kurukshetra, Dhul-Qarnayn said right (respell.py exists; grow it) | M | — | Yes |
| Word pronunciation audio (SL 3) | Click a Hebrew/Greek/Arabic/Sanskrit lemma, hear it | M | Human audio source or labelled computer voice; never for Qur'an recitation | First slice |
| Audio overviews / contemplative mode (SL later) | 5-8 min spoken summary per study-path day or article; slow mode with pauses and line highlighting | M each | Voice choice [S] | Contemplative mode yes; overviews after voices |
| EL | ElevenLabs natural narrator for English | M | Paid account + cost check [S] | No (waits on money) |
| LV (Library) | LibriVox human readings: 471 books left (~3,720 h, ~106 GB R2) | L [GPU] | Skylar paused it Nov 30; resume is his call [S] | Only if he says resume |

### 2.3 Study tools and the Study Lab (hub 67b9b000 and older rows)

| Item | What | Size | Needs | Fits |
|---|---|---|---|---|
| SL 1 | Word journeys and Echoes across traditions: Arabic roots (k-t-b, s-l-m), Sanskrit/Pali concepts (dharma, karma, atman), cross-tradition motifs (flood, golden rule) | L | Which first [B]; Arabic morphology data licence check | First track yes |
| SL 2 | A Study Lab drawer inside the reader: tap a verse or word, see its Echoes, map pins, original words, commentary, pop-culture links without leaving the page (the phone peek sheet is a start) | M-L | What it shows, phone too [B] | Yes |
| SL 3 | Study sheets: save a word journey, map view and verses into a sheet; export Markdown/PDF | M | — | Yes |
| SL later | Quick-launch "investigate a topic or verse" bar; timeline + map in sync; network view for Echoes; filters (quote / metaphor / parallel) | M each | — | Quick-launch yes; the rest after |
| Lab graduations | Character profiles goes public Tue Jan 5; then one page a month (Kingdoms Feb 2…); six ready tools in pairs | S each | His OK per page [B] | Jan 5 yes |
| CM | Classic commentary beyond the Bible (Gita first suggested, then Upanishads, Dhammapada, Yoga Sutras, Tao Te Ching, Analects) | M each | Which first [B] | Two texts |
| ST later | Treasury of Scripture Knowledge cross refs, lexicons (Thayer, BDB), topical Bibles (Nave's, Torrey's), more PD English Bibles (Darby, Webster), verse-picture backgrounds, place maps (OpenBible) | M each | — | Two or three |
| TH / GQ | Theme study guides and quizzes; games (Who Said It exists unlisted; Garland launches on its own) | M | — | Theme guides yes |
| SP | One new four-week study path a month, "go deeper" side stones | M each | Topic picks [B] | One path |
| HI | History: zoomable timeline + map through time, linked to the texts | L | — | Phase 1 data only |
| SC | Pictures and maps beside scripture (Doré, Matson photos, Bible atlases) | L | — | Small first slice |
| KD | Children's section | L | Scope [B] | No |
| B / UX rest | Panels resizable by dragging; bottom tabs on by default if Skylar likes them | S-M | Skylar's phone feel [S] | Yes |
| Learning paths (hub 4b7e86f3) | Private learning tracks for my brother (built in the hidden lab; low priority) | S | — | Polish only |

### 2.4 Ask AI and the knowledge base

| Item | What | Size | Needs | Fits |
|---|---|---|---|---|
| KB phase 1, rest | Meaning search (`search_knowledge`) on Cloudflare Vectorize over the 348k verse embeddings + our pages; fallback grounding | M | **Vectorize binding [S]** (~$0.15/month; OK'd "in principle" Dec 22, confirm at deploy) | Yes |
| KB public or lab | /ref pages are unlisted today | S | Public now or after phase 3 [B][S] | Yes |
| KB phase 2 | Reviewed Q&A library: seeded answers, "Others also asked", reader opt-in | M-L | Who approves answers [B][S] | Seeds + review queue yes |
| KB phase 3 | All Bible people (~400) and places (~1,000), Reference shelf (Easton, Smith, Hitchcock, Hastings, ISBE), 500 core terms | L | — | Most of it |
| KB phase 4 | Every tradition: deities, founders, sages, schools, sacred places | L | — | First waves only |
| OL | Outside links down to zero (Wikipedia name cards, 77 profile links, 16 study-path links) | M | — | Mostly, as KB grows |
| Ask AI rules | Honest, humble on faith (psychology doc); care rules done | S | — | Yes |

### 2.5 Groups and social

| Item | What | Size | Needs | Fits |
|---|---|---|---|---|
| SO phase 2 | "Ask to join" (leader approves each request); removal is done | M | — | Yes |
| SO 2-4 | Opt-in profiles and "Who's reading", direct messages (encrypted, request first), coarse "nearby" | L | Scope, and whether at all [B][S]; moderation load | No; decide only |
| NL | Monthly (or weekly) email: Buttondown is set up, DNS in | S | Skylar's 2FA + a PO box address [S]; weekly or monthly [B]; first issue OK | Yes once the two items exist |
| HB3/5/6/7 | Hub: email/phone notifications, error reports, key-expiry reminders, test copy + roll back, social tab | M each | — | One or two |
| I | Shorts and carousels for the social session | ongoing | Skylar's posting OK [S] | Ongoing |

### 2.6 Articles and content

| Item | What | Size | Needs | Fits |
|---|---|---|---|---|
| Volume round 2 | Mon/Wed/Fri: Weighing of the Soul (Dec 28), Shepherd, Dove and Raven (Jan 4), Bread (Jan 6), Holy Mountain (Jan 8), Seven (Jan 11), Pilgrimage, Underworld Journey, If I Were the Devil (Jan 18), God and Music (Jan 20) | M | His "approved" the day before [B] | All drafted; Pilgrimage + Underworld + God and Music still to write |
| Paintings | 3 paintings + title art for Waters, Letters as Numbers, Fasting (his other ticket, in progress); every new article | S each [GPU] | — | Yes |
| TD doorways | 20 tradition doorway articles, all previews now | M | Approve + pace [B] | Ready to publish whenever he says |
| PC | Pop culture: articles from the 4 existing deep dives (Shawshank, LOTR, Dune, Avatar) on Thursdays; new deep dives were paused Dec 12 | M | Restart new dives? [B] | Existing 4 yes |
| After Jan 20 | Next article list once every volume has 2-3 | S | Topics [B] | Plan only |

### 2.7 Apps (Play, iOS, others)

| Item | What | Size | Needs | Fits |
|---|---|---|---|---|
| Play 1.0.3 | Verse-of-the-day widget + new listing (fix: `appVersion` in twa-manifest so versionName isn't blank) | S | Skylar uploads/OKs [S] | Yes |
| LAPP | Library Across on Google Play (org account skips the tester rule now) | S-M | Skylar's Play Console clicks [S] | Yes |
| IOS | iPhone app with native touches | L | $99/yr Apple enrolment + a Mac with Xcode [S] | No |
| AF | Amazon Appstore for Fire tablets | S | Skylar's Amazon developer account [S]; low priority | Maybe |
| TM | Trademark (~$700, classes 9 and 41) | — | Money [S] | No |

### 2.8 Library Across

| Item | What | Size | Needs | Fits |
|---|---|---|---|---|
| LG / R2 move | "All of them" (Gutenberg ~75k books): texts must move from the Worker's static files to R2 first. This is the one architectural job | L | R2 storage cost grows [S] (small: a few dollars/month) | The move + first big batch, yes |
| LG batches | Gutenberg's most-read, then whole collections (LD4), Standard Ebooks texts (LT1) | L | — | Thousands of books if the move lands early |
| LIT | Literature refinement before announcing (chapter cleanup, search in a book, xrefs) | M | — | Yes |
| LP / LQ | Reading plans and "check your understanding" questions for classics | M | — | First 10 plans |
| LK12 / LCOL | Free K-12 lesson plans and college-level courses from library books | L | Scope [S] | One pilot unit each |
| LPRAC | Practical skills shelves (USDA Farmers' Bulletins, homesteading, building, cooking) | M | — | First shelf |
| LT2 / LT3 / LT4 | Originals side by side, pictures in books (R2), footnotes as tap notes | M-L | — | LT3 after the R2 move |
| LD1 / LD3 | Author pages; reading time and level per book | M | — | Yes |

### 2.9 Give back (GB, SH, AU, LA2)

| Item | What | Size | Needs | Fits |
|---|---|---|---|---|
| Packages | Ready-to-upload bundles: AI translations (CC0, text + EPUB), ~23 corrected PD books, timings for 8,448 LibriVox chapters, Kokoro audio | M | — | Yes (prepared, not uploaded) |
| Uploads | archive.org collections, GitHub releases, Hugging Face datasets, Zenodo | S each | **Skylar's accounts and his publish clicks; he runs `ia configure` himself [S]** | Only when he clicks |
| Upstream fixes | Send our corrections back to Gutenberg, Perseus, Beta maṣāḥǝft, Sacred Texts, Wikisource | S each | Who writes to them [S] | Prepared lists yes |
| LA2 | Listen Across, an open computer-voice audio library, its own future project | L | Its own session later | No |

### 2.10 Testing

| Item | What | Size | Needs | Fits |
|---|---|---|---|---|
| Testers round | 9 Sonnet testers (new/mid/experienced x phone/tablet/desktop) + accessibility, speed, link crawl, search, old Safari 15.6; Fable ranks; fix | M | Needs the lift (many helpers) | **Yes, Jan 1-3** |
| Real phones | Skylar's phone test of Dec 23 work (Share, group move, report dialog, Ask AI care card) | S | Skylar's phone [S]; my brother's old Safari | Yes |
| BrowserStack | One month of real-device testing | — | Skylar pays [S] | After the round |
| SEO | Watch Search Console; picture card per article | S | — | Yes |

---

## 3. Proposed order

### 3.1 The next 10 days (Dec 24 - Jan 3): three helper lanes + the GPU lane

Each lane runs one helper at a time; every text and feature still gets Fable's GO and a typecheck before it ships.

| Days | Lane A: texts | Lane B: features | Lane C: content + KB data | GPU lane |
|---|---|---|---|---|
| Dec 24-25 | Pseudepigrapha (Charles) + NT Apocrypha (M. R. James); Ethiopic Clement merged | Library Across R2 move (design + build; prerequisite for "all of them") | Paintings for Waters/Letters/Fasting; Weighing of the Soul approval; book-overview feedback gathered | Kokoro batch 8 (upload on Skylar's yes); article paintings |
| Dec 26-27 | Tibetan Book of the Dead + Milarepa + Platform Sutra + SBE 49 (Tibetan and Zen shelves) | Study Lab drawer in the reader (SL 2) | Book overviews for the Bible + top works (if OK'd) | Local embeddings for KB pages; xref rebuild for the new texts |
| Dec 28-29 | Siddur (Singer) + Zohar (Mathers); Trent Canons + Rule of Benedict | KB meaning search on Vectorize (after Skylar's OK) + Q&A seeds and review queue | KB phase 3: Bible people and places in waves; Reference shelf | Voices phase 0 listening test; then Kokoro male es/pt/it |
| Dec 30-31 | Tulsidas + Tiruvacagam + Mandukya/Hume; Tattvartha + Bahá'í | Word journeys across traditions, first track (SL 1) | Pilgrimage, Underworld Journey, God and Music drafts; doorways scheduled | Kokoro for the new books (upload on his yes) |
| Jan 1-3 | Masnavi II-IV; Avesta rest + Taoist tractates; first Library Across mass import on R2 | **Testers round** (9 testers, Safari 15.6, link crawl) + fixes | Give-back packages ready for Skylar's clicks | Local OCR proofreader (makes later text work cheap) |

If Skylar doesn't OK Vectorize, lane B swaps KB search for Study sheets (SL 3) and the quick-launch bar.

### 3.2 After Jan 3: one Sonnet helper

- **Every week:** articles Mon/Wed/Fri (already drafted through Jan 20), pop-culture Thursdays, approval notes the day
  before; monthly lab graduation (Character profiles Jan 5, Kingdoms Feb 2…).
- **Texts:** one text every few days, with the local OCR proofreader doing the first pass so Claude reads only doubts.
- **GPU (no token cost):** Kokoro renders for every new book, voices phase 1 (more languages over many nights),
  article paintings, xref rebuilds.
- **Library Across:** if the R2 move landed, bulk Gutenberg imports are mostly scripted and cheap; keep them going.
- **Small builds, one at a time:** commentary for one more text, Ask to join, newsletter (once Skylar's two items
  exist), KB waves, Library plans/questions.
- **Parked until the next big push:** HI timeline + map, TX phases 3-4, SO profiles/DMs, iOS, K-12/college courses,
  AI translations of large texts (Jalalayn, Jain Agamas, Dasam Granth).

---

## 4. What needs Skylar specifically

1. **Vectorize binding** for KB meaning search (~$0.15/month now, ~$2.50 at 10x). OK'd in principle Dec 22; needs his
   yes at deploy.
2. **Kokoro uploads:** his yes per batch (batch 8 rendering now).
3. **Play:** 1.0.3 upload with the widget and listing; Library Across as a second Play app.
4. **Uploads to archive.org / Hugging Face / Zenodo:** his accounts, `ia configure` himself, his publish clicks.
5. **Newsletter:** Buttondown 2FA and a PO box (not home) address.
6. **Money:** Apple $99/yr + a Mac for iOS; ElevenLabs; BrowserStack month; trademark (~$700).
7. **LibriVox for Library Across:** he paused it Nov 30; resuming is his call.
8. **Licences:** non-commercial sources (ETCSL Sumerian, CC BY-NC-SA) by precedent or not.
9. **Real-phone checks** of the Dec 23 features.

---

## 5. Questions for my brother (most important first)

1. **What matters most for the 10-day push?** Rank these four: (a) the Study Lab drawer + word journeys across
   traditions, (b) Ask AI's knowledge base (meaning search + reviewed answers), (c) as many new texts as possible,
   (d) Library Across toward "every public-domain book" (needs the R2 move). All four get something; the top two get
   the most helpers.
2. **The 20 tradition doorways are all previews now.** Publish them all at once as the tradition home pages, or one
   or two a week? Any to look at before the rest?
3. **Book overviews:** do the 6 pilot drafts (John, Genesis, 1 Enoch, Tao Te Ching, Gita, Dhammapada) look right?
   If yes, we roll them out to every book during the lift. Anything to change first?
4. **Study Lab drawer in the reader:** what should it show when you tap a verse (Echoes, map pins, original words,
   commentary, pop-culture links, articles)? Phones too, or desktop first?
5. **Word journeys beyond the Bible, which first:** Arabic roots (Qur'an), Sanskrit/Pali ideas (dharma, karma,
   atman), or motifs across traditions (the flood, the golden rule)?
6. **Texts:** which gaps first? Our pick: Old Testament Pseudepigrapha + NT Apocrypha, then Tibetan and Zen, then
   Jewish prayer (Siddur) and the Zohar, then Tulsidas and South India, then Shia texts (those need AI translation).
7. **Histories (Diodorus vol. 2 + Herodotus, Plutarch, Polybius, Livy, Tacitus, Suetonius, Arrian, Eusebius):**
   still wanted during the push, or after the scriptures?
8. **Quran word by word:** go with option C (our own word-by-word gloss, labelled as AI, ours to publish)?
9. **Commentary for a second text:** the Gita first (our pick), or another?
10. **Pop culture:** keep to articles from the existing deep dives (Shawshank, LOTR, Dune, Avatar), or restart new
    deep dives in January (The Lion, the Witch and the Wardrobe, Les Misérables…)?
11. **Groups:** build "Ask to join" now? Profiles, direct messages and "nearby": build, wait, or drop?
12. **Character profiles goes public Tue Jan 5:** ready from your side, or another week of refining?

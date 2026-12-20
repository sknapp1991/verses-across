# Library Across roadmap

Classic books free: fiction, poetry, drama, children's books, Freethought and Psychology. Free, no ads, no account. Live at https://libraryacross.com (since Nov 10, 2026).
The sister site of Verses Across (the world's scriptures), built from the same code (`src/lib/site.ts`, `NEXT_PUBLIC_SITE=library`); a push to `main` deploys both. Verses Across's roadmap is `ROADMAP.md`. This file is shown on the hub's Roadmap tab (Library Across).

Key facts: about 1,076 public-domain books (Project Gutenberg editions) · 44 themes · read-aloud, word help, notes and highlights, search across every book, offline downloads · Google Search Console set up (Nov 10).

Skylar's goal: as many public-domain books as possible, with the same reader features as Verses Across.

## Now

| # | Item | Status | Notes |
|---|------|--------|-------|
| LG | **Grow the library** (Skylar, Nov 10) | next | As many public-domain books as possible. **Dec 20 (Skylar): the goal is ALL of them** ("If at all possible, all of them that are public domain"), with LibriVox as a lead source: for every LibriVox recording, bring in the book's text too so it gets a human read-along (see LV). At that size (Gutenberg ~75k books, LibriVox ~20k recordings, rough figures to verify) the texts and audio must live in R2, not the Worker's static files. Order: the rest of Project Gutenberg's most-read books first, then whole collections (LD4), Standard Ebooks texts where they exist (LT1). Each import keeps the per-site file count in mind (the Worker's static-file limit); a large catalog may move the texts to R2. |
| LAPP | **Library Across on Google Play** | later | After the Verses Across app is through its 14-day test: the same steps for libraryacross.com (its own package, icons are ready). |

## Next

| # | Item | Status | Notes |
|---|------|--------|-------|
| LV | **Human readings from LibriVox, with read-along** (Skylar, Nov 28: "start searching librivox for books for library across where we can use the voice and get the text for them to add to the library") | **paused Nov 30 by Skylar after The Adventures of Sherlock Holmes** (live Dec 1). Live: the 5 pilot books (Alice, A Christmas Carol, The Wonderful Wizard of Oz, The Railway Children, The Thirty-Nine Steps) + 5 queue books (63.7 h, 1.81 GB, 0 failed). 471 books left in the queue (~3,720 h, ~106 GB). Resume = recreate the nightly cron (Claude HQ/state/VersesAcross-schedules.md, "LibriVox nightly batch") | LibriVox recordings are public domain and free to use (LibriVox asks for credit with a link). 682 of our 1,071 books have a reading; 484 have a solo reading of the exact Gutenberg text we show (about 3,800 hours). Same tool as the scripture readings (Whisper on the PC, matched to our text): chapter audio with the paragraph highlighted as it is read, then word by word; a chapter only gets highlighting if ~85% of it lines up, otherwise it just plays. Pilot: 5 books (Alice, A Christmas Carol, The Wizard of Oz, The Railway Children, The Thirty-Nine Steps; about 19 hours of audio, ~2 GPU hours, ~0.55 GB). Then the solo readings in nightly batches, one GPU job at a time (heavy-jobs.md); then group readings; then new books LibriVox has that we don't (top picks: Uncle Tom's Cabin, Bleak House, King Solomon's Mines). Stored in R2 like today's audio (full scale ~158 GB, about $2.40 a month). Each book says who read it: "Read by <name>, human reader (LibriVox)". Needed first: the LibriVox script must read the literature catalog and take a LibriVox project id. |
| LIT | **Literature & Fiction refinement** | in progress | Shelves are live (1,032 Gutenberg books) but not announced yet. Before the go-note to the social session: chapter/title cleanup, search inside a book, cross references rebuilt, full Fable review + fixes. Then one note for shelves and search together. |
| LP | **Reading and study plans for literature** | idea (Skylar, Nov 8) | Suggested plans like the scripture reading plans: e.g. a classic novel in 30 days, a month of short stories, "Great Gothic novels", "Founding documents" (Federalist, Common Sense, Democracy in America), "Scripture and its echoes" (Paradise Lost, Dante, Pilgrim's Progress with their related scripture passages). Fits the existing Plans & Goals panel. |
| LQ | **"Check your understanding" questions** | idea (Skylar, Nov 8), goes with LP | After each plan day / chapter, 3–5 questions to think about what was read: what happened (recall), why a character chose something (understanding), themes and symbols (e.g. the white whale, the green light), links to other books and to the related scripture passages, and "what would you do?" reflection. Written once per book by AI and checked, stored with the plan (no AI call while reading). Optional answers/hints to reveal; tapping a question can open Ask AI with the chapter for a discussion. Later also for scripture reading plans. |
| LK12 | **K-12 lesson plans** | idea (Skylar, Dec 20) | Free lesson plans by grade, built on the library's own books: a reading list per grade, day-by-day guides, discussion and "check your understanding" questions (LQ), simple activities and a parent/teacher page for each unit. For parents raising kids their own way, homeschoolers and teachers. Same rules as the site: no account, no login, no paywall. Builds on LP (reading plans) and LD3 (reading level per book). |
| LCOL | **College-level courses** | idea (Skylar, Dec 20) | Free syllabi and study guides at college level from public-domain texts: e.g. a Great Books sequence, philosophy, history, the founding documents, classics in the original language (LT2). Each course: weekly readings, lecture-style notes, essay prompts, deeper questions. No account, always free. |
| LPRAC | **Practical skills shelves: farming, homesteading and more** | idea (Skylar, Dec 20) | Public-domain how-to books for real life: farming, gardening, raising animals, building, woodworking, food preserving, cooking, herbal and home skills. Many old US government works are public domain, e.g. the USDA Farmers' Bulletins (check each source's rights before import). Pairs with LK12/LCOL lesson plans for hands-on units. |

## Later

| # | Item | Notes |
|---|------|-------|
| LA2 | Gutenberg / Microsoft / MIT open audiobooks | ~5,000 computer-narrated Gutenberg books (marhamilresearch4 site + GitHub). For books LibriVox doesn't cover. Confirm the licence first. |
| LA3 | Our own voices for every book | Kokoro read-alongs for whatever has no other audio; these are also the files we could share on archive.org (AU). |
| LT1 | **Standard Ebooks texts** (top pick) | Public domain (CC0), carefully proofread classics (~1,000) with clean chapters and fixed typos. Use them instead of the raw Gutenberg file wherever a book exists there; keep Gutenberg for the rest. |
| LT2 | **Original languages side by side** (top pick) | Like Dante and Don Quixote today: Les Misérables (French), War and Peace and Crime and Punishment (Russian), Faust (German), Iliad and Odyssey (Greek), Aeneid and Metamorphoses (Latin), Chekhov and Tolstoy stories. |
| LT3 | **Pictures in the books** (Skylar, Nov 8) | The illustrated Gutenberg editions (Tenniel's Alice, Doré's Dante, the Pride and Prejudice drawings, maps and plates in travel and science books) have public-domain picture files; today the importer drops them and leaves only the caption. Plan: keep each picture where it sits in the text as a small marker (a picture icon or ✦ with the caption). Tap it → a picture window: pinch / scroll to zoom, drag to pan, resize the window (desktop: drag the corner; iPad: pinch or drag; iPhone: full-screen sheet), close with ✕, Escape or a tap back on the text. Pictures stored in R2 (not in the 100k static files), loaded only when opened. Also a "Pictures" list per book. Works offline only if downloaded with the book (optional). |
| LT4 | Footnotes and word notes | Keep the books' footnotes as tap-to-read notes instead of removing them; short explanations of archaic words. |
| LD1 | Author pages | Short bio, their other books on the shelves, and the scripture they draw on most (from the cross references). |
| LD3 | Reading time, difficulty, kids' read-along shelf | Minutes per chapter and a reading level per book; the For Children list paired with audio and highlighting. |
| LD4 | More Gutenberg collections | Poetry, drama, mythology and folklore, history, philosophy, travel and exploration (beyond today's reading lists and fiction shelves). |
| ML | **Literature and translations in more languages** | Later: AI translations into Spanish, French, Portuguese etc., first for the texts with no translation in that language, then popular books. Same labelling; shown as extra versions side by side. |
| L | More of the library | Project Gutenberg / public-domain texts as they come up; AI translations only where no free English exists, always labelled. |

## History (done)

- **Nov 10:** Library Across launched: the Literature, Freethought and Psychology shelves moved from Verses Across to libraryacross.com (same code, its own Worker, logo, themes, sitemap and About page). Old links forward with readers' places, highlights and notes. Search Console verified, sitemap submitted (1,218 pages).
- **Nov 9:** Library themes (44), search across every book, "If you liked this…" (on Verses Across, before the split).
- **Nov 8–9:** Freethought shelf (Ingersoll, Paine, Russell and more), Psychology shelf; Literature shelves with 1,032 Gutenberg books.

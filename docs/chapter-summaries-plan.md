# Chapter one-line summaries: plan and pilot

Queue item: "Chapter one-line summaries (labelled), after overviews". One plain line per chapter, saying what happens or
what it is about, beside the chapter on the book's own page.

## Status (pilot, Dec 24)

102 lines: Genesis (50), Mark (16), Dhammapada (26), Quran surahs 1-10. Checks (a) and (b) pass. No second reader yet.
Off on the site: `CHAPTER_LINES_PUBLIC = false` in `src/lib/chapter-summaries.ts`.

The first draft was written from sampled verses, and a partial second read (about 40 lines) found 11 to change. All 102
were then re-read by the writer against each full chapter (KJV, Sujato, Pickthall) and corrected. That is still not a
second reader: `checkedBy` stays null, so no book shows lines even if the flag is turned on. The full run must read
every chapter whole.

## Data

`data/chapter-summaries/<work>/<book>.json`:

```json
{ "1": "God creates the heavens, the earth and all living things, and calls it very good.", "2": "..." }
```

The list of books, and who has checked each (`checkedBy`), is in `src/lib/chapter-summaries.ts`. A book's lines show
only when the flag is on and its `checkedBy` is set.

## Style

- One sentence, at most 90 characters, ending with a full stop.
- Plain words. Say what is in the chapter; do not judge it, explain what it means, or draw doctrine from it.
- A line describes the chapter's text as the site's default version prints it. Where a default version includes a passage
  whose originality is debated (Mark 16:9-20 in the KJV), the line covers it and takes no side.
- Leave contested claims (dating, authorship, which reading is original) to the book overview.
- The tradition's view and historians' views belong in the book overview, not here.
- Use the names the site's default English version uses (Allah in Pickthall, Abram before Genesis 17).
- Hard chapters are named soberly, without detail (Genesis 34).
- No "myth", "legend", "forgery", "fake". No quotation marks, long dashes, "!" or "?".

## Label

"The line beside each chapter is written with AI." followed by "Checked against the chapters by a second reader." or
"Not yet checked by a second reader." This matches the overviews' wording.

## Checks

`npx tsx scripts/check-chapter-summaries.mts` (also in `npm run validate`):

- **(a)** length, one sentence, punctuation, judging words, a line for every chapter and none past the end.
- **(b)** every capitalised word is in that chapter's text in the default version (the first English one the page
  shows: KJV for the Bible). A line's first word is let off only if it is an ordinary word (lower case somewhere in the
  book, or listed in `OPENERS`). Also, a word that the chapter has only in another English default version is flagged
  as drifted wording ("ship" for "ark", "rainbow" for "bow"), unless it is in `PLAIN_WORDS`, the reviewed list of our
  own summarising words. A word in no version's chapter is not caught.
- Planted mistakes each have to be caught for the stated reason: a name from another book, a name from the next
  chapter, a wrong place, a wrong name opening the line, a misspelling, a later name, too long, and others.

On the first run it caught real slips: "God" in Genesis 12 and 13 (the text says LORD), Ishmael in Genesis 21 and
Jesus in Mark 4 (neither chapter names them). It also flagged six ordinary opening words, now in `OPENERS`.

**Limit:** (b) cannot tell that a line is wrong when its names are right ("Abel kills Cain" passes), and it does not
look at things that are not capitalised.

**(c), still to do:** a second reader (a separate agent, given only the lines and the chapter texts) reads a random 10%
of each book, at least 10 lines. Before the run, plant wrong lines that (b) cannot catch (swapped roles, an event from
the next chapter, an added judgement) into the sample without telling the reader. A batch counts only if the reader
finds all of them; one real error in the sample means the whole book is reread.

## Where the lines show

- **Book page** (`/read/<work>/<book>`, or `/read/<work>` for a one-book work): the number grid becomes a list, number
  and line, the whole row a link at least 44px high. Chapters with no line yet stay a grid, in order.
  Server-rendered, no script.
- **Reader, under the chapter heading:** not built. The reader runs in the browser, so it needs the lines fetched per
  book and space held for them so the page does not jump. Do it after the book page is approved.

## Size

From the catalogue: 70,341 chapters in all.

| Part | Chapters | English text |
| --- | --- | --- |
| Bible (80 books) | 1,379 | 4.9M characters, about 1.2M tokens |
| Verses Across side, with English text | 38,569 | 209M characters, about 52M tokens |
| Same side, no English text (cannot be checked this way) | 1,107 | |
| Library Across (literature etc.) | 30,665 | 479M characters |

The Talmud alone is about a fifth of the Verses Across text. Token figures assume 4 characters a token.

Rough time with AI helpers, a guess not measured: Bible 1 to 2 hours including the second reader; the whole Verses
Across side about 25 to 30 helper-hours. Recommendation: no lines for Library Across novels.

## Order

The repo has no visit figures, so after the Bible the order is by how well known and how small:

1. Bible (1,379).
2. Dhammapada, Quran, Tao Te Ching, Gita, Analects (done or under 100 chapters each).
3. Book of Mormon, Upanishads, hadith, Tanakh (reusing Bible lines only where numbering and names match), Mishnah.
4. The large ones: Ramayana, GGS, Vedas, Mahabharata, Talmud, Tipitaka. Decide on these after seeing 1 to 3.

## Respect

- Texts a community keeps private (Druze, Alawite, Aboriginal secret-sacred: `restricted-doorways.ts`) get nothing.
  The check refuses them.
- Every tradition gets the same voice: what the chapter says, in the text's own terms.
- Ask before writing lines for living indigenous and closed or small-community collections.

## Before the full run

- Move the lines to static files read per book (as `loadOfflineIndex` does): about 3 MB of lines is too much to
  import into the Worker.
- Decide how to treat works with no single-chapter story (hymn and saying collections): say the subject, not a list.

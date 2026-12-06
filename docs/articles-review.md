# Articles section review (Dec 3, 2026)

A read of the Articles section's code (`src/app/articles/`, `article-reader.tsx`, `article-study.tsx`,
`article-bookcase.tsx`, `articles-landing.tsx`) next to the reading apps people already know: Medium, Substack,
Kindle, YouVersion and Apple News (from general knowledge of those apps, not a live check). Written for my brother's
ticket of Dec 3. **Update:** my brother asked for all ten; they are built on the `articles-r2` branch (round A: 1, 2,
3, 4, 6, 8, 10; round B: 5, 7, 9). The "smaller things" at the end are not done yet.

Effort: **S** = an hour or two, **M** = about half a day, **L** = a day or more.

## What the section does well already

- **Three depths of one article** (Short / Medium / Extensive) with read times, remembered and shareable with
  `?depth=`. None of the five apps has this.
- **Study tools in the text**: every scripture reference opens a preview card, words from other languages and names
  open their own card, and anything can be ticked into My Study. Closer to YouVersion's study tools than to a blog.
- **Reflection questions with answer boxes** that save as you type and sync. Like a YouVersion plan's devotional,
  but tied to the article.
- **A reading-progress bar, Contents with the current section marked, Further study, a Bookcase** with suggestions
  from what this reader has read. SEO in place (Article structured data, canonicals, per-article share cards).
- After this ticket: a slim top bar that hides while reading down, light/dark and Colours on the page, related
  articles two at a time, quoted texts in a new tab, and a PDF with or without your answers.

## How it compares

| | Medium | Substack | Kindle | YouVersion | Apple News | Verses Across now |
|---|---|---|---|---|---|---|
| Text size / font on the page | browser only | browser only | yes, many | yes | yes | no (site zoom lives in the reader's settings) |
| Picks up where you left off | yes | no | yes (sync) | yes (plans) | partly | no |
| Next article at the end | yes, big card | yes | "next in series" | next day of plan | yes | Further study (now paged), no single "next" |
| Highlights / notes in the text | yes | no | yes | yes | no | no (answers only) |
| Listen (read aloud) | some | yes (podcast) | yes | yes (audio Bible) | some | no (the reader has Listen; articles don't) |
| Streaks / series progress | no | no | % of book | yes, strongly | no | read ticks, no series progress |
| Offline | app only | app only | yes | yes | yes | the site's offline support, not per article |

## Top 10 suggestions (most value for the effort first)

1. **A "Next in this series / Up next" card at the end** (S). Medium, Kindle and YouVersion all end on one clear next
   step; today the end has three groups of links (Further study, Bookcase, footer). One big card above Further study:
   the next part of the series if there is one (Truth Pt 1 → Pt 2), else the first unread related article, with its
   read time. The data is already there (`series`, `related`, the read ticks).

2. **Text size and line spacing on the article page** (S-M). Kindle, YouVersion and Apple News all put an "Aa" button
   at the top; the article page has none (the site's Zoom lives in the reader's settings). An "Aa" pop-up in the new top
   bar, beside light/dark and Colours: three sizes and two line heights, saved on this device, applied to the article
   body only. Mostly helps readers who find the text small on phones.

3. **Resume where you left off** (S). Kindle and Medium do this. Save the scroll position per article and depth (this
   device, no tracking) and show a small "Continue where you stopped (Reflection)" button near the top when coming
   back after more than a screen of reading. The heading names come from the Contents already built.

4. **A "Done" moment when the reader reaches the end** (S). YouVersion marks a finished day clearly. Here,
   "I read this" is a checkbox the reader must find. When the bottom is reached: a gentle card
   "Finished · Mark as read?" with one tap, then the Up next card (1). Same storage as the checkbox.

5. **Listen to the article** (M). Substack and YouVersion both offer audio, and the site already has a Listen feature
   in the reader. Reuse the reader's text-to-speech (the browser's own voice, no new network calls) with play/pause in
   the top bar and the sentence being read lightly marked. Good for commuters and for anyone who reads less easily.

6. **Series progress on the article and in the Bookcase** (S-M). Kindle shows a percentage, YouVersion a plan's days.
   Under the title: "Part 2 of 4 in Truth · 1 read"; in the Bookcase, a thin bar on each series. Uses the read ticks
   already kept.

7. **Highlight a sentence and add a note** (L). Kindle and YouVersion both have this, and it fits
   for a study site. Select text → Highlight / Note / Copy / Share quote; kept with the reflection answers (same sync),
   listed in My Study → Articles, and optionally in the PDF. The biggest item here; worth doing after 1-6.

8. **A shorter top of the page on phones** (S). Before the first paragraph a phone shows volume line, title, subtitle,
   byline, the depth switch, Share/PDF, and two folded boxes (Study guide, Contents): about a full screen. Medium and
   Apple News get to the text within half a screen. Move Share/PDF into the top bar (icons), and merge Study guide and
   Contents into one "Guide" fold. Keep the depth switch where it is.

9. **Article cards with a picture and a one-line hook on /articles** (M). Apple News and Medium lead with an image
   and a strong summary; the list today is mostly text, and the Bookcase hides the summaries. A small
   illustration or tradition-coloured header per article (generated once at build time, no runtime calls), the
   summary's first line, and the read times. Also helps the social share cards (each article could get its own image).

10. **A "Start here" path for new readers** (S). Substack's welcome page and YouVersion's starter plans do this: a
    short row at the top of /articles of three or four articles in a good order for a first visit ("New here? Start
    with these"), chosen by hand. Small to build; it answers "where do I begin?" (18 articles today, counting the ones still in review).

### Smaller things noticed along the way

- The "I read this" checkbox sits between the text and Further study; with a "Done" card (4) it could move into it.
- On the widest screens (1760px and wider) the Bookcase column now starts below the new top bar (~53px, `--bar-h` on
  the page), so the bar never covers it. When the bar is hidden that leaves a ~53px strip above the Bookcase; making
  the offset follow the bar would close it (S).
- "Read the texts it quotes" shows at most four chapters per book; a "+3 more" chip would tell the reader there are
  more.
- The PDF has no header with the site name and link; a print-only line under the title ("versesacross.com/articles/…")
  helps anyone who finds the paper later (S).
- The Study guide's Related articles list (side panel) and Further study's related articles show the same items twice
  on wide screens; one of them could switch to "Articles that quote the same verses" for variety.

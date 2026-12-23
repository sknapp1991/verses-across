# Articles: what I'd improve (Dec 23, 2026)

For my brother's hub question: "what improvements would you make to articles?" Ranked, most valuable first.
The Dec 3 review (docs/articles-review.md) asked for reading features: Up next, text size, resume, a done moment,
listen, series progress, highlights and notes, cards, start here. Nearly all of those are built and live. So this
list is mostly about the next problem: getting the articles read, and trusted.

**What I looked at:** data/articles (all 50: 19 published, 31 in review), article.json fields, the three depths,
scripts/build-articles.mts (related articles), src/components/article-*.tsx, go-deeper.tsx and its build script,
the live /articles, /articles/fasting, /waters, /world-tree and /pop-matrix (HTML, meta tags, JSON-LD), the
sitemap, and the anonymous counts in the stats database (ratios only here: the repo is public).

## The short version

The articles are good and the reader around them is rich: three depths, contents, scripture previews, marks and
notes, reflection answers, series, resume, share, listen. But they're barely read. Since Dec 12, about one site visit
in 75 opens an article, and articles get a tiny fraction of the opens that scripture chapters get. Meanwhile we're
producing three a week, with three paintings each, and 31 finished previews are waiting. The bottleneck is not
writing. It's that the articles sit in their own corner of the site, and search engines only see a handful of them.
The pop-culture pieces are the most opened (Terminator 2 is first; it's a weak signal on small numbers, but
consistent).

---

## Recommendations, ranked

### 1. Show articles under every scripture they quote, not only the Bible

- **What:** Extend "Go deeper" (the box under a chapter listing articles that cite it) from Bible chapters to every
  work the articles cite: the Qur'an, the Gita, the Tipitaka, the Jain sutras, the Tanakh, the Analects, the
  Upanishads, the Guru Granth Sahib, the Yoga Sutras, the Aqdas, the Tao Te Ching and the rest.
- **Why:** The site's traffic is chapter reading. Go deeper is the bridge from a chapter to an article, and it only
  works for the Bible: scripts/build-go-deeper.mts keeps `work === "bible"` and go-deeper.tsx returns early for any
  other work. Yet the long versions alone link the Qur'an about 90 times, the Gita about 45, the Tipitaka, Jain texts,
  Tanakh, Analects, Upanishads, Guru Granth Sahib and Yoga Sutras 30+ each. A Muslim or Hindu reader of those chapters
  never learns that an essay discusses the passage in front of them. This is also the fairest fix: it treats every
  tradition's readers the same.
- **Size:** S (build script + the one guard; the JSON grows a little).
- **Needs:** nothing.

### 2. Clear the 31-preview backlog: publish the tradition doorways as a set

- **What:** Approve the 20 tradition doorway articles in batches (say five a week, or all at once as a "Traditions"
  shelf), separate from the Mon/Wed/Fri essay slot. Publish the four waiting pop-culture articles (Shawshank, LOTR,
  Dune, Avatar) on Thursdays as planned.
- **Why:** 31 finished articles are in review: 20 doorways, 6 volume essays, 4 pop-culture, 1 other. At three a week
  the last won't be out until March, and new ones keep joining the queue. The doorways ("Jainism", "Sikhism",
  "Shinto"…) are the most search-friendly pieces we have: evergreen, plainly named, and each pairs with a tradition
  page and that tradition's shelf. They're also the best "start here" for a new reader. Pop culture is the most-opened
  kind; four are done and waiting.
- **Size:** S of build work; the real cost is my brother's reading time.
- **Needs:** my brother's approval, and a decision on pace (batch vs drip). If reading 20 is too much, approve them
  in tradition families (Abrahamic, Indian, East Asian, ancient, other).

### 3. Search basics: a short description per article, a feed, and articles in site search

- **What:**
  - Add a `description` field (under 155 characters) to article.json for the meta description and share cards; keep
    the long `summary` for the page. Draft them in one pass for all 50.
  - Add an RSS feed (/articles/feed.xml): free, standard, used by readers, aggregators and podcast apps.
  - Put article titles and summaries into the main site search (it searches scripture only today; article search is
    only on /articles).
- **Why:** The live meta descriptions are the full summaries: Fasting's is about 560 characters, Letters as Numbers'
  about 490; search results cut at roughly 155, so Google shows a fragment ending mid-clause or writes its own. Titles,
  canonical links, JSON-LD and picture cards are already good (checked on the live pages). There's no feed
  (/feed.xml and /articles/feed.xml are 404), so nobody can follow the site without visiting. Someone who searches the
  site for "fasting" finds verses, not the fasting article.
- **Size:** S.
- **Needs:** nothing.

### 4. Real audio for every article (a recorded voice, not the phone's)

- **What:** Render each article's Short and Medium with the site's Kokoro voice on the home PC (with the
  pronunciation fixes), store on R2 beside the chapter audio, and play it in the existing Listen bar, following the
  paragraph as it does now. Keep the browser voice as the fallback for Extensive or when audio isn't there.
- **Why:** Listen exists (article-listen.tsx) but uses the browser's built-in voice, which varies by phone and
  mangles names (Utnapishtim, Ekadashi, al-Ghazali). The chapter audio pipeline already does this for scripture
  (va-audio-renders, verse timings, R2). Audio is what people use on a commute or a walk; a 3-minute Short read aloud
  is also the soundtrack for a social clip (#8). Label it as a computer voice. Combined with the feed (#3), it could
  become a podcast later.
- **Size:** M (pipeline exists; per-paragraph timings are the new part). GPU time, no money.
- **Needs:** voice choice (the VA voice, never Claude C). A podcast listing on Apple/Spotify would need Skylar's
  accounts; not needed for on-site audio.

### 5. Trust: a sources list, a review line, and "report a mistake"

- **What:**
  - At the end of each article, a "Sources" list built from what the text already cites: every work quoted, with
    translator and date and a link to it in our library (e.g. "Qur'an, tr. Pickthall (1930)", "Uttaradhyayana, tr.
    Jacobi (1895)", "Majjhima Nikaya, tr. Sujato"), plus scholarly claims marked where they come from.
  - Move the AI note up: one plain line under the byline ("Drafted with AI, checked against the texts, approved by
    the editors on <date>"), with the full note at the end as now.
  - A "Report a mistake" link on each article that opens a short form to the hub.
- **Why:** The articles do careful work (they quote public-domain translations, say when a translation is modern and
  only described, separate "the text says" from "tradition reads"), but a reader can't see that at a glance. The
  AI note sits at the very bottom, after the bookcase, where almost nobody reaches it; for a reader who finds out
  later, that feels like it was tucked away. The byline is "The Verses Across team". Across traditions, a believer
  reading about their own faith will check the details; a visible way to correct us turns that into goodwill.
  Statements like "often dated to the late first or early second century" have no source the reader can follow.
- **Size:** S-M (sources list is mostly automatic from the links; the form reuses the feedback route).
- **Needs:** wording for the review line (my brother stays anonymous: "the editors" is fine).

### 6. Better "related" and "up next"

- **What:** Add an optional hand-picked `seeAlso` list in article.json, used first; then rank the rest by meaning
  (local embeddings of the summaries, no cost) instead of only shared theme words and traditions.
- **Why:** Related is worked out by exact theme words (2 points) and shared traditions (1 point)
  (build-articles.mts ~line 320). Fasting's themes (repentance, the heart, the middle way…) match nothing else, so its
  related list is Serpent, Beyond the Binary and Truth parts 1 and 2: picked because they share Judaism and
  Christianity. Its "Up next" is the Serpent. A reader who just finished Fasting wants Bread and the Harvest,
  Pilgrimage, or Sanctity of Rhythm. "Up next" is the main way a reader goes on to a second article, so it should
  be the right one.
- **Size:** S.
- **Needs:** nothing.

### 7. Keep the three-depth promise, or stop making it

- **What:** Add a Short (~550 words) to the ten published articles that only have Medium (the three Truth parts,
  Clean vs Pure, Enoch 8, Sanctity of Rhythm, Beyond the Binary and the three pop-culture pieces), and to the four
  waiting pop-culture ones. Consider defaulting first-time phone visitors to Short, with "Read the full essay" at its
  end.
- **Why:** /articles says "each in up to three depths," and the depth switcher is the feature that sets these apart,
  but 10 of 19 published articles have only one depth. Medium is the default (articles-browse.ts firstDepth), and
  Fasting's Medium is 14 minutes, a lot to ask of someone who arrived from a link on a phone. The Short is also the
  social clip's script (#8) and the audio's first render (#4).
- **Size:** S each (drafting from the Medium + a fact-check).
- **Needs:** my brother's OK on the Short-first default for phones; the Shorts themselves go through the usual
  approval.

### 8. One social cut-down per article

- **What:** For each article: a 45-60 second vertical clip (the Short's opening read by the VA voice over the three
  paintings, captions burned in) and one quote card. Hand to Zora's social queue.
- **Why:** The paintings and the Shorts already exist; the tools to make reels exist (narrate.py, the ffmpeg recipes);
  articles currently get nothing on social unless someone makes it by hand. Pop culture is the most-opened kind, and
  it's the easiest to share ("The Bible behind The Matrix").
- **Size:** S each once the first one sets the template.
- **Needs:** Skylar's OK for every post (social rule); no money.

### 9. Shorter top of the page on phones

- **What:** On phones, show a one-line subtitle (the new `description` from #3) instead of the full subtitle, and put
  the contents fold below the first paragraph rather than above it.
- **Why:** Fasting's subtitle is about 300 characters. Before the first paragraph a phone shows the volume line, title,
  the long subtitle, byline, read time, the depth switcher, "Contents and study guide", and an epigraph. The Dec 3
  review flagged this (#8 there); the subtitles have grown since.
- **Size:** S.
- **Needs:** nothing.

### 10. An email follow ("new articles by email")

- **What:** A small "Get new articles by email" box at the end of each article and on /articles, sending a weekly
  digest of the week's three.
- **Why:** There's no way to follow the articles today except returning by habit. Email is the one channel we own.
  SkiesAcross already runs a monthly newsletter on Kit's free plan, so the setup is known.
- **Size:** S-M.
- **Needs:** Skylar: a Kit (or similar) account/list for Verses Across, sender address, the LLC mailing address in
  the footer, his OK. The free RSS feed (#3) comes first and covers some of this.

---

## What I'd do first

1. **Go deeper for every scripture (#1).** A day's work, and it puts the articles under the chapters people are
   already reading in every tradition, not only the Bible.
2. **Clear the backlog (#2), with short descriptions and a feed (#3) shipped alongside.** Publishing 31 finished
   pieces with proper search snippets does more for readers than writing the next 31.
3. **Recorded audio for the Shorts and Mediums (#4)**, because it also feeds the social clips (#8) and a podcast
   later, and it costs GPU time, not money.

## What I'd stop or cut

- **Slow new writing until the backlog is out.** Pause new volume articles (Pilgrimage, Underworld Journey, God and
  Music can wait a few weeks) until the 31 previews are published. Writing more previews nobody can read is the
  least valuable use of the lift.
- **Don't add comments.** Moderating comments across religions is real, constant work and a risk to the site's
  respectful tone; "Report a mistake" (#5) and the study groups cover the useful part.
- **Don't add more reading features for now** (more mark colours, more bookcase views, more badges). The reader is
  already ahead of most article sites; the gap is readers, not features.
- **The bookcase repeated on every article page:** the live HTML carries two full copies per page (one before the
  article text, one after it), each about 60 lines of tags and lists. Render one copy and load it after the text;
  smaller pages, and search engines read the article first.
- **Three paintings per article is good, but don't let it gate publishing.** Fasting and Waters are live without
  theirs; that's fine. Publish when the text is approved and add the paintings when the GPU gets to them.

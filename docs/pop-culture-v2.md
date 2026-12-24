# Pop culture Bible, second version: audit and refresh plan

My brother asked (hub e9c34341, Dec 23): "lets do a complete update and refresh on pop culture inside study lab".
This file is the audit, the ranked plan, and what was built the same day. Sizes: S = under an hour, M = a few hours,
L = a day or more.

## 1. Audit (before the refresh)

**What was there.** One page, /pop-culture-bible, six parts: Sayings (40), Themes in films (12), Books (17), Film and
TV (21), Songs (15), a "Did you know?" strip (10 sayings people think are biblical), and 8 deep dives (Terminator 2,
Monte Cristo, Matrix, Shawshank, Lord of the Rings, Dune, Avatar, Ben-Hur). 50 "Is it in the Bible?" pages went live
Dec 23 for the sayings and the strip.

**Quality and accuracy.** Strong base: every KJV fragment was copied exactly, themes say whose reading it is
(author, makers, or a common reading), no lyrics or film lines quoted. Problems found:
- The tablet test (docs/user-tests-dec23/tablet-scholar.md #5) caught "Yes" on sayings the KJV says in other words.
  Fixed by another builder before this work (CLOSE / OTHER_WORDS in pop-pages.ts, a word-for-word matcher in the test).
- Origin claims for the "not in the Bible" sayings sat in the note with no source field, so nothing checked that each
  had one.
- Only the Bible. The fairness test (docs/user-tests-dec23/fairness.md, P4 and the Study lab line) noted "All pop
  culture pieces are Bible readings", on a site that holds dozens of traditions.

**What was thin.**
- Sayings: 40, where hundreds of KJV phrases live in English.
- "Did you know?": 10, and they were the pages people search for word for word.
- Nothing on the misquotes people meet most online: fake Buddha, Gandhi and Rumi lines, Shakespeare taken for scripture.
- Films, books and songs had no pages of their own, so nobody could find "where does the title East of Eden come from?"
- Links out: deep dives linked to their articles, but no item linked to a deep dive, an article or a theme page.

**Phone experience.** The strip scrolled sideways well; the tab buttons were 36 px tall (under 44); search worked but
the page forgot its tab and search when shared or reloaded; no way to share one card; the "First version" badge was a
month old.

**Simple mode.** The page has no Simple-only path; it is reached from the Study lab. Nothing on it was cluttering,
and the refresh keeps one column of cards.

## 2. Plan, ranked

| # | What | Why | Size | Status |
|---|---|---|---|---|
| 1 | Every answer backed: a `source` field for origins outside our texts; `quote` for other works, checked word for word like `kjv` | Accuracy first; a claim nobody can check is a claim we can't defend | S | Done |
| 2 | Many more sayings with honest Yes / Close answers, each Yes checked against the KJV automatically | The searchable core of the page | M | Done (40 to 95) |
| 3 | More "Did you know?" with where they really come from (hymns, plays, Shakespeare, Augustine, the Prayer Book) | The pages people search for | M | Done (10 to 28) |
| 4 | Beyond the Bible: lines from other traditions in pop culture, and misattributions, answered from our own texts | Fairness P4; the site's breadth | M | Done (26) |
| 5 | A page for every item; the asked kinds (sayings, Did you know?, Beyond) indexed and in the sitemap; films, books and songs noindex,follow until they have more | Findable; each card shareable | S | Done (219 pages, 149 indexed) |
| 6 | Browse by kind with counts, filter by answer, address keeps tab and search, Share on every card | Phone use, sharing | S | Done |
| 7 | Links on: deep dive, article (once published), theme page | The layers my brother asked for in Nov | S | Done |
| 8 | A picture card per item for shares (an Open Graph image with the saying and the answer) | Shares now show the site's picture, not the saying | M | Next |
| 9 | More Beyond the Bible from traditions still missing (Sikh, Jain, Bahá'í, Shinto, African and Indigenous texts), each only where a real, sourced pop-culture line exists | Fairness | M | Next |
| 10 | "Is it in the Bible?" for the helper: let Ask answer from these pages and link them | People ask the helper these questions | S | Next |
| 11 | A short weekly "Did you know?" for social, drawn from these pages (Skylar's OK per post, as always) | Reach | S | Ask Skylar |
| 12 | On narrow phones, the eight kind buttons wrap to three rows: try a one-row scroller or a select | Phone polish | S | Next, after a phone check |
| 13 | Deep dives: keep the Thursday schedule (docs/pop-culture-roadmap.md); add an item card for each new dive's film or book | Keeps the two parts tied | S each | Ongoing |

## 3. What was built (Dec 23)

**Counts:** Sayings 95 (was 40), Did you know? 28 (was 10), Beyond the Bible 26 (new), Themes in films 12, Film, TV
and stage 22, Books 19, Songs and hymns 17: **219 items, every one with its own page** (was 50 pages).

**What a phone user sees.** The page opens on Sayings, with the "Did you know?" strip (first 8, then "See all 28").
The kind buttons show counts ("Beyond the Bible 26"). In Sayings, Did you know? and Beyond the Bible, a row of buttons
filters by answer: All / It's there / Close / Not there, with counts. Each card shows its mark, the plain answer in one
line, the note, the exact quote (KJV, or the named translation for other texts), the links to read it, a source line
where the origin is outside our texts, and a row with Deep dive / Article / Theme where they exist and Share. Search
covers titles, questions, notes, quotes, sources and references. The address keeps ?tab= and ?q=, so a shared link
opens on the same view. Each item page leads with its mark and answer, the quote, "Where it comes from" links into the
reader (any work, with its translation), the source, "Go further", Share, and four more of its kind.

**Beyond the Bible covers:** the Tao Te Ching (named Tao; a journey of a thousand miles), karma (Upanishad,
Dhammapada), Gandhi's "eye for an eye" (no record), the Buddha's "hot coal" (Buddhaghosa, not the Buddha), Dhammapada
1 and 5, "be a lamp unto yourself" (island, DN 16), Confucius and Hillel on the Golden Rule, "If not now, when?",
"whoever saves one life" (Mishnah and Quran 5:32), "no compulsion in religion", Inshallah (Quran 18:24, with James
4:15), Oppenheimer's "become Death" (Gita 11:32), Gita 2:47, "Truth is one" (Rig Veda), "Lead me from the unreal",
"Good thoughts, good words, good deeds" (Yasna), online Rumi quotes, Marcus Aurelius, Socrates, Descartes, Nietzsche,
Sun Tzu.

**Sources approach.** Three layers, all checked by scripts/test-lab-deep-links.mts:
- `kjv`: copied exactly from the first Bible reference; every "Yes" must have the saying's words in a row in the KJV.
- `quote`: copied exactly from the first reference into another work, in the version it names (Legge, Sujato,
  Pickthall, Kulp, Taylor, Müller, Griffith, Jowett...); the page names the translator.
- `source`: a plain citation where the origin isn't one of our texts (Cowper's hymn, Congreve's play, Browne's
  Religio Medici, Augustine's letter, the Chronograph of 354, Quote Investigator on the Gandhi line). Every answer in
  the asked kinds must have one of the three.
Respect: answers say what the text says and what traditions hold (e.g. Lucifer: "Early Christian writers also read it
of Satan's fall, and many still do"), never mock; Nietzsche is described as a claim about culture; Quran 5:32 is given
with its context.

**Copyright:** only short phrases of public-domain or openly licensed texts (KJV, PD translations, CC BY / CC0
translations named on the page; the Talmud's William Davidson translation is CC BY-NC, quoted one line). No lyrics,
film lines, stills, or modern copyrighted translations (the Coleman Barks Rumi versions are described, not quoted).

## 3b. Fable review fixes (Dec 23)

Fable checked about 60 claims (NO until fixed). Fixed: the unsourced screenwriter claim cut; the Serenity Prayer dated
by Shapiro's 1932-33 finds, the family's 1943 and Shapiro's later Wygal argument; no film line as a title; "eye for an
eye" fair to Judaism (a limit on revenge; the rabbis read money compensation, Bava Kamma 83b-84a, linked); the Quran
and the Mishnah "have the same teaching", not "echoes"; the address update debounced (400 ms) and wrapped in try/catch
for Safari; "Who/Where" questions no longer answered "Yes" (test); two-by-two is Close, and words an answer quotes
are checked against its texts (test); dao three times, "one of the oldest", Histrio-Mastix "attributed to"; sources
for Wesley, Butler and "This too shall pass"; 44 px targets; "From Hamlet" not "Compare Hamlet"; a card's Deep dive
only once released; thin film/book/song pages noindex,follow and out of the sitemap.

## 4. What's left / to check

- A phone check of the new filters and card rows (Simple and Advanced), and Safari 15.6 (no new APIs used: tested
  by a source scan in the test).
- Fable review before deploy, especially the new origin claims in Did you know? and Beyond the Bible.
- Items 8 to 13 above.

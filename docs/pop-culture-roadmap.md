# Pop culture Bible: release roadmap

My brother's plan (hub 70070689, Nov 30): one new deep dive a week in the public Study lab's Pop culture Bible page,
each also published as an Article, so the layers link together (deep dive ↔ article ↔ the book itself on Library Across,
where it's in the public domain ↔ the verses in the reader).

## How a release works

- **Release day:** Thursday 7 AM ET (the Article days stay Mon/Wed/Fri), starting **Thu Dec 10**.
- **One week ahead:** the deep dive is written and fact-checked (Fable), and the article is generated from it
  (`scripts/build-deepdive-articles.mts`), status `review` (unlisted preview).
- **Wednesday ~10 AM:** an approval ticket goes to my brother with the preview link. It goes live only after his or
  Skylar's "approved" (edits applied first), the same rule as the Articles.
- **Thursday 7 AM:** the deep dive appears on /pop-culture-bible and its article is published (listed, indexed, sitemap);
  Social gets a heads-up for a post (Skylar's OK still applies there).
- **Copyright:** themes, short summaries and the Bible behind them; no film clips, stills, posters or long quotes.
- **Layers:** every deep dive links to its article and back; to the Library Across book when it's on the shelf
  (marked LA below); and to the verses it draws on.

## Already live (7, to be synced as articles first)

Terminator 2 · The Count of Monte Cristo (LA candidate) · The Matrix · The Shawshank Redemption · The Lord of the Rings ·
Dune · Avatar. Their articles are generated as `review`; my brother approves them as a batch or one by one.

## Schedule (draft for my brother's OK; order and picks can change)

| # | Date (Thu) | Work | Why it fits | LA |
|---|---|---|---|---|
| 1 | Dec 10 | **Ben-Hur** (Lew Wallace, 1880; the 1959 film) | "A Tale of the Christ": revenge versus forgiveness, the leper healing, the cross | LA |
| 2 | Dec 17 | **A Christmas Carol** (Dickens, 1843) | Repentance and new birth; Christmas week | LA |
| 3 | Dec 24 | **It's a Wonderful Life** (1946) | Christmas Eve: providence, an angel, "no man is a failure who has friends" | |
| 4 | Dec 31 | **Groundhog Day** (1993) | New Year's Eve: repentance as a daily turning, the same day made new | |
| 5 | Jan 7 | **The Lion, the Witch and the Wardrobe** (C. S. Lewis) | Aslan, the deeper magic, substitution and resurrection | |
| 6 | Jan 14 | **Les Misérables** (Hugo, 1862) | The bishop's candlesticks: grace against Javert's law | LA |
| 7 | Jan 21 | **East of Eden** (Steinbeck, 1952) | Cain and Abel retold; *timshel*, "thou mayest" (Gen 4:7) | |
| 8 | Jan 28 | **Moby-Dick** (Melville, 1851) | Father Mapple's Jonah sermon, Ahab and Job | LA |
| 9 | Feb 4 | **The Prince of Egypt** (1998) | The Exodus told as film: what it keeps, changes and adds | |
| 10 | Feb 11 | **Frankenstein** (Mary Shelley, 1818) | Creator and creature; Paradise Lost on the creature's shelf | LA |
| 11 | Feb 18 | **Star Wars** (the original trilogy) | A fallen father redeemed; faith, temptation, sacrifice | |
| 12 | Feb 25 | **The Pilgrim's Progress** (Bunyan, 1678) | The Christian life as a journey, every stop a verse | LA |
| 13 | Mar 4 | **Paradise Lost** (Milton, 1667) | Genesis 1-3 as an epic; how much "Bible" is really Milton | LA |
| 14 | Mar 11 | **The Brothers Karamazov** (Dostoevsky, 1880) | The Grand Inquisitor and the temptations in the wilderness | LA |
| 15 | Mar 18 | **Harry Potter** (the series) | Sacrifice, death defeated; the verses on the Potters' and Dumbledores' graves | |
| 16 | Mar 25 | **The Green Mile** (1999; King, 1996) | Holy week: an innocent man, a healer, a condemned cell | |

Easter 2027 is Sunday Mar 28 (Western). After week 16: pick the next 16 with my brother (ideas: Babette's Feast, The
Count of Monte Cristo book on LA, Silence, The Book of Eli, Children of Men, Signs, Gran Torino, The Tree of Life,
Interstellar, The Hunger Games, The Road, Crime and Punishment, Jane Eyre, Hamlet).

# Private lab → public Study lab: one a month

My brother's plan (same ticket, Nov 30): once a month a private-lab page graduates to the public Study lab, so there's
a steady stream of new things for social posts without giving everything away at once. He takes each one through a
month of refining first.

- **Release day:** the first Tuesday of the month, 7 AM ET (Thursdays are deep dives; Mon/Wed/Fri are Articles).
- **The month before:** that page is "in refining": my brother sends changes through the hub; each round is built,
  fact-checked and shipped to the private lab as usual.
- **The week before:** a public-readiness pass: phone check, a fresh fact-check of anything changed, links from other
  public pages, the Study lab index card. Approval ticket to my brother; it goes public only after his or Skylar's OK.
- **Release:** the founder gate comes off that one page, it's added to the Study lab index (src/lib/study-lab.ts
  PUBLIC_LAB_PAGES; noindex like the other Study lab pages), and Social gets the link for a "new in the Study lab"
  post (Skylar's OK applies there).
- **Two at a time, twice a month** (my brother, Dec 2: "some rollouts could be good 2x a month for small or like-minded
  tools"): small tools, or two that belong together, can go out as a pair, on the first and third Tuesdays, instead of
  one big page a month. The six ready tools below are the natural pairs.

## URL pattern (settled Dec 2)

Graduated pages keep their current top-level URL. The six study tools that moved to the private lab stayed at their own
addresses (/memorize, /translation-lab…), gated, so graduating them changes no URL at all. A page that lives under the
private lab's segment (/lab-…/<page>) graduates once to a top-level address like every other Study lab tool
(/characters, not /study-lab/characters), with the old private path redirecting for my brother, and keeps that address
for good. No /study-lab/<page> addresses.

## Pending releases (everything not yet public)

The private lab's index (Cards view) lists every pending release with its status, in this order (my brother, Dec 2:
"anything that isn't public, we can move over to the separated hidden study lab, so that way I can see all other
pending future releases on the back end"). Statuses live in src/lib/private-lab.ts (PRIVATE_STATUS, READY_STATUS).

**Ready, graduating later** (moved out of the public Study lab on Dec 2 when the public lab kept seven: Pop culture
Bible, Time and place, Study paths, Word journeys, Letters as numbers, Echoes, Speed reader). Whole and working,
founder-gated at their same top-level addresses (private-lab.ts GRADUATING_PAGES); their Study lab badges rest until
they return (lab-badges.ts RESTING_LAB_BADGES):

| Tool | Address | Suggested pair |
|---|---|---|
| Translation lab | /translation-lab | with Learn the alphabets (the original languages) |
| Learn the alphabets | /learn-alphabets | with Translation lab |
| Memorize | /memorize | with Slow reading (devotional) |
| Slow reading | /slow-reading | with Memorize |
| Literary shape | /literary-shape | with Classic commentary (reading the text closely) |
| Classic commentary | /commentary | with Literary shape |

Graduating one: remove its FounderGate wrapper in src/app/<route>/page.tsx (render the component again), move its entry
from GRADUATING_PAGES to PUBLIC_LAB_PAGES, put its path back in src/lib/helper/paths.ts ALLOWED_PAGES and the helper's
Study lab line (prompt.ts), take its badges out of RESTING_LAB_BADGES, and update scripts/test-lab-seven.mts.

**One free book link per article (my brother, Dec 6, hub 70070689):** every new article and deep dive carries one line like "Read the book itself, free: *Ben-Hur: A Tale of the Christ* on Library Across." pointing at a public-domain book in our library that the piece is about or leans on most. If the book is public domain but not in the library yet, import it (and get it reviewed) before the piece goes out; if nothing fitting is public domain, say so in the approval ticket instead of forcing a link. Books named in the text also get a `read` link in data/articles/references.json.

**Addresses (my brother, Dec 6, hub 47a4dd8d):** a graduating private-lab page gets a short top-level address like
`versesacross.com/characters`, and its old private-lab link forwards there.

**The private pages, one a month:**

| Month | First Tue | Graduates | Why then |
|---|---|---|---|
| Jan | Jan 12 (moved a week, Dec 24) | Character profiles | Broad appeal; a good front door to everything else |
| Feb | Feb 2 | Rise and fall of kingdoms | Pairs with the Time and place map |
| Mar | Mar 2 | Feasts and the sacred calendar | Before Passover and Easter (Mar 28) |
| Apr | Apr 6 | Tabernacle and Temples | After Easter; the Holy Week temple scenes |
| May | May 4 | Miracles | The map makes a good short video |
| Jun | Jun 1 | Parables | Pairs with the summer of deep dives |
| Jul | Jul 6 | Covenants | |
| Aug | Aug 3 | Names of God | After its two-column rework settles |
| Sep | Sep 7 | Women of the Bible | |
| Oct | Oct 5 | Visions, dreams and prophecy | |
| Nov | Nov 2 | Music in the Bible | |
| Dec | Dec 7 | Food and daily life | Advent and Christmas meals |
| 2028 | | Genealogies, Angels, Numbers and symbols, Battles, Sin | Order to be picked with my brother |

Garland (the game) is separate: it launches on its own (GARLAND_LAUNCHED), not in this monthly line.
My brother can swap the order at any time; the refining month for January starts Dec 1.

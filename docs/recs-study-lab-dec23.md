# Study lab: what I'd improve (Dec 23, 2026)

For my brother's hub question: "what improvements would you make to study lab?" Ranked, most valuable first.
This goes past docs/roadmap-plan-dec23.md (SL 1-3, lab graduations); where I agree with that plan I say so, where
I'd change the order or the shape, I say why.

**What I looked at:** src/app/study-lab, src/lib/study-lab.ts, src/lib/private-lab.ts, the landing
(study-lab-landing.tsx), the seven public tools' pages, more-sheet.tsx and sidebar.tsx (how people reach the lab),
verse-menu.tsx and interlinear-panel.tsx (what the reader already offers), go-deeper.tsx, hub 67b9b000 (the long-term
list), docs/pop-culture-roadmap.md, git history, the live pages (curl), and the anonymous counts in the stats
database (no numbers here: the repo is public).

## The short version

The public lab has seven good tools, and almost nobody can find them. Every lab page is `noindex`, the lab is
hidden on phones in Simple mode (phones start in Simple), and the lab's tools barely link from the reader. In the
same month, 24 more pages were built in the private lab, plus 6 finished tools moved behind the founder gate, with a
release plan that runs one a month into 2028. The work isn't the problem; the hiding is. Most of what I'd do is
open doors, not build rooms.

---

## Recommendations, ranked

### 1. Let people (and search) find the lab: decide on `noindex` and the phone menu

- **What:** (a) Take `noindex` off /study-lab and the seven public tools and put them in the sitemap. (b) Show the
  Study lab tile on phones in Simple mode too (or at least on the Home page and at the end of every article and
  chapter).
- **Why:** Every lab page says `robots: { index: false }` (src/app/study-lab/page.tsx and each tool's page.tsx;
  Nov 28: "visible tab but hidden from search view for now"). The phone menu hides the tile when `simple` is on
  (more-sheet.tsx line ~369), and the sidebar link is desktop + Advanced only (`DESK_ADV`). So a phone visitor in the
  default mode never sees the lab, and nobody arrives from Google. Pop culture Bible alone has pages people search
  for word for word ("Is 'God helps those who help themselves' in the Bible?", "money is the root of all evil"
  misquote), and they are hidden. "For now" was a month ago; the tools have had a month of polish.
- **Size:** S (a few lines and the sitemap part).
- **Needs:** my brother's call. If he'd rather wait, index Pop culture Bible and Time and place first (the two most
  "searchable" tools) and keep Speed reader and Letters as numbers unlisted.

### 2. Wire the lab into the reader with links that already have data (the cheap half of SL 2)

- **What:** Before building a new drawer, add the missing links to places that already exist:
  - Interlinear panel: each Hebrew/Greek word gets "Follow this word" to `/word-journeys?w=<Strong's>`.
    Word journeys already reads `?w=` (word-journeys.tsx line ~965), and six private-lab pages already link that way;
    the public reader's Interlinear doesn't (interlinear-panel.tsx only links back to verses and STEP).
  - Verse menu: "Places in this chapter" to `/time-and-place?ch=gen.12` (the page already reads `?ch=`), and
    "Quoted later in" when Echoes has a quotation for the verse.
  - Go deeper (under a chapter) already lists articles and the map for Bible chapters; extend it to other works
    (see the Articles file, #1).
- **Why:** Hub 67b9b000's first ask is "tools feel like separate destinations." The verse menu already shows similar
  verses across religions, Interlinear, commentary and Ask (verse-menu.tsx). Chapter views are by far the site's
  biggest traffic; three deep links make the lab reachable from every one of them at almost no cost, and show which tool people actually tap before we design
  a bigger drawer.
- **Size:** S (one helper, a day).
- **Needs:** nothing. Then build the full SL 2 drawer only if the links get used.

### 3. Release the six finished tools now, in pairs, and shorten the private queue

- **What:** Graduate Translation lab + Learn the alphabets, Memorize + Slow reading, Literary shape + Classic
  commentary over January (first and third Tuesdays, as planned for pairs), instead of letting them wait. Then
  release the private pages two a month, not one, and stop building new private pages until the public lab has
  readers (see "what I'd stop").
- **Why:** These six were "whole and working" when they moved behind the gate on Dec 2 (private-lab.ts
  GRADUATING_PAGES). The monthly schedule puts Genealogies, Angels, Numbers, Battles and Sin in 2028. The reason for
  the drip ("a steady stream for social posts") assumes an audience the counts don't show yet; finished, fact-checked
  work that sits hidden for a year earns nothing and goes stale as the site changes around it. Memorize and Slow
  reading in particular are the most "everyday" tools we have, and the public lab has nothing devotional in it.
- **Size:** S each (gate off, list move, helper whitelist, test file: the steps are written in pop-culture-roadmap.md).
- **Needs:** my brother's OK per pair, a phone check each.

### 4. Make the landing page show what's inside, not repeat itself

- **What:** Replace each card's "What's inside" fold (it currently repeats the card's own sentence word for word) with
  two or three "Try this" links straight into the tool: "Follow *chesed* (loyal love)", "Isaiah 53 in the Gospels",
  "Abraham's journey on the map", "'Spare the rod' is a paraphrase". Add the tool's painting as a small picture.
- **Why:** On the live /study-lab, every card says the same line twice (the note, then "What's inside ▾" with the same
  note). A newcomer can't tell what a tool does until they open it, and the tools' empty states (a book picker, a word
  picker) need a first choice. One tap into a real example is the fastest way to "oh, that's cool."
- **Size:** S.
- **Needs:** nothing. (This also does most of the job of the "quick-launch bar" in the plan, for far less work.)

### 5. Count lab use (anonymously) before deciding the next big build

- **What:** Add a "lab" kind to the anonymous daily counts (same table as chapter views and article opens: no person,
  no IP stored): one count per tool opened per day. Show it to the owners only.
- **Why:** Right now we count chapter views, plays, downloads, article opens, helper questions and visits, but not a
  single lab tool. Every ranking decision in this file (and SL 1/2/3) is a guess. Two weeks of counts after #1 and #2
  would tell us whether Word journeys or the map is the one people use, and which drawer row matters.
- **Size:** S.
- **Needs:** Skylar's OK (he OK'd article counts on Nov 24 with the same rules; a new kind of count should get its own
  yes).

### 6. SL 1, cross-tradition, but start with motifs, not Arabic roots

- **What:** Do SL 1's first track as **motifs across traditions** (the flood, the world tree, the golden rule, the
  weighing of the soul), built from what we already have: the articles (Waters, World Tree, Weighing of the Soul are
  written), the "similar verses across religions" index the verse menu uses, and Echoes' "Across traditions" tab.
  Arabic roots second, after a licence check on morphology data; Sanskrit/Pali concepts third.
- **Why:** The lab's descriptions are all Bible ("whole Bible", "Bible's books", "Hebrew or Greek"), which is my
  brother's main point in 67b9b000. Motifs are the cheapest true cross-tradition tool (no new language data, no
  licence question), they tie the lab to the articles both ways, and they suit every tradition equally rather than
  making the Qur'an or the Gita a "second track" behind the Bible. Arabic root data (e.g. the Quranic Arabic Corpus)
  has licence terms to read first; that shouldn't block the first slice.
- **Size:** M for the first 6-8 motifs.
- **Needs:** my brother picks the first motifs (the plan's question 5 asks "which first"; this is my answer).

### 7. Say plainly what the lab is for on the page itself, across traditions

- **What:** Rewrite the seven tool notes and the four group notes so they say what is in each tool today, honestly,
  and name the non-Bible parts where they exist (Time and place has "Beyond the Bible" and "when the great scriptures
  were written"; Letters as numbers covers Arabic; Study paths are cross-tradition). Where a tool is Bible-only, say
  "the Bible" without "whole" and add "more traditions coming" only if it's on the schedule.
- **Why:** The site's promise is the world's scriptures; the lab's front page reads like a Bible study tool. Some of
  that is just wording: the tools already go further than their one-liners say.
- **Size:** S.
- **Needs:** a quick read from my brother for tone.

### 8. More study paths (there are four)

- **What:** Add paths at a steady pace (one every two weeks) to fill the map's two "Unexplored" regions first:
  suggested topics that already have articles behind them (fasting, the shepherd, the holy mountain, hard days).
- **Why:** Study paths is the lab's "Start here" hero, yet it holds four paths (creation, word, mercy, water;
  data/study-paths/index.json). Someone who finishes one has three left. Paths are also the one lab tool with a habit
  built in (lessons, ticks, a reflection question), which is what brings people back. The checker and data format
  are done (data/study-paths/*.json, the Water path went through it).
- **Size:** S-M per path (drafting and the readings checker; one review).
- **Needs:** my brother's topic picks.

### 9. Pronunciation for Word journeys: computer voice, clearly labelled, first

- **What:** A play button on each Word journeys word that says it with the local voice (Kokoro or the reader's voice),
  labelled "computer voice", using the transliteration already in the data; build the pronunciation lexicon
  (respell.py) as we go. Human recordings later if a free, licensed source turns up.
- **Why:** 67b9b000's third ask. Hearing *chesed* once removes most of the fear of a Hebrew word. A labelled computer
  voice is honest and costs nothing; waiting for human audio means waiting indefinitely. Never for Qur'anic
  recitation (already a rule in the plan).
- **Size:** M.
- **Needs:** nothing paid; the label wording.

### 10. Move Speed reader out of the lab, into the reader's reading options

- **What:** Speed reader becomes a reading mode in the reader (next to Listen and the Aa settings), and leaves the lab
  list; its slot goes to the first graduated tool.
- **Why:** Its own card says it's "best for reviewing a passage you know"; it's a way of reading, not a way of
  studying, and it sits awkwardly beside Echoes and Word journeys. In the reader it would be one tap away from the
  passage you're on. The plan already pairs it against a slower "contemplative mode", which also belongs in the
  reader.
- **Size:** S-M.
- **Needs:** my brother's OK (it changes where a badge lives: "Swift reader").

### 11. SL 3 study sheets: wait

- **What:** Don't build exportable study sheets yet. Revisit after #5's counts.
- **Why:** Sheets are for people who already use several tools on one topic and want to keep the result. Today there's
  no evidence of anyone using even one tool regularly. My Study already saves verses, highlights, notes and article
  marks, and backs them up. Build the doors first; build the notebook when people are inside.
- **Size:** (saves an M.)

---

## What I'd do first

1. **Open the doors (#1, with #4 and #7 alongside):** index the lab, show it on phones, and make the landing's cards
   lead straight into real examples. Small, and everything else depends on people arriving.
2. **Deep links from the reader (#2):** Interlinear → Word journeys, verse menu → map and Echoes, Go deeper for every
   work. One day of work that puts the lab in front of every chapter reader, and tells us what the bigger drawer
   should hold.
3. **Release the six finished tools in January pairs (#3), and turn on lab counts (#5)** so February's decisions
   (SL 1 motifs, the drawer, paths) are based on use, not guesses.

## What I'd stop or cut

- **Stop building new private-lab pages for now.** There are 24 private pages and 6 gated tools; the public lab has 7.
  Building a 25th hidden page is the least valuable thing a helper can do this month. Finish, refine and release
  what's there.
- **Shorten the 2028 tail.** Two releases a month gets everything public by late 2027 instead of 2028+.
- **Park "My learning paths"** (languages, music, history, skills): it's a general to-do tracker, not a study tool for
  the texts, and it competes with Study paths for the same name. "Today" is good, but it belongs on Home or My Study,
  not in the lab.
- **The duplicate "What's inside" folds** on the landing: replace (#4) or delete.
- **Badges as the lab's main reward:** keep them, but quieter (the collapsible tracker at the bottom is fine); don't
  add more until people use the tools. My brother's own note (67b9b000) says serious readers value what they keep
  over badges.
- **SL 3 study sheets and the timeline/map sync, network view and filters:** after the counts, not during the lift.

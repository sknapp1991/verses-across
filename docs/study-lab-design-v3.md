# Study lab v3: GUI and navigation refresh (design)

Dec 24, 2026. From my brother's eight tickets reopened overnight: 2e7c22cb (landing), d8512f88 (Themes), fee6cfd5
(Letters as numbers), be41a263 (Word journeys), 8d67bf83 (Bible maps), 522af5d0 (Echoes), e9c34341 (Pop culture),
4b59c69a (Study paths); 2b39107e (Speed reader) is in the same round.

His words, across them: "very blocky", "boxy, clunky", "a lot of scrolling", "a lot of information up front", "want to
make it look more artistic/flowy", "can we also make better use of desktop screen space across all study lab items?",
"be creative".

This round: the design, the shared foundation, and the landing page. Each tool is rebuilt on top of the foundation
afterwards, one at a time, each with its own preview (order at the end).

## 1. What the audit found

Screenshots: `docs/study-lab-v3-shots/before/` (live site, Dec 24 morning). `-phone` = 390x844 first screen, `-desk` =
1440x900 first screen, `-phonetall` / `-desktall` = the page further down (capped at 3200 / 2600 px).

| Page | Page height, phone / desktop (px) | First screen shows | Main problems |
|---|---|---|---|
| Landing `/study-lab` | 4,841 / 3,270 | Title, a big hero card | 4 stacked bands of tall bordered cards; 3 of 4 groups below the fold on desktop; the measured trail pushes cards apart |
| Themes `/themes` | 9,592 / 5,548 | A disclaimer, then 2 columns of boxes | No lab top bar; 67 bordered boxes in one list; 736 px column on a 1440 screen |
| Letters `/aleph-alpha-alif` | 6,248 / 4,748 | 5-line intro, a disclaimer box, 7 chips, then a box with tabs | Tones (what he liked) are 4,000 px down; try words are in Hebrew/Greek/Arabic only; boxes in boxes |
| Word journeys | 1,120 / 900 | 4-line intro, tab pair, a bordered picker | Short but boxy; nothing happens until you pick; no picture of the journey up front |
| Bible maps `/time-and-place` | 1,828 / 1,726 | 4-line intro, 3 tabs, search, 7 more tabs, 2 selects, then the map | 3 rows of controls before the map; the map is 736 px wide on a 1440 screen |
| Echoes | 6,391 / 4,367 | Intro, tabs, filter box, then cards | 502 quotations as one list of tall cards; filters in a box |
| Pop culture | 28,415 / 23,863 | Intro, search, "Did you know?" carousel, 8 tab chips, 3 filter chips | 95 sayings in one scroll (his "a lot to scroll") |
| Study paths | 1,527 / 900 | Intro, path chips, the world map | No "start here"; path numbers unexplained; hover does nothing; the lesson box in the corner has no link to the map |
| Speed reader | 1,949 / 1,789 | Intro and controls | (his ticket says "refresh and user improvement"; no notes yet) |

The pattern under all of it:

1. **One narrow column.** Every tool is `max-w-3xl` (about 736 px). On a 1440 screen half the width is empty and
   everything goes down instead of across.
2. **Boxes in boxes.** Page > bordered panel > bordered tab group > bordered card > bordered chip. Every level draws
   a line, so the page reads as a grid of boxes.
3. **Everything up front.** A 3-5 line introduction, a disclaimer box, and two or three rows of controls come before
   the first thing you can do.
4. **No "start here".** Each tool has many doors and none is marked as the first.
5. **Long flat lists.** 95 sayings, 502 quotations and 67 themes are each one scroll, with no paging.
6. **Hover and tap say little.** Map pins, path numbers and cards mostly don't respond until clicked.

## 2. Shared principles

1. **One clear "Start here" per tool.** A step strip under the hero: 2-4 numbered steps, the first in the accent
   colour and doing something real (it opens an example, not an empty picker). The rest of the tool is still there.
2. **Progressive disclosure.** The hero says one line. The long introduction, the method notes and the "not proof"
   caveats move behind "About this tool" (still on the page, still read by search engines). Advanced controls go
   behind "More options". The first screen shows one task.
3. **Fewer bordered boxes.** Sections are told apart by space, a serif heading and a fading rule. Use borders only
   for things you type into or press. Cards are a picture plus words with no frame, and they lift on hover.
4. **Flowing sections.** Each tool reads top to bottom like a short guided walk: hero, start, then named sections
   with a sticky rail. Paths and threads link the parts visually: the cairn and path from Study paths, the thread
   from Word journeys, the ripples from Echoes.
5. **A visual hero.** Each tool's painting (public/lab-img/tools) fades in behind the title: a band above it on a
   phone, the right half on a computer.
6. **Use the width.** On a computer (1024 px and up), use two or three columns: a section rail (11rem) | the work |
   a side panel (22rem, from 1280 px) for the chosen item's details, a legend or the map. Maps and the main
   picture get the full width of their column, not 736 px.
7. **Many items: groups and pages.** Lists over about 12 items open grouped: "All" shows each group's first 3 with
   "See all 23 →", and one group shows 12 a page with numbered pages. Search filters inside the group.
8. **Hover and tap always answer.** Every pin, number and card shows something on hover or focus (a label, a
   highlight, a preview line). The same thing shows on tap on a phone, with no hover-only content.
9. **Phones stay simple (Simple mode).** One column in reading order. Nothing sticky but the top bar. The section
   rail becomes one sideways row of chips. Extras stay folded. Targets are 44 px.
10. **Safari 15.6.** No `:has()`, no `color-mix()`, no `Array.at`, no `structuredClone`, no regex lookbehind. Use
    plain gradients for fades. IntersectionObserver is optional.
11. **Deep links keep working.** Every current `?param` and `#hash` still opens the same thing, because LAB_TRY and
    test-lab-deep-links depend on them. New state (group, page) goes in new parameters (`?g=`, `?p=`).

## 3. Shared components (built this round)

| Component | File | What it does |
|---|---|---|
| `ToolShell` | `src/components/lab/tool-shell.tsx` | The whole tool page: LabTopBar, ToolHero, StartSteps, then the section rail, content and side panel as columns from 1024/1280 px (one column on a phone). Props: kicker, title, lede, painting, about, actions, steps, sections, aside. |
| `ToolHero` | same | The hero band: kicker, serif title, one-line lede, "About this tool" fold, actions (Ask AI). The painting fades in from the right (desktop) or above (phone). |
| `StartSteps` | same | "Start here": numbered steps joined by a soft line, the first in the accent colour. Each step is a link, an anchor (it focuses the section) or an action. |
| `SectionNav` | same | A sticky rail with a thread and dots on a computer (the section in view is lit, by IntersectionObserver when the browser has it). A chip row on a phone. |
| `FlowSection` | same | A section without a box: fading rule, kicker, heading, lede, content, and extras behind "Show more". It takes focus from its anchor. |
| `Reveal` | same | The "Show more" button (aria-expanded/controls). The content stays in the page. |
| `ItemBrowser` | `src/components/lab/item-browser.tsx` | Many items: a group rail (desktop) or chips (phone) with counts. "All" shows previews with "See all N". One group shows numbered pages (`Pager`). Search with a spoken count ("Showing 13–24 of 40 sayings"), and empty states with a next step. |
| `Pager` | same | ‹ 1 … 4 5 6 … 12 ›, at most 7 buttons, 44 px, current page marked. |
| list logic | `src/lib/lab-list.ts` | fold, filterItems, groupItems, groupCounts, pageOf, pageButtons, readListParams / writeListParams (`?g=`, `?p=`). Tested by `scripts/test-lab-list.mts`. |

The existing `LabTopBar`, `RAIL_ITEM`, `ProgressRing`, `CrossLink` and the trail colours (`--trail-*`) are reused.

## 4. The landing page (built this round)

```
DESKTOP 1440                                                    PHONE 390
+------------------------------------------------------------+  +----------------------+
| ⌂ Home  ← Previous     Articles | Study lab        🏆  🎨   |  | ⌂ Home ← Prev   🎨   |
+------------------------------------------------------------+  +----------------------+
| VERSES ACROSS              | [ painting of the hero tool  ] |  | VERSES ACROSS        |
| Study lab                  | [  fading into the page      ] |  | Study lab            |
| Deeper ways into...        | START HERE                     |  | Deeper ways into...  |
| (Articles: essays... →)    | Study paths                    |  | (Articles →)         |
|                            | Guided courses...              |  | [ hero painting    ] |
| FIND YOUR WAY              | (Begin →)  Read deeper         |  | START HERE           |
| Read deeper    Courses… 3  | Water across traditions →      |  | Study paths          |
| Maps and time  Where…   1  | Mercy: the first lesson →      |  | (Begin →)            |
| Words and...   Follow…  1  |--------------------------------|  | Water… →  Mercy… →   |
| Play and...    Letters… 2  | [img] TRY TODAY Word journeys →|  | [img] TRY TODAY …  → |
+------------------------------------------------------------+  | (Read deeper)(Maps)… |
| ⛰ Read deeper ~~~~~~~~~~~~~~~~~~~~~~~~ | ⛰ Maps and time ~~ |  | ⛰ Read deeper ~~~~~~ |
| [img]        [img]        [img]       | [img]              |  | [img] Study paths    |
| Study paths  Echoes       Pop culture | Time and place     |  |       two lines      |
| two lines    two lines    two lines   | two lines          |  |       Try an example▾|
| Try → Try →  Try → Try →  Try → ...   | Try → Try →        |  | [img] Echoes …       |
| ⛰ Words ~~~~~ | ⛰ Play and practise ~~~~~~~~~~ 🪔 | NEXT DOOR |  | [img] Pop culture …  |
| [img]         | [img]          [img]             | Themes →  |  | ⛰ Maps and time ~~~~ |
| Word journeys | Letters as nos | Speed reader    |           |  | …                    |
+------------------------------------------------------------+  | 🏅 All your badges ▾ |
| 🏅 All your lab badges ▾                                     |  +----------------------+
+------------------------------------------------------------+
```

- The top half is one screen: the name and one line, the Articles pill, and "Find your way" (the four groups with
  their notes, as jump links) on the left. The one main card is on the right: "Start here: Study paths" on a first
  visit, "Continue where you left off" after, with "Begin/Open" in the accent colour and the tool's two real
  examples. "Try today" sits under it.
- The seven tools sit on one 4-column grid: Read deeper (3) and Maps and time (1) on row one, Words (1) and Play (2)
  on row two, and Themes in the spare place. Each group's name has a cairn and a short stretch of the trail running
  on to the next group. It walks in once and draws at once with reduced motion. The last one ends at the lamp.
- Cards have no frame: painting, title, two lines, then the examples. On a phone each tool is a short row (a small
  painting beside the words) with "Try an example ▾", so the phone page is seven short rows, not seven tall cards.
- Unchanged: the badges button, badge rings and earned marks on paintings, the folded shelf, Continue from
  lab-last, LAB_TRY examples (still `<TryThis tool={tool} />`), the jump links that focus their section, and the
  server render.

Measured after: see section 8.

## 4b. The landing page, v4 (my brother's second review, hub 2e7c22cb, Dec 24)

His notes: no dead spaces; explain what the Study lab is; drop the Articles button; "Find your way" text ran into "..."
and a click should highlight where it lands; the Continue picture glitched on hover, "Open and Read deeper" were
redundant, and the three Pop culture saying links "jump rank or hierarchy"; "Try today" was awkward; the cairns and
path belong to Study paths, not the lab; link Library Across beside Verses Across; make "Next door: Themes" better;
"a bolder pop".

- **The look: lenses.** Each tool is a lens on the texts: a round window on its painting, ringed in its group's colour
  (Read deeper amber, Maps and time blue, Words violet, Play coral). The top's right side is the seven lenses as a
  constellation joined by fine lines (solid inside a group, dashed between groups), each named. Group heads have a
  small lens and a fine line in the group colour. No new art: every lens is an existing painting. The cairns, path
  and lamp stay on Study paths only (`.lab-walk` stays in globals.css for Word journeys).
- **The top:** "Study lab", then two plain sentences: what it is (seven tools: maps, original words, quotations,
  courses) and who it's for (anyone; no Hebrew or Greek needed; each tool has a Start here; progress kept in this
  browser). "Find your way" is four panels with their full notes (no ellipsis at any width). A click scrolls to the
  group, moves focus there and lights it (`.lab-flash`: a soft fill and fine line in the group colour, on at once,
  fading over ~1 s; instant with reduced motion). The main card sits under the constellation.
- **Continue / Start here:** one card, one link. Hover or keyboard focus dims the picture and shows "Open". The
  picture has its own clipped box (`.lab-clip`) and nothing scales inside it: the v3 hero scaled its painting past the
  fade under its words, which was the glitch.
- **No deep links:** the index links only to the seven tools, /themes, the top bar's places and the two sites. The
  LAB_TRY examples are off the index (kept in study-lab.ts as tested deep links).
- **Try today** is a small tag on that tool's painting in the grid (filled after hydration; nothing moves).
- **Next door: Themes** is headed like a group and has a cloud of nine real themes where a painting would be.
- **Footer:** Verses Across · Library Across.
- **Measured** (scripts/preview-lab-landing.mts, hydrated headless Edge): the two top columns end together at 1280
  and 1440 (from 1360px the words get 7/12 of the width); the grid's rows differ only by text length (20-40 px).
  Height: 1440 desktop 2,105 -> 1,806 px; 1280 desktop 2,041 -> 1,842; phone 2,911 -> 3,204 (+293: the explanation,
  the full notes, the phone's row of lenses and the main card's fixed height).
- **After Fable's review:** "Most tools begin with a Start here" (Speed reader has none); the number of tools comes from
  PUBLIC_LAB_PAGES; a second quick jump turns the first group's light off (unlightAll); the lit group lands below
  the tab bar (scroll-mt-28); phones get the seven lenses in a short sideways row, and the main card before Find your
  way; the main card keeps one height for every tool (15rem phone, 11.25rem from 640px; measured with
  `--cards`); tool pictures' shadows sit outside .lab-clip's mask; the group colours live only in GROUP_COLOUR (the
  CSS wash is tested against it). Shots: docs/study-lab-v3-shots/after/landing-v4-*.png. Checks: scripts/test-lab-landing.mts.

## 5. Per-tool redesign sketches (next rounds)

Each uses ToolShell. "Rail" = SectionNav, "Panel" = the side panel (from 1280 px; under the content below that).

### 5.1 Study paths (4b59c69a)

His notes: he loved the map and liked the heat-map zones, but was "very unclear where to start", the path numbers
made no sense, hovering did nothing, and the lesson box "lacked cohesion". He also wants shorter paths for now and
the in-path left side to match the map.

```
+--------------------------------------------------------------------------------+
| STUDY PATHS  Read across traditions, one lesson at a time      [painting fades] |
| START HERE  (1) Pick a path ── (2) Read lesson 1 ── (3) Answer one question     |
+---------------------------------------------------------+----------------------+
| [ WORLD MAP, full width of its column, heat zones on ]   | PANEL: the path you  |
|   hover a zone  -> it brightens, its path's pins light,  | hover/choose         |
|                    a label "Mercy · 8 lessons · starts   |  Mercy               |
|                    in Jerusalem" follows the pointer     |  8 lessons, 4 places |
|   pins numbered 1..8 = lesson order, joined by a dotted  |  ① Psalm 103 (Jer.)  |
|   line in that path's colour                             |  ② Quran 1 (Mecca)   |
|                                                          |  …                   |
| [Creation] [The Word] [Mercy] [Water]  <- path cards     |  (Start lesson 1 →)  |
|  each: colour swatch, lessons, "Start" / "Continue 3/8"  |                      |
+---------------------------------------------------------+----------------------+
```

- **Start here:** a first visit opens with no path chosen. The panel says "Pick a path to begin", and the four path
  cards (colour swatch, length, first place) sit under the map. Choosing one, by card, zone or pin, fills the panel
  with its lessons in order, numbered and placed.
- **Numbers mean lesson order,** shown as ①②③ on both the map pins and the panel list, joined by a dotted line in
  the path's colour. Hovering a number in the panel lights its pin, and hovering a pin lights its row (the
  trail-highlight pattern already in globals.css).
- **Zones:** keep the heat zones as each path's colour, faint until hovered or chosen, then brighter.
- **In a path:** the left trail rail uses the same map colours and the same numbered stones, and the lesson panel
  heading says "Lesson 3 of 8 · Mecca · Mercy" with a mini-map of where it sits.
- **Shorter paths:** about 8 lessons each for now (content work; the 20-lesson versions can come back as "Part 2").
- **Realistic per religion** (his first note): each tradition's readings pinned where that tradition began. This is
  already started on the new map; keep checking it in the panel list.

### 5.2 Letters as numbers (fee6cfd5)

His notes: too much up front; he liked "numbers as tones" but it got pushed down; he can't read Hebrew or Greek, so
give English for the try words and explain the letters; show that Hebrew and Arabic read right to left and Greek
left to right; asked what "count any verse" is ultimately for; loves the famous numbers.

```
+--------------------------------------------------------------------------------+
| LETTERS AS NUMBERS  Every letter is a number. Hear a verse as music. [painting]  |
| About this tool ▾ (history + "a traditional way of reading, not proof")          |
| START HERE (1) Hear Genesis 1:1 as tones ── (2) Count your name ── (3) Famous n |
+-------------+---------------------------------------------------+--------------+
| RAIL        | TONES (first, big): Genesis 1:1 beads + ▶ play      | PANEL        |
| Tones       |   tabs: Hebrew · Greek · Arabic    ← reads right-to- | Letter key   |
| Your name   |   left (an arrow on the strand for Heb/Arabic)       | א = 1 "alef" |
| Famous      | YOUR NAME: type English -> we spell it in Hebrew     |   (a)        |
| Verses      |   "David" → ד ו ד = 4+6+4 = 14 (with the sounds)     | ב = 2 "bet"  |
| Puzzles     |   Try: love (ahavah) · peace (shalom) · life (chai)  |   (b)        |
| Letter key  | FAMOUS NUMBERS: a gallery of tiles (26, 18, 666, 786,| … (the       |
|             |   888 …), each with its English meaning; one opens  | letter you   |
|             |   below as a story                                   | hover lights)|
|             | COUNT A VERSE (behind "What's this for?": compare    |              |
|             |   two verses' totals; find verses with the same sum) |              |
+-------------+---------------------------------------------------+--------------+
```

- Tones move to the top as the hero's first step, with one big play button.
- Every try word is shown as English first ("love · אהבה ahavah · 13"). Typing English letters is the default way in
  ("Spell it in English letters" becomes the first input mode, with the script shown as you type).
- A letter key in the side panel (each letter, its name, its sound, its value), lit when the letter is hovered
  anywhere on the page. That is "explain the letters".
- Reading direction: an arrow and a label on every strand and word ("Hebrew reads ← right to left").
- Count a verse: say what it is for in one line ("compare two verses, or find every verse with the same total"),
  and fold its controls until asked.
- Famous numbers become a tile gallery (3-4 across on a computer) with room for more numbers.

### 5.3 Word journeys (be41a263)

```
+--------------------------------------------------------------------------------+
| WORD JOURNEYS  Follow one word through the Bible            [thread painting]   |
| START HERE (1) Follow chesed (loyal love) ── (2) Pick your own word ── (3) Ideas |
+-------------+---------------------------------------------------+--------------+
| RAIL        | THE JOURNEY: a golden thread across the 66 books,   | PANEL: the   |
| The journey |   a bead per book sized by count (hover: "Psalms:   | word card    |
| Verses      |   127 times"; click: that book's verses)            | חֶסֶד chesed  |
| Pick a word | VERSES: paged list (ItemBrowser, grouped by book)   | loyal love   |
| Across      | PICK A WORD: groups as a rail, words as chips with   | KJV: mercy   |
| traditions  |   English first ("loyal love · chesed")             | (148), kind- |
|             | ACROSS TRADITIONS: one idea, five scriptures, side  | ness (40)…   |
|             |   by side in columns on a computer                  | letter value |
+-------------+---------------------------------------------------+--------------+
```

- It opens on a real word (chesed) instead of an empty picker. The picker is still one tap away.
- "Across traditions" uses the width: 3-5 columns side by side on a computer instead of stacked boxes.

### 5.4 Bible maps / Time and place (8d67bf83)

```
+--------------------------------------------------------------------------------+
| TIME AND PLACE  Where and when                         [map painting, short]    |
| START HERE (1) Paul's 2nd journey ── (2) Places in a chapter ── (3) A timeline  |
+--------------------------------------------------------------------------------+
| [Places | When written | When they lived]   🔍 Find a place…                    |
+-----------+-------------------------------------------------------+------------+
| MODES     |                                                       | PANEL      |
| By chapter|          MAP (full width of its column,               | Acts 27    |
| Journeys  |               ~70% of the screen height)               | 14 places  |
| Eras      |                                                       | Crete →    |
| Heat map  |   + − Fit (on the map)                                 |  "named in |
| How far   |                                                       |  27:7"     |
| Beyond    |                                                       | ▶ play     |
| Globe     |                                                       |  journey   |
+-----------+-------------------------------------------------------+------------+
```

- The seven mode tabs become a left rail (a chip row on a phone). Book and chapter move into the panel. The map
  gets the middle at full height.
- Hovering a place in the panel lights its pin, and the reverse (as in Study paths).

### 5.5 Echoes (522af5d0)

```
+--------------------------------------------------------------------------------+
| ECHOES  Where scriptures quote, echo and parallel one another   [ripples]      |
| START HERE (1) Isaiah 7:14 in Matthew ── (2) The flood across traditions ── (3) |
+-------------+---------------------------------------------------+--------------+
| BOOKS       | QUOTATIONS, paged (ItemBrowser grouped by NT book) | PANEL: the   |
| Matthew 61  |   each row one line: "Matthew 1:23 ← Isaiah 7:14   | chosen one,  |
| Mark 30     |   · Quotation"; hover shows the first line of both | both texts   |
| …           |   texts; click opens it in the panel               | side by side,|
| Filters ▾   | ACROSS TRADITIONS: story tiles (flood, golden rule) | the note,    |
| (quoted bk, |   as a gallery, grouped by kind                    | Ask AI       |
|  kind)      | MAPS (Advanced): full width                        |              |
+-------------+---------------------------------------------------+--------------+
```

- A master-detail layout: a compact list on the left, the pair of texts in the panel. This turns 4,367 px of tall
  cards into one screen. On a phone a row opens the pair under itself.

### 5.6 Pop culture Bible (e9c34341)

```
+--------------------------------------------------------------------------------+
| POP CULTURE BIBLE  Is it in the Bible?                 [projector painting]    |
| START HERE (1) "God helps those…" ── (2) Search a saying ── (3) Deep dives     |
| 🔍 Search sayings, films, songs or verses                                       |
+-------------+-----------------------------------------------------------------+
| KINDS       | ALL: each kind's first 3 cards, "See all 95 sayings →"          |
| All      259| SAYINGS (one kind): sub-groups by answer as chips               |
| Sayings   95|   [It's there 46] [Close 49]                                    |
| Did you…  28|   12 a page, 3 across: card = the saying, its answer badge,     |
| Beyond    26|   the verse in one line; hover: "Read Genesis 3:19 →"           |
| Films     22|   ‹ 1 2 3 4 5 6 7 8 ›                                           |
| …           | DEEP DIVES: a wide row of 8 posters                             |
+-------------+-----------------------------------------------------------------+
```

- This is ItemBrowser as it stands: "All" never shows 95 at once. The "Did you know?" carousel becomes one group.
  `?tab=` and `?q=` stay, plus `?g=`/`?p=`.

### 5.7 Themes (d8512f88)

```
+--------------------------------------------------------------------------------+
| THEMES  One theme, across traditions                        [painting]          |
| START HERE (1) Forgiveness ── (2) Browse by group ── (3) Themes in this chapter |
+-------------+-----------------------------------------------------------------+
| GROUPS      | LOVE AND MERCY  (8)                                             |
| Love and… 8 |  Forgiveness · Mercy and compassion · Love · Loving enemies…    |
| Right and 10|  as a flowing word cloud: size = how many traditions;          |
| Life and… 8 |  hover: the one-line description + "17 traditions · 81 passages"|
| …           | (ItemBrowser for the list view: a toggle "Cloud | List")       |
+-------------+-----------------------------------------------------------------+
| A theme page: the traditions as columns across the width (3-4 on a computer)   |
| instead of one long column; a rail of the traditions; "next theme in group →"  |
+--------------------------------------------------------------------------------+
```

- Themes gets the lab top bar and the ToolShell (today it has neither).

## 6. Themes: how to integrate them (his brainstorm question)

He asked: "should it be a stand alone button in home? a left nav bar icon? embedded within verses?"

| Option | What it means | For | Against |
|---|---|---|---|
| A. A button on Home | A Themes tile or button on the home page | Easy to find on a first visit | Home already has a Themes tile (home-page.tsx), and another button adds clutter to Simple mode |
| B. A left-nav icon | A Themes icon in the reader's sidebar rail | Always one tap away while reading | The rail is already full; an icon alone doesn't say why you'd go there |
| C. Embedded in verses | The verse menu shows "In themes: Forgiveness · Mercy"; a theme chip strip at the top of the chapter (today it's a line at the end) | Meets readers where they are: the theme is about the verse in front of you | Needs the per-verse theme data on the client (it is built per chapter on the server today) |
| D. A Study lab tool | Themes listed among the lab's tools | Fits "go deeper" | Themes are a reading feature as much as a study one; the public lab is kept to seven (test-lab-seven) |
| E. Themes as a way to walk | "Next theme in this group →" and "Read this theme as a study path" | Turns a list into a journey | Content work |

**My recommendation: C first, then B, with a "next door" link from the lab.**

1. **Embed in verses (C).** It's the most natural fit: themes are found from the verses, so show them at the verse.
   - A small "Themes" row in the verse menu (each theme a link, with "See this verse's theme passages side by side").
   - Move the chapter's "Appears in themes" from the end of the chapter to a chip strip under the chapter heading,
     folded on phones.
   - Simple mode: verse menu only.
2. **A sidebar entry (B),** as a labelled row under Study lab in the sidebar, not a bare icon. That makes it
   findable without adding to Home.
3. **Next door from the lab (built this round):** the landing's spare grid place is a quiet "Next door: Themes"
   card. Themes stays outside the seven, so the public list and its tests are unchanged.
4. The Themes page itself gets ToolShell and the cloud/list view (5.7). Option E later.

Skip A (Home already has it) and D (keeps the seven as they are; it can be revisited if he wants Themes in the lab).

## 7. Speed reader (2b39107e)

There are no notes from him yet. With ToolShell it would get: the hero; "Start here: (1) Psalm 23 at 250 wpm"; the
reading stage full width; speed, chunk size and font in the side panel; the chapter picker behind "Choose a
chapter". I'd ask him for one line on what bothered him before building it.

## 8. This round: what was built and measured

- `src/lib/lab-list.ts`, `src/components/lab/item-browser.tsx`, `src/components/lab/tool-shell.tsx` (section 3).
- The landing (section 4): `src/components/study-lab-landing.tsx`, plus `.lab-walk` in `src/app/globals.css`.
- Tests: `scripts/test-lab-list.mts` (new); `scripts/test-lab-trail.mts` landing checks updated to v3 (labTrail
  itself is no longer used by any page; its geometry tests stay until the v3 landing is accepted, then both go).
- After screenshots: `docs/study-lab-v3-shots/after/` (`landing-*` dark, `landing-light-*` light; same sizes as
  before). A full local `next build` went past 15.8 GB and was stopped (free RAM fell to 1 GB, and commit passed the
  HOUSE-RULES margin), so they come from `scripts/preview-lab-landing.mts`. That script renders the landing's
  server HTML with react-dom/server, compiles our Tailwind from the sources, and borrows the live site's head (fonts,
  palette). It shows the first-visit state from before hydration: "Try today" and the badge count fill in later.
- Measured: the landing went from 4,841 to 2,911 px on a phone (-40%) and from 3,270 to 2,105 px on a desktop
  (-36%). On a desktop the start card, "Find your way" and the first group's heading now fit on the first screen,
  and every tool fits within about two screens.

## 9. Build order for the tools (recommended)

1. **Pop culture** — the biggest win for the least risk. It is ItemBrowser almost as it stands (28,415 px on a phone
   becomes about 2,000), and his note is about exactly that.
2. **Study paths** — his clearest notes, and the map he loves. Start here, numbered lessons, hover linking and the
   panel, plus shorter paths (content).
3. **Letters as numbers** — tones first, English try words, the letter key, reading direction. Mostly reordering and
   folding, with the letter key as the new piece.
4. **Echoes** — the master-detail layout; it reuses ItemBrowser and the side panel.
5. **Themes** — the page on ToolShell, plus the verse-menu embed (recommendation C), which touches the reader, so
   it gets its own preview.
6. **Bible maps** — the mode rail and full-height map; a large component (1,231 lines), so it comes after the
   pattern is proven.
7. **Word journeys** — open on chesed, the thread picture, and columns across traditions.
8. **Speed reader** — after his one-line note.

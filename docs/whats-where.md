# What's where: Verses Across (and Library Across)

For the Simple/Advanced and layout session. Read from the code at `3b022fea4`. The app was not run or clicked through, so layout claims are from the code only.

**Short forms**
- S = Simple, A = Advanced, S+A = both.
- Phone / Computer: "computer" is the `desk` layout (at least 768px wide and 501px tall), so most tablets count. See `src/app/globals.css:1664`.
- VA = Verses Across, LA = Library Across.
- Phone on VA has **bottom tabs on by default** (`src/lib/settings.ts:302`). Unless noted, "phone" means tabs on.

## 0. How the mode is decided

| What | Where |
|---|---|
| First visit: phone = Simple, computer or tablet = Advanced | `src/lib/simple-home.ts:31`, `:41`; `src/lib/settings.ts:340`, `:372` |
| Old saves with no mode = Advanced | `src/lib/settings.ts:440` |
| Switching, one-time toast | `src/lib/mode.ts:86-105` |
| CSS hides `.adv-only` in S, `.simple-only` in A | `src/app/globals.css:1654`, `:1658` |
| Panels S hides: Progress, Interlinear, Study groups (unless in a group) | `src/lib/simple-home.ts:145-146`; `src/lib/mode.ts:64` |
| Phone More sheet tiles by mode | `src/lib/simple-home.ts:157`, `:173` |
| Settings sections by mode | `src/lib/my-scriptures.ts:298` |
| "Open on" unset: S opens Home, A resumes | `src/lib/simple-home.ts:54` |

**Ways to switch mode**

| Control | Direction | Where |
|---|---|---|
| Home "Mode" switch | both | `components/today-card.tsx:48` |
| Settings > Mode | both | `components/controls.tsx:1353` |
| Display options (computer top bar) | both | `components/top-bar.tsx:140` |
| Verse menu "Switch" box | S to A | `components/verse-menu.tsx:450-451`, `:242` |
| Version picker "Read several translations side by side" | S to A | `components/controls.tsx:1347` |
| Helper (Ask) proposes it | both | `lib/helper-actions.ts:167` |

(`components/` and `lib/` paths below are under `src/`.)

## 1. Pages

### Both sites
| Route | What it is |
|---|---|
| `/` | Home, or resumes the last chapter |
| `/read` | App Home (also tradition overview pages on VA) |
| `/read/[work]` | A work's own page |
| `/read/[work]/[book]` | A book's intro and chapter list |
| `/read/[work]/[book]/[chapter]` | The reader |
| `/themes`, `/themes/[id]` | Themes list and one theme (each site has its own set) |
| `/about` | About, terms, privacy |
| `/help` | Crisis lines and helplines |
| `/groups` | Find an open study group |
| `/whats-new` | Change log |
| `/coming-soon` | Planned features |

### LA only
| Route | What it is |
|---|---|
| `/books` | All books |

### VA only (LA gives not-found, or redirects to VA)
| Route | What it is |
|---|---|
| `/scriptures` | All scriptures |
| `/traditions` | "Start here: the world's traditions" |
| `/articles`, `/articles/[slug]` | Essays |
| `/bible-history` | How the Bible came to be |
| `/differences` | Why Bibles differ |
| `/hard-days` | Passages for grief, fear and so on |
| `/study-lab` | Index of the public tools |
| `/pop-culture-bible`, `/[id]` | Sayings and films from the Bible |
| `/time-and-place` | Maps and timeline |
| `/study-paths` | Guided courses |
| `/word-journeys` | Follow one word |
| `/aleph-alpha-alif` | Letters as numbers |
| `/echoes` | Quotations and shared stories |
| `/speed-reader` | One word at a time |
| `/play/who-said-it` | Guessing game |
| `/testers` | Android testers and chat |
| `/compare` | AI translation review (not indexed) |
| `/badge` | Opens a badge link from the team hub |
| `/ref`, `/ref/[slug]` | People and places entries (`REF_PUBLIC = false`, `lib/ref.ts:16`) |

### Founder-gated (VA)
- `/translation-lab`, `/learn-alphabets`, `/memorize`, `/slow-reading`, `/literary-shape`, `/commentary` (`lib/private-lab.ts:48`).
- `/lab-2bvjqjqxkt0k/...`: private lab index and about 25 pages (`lib/private-lab.ts:92`).

## 2. Ways in

### 2a. Top bar (`components/top-bar.tsx`)
| Item | Opens | Phone | Computer |
|---|---|---|---|
| Menu | Menu + library drawer | only with tabs off | only when the left list is folded away |
| Home / logo | `/read` | only with tabs off | S+A (logo) |
| Chapter title | Menu drawer | S+A | - |
| Search (`/` key) | Search panel | only with tabs off | S+A |
| My Study | My Study panel | - | **S only** (`:93`) |
| Articles | `/articles` | - | **S only**, VA (`:100`) |
| Guided reading | Guided panel | - | **S only** (`:111`) |
| Read together | Share link pop-up | - | S+A |
| Listen | Read aloud | S+A | S+A |
| Ask | Helper window (when available) | S+A | S+A |
| Versions | Version picker (count badge A only, `:267`) | - | S+A |
| Display options | see below | - | S+A |

**Display options (computer only, S+A):** Mode, Colours and light/dark, Zoom, Saved setups (A only, currently just "Reset to default", `controls.tsx:438-445`), Words of Jesus in red, Chapter swipe, Private mode, Offline downloads, Install, Tour, All settings.

### 2b. Phone bottom tabs (`components/bottom-tabs.tsx`, VA only)
| Tab | Opens | Mode |
|---|---|---|
| Read | Last chapter | S+A |
| Search | Search panel | S+A |
| My Study | My Study | S+A |
| Guided | Guided reading | S+A |
| More | **The menu drawer** (not the More sheet) | S+A |

### 2c. Menu: left list on computer, drawer on phone (`components/sidebar.tsx`)

**Shortcut rows** (`:951-1040`)
| Row | Phone | Computer |
|---|---|---|
| Home | S+A | S+A |
| My Study | S+A | S+A |
| Guided | S+A | S+A |
| Group(s) | S+A, only if in a group | S+A if in a group; A if not (`:980`) |
| Progress | - (use More sheet) | A (`:982`) |
| Articles (VA) | - | A (`:983`) |
| Study lab (VA) | - | A (`:984`) |
| Themes (VA) | - | A (`:985`) |
| Settings | S+A | S+A |
| More (opens More sheet) | S+A | - |

- "Shortcuts" fold button: computer, A only (`:996`). See observation 1.

**Below the rows**
| Item | Mode |
|---|---|
| Book search box ("John 3:16") | S+A |
| Verse of the day (VA, not on Home) | **S only** (`:491`) |
| Last read | S+A |
| "You are here" path | S+A |
| Expand all / Collapse all | A (`:523`) |
| Scriptures filter ("Showing ...") | S+A, VA |
| Tree: tradition > layer > shelf > book > chapters | S+A. S keeps one tradition open (`:225`) |
| "Show all scriptures" | S+A, when a choice is set |

**Footer links**
| Link | Mode |
|---|---|
| Have a group code? | S, not in a group |
| All scriptures / All books | S+A |
| Themes, What's new, About, Send feedback, Take the tour | S+A |
| Study lab (VA) | A (`:654`) |
| Sister site | S+A |

### 2d. Phone More sheet (`components/more-sheet.tsx`)
Opened by the menu's More row or a swipe up from the bottom edge.

| Item | S | A |
|---|---|---|
| Progress tile | - | yes |
| Guided reading tile | yes | yes |
| Study groups / "My group" tile | if in a group | yes |
| Ask the helper tile (when available) | - | yes |
| "Share" (S) / "Read together" (A) tile | yes | yes |
| Themes tile | yes | yes |
| Articles, Study lab tiles (VA) | yes | yes |
| Heading "Explore" over Articles, Study lab, Themes | yes (VA) | no |
| "Tap a verse": Highlight, Cross references | yes | yes |
| "Tap a verse": Words | - | yes |
| Settings row | yes | yes |
| Translations & languages row | yes | yes |

**"Aa" sheet (phone reader), same in S and A** (`:148-207`): text size, light/dark, colours, column/stacked, width (hidden in S with one version), font and spacing, alignment, reading levels, language colours, zoom, red letter, chapter swipe, Speed read this chapter, link to Settings.

**Versions sheet:** S = pick one; A = several with order (`controls.tsx:1274`).

### 2e. Home (`components/home-page.tsx`, `today-card.tsx`)
| Section / item | Mode | Notes |
|---|---|---|
| Mode switch + tour link | S+A | |
| One-time scriptures card or "You're in Simple mode" | S | `today-card.tsx:133` |
| Today: plan day card | S+A | if a plan is started |
| Today: verse of the day (VA) | S+A | |
| Today: Continue / Start reading, "or pick another" | S+A | |
| Today: Start here, "Help me set up" | S+A | new readers |
| Today: week dots | S | `today-card.tsx:304` |
| "My group" card | S, in a group | `home-page.tsx:443` |
| "Explore" tradition tiles (VA) | S+A | |
| "Your reading" (S) / "Your study" (A) | S+A | heading changes by mode |
| - What to read/study next, "Pick a reading plan" | S+A | |
| - Study groups tile | A | `:486` |
| - Suggestions | S+A | |
| "Go deeper": Articles, Study lab, Themes (VA) | S+A | |
| "More": All scriptures, Bible history, Why Bibles differ, sister card (LA: All books, Themes, sister) | S+A | |
| Social links (VA), About, Send feedback | S+A | |

Home has no tile for My Study, Search or Settings.

### 2f. Reader (`components/reader.tsx`)
| Control | Opens | Phone | Computer |
|---|---|---|---|
| Versions chip | Versions sheet | S+A | - (top bar) |
| Aa | Text settings | S+A sheet | - |
| Columns/stacked, Width, Text (Aa) | Text settings | - | S+A (Width hidden in S with one version, `controls.tsx:928`) |
| Tap a verse button | Highlight / Words / Cross refs | S+A (Words A only) | S+A (same) |
| Study Lab button | Drawer beside the text | - | S+A, VA, at least 1024px wide |
| Contents | Book page | S+A | S+A |
| Previous / next, floating arrows, swipe | Chapters | S+A | S+A |
| Breadcrumb | All scriptures | S+A | - |

**End of chapter (S+A):** Mark as studied (+ feedback), reflection prompt, similar books (LA), Themes in this chapter, "Go deeper" (articles, map), next in plan, prev/next, credits.

### 2g. Verse menu (`components/verse-menu.tsx`)
| Item | S | A |
|---|---|---|
| Highlight colours, Favorite, Study later, Note | yes | yes |
| Related verses / passages | yes | yes |
| Compare translations (tagged "Advanced"; shows up to 3 inline) | yes (`:373`) | - (columns instead) |
| Original words | tagged, asks to switch (`:386`) | opens Interlinear (`:402`) |
| Commentary | "What do commentators say?" | "Commentary" (`:432`) |
| Ask | one "Ask" button, only when the helper is available (`:435`) | question box, Ask the helper, open in other AI services (`:452-505`) |
| Copy, Share, Email, Picture, Read aloud | yes | yes |
| Send to my group | in a group | in a group |
| Report it, Themes in this chapter, On the map, Echoes | yes | yes |

### 2h. Settings (`components/settings-panel.tsx`)
| Section | Mode | Options |
|---|---|---|
| Reading | S+A | link to Translations; text size; colours and light/dark; font, line spacing etc.; Easier reading (A also letter and word spacing, `controls.tsx:1059`); red letter; chapter swipe; Bottom tabs (phone, VA); zoom; Show reading progress; Streak (Show/Quiet/Hidden); Rest days (0/1/2) |
| Layout & display | A | column/stacked; width; alignment; reading levels; language colours |
| Translations & languages | A | Reset to default; full version picker |
| Mode | S+A | Simple/Advanced; Open on (Home / Where I left off); A also: Keep one tradition open, Show all layers open (`:285-305`) |
| My scriptures (VA) | S+A | which traditions; which books your Bible has |
| Notifications (VA) | S+A | daily verse |
| Privacy | S+A | Private mode |
| Offline & install | A | install; downloads |
| About & help | S+A | tour, feedback, email, About, What's new, "Need to talk to someone?", helper prompts; S also install and downloads (`:327`) |

### 2i. Panels
- **My Study:** All, Saved (favorites), Study later, Highlights, Notes, Studied, Articles (VA), sync and backup.
- **Guided reading:** For you, Plans (and goals), Paths (VA), Themes (`lib/guided.ts:12`).
- **Progress (A):** streak, stats, link to plans, link to Study groups, badges, Study lab badges.
- **Search:** text, "go to" reference, themes, articles, books.

### 2j. Articles, Study lab, Themes pages
- Own slim top bar: Home, Previous page, Share, Colours. Articles add Aa and Listen (`components/article-top-bar.tsx`).
- VA: three tabs, Articles | Study lab | Themes, S+A (`components/section-tabs.tsx`).
- The top bar, bottom tabs and menu are the reader's; these pages do not show them.

### 2k. Other mode gates (inside pages)
| Gate | Effect in S | File:line |
|---|---|---|
| Time and place | two views, then "More views"; "Show every Bible place" and terrain hidden | `components/time-and-place.tsx:499`, `:568`, `:589`, `:885`, `:896` |
| Echoes | "The links, drawn" maps hidden | `components/echoes.tsx:1362`, `:1175` |
| Word journeys | gematria line hidden | `components/word-journeys.tsx:987` |
| Study paths lesson map | folded by default | `components/study-lesson-map.tsx:45` |
| Phone book overview | shorter | `app/globals.css:1646`; `components/book-overview.tsx:77-187` |
| Parallel columns | first only | `app/globals.css:1672`; `components/reader.tsx:1287-1444` |
| Authenticity notes for other columns | hidden | `components/authenticity-label.tsx:20`, `:32` |
| Group cards | no levels or scorecards | `components/groups-section.tsx:1084-1136` |
| Level and badge notes | not announced | `components/progress-panel.tsx:769` |
| Day-filled buzz | **S only** | `components/day-buzz.tsx:31` |
| Plan wording and pace choices | gentler, fewer | `components/plans-panel.tsx:159`; `components/book-plan-button.tsx:54`, `:182` |
| Streak default | Quiet | `lib/streak-view.ts:17` |
| Compare counting | not counted | `lib/activity.ts:285` |
| Helper chips, sources, advice | simpler | `components/ai-window.tsx:386`, `:449`; `lib/helper/server-tools.ts:383` |
| Verse of the day | starts minimized (in the menu) | `components/daily-verse.tsx:125`; `lib/simple-home.ts:89` |
| Commentary footer line, chapter reflection extra | hidden | `components/commentary-panel.tsx:280`; `components/chapter-reflection.tsx:102` |
| Tour | S: 3 cards, never opens by itself | `components/tour.tsx:219`, `:240` |

## 3. Feature to places

"Ph" = phone, "Co" = computer.

| Feature | Reach it from | S / A |
|---|---|---|
| Home | logo (Co), Home button or menu row, `/` | S+A |
| Search text | top bar (Co), bottom tab (Ph), `/` key | S+A |
| Find a book | menu search box, All scriptures, Search panel | S+A |
| My Study | menu row, bottom tab (Ph), top bar (Co S), helper, tour | S+A. **Co A: menu row is the only button** |
| Guided reading | menu row, bottom tab, top bar (Co S), More tile, Home next tile, plan card, Progress (A), helper | S+A |
| Study paths | Guided > Paths, Study lab, Home Go deeper > Study lab | S+A |
| Themes | menu row (Co A), menu footer, More tile, Home Go deeper, Guided > Themes, Search (2 links), section tabs, chapter end, verse menu, All scriptures | S+A |
| Articles | top bar (Co S), menu row (Co A), More tile, Home Go deeper, My Study > Articles, chapter end, Search, section tabs | S+A |
| Study lab | menu row (Co A), menu footer (A), More tile (Ph), Home Go deeper, section tabs | S+A, **Co S: no top bar, menu or footer link** |
| Progress | menu row (Co A), More tile (Ph A) | A |
| Study groups | menu row, More tile, Home tile (A) or card (S), Progress (A), verse menu "Send", helper | A; S only if in one |
| Join with a code | menu footer, Home group card | S |
| Open groups `/groups` | link inside the groups panel | A, or S already in a group |
| Ask the helper | top bar, verse menu, More tile (A), Settings help, Guided "Build my plan", Home "Help me set up", search no-results | S+A |
| Share this spot | top bar (Co), More tile (Ph), verse menu | S+A |
| Settings | menu row, More sheet, Display options, Aa sheet link, helper, tour | S+A |
| Mode | see section 0 | S+A |
| Versions | top bar (Co), chip (Ph), More row, Settings section (A), Settings > Reading link | S+A |
| Colours, light/dark | Display options, Settings > Reading, Aa sheet, article/lab/themes page bars, one-time card | S+A |
| Text size | Aa sheet, Co Aa menu, Settings > Reading, pinch | S+A |
| Zoom | Display options, Aa (both), Settings > Reading | S+A |
| Columns, width, align, levels, language colours | Aa sheet or Co toolbar; Settings > Layout (A) | **S+A in the reader, A only in Settings** |
| Red letter, chapter swipe | Display options, Aa sheet, Settings > Reading | S+A |
| Private mode | Display options, Settings > Privacy | S+A |
| Offline, Install | Display options, Settings (Offline in A, About in S), tour or install card | S+A |
| Tour | Home, menu footer, Display options, Settings | S+A |
| Feedback | Home footer, menu footer, chapter end, verse menu, Settings | S+A |
| Original words | verse menu (A), Study Lab drawer, Words tap mode (A) | A, **except the drawer also shows them in S** |
| Highlight mode, Cross references | Tap a verse button, More sheet | S+A |
| Speed reader | Aa sheet or menu, Study lab | S+A |
| Hard days | Guided > Paths, Suggestions "comfort" answer | S+A |
| What's new | menu footer, Settings help | S+A |
| All traditions page | All scriptures page, Articles landing | S+A |

## 4. Observations (nothing changed)

### Likely bugs or dead ends
1. **Folded shortcuts can get stuck.** Fold the grid in A on a computer, switch to S: the grid stays hidden (`sidebar.tsx:1001`) and the unfold button is A-only (`:996`). Home, My Study, Guided and Settings rows are gone from the menu until back in A. Top bar still has My Study, Guided and (via Display options) Settings. Read from code, not tried.
2. **Advanced tour points at buttons that moved.** "The trophy at the top" and "the calendar" (`tour.tsx:189`): Progress is not in the top bar, and Guided reading is there only in S. "My Study (the bookmark at the top)" (`tour.tsx:171`) is also S only.
3. **Simple tour on a phone:** "Home: the house at the top" (`tour.tsx:95`), but bottom tabs remove that button.
4. **Streak "Quiet" is S's default** and means "a count inside Progress and in groups", but S has no Progress (`lib/streak-view.ts:8-17`).

### No in-app way in (public pages)
- `/play/who-said-it`: no link found.
- `/compare`, `/testers`, `/badge`: no link found; look intended for outside links.
- `/ref`: only linked from itself (not public yet).
- Unused components: `progress-button.tsx`, `side-switch.tsx`; `ColoursButton` and `AlignButton` in `controls.tsx`. The top-bar comment still says the Scriptures|Library switch is at the top of the list (`top-bar.tsx:85`); only a footer link was found.

### Duplicates (3+ ways, or two controls for one setting)
- Themes: about 10 ways. Articles: about 8. Guided reading: about 8. Settings: 6. Mode: 6. Colours: 5+.
- Display options and Settings > Reading repeat colours, zoom, red letter and swipe; Display options also repeats Mode, Privacy, Offline, Install and Tour.
- Aa sheet / Aa menu repeats Settings > Reading and Layout.
- Study paths and Themes each live both as a Guided tab and as their own page.
- Phone has two "More" steps: the More tab opens the menu, which has a More row opening the More sheet.
- A verse menu shows "Ask the helper" twice (heading and button, `verse-menu.tsx:454`, `:473`).

### Hidden in Simple that a newcomer might want
- Progress and badges (week dots only).
- Study groups: no way to start one or browse open ones without already being in one. Only "Have a group code?".
- Open-in-ChatGPT/Claude links. If the helper is unavailable, S has no Ask at all.
- Study lab on a computer: only Home "Go deeper" (or tabs on an Articles/Themes page).
- Offline and install are tucked under About & help.

### Simple is not consistent
- Reader Aa shows columns, width, alignment, reading levels and language colours in S, while Settings hides that whole section.
- The Mode text says Advanced adds "Tap modes for highlighting and related verses" and "More layout options" (`controls.tsx:1377-1378`), but S already has Highlight, Cross references and most layout controls.
- Verse menu calls Original words "Advanced", but the S Study Lab drawer shows them (`study-drawer-body.tsx:164`).
- A computer's S top bar has **more** buttons than A (My Study, Articles, Guided), because A moved them to the left grid.

### Advanced-only clutter (candidates)
- Verse menu "Understand": question box, Ask the helper, three outside AI services and two explanatory lines.
- Computer menu: up to 10 shortcut rows, Expand/Collapse, filter, Last read and path before the book list.
- Settings > Translations & languages repeats the picker already on the top bar (computer) and the versions chip (phone).

### Same thing, different names
| Thing | Names seen |
|---|---|
| Guided reading | "Guided", "Guided reading", "Plans" (Bottom tabs hint, `settings-panel.tsx:213`), "Plan" button, "reading plans" |
| Groups | "Study groups", "Groups", "Group", "My group(s)" |
| Sharing | "Read together", "Share" |
| Versions | "Versions", "Translations & languages", "versions chip" |
| Original text | "Original words", "Interlinear", (and "Words" mode, a related but different tool) |
| Related verses | "Related verses", "Cross references", "Cross refs" |
| Commentary | "Commentary", "What do commentators say?" |
| Saved verses | "Favorite", "Saved (favorites)" |
| Lab | "Study lab" (site), "Study Lab" (reader drawer) |
| Articles + lab + themes | "Go deeper" (Home), "Explore" (More sheet) |
| "Explore" | tradition tiles (Home) vs Articles/lab/themes (More sheet) |
| "Go deeper" | Home section vs chapter-end line |
| "More" | bottom tab, menu row, More sheet, Home section |
| "Colours" | site looks vs language colours |
| Home reading block | "Your reading" (S) vs "Your study" (A) |

### Unsure
- How it looks at tablet and narrow-desktop widths, and with bottom tabs off.
- Whether Ask is available to every reader (depends on the helper being ready; Private mode turns it off).
- Controls inside individual Study lab tools were only checked for mode gates, not listed.
- The founder-gated pages' own contents were not mapped.

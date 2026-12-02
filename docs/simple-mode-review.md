# Simple mode review (Dec 1, 2026)

Inputs: a code read of Simple mode, today's popular reading and scripture apps (YouVersion, Quran.com, Dwell,
Hallow, Duolingo checked live; Kindle, Apple Books, Calm, Headspace, Sefaria from general knowledge), six points from a
mobile tester, and a separate product review (mostly SEO and focus). Reviewed by Fable (read-only).

## Simple mode today

- Advanced is the default (`src/lib/settings.ts:224`). The switch lives in Display options (computer) or More (phone);
  a first-time visitor is never offered Simple.
- Hidden in Simple: extra version columns, saved setups, interlinear, Words mode, Study lab, progress/levels/badges,
  groups, Read together, the Ask AI top button, the open-books tab bar, Expand/Collapse all, the Groups and Coming soon
  home tiles.
- Kept: one version, Search, My Study, Listen, Plans & Goals, Articles, Themes, theme, zoom, Privacy, Offline,
  Install, Tour, "Ask about this verse".
- Home (`home-page.tsx`): a title, about ten tiles and the sister-site card. No verse of the day on it.

Rough edges: the verse of the day only in the Library list (behind the menu on phones; `sidebar.tsx:310`); the Aa sheet
not trimmed for one version (`more-sheet.tsx:114-138`); Simple's tour talks about several versions and skips plans
(`tour.tsx`); joining a group switches the app to Advanced (`find-group.tsx:221`, `groups-section.tsx:231`); no
progress feedback in Simple; Advanced wording on home ("side by side", "What to study next"); the Tap-a-verse grid
leaves two tiles and says "Words"/"Cross references"; the verse menu has ~10 actions; the Favorite label is the same
both ways (`verse-menu.tsx:251`); the hidden-panels list is written twice (`mode.ts:38`, `ui-store.ts:69`).

## The mobile tester's six points

| # | Point | Now | Recommendation | Effort |
|---|---|---|---|---|
| 1 | Open on Home, collapsed | `/` redirects a returning reader to the last chapter (`src/app/page.tsx`) | Simple: always open on Home (Continue reading resumes). Advanced: a setting "Open on: Home / where I left off". | S |
| 2 | Date on the verse of the day | No date (`daily-verse.tsx`) | A short date ("Tue, Dec 1") on today's verse | S |
| 3 | My Study / More unclear as icons | Bare icons on phones (`top-bar.tsx`) | Labelled rows at the top of the Menu: My Study, Plans, Settings, then a "Books" header | S-M |
| 4 | A Settings page | One long More sheet, 7 open sections | One Settings screen from the Menu, sections closed; short in Simple | M |
| 5 | Auto-collapse other traditions | Opening one never closes another (`sidebar.tsx:196`) | Accordion top level in Simple; optional in Advanced | S |
| 6 | Too much tan | Cream, tan and one amber accent (`globals.css`) | Tradition colours on home tiles and list headers, a filled main button; check small grey text contrast | M |

## The product review's items

Done in code: per-verse links (#vNN, highlight on arrival); chapter descriptions and canonicals; BreadcrumbList and
Article structured data; Google/Bing verification; a sitemap covering every work; lang/dir on verse text; chapter
text in the server HTML; article references linking to the reader.

Still open: `/` serves an empty client redirect though it's the canonical and the sitemap's first entry (fixed together
with tester point 1 by rendering Home at `/`); theme passages load in the browser ("Loading the passages…",
`theme-view.tsx`). Product calls, not code: a "front door" promise, trimming Coming soon, success metrics. Not visible
from code: the sitemap submission status, the GitHub repo descriptions.

## Top 10 (revised)

1. Open on Home with a Today card (verse of the day with its date, Continue reading, today's plan), rendered at `/`.
2. Labelled Menu rows: My Study, Plans, Settings, then "Books".
3. A Settings screen, short in Simple (absorbs the Aa-sheet trim).
4. Accordion library list in Simple.
5. Trim home to about five tiles; fix the Advanced wording.
6. Offer Simple on a first visit; fix Simple's tour.
7. Slim the verse menu; tidy Tap a verse ("Similar verses").
8. A colour and contrast pass: tradition colours, a filled main button.
9. Gentle progress: "days read this week" dots, no levels, no "streak lost".
10. Stay in Simple after joining a group.

Later: a phone bottom bar, focus reading (bars hide on scroll), a first-run picker, "Listen to today's reading".

Don't copy: account walls, paywalls on reading or audio, guilt streaks and paid streak repair, nagging notifications,
ads and tracking.

## Questions for Skylar while trying it

1. When you open the app, do you want Home every time, or the chapter you left?
2. Should Simple be what new visitors get, or stay opt-in?
3. In the verse menu, which buttons would you never miss?
4. Do you want any progress shown in Simple (days read this week), or none?
5. Should someone in a family group be able to stay in Simple?

## Phase 1 built (Dec 1, not deployed)

Skylar's decisions: Simple for phones on a first visit; Home at "/" in Simple; gentle week dots; groups stay in Simple.

- **Device rule** (`src/lib/simple-home.ts` deviceMode; the pre-paint copy is `PHONE_RULE_JS` in `theme-script.ts`):
  with nothing saved on this device, a phone starts in Simple, a computer or tablet in Advanced. Phone =
  `(pointer: coarse)` AND the screen's shortest side < 600 CSS px (phones are ≤ 440; iPads ≥ 744; Android tablets
  ≥ 600; touch laptops report `pointer: fine`). The screen, not the window, so turning a phone or narrowing a window
  changes nothing. Saved settings with a mode keep it; saved settings without one (before Nov 28) stay Advanced.
  The default is saved with the first setting saved, and only the reader changes it after that. Library Across
  follows the same rule.
- **"/"**: the server renders a plain Home (title, one line, the main links); in the browser `root-home.tsx` shows
  the app's Home there, or goes on to the last chapter when "Open on" is "Where I left off" (unset = Simple: Home,
  Advanced: where I left off; in Mode settings). #sync= / #group= links go to the reader as before. A reader who'll be
  sent on never sees the plain Home (`html[data-resume]`, set before paint in layout.tsx).
- **Home**: Simple | Advanced switch, Simple's one-time note, the Today card (`today-card.tsx`), a "My group" card in
  Simple for readers in a group. Checks: `npx tsx scripts/test-simple-mode.mts`.

## Phase 2 built (Dec 1, not deployed)

Pure rules in `src/lib/my-scriptures.ts` (checked by `scripts/test-simple-mode.mts`).

- **Menu** (both modes): labelled rows at the top (Home, My Study, Plans, My group for members, Settings, More on
  phones), then a "Scriptures" header. Phone top bar: Menu, Home, Search, Listen, each with a short label; My Study
  and More moved into the menu. On a phone the menu opens at its rows and scrolls as one; a computer keeps the rows
  (two compact columns) above its list.
- **Settings** (`settings-panel.tsx`): a side panel like My Study (dock on a computer, sheet on a phone); sections
  closed at first. Simple: Reading, Mode, My scriptures, Privacy, About & help (with Install and Offline inside).
  Advanced adds Layout & display, Versions & languages, Offline & install. The More sheet keeps its tools and points
  to Settings; the reader's Aa and versions sheets stay.
- **My scriptures** (`my-scriptures.tsx`; setting `myScriptures`, synced): Home's one-time card in Simple for new
  readers, "Showing: … · Edit" in the menu, the picker in Settings, "Show all scriptures" at the end of a filtered
  list. Filters the menu (the tradition being read always shows), Explore, the verse of the day; themes and search put
  the chosen first. Hidden on Library Across.
- **Accordion**: Simple always; Advanced with "Keep one tradition open" (Settings, Mode).
- **Thumb**: 44px verse-of-the-day buttons on phones, safe areas in the menu and Settings, swipe left closes the menu
  (as before), a 10 ms buzz on Android when today's dot fills (Simple, once a day; `day-buzz.tsx`).
- **Tour** in Simple: three cards (Today / Tap a verse / Settings), only from the link.

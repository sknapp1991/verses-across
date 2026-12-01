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

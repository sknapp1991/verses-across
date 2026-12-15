# Verses Across design system

A short reference for anyone touching the look of the site. The source of truth is the code. This page says where
things live and the rules they follow.

## Colour

### Looks and modes

| Look | Light | Dark | Notes |
|---|---|---|---|
| Warm (first-visit default) | cream page, deep teal | warm near-black, bright teal | tradition tags are solid badges |
| Calm | off-white, indigo | blue-black, soft indigo | soft tradition tints |
| Classic | the original amber | the original amber | **frozen**: `:root` and `.dark` in globals.css, never regenerated; no tradition colours |
| Sepia | warm low-glare paper, brown ink (about 11:1) | dim brown page (not black), soft cream ink | for long reading |
| Night | (none) | true black `#000` page, `#d8d4cc` ink, no pure white anywhere | for OLED screens; **always dark** |
| Olive Umber (Dec 15, Wada No. 296) | ivory page `#faf7ea`, umber accent `#886348`, ink `#1e2c32` | umber-black page `#1a0c01`, cream ink `#f0ecd5`, clay accent `#d8a37b` | fixed hexes, see below |
| Seashell (Dec 15, Wada No. 176) | pale shell page `#fff4ec`, sea-blue accent `#3b7274`, ink `#1d2d2e` | `#1b0a03` page, `#efd9cc` ink, aqua accent `#78cdd0` | the eye-catching one; fixed hexes |

- **Settings row (Dec 15)**: six cards (`MAIN_PALETTES` in palette.ts): Warm (default), Calm, Sepia, Night, Olive Umber,
  Seashell. Classic stays fully working for readers who have it saved (it shows as a selected card under **Customize**)
  but is not on the row. Accent and Custom live under the one collapsed "Customize" link (open to start with when the
  reader has Custom, Classic or a non-Auto accent).
- Olive Umber and Seashell come from the Wada palette library (design file `Claude's Corner/palettes/CHOSEN-2026-12-15.md`).
  `fixedMode()` in scripts/build-palettes.mts takes the five given hexes per mode (paper, panel, ink, accent, glow) and
  derives the rest as for every look. One departure: where a given glow misses 3:1 on the panel (the "today" ring), it is
  stepped in lightness only, the least that passes (Olive Umber dark `#7a593a` to `#876546`, Seashell light `#aa828c` to `#a47c86`).
- The ten tradition hues were retuned on Dec 15 toward a Wada-like family: hue angles nudged earthy, chroma lowered about
  20%. Badges are figure work, so the hues stay far apart; every badge pair is still 4.5 or better. Classic is untouched.
- The setting is `uiPalette` (settings.ts, per device). A first visit gets Warm. Settings saved before palettes
  existed get Classic. A saved choice always wins (palette.ts `startPalette`).
- The pre-paint script (theme-script.ts) sets `html[data-palette]`, the `dark` class and `html[data-accent]` before
  the first paint. `usePaletteSync` (settings.ts) keeps them in step afterwards.
- Night forces dark. `paletteForcesDark`, `themeIsDark(theme, osDark, palette)` and the pre-paint script all apply
  this rule. While Night is on, the light/dark buttons are disabled and say "The Night look is always dark".

### Tokens

Components use only the semantic tokens, through Tailwind utilities (`bg-paper`, `text-muted`, `border-line`…):

| Token | Use | Minimum contrast |
|---|---|---|
| `paper` / `panel` / `raised` | page, cards and sheets, inputs and pills | |
| `ink` | body text | 4.5 on every surface; built to about 15:1 (Sepia 11, Sepia dark 9) |
| `muted` | secondary text | 4.5 (built to 7, Sepia 6) |
| `faint` | labels, hints | 4.5 (Classic's is under: kept on purpose) |
| `line` | borders, dividers | decorative |
| `accent` | buttons, links, the chosen state | 4.5 as text on every surface and on `accent-soft` |
| `accent-ink` | text on an accent button | 4.5 on `accent` |
| `accent-soft` | a chosen pill, highlights | `ink`, `accent` and `accent-text` all 4.5 on it |
| `accent-text` | small accent text (a step stronger than `accent`) | 4.5 (built to 5.6, dark 7) |
| `glow` / `glow-soft` | the "today" amber ring and its tint | 3 (UI) |
| `trad` / `trad-soft` | the traditions row above the book tabs | 4.5 |
| `heard` | the study group "heard" bar | 3 (UI) |
| `t-{hue}`, `-soft`, `-on` | tradition colours (wine, blue, green, orange, violet, magenta, ochre, sky, olive, slate) | 4.5 as text, on its tint, and `-on` on it |

The tradition hues come from palette.ts `TRADITIONS`. The `[data-trad]` mapping in globals.css must agree with it,
and the test checks that it does. Set `data-trad` on a row or tile, then use `bg-tc`, `text-tc`, `bg-tc-soft` and
`text-tc-on`. Colour is never the only signal: the two-letter tag and the name always show.

### How the scales are built

`scripts/build-palettes.mts` builds Warm, Calm, Sepia, Night and the six accents in OKLCH. Adobe Leonardo and Radix
Colors use the same method. The script writes the results as hex between the BEGIN/END markers in globals.css and into
`src/lib/palette-colors.ts`, because Safari 15.6 has no `oklch()`.

- Each colour is given a hue and a chroma, and the script solves for the lightness. On a light page it walks down from
  white and keeps the first (lightest) value that passes against every surface the colour sits on. On a dark page it
  walks up from black and keeps the first (dimmest) value that passes. Contrast targets are therefore met by
  construction, measured on the final rounded hex.
- The ten tradition hues share one lightness per look and mode (the strictest hue's), so no tradition looks heavier
  than another. Each hue's chroma is as close to the look's target as the sRGB gamut allows. Out-of-gamut colours lose
  chroma, never lightness, so the contrast holds.
- Text pairs aim at 4.6 (a hair over AA 4.5). On dark pages the accent aims at 6, because the dimmest colour that
  passes looks dull there.

To change a colour, edit the spec in build-palettes.mts (a hue, a chroma, a surface's L), never the hex. Then run:

```
npx tsx scripts/build-palettes.mts      # writes globals.css + palette-colors.ts
npx tsx scripts/check-contrast.mts      # every look x mode x accent (63 sets); --verbose lists all
npx tsx scripts/test-palette.mts        # rules, pre-paint script, Classic unchanged, output up to date
```

### Accent

`uiAccent` (per device): `auto` (the look's own accent, the default) or one of teal, indigo, wine, forest, amber and
slate. Each accent has one light set and one dark set of `accent`, `accent-ink`, `accent-soft` and `accent-text`. Each
set is solved against every look's surfaces, Classic's included, so any accent works on any look. The selector
`html[data-accent="x"][data-palette]` (and its `.dark` form) outranks the look blocks. The accent does not change
`glow`, `trad`, `heard` or the tradition hues. With Warm's amber `heard` bar, the Amber accent puts two ambers side by
side in study groups. That is acceptable, but keep it in mind.

### Custom

`uiPalette: "custom"` (per device) is the reader's own look, made in an editor (`custom-colours.tsx`). The reader picks
five colours per mode: Background (`paper`), Text (`ink`), Buttons & links (`accent`), Cards (`panel`) and Highlights
(`glow`). `src/lib/custom-palette.ts` derives every other token with the same OKLCH maths as the presets
(`src/lib/oklch.ts`, which `build-palettes.mts` also imports). The picks and the derived tokens are saved as
`customPalette` and `customTokens`. The pre-paint script copies the tokens onto `<html>` as inline custom properties,
which win over every CSS block. No Accent is applied over Custom. The editor checks the key pairs and offers
"Fix contrast", which moves a colour's lightness and keeps its hue. Saving is allowed after one warning.

## Type

- **UI:** Inter (`font-sans`).
- **Reading:** Source Serif 4 (`font-serif`, the Font setting's "Default"). The other choices are Literata (drawn for
  long screen reading; loaded with `preload: false`, so its file is fetched only when used), Georgia-style Serif, Sans
  and Mono. The reader's size, line spacing and contrast come from `--reader-size`, `--reader-leading` and the text
  settings. Hebrew, Greek and Arabic keep their own faces.
- **Scale in use:** `text-xs` (labels, hints), `text-sm` (most UI), `text-base`, `text-lg` (card titles, often
  `font-serif font-semibold`), `text-xl` to `text-3xl` (page headings only).
- **Section label:** `text-xs font-semibold uppercase tracking-wide text-faint`.

## Spacing, radii, elevation

- Spacing follows Tailwind's 4px steps. Common ones: `gap-2` inside rows, `gap-3` between groups, `p-3` or `p-4`
  inside cards, `space-y-1.5` between a label and its control.
- **Radii:** `rounded-md` for small inner buttons, `rounded-lg` for buttons, pills and inputs, `rounded-xl` for groups
  of pills (RadioPills) and menus, `rounded-2xl` for cards and sheets, `rounded-full` for dots, avatars and round icon
  buttons.
- **Elevation:** flat by default (a `border-line` border does the work). `shadow-sm` marks the chosen pill.
  `shadow-xl` is for floating cards (the news card, popovers) only.

## Components

- **Card:** `rounded-2xl border border-line bg-panel p-4` (`p-3` when dense). Use `bg-raised` only for something that
  sits on a panel.
- **Primary button:** `min-h-11 rounded-lg bg-accent px-4 text-sm font-medium text-accent-ink hover:opacity-90`
  (the most common form in the code; a few use `font-semibold`). Use one per view.
- **Secondary button:** `min-h-11 rounded-lg border border-line px-3 text-sm text-muted hover:text-ink`.
- **Icon button:** `h-11 w-11 rounded-lg` (or `rounded-full`), `text-muted hover:text-ink`, with an `aria-label`.
- **Choice of a few:** `RadioPills` (controls.tsx): one tab stop and arrow keys, with the chosen pill marked
  `bg-panel ring-1 ring-line shadow-sm`. Colours, Accent, Mode and Open on all use it.
- **Touch targets:** at least 44px (`h-11`, `min-h-11`, `min-w-11`) for anything tapped on a phone.
- **Focus:** `focus-visible:ring-2 focus-visible:ring-accent`. Never remove an outline without replacing it.

## Do / don't

- **Do** use the semantic tokens. **Don't** write raw hex or Tailwind palette colours (`text-amber-600`) in
  components: they won't follow the look, the mode or the accent.
- **Do** run the three scripts above after any colour change. **Don't** edit between the generated markers by hand.
- **Don't** touch Classic's `:root` / `.dark` blocks. The test compares them byte for byte with the version that
  shipped.
- **Do** keep colour optional: the tag and the name carry the meaning, and colour adds to it.
- **Don't** recolour scripture text. Tradition colours belong in navigation, not on the page being read.
- **Do** plan for Safari 15.6: no `oklch()`, no `color-mix()` without a fallback in new code, and container queries
  (`@container`, used by the Colours and Accent rows) only as an enhancement (older Safari shows the narrow layout).
- **Don't** add animation without a reduced-motion rule (globals.css already switches all of it off).

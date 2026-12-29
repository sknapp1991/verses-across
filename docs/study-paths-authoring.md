# Writing a study path

Each path is one file, `data/study-paths/<id>.json`. The paths' order on the map is `data/study-paths/index.json`
(a list of ids).

## Adding a path

1. Write `data/study-paths/<id>.json` (the format is below). The id uses lowercase letters, digits and hyphens, and it is
   the file name.
2. Add the id to `data/study-paths/index.json`, at the place on the map you want it.
3. Add one import line at the top of `src/lib/study-paths.ts`, and add the name to `PATH_FILES`:
   `import water from "../../data/study-paths/water.json";` then `{ creation, word, mercy, water }`.
4. Run `npm run check:paths` (also part of `npm run validate`). It must say `0 problems`.

## The format

```json
{
  "id": "water",
  "title": "Water across traditions",
  "blurb": "One or two sentences for the path's card and overview.",
  "weeks": [
    {
      "title": "Waters of the beginning",
      "group": "One question a study group could talk over this week.",
      "days": [
        {
          "title": "The spirit over the waters",
          "readings": [
            { "work": "tanakh", "book": "gen", "chapter": 1, "v": "1-10" },
            { "work": "quran", "book": "quran", "chapter": 21, "v": "30", "name": "Al-Anbiya" }
          ],
          "note": "A short, neutral note on why these readings sit together.",
          "question": "One reflection question for the reader."
        }
      ]
    }
  ]
}
```

- **Readings:**
  - `work`, `book` and `chapter` are the reader's own ids (the address `/read/<work>/<book>/<chapter>`).
  - `v` is optional: `"12"` or `"3-8"`. Without it, the whole chapter is shown, first 12 verses then "Show the whole
    chapter".
  - `label` is optional and replaces the title the catalog gives, e.g. `"Enuma Elish, Tablet 1"`.
  - `name` is optional and is added in brackets, e.g. a surah's name.
- **Hebrew Bible:** use `tanakh` (JPS 1917). Its verse numbers are the Jewish ones (Psalm 19:2 = KJV 19:1). For the New
  Testament and the deuterocanon, use `bible`.
  Exception: a path may use `bible` for Old Testament books when its notes rely on KJV quotes or Strong's taps
  (Words mode), which only the Bible has; its verse numbers are then the KJV's (e.g. `jonathan-and-david`).
- **`article`:** optional. A day can name one of our articles by its slug; it shows only once the article is
  published.
- **`length`:** optional, for a path that isn't four weeks of five days, e.g. `"length": { "weeks": 1, "days": 5 }`.
- **`flora`:** optional, the 3 to 6 plants drawn beside the trail, as ids from `data/study-paths/flora.json`, e.g.
  `"flora": ["olive", "reed", "wheat"]`. Without it, the path gets the default list from that file.

## Plants (`data/study-paths/flora.json`)

Each plant has a `name`, its `names` in the original languages, a `lesson` of 2 to 4 plain sentences on the plant in
the ancient world, 1 to 3 `refs` (written like readings, only texts we host), and `why`: one sentence for each path it
stands on (keyed by the path id), plus `"*"` for any other path. Keep the facts conservative and well established, and
say so when a plant's identity is debated. A new plant also needs a drawing in `src/components/trail-art.tsx` (`PLANTS`).
Until it has one, a plain sprig is drawn.

## The checklist (what `check-study-paths` enforces)

- The id is the file name, and it is listed once in `index.json` and imported once in `src/lib/study-paths.ts`.
- Only the fields above are used; a typo such as `"vv"` is reported.
- It has a title and a blurb, and 4 weeks of 5 days unless `length` says otherwise.
- Every week has a title and a group question.
- Every day has a title (no two the same in a path), a note, a question and at least one reading. A day doesn't have
  the same reading twice.
- Every reading resolves: the catalog has the work, book and chapter, and the verses exist in the text the day shows.
  It uses the same code as the day (`src/lib/passage-lines.ts`), so a reading that passes is one the day can show.
- An `article` is one of ours. One not yet published is listed as a note, not a problem.
- `flora` lists 3 to 6 plants that exist. Every plant has its fields, a lesson of 2 to 4 sentences, and references that
  resolve like readings; every `why` names a real path or `"*"`.
- There are no outside links anywhere (roadmap OL): texts and articles are ours.

## Writing it well (checked by people, not the script)

- Notes compare; they do not rank one tradition above another. They keep to what the texts say.
- Every quoted line is checked against the site's own text of that version.
- One week is about one thread, with five readings that talk to each other. The group question works for people from
  different traditions.

## Calm paths (Hard days)

`data/study-paths/hard-days.json` is a calm path: the page `/hard-days`, not a course. It is not in `index.json` and
not on the map, and it has no lessons, questions, marks, progress or badges. It is listed in `CALM_PATH_FILES` in
`src/lib/study-paths.ts` instead. Its shape is `sections` (one per feeling: `id`, `title`, `entries`), and each entry is
`readings` (the same passage in different works, e.g. Psalm 23 in the Tanakh and the Bible; the first one inside the
reader's chosen scriptures is shown) and one short neutral `line` on what the passage is (160 characters at most).
A reading may name a `version` to show first (the Guru Granth's English). `check-study-paths` checks every reading the
same way as a path's, and `scripts/test-hard-days.mts` checks the quotes in the lines and the tradition filter.

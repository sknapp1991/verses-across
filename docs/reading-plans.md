# Reading plans: the Bible in a year

The Plans list offers "The Bible in a year" as one row with two choices (Dec 29, US Eastern):

- **In Bible order** (`bible-365`, unchanged id and days): Genesis to Revelation, about 3 chapters a day.
- **M'Cheyne's calendar** (`mcheyne-365`): Robert Murray M'Cheyne's *Daily Bread* (Dundee, 1842; public domain),
  four readings a day (two "for the family", two "in secret"); the Old Testament once, the New Testament and the
  Psalms twice.

A chronological plan was considered and not added (below).

Code: `src/lib/plans.ts` (the plans, `planRows`, `catchUp`, `startPlan`, `pickUpPlan`), `src/lib/reading-plans.ts`
(M'Cheyne's days, repeated chapters, `pickUpStart`), `src/lib/book-plan-progress.ts` (`planDone`, `setPlanTick`),
`src/lib/study.ts` (`untickOnceSince`), `src/components/plans-panel.tsx`. Data: `data/reading-plans/mcheyne.json`.
Tests: `scripts/test-reading-plans.mts`.

## M'Cheyne's calendar: sources and how they agree

The table itself is public domain (M'Cheyne died in 1843). The day-by-day data was made from these:

| Source | What it is | Result |
|---|---|---|
| A. [willswire/mcheyne](https://github.com/willswire/mcheyne), `App/PlanConstants.swift` (Apache-2.0 code; the table is M'Cheyne's) | 365 days × 4 readings, with part-chapters written out (`Exodus 12:22-51`) | **Used** for the data file |
| B. [speric/mcheyne-api](https://github.com/speric/mcheyne-api), `plan.json` | 365 days, family/secret columns | Agrees with A on **all 365 days**, reading for reading, once notation is normalised (`12:22ff` = `12:22-51`; `Jeremiah 36 & 45` = `36,45`; "1 Thes" = 1 Thessalonians) |
| C. [khornberg/readingplans](https://github.com/khornberg/readingplans), `mcheyne.json` (says it was transformed from devkardia's plans) | 365 days × 4 | Differs from A and B on **163 days**; not used (see below) |
| D. Scan: Andrew Bonar, *Memoir and Remains of the Rev. Robert Murray M'Cheyne* (1878 printing), "Daily Bread" calendar, pp. 564–569 (page numbers as read from the scan; the scan's contents page OCR reads "660", worth a second look); archive.org item `memoirremainsofr00bona`, leaves 569–574 | A printing of the calendar from M'Cheyne's own *Memoir and Remains* | Sides with A and B everywhere checked (below) |

A and B may share an upstream transcription; we don't know that they are independent. That is why the scan (D) was
read too. The first printing of 1842 was not found online.

**What was read in the scan, by eye** (all six pages, two months each): the opening days of every month in every
column, and every cell where the transcriptions could differ: each part-chapter (Luke 1:1–38 / 1:39–80; Exodus 11–12:21
/ 12:22–51; Isaiah 8–9:7 / 9:8–10:4 / 10:5–34; Psalm 78:1–37 / 78:38–72, both times; Deuteronomy 27–28:19 / 28:20–68;
Psalm 119 in seven parts, both times; Joshua 5–6:5 / 6:6–27; Judges 10–11:11 / 11:12–40; 2 Chronicles 5–6:11 /
6:12–42; Zechariah 12–13:1 / 13:2–9), Jeremiah 36 and 45, 2 Kings 10 / 11–12, and where the secret column's second
pass turns to the Psalms (4 August) and to Luke (16 November). Not every one of the 1,460 cells was read by eye: the
plain "next chapter" cells were checked by A = B plus the tests below.

**Disagreements, and what we did:**

- **C (khornberg/devkardia) is a modified table.** It turns every part-chapter except Luke 1 and Psalm 119 into whole
  chapters (Exodus 11 / 12, Isaiah 8 / 9 / 10, Deuteronomy 27 / 28, Joshua 5 / 6, Judges 10 / 11, 2 Chronicles 5 / 6,
  Zechariah 12 / 13), splits Psalm 78 at 39/40 instead of 37/38, reads 2 Kings 10–11 / 12 instead of 10 / 11–12,
  Jeremiah 36 then 44–45 instead of 36 & 45, and in the secret column reads Luke and John before the Psalms instead of
  after them. The scan agrees with A and B on every one of these. C was not used.
- **Jeremiah "36–45".** The 1878 printing prints 8 August as "36–45" with a dash, but the next day is 37 and the column
  later goes 44 → 46, so it means chapters 36 and 45 (Jeremiah 45 is dated to the same year as chapter 36). A and B read
  it that way; so do we.
- **Verse numbers** of part-chapters follow the KJV (A's numbers; B's "ff" = to the end of the chapter, KJV verse
  counts). Our other Bibles use English versification too, so the split points fall in the same places.

**How it is stored and shown.** `data/reading-plans/mcheyne.json` keeps the four readings of each day in the printed
order, each as chapter pieces (`"exo 12:1-21"`, `"exo 12:22-end"`, `"gen 9"`). A reading opens a whole chapter, so a
part-chapter is shown as the chapter with its verses in the Plans list ("Exodus 12:1–21") and a note on the day ("Part
of a chapter today: Exodus 12:1–21."), which Today's card shows too. 38 pieces are part-chapters.

**Chapters that come up more than once.** Progress is the chapter's "studied" tick. In this plan John 3 comes up twice
and Psalm 119 fourteen times, so each time is numbered (`pass`), and a time counts as read when the chapter has been
ticked that many times since the plan began (the plan's `since`, midnight of the day it was started; ticks from before
don't count, as with "Read this book in N days"). Ticking a chapter for the plan adds a plan tick (`markForPlan`, no
extra XP); unticking takes back only the latest tick since the plan began (`untickOnceSince`). "Studied again" at the
end of a chapter counts too. The plan says so in one line under its order.

Known limit: ticking the second time of a chapter (from Today, on a later calendar day) before its first time is read
marks the first time read instead. In the Plans list it can't happen, since a day's readings are shown only once the
days before are done. Two more: unticking a chapter the plain way (in the reader, My Study, or another plan) removes the whole studied mark, so both of M'Cheyne's ticks for it go and the plan steps back; and a second reading can be ticked without the reader meaning it (a "Read this book in N days" plan ticking the same chapter, or the same reading ticked offline on two devices, which sync joins).

**Dates.** The printed calendar runs 1 January to 31 December (365 days, no 29 February). Here, as with every plan,
day 1 is the day you start; day N is M'Cheyne's Nth day.

## Starting any day and missed days

- **Day 1 is the day you start** (`startPlan`: `start` = now; days are calendar days in the reader's time zone,
  `local-day.ts dayIndex`), at any hour: starting at 9:30 PM, day 2 begins at midnight.
- **Missed days** were already gentle: the plan shows the first day not read; Advanced mode says "N days behind, no
  rush", Simple mode "N readings to catch up, whenever suits you". Unchanged.
- **New: "pick up where you left off".** When the reader is behind (not on "Read this book in N days" plans, which have
  their own pace chooser), the open plan shows: "Missed a few days? That's fine: read on from day N when you can, or
  *pick up where you left off* to make it today's reading." The link moves the plan's start so the first day not read
  is today (`pickUpPlan`): nothing read is lost, the plan ends that many days later, `since` is kept so a repeating
  plan's ticks still count. It syncs like any start.

## Chronological order: not added

There is no single authoritative chronological order of the Bible: dates for Job, many psalms, and several prophets are
disputed, and plans that call themselves chronological differ in where they put them and in how they interleave
Kings/Chronicles, the prophets and the Gospels. The well-known chronological plans (publishers' and apps') are
copyrighted arrangements, so we can't copy one, and building our own chapter-by-chapter order would be a set of our
own scholarly choices that needs its own review before it is offered as "chronological". Not done for this release.

A possible way later, if wanted: derive an order from an openly licensed dataset of event dates, such as Theographic
Bible Metadata (stated as CC BY-SA 4.0; licence to be confirmed before use), state the scheme in the blurb ("a common
chronological arrangement; scholars disagree on many dates"), list every placement we chose in this doc, and have it
reviewed.

## Where the Plans list is on a phone (Simple mode)

The bottom bar's **Guided** tab (calendar icon; `bottom-tabs.tsx`) opens Guided reading on "For you"; **Plans** is the
second tab there. "The Bible in a year" row is in "Start a reading plan" (or "More plans" once one is started).
On wide screens: the top bar's Guided button, the sidebar menu, and the More sheet.

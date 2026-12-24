# Study paths: more improvements (Dec 23 2026, for hub 4b59c69a)

My brother asked: "Also what other improvements for study paths?" This list comes after the real map went in (each
path's readings pinned where their traditions began, and a "Where these come from" map on every lesson that flies
from place to place). It is ranked by what helps the most people for the work it takes.

Size: S = an afternoon, M = a day or two, L = a week or more.

1. **A path for each tradition ("Start where you are")**: M to L
   Every path today reads across traditions. Many people come in with one tradition in mind (the user tests keep
   showing it). Add one short "home" path per tradition, 7 to 10 lessons, starting from its real starting point on the
   map: Jerusalem and Galilee, Mecca and Medina, Lumbini to Kushinagar, the Punjab, Qufu, Ise. Each ends with a
   "Read across" lesson that hands off to the cross-tradition paths. The map can then show a path as a walk around one
   region instead of a jump around the world. This is also the natural home for tradition-specific tutorials.

2. **Short paths (5 lessons) and a "what fits today" chooser**: M
   20 lessons is a big first step. Offer 5-lesson "trail walks" cut from the existing paths (no new writing, just a
   chosen subset with a new intro) and a chooser on the landing: "I have 5 minutes / a week / a month". Low cost, big
   drop in the number of people who never start.

3. **Resume from anywhere**: S
   Home, the reader and the Study lab already know a path is open. Add one "Continue Water: lesson 8" card to Home and
   to the reader's empty state, and a gentle "you were here" line on the landing map. Most of the parts exist
   (study-path-progress.ts); this is wiring.

4. **Map stories: the place behind each pin**: M
   The pins now say why a reading sits where it does. Next: a short "About this place" card for the starting points
   (Bodh Gaya, the Kaaba, the Harmandir Sahib, Reykholt...) with one public-domain photo, dates, and links into Time
   and place and the articles. It makes the map a door into the rest of the site instead of an end.

5. **Group mode for paths**: M
   Each part already ends with a study-group question. Add "Walk this with a group": a share link that opens the same
   path at the same lesson, a printable one-page handout per part (readings + note + question), and the leader's
   view of which lesson the group is on (local only, no accounts). Fits the existing Study groups.

6. **Listen to a lesson**: M
   The site has audio for many texts. A "Play this lesson" button that reads the lesson's passages back to back (with
   the note between them in the site's own narrator voice) turns a path into a walk or a commute
   companion. Needs a small playlist runner over existing audio; passages without audio are skipped with a line.

7. **Your answers, gathered**: S
   Answers to each lesson's question are already saved on the device. Add "My journal for this path": all your answers
   in order, printable and exportable as text, with the lesson titles. People who write want to see it all in one place.

8. **Paths you can make**: L
   Let a reader (or a group leader) build a path from verses they've saved: pick passages, write a note and a question,
   share it by link. The data shape already exists (a path is JSON). Needs an editor, validation and a share format
   that keeps private notes private.

9. **Time on the map**: M
   The map shows where; add when: a thin timeline under it (about 1500 BCE for the Rig Veda to 1858 for the Hidden
   Words, 1604 for the Adi Granth), with each lesson's readings as ticks. Moving between lessons slides along it as the
   map flies. Good for "which came first?" questions; dates must say "about" honestly.

10. **More places per reading, where the text has them**: S to M
    Some readings have a clear place inside the text (Sinai for Exodus 19, the Jordan for the baptism, Kurukshetra for
    the Gita, which is done). A second, smaller pin "where it is set", beside the main "where it comes from" pin, would
    add a lot for Bible and Quran readings. Reuse OpenBible's verse places (already in the Time and place data) for the
    Bible so nothing is guessed.

## Top 5, in one line each

1. A short home path per tradition, starting from its real starting point.
2. 5-lesson trail walks and a "what fits today" chooser.
3. "Continue your path" on Home and in the reader.
4. Place cards for the traditions' starting points.
5. Group mode: share a path at a lesson, printable handouts.

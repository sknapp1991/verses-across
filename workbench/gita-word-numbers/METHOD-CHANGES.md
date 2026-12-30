# Method changes after the freeze

The frozen files (README, FORMAT, passbar, SOURCES, plants/key.sha256; hashes in `freeze.sha256`) are not edited.
Anything changed after the freeze is written here, dated, with the reason. The pass bar itself was never changed.

1. **2026-12-30, after pass A and B were compared: DCS's broken letters fixed.** The DCS files write two letters in a
   broken encoding (U+FFB1 for ḷ: "kﾱp" = kḷp; U+FFDE for ṝ: "āp￞" = āpṝ). `scripts/gita-words/dcs.mts fixChars`
   now reads them as ḷ and ṝ. Agreement before the fix 90.2% (976 of 1,082), after 90.3% (977 of 1,082); both above
   the 85% bar.
2. **2026-12-30, before the rulings: negated words that DCS lists whole.** FORMAT.md says the negative prefix a-/an-
   is its own component and calls that DCS's convention. It is DCS's usual practice, but DCS also keeps many negated
   words whole as their own dictionary entries (avyaya, anitya, akīrti, acala, avyakta). Pass B split them all. The
   ruler keeps DCS's whole lemma where DCS has one (it is a real dictionary headword, with its own meaning), and
   splits only where DCS splits. This was counted as disagreement in the agreement figure above; the figure was not
   recomputed.
3. **2026-12-30: example place.** FORMAT.md's example word कृपयाऽऽविष्टमश्रुपूर्णाकुलेक्षणम् is at `1:4`, not `1:3`
   (the speaker line "सञ्जय उवाच" is two words). Pass B's prompt was given the right place before it ran.
4. **2026-12-30: freeze time.** `passbar.json` says "frozen 2026-12-30T20:20:00Z"; the hashes in `freeze.sha256` were
   taken at 20:16:39Z, before any tagging. The 20:20 in the file was written as a round figure ahead of time.
5. **2026-12-30, after the Fable review: gloss fixes go by id.** Round f's gloss fixes were first applied to every
   entry with the same spelling, so a fix meant for yat "strive" (60:0) also changed yat "as often / that" (6:4,
   VA-SAN0078). A fix now changes only the id of the member with that spelling at the ruled place. Round f changed
   18 entries (17 rulings plus anuvidhā), not 19. `scripts/test-gita-words.mts` checks that two entries sharing a
   spelling keep their own meanings.
6. **2026-12-30, after the Fable review: wording of the licence, the sample, and two frozen files.**
   - The card had called our ids "free to reuse, CC0". It now says: ids and links free to reuse with credit; lemmas
     and meanings from DCS, CC BY 4.0 (both linked). Nothing derived from DCS is offered as CC0.
   - The README said the 30 words were checked "by hand-reading"; it was an AI reader (Claude) looking at page images.
   - SOURCES.md now says the DCS readme does not name its dictionary source and that DCS's meanings are largely
     Monier-Williams's wording, which makes the sample partly circular.
   - README.md and SOURCES.md were edited for this after the freeze; their frozen copies are in `freeze/` and still
     match `freeze.sha256`.
7. **2026-12-30, after the Fable review: round h, a short-meaning pass over every entry.** The full check had flagged
   18 misleading short meanings; the review found more of the same kind (DCS's first senses). Round h: a fresh
   proposer (Claude Opus) read all 470 entries in use against their places in chapter 2 and proposed new short
   meanings and dropped non-English or garbled longer-meaning items; a fresh ruler (Claude Opus) ruled every change.
   Every rewritten short meaning is marked `"src": "DCSVA"` (lemma and longer meaning from DCS, short meaning written by
   AI) and the card says so. Files: `rounds/h-gloss-pass/`. The longer meanings also lose DCS's markers ("[ibc.]",
   "(a)", "(p)") and "[alchemy]" items, and a wider German filter is used.
8. **2026-12-30: source types, recorded.** Entries carry `"src"`: `"DCS"` (lemma, short and longer meaning from DCS),
   `"DCSVA"` (lemma and longer meaning from DCS, short meaning written by AI after a ruling) or `"VA"` (short meaning
   written by AI because DCS has no English meaning; such an entry may still name its DCS lemma id, as VA-SAN0445
   anu does: the id is DCS's, the meaning ours). VA-SAN0445 is no longer used by any word (round f moved anu into
   anuvidhā) and is kept, since ids are never reused.
9. **2026-12-30: round i, a second sample, only of AI-written short meanings, with a stricter rule.** 30 entries drawn
   (seed and draw recorded in `rounds/i-mw-sample-2/draw.json` before judging) from the 220 short meanings written by
   AI; a meaning counts as right only if Monier-Williams gives that sense AND it is the sense the Gita uses (the first
   sample accepted any MW sense). Same ceiling: at most 2 wrong. Result: 4 wrong, FAIL.
10. **2026-12-30: not wired until ready.** The site shows the Gita's numbers only when `RESULTS.json` says
    `readyToShip: true`. `src/lib/strongs.ts BETA_LINKED` no longer lists the Gita, and `scripts/test-gita-words.mts`
    fails if that list and the flag disagree. So the code and the workbench can be committed before the data passes.
11. **2026-12-30: round j, a full re-check of the AI-written meanings against the scan.** First the 4 round-i misses
    are fixed from the MW wording the round-i reader quoted (`rounds/j-ai-gloss-recheck/j0-fixes-from-round-i.tsv`).
    Then three fresh readers (Claude Opus) check every one of the 220 AI-written meanings on the 1899 page images
    under the strict rule, and propose MW-supported wording (or "MW has no entry", justified) where one fails. A
    fresh ruler (Claude Opus) rules every change from the quoted MW words; it does not open the scans itself.
12. **2026-12-30: round k, a third sample.** A new seed, recorded with the draw in `rounds/k-mw-sample-3/draw.json`
    before judging; 30 AI-written meanings not drawn in round i; the strict rule; at most 2 wrong. If it passes,
    `readyToShip` becomes true and the Gita is listed in `BETA_LINKED` again; if it fails, neither changes.

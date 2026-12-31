# Problems log

| # | Found | By | What | What we did |
|---|---|---|---|---|
| 1 | 2026-12-31 | the scan reader (its own report) | For 13 of its 30 yes answers the early page images dropped out of its view during the run; it kept short notes only and did not recheck them. | Kept as answered (the bar counts answers as given; all 6 plants were caught). Closed by round c (`rounds/c-kangxi-recheck/`, METHOD-CHANGES 1): a fresh reader confirmed all 13 with full notes, and caught 3 of 3 controls. |
| 2 | 2026-12-31 | step 0 | Our import joined the heading of the second part (老子下篇德經（三十八章~八十一章）) to the end of chapter 37. | Skipped (14 characters, allowed reason "heading"); logged in `docs/errata/ttc-zh.md`; text unchanged. Fixing the importer changes the text hash, so the record must then be rebuilt. |
| 3 | 2026-12-31 | step 0 | Chapter 30 has 其事好遠 where the editions read 其事好還: likely a typing error in Gutenberg #24039. | Logged in `docs/errata/ttc-zh.md` (medium, no printed edition checked). Numbered as it stands. |
| 4 | 2026-12-31 | build | 繟 (ch. 73) has no kDefinition in Unihan 18.0.0. | The card shows no meaning and says Unihan gives none. No AI meaning written. |
| 5 | 2026-12-31 | build | Unihan's kMandarin for 為 is wèi, while its commonest use in the text is wéi ("do, act"). | The card lists all of Unihan's readings (wèi, wéi), as FORMAT.md says; the fit check found the reading among those shown at every sampled place. |
| 6 | 2026-12-31 | the fit reader | 則 used as "then" (ch. 3) gets only "rule, law, regulation; grade" from Unihan; 12 places were only a partial fit. | Within the bar. A later round could add short context senses for grammar words, under its own frozen bar (passbar.json aiSenses). |
| 7 | 2026-12-31 | the scan reader | 3 of 8 reported positions differ from Unihan's by 1-2 on dense pages (根 7 vs 6, 繟 15 vs 13, 恐 8 vs 7). | No bar on positions (frozen); reported in RESULTS.md. Read as counting error, unproven. |
| 8 | 2026-12-31 | this helper | passbar.json's "frozen" time was first written as a guess later than the hash time; fixed (to 01:55Z) and the freeze re-run at 01:55:42Z, before any tags were built or checks run. The plants key was drawn once (01:55:30Z) and not redrawn. | Noted here. |

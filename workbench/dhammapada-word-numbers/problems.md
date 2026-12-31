# Problems log

What went wrong or needs a decision, who found it, and what we did. Newest last.

1. **2026-12-31, step 0 (this helper): Sujato's request about AI.** The plan named Bhikkhu Sujato's CC0 English as a
   witness. His licence record asks that his translation not be used "in AI training datasets, for the development of
   any AI model or algorithm, or in any AI-derived technologies" (SOURCES.md). CC0 makes that a request, not a
   condition, but we chose to honour it: no helper was shown his English. **For the owner:** confirm or reverse this
   choice; and note that the same request may bear on other AI features that already read the `sujato` version (not
   checked here).
2. **2026-12-31, freeze (this helper): examples in FORMAT.md.** A few words of the text are used as examples in
   FORMAT.md and the tagging prompt (`manopubbaṅgamā`, `dukkhamanveti`, `cakkaṁva`, `sammantīdha`, `tesūpasammati`,
   `Maṭṭhakuṇḍalīvatthu`, `Tissattheravatthu`, `asubha`/`anicca` as lemma examples). Both passes read them, so those
   few places agree by construction. Left as is (under 0.2% of the words); disclosed here.
3. **2026-12-31, round e (this helper's script): `joins-kept.tsv` read as joins.** The script read every file starting
   `joins` in the folder, so the "kept apart" list was read as joins and `finalize` crashed. Fixed in the script (only
   rows with `from` and `to`); no data changed.
4. **2026-12-31, round h (the check ruler): ids that held two words.** `idKey` dropped a final ṁ (from the frozen
   `lemmaKey`), so `evaṁ` "thus" shared `eva`'s id and `aha` "day" (`ekāhaṁ`) shared `ahaṁ` "I"'s; and four entries
   held two words spelled alike (`sa` own / with, `vata` particle / vow, `sata` hundred / mindful, `gaha` house /
   seizer). Fixed by METHOD-CHANGES 2 and 4 and round i's retags (`rounds/i-homographs/retag.tsv`).
5. **2026-12-31, after round i (this helper's script): a stale here meaning hid a good one.** The per-place meanings
   are read in round order; a round h fix written for `sa` at six places was read after the fill-in round's meaning
   for `sa#2`, hid it, and left the places looking empty. The script now keeps, per place, the latest meaning whose
   lemma is the place's lemma now. No meaning was rewritten.
6. **2026-12-31, the full check: plant places.** Findings at a plant's place are left out of the candidates for
   rulings; one of them (23:326:13) named a real problem as well, and was added by hand (METHOD-CHANGES 3).
7. **2026-12-31, build (this helper): one word, one id, two meanings.** The site's per-place file keys a meaning by
   tag (word) and id, so when one printed word holds the same id twice with two different here meanings, the card can
   show only one: 3:34:3 `okamokata` (oka "water" / oka "home"), 6:83:6 (kāma "sensual pleasure" / "desire"),
   24:357:2 (dosa "hatred" / "fault, blemish"). The record (`current/here.tsv`) keeps both; the card shows the last.
   Left as is; a format change for the site is a later job.
8. **2026-12-31, repair sample 1 reader (outside its scored item): 9:127:0 `Tayojanavatthu`.** The reader suggested
   ti + yojana ("league"); that note was wrong. Round r4 (a fresh checker, on the PED images) confirmed the tags
   ti (`tayo`) + jana + vatthu: the PED's Jana (b) cites the phrase "tayo janā" (p. 111, n312), and ti + yojana would
   be written `Tiyojana-`. No change. (This entry first repeated the reader's wrong suggestion; corrected in round r.)
   The same reader noted that the PED files Dh 100 `seyyo` under "good, well-being"; at 8:102 ("better") it was
   judged ok.
9. **2026-12-31, repair q1: unseen entries.** Two first reviewers marked 64 entries "not seen" (they ran out of pages
   in part I `abh-` and part IV `du-`); a twelfth reviewer saw all 64 (METHOD-CHANGES 7).
10. **2026-12-31, repair q2: the re-checkers nearly always agreed** (1,560 yes, 30 fix, 3 no of 1,593). That may be
    because the reviewers worked on the same page images with a clear rule, or because the re-checkers were lenient;
    the new samples (60 items, 0 wrong) are the stronger evidence.
11. **2026-12-31, Fable's NO-GO on round q.** Four of the seven failed-sample items were still wrong in the data
    (`ca` 15:207, `opunāti` 18:252, `gutta` 19:257, `saṁvegin` 10:144): the repair samples left those words out of
    their pools, so they could not show it, and RESULTS.md's summary did not say so. Fixed in round r1 and confirmed,
    with the other three, by a fresh checker (r4: 8/8 ok, including T1 above).
12. **2026-12-31, round r1: requested rewordings rejected on the PED.** `nippāpa` "free from evil", `thera` "elder" and
    `pasanna` at Dh 2 "pleased" were proposed; the strict re-checker ruled all three `no` (the PED prints "free from
    sin", "senior", and puts Dh 2 under "pleased ... believing, trusting"), so the old meanings stay.
13. **2026-12-31, common-word sample (round r): 2 wrong at the bar, left as they are.** 20:284:1 `hi` shows "indeed";
    the reader takes it as "for" (it gives the reason for v.283's command; PED Part VIII p.190, leaf n783), and calls
    it a judgment call. 10:130:9 `karoti` (`attānaṁ upamaṁ katvā`) shows "to do"; the PED's sense 8 "to use as (with
    two acc.)" fits (Part II p.26, leaf n225). Not changed after the sample, so the frozen hashes still match what was
    sampled; a later round may fix both (with disclosure).
14. **2026-12-31, round s: known to stay.** The common-word sample's two misses ship as sampled (`hi` 20:284:1;
    `karoti` 10:130:9 "to do", where 10:129:8, the same phrase, now shows "to use as"). The re-checker notes that a
    stricter reading of several two-accusative `karoti` places would be "to turn into" (PED sense 7, e.g. 8:105
    `jitaṁ apajitaṁ kayirā`); we show "to make" (sense 2). "To use as", "to build" and "to place" are here meanings
    outside the short meaning "to do; to make".

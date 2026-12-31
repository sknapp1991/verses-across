# Method changes after the freeze

Every change to the method after `freeze.sha256` was taken, dated, with why. The frozen files are never edited in
place; a frozen file changed after the freeze keeps its frozen copy in `freeze/`.

1. **2026-12-31, after reading the disagreements of packets 1-2 of the two passes (before `compare` was run on the
   whole book; the barred figure is not affected).** FORMAT.md does not say how to write in-stem adjectives
   (`medhāvin` or `medhāvī`, `kārin` or `kārī`), nor whether `mattaññu` / `mattaññū` is one word. Pass A wrote -in,
   pass B -ī. The frozen `lemmaKey` (which the agreement bar judges) is **not** changed, so these count as
   disagreements in the barred figure. Only `idKey` (which decides ids) now reads a final -in as -ī and a final -ū as
   -u, so the two spellings of one word get one id; the shown spelling is the most common one. The rulers are told:
   in-stems are written -in, as the standard dictionaries list them.
- also: the ruler gets only words whose ids would differ (idKey), so a word that differs only in an -in/-ī spelling is not sent.
2. **2026-12-31, after the full check was scored (before any homograph ruling or sample).** Two different words can
   be spelled alike with one part of speech (`gaha` "house" and `gaha` "seizing, holder" in `aṅkusaggaha`); `idKey`
   gave them one id. A lemma may now carry a homograph mark, `gaha#2`, which `idKey` keeps (its own id) and the site
   does not show (`shownLemma`). Used only where a ruling (rounds h or i) says the two are different words.
3. **2026-12-31, the full check's candidates.** `score` leaves out every finding at a plant's place. One such finding
   (23:326:13) also named a real problem that the plant (a dropped component) had not made: `gaha` there was shown
   as "house". It was added as `rounds/h-check-rulings/candidates-2.tsv` and ruled like the others. The plant still
   counts as caught either way.
4. **2026-12-31, after the full check's rulings (before round i and the samples).** The check rulings showed that
   `idKey`, by dropping a final ṁ as the frozen `lemmaKey` does, gave one id to different words: `evaṁ` "thus" and
   `eva` "only", `ahaṁ` "I" and `aha` "day" (in `ekāhaṁ`). `idKey` now keeps a final ṁ (the barred agreement figure,
   which uses `lemmaKey`, is unchanged). Lemmas that are one word written with and without the final ṁ by different
   helpers now show up as look-alike groups in round i, which joins them.
5. **2026-12-31, round i input.** Besides the frozen A (look-alike) and B (same meaning) groups, round i's packet has
   C groups: single entries the round h rulings said hold two words (`sa` own / with, `vata` particle / vow, `sata`
   hundred / mindful, `gaha` house / seizer). The list (`rounds/i-homographs/split-candidates.tsv`) was written by the
   coordinator from those rulings' reasons; the round i helper rules each place.
6. **2026-12-31, after the first samples FAILED (disclosed): repair round q.** As `passbar.json` "afterAFail" allows:
   every AI-written meaning re-read part by part on the PED scans, cut to one short sense by default, per-place senses
   and lemma forms fixed where they fight the PED, every change re-checked by a fresh helper, the data hashed, then two
   NEW samples with new seeds that leave out every word of the failed samples. Plan, seeds and exclusions:
   `rounds/q-repair/ROUND.md` (hashed in `ROUND.sha256` before any repair work). The bar is unchanged; the failed
   result stays in the record.
7. **2026-12-31, during repair round q (before its freeze and draws).** What the repair did beyond `ROUND.md`'s plan,
   all disclosed here:
   - 64 entries the first reviewers did not manage to see on a page image (mostly part I `abh-` and part IV `du-`) went
     to a twelfth reviewer (`packet-12.txt`, built from the `not seen` lines), who saw all of them.
   - Change numbers are stable labels (`g3.12`, `h5.4`, `r8.1`, `j2.2`: kind, packet, row), one `changes-P.tsv` per
     packet; each packet re-checked by a fresh helper (`recheck-P.tsv`): 1,593 changes, 1,560 yes, 30 fix (the
     re-checker's value used), 3 no (not applied), 0 not ruled.
   - One retag merged two components into one word (25:367:2 `nāma` + `rūpa` -> `nāmarūpa`, the PED's headword,
     re-checked yes). A retag can only rename one component, so this one was applied as a whole-word fix
     (`applied-words.tsv`) instead of a retag.
   - Four join targets that were new spellings (`thokaka`, `sāyika`, `abhivaṭṭa`, `abhisajjati`) had no meaning of their
     own; each took the re-checked meaning of the entry joined into it (`applied-gloss-joins.tsv`). One place moved by a
     join (13:168:1, `uttiṭṭhati` -> `uṭṭhahati`) kept its ruled here meaning (`applied-here-joins.tsv`).
   - Names (138 entries) were not reviewed: the PED does not list names, and samples never draw them.
8. **2026-12-31, round r, after Fable's NO-GO on round q (disclosed).** Plan: `rounds/r-fable/ROUND.md`, hashed with a
   timestamp (`ROUND.sha256`) before any round r work. The data was unwired again (`BETA_LINKED` entry and site data
   removed; `readyToShip` false) until round r's common-word sample passes. Fable found: four failed-sample items still
   wrong (the repair samples' exclusions hid them; RESULTS.md overclaimed), a possibly lenient re-check, here meanings
   left stale where a short meaning kept or gained senses, citta and dosa each holding two PED headwords, a doubtful
   note on 9:127:0, and wording in LICENSES.md. Round r: r1 fixes the flagged entries on the page images; a strict
   audit of 150 random round-q changes (packets 2-12) measures the re-check's leniency (above 3% disagreement = full
   re-check); r2 rewrites the here meaning at every place of every lemma whose short meaning has several senses; r3 a
   fresh checker rules every r1/r2 change on the page images; r4 a fresh checker confirms the 7 failed-sample items;
   then a freeze and a third sample of 30 places from the 100 most frequent lemmas (failed lemmas included).
   `results` now requires that sample too. `ROUND.sha256` of round q got a timestamp line saying its time was not
   recorded when it was taken.
9. **2026-12-31, round r: the audit failed its line, so the full re-check ran.** The strict audit of 150 random
   round-q changes (packets 2-12) found 5 wrong = 3.3%, above the 3% line fixed in `rounds/r-fable/ROUND.md`. So every
   other round-q change of packets 2-12 (1,334) was re-checked by fresh strict checkers on the page images
   (`rounds/r-fable/full/`), judging what the data shows now. Their `wrong` verdicts, and the audit's 5, are applied
   as round r changes with the checker's right value (the strict checker is the second reader of a round-q change;
   no third ruling). Changes that touch a word changed again in r1/r2 since are applied only if they still apply.
10. **2026-12-31, round r: applying the strict re-check.** The full re-check found 23 wrong of 1,334 (1.7%); with the
    audit's 5 of 150, 28 of 1,484 round-q changes (1.9%) were wrong. Their right values are in
    `rounds/r-fable/applied-gloss2.tsv`, `applied-here2.tsv` and `applied-retag2.tsv` (named to be read after round
    r1's files). Two coordinator adjustments, disclosed: `parisakkana` (12:163:0) is applied as a retag to the verb
    `parisakkati` "to try", as the audit said; and `lahu` keeps "quick; quickly" (not "quick") so that the checker's
    here meaning "quickly" at 25:369:6 can show. Where a new short meaning dropped a sense the here meanings used
    (`sukha`, `rasa`, `subha`), those places went to one more here round (packet 25) and its strict re-check.
11. **2026-12-31, round s, after Fable's second review (GO as beta, on conditions; disclosed).** Plan:
    `rounds/s-fable2/ROUND.md`, hashed with a timestamp before any round s change. Before any edit the three current/
    files matched `rounds/r-fable/FROZEN.sha256` (20:19Z); copies of that snapshot are kept in
    `rounds/r-fable/s3/frozen/current/`, and `scripts/test-pali-numbers.mts` checks them and checks that no place of
    the common-word sample shows other tags or meanings than when it was sampled. Ids are kept from that snapshot: new
    entries take new numbers (VA-PLI1868 `attha#2`, VA-PLI1869 `atta#2`), no id moves. Round s changes, ruled by a
    fresh strict re-checker on the page images (54 rows: 52 yes, 2 fixed, 0 no): 26:389:12 `ya` reverted to "who"
    (round q's ruling; round r's full re-check had made it "of him who", but `yassa` = yo + assa); `attha#2`
    "disappearance" (PED Attha², leaf n45) at 17:226:6, 21:293:13, 26:384:10; 26:406:3 retagged to `atta#2` "taken
    up" (PED Atta¹, pp. of ādadāti, cites Dh 406, leaf n43); `karoti` "to do; to make" with a here meaning at each
    place (22 make/build/place/use as, 24 do; PED leaves n224-225); 26:386:4 `attha` here "gain" (PED: "uttam° the
    highest gain ... Dh 386"). `manta` and `bhadra` left as they were (the PED supports them). Three of my adjustments
    were made before the check: `attha#2` and `atta#2` cut to one sense, and 10:129:8 proposed as "to use as". My note
    on that row said the PED cites Dh 129 under sense 8; the checker found it does not (sense 8 cites only J); the
    value passed on the sense. The sampled place 10:130:9 was not re-ruled: once `karoti` has two senses each place
    needs a here meaning, so it got "to do", exactly what its card showed when sampled (its short meaning shown under
    it is now "to do; to make").

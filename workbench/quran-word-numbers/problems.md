# Problems log

What went wrong, who found it, what we did. Newest last.

1. **QUL's roots and lemmas are the Quranic Arabic Corpus's own data** (step 0, the coordinating helper, 2026-12-31).
   The plan hoped Tarteel QUL's morphology might be CC BY 4.0. Every one of its six morphology resources carries the
   Corpus's GPL + "CHANGING IT IS NOT ALLOWED" terms (`step0/qul-licence-excerpts.txt`). Not used; lemmas and roots
   built here instead (`SOURCES.md`).
2. **`idKey` spelling noise** (the coordinating helper, after the first comparison). A vowel on an initial alif and
   tanween on a final alif maqsura made the same lemma look like two. Fixed in METHOD-CHANGES 1b; the barred figures
   did not move.
3. **`idKey` joined different words** (the coordinating helper, at the first `finalize`, before any meaning). إِنَّ /
   أَنَّ, إِن / أَن, أَتَى / آتَى, إِذَا / إِذًا, and a name with a noun. Fixed in METHOD-CHANGES 1c. One word
   (111:1:3, لَهَب in أَبِى لَهَبٍ) became a new disagreement and was ruled by the coordinating helper, not a fresh
   ruler (`rounds/d-rulings/rulings-3.tsv`, reason given there).
4. **Several roots or parts of speech for one lemma** (same check). مَا was tagged P at 12 places and PRON at 73
   (rule 6 says one lemma); each place now takes the lemma's most common root and part of speech
   (`current/variants.tsv`, METHOD-CHANGES 1c).
5. **The full check missed one plant** (`rounds/g-check/score.json`): 79:28:2, a dropped attached pronoun (هِيَ in
   فَسَوَّىٰهَا). 19 of 20 caught (bar 18). A checker reading lemma lists can overlook a missing suffix.
6. **One-sense meanings that are wrong at some places** (the full check's checkers; all 6 findings ruled yes by a
   fresh ruler): مَا أَكْفَرَهُ is the verb of wonder ("how ungrateful"), not "make ungrateful"; أَذِنَ لِ "listen,
   obey" (84:2, 84:5), not "permit"; تَلَا "follow" (91:2), not only "recite"; آمَنَ "make safe" (106:4), not only
   "believe"; هَٰٓؤُلَآءِ "these" under هَٰذَا "this". The general meanings were widened and the 19 other places of
   those lemmas got per-place meanings in a small second round (`rounds/f-here/*-b-*`: 19 proposed, 19 ruled ok).
   This kind of error (a right meaning of the word that is not this place's) is what the strict per-place sample
   measures.
7. **Two senses joined by a comma** (the first per-place sample, 2 of 30 wrong: "that, those", "no, not"). Round k
   (METHOD-CHANGES 2): every joined meaning and every pronoun got per-place meanings at all its places (840 places);
   a fresh strict sample then found 0 wrong of 30.
8. **A round-k ruler looked at the other ruler's output** (it reported this itself): the packets 1-2 ruler searched the
   packets 3-4 rulings to keep "innamā = only" consistent before finishing. Its rulings are not fully independent of
   the other's; nothing else was read across.
9. **Round k's timing looked impossible** (Fable: the round note is stamped 10:55:59 UTC and round l's draw 10:59:51,
   with 840 places and four helpers in between). From the files' own times (UTC): note hashed 10:55:59; packets
   written 10:56:12; prompts 10:56:20; proposals 3-4 at 10:57:10 and 1-2 at 10:57:30; rulings 3 at 10:58:09, 4 at
   10:58:58, 2 at 10:59:14, 1 at 10:59:20; `finalize` + `build` + the draw at 10:59:51 (so the draw does carry round
   k's meanings, as intended); round l's results at 11:00:23. The two proposers and then the two rulers ran in
   parallel, each in about 50-110 seconds (the helpers' own run times: 46 s, 69 s, 107 s, 83 s), so the whole round
   took under four minutes. That is true, and it is also a warning: about 200 places a minute per helper is fast for
   careful work, and round l's reader took 32 seconds for 33 items. Hence round n (below).
10. **Round l's 30/30 was half pronouns and particles, judged without Lane** (Fable: "mostly"). Of its 30 items, 14 were
    pronouns or particles and 1 a name (15 content words); its reader opened Lane for none. It still counts as run, but it says little about content
    words. Round n (`rounds/n-place-sample-3/ROUND.md`, frozen before its draw) is drawn with 20 content words at least
    and its reader must check each content word on Lane's page images.
11. **Wording the review asked for** (Fable, NO-GO): 93:7 ضَالّ "lost" (not "astray"); صَمَد a plain lexical sense
    ("lord turned to in need", Lane: "a lord; because one ... has recourse to him in exigencies"), not "eternal refuge";
    كَاعِب "young maiden" (Lane: "a girl whose breasts are beginning to swell"), not the old wording; مُشْرِك "one who
    associates partners (with Allah)" (the review wrote "with God"; FORMAT keeps "Allah"); 96:1/96:3 قَرَأَ, 97:1-3
    قَدْر, 107:1 (and 95:7) دِين show both common readings, marked so. Each checked on Lane's scans by a fresh helper
    (`rounds/m-wording/lane.tsv`), applied by the coordinating helper (`gloss-fixes-m.tsv`, `here-fixes-m.tsv`). The
    card's line "not an interpretation" now says "a short dictionary sense; where a word is read two common ways, both
    are given", and links Tanzil.
12. **The card named the whole Quran** (Fable, HIGH): "In The Quran in N verses" / "only in this verse" while only
    surahs 78-114 carry numbers. Now "In surahs 78–114 (numbered so far), ..." from the tags file's chapters and
    BETA_RECORDS unit/total (`strongs-marks.ts numberedSoFar`); the same for the Gita ("chapters 1–6 ...") while
    partial; nothing changes for a whole book (the Tao Te Ching).
13. **Multi-number labels ran left to right in Arabic** (screenshots; Fable): "va20·va371" on وَٱلنَّاسِ put the
    prefix's number farthest from it. `numLabel` now isolates each VA-ARA number (U+2066 ... U+2069, the string form of
    `<bdi dir="ltr">`; the label is CSS-drawn from data-n), so in the right-to-left line the prefix's number sits
    nearest the word (re-shot: 114:1 بِرَبِّ reads "va104·va45" with va45, bi-, next to the word).
14. **Round n's one miss** (the round-n reader, on Lane): 78:36 حِسَابًا "account" (round k's ruler had chosen it);
    Lane (part 2, p. 567, col. 1) cites this verse for "a sufficing gift". Fixed after the sample: "sufficient, or by
    account (both readings)". 29 of 30 (bar 2 wrong).
15. **A helper deleted files it didn't make**: the round-n reader cleaned up by deleting every .jpg in the session's
    scratch folder, not only its own page images (it said so). Nothing in the repo was touched; the scratch folder
    held only helpers' temporary images.

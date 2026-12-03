/**
 * Chapter notes for the Qalēmentos (scripts/import-qalementos.ts): Grébaut's own remarks worth knowing, places where the
 * source differs from the Bible, and the gaps; from the second pass (docs/ethiopian-clement-second-pass.md). Key:
 * "qal-<book>-<chapter>". The verses translate the French as it stands; these notes say where it may be corrupt.
 */
export const QAL_NOTES: Record<string, string[]> = {
  "qal-1-1": [
    "This is books 1-3 of the seven books of the Qalēmentos; book 3 stops at chapter 10, where the published instalments of Grébaut's translation that we have end (see the note on 3.10).",
    "Grébaut divided the manuscript's continuous text into books, chapters and numbered sections; the chapter titles are his, and one verse here is one of his paragraphs (his section numbers and subtitles are left out). Words in (parentheses) are Grébaut's own supplied words; words in [square brackets] are added by the English translation; [?] marks a word read from damaged OCR of the journal and […] a place it could not be read; \"...\" is a gap in the manuscript itself.",
  ],
  "qal-1-6": [
    "6:7: Seth marries Loud, who in 1-3 is Cain's twin sister (6 has Cain sent away \"with his wife\", unnamed); and Adam lives 950 years, where Genesis 5:5 has 930. Both are in the source.",
  ],
  "qal-1-8": [
    "8:1: Adam dies at 950 years; Genesis 5:5 has 930. This is in the source.",
  ],
  "qal-1-9": [
    "9:3: The meaning given for Seth's name, \"We have acquired him through the Lord,\" echoes Eve's words at Cain's birth (Genesis 4:1); Genesis 4:25 links Seth's name to God \"appointing\" another child. 9:7: Seth lives 911 years; Genesis 5:8 has 912. Both are in the source.",
  ],
  "qal-1-15": [
    "15:3: Psalm 82:7 reads \"and fall like one of the princes\" (as this book quotes it in 1.11:4); here the text has \"angels\".",
  ],
  "qal-1-16": [
    "16:2: Genesis 7:2 has seven pairs of every clean animal but only one pair (a male and its female) of the unclean; this text says two pairs. 16:10: Genesis 8:13 puts the drying of the earth in Noah's 601st year, not his 700th.",
  ],
  "qal-1-17": [
    "17:2-3: In Genesis 9:24-27 Noah himself learns what Ham did, and the curse on Canaan is servitude to his brothers only; the wife's report, the list of peoples and the line about dark skin are this book's own tradition, not Genesis.",
  ],
  "qal-1-18": [
    "18:1: Noah lives 750 years after leaving the ark, yet his whole life is 950 years in 5; Genesis 9:28-29 has 350 years after the flood and 950 in all. The 750 is in the source.",
  ],
  "qal-1-22": [
    "22:16: Isaac is 170 when Eliezer goes to find Rebekah, but in 23:1 Rebekah conceives when Isaac is sixty; Genesis 25:20 has Isaac 40 at the marriage. The 170 is in the source.",
  ],
  "qal-1-23": [
    "23:12: The Ethiopic text has 2,000 here; Grébaut reads 200 as a copyist's error. Even so it clashes with 18, where Jacob dies at 140 (Genesis 35:28 has Isaac die at 180; Genesis 47:28 has Jacob die at 147). 23:15: Genesis 38:3-5 gives Judah three sons by his Canaanite wife; this text says he had none.",
  ],
  "qal-1-24": [
    "24:1: The Bible has Aaron marrying Amminadab's daughter Elisheba (Exodus 6:23); here it is the reverse, and the priesthood is traced to Amminadab.",
    "24:3: 1 Kings 11:3 gives Solomon 700 wives and 300 concubines; the text has 80 here (the OCR confirms \"80\"), though 13 speaks of a thousand wives.",
    "24:4: In Exodus 2:21 Moses marries a daughter of Reuel (Zipporah), not his sister. Te'mrân is probably Amram; Sâfir is the source's name for Pharaoh's daughter.",
    "24:6-8: Kuesâ is probably Cushan-rishathaim (Judges 3:8), Lâbon probably Abdon (Judges 12:13). Judges 3:11 gives Othniel 40 years, not 50.",
    "24:14: Hiram of Solomon's time could not have been killed by Nebuchadnezzar, who lived about four centuries later; the boast \"I dwell in the heart of the seas\" is from the oracle against the ruler of Tyre in Ezekiel 28:2.",
  ],
  "qal-2-1": [
    "Books 1-3 of 7 are here; book 3 stops at chapter 10, where the published instalments of Grébaut's translation that we have end.",
    "The first page of book 2 (p. 244 of the 1912 volume, fol. 42 r° a to 42 v° a of the manuscript) is missing from the scan; verse 1 is the book's opening as Grébaut quotes it in his introduction (1911), and verse 2 starts mid-sentence where the scan resumes. The chapter's own title is lost with that page.",
  ],
  "qal-2-2": [
    "2:3: The text first speaks of three heavens made from the clear waters, then of \"the seven heavens\"; both are in the source.",
  ],
  "qal-2-7": [
    "7:2-3: The source lists \"two wings\" twice in the list of angel forms (Grébaut's printed text has it so), and gives the Seraphim seven wings; Isaiah 6:2 gives them six.",
  ],
  "qal-2-9": [
    "9:22: The list of sects breaks off at the 33rd in verse 7 and resumes here at the 35th (no 34th survives); Grébaut notes an abrupt break in the text after verse 7, the continuation of the heresies having been displaced to this point.",
    "9:30: Grébaut identifies the \"other rule (of faith)\" that appears under Heraclius as Monothelitism.",
    "9:23: The James killed by the first king is called both \"my disciple\" and \"my brother\": the text merges James son of Zebedee, killed by Herod (Acts 12:1-2), with James the Lord's brother (Galatians 1:19).",
  ],
  "qal-3-1": [
    "1:7: \"behind you\": Grébaut notes the Ethiopic actually reads \"behind them\".",
  ],
  "qal-3-4": [
    "4:3: \"a chaste man\": Grébaut notes the Ethiopic word is literally \"virgin\".",
  ],
  "qal-3-5": [
    "5:5: The text calls the man who kept back half the price \"Simon\"; in Acts 5:1-11 the couple who did this are Ananias and Sapphira. The text merges them with Simon the magician of Acts 8:18-24, who tried to buy the Spirit with money (Grébaut's section heading names \"Simon le magicien\"). Grébaut also thinks \"trafficked with\" should probably read \"sold\".",
  ],
  "qal-3-6": [
    "6:17: In Numbers 16:1 Dathan and Abiram are sons of Eliab, not of Korah; they rebelled together with Korah. The \"other fire\" in the same verse recalls Nadab and Abihu (Leviticus 10:1-2).",
  ],
  "qal-3-7": [
    "7:2: The words given here to John are Paul's (1 Corinthians 6:15-16), as Grébaut notes.",
  ],
  "qal-3-8": [
    "8:8: The seventh day is missing from the list in the manuscript (the text goes from the sixth day to the eighth), as Grébaut notes. 8:12: The lips that moved without being heard belong to Hannah in 1 Samuel 1:13; the text joins her to the prophetess Anna, daughter of Phanuel (Luke 2:36-37).",
  ],
  "qal-3-9": [
    "9:6: \"the first of the days\": Grébaut's footnote explains this as the sabbath; the source thus calls the day God rested the first of the days.",
  ],
  "qal-3-10": [
    "10:39: The story that Isaiah failed to rebuke King Uzziah and that the Lord hid his face from him for a year is not in the Bible; 2 Chronicles 26:16-21 tells of Uzziah's pride and leprosy, and Isaiah 6:1-2 of the vision \"in the year that King Uzziah died.\"",
    "10:41: \"Inspectors\" renders the Ethiopic form of the Greek word episkopos (\"overseer,\" later \"bishop\"); Grébaut notes that it has its original sense here.",
    "10:53: In Acts 5:1-10 Ananias sold \"a possession\" (a piece of land), not a vineyard, and no angel strikes him: he and Sapphira fall dead at Peter's words.",
    "10:37: \"At the ninth hour\" renders Grébaut's \"à neuf heures\" (literally \"at nine o'clock\"); hours are counted from sunrise, as in the Bible, so the ninth hour is mid-afternoon, often the hour at which a day's fast ended.",
    "10:57: The words given to David are from Psalm 50:13 and 50:12, a psalm the Bible heads \"of Asaph,\" where God is the speaker; \"I am sated with the blood\" echoes Isaiah 1:11.",
    "Here the last instalment in the volumes we have (Revue de l'Orient Chrétien 26, 1927-1928, Grébaut with Alcide Roman) ends, at fol. 104 v° b, marked \"(À suivre)\" (to be continued); we have no later instalment. Per Grébaut's introduction (1911), the manuscript (d'Abbadie 78) has 206 written folios in seven books, book 3 running to fol. 121 r° a; so the rest of book 3 and books 4-7 (his titles: the second revelation of Peter to Clement, the order of the Church, the staff of Moses, the third vision of Peter) are not here.",
  ],
};

/** The French version's notes: only the gaps (in English, like every note on the site). */
export const QAL_NOTES_FR: Record<string, string[]> = {
  "qal-2-1": [
    "The first page of book 2 (p. 244 of the 1912 volume, fol. 42 r° a to 42 v° a of the manuscript) is missing from the scan; verse 1 is the book's opening as Grébaut quotes it in his introduction (1911), and verse 2 starts mid-sentence where the scan resumes. The chapter's own title is lost with that page.",
  ],
  "qal-3-10": [
    "Here the last instalment in the volumes we have (Revue de l'Orient Chrétien 26, 1927-1928, Grébaut with Alcide Roman) ends, at fol. 104 v° b, marked \"(À suivre)\" (to be continued); we have no later instalment. Per Grébaut's introduction (1911), the manuscript (d'Abbadie 78) has 206 written folios in seven books, book 3 running to fol. 121 r° a; so the rest of book 3 and books 4-7 (his titles: the second revelation of Peter to Clement, the order of the Church, the staff of Moses, the third vision of Peter) are not here.",
  ],
};

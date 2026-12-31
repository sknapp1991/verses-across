# Wording fixes from the review, checked on Lane's page scans

A reviewer (Fable) asked for plainer, more respectful wording for a few Arabic words of Juz ʿAmma. You made none of
the data. For each word, read its entry in **Lane's Arabic-English Lexicon** on the page scan (archive.org item
`an-arabic-english-lexicon`, page images `https://archive.org/download/an-arabic-english-lexicon/page/n<leaf>.jpg`, or
another 1863-1893 printing; a page finder such as lexicon.quranic-research.net may be used only to find the page;
download images only to your own temp folder, look with the Read tool, delete them when done). Read only, no sign-ins.
Never use the Quranic Arabic Corpus, Tarteel QUL, any word-by-word Quran or modern copyrighted translation.

| # | Word (lemma, root) | Place | Now | The review's ask |
|---|---|---|---|---|
| 1 | صَمَد (ص م د) | 112:2 | "eternal refuge" | a plain lexical sense from Lane, not a theological title |
| 2 | كَاعِب (ك ع ب) | 78:33 | "full-breasted maiden" | a plain, non-sensational dictionary sense per Lane |
| 3 | ضَالّ (ض ل ل) | 93:7 | here "astray" (general "astray, lost") | "lost" at 93:7; check Lane gives "lost" for ضالّ |
| 4 | مُشْرِك (ش ر ك) | 98:1, 98:6 | "idolater, one who associates" | "one who associates partners (with Allah)"; check Lane |
| 5 | قَرَأَ (ق ر ء) | 96:1, 96:3 | here "read" | both common senses: "read; recite": check Lane gives both |
| 6 | قَدْر (ق د ر) | 97:1, 97:2, 97:3 | here "decree" | both common readings of laylat al-qadr: "decree; power, measure": check Lane |

Rules for any meaning you write: plain modern English, 1-6 words, the word's dictionary sense, no interpretation, no
doctrinal gloss; "Allah", never "God"; lowercase pronouns.

## Output

`lane.tsv` in this folder, UTF-8, tab-separated, header `n	lemma	lane_part_page_col	seen	lane_says	gloss	note`:
- `lane_says`: a short quotation (a few words) of the sense(s) Lane gives that matter here;
- `gloss`: the general short meaning you propose for the lemma (senses separated by `; ` where there are two);
- `seen`: `scan` (you looked at the page image) or `finder only`.

Reply with one line: `lane: <n> words, <n> seen on scan`.

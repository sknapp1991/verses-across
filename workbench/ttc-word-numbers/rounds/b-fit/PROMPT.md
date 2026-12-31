# Fit check: the prompt the reader was given (2026-12-31)

You are checking a word card for the Tao Te Ching (道德經) in Classical Chinese. When a reader taps a character, the
card shows the character's readings (pinyin) and its dictionary meanings from Unicode's Unihan database. Unihan's
meanings are for the character in general (mostly modern Chinese), not for this line. We want to know how often the
card helps a reader at a real place in the text. You made none of this data. Read only the packet below; do not open
any other file of this repository, Unihan, or any dictionary file or web page, and do not try to work out where the
meanings came from.

The packet: `workbench/ttc-word-numbers/rounds/b-fit/packet.md`. Each item gives a chapter with one character marked
【 】, the readings shown and the meanings shown. Legge's English (1891) for each chapter is at the end, as a help for
the sense; you may differ from Legge where the Chinese is clear.

For each item, answer:

- **meaning**: `yes` if one of the meanings shown is the sense of the character in this place; `partly` if one is
  close or related (a reader would get there) but not the sense itself; `no` if none of them is the sense here (or
  there are none). A grammatical word (之, 而, 其, 以...) counts as `yes` if one of the meanings shown names its use
  here.
- **reading**: `yes` if the reading used in this place (standard modern reading of this text) is among the readings
  shown; `no` if it is not; `unsure` if the place is disputed.
- **note**: the sense here in a few words, and for a `partly` or `no`, why.

Some meanings shown may not belong to the character at all. Judge each item only on what it shows.

Write your answers to `workbench/ttc-word-numbers/rounds/b-fit/results.tsv`, tab-separated, with this header:
`n	meaning	reading	note` (one line per item, all 68, n = the item number). Do not change any other file.

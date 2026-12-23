# Huainanzi: glossary and style for the AI translation (ch. 2-21)

Chapter 1 (`data/ai-translations/huainanzi/1.txt`) is the model. Translate from the Chinese in
`data/texts/huainanzi/huainanzi-zh/huainanzi/<chapter>.json`. Do not read or borrow from any modern English
translation (Major et al. 2010, Le Blanc and others).

## Terms

| Chinese | English |
|---|---|
| 道 | the Way |
| 德 | Virtue |
| 天 | Heaven; lower-case in "heaven and earth" |
| 無為 | non-action (always) |
| 自然 | what is so of itself |
| 一 | the One |
| 太一 | the Great One |
| 青 | green (青龍 the Green Dragon; 蒼 is azure) |
| 九州 | the nine regions |
| 律 | pitch-pipe (hyphenated); 六律 the six pitch-pipes |
| 天下 | the world |
| 氣 | qi; at its first use in each chapter write "qi [vital breath]" |
| 性 | nature |
| 性命 | nature and destiny |
| 情 | true condition; "feelings" where plainly emotional (record where in the chapter's notes) |
| 心 | heart |
| 心術 | arts of the heart |
| 志 | will |
| 形 | body, or form |
| 神 | spirit |
| 鬼 | ghost |
| 神明 | spirit-like clarity |
| 精 | essence |
| 精神 | vital spirit |
| 萬物 | the ten thousand things |
| 陰陽 | yin and yang |
| 五行 | Five Phases |
| 宇宙 | space and time |
| 造化者 | the Maker of Changes |
| 聖人 | sage |
| 至人 | Perfected Person |
| 真人 | True Person |
| 樸 | uncarved block |
| 智故 | cleverness and contrivance |
| 仁義 | humaneness and righteousness |

## Style

- Faithful, plain, readable modern English. No added commentary or explanation.
- Words supplied to make sense go in square brackets [ ], as in the Mencius AI translation.
- Vary the openings that render 故 / 是故; not every one is "So".
- 兮: no "X, ah, and Y!". Write plain sentences.
- Personal and place names in pinyin (Yanmen, Shennong, qilin).
- No "empyrean" or other archaic flourishes.
- Where the English follows an emended Chinese reading, bracket the changed word(s): notes are not imported.
- Doubtful readings and renderings go only in the "## Notes" section at the end of the source file, never in the
  verse text.

## Source file format

`data/ai-translations/huainanzi/<chapter>.txt` (`2.txt` ... `21.txt`), UTF-8, LF:

```
1<TAB>English of Chinese verse 1, on one line.
2<TAB>English of Chinese verse 2.
## Notes
1: doubtful reading, and why.
```

- One line per Chinese verse, same numbers as the Chinese JSON, 1 to the last, none merged, split or skipped. No blank
  lines are needed. Chinese in the verse text is not needed.
- Everything from the line `## Notes` to the end is ignored by the importer. The section may be empty or left out.
- Check with `npx tsx scripts/import-huainanzi.ts` (it stops on a wrong count or number). It rewrites every chapter,
  so translators working at the same time should not run it; count lines against the Chinese instead.
- The importer fails on a half-written file, so put a chapter's file in place only when it is complete.

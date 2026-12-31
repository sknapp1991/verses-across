# Comparison of pass A and pass B

`agreement.json` and `disagreements.tsv` are from the second run (2026-12-31), after METHOD-CHANGES 1b.

| Run | lemma (frozen, bar 85%) | root (frozen, bar 90%) | strict idKey (no bar) | words sent to the ruler |
|---|---|---|---|---|
| 1 (idKey as in METHOD-CHANGES 1) | 3215/3245 = 99.08% | 1480/1512 = 97.88% | 3182/3245 = 98.06% | 95 |
| 2 (idKey with METHOD-CHANGES 1b) | 3215/3245 = 99.08% | 1480/1512 = 97.88% | 3207/3245 = 98.83% | 70 |

Both passes are Claude (pass A Opus, pass B Sonnet), so high agreement says the two runs agree, not that either is
right: they can share blind spots. That is why the full check, the Lane sample and the per-place sample follow.

Run 3 (2026-12-31, idKey with METHOD-CHANGES 1c, after the rulings): lemma 99.08%, root 97.88% (unchanged), strict
3205/3245 = 98.77%, 71 words to the ruler (`agreement.json` and `disagreements.tsv` are now this run's).

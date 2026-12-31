# Round q: repair after the failed samples (written and hashed before any repair work)

The first record failed its frozen bar on both dictionary samples (`../../RESULTS.md`: sample 1 4 wrong, sample 2 3
wrong; bar 2 each). That record is kept as it is (`../j-sample-1/`, `../k-sample-2/`, the first `RESULTS.md` text).
`passbar.json` "afterAFail" allows one repair: fix, re-check, then NEW samples with new seeds, of items not drawn
before. This round is that repair. Nothing in `passbar.json` moves: same strict bar, same sample sizes, same
"≥ 20 content words" rule, page images only, ≤ 2 wrong each.

## Steps

1. **Review on the scans (q1).** Every entry with an AI-written short meaning (all entries except names, which the
   PED does not list) is read on the PED page images (archive.org `palitextsocietys00pali`), part by part:
   - the lemma is a PED headword, or listed inside one; if not, the reviewer retags its places to a form the PED lists
     (e.g. a compound split, or the PED's headword), with a reason;
   - the short meaning becomes **one short sense** by default (the sense this text uses most); a second sense is kept
     (separated by `; `) only where the Dhammapada uses the word in two PED senses, and synonym lists joined by `, ` are
     cut to one; every part kept must be a PED sense;
   - every here meaning of a word whose meaning still has several senses, and every pronoun here meaning, is checked:
     it must be a PED sense, and where the PED cites the verse ("Dh 252") under a sense, the here meaning there must be
     that sense.
   Every change is written down with the page it was read on (`review-*.tsv`, `here-fixes-*.tsv`, `retag-*.tsv`,
   `joins-*.tsv`).
2. **Re-check (q2).** A fresh helper who made none of the changes rules every change yes/no on the cited page image.
   Only yes rulings are applied.
3. **Freeze (q3).** After all fixes: the SHA-256 of `current/lexicon.tsv` and `current/here.tsv` is written to
   `FROZEN.sha256` here, before either draw.
4. **New samples (q4, q5)**, same rules as `passbar.json` sample1 and sample2, seeds:
   - sample 1: `dhammapada-pli-repair-places-2026-12-31`
   - sample 2: `dhammapada-pli-repair-meanings-2026-12-31`
   **Never drawn:** any place drawn in `../j-sample-1/draw.json` (and its set-aside places), and any entry whose lemma
   was an item of `../j-sample-1/` or `../k-sample-2/`: those words are left out of both new pools, so no item of the
   failed samples is reused, fixed and counted.
5. **Result.** The data ships only if both new samples pass (and every other line of the bar stays passed). The failed
   lines stay in `RESULTS.json` as failed; the repair's lines are added beside them.

## Rules for every helper

No English translation (Sujato's included, `../../SOURCES.md`), no Digital Pāḷi Dictionary, no online PED. Page
images downloaded to the helper's own temp folder, looked at with the Read tool. Ids are renumbered from scratch when
the data is rebuilt (nothing was shipped).

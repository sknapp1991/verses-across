# Our own open translations: plan

Written 2026-12-30. Plan only: nothing here is built, drafted or committed yet. **This repo is public**, so committing
this file publishes the plan.

The owner's aim (Dec 30): "Lord willing we will eventually create our own 668 works in other languages ... make it
publicly available for everyone", gone over "over and over and over and over" for accuracy, with "a repository of the
original that we're taking from", so that "everything is 100% out in the open": what we took from, how we did it, the
problems we found, what we did about them, and the method we ended up with after the mistakes.

"668" is the survey's count of languages with no clean open text on eBible: 664 whose best text is CC BY-NC-ND, plus
Amharic and Wolof (non-commercial) and Belarusian and Māori (licence unclear) (`docs/underserved-languages-survey.md`).
Amharic does have a CC BY-SA whole Bible on Door43, which we held back for faults (Psalm 11:3-4 repeat 11:1-2; Leviticus
16 garbled). This plan is how we would make open texts for them, one
book at a time, without claiming more than we know.

Read with: `docs/review-drafts-design.md` (the `/drafts` area, speaker checking, labels), `docs/drafts/ruth-tpi.md` (the
first pilot: Ruth in Tok Pisin), `METHODS.md` and the `ai-translation-standard` skill (how our 13 AI translations were
checked, and where they fell short), `docs/blocked-languages-research.md` Part B (how weak AI is in small languages).

---

## The short version

- We translate **only from public-domain or openly licensed originals** (Hebrew, Greek), with open helps. We never draft
  from, or show the drafter, a non-commercial or no-derivatives Bible. But the model has very likely memorised some of
  those Bibles in training, so an overlap test gates every draft before it is pushed anywhere (section 3).
- Every translation gets a **public workbench folder**: the exact sources with hashes, the brief written before drafting,
  the key terms, every draft round (never overwritten), every check's output, a problems log and a method changelog.
- Drafts go through **repeated rounds** of independent drafting and checking. We measure whether each round still helps,
  and we stop when it doesn't. AI rounds can make a text smoother without making it truer, so **two fluent speakers are
  the gate** before anything is called checked.
- **Pilot: Mark in Tok Pisin**, then **Mark in Q'eqchi'** (reasons in section 4).
- The real limit on "668" is fluent reviewers, not drafting. Drafting a Gospel takes days; finding two speakers who will
  read it can take months.

---

## 1. Sources: what we translate from

Rule: the drafter sees only texts that are public domain or under a licence that allows changes and commercial use. A
non-commercial (NC) or no-derivatives (ND) Bible is **never** a source, a model, or a prompt input. The only use of one is
the overlap test (section 3), run by a script that prints numbers and never stores or shows its text.

Licences below were read on the dates shown (all 2026-12-30 unless the repo's LICENSES.md already records them).

| Source | What for | Licence (as read) | Where |
|---|---|---|---|
| Westminster Leningrad Codex | Hebrew Old Testament | Public domain ("The text of the WLC remains in the Public Domain") | github.com/openscriptures/morphhb; already in `data/texts/bible/hebrew` (eBible hebwlc) |
| OSHB lemmas and morphology | Hebrew word-by-word data | CC BY 4.0, credit "the Open Scriptures Hebrew Bible Project" | github.com/openscriptures/morphhb |
| SBL Greek New Testament (SBLGNT) | Greek NT, critical text | CC BY 4.0 ("The SBLGNT is licensed under a Creative Commons Attribution 4.0 International License") | github.com/LogosBible/SBLGNT |
| Robinson-Pierpont Byzantine text | Greek NT, majority text | Public domain ("All the code and text contained in this folder is in the Public Domain"; the LICENSE file itself not yet read: read it before use) | github.com/byztxt/byzantine-majority-text |
| Textus Receptus; Tischendorf 8th | Greek NT, for variants | Public domain (LICENSES.md) | eBible grctr, grc-tisch; already in `data/texts/bible/greek`, `tisch` |
| Brenton's Greek Septuagint | LXX, where the OT quotes it | Public domain (LICENSES.md) | eBible grcbrent |
| unfoldingWord Hebrew Bible (UHB), Greek NT (UGNT), Literal Text (ULT), Translation Notes, Translation Words | Aligned originals and translator helps | CC BY-SA 4.0. If changed or translated: remove the unfoldingWord® trademark, say what changed, credit "The original work by unfoldingWord is available from unfoldingword.org/…", and share alike | git.door43.org/unfoldingWord/{hbo_uhb, el-x-koine_ugnt, en_ult, en_tn, en_tw}, each repo's LICENSE.md |
| STEPBible data (TAHOT, TAGNT, TBESH, TBESG) | Lexicons, extended Strong's | CC BY 4.0: credit Tyndale House, Cambridge and STEPBible.org, and say what we changed | github.com/STEPBible/STEPBible-Data; already used (LICENSES.md) |
| Strong's dictionaries | Short definitions | Public domain | already in `data/lexicon/strongs.json` |
| Berean Standard Bible, World English Bible | English guides beside the original | Public domain (LICENSES.md; berean.bible/terms.htm) | already in `data/texts/bible/bsb`, `web` |
| Gateway-language open Bibles (e.g. Reina-Valera 1909 for Q'eqchi') | A second guide in the language the speakers also read | Public domain (LICENSES.md) | already in the repo |

**Not used:** Rahlfs' Septuagint (its digital text comes with a user agreement; Brenton's Greek covers us); any NC, ND or
all-rights-reserved Bible in the target language or a neighbouring one.

**A licence choice the owner has to make** (section 7, call 2). Drafting from public-domain and CC BY sources only: we
claim no rights of our own, and the upstream terms pass on (SBLGNT's CC BY 4.0 credit; STEPBible's CC BY 4.0 credit,
saying what we changed). Showing the drafter unfoldingWord's
Translation Notes or ULT probably makes the draft a share-alike derivative, so it would be released as **CC BY-SA 4.0**.
Both are fully open and allow commercial use. unfoldingWord's helps are the best open exegetical notes there are, and
Door43 teams already work in CC BY-SA, so I recommend **using them and releasing CC BY-SA 4.0**.

---

## 2. The workbench: everything in the open

One folder per translation project, in this repo, readable without being a programmer. Proposed location:
`workbench/<lang>-<book>/` (for example `workbench/tpi-mrk/`). The Ruth pilot in `data/drafts/tpi/ruth/` moves in as
`workbench/tpi-rut/`, the first entry, with a pointer left behind.

```
workbench/
  README.md            plain-English index: every project, its stage, its label, links
  METHOD.md            the current method, with a version number (v1, v2 ...)
  METHOD-CHANGES.md    every lesson that changed the method: date, what went wrong, the rule we changed
  tpi-mrk/
    README.md          start here: what this is, its stage, what a reader may and may not trust
    sources/           exact copies of the source chapters used
      SOURCES.md       each file: where from (URL + upstream commit or release), licence, date, SHA-256
    brief.md           written and pushed BEFORE any verse is drafted; never edited after (a later note goes below a line)
    key-terms.tsv      each term, the chosen rendering, the options, the reason, who decided (owner, speakers)
    passbar.json       the pass marks, frozen and pushed before any check runs
    plants/            SHA-256 of the planted-error answer key, pushed before checks; the key itself after scoring
    rounds/
      r01-draft-a/     drafter A's text, its exact prompt, model, date
      r01-draft-b/     drafter B's text (blind to A)
      r02-compare/     where A and B differ in meaning
      r03-checks/      Claude back-translations, key-term and counting checks, overlap numbers, and our summary of
                       the cross-model check (flags and counts; NLLB's own output stays local, see section 5)
      r04-rulings/     every proposed change, yes or no, and why
      ...              later rounds, speaker-fix rounds, each in its own folder; nothing overwritten
    current/           the current text as JSON and USFM, with the round it came from
    problems.md        problems log: date, what went wrong, who or what found it, what we did, did a rule change?
    feedback/          speaker feedback exported from the site (no names, no tokens)
```

Rules that make the order provable, fixing a gap METHODS.md admits ("the bars, logs and results were committed
together, so git history does not prove the order"):
- The brief, key terms, pass bar and the answer key's hash are **committed and pushed in their own commit, tagged**
  (`tpi-mrk-brief`), before the first draft or check. Each later round is its own commit.
- **Overlap gate on every commit that holds draft text.** Before any round's draft text is committed (r01 included), the
  overlap/memory test runs on it against every copyrighted Bible in the language (numbers only). A verse with a run over
  the frozen bar is redrafted blind before the commit; if it can't be, that verse is left out of the commit and marked.
  Ruth's first draft had 11 such verses, so without this gate round 1 could publish non-commercial wording.
- **NLLB-200 output is never committed** (its weights are CC BY-NC). It stays in a git-ignored local folder; only our
  flags and counts go in the repo. When Ruth moves in, its `work/c-nllb-bt-*.tsv` files are left out the same way.
- The planted-error answer key is **published after scoring** (today it stays outside the repo for good). Once the checks
  have run it can no longer bias anything, and publishing it lets anyone re-score us.
- Review packets and prompts are committed with each round, so a reader can see exactly what each reviewer was shown.
- Source copies are exact; if we clean anything (a stray mark), the change is in `problems.md` and the cleaned copy sits
  beside the original, never in its place.

A public page later (`/drafts/<lang>/<book>/how-it-was-made`) renders the same folder for readers: what we started from,
how we did it, the problems, what we did, the method changes (section 6).

---

## 3. Rounds: going over it again and again

### What each round does

| Round | What | Who | Why |
|---|---|---|---|
| 0 | Brief, key terms, pass bar, planted errors written; pushed and tagged | Coordinator; key terms to the owner | A brief written afterwards is a reconstruction (the standard's rule) |
| 1 | **Two independent drafts** from the original, blind to each other, different prompts and if possible different models | Two drafters | Where two independent drafts mean different things, at least one is wrong |
| 2 | **Compare A and B** in meaning (via back-translation), pick or merge per verse, log each choice | Coordinator + one reviewer | Turns disagreement into a list of suspects |
| 3 | **Checks**, each run on the draft and on a copy with ~40 planted errors, reviewers not told: blind back-translation (a helper sees only the draft); a **different model family** back-translates too (NLLB-200 for Tok Pisin, as in Ruth); key-term and counting script; word alignment to Hebrew/Greek numbers (every content word covered); slant check on disputed verses | Separate helpers, local models | Planted errors tell us how much the checks actually catch **in this language** |
| 4 | **Memory-echo and overlap test** against any copyrighted Bible in the language: numbers only; verses over the bar redrafted blind. Also run as a gate before every commit of draft text (section 2) | Script | Lowers the risk of republishing restricted wording, and catches the model reciting instead of translating |
| 5 | **Rulings**: a second reviewer rules yes or no on every proposed change; fixes applied; log written | Ruler (Opus) | No change goes in on one reviewer's word |
| 6 | **Fresh-reviewer random sample**: 200 verses (or all, if fewer) by a reviewer who has seen none of it, scored against the frozen bar | New helper | The number we publish |
| 7+ | If the sample fails: a full re-read (new reviewers, smaller batches), rulings, a new sample with a new seed. **At most three full rounds**; then stop | | Popol Vuh passed on round 3; the hadith's three final samples (3, 14 and 52 errors) all failed, and it is still "Sample" (METHODS.md) |
| Speakers | Section 6: two known speakers per verse; key terms settled first | Fluent people | The only real gate |

### The honest part: why more AI rounds stop helping

- **Shared blind spots.** The drafter, reviewers and rulers are mostly the same model family. Where Claude does not know
  a word, every Claude reviewer misses the same mistake. Our own test (blocked-languages research, Part B) put a word for
  a skin blemish into a verse about a ship, in fluent-looking Hawaiian, and I first misjudged a correct Tongan word as
  wrong. A cross-family checker helps, but for most small languages the only other models are small or absent.
- **Repeated passes converge on fluent, not on correct.** Each pass tends to smooth wording and bring it nearer what the
  model already "expects". That can mean drifting toward a memorised copyrighted Bible, or toward a confident wrong
  reading. A text that has been polished five times reads better, and still may say the wrong thing.
- **Planted errors are easier than real ones.** "Caught 20 of 20" shows the checkers were awake, not that they miss
  nothing (20/20 is consistent with a true rate as low as about 86%).
- **A clean sample is a ceiling, not a zero.** 0 errors in 200 means about 1.5% or fewer remaining, at 95% confidence,
  *for errors that reviewer can see*.

### What we measure each round, and when we stop

Logged per round in the project's README, so the curve is public:
1. Planted errors caught, per checker and together.
2. Real meaning findings per 100 verses, confirmed by a ruler.
3. Fresh-sample meaning errors (against the frozen bar).
4. **Churn:** the share of this round's changes that undo or redo an earlier change. High churn means taste, not error.
5. **Overlap** with any copyrighted Bible in the language. It must not rise from round to round; rising overlap means
   polishing is pulling the text toward memory.
6. Cross-family disagreement rate (how often the other model's back-translation differs in meaning).
7. For calibration languages only (where a human translation exists): a private, numbers-only comparison of a held-out
   sample with that translation, to learn what our checks miss on **real** errors. Never published as text. This measure
   can change the **method** (a new check, a new rule); it never changes the **text**: no verse is edited toward that Bible.

**Stop AI rounds when** two rounds in a row show no drop in real findings or sample errors beyond noise (with 200
verses, 0 against 2 is noise), or when more than half of a round's changes are churn, or after three full rounds. Then
the text goes to speakers as it is, with these numbers beside it. If the planted-error bar fails in a language, we say our
tools are not good enough there and **do not publish** that language.

### Labels at each stage

| Stage | Where it is | What readers see |
|---|---|---|
| Rounds 0-7 | The workbench folder on GitHub only | Header in every file: "Work in progress: machine draft, round N. No speaker of this language has read it. Do not use as Scripture." |
| Passed the machine checks | `/drafts` (never the reader, counts, search, audio or downloads) | "Unreviewed AI draft: not checked by a speaker of this language. Help us check it." with the English source under every verse |
| Per verse | `/drafts` | "Checked by N speakers" |
| Whole book checked | `/drafts` | "AI draft, checked verse by verse by speakers of this language. Not reviewed for accuracy against the Hebrew/Greek." |
| Reviewed | `/drafts` | "Reviewed by …", saying what they checked |
| Graduated (whole book, written OK from someone accountable in the community, the owner's yes) | Main reader, AI badge kept | "Community-checked AI translation", with a methods-page row |

Never "Bible", "Scripture", "accurate" or "verified" for anything below "Reviewed" (review-drafts-design section 2).

---

## 4. Choosing languages

### Criteria

1. **A living community** that reads the language today.
2. **Few or no open texts**: on the survey's non-commercial-only or all-rights-reserved lists.
3. **Some written presence**, so a draft can be judged: a standard spelling, some text online, ideally a dictionary.
4. **A way to reach fluent readers**: a Bible society, churches, a university, diaspora groups.
5. **The AI can do it at all**: a cross-family model covers it (NLLB-200 or similar), and the planted-error bar is
   reachable. If not, say so and don't publish.
6. **Safety and consent**: no languages where taking part in a Bible project can endanger speakers, unless the owner
   decides otherwise case by case; ask first where a community has said publicly that it objects to outside AI work on
   its language (Māori data-sovereignty concerns are the best-known case; look for such statements before starting any
   language).

A second route runs beside this one and is often better: **ask the rights holder**. One letter to a Bible society may open
a real human translation, which beats any draft (research Part A). The two routes don't conflict.

### Finding fluent reviewers ethically

- **All outreach goes through the owner's yes**, drafted for the owner's approval, as now. No helper contacts anyone.
- First contact asks **permission and interest**, not just help: "would your community want this; would you check it?"
- Speakers get a personal link (review-drafts-design section 3). We store no names, emails or locations, and never show a
  speaker label publicly without consent.
- Paying the first two reviewers is a fair, fast option for a pilot (small money for one Gospel). It is a money call.
- If a real translation team or Bible society takes interest, we offer the drafts (USFM) and step back. A team beats our
  page every time.

### Pilot proposal: the Gospel of Mark in two languages

**Why Mark.** The shortest Gospel (678 verses in KJV numbering), plain narrative, and many translation programmes start
with it. It is dense in New Testament key terms that Ruth did not test (kingdom of God, Son of Man, Holy Spirit, unclean
spirits, baptise, Christ, Son of God), and its ending (16:9-20) forces the Greek-text decision early (section 7, call 1).

**1. Tok Pisin (`tpi`) first.** Both texts on eBible are CC BY-NC-ND, and no open Tok Pisin Bible was found on eBible
or Door43.
- It continues the Ruth pilot: the glossary, the name-of-God decision ("Bikpela"), the scripts and the checks already
  exist, and the first result (20 of 20 planted errors caught; 6 real problems fixed; 11 verses redrafted for overlap) is
  a baseline.
- It is the best-measured small language for AI (46.7-51.9 chrF++ on a 2026 test, arxiv.org/pdf/2609.13615, which warns
  of test-data contamination), it is in NLLB-200 (a free, local,
  different model), and it is English-based, so back-translation is most reliable.
- It is a **calibration language**: because a human Tok Pisin Bible exists, we can privately measure what our checks miss
  on real errors, and readers who find our draft have a real Bible to compare with. The cost: the model has probably seen
  that Bible, which flatters our numbers; the overlap test is how we watch for it.
- Millions of speakers, many online; outreach options in review-drafts-design section 7.

**2. Q'eqchi' (`kek`) second, after Tok Pisin's lessons are in METHOD-CHANGES.** Its only eBible text is a New Testament
under CC BY-NC-ND, so Mark exists but not openly.
- About a million speakers in Guatemala and Belize; Spanish is the gateway, and the Reina-Valera 1909 is already here.
- It is the **honest hard test**: published shared tasks show AI much weaker in Indigenous American languages than in
  Tok Pisin, and it is probably not in NLLB-200 (to check; MADLAD-400, Apache 2.0, is another candidate, coverage to
  check; it is trained on web crawls too, so it carries the same memory risk). The
  planted-error bar may fail. If it does, that result is worth publishing: it tells the owner where "668" really stands.
- No calibration text we may use beyond numbers; the NC-ND New Testament is used for the overlap test only.

Considered and not picked for the pilot (not first; revisit later): Somali, Wolof, Māori (data-sovereignty concerns;
older public-domain Māori Bibles may exist), Hiri Motu (smaller AI footprint; a good third, through
the same Papua New Guinea contacts as Tok Pisin), Kaqchikel (seven regional versions: a dialect choice is too hard for a
pilot).

---

## 5. Cost, usage and time: the honest numbers

- **Usage.** The lift on helpers ends **January 3, 2027**. Until then (~3 parallel helpers): set up `workbench/`, move
  Ruth in, write the Mark brief and key terms for the owner, freeze the bar. After January 3: **one Sonnet helper at a
  time** for drafting and checks (the token-budget rule), Opus only for rulings, as the translate pipeline already does.
- **Size of the work, per language, per round of Mark** (an estimate, to be measured on the pilot and logged): two
  drafts in ~7 batches each, two back-translations, compare, a full check at ~340 verses a batch, rulings, a 200-verse
  sample: about 30-40 helper runs. One at a time, that is a few sessions per language per round. Ruth's real cost was
  not logged; Mark's will be, in the project README.
- **Local models** (the PC's 16 GB GPU; a heavy-jobs.md line for every run, one heavy job at a time):
  - NLLB-200 (600M on CPU, as in Ruth; 1.3B/3.3B on the GPU): cross-family back-translation. Its weights are CC BY-NC,
    so its output is a checking tool only: kept in a git-ignored local folder, never committed or published; only our
    flags and counts are.
  - translategemma:12b (already used), bge-m3 (meaning distance), local qwen/gemma checkers via Ollama.
  - Fine-tuning a model on a language needs thousands of verses of parallel text (SIL suggests ~8,000). For these
    languages the only big parallel text is the NC-ND Bible, and training on it to produce our "open" text would defeat
    the purpose. **We don't fine-tune on restricted Bibles.**
- **Time.** Drafting and machine checks for one Gospel in one language: days to a couple of weeks at the one-helper pace.
  **Speakers: weeks to months, and the biggest unknown.** At that pace "668" is many years of work; the plan is built so
  each finished book stands on its own and helps the next language.
- **Money.** Nothing here needs money unless the owner chooses paid reviewers or a paid second model family.

---

## 6. What the public sees, and how corrections come back

**Per translation**, on `/drafts/<lang>/<book>` (design in review-drafts-design.md):
- The text with its label, and the English source under every verse.
- A **"How this was made"** page built from the workbench: sources (with links and hashes), the brief, key terms and who
  decided them, each round with its numbers (section 3's measures), the problems log, the method version used, and a link
  to the workbench folder on GitHub.
- Downloads (USFM, JSON, plain text) only once a book is "Checked", with the label in the file (matching the give-back plan).

**Corrections flow back like this:**
1. A reader or speaker taps a verse: Reads right / Something's wrong / Suggest wording (or opens a GitHub issue).
2. The twice-daily triage collects them. A fix is applied only when two known speakers (not the suggester) agree and it
   still passes the meaning checks; key terms, the divine name and disputes go to the owner as a hub ticket.
3. Each batch of fixes becomes a new round folder (`rounds/rNN-speaker-fixes/`) with before and after, and a line in
   `problems.md` when it reveals a kind of error we missed.
4. If the same kind of error shows up twice, it becomes a rule change in `workbench/METHOD-CHANGES.md` and a new check,
   and the method's version number goes up. The README says which method version each book was made with.
5. Every report gets an answer.

---

## 7. Decisions for the owner

Each with my recommendation.

1. **Greek base text.** SBLGNT (modern critical text, CC BY 4.0, close to most modern translations), the Byzantine
   majority text (public domain), or the Textus Receptus (public domain; what the KJV follows). Recommendation: SBLGNT as
   the base, with Byzantine/TR differences in translator's notes; Mark 16:9-20 kept in the text with a note that the
   oldest manuscripts end at 16:8.
2. **unfoldingWord helps, and so the licence.** Use their Translation Notes/Words and release CC BY-SA 4.0, or use only
   public-domain and CC BY sources and release CC BY 4.0. Recommendation: use them, CC BY-SA 4.0.
3. **When draft text becomes public.** The owner wants everything open; the drafts design wanted unchecked text kept away
   from search and AI crawlers, and GitHub is crawled. Recommendation: commit every round openly (it is a small amount of
   text, every file is labelled), and keep `noindex` on the site's `/drafts` pages as designed.
4. **Pilot:** Mark in Tok Pisin, then Mark in Q'eqchi'. Recommendation: yes, in that order.
5. **Outreach** to the Bible Society of Papua New Guinea (also asking whether it would license its own text openly),
   then Q'eqchi' contacts. Each letter is the owner's yes, drafted for his approval.
6. **Paying the first two reviewers** per pilot language, if volunteers don't appear within a few weeks. A money call.
7. **Publish planted-error answer keys after scoring.** Recommendation: yes.
8. **Stopping rule:** at most three full rounds, and the "no improvement / mostly churn" rule in section 3.
   Recommendation: yes, frozen into each project's pass bar.
9. **Folder:** a top-level `workbench/`, with Ruth moved in. Recommendation: yes.

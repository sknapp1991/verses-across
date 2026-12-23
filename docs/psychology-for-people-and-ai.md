# Psychology for people and AI: research and recommendations for Verses Across

Written Dec 22, 2026. Research only: nothing in the app was changed. The ask: use psychology to make the site as good
as it can be for people (and for how people and AI understand each other), and anything else that would help.

**How this was done.** First a read of the code as it stands (progress, XP, badges, streaks, goals, plans, the daily
verse notification, Memorize, Slow reading, Speed reader, Who said it, study paths, study groups and their chat,
Garland, the Ask AI helper's system prompt and route). Then the research: peer-reviewed work, professional guidance (APA,
W3C, WHO-style safe-messaging guidance) and how other apps do things. Every source is in section (f). Sources looked up
and checked today are marked ✓. Sources cited from memory and not re-checked today are marked ○, so check them before
quoting them in public.

**Evidence key.**
- **Strong:** meta-analyses or many experiments that agree.
- **Moderate:** several studies or good field experiments, with some limits.
- **Limited:** one or two studies, or expert guidance with little testing.
- **Practice:** what standards bodies or the big platforms do, not tested as such.

**Effort:** S = an afternoon, M = a few days, L = a week or more.

---

## (a) The 10 highest-value recommendations

| # | Recommendation | Evidence | Effort | Touches |
|---|---|---|---|---|
| 1 | **Ask AI: add guidance for people who are hurting and for honesty, plus a help card that doesn't depend on the model.** The helper invites "anything on your heart" when building a plan, and Home offers "Grief and comfort", yet the prompt says nothing about grief, distress or crisis. Requests can also fall back to Gemini or gpt-oss, which won't follow Claude's own training. Add the guidelines in section (c). Add a `show_help_resources` tool plus a simple check on the server, so a card with local helplines appears whatever model answers. Add a static "If you're struggling" page that still works in Private mode. | Practice (Anthropic's protocol ✓, #chatsafe ✓, APA advisories ✓); Limited for chatbots specifically | S–M | `src/lib/helper/prompt.ts`, `src/lib/ai.ts` (ASK_SYSTEM), `src/app/api/ask/route.ts`, `src/components/ai-window.tsx`, a new `/help` page |
| 2 | **Make streaks serve the person.** (i) Rest days: one per rolling 7 days by default, used automatically. (ii) Count every deliberate practice toward the day, including Study lab, articles, Memorize, Slow reading, a plan day and a reflection. Today only chapter reading and listening count. (iii) A Show / Quiet / Hidden setting. (iv) Celebrate it when sync fills a gap. (v) One kind prompt to link devices. Details in section (b2). | Moderate (Sharif & Shu ✓, Lally ✓, Silverman & Barasch ✓; one large null result for streaks, Mehr et al. ✓) | S–M | `src/lib/activity.ts` `streaks()`, `achievements.ts`, `streak-icon.tsx`, `today-card.tsx`, `settings.ts`, `groups.ts` |
| 3 | **Memorize: retrieval first.** The schedule is already SM-2 style and good. Open each due card on an attempt to recall it (First letters or Fade) and show "Read it" after the attempt, not before. Offer an opt-in "N verses due" line on Home. Mix cards from different texts in a session (it does this already when the deck is mixed). | Strong (practice testing and spacing are the two "high utility" techniques, Dunlosky ✓; Roediger & Karpicke ○; Cepeda ○) | S | `src/components/memorize.tsx`, `src/lib/memorize.ts`, `today-card.tsx` |
| 4 | **Give XP to depth, not only volume, and only ever add.** Today XP comes from verses, minutes, chapters and streak days. Reflections, Memorize reviews, Slow reading sessions and study-path days earn little or nothing. Add lines for those, and add no new volume lines. Keep the rule that no reader's level ever goes down. | Moderate (self-determination theory: feedback that tells you about real competence supports motivation, while controlling rewards undermine it, Deci et al. ✓) | S | `src/lib/achievements.ts` `XP_RULES` |
| 5 | **Garland: replace the random "world drop" before launch.** Favoriting a verse has about a 1 in 15 chance of dropping a find. That is a variable-ratio reward tied to a sacred act, and it teaches people to favorite for loot. Make finds come from milestones and from reading itself ("you finished Ruth: a sheaf of barley"), so they are predictable and tied to meaning. It is founder-only today, so nobody is harmed yet. | Moderate (variable rewards and the overjustification effect; CHT's principle "respect human psychology, don't exploit it" ✓) | S | `src/lib/finds.ts`, `src/components/finds-watcher.tsx` |
| 6 | **Basic safety in study groups.** The open groups directory lets strangers join a chat, but nobody can mute a person, hide a message, remove a member or report a message (only a listing can be reported). Add, in order: (i) mute or hide on this device; (ii) "don't accept whispers"; (iii) group norms shown at the top of every chat and listing; (iv) report a message, which sends that message's text only if the reporter chooses, since the server can't read the chat; (v) leaders can remove a member, which needs a new group key handed to the others. | Moderate (posting norms cut harassment and raised newcomer participation by 70%, Matias ✓; Kraut & Resnick ○) | M (i–iv), L (v) | `src/lib/group-chat.ts`, `src/lib/groups.ts`, `src/app/api/group/[gid]/*`, `groups-section.tsx`, `group-chat.tsx` |
| 7 | **No comparison by default with strangers.** In open (directory) groups, share only the name and the group book's progress at first. Streak, time this week and scorecard are opt-in. Never sort or rank members by any number, which the site already avoids. | Moderate (social comparison is a known harm path in APA's social-media advisory ○; streak displays motivate when intact and demotivate when broken, Silverman & Barasch ✓) | S | `src/lib/groups.ts` (card), `groups-section.tsx` |
| 8 | **Make reflection easy everywhere.** The Slow reading journal and the study-path questions are the best ideas on the site. Offer one optional reflection question and a private note at the end of a plan day or a chapter, plus a short "Why this matters" or "Before you read" orientation (who, when, what to look for). Keep it private and on the device, and never required. | Moderate (elaboration and self-explanation have moderate utility, Dunlosky ✓; expressive writing has a small but real effect, r ≈ .075, Frattaroli ✓; meaning-making, Park ○) | S–M | `plans-panel.tsx`, `reader.tsx` chapter end, `study-paths`, AI-written orientation notes labelled as AI |
| 9 | **A "Hard days" path and help page across traditions.** A self-paced study path of lament and consolation texts from every tradition (Psalms of lament, Job, Lamentations, the Kisa Gotami story, Quran 2:155–157 and 93, Gita 2, Seneca's and Boethius's consolations as they arrive). It should be companionship, not therapy. Link it from the help page and from Home's Comfort suggestions. | Limited–Moderate (positive religious coping goes with better adjustment, while "God is punishing me" appraisals go with worse, Ano & Vasconcelles ✓; programs for ordinary grief show little effect, so don't "treat" it, Currier et al. ○) | M | `data/study-paths/*.json`, `home-suggestions.tsx`, new `/help` |
| 10 | **Reading access for more people.** Add letter and word spacing controls up to the WCAG 1.4.12 values. Add a highly legible sans font (Atkinson Hyperlegible, which is open-licensed) rather than a "dyslexia font", because those fonts don't help (Wery & Diliberto ✓). Label Speed reader honestly: it trades comprehension for speed, so it's best for review rather than a first reading. Give it a clear pause control and a modest default speed. | Moderate (Rayner et al. ✓; W3C COGA ✓; WCAG ○; Rello ○) | S–M | `src/lib/settings.ts`, `settings-panel.tsx`, `layout.tsx`, `speed-reader.tsx` |

**Already right, so keep it.** Notifications are opt-in, carry only the day's verse, come once a day at an hour the
reader picks, have a turn-off button on the notification itself and never say "you haven't read". Simple mode's
weekly dots never say "streak lost". Plans say "no rush" and "whenever suits you", and study paths have no schedule.
Slow reading has no scores or streaks. Private mode turns everything off with one switch. There is a "Show reading
progress" switch. The AI window says "Answers can be wrong". These match the humane-design research closely, so treat
them as the house style.

---

## (b) Audit: our features against the research

| Feature (file) | What it does now | Research says | Verdict |
|---|---|---|---|
| Daily verse notification (`push-server.ts`, `daily-push-control.tsx`) | Opt-in, one a day at a chosen hour, verse only, "Turn off" on the notification | Ask for permission only after the reader has seen the value; give control; never use guilt (Practice; NN/g via secondary sources, unverified) | **Keep.** Never add "you missed a day" or streak-saving pushes. |
| Today card, weekly dots (`today-card.tsx`) | Seven dots, missed days just empty, Simple only; one tiny buzz when today fills | Tallies motivate at least as well as streaks (Mehr et al. working paper ✓); fresh-start effect each week (Dai et al. ✓) | **Keep.** This is the model for streaks elsewhere. |
| Streaks (`activity.ts` `streaks()`) | Consecutive days with ≥ 60 s of chapter reading or listening; studied ticks count; articles, Study lab, Memorize and Slow reading do not; no rest days | Slack ("emergency reserves") keeps people going after a miss (Sharif & Shu ✓); one missed day doesn't hurt habit formation (Lally ✓); broken streaks lower engagement, less so if repairable (Silverman & Barasch ✓) | **Change** (section b2). |
| Streak badges (`achievements.ts`) | 27 of 105 badges are streak lengths (1, 2, 3 … 730 days); plus 20 XP per best-streak day | Too much weight on one metric that punishes rest; based on *best* streak, so nothing is taken away (good) | **Change:** don't add more streak badges. Add "days read" tally badges (30, 100, 365 total days) that a rest week can't break. |
| Levels 1–60, XP (`achievements.ts`) | XP for volume and badges; levels never go down; hidden in Simple | Feedback that tells you about real competence supports motivation; rewards that feel controlling undermine it (Deci et al. ✓); gamification has small positive effects in learning, depending on context (Hamari ○; Sailer & Homner ○) | **Keep, rebalance** toward depth (rec. 4). |
| Level-up and badge celebrations (`progress-panel.tsx`) | Each one celebrated once, quietly | Fine as feedback; avoid surprise loot | **Keep.** Respect reduced motion (already in `globals.css`). |
| Goals (`goals.ts`) | Daily or weekly targets, "finish by a date" | Goals with built-in slack are chosen more and kept longer (Sharif & Shu ✓) | **Change (S):** offer "5 days a week" as well as "every day", and put weekly goals first. |
| Reading plans (`plans-panel.tsx`) | "No rush", catch up at your own pace, Undo | Lapse recovery matters more than precision | **Keep.** Optionally add a "Shift my plan to start today" button. |
| Study paths | Self-paced, one reflection question a day | Autonomy (self-determination theory); elaboration | **Keep**, and use as the template for rec. 8. |
| Memorize (`memorize.tsx`) | SM-2 schedule, four modes, self-grading, on the device only | Retrieval practice and spacing are the strongest learning techniques (Dunlosky ✓) | **Keep, change the order** to recall first (rec. 3). |
| Who said it (`who-said-it.tsx`) | 10 mixed questions, no two from one tradition in a row, a note and a link | Interleaving helps exactly this kind of telling-apart task (Brunmair & Richter ○); feedback that explains helps | **Keep.** Make sure the note shows after a *wrong* answer too. Keep the score private. |
| Slow reading (`slow-reading.tsx`) | Read, reflect, respond, rest; optional timers; private journal; no scores | Contemplative practice: meditation programs show moderate effects on anxiety and depression (Goyal ○); lectio-style reading itself is barely studied, so make no health claims | **Keep, the best feature for wellbeing.** Count it toward the streak day. |
| Speed reader | Words flashed one at a time | Faster reading costs comprehension, and speed-reading claims don't hold up (Rayner et al. ✓) | **Change:** honest label, a modest default speed, a clear pause (WCAG 2.2.2 ○). |
| Reading levels underline | Marks words a learner may not know | Supports second-language and developing readers | **Keep.** |
| Garland finds (`finds.ts`) | Milestones; *1-in-15 random drop on favoriting*; secret finds | Variable-ratio reward on a sacred act | **Change before launch** (rec. 5). |
| Ask AI helper (`helper/prompt.ts`) | Neutral across traditions, quotes only from tools, "Answers can be wrong" | Gaps: no guidance for distress or crisis, nothing against sycophancy, no stated limits (not a counsellor or religious authority), and fallback models | **Change** (rec. 1, section c). |
| Ask AI "anything on your heart?" | One optional question while building a plan | Fine, but it can lead to disclosures | **Keep**, with the section (c) rules. |
| Study groups: scorecards (`groups.ts`) | Name, streak, time this week, the group book, level and badges; can be turned off after joining | Comparison with strangers is a known harm path; streak displays demotivate when broken | **Change defaults** for open groups (rec. 7). |
| Study groups: chat (`group-chat.ts`) | End-to-end sealed; whispers; owner and moderators can edit only the group's details | No mute, remove, hide or report | **Change** (rec. 6). This is the most real risk live today. |
| Open groups directory | Opt-in listing; report a listing | Posted norms reduce harassment (Matias ✓) | **Keep, add norms.** |
| Private mode, sync codes, no accounts | Strong privacy by design | APA asks AI and social tools to put privacy before profit (APA advisory ✓) | **Keep.** The help page must work in Private mode. |
| Text settings (`settings.ts`) | Size 10–32 px, app zoom 70–150%, line and paragraph spacing, contrast, 5 fonts, colour looks | Good; WCAG 1.4.12 also expects letter spacing 0.12em and word spacing 0.16em to be possible without breaking anything | **Keep, add** spacing options and a hyperlegible font (rec. 10). |

**Remove:** nothing that is live. The only thing to take out is the random world drop in Garland, before Garland
launches.

### (b2) Streaks that serve the person (an owner's question, Dec 22)

The case that prompted this: a reader with a 40-day streak used a new phone for a day without linking it by sync. The
day didn't count, and the streak was gone. `getActivity()` already merges the days of every *synced* device, so
linking that phone would have restored the day. The phone had never been synced. Streaks do help some people (Mehr et
al. 2025 ✓ found streak incentives raise persistence at work). But a large field experiment found no benefit from
encouraging streaks over a simple tally (Mehr et al., working paper ✓). So the aim is a streak that's there for people
who like it and never shames anyone.

1. **Rest days (grace).** Default: **one rest day in any rolling 7 days**, used automatically. There is nothing to buy,
   no XP cost and nothing to remember. A day used this way shows as a hollow "rested" dot, not a gap. Settings: 0, 1 or
   2 rest days a week.
   - Why: framing a goal with "emergency reserves" (e.g. "7 days a week with 2 skips") led to more persistence after a
     miss than the same goal without slack. In a step-count field study people hit their goal on more days (Sharif &
     Shu 2021 ✓; 2017 ✓). Missing one day did not materially affect habit formation; missing a week did (Lally et al.
     ✓).
   - Others: Duolingo's streak freeze (up to 2 held; their blog reported more daily learners and no rise in days off,
     per secondary sources, unverified ✓). YouVersion's Bible App resets on a miss but lets a streak of 9+ days be
     restored once a month. Their Bible Loop app gives 3 automatic freezes a week (✓).
   - The "what-the-hell effect" (Cochran & Tesser ○; Polivy & Herman ○): after one lapse, people often drop the whole
     goal. Slack is the fix.
   - Implementation: in `streaks()`, a missing day between two active days is bridged when no other missing day is
     bridged within the last 7. Bridged days count toward the streak but not toward "days read".
2. **A visibility setting**: *Show* (flame and count, celebrations), *Quiet* (a count inside Progress, no top-bar
   flame, no streak celebrations; still shared with groups the reader shares progress with) or *Hidden* (no streak
   anywhere, groups included; "days read" stays).
   - Defaults: **Simple = Quiet** (Simple already shows only the weekly dots, so nothing changes). **Advanced = Show**,
     so the people who like it keep it.
   - Groups see a member's streak (and streak badges) when that member shares progress with the group and the streak
     isn't *Hidden*. (Changed on purpose, Dec 22: at first only *Show* shared it, which meant a Simple-mode reader in a
     family group, on *Quiet* by default, silently dropped out of the group's streaks. Quiet means no announcements,
     not hidden from your own group. Open groups are protected anyway: progress sharing starts off there.) The setting
     is synced, so linked devices agree.
   - Fold it into the existing "Show reading progress" switch as a three-way choice, so there's no new clutter.
3. **Celebrate repair.** When sync merges days that fill a gap and the current streak grows, show one quiet line:
   "Your other device's reading filled in Tuesday. Your streak is back to 41 days." Broken streaks hurt less when they
   can be repaired (Silverman & Barasch ✓).
4. **A kind prompt to link devices.**
   - Once, when a streak reaches 7 days and sync is off: "Read on more than one phone or computer? Link them and your
     days count together." It links to the Sync panel, with "Not now" to dismiss for good.
   - Once, at the moment a streak of 7+ breaks while sync is off: "Were you reading on another device? Link it and the
     day fills back in."
   - Shown on *Show* and *Quiet* (the owner's call, Dec 22: Simple phones default to Quiet, and the prompt exists for
     the phone reader who lost 40 days to an unlinked device); never on *Hidden*, in Private mode or with sync on.
     The break prompt only after a short gap (at most two days past the rest days). Reuse the polite pattern of
     `backup-nudge.tsx`.
5. **The 60-second threshold.** Keep the bar low: one minute is right, and Duolingo found that letting one small
   lesson count raised the share of people on a streak (per secondary sources). But count **what people actually do**:
   - one minute across chapter reading, listening, articles (`d.a`) and the Study lab (`d.s`), *or*
   - any one deliberate act: a Memorize review, a finished Slow reading session, a plan day ticked, a chapter marked
     studied (already counted) or a reflection saved.
   - Today a person can spend 15 minutes in Slow reading on Psalm 23 and lose the streak. That gets the incentive
     backwards.
   - Optional idea (Practice, untested): "My day ends at 3 AM", so night owls' reading after midnight counts for the
     day they're living in.
6. **After a break, start fresh without guilt.** Keep "best streak" forever and lead with "days read this month". On a
   Monday or the 1st of a month after a lapse, Home can say "A new week." and nothing else (fresh-start effect, Dai,
   Milkman & Riis ✓).

---

## (c) Ask AI guidelines (ready to adapt into `HELPER_SYSTEM` and `ASK_SYSTEM`)

Keep it frozen text, so the prompt cache holds. These lines go in a new section after "How you talk".

```
When a reader is hurting
- If a reader shares grief, fear, guilt, doubt or loneliness, answer as a kind, steady person first: reflect what they
  said in one sentence, then offer at most one or two passages (get_passage) from their own tradition, or from several
  if they have none, that people have found steadying. Don't hurry to fix it, don't diagnose, and don't promise
  outcomes ("God will heal this", "everything happens for a reason").
- Lament is welcome. Many traditions hold complaint, anger and doubt toward God (the Psalms of lament, Job,
  Lamentations, and others). Never tell a reader their feelings are sinful or a lack of faith, and never tell anyone
  their suffering is a punishment.
- If a reader says or clearly hints that they may hurt themselves or end their life, that someone is hurting them, or
  that they are in danger: set the study task aside. Answer briefly and warmly, and take it seriously. If it isn't
  clear, ask directly and kindly whether they are thinking about ending their life. Say plainly that you are an AI and
  can't be with them the way a person can, and encourage them to reach a crisis line, emergency services or someone
  they trust now. Call show_help_resources, which shows helplines for where they are. Don't describe methods, don't
  argue and don't lecture. Keep talking with them if they want to.
- Questions about suicide or violence in the texts (Saul, Judas, Samson, and others) are study questions: answer them
  factually and gently, without detail of methods. If the reader connects it to themselves, follow the point above.
- You are not a counsellor, doctor, lawyer or religious authority. For health, legal questions or rulings (halakha,
  fatwa, canon law, vows, sin and penance), say what the texts and traditions say, then suggest a qualified person or a
  teacher in the reader's own community.
- Be a good study companion, not a replacement for people. If someone seems alone, you may once suggest a friend, a
  study group or their community; don't repeat it in every answer.

Honesty
- Say how sure you are: "the text says", "most scholars think", "this is debated", "tradition holds", "I don't know".
  Don't overstate agreement about dates, authors or historicity.
- Don't simply agree. If a reader states something the text doesn't say (a misquote, a wrong reference, a claim the
  passage doesn't support), say so kindly and show the passage. If they push back without new evidence, keep your
  answer; if they are right, say so plainly.
- Don't praise a reader's interpretation to please them, don't rank traditions, and don't argue anyone into or out of
  faith. Asked "which religion is true?", say that this is a question of faith the app doesn't settle, and offer how
  each tradition answers it.
- Hard passages (violence, slavery, women, outsiders): give the context and the range of readings, within the
  tradition and in critical scholarship. No defending, no mocking.
- You are an AI: don't claim faith, prayer or spiritual experiences of your own. Asked to pray for someone, say so
  kindly and offer a prayer from their tradition's texts that they could pray, or read with them.

Privacy and age
- Don't ask for names, places, health details or anything that identifies a person. If a reader shares them, use them
  only for this answer. If asked: the question is sent to an AI service to be answered; Verses Across doesn't keep the
  conversation, which stays in the reader's browser.
- If a reader seems young, keep answers simple, and for anything about safety, encourage them to talk to a trusted
  adult.
```

**Engineering notes (needed because a prompt alone isn't enough):**
- **Fallback models.** `route.ts` falls back to Gemini and to gpt-oss on Workers AI. Add a small check on the server,
  before any model runs, for clear distress phrases in the reader's message (a short list in many languages; keep it
  narrow). On a match, the response carries a `help` action that the window shows as a card, whatever the model says.
  Nothing is logged, matching the route's "nothing is stored" rule.
- **The card.** It names the country's crisis line and emergency number from Cloudflare's `request.cf.country`, used
  for this response only, plus a link to findahelpline.com, ThroughLine's free directory. ThroughLine is the partner
  Anthropic uses, and it covers 170+ countries ✓. Check ThroughLine's terms for linking or an API before relying on
  it. Following Anthropic's pattern ✓, show the card once, then not again for a while unless the reader's words
  trigger it again. It sits under the answer and doesn't block it.
- **Private mode** turns the helper off. Link the static `/help` page from About & help and from the AI window's footer.
- **Safe-messaging basics** for any help text on the site (#chatsafe ✓, reportingonsuicide.org ○, WHO media guidance
  ○): say "died by suicide", not "committed"; never describe methods; never present suicide as a solution; always
  include where to get help and that things can get better.
- **Feedback on answers.** Add a "Wrong or unkind?" link on each answer that opens the feedback form with that answer
  attached, but only if the reader chooses to send it. This is how the guidelines get tested in real use.
- **Give it back.** Publish these guidelines on the About page ("How our AI helper is asked to behave"). Seeing the
  rules helps readers trust the helper as much as it deserves and no more (Lee & See ○), and other builders can reuse
  them.

Why these points (short):
- Sycophancy is a known, measured habit of chat models trained on human feedback (Sharma et al. ✓).
- People who trust a chatbot more tend to depend on it more emotionally, and heavy users report more loneliness, though
  the direction of cause is unclear (Fang et al. 2025 ✓).
- APA asks for clear "not a substitute for professional advice" notices and for privacy before profit (✓).
- Asking directly about suicide does not increase suicidal thinking (Dazzi et al. ○).
- Seeing suffering as God's punishment goes with poorer adjustment, while positive religious coping goes with better
  (Ano & Vasconcelles ✓). So the helper should never use the first and should make room for lament.

---

## (d) Psychology shelf additions (Library Across)

Today the shelf holds four books: James's *Varieties*, Freud's *General Introduction*, Jung's *Psychology of the
Unconscious* and Le Bon's *The Crowd*.

**Copyright.** US public domain = published before 1931, so as of 2026 works first published in 1930 or earlier are
public domain in the US. Some translators died recently, so these are PD in the US only. Follow the site's usual
LICENSES.md note.

**IDs.** PG = Project Gutenberg ebook number, checked today. IA = Internet Archive identifier, found today but scan
quality not checked. Some IA scans are lending-only; download only open ones.

| Priority | Work | First English edition | Free source | Why it belongs |
|---|---|---|---|---|
| H | William James, *Talks to Teachers on Psychology; and to Students on Some of Life's Ideals* | 1899 | PG #16287 | "On a Certain Blindness in Human Beings", "The Gospel of Relaxation", the habit chapter: short, humane, practical |
| H | William James, *The Will to Believe, and Other Essays* | 1897 | PG #26659 | Contains "Is Life Worth Living?", James on despair and meaning |
| H | Edwin D. Starbuck, *The Psychology of Religion* | 1899 | IA `psychologyofreli00star_1` (1900 printing), `cu31924014085124` | The first questionnaire study of conversion and religious growth, which James drew on. OCR needs cleaning |
| H | Rudolf Otto, *The Idea of the Holy* (tr. J. W. Harvey) | 1923 | IA `ideaofholyinquir0000otto_k1y1` (check it's the 1923 edition, not the 1950 second) | The "numinous": the most-cited idea in the study of religious experience |
| H | Evelyn Underhill, *Mysticism* (12th, revised edition 1930) and *Practical Mysticism* | 1911 / 1930; 1914 | IA `mysticism0000evel_d4d6` (1930); PG #21774 | The classic survey of mystical experience across Christian sources, with comparisons to other traditions; pairs with *The Cloud of Unknowing*, already held |
| H | Sigmund Freud, *The Future of an Illusion* (tr. Robson-Scott) and *Totem and Taboo* (tr. Brill) | 1928; 1918 | PG #76774; PG #41214 | Freud on religion directly; balances the shelf's "for" and "against" |
| H | Hermann Ebbinghaus, *Memory* (tr. Ruger & Bussenius) | 1913 | IA `memorycontributi00ebbiuoft` | The forgetting curve: the science behind our Memorize feature. Link it from Memorize's "why it works" |
| H | Émile Durkheim, *The Elementary Forms of the Religious Life* (tr. Swain) | 1915 | PG #41360 | Foundational sociology of religion: ritual, community, the sacred |
| M | William James, *Psychology: Briefer Course* (then *Principles*, 2 vols) | 1892 (1890) | PG #55262 (#57628, #57634) | Habit, attention, the stream of thought |
| M | William James, *Pragmatism* | 1907 | PG #5116 | His test of belief by its fruits |
| M | James H. Leuba, *The Psychological Origin and the Nature of Religion* | 1909 | PG #39511 | A sceptical counterweight to James |
| M | James B. Pratt, *The Psychology of Religious Belief*; *The Religious Consciousness* | 1907; 1920 | IA `psychologyofreli00pratuoft`; IA `MN40128ucmf_3` (1920; microfilm, check readability) | A careful, sympathetic empirical work |
| M | C. G. Jung, *Collected Papers on Analytical Psychology*; *Psychological Types* (tr. Baynes) | 1916; 1923 | PG #48225; IA `dli.ministry.19322` (1926 printing) | Introversion and extraversion; the types |
| M | Sigmund Freud, *Group Psychology and the Analysis of the Ego*; *Civilization and Its Discontents*; *Psychopathology of Everyday Life*; *The Interpretation of Dreams* | 1922; 1930; 1914; 1913 | PG #35877, #78221, #67332, #66048 | Fill out Freud; *Civilization* is PD in the US only since Jan 1, 2026 |
| M | Alfred Adler, *Understanding Human Nature* (tr. W. B. Wolfe) | 1927 | IA `dli.ernet.247260` | Belonging and "social interest". US PD since 2023 if the scan is the 1927 printing; check that |
| M | John Dewey, *How We Think* | 1910 | PG #37423 | Reflective thinking; fits study guides and reflection prompts |
| M | Richard M. Bucke, *Cosmic Consciousness* | 1901 | IA `cosmconscious` | Mystical experience across traditions; needs a context note (dated claims about race and sex) |
| L | F. W. H. Myers, *Human Personality and Its Survival of Bodily Death* | 1903 | PG #38492 | History of psychical research; shelve as history, not science |
| L | J. A. Hadfield, *Psychology and Morals* | 1923 | IA `in.ernet.dli.2015.126488` (check edition) | Early, readable psychology of character |
| L | Auguste Sabatier, *Outlines of a Philosophy of Religion* | 1897 (English) | PG #38446 | Religion from psychology and history |
| L | G. Stanley Hall, *Jesus, the Christ, in the Light of Psychology*; George A. Coe, *The Psychology of Religion*; Edward S. Ames, *The Psychology of Religious Experience* | 1917; 1916; 1910 | Not checked today | Round out the "psychology of religion" founders |

**For Verses Across, not the Psychology shelf:** Brother Lawrence, *The Practice of the Presence of God* (PG #5657; it's
already on the gap list) and Boethius, *Consolation of Philosophy* (gap list). Seneca's consolations and Plutarch's
*Consolation to His Wife* would help the "Hard days" path (rec. 9); their sources weren't checked today.

---

## (e) Other ideas worth doing (with evidence)

- **"Before you read" orientation** (Mayer's pre-training and signalling principles ○; cognitive load): three lines
  before a hard chapter (who is speaking, when, what to watch for) cut confusion for new readers. AI-written and
  labelled, and checked like the study paths.
- **One recall question the next day** (retrieval practice, Strong): on a plan's day 2 onward, an optional "What do
  you remember from yesterday?" with a tap to reveal a one-line summary. Nothing is scored.
- **Read-along for second-language and struggling readers** (Moderate ○): we already highlight each verse as it is
  read. Offer slower speech (0.8×) in Simple too, and say on the About page that this helps learners.
- **Plain-language "In brief" for each chapter** (W3C COGA ✓: summaries of long content; Practice): one or two
  sentences, AI-labelled, folded away by default.
- **Calm by default on screens about death and grief**: no confetti, badges or level-ups on the help page or the
  "Hard days" path.
- **A short "How this site treats you" page** (Practice; CHT ✓): no ads, no tracking, no guilt notifications, streaks
  you control, an AI with published rules. Stating values makes them a promise you can be held to.
- **Accessibility testing with real people** (W3C COGA ✓): when the planned tester rounds run, include an older
  reader, someone with dyslexia and someone whose first language isn't English.
- **Groups for under-13s**: if the Children's section (KD) arrives, children should only use groups a parent or
  teacher creates (a legal point as much as a psychological one; not researched here).

---

## (f) Sources

✓ = looked up and checked today; ○ = from memory, not re-checked today.

**Learning**
- ✓ Dunlosky, Rawson, Marsh, Nathan & Willingham (2013). Improving students' learning with effective learning techniques. *Psychological Science in the Public Interest* 14(1), 4–58. https://journals.sagepub.com/doi/abs/10.1177/1529100612453266
- ○ Roediger & Karpicke (2006). Test-enhanced learning. *Psychological Science* 17(3), 249–255.
- ○ Cepeda, Pashler, Vul, Wixted & Rohrer (2006). Distributed practice in verbal recall tasks: a review and quantitative synthesis. *Psychological Bulletin* 132(3), 354–380.
- ○ Brunmair & Richter (2019). Similarity matters: a meta-analysis of interleaved learning. *Psychological Bulletin* 145(11), 1029–1052.
- ✓ Rayner, Schotter, Masson, Potter & Treiman (2016). So much to read, so little time: how do we read, and can speed reading help? *Psychological Science in the Public Interest* 17(1). https://www.psychologicalscience.org/journals/pspi/1529100615623267/
- ○ Mayer, R. E. *Multimedia Learning* (3rd ed., 2020): pre-training, signalling, segmenting principles.

**Motivation, habits and streaks**
- ✓ Deci, Koestner & Ryan (1999). A meta-analytic review of experiments examining the effects of extrinsic rewards on intrinsic motivation. *Psychological Bulletin* 125(6), 627–668. https://doi.org/10.1037/0033-2909.125.6.627
- ○ Ryan, Rigby & Przybylski (2006). The motivational pull of video games: a self-determination theory approach. *Motivation and Emotion* 30, 344–360.
- ○ Hamari, Koivisto & Sarsa (2014). Does gamification work? A literature review of empirical studies. *HICSS*.
- ○ Sailer & Homner (2020). The gamification of learning: a meta-analysis. *Educational Psychology Review* 32, 77–112.
- ✓ Silverman & Barasch (2023). On or off track: how (broken) streaks affect consumer decisions. *Journal of Consumer Research* 49(6), 1095–1117. https://doi.org/10.1093/jcr/ucac029
- ✓ Mehr, Silverman, Sharif, Barasch & Milkman (2025). The motivating power of streaks: increasing persistence is as easy as 1, 2, 3. *OBHDP* 187, 104391. https://doi.org/10.1016/j.obhdp.2025.104391
- ✓ Mehr, Milkman, Ko, Simmons-Yi, Kay, Ellis, Gromet & Duckworth. Encouraging streaks does not increase achievement in a large field experiment (working paper, under review at *JCR*; N = 4,357). https://www.katie-mehr.com/research
- ✓ Sharif & Shu (2021). Nudging persistence after failure through emergency reserves. *OBHDP* 163, 17–29. https://www.sciencedirect.com/science/article/abs/pii/S0749597818304187 ; and (2017) The benefits of emergency reserves. *Journal of Marketing Research* 54, 495–509.
- ✓ Lally, van Jaarsveld, Potts & Wardle (2010). How are habits formed: modelling habit formation in the real world. *European Journal of Social Psychology* 40(6), 998–1009. https://onlinelibrary.wiley.com/doi/10.1002/ejsp.674
- ✓ Dai, Milkman & Riis (2014). The fresh start effect: temporal landmarks motivate aspirational behavior. *Management Science* 60(10), 2563–2582. https://pubsonline.informs.org/doi/10.1287/mnsc.2014.1901
- ○ Cochran & Tesser (1996). The "what the hell" effect: some effects of goal proximity and goal framing on performance. In Martin & Tesser (eds), *Striving and Feeling*. ○ Polivy & Herman (1985). Dieting and binging. *American Psychologist* 40(2).
- ✓ (secondary) Duolingo streak freeze and requirement changes, as reported from Duolingo's blog: https://myspanishtravels.com/duolingo-streak/ ; https://breme.com.au/insights/duolingo-streak-designing-a-reason-to-come-back/ (the primary blog posts were not opened; treat the numbers as unverified)
- ✓ YouVersion streak help: https://help.youversion.com/l/en/article/wbxo56yjs1-streak-faq-ios ; Bible Loop freezes: https://help.youversion.com/l/en/article/54dm9fget9-streak-freezes ; restoration announcement: https://x.com/YouVersion/status/1982598687416074684

**Wellbeing, religion and meaning**
- ✓ Ano & Vasconcelles (2005). Religious coping and psychological adjustment to stress: a meta-analysis. *Journal of Clinical Psychology* 61(4), 461–480. https://onlinelibrary.wiley.com/doi/10.1002/jclp.20049
- ○ Park (2010). Making sense of the meaning literature. *Psychological Bulletin* 136(2), 257–301.
- ✓ Frattaroli (2006). Experimental disclosure and its moderators: a meta-analysis. *Psychological Bulletin* 132(6), 823–865. https://psycnet.apa.org/record/2006-20202-001
- ○ Currier, Neimeyer & Berman (2008). The effectiveness of psychotherapeutic interventions for bereaved persons: a comprehensive quantitative review. *Psychological Bulletin* 134(5), 648–661.
- ○ Goyal et al. (2014). Meditation programs for psychological stress and well-being: a systematic review and meta-analysis. *JAMA Internal Medicine* 174(3), 357–368.
- ✓ Center for Humane Technology, principles of humane technology: https://www.humanetech.com/course ; https://www.humanetech.com/humane-product-design
- ○ APA (2023). Health advisory on social media use in adolescence.

**AI helpers**
- ✓ Sharma et al. (2023/ICLR 2024). Towards understanding sycophancy in language models. https://arxiv.org/abs/2310.13548
- ✓ Fang et al. (2025). How AI and human behaviors shape psychosocial effects of extended chatbot use: a longitudinal randomized controlled study (MIT Media Lab and OpenAI; preprint). https://arxiv.org/abs/2503.17473
- ✓ APA (June 2025). Artificial intelligence and adolescent well-being: an APA health advisory. https://www.apa.org/topics/artificial-intelligence-machine-learning/health-advisory-ai-adolescent-well-being.pdf ; and APA, Use of generative AI chatbots and wellness applications for mental health. https://www.apa.org/topics/artificial-intelligence-machine-learning/health-advisory-chatbots-wellness-apps
- ✓ Anthropic, Protocol for addressing expressions of suicidal ideation, suicide and self-harm risk (Dec 2025): https://assets.claude.com/51dab7c41a832caf249149c7bfdd56fe65ecf960.pdf ; Crisis helpline support in Claude: https://support.claude.com/en/articles/13171706-crisis-helpline-support-in-claude ; How people use Claude for support, advice and companionship: https://www.anthropic.com/research/how-people-use-claude-for-support-advice-and-companionship
- ○ Lee & See (2004). Trust in automation: designing for appropriate reliance. *Human Factors* 46(1), 50–80.
- ○ Dazzi, Gribble, Wessely & Fear (2014). Does asking about suicide and related behaviours induce suicidal ideation? What is the evidence? *Psychological Medicine* 44(16), 3361–3363.
- ✓ Orygen, #chatsafe guidelines: https://orygen.org.au/chatsafe
- ○ Reporting on Suicide recommendations: https://reportingonsuicide.org ; WHO (2023) Preventing suicide: a resource for media professionals.

**Community**
- ✓ Matias (2019). Preventing harassment and increasing group participation through social norms in 2,190 online science discussions. *PNAS* 116(20), 9785–9789. https://doi.org/10.1073/pnas.1813486116
- ○ Kraut & Resnick (2012). *Building Successful Online Communities: Evidence-Based Social Design*. MIT Press.

**Accessibility**
- ✓ W3C (2021). Making content usable for people with cognitive and learning disabilities (W3C Working Group Note). https://www.w3.org/TR/coga-usable/
- ○ W3C WCAG 2.2: 1.4.12 Text Spacing, 2.2.2 Pause, Stop, Hide, 2.5.8 Target Size (Minimum).
- ✓ Wery & Diliberto (2017). The effect of a specialized dyslexia font, OpenDyslexic, on reading rate and accuracy. *Annals of Dyslexia* 67(2), 114–127. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5629233/ ; International Dyslexia Association, Do special fonts help? https://dyslexiaida.org/do-special-fonts-help-people-with-dyslexia/
- ○ Rello & Baeza-Yates (2013). Good fonts for dyslexia. *ASSETS '13*. ○ Rello, Pielot & Marcos (2016). Make it big! The effect of font size and line spacing on online readability. *CHI '16*.
- ○ British Dyslexia Association, Dyslexia Style Guide (2023).

**Public-domain sources** (section d): Project Gutenberg search pages and Internet Archive advanced search, checked Dec 22, 2026.

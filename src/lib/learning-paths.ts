/**
 * My learning paths (private lab, hub d5c84c05). Plain data and small pure helpers, read only by the private page
 * (src/components/learning-paths-view.tsx, loaded after the Founder gate), so none of it reaches a public bundle.
 *
 * A path has a goal, stages, weeks and 3-6 concrete tasks a week, each saying what to do and for about how long, plus a
 * weekly self-check. Tasks are written as a number of sessions, so the pace can change: Standard spreads one week of
 * the plan over 7 days (with rest days), Accelerated over 4 days (so a stage takes a little over half the weeks).
 *
 * Materials are free and legal only, linked (never copied): public-domain books, open courses, government guides.
 * Each link was opened before it went in (Dec 6, 2026); a few sites refuse scripted checks and are known homepages.
 * Paths on money, tax or property carry a one-line `notice` (general information, not advice).
 *
 * Progress lives in the lab's earned store (lab-badges.ts va-lab-earned:v1, synced entry by entry as the "lab" area),
 * as plain string values under "lp:" keys, so older clients carry them as they are (the same way they carry the
 * Articles' badge ids): see the KEYS below. Tick keys use stage, week and task positions: add new weeks and tasks at
 * the end of a stage or path, so existing ticks keep pointing at the same task.
 * Old Safari safe: no .at, no structuredClone, no flatMap needed.
 */
import { ymd } from "./local-day";

import { FRENCH_READER, SPANISH_READER, type StoryReader } from "./reader-guides";

export type Material = { title: string; url: string; why: string };
export type Week = { title: string; tasks: string[]; check: string };
export type Stage = { title: string; weeks: Week[] };
export type Area = "language" | "music" | "history" | "hands" | "project" | "life";
export type LearningPath = {
  id: string;
  name: string;
  icon: string;
  area: Area;
  goal: string;
  /** a suggestion that fits alongside the paths asked for (shown as "Suggested") */
  suggested?: boolean;
  /** a path made on this page ("Add your own path") */
  own?: boolean;
  /** a short line shown with the path (general information, not advice) */
  notice?: string;
  /** a school reader of public-domain stories in the library, with study guides (reader-guides.ts) */
  readers?: StoryReader;
  materials: Material[];
  stages: Stage[];
};

export type Pace = "standard" | "accelerated";
export const PACES: Record<Pace, { name: string; days: number; note: string }> = {
  standard: { name: "Standard", days: 7, note: "One week of the plan each week, with rest days." },
  accelerated: { name: "Accelerated", days: 4, note: "One week of the plan every 4 days: most days have something, and each stage takes a little over half the weeks." },
};
/** Calendar weeks a stage of `n` plan weeks takes at a pace. */
export const calendarWeeks = (n: number, pace: Pace) => Math.max(1, Math.ceil((n * PACES[pace].days) / 7));

/* ---------------- the paths ---------------- */

const W = (title: string, tasks: string[], check: string): Week => ({ title, tasks, check });

const NOT_ADVICE = "General information, not tax, legal or financial advice; rules vary by state.";

const LT = { title: "Language Transfer", url: "https://www.languagetransfer.org/", why: "Free audio courses that teach you to build sentences by thinking them through, not by memorising lists." };
const GUT = { title: "Project Gutenberg", url: "https://www.gutenberg.org/", why: "Free public-domain books, the classics included; search by title or author." };

export const PATHS: LearningPath[] = [
  {
    id: "spanish",
    name: "Spanish",
    icon: "🗣️",
    area: "language",
    goal: "Hold a slow, simple conversation about yourself, your day and your plans, and read a short easy story.",
    readers: SPANISH_READER,
    materials: [
      { ...LT, why: "Its free Complete Spanish course is the spine of the first stages: short tracks you answer aloud." },
      { title: "Dreaming Spanish", url: "https://www.dreamingspanish.com/", why: "Free videos sorted by level (superbeginner up), for easy listening you can mostly follow." },
      { title: "Coffee Break Languages", url: "https://coffeebreaklanguages.com/", why: "Free podcast lessons for beginners, good for walks and drives." },
      { title: "Wiktionary", url: "https://en.wiktionary.org/", why: "Free dictionary with pronunciation and full verb tables for Spanish words." },
      { title: "Spanish books on Project Gutenberg", url: "https://www.gutenberg.org/browse/languages/es", why: "Public-domain books in Spanish for the reading weeks." },
      { title: "Spanish Wikisource", url: "https://es.wikisource.org/", why: "Free Spanish texts: poems, stories and fables, many short." },
    ],
    stages: [
      {
        title: "Sounds and first words",
        weeks: [
          W("Sounds and greetings", [
            "Learn the five vowel sounds (a, e, i, o, u) and the letters that differ from English (j, ll, ñ, r and rr, a silent h). Say each with an example word: 2 sessions of 20 minutes.",
            "Learn 15 greetings and courtesy phrases (hola, buenos días, ¿cómo estás?, me llamo…, mucho gusto, gracias, por favor, perdón, hasta luego). Write them on cards and quiz yourself both ways: 3 sessions of 15 minutes.",
            "Do the first 3 tracks of Language Transfer's Complete Spanish, pausing to answer aloud before the speaker does (about 30 minutes).",
            "Count to 20 aloud, then say your phone number in Spanish (10 minutes, twice).",
          ], "Can you greet someone, give your name and ask theirs without looking?"),
          W("Ser, estar and who you are", [
            "Learn the present tense of ser and estar, all six forms of each. Write both tables from memory 3 times this week (10 minutes each).",
            "Write 6 sentences about yourself: your name, where you're from, your work, how you feel today (soy…, estoy…). Read them aloud until they come easily (20 minutes).",
            "Learn 30 everyday nouns with el or la (house, car, water, food, work, family, friend, day…). Quiz yourself in 3 sessions of 15 minutes.",
            "Language Transfer tracks 4 to 10, answering aloud (about 45 minutes over the week).",
          ], "Can you say when you'd use soy and when estoy, with one example each?"),
          W("The 20 most common verbs", [
            "Learn and say aloud the present tense of the 20 most common verbs: ser, estar, tener, hacer, ir, poder, decir, querer, ver, dar, saber, llegar, pasar, deber, poner, parecer, quedar, creer, hablar, llevar. Quiz yourself with the list: 4 sessions of 20 minutes.",
            "Learn the regular -ar, -er and -ir endings and write out 5 new regular verbs of each kind (20 minutes).",
            "Write 10 sentences about your normal week using at least 8 of the 20 verbs; read them aloud (25 minutes).",
            "Language Transfer tracks 11 to 18 (about 45 minutes over the week).",
          ], "Pick 5 verbs from the list at random: can you say all six forms of each in under a minute?"),
        ],
      },
      {
        title: "Building sentences",
        weeks: [
          W("Numbers, time and your day", [
            "Learn the numbers to 100, the days of the week and the months. Say today's date and three birthdays aloud (2 sessions of 15 minutes).",
            "Learn to tell the time (es la una, son las tres y media) and 10 daily-routine verbs (levantarse, desayunar, trabajar, volver, acostarse…). 2 sessions of 20 minutes.",
            "Describe a normal day in 8 sentences with times (A las siete me levanto…). Say it aloud without the page by the end of the week.",
            "Watch 3 superbeginner videos on Dreaming Spanish (about 15 minutes each) without subtitles; note 5 words you caught.",
          ], "Can you tell someone what you do on a normal day, with the times, in 8 sentences?"),
          W("Questions and likes", [
            "Learn the question words (qué, quién, dónde, cuándo, cómo, cuánto, por qué) and write 10 questions you'd really ask someone (20 minutes).",
            "Learn how gustar works (me gusta, me gustan, no me gusta nada) and say 10 true things you like and don't like (2 sessions of 15 minutes).",
            "Answer your own 10 questions aloud, then record yourself asking and answering 5 of them (20 minutes).",
            "Language Transfer tracks 19 to 28 (about 50 minutes over the week).",
          ], "Can you ask 5 questions and answer them without stopping to build each sentence?"),
          W("Plans: ir a + infinitive", [
            "Learn the near future (voy a comer, vamos a ver) and write 8 sentences about this weekend and next month (20 minutes).",
            "Learn 20 words for places and getting around (store, bank, church, street, left, right, near, far…). Quiz in 3 sessions of 10 minutes.",
            "Give directions aloud from your home to a nearby place, in 6 steps (15 minutes, twice).",
            "Listen to 2 Coffee Break Spanish lessons (about 20 minutes each) and repeat the key phrases.",
          ], "Can you say three plans for next week and how to get from your home to the store?"),
        ],
      },
      {
        title: "Past, reading and a real conversation",
        weeks: [
          W("Talking about the past", [
            "Learn the preterite of regular -ar, -er and -ir verbs, and of ser and ir (the same forms: fui, fuiste, fue…), tener and hacer. 3 sessions of 20 minutes.",
            "Write 10 sentences about what you did yesterday and last weekend; read them aloud (25 minutes).",
            "Learn 10 time words for the past (ayer, anoche, la semana pasada, hace dos años…) and use each in a sentence (15 minutes).",
            "Language Transfer tracks 29 to 38 (about 50 minutes over the week).",
          ], "Can you tell the story of your last weekend in 8 sentences?"),
          W("Reading a short text", [
            "Pick a short text: a fable or poem on Spanish Wikisource, or the first page of an easy public-domain book. Read it once for the gist, then again with Wiktionary (2 sessions of 25 minutes).",
            "Make a list of 20 new words from it and quiz yourself both ways (3 sessions of 10 minutes).",
            "Read the text aloud twice, slowly, minding the vowels (15 minutes).",
            "Write a 5-sentence summary of it in Spanish (20 minutes).",
          ], "Can you retell what you read in 5 sentences, in Spanish?"),
          W("A real conversation", [
            "Prepare 10 things to say about yourself and 10 questions to ask; practise them aloud (2 sessions of 20 minutes).",
            "Record a 2-minute talk about your life, work and plans; listen back once and note 3 things to fix (25 minutes).",
            "Have one real 10-minute conversation with a Spanish speaker: a friend, a neighbour, a co-worker or a free language-exchange partner.",
            "Look back over the whole path: re-quiz the 20 verbs and your hardest 30 words (20 minutes).",
          ], "Did you get through 10 minutes of real conversation? What one thing would make the next one easier?"),
        ],
      },
    ],
  },
  {
    id: "french",
    name: "French",
    icon: "🥖",
    area: "language",
    goal: "Introduce yourself, talk about your day and your plans, follow slow French news, and read a short easy text.",
    readers: FRENCH_READER,
    materials: [
      { ...LT, why: "Its free Introduction to French course teaches you to build sentences by thinking them through." },
      { title: "TV5MONDE: Apprendre le français", url: "https://apprendre.tv5monde.com/", why: "Free lessons and exercises built on real video clips, sorted by level (A1 up)." },
      { title: "RFI: Français facile", url: "https://francaisfacile.rfi.fr/", why: "Free news in slow, simple French with transcripts (Journal en français facile)." },
      { title: "Coffee Break Languages", url: "https://coffeebreaklanguages.com/", why: "Free podcast lessons for beginners (Coffee Break French)." },
      { title: "Wiktionary", url: "https://en.wiktionary.org/", why: "Free dictionary with sound files and verb tables for French words." },
      { title: "French books on Project Gutenberg", url: "https://www.gutenberg.org/browse/languages/fr", why: "Public-domain books in French: La Fontaine's fables, short stories and more." },
      { title: "French Wikisource", url: "https://fr.wikisource.org/", why: "Free French texts, many short (fables, poems, tales)." },
    ],
    stages: [
      {
        title: "Sounds and first words",
        weeks: [
          W("Sounds and greetings", [
            "Learn the sounds that trip English speakers: the French u, the nasal vowels (an, in, on, un), the throat r, and the silent final letters. Say each with an example word: 2 sessions of 20 minutes.",
            "Learn 15 greetings and courtesy phrases (bonjour, bonsoir, salut, ça va ?, je m'appelle…, enchanté, merci, s'il vous plaît, pardon, au revoir). Cards, both ways: 3 sessions of 15 minutes.",
            "Do the first 3 tracks of Language Transfer's Introduction to French, answering aloud before the speaker (about 30 minutes).",
            "Count to 20 aloud, then say your phone number in French (10 minutes, twice).",
          ], "Can you greet someone, give your name and ask how they are without looking?"),
          W("Être, avoir and who you are", [
            "Learn the present tense of être and avoir, all six forms of each. Write both tables from memory 3 times this week (10 minutes each).",
            "Write 6 sentences about yourself: name, where you live, your work, your family (je suis…, j'ai…). Read them aloud until they come easily (20 minutes).",
            "Learn 30 everyday nouns with le or la (house, car, water, bread, work, family, friend, day…). Quiz in 3 sessions of 15 minutes.",
            "Language Transfer tracks 4 to 10, answering aloud (about 45 minutes over the week).",
          ], "Can you say 6 true things about yourself with je suis and j'ai?"),
          W("The 20 most common verbs", [
            "Learn and say aloud the present tense of the 20 most common verbs: être, avoir, faire, dire, aller, voir, savoir, pouvoir, vouloir, venir, devoir, prendre, trouver, donner, parler, aimer, passer, mettre, croire, penser. Quiz yourself with the list: 4 sessions of 20 minutes.",
            "Learn the regular -er endings (most French verbs) and write out 8 new -er verbs (15 minutes).",
            "Write 10 sentences about your normal week using at least 8 of the 20 verbs; read them aloud (25 minutes).",
            "Language Transfer tracks 11 to 18 (about 45 minutes over the week).",
          ], "Pick 5 verbs from the list at random: can you say all six forms of each in under a minute?"),
        ],
      },
      {
        title: "Building sentences",
        weeks: [
          W("Numbers, time and your day", [
            "Learn the numbers to 100 (soixante-dix and quatre-vingts included), the days and the months. Say today's date and three birthdays aloud (2 sessions of 15 minutes).",
            "Learn to tell the time (il est trois heures et demie) and 10 daily-routine verbs (se lever, prendre le petit-déjeuner, travailler, rentrer, se coucher…). 2 sessions of 20 minutes.",
            "Describe a normal day in 8 sentences with times. Say it aloud without the page by the end of the week.",
            "Do 3 A1 lessons on TV5MONDE Apprendre (about 15 minutes each).",
          ], "Can you tell someone what you do on a normal day, with the times, in 8 sentences?"),
          W("Questions, likes and the negative", [
            "Learn the question words (qui, quoi, où, quand, comment, combien, pourquoi) and est-ce que; write 10 questions you'd really ask (20 minutes).",
            "Learn ne… pas, and j'aime / je n'aime pas / je préfère; say 10 true likes and dislikes (2 sessions of 15 minutes).",
            "Answer your own 10 questions aloud, then record yourself asking and answering 5 (20 minutes).",
            "Language Transfer tracks 19 to 28 (about 50 minutes over the week).",
          ], "Can you ask 5 questions and answer them, using the negative at least twice?"),
          W("Plans: aller + infinitive", [
            "Learn the near future (je vais manger, on va voir) and write 8 sentences about this weekend and next month (20 minutes).",
            "Learn 20 words for places and getting around (shop, bank, church, street, left, right, near, far…). Quiz in 3 sessions of 10 minutes.",
            "Give directions aloud from your home to a nearby place, in 6 steps (15 minutes, twice).",
            "Listen to 2 Coffee Break French lessons (about 20 minutes each) and repeat the key phrases.",
          ], "Can you say three plans for next week and how to get from your home to the shop?"),
        ],
      },
      {
        title: "Past, listening and a real conversation",
        weeks: [
          W("Talking about the past", [
            "Learn the passé composé with avoir (j'ai mangé) and with être for the movement verbs (je suis allé); learn 10 common past participles. 3 sessions of 20 minutes.",
            "Write 10 sentences about what you did yesterday and last weekend; read them aloud (25 minutes).",
            "Learn 10 time words for the past (hier, hier soir, la semaine dernière, il y a deux ans…) and use each in a sentence (15 minutes).",
            "Language Transfer tracks 29 to 38 (about 50 minutes over the week).",
          ], "Can you tell the story of your last weekend in 8 sentences?"),
          W("Slow news and a short text", [
            "Listen to 3 episodes of RFI's Journal en français facile (10 minutes each): once without the transcript, once with it.",
            "Read one short fable by La Fontaine on French Wikisource or Gutenberg: once for the gist, once with Wiktionary (25 minutes).",
            "Make a list of 20 new words from the week and quiz yourself both ways (3 sessions of 10 minutes).",
            "Write a 5-sentence summary in French of one news story or the fable (20 minutes).",
          ], "Can you retell one news story or the fable in 5 sentences, in French?"),
          W("A real conversation", [
            "Prepare 10 things to say about yourself and 10 questions to ask; practise them aloud (2 sessions of 20 minutes).",
            "Record a 2-minute talk about your life, work and plans; listen back once and note 3 things to fix (25 minutes).",
            "Have one real 10-minute conversation with a French speaker: a friend, a co-worker or a free language-exchange partner.",
            "Re-quiz the 20 verbs and your hardest 30 words (20 minutes).",
          ], "Did you get through 10 minutes of real conversation? What one thing would make the next one easier?"),
        ],
      },
    ],
  },
  {
    id: "piano",
    name: "Piano: theory and practice",
    icon: "🎹",
    area: "music",
    goal: "Read simple music in both clefs, know your major scales and chords, and play a few easy classical pieces and a song with chords, hands together.",
    materials: [
      { title: "musictheory.net", url: "https://www.musictheory.net/", why: "Free lessons and exercises: note reading, key signatures, intervals and chords, with drills you can time." },
      { title: "teoria", url: "https://www.teoria.com/", why: "Free ear-training and reading exercises to go with the theory." },
      { title: "IMSLP", url: "https://imslp.org/", why: "Free public-domain scores: Anna Magdalena Bach's Notebook, Burgmüller's 25 Easy Studies (Op. 100), Clementi's Sonatinas (Op. 36)." },
      { title: "Open Music Theory", url: "https://openmusictheory.github.io/", why: "A free open textbook for when you want the 'why' behind a chord or a cadence." },
      { title: "MIT OpenCourseWare", url: "https://ocw.mit.edu/", why: "Free university music courses; search for 21M.051 Fundamentals of Music for lectures and problem sets." },
      { title: "MuseScore", url: "https://musescore.org/", why: "Free notation software: type in a melody and hear it, or print clean practice sheets." },
    ],
    stages: [
      {
        title: "The keyboard and reading",
        weeks: [
          W("Finding your way", [
            "Learn the keyboard: the groups of 2 and 3 black keys, every C, then all the white-key names. Find all 8 Cs in under 10 seconds (2 sessions of 15 minutes).",
            "Sit and hand position: bench height, curved fingers, finger numbers 1 to 5. Play five-finger patterns C to G in each hand, slowly, 5 times a session (4 sessions of 10 minutes).",
            "musictheory.net lessons on the staff, clefs and note names (about 30 minutes).",
            "Play 'Ode to Joy' (right hand, C position) by ear or from a simple letter-name sheet (2 sessions of 10 minutes).",
          ], "Can you name any white key in under 2 seconds, and play C to G in each hand evenly?"),
          W("Reading the treble and bass clefs", [
            "Drill note reading on musictheory.net's Note Identification exercise, treble then bass: 5 sessions of 10 minutes; write down your best score.",
            "Learn note values and rests (whole, half, quarter, eighth) and count them aloud while clapping 4 short rhythms (2 sessions of 10 minutes).",
            "Play a simple 8-bar melody hands separately in C position, reading, not memorising (4 sessions of 10 minutes).",
            "Start a practice log: date, minutes, what you played, one note on how it went.",
          ], "Can you read a note in either clef in under 3 seconds?"),
          W("Scales and keys", [
            "Learn the major scale pattern (whole, whole, half, whole, whole, whole, half) and play C, G and F major, hands separately, with the right fingering (4 sessions of 10 minutes).",
            "musictheory.net lessons on steps, accidentals and key signatures; learn the order of sharps (F C G D A E B) (30 minutes).",
            "Play your 8-bar melody with both hands, the left hand holding single bass notes (3 sessions of 15 minutes).",
            "Ear training on teoria: tell major from minor (2 sessions of 10 minutes).",
          ], "Can you play C, G and F major scales one octave, each hand, without stopping?"),
        ],
      },
      {
        title: "Chords and hands together",
        weeks: [
          W("Triads", [
            "Learn how a triad is built (root, third, fifth) and play the major and minor triads on C, D, E, F, G and A (2 sessions of 15 minutes).",
            "Learn I, IV and V in C, G and F and play them in a loop, left hand, 4 beats each (4 sessions of 10 minutes).",
            "Play a melody with the right hand while the left holds the chords I, IV and V (3 sessions of 15 minutes).",
            "musictheory.net lessons on triads and chord inversions (25 minutes).",
          ], "Can you play I, IV and V in C, G and F without looking for the notes?"),
          W("A first classical piece", [
            "Download the Minuet in G (BWV Anh. 114) by Christian Petzold (long credited to Bach), from the Anna Magdalena Bach Notebook on IMSLP; learn bars 1 to 8, hands separately, then together, slowly (5 sessions of 15 minutes).",
            "Count aloud while playing, at a speed where you make no mistakes, then raise it a little.",
            "Play your scales (C, G, F) hands together, one octave (3 sessions of 5 minutes).",
            "Listen to two recordings of the Minuet and notice where the players shape the phrases (15 minutes).",
          ], "Can you play the first 8 bars of the Minuet hands together, slowly and steadily?"),
          W("Finishing the Minuet", [
            "Learn bars 9 to 32 of the Minuet in small sections (4 bars at a time), each hands separate first (5 sessions of 20 minutes).",
            "Play the whole piece once a day at the end of practice, without stopping for mistakes.",
            "Add the minor scales of A, E and D (natural form) hands separately (3 sessions of 5 minutes).",
            "Record yourself playing the Minuet and listen once (10 minutes).",
          ], "Can you play the whole Minuet through without stopping, even with slips?"),
        ],
      },
      {
        title: "Pieces and songs",
        weeks: [
          W("Chord songs", [
            "Learn the chord progression I, V, vi, IV in C (C, G, Am, F) and play it with the left hand on the root and the right hand on the triad (3 sessions of 15 minutes).",
            "Play a song you know from a chord sheet: right hand chords, left hand roots, 4 beats a chord, then a simple broken pattern (4 sessions of 15 minutes).",
            "Learn the chords in G (G, D, Em, C) and play the same song in G (2 sessions of 10 minutes).",
            "musictheory.net lessons on diatonic chords and Roman numerals (25 minutes).",
          ], "Can you accompany yourself (or hum) through a whole song with chords?"),
          W("A Burgmüller study", [
            "From Burgmüller's 25 Easy Studies, Op. 100 (IMSLP), learn No. 1, 'La candeur' (Frankness), in 4-bar sections (5 sessions of 20 minutes).",
            "Practise the hard spots alone: 3 times slowly, right, before playing them in context.",
            "Scales hands together: C, G, F, A minor (3 sessions of 5 minutes).",
            "Sight-read one new easy piece from IMSLP for 10 minutes, without stopping (twice).",
          ], "Can you play 'La candeur' through at a steady, slow tempo?"),
          W("A small recital", [
            "Choose 3 pieces you can play: the Minuet, 'La candeur' and a chord song. Polish the weakest spot in each (4 sessions of 20 minutes).",
            "Play all 3 in a row, as if for someone, and record it (20 minutes).",
            "Play them for a real person, even one (or on a call).",
            "Plan what's next: a Clementi Sonatina (Op. 36 No. 1) or more Burgmüller; write it in your practice log.",
          ], "Did you play three pieces for someone? What did you enjoy most?"),
        ],
      },
    ],
  },
  {
    id: "guitar",
    name: "Guitar: theory and practice",
    icon: "🎸",
    area: "music",
    goal: "Change cleanly between the open chords, keep steady strumming patterns, play a barre chord, and understand the theory behind the songs you play.",
    materials: [
      { title: "JustinGuitar", url: "https://www.justinguitar.com/", why: "A free, well-ordered beginner course: chords, changes, strumming and songs, with videos." },
      { title: "musictheory.net", url: "https://www.musictheory.net/", why: "Free lessons on scales, intervals and chords, and a fretboard trainer." },
      { title: "teoria", url: "https://www.teoria.com/", why: "Free ear-training: intervals and chord qualities by ear." },
      { title: "Circle of fifths (Wikipedia)", url: "https://en.wikipedia.org/wiki/Circle_of_fifths", why: "A clear reference for keys and which chords belong together." },
    ],
    stages: [
      {
        title: "First chords",
        weeks: [
          W("Getting set up", [
            "Tune the guitar (a free tuner app or by ear) and learn the string names E A D G B E with a phrase (2 sessions of 10 minutes).",
            "Learn D, A and E major chords; check each string rings clearly, one at a time (4 sessions of 15 minutes).",
            "One-minute changes: count how many clean changes you make between D and A in one minute; write the number down each day (5 sessions of 5 minutes).",
            "Watch the first lessons of JustinGuitar's beginner course for posture and the strumming hand (about 30 minutes).",
          ], "How many D to A changes can you make in a minute? Write it down; it should climb."),
          W("Changes and strumming", [
            "Add E minor, A minor and C major; play each clean, string by string (4 sessions of 10 minutes).",
            "One-minute changes on 3 pairs: A to E, D to Em, C to Am (5 sessions of 10 minutes).",
            "Strum 4 down-strums per bar along with a slow metronome (60 bpm), changing chords every bar (4 sessions of 10 minutes).",
            "Play a first two-chord song from JustinGuitar's song list (2 sessions of 15 minutes).",
          ], "Can you change chords on the beat at 60 bpm without stopping?"),
          W("G, the first full songs", [
            "Learn G major (and the 4-finger G if you like); one-minute changes G to C and G to D (5 sessions of 10 minutes).",
            "Strumming pattern: down, down-up, up-down-up (the 'old faithful'), muted then on chords (4 sessions of 10 minutes).",
            "Play a 3-chord song (G, C, D) all the way through, singing or humming (3 sessions of 15 minutes).",
            "musictheory.net lessons on the staff and note names, enough to name the notes on the low E string to fret 5 (20 minutes).",
          ], "Can you play a whole 3-chord song without stopping?"),
        ],
      },
      {
        title: "Rhythm and theory",
        weeks: [
          W("Why these chords go together", [
            "Learn how a major scale is built (W W H W W W H) and play G major on one string, then in the open position (2 sessions of 15 minutes).",
            "Learn the chords of a major key (I ii iii IV V vi) and name them in G, C and D (2 sessions of 15 minutes).",
            "Play I, V, vi, IV in G (G, D, Em, C) with your strumming pattern (4 sessions of 10 minutes).",
            "Look at the circle of fifths and find G, C and D: notice the chords of one key sit next to each other (10 minutes).",
          ], "Can you name the six chords in the key of G and play the four common ones?"),
          W("Timing and dynamics", [
            "Strum along to a metronome at 70, then 80 bpm; record 30 seconds and listen for rushing (4 sessions of 10 minutes).",
            "Learn F major the easy way (small F, 4 strings) and one-minute changes C to F (5 sessions of 5 minutes).",
            "Play one song with 3 levels: quiet verse, louder chorus, quiet ending (3 sessions of 15 minutes).",
            "Ear training on teoria: major versus minor chords (2 sessions of 10 minutes).",
          ], "Does your recording keep time with the metronome all the way through?"),
          W("Melody: the pentatonic scale", [
            "Learn the A minor pentatonic scale in its first shape at fret 5, up and down, with alternate picking (5 sessions of 10 minutes).",
            "Learn which notes of the scale are A (the root) and end every little phrase on one (2 sessions of 10 minutes).",
            "Improvise over a slow Am to G loop (record the loop, or use a free backing track) for 5 minutes a day.",
            "musictheory.net lessons on intervals (20 minutes).",
          ], "Can you play the pentatonic shape up and down evenly at 80 bpm?"),
        ],
      },
      {
        title: "Barre chords and your own songs",
        weeks: [
          W("The first barre chord", [
            "Learn the E-shape F barre chord at fret 1, string by string; if it's too hard, start at fret 5 (A) where it's easier (5 sessions of 10 minutes).",
            "Move the shape: name the chord at frets 3, 5 and 7 using the notes on the low E string (2 sessions of 10 minutes).",
            "One-minute changes C to F (barre) (5 sessions of 5 minutes).",
            "Learn the Am-shape barre (B minor at fret 2) (3 sessions of 10 minutes).",
          ], "Does every string ring on your barre chord at fret 5?"),
          W("A song with barre chords", [
            "Choose a song with one or two barre chords and learn it section by section (5 sessions of 15 minutes).",
            "Practise the change into the barre chord alone, 20 slow times a day.",
            "Play the whole song along with the recording once a day.",
            "Write the song's chords as Roman numerals and find its key (15 minutes).",
          ], "Can you play the song along with the recording without dropping out?"),
          W("Pulling it together", [
            "Make a set list of 4 songs you can play; run them in order every day (5 sessions of 15 minutes).",
            "Write a 4-chord progression of your own and a simple strumming pattern for it (20 minutes).",
            "Record your set and listen once; note the one thing that would help most.",
            "Play your songs for someone (in person or on a call).",
          ], "Can you play 4 songs in a row for someone? What do you want to learn next?"),
        ],
      },
    ],
  },
  {
    id: "rise-and-fall",
    name: "History: the rise and fall of societies",
    icon: "🏛️",
    area: "history",
    goal: "Know the main ideas about why societies rise and fall (cyclical and linear), test them against four real cases, and form your own view in writing.",
    materials: [
      { title: "Polybius, The Histories (LacusCurtius)", url: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Polybius/home.html", why: "Free public-domain translation (Paton); Book 6 has the cycle of constitutions." },
      { title: "Anacyclosis (Wikipedia)", url: "https://en.wikipedia.org/wiki/Anacyclosis", why: "A short overview of Polybius' cycle of governments." },
      { title: "Ibn Khaldun (Wikipedia)", url: "https://en.wikipedia.org/wiki/Ibn_Khaldun", why: "His life and ideas, with sources to follow." },
      { title: "Muqaddimah (Wikipedia)", url: "https://en.wikipedia.org/wiki/Muqaddimah", why: "An outline of his 1377 introduction to history." },
      { title: "Asabiyyah (Wikipedia)", url: "https://en.wikipedia.org/wiki/Asabiyyah", why: "Ibn Khaldun's idea of group feeling and how dynasties lose it." },
      { title: "Giambattista Vico (Stanford Encyclopedia of Philosophy)", url: "https://plato.stanford.edu/entries/vico/", why: "A careful free introduction to the New Science and its ages of gods, heroes and men." },
      { title: "The Decline of the West (Wikipedia)", url: "https://en.wikipedia.org/wiki/The_Decline_of_the_West", why: "Spengler's cultures as living things that grow and harden, in outline." },
      { title: "A Study of History (Wikipedia)", url: "https://en.wikipedia.org/wiki/A_Study_of_History", why: "Toynbee's challenge and response, in outline." },
      { title: "The Collapse of Complex Societies (Wikipedia)", url: "https://en.wikipedia.org/wiki/The_Collapse_of_Complex_Societies", why: "Tainter's idea that complexity brings diminishing returns." },
      { title: "Whig history (Wikipedia)", url: "https://en.wikipedia.org/wiki/Whig_history", why: "The 'history as progress' view and the main criticism of it." },
      { title: "Structural-demographic theory (Wikipedia)", url: "https://en.wikipedia.org/wiki/Structural-demographic_theory", why: "A modern, data-minded cycle theory (Goldstone, Turchin) to compare with the older ones." },
      { title: "Fall of the Western Roman Empire (Wikipedia)", url: "https://en.wikipedia.org/wiki/Fall_of_the_Western_Roman_Empire", why: "The case study of Rome, with the main explanations side by side." },
      { title: "Abbasid Caliphate (Wikipedia)", url: "https://en.wikipedia.org/wiki/Abbasid_Caliphate", why: "The case study of Baghdad's golden age and its long decline." },
      { title: "Transition from Ming to Qing (Wikipedia)", url: "https://en.wikipedia.org/wiki/Transition_from_Ming_to_Qing", why: "The case study of the Ming's last decades." },
      { title: "Classic Maya collapse (Wikipedia)", url: "https://en.wikipedia.org/wiki/Classic_Maya_collapse", why: "The case study of the southern lowland cities, and the debate over drought and war." },
      { title: "OpenStax World History, Volume 1", url: "https://openstax.org/details/books/world-history-volume-1", why: "A free, peer-reviewed textbook for background on the ancient and classical worlds." },
      { title: "OpenStax World History, Volume 2", url: "https://openstax.org/details/books/world-history-volume-2", why: "The free second volume, from 1400 on (the Ming and after)." },
      { title: "Khan Academy: World history", url: "https://www.khanacademy.org/humanities/world-history", why: "Free short videos for quick background on any period." },
      { title: "BBC In Our Time", url: "https://www.bbc.co.uk/programmes/b006qykl", why: "Free 45-minute discussions with historians; search the archive for Ibn Khaldun, Polybius, the fall of Rome or the Maya." },
      { ...GUT, why: "Gibbon's Decline and Fall of the Roman Empire is here free; search 'Gibbon'." },
    ],
    stages: [
      {
        title: "Two ways of seeing time",
        weeks: [
          W("Lines and circles", [
            "Read the Whig history article and write in 5 lines what a 'linear' or progress view of history claims (30 minutes).",
            "Write down three cyclical images people use (seasons, a life from youth to age, a wheel) and what each one assumes about societies (15 minutes).",
            "Make a one-page timeline you'll fill in all path long: Rome, the Abbasids, the Ming, the Classic Maya, and the thinkers Polybius (c. 200-118 BCE), Ibn Khaldun (1332-1406), Vico (1668-1744), Spengler (1880-1936), Toynbee (1889-1975), Tainter (born 1949) (30 minutes).",
            "Start a notebook page: 'What I think now about why societies fall' (10 minutes). You'll come back to it at the end.",
          ], "Can you explain the difference between a linear and a cyclical view in two sentences?"),
          W("Polybius and the cycle of governments", [
            "Read the Anacyclosis article (20 minutes), then Book 6, chapters 3 to 9 of Polybius on LacusCurtius (2 sessions of 30 minutes).",
            "Draw his cycle: monarchy, tyranny, aristocracy, oligarchy, democracy, mob rule, and back. Under each, write what corrupts it (20 minutes).",
            "Read why he thought Rome's mixed constitution (consuls, senate, people) slowed the cycle (Book 6, chapters 11 to 18; 30 minutes).",
            "Write half a page: where does his cycle fit a society you know, and where doesn't it? (20 minutes)",
          ], "What, in Polybius' view, makes each good form decay into its bad twin?"),
          W("Ibn Khaldun and group feeling", [
            "Read the Ibn Khaldun and Muqaddimah articles (2 sessions of 25 minutes).",
            "Read the Asabiyyah article and write his cycle in your own words: a tough group with strong bonds takes power, settles into luxury, loses its bonds, and is replaced (20 minutes).",
            "Note his idea that a dynasty tends to last about three generations (roughly 120 years) and list what changes in each generation (15 minutes).",
            "Listen to an In Our Time episode on Ibn Khaldun if you find one in the archive, or watch a Khan Academy video on the Islamic golden age (about 45 minutes).",
          ], "Why does group feeling fade, in Ibn Khaldun's account, once a dynasty succeeds?"),
        ],
      },
      {
        title: "The big theories",
        weeks: [
          W("Vico: ages that return", [
            "Read the Stanford Encyclopedia's Vico entry, the sections on the New Science (2 sessions of 30 minutes).",
            "Write his three ages (gods, heroes, men) with what language, law and government look like in each (20 minutes).",
            "Note his 'ricorso': a return to a new age of gods after a society's decline. How is it different from Polybius' wheel? (15 minutes)",
            "Add Vico to your timeline and write 3 lines on what he adds that the earlier two lacked.",
          ], "What is a 'ricorso', and does Vico think history only repeats?"),
          W("Spengler and Toynbee, in outline", [
            "Read The Decline of the West article: cultures as organisms with a spring, summer, autumn and winter; 'civilization' as a culture's hardened late stage (30 minutes).",
            "Read A Study of History article: challenge and response, the creative minority that turns into a dominant minority (30 minutes).",
            "Make a two-column table comparing them: what drives the cycle, is decline fixed, what role do people's choices play (20 minutes).",
            "Write down one criticism of each from the articles (10 minutes).",
          ], "Which of the two leaves more room for a society to choose its way out, and why?"),
          W("Tainter: complexity and its costs", [
            "Read The Collapse of Complex Societies article (30 minutes).",
            "Write his argument in 4 steps: societies solve problems by adding complexity; complexity costs energy and money; the returns shrink; collapse is a rapid loss of complexity that can even be a relief (20 minutes).",
            "Read the Structural-demographic theory article and note what it measures (population, elites, the state's finances) (25 minutes).",
            "Fill in a table of all six thinkers: cycle or line, the engine of decline, a hopeful note if any (25 minutes).",
          ], "In Tainter's view, why might collapse be a sensible choice for ordinary people?"),
        ],
      },
      {
        title: "Four cases",
        weeks: [
          W("Rome", [
            "Read the Fall of the Western Roman Empire article: the crisis of the third century, the split of the empire, 376 to 476, and the main explanations (2 sessions of 30 minutes).",
            "Read a chapter of Gibbon on Gutenberg (his famous 'General Observations' at the end of chapter 38 is short) (30 minutes).",
            "List which theory fits which explanation: Polybius (a decayed constitution), Ibn Khaldun (soft elites, outsiders with strong bonds), Tainter (rising costs of defence and tax) (20 minutes).",
            "Note that the eastern empire went on until 1453: what does that do to the word 'fall'? (10 minutes)",
          ], "Which single theory explains Rome best for you, and what does it leave out?"),
          W("The Abbasids", [
            "Read the Abbasid Caliphate article: the revolution of 750, Baghdad and its golden age, the provinces breaking away, the Buyids and Seljuks, the Mongol sack of 1258 (2 sessions of 30 minutes).",
            "Ibn Khaldun wrote about dynasties like these: test his three-generation idea against the Abbasids' story (20 minutes).",
            "Note how culture and learning flourished while political power shrank (20 minutes).",
            "Add the Abbasids to your timeline with 5 turning points.",
          ], "Did the Abbasids fall once, or slowly over centuries? What changes if you choose one answer?"),
          W("The Ming and the Maya", [
            "Read the Transition from Ming to Qing article: money and silver troubles, the Little Ice Age, famine, revolt, and the Manchus (30 minutes).",
            "Read the Classic Maya collapse article: the southern lowland cities emptied in the 8th to 10th centuries; drought, war and overuse of land are debated (30 minutes).",
            "For each, write which theory fits best and what evidence would settle it (20 minutes each).",
            "Note that Maya people and their languages carried on: what exactly 'collapsed'? (10 minutes)",
          ], "What do the Ming and the Maya have in common, and what is different?"),
          W("Your own view", [
            "Reread your first notebook page from week 1 (10 minutes).",
            "Write one to two pages: what you now think makes societies rise and fall, using at least 3 thinkers and 2 cases (2 sessions of 40 minutes).",
            "Add one thing you're unsure about and how you could find out (10 minutes).",
            "Explain your view out loud to someone in 5 minutes.",
          ], "How has your view changed since the first week?"),
        ],
      },
    ],
  },
  {
    id: "woodworking",
    name: "Woodworking: beginner to first projects",
    icon: "🪚",
    area: "hands",
    goal: "Work safely, understand wood, sharpen and use a few basic tools, cut good joints, and build a cutting board, a small box and a simple stool.",
    materials: [
      { title: "Wood Handbook (US Forest Products Laboratory)", url: "https://research.fs.usda.gov/treesearch/62200", why: "The free standard reference on how wood behaves: grain, moisture, movement, strength and glues (2021 edition, FPL-GTR-282, free PDF)." },
      { title: "Paul Sellers' blog", url: "https://paulsellers.com/", why: "Free, plain hand-tool lessons: sharpening, sawing, planing and simple joints." },
      { ...GUT, why: "Old public-domain woodworking books (search 'woodwork' or 'carpentry'); good for joinery drawings." },
      { title: "Khan Academy", url: "https://www.khanacademy.org/", why: "Free refreshers on measuring, fractions and geometry if the math gets rusty." },
    ],
    stages: [
      {
        title: "Safety, wood and tools",
        weeks: [
          W("Safety and a place to work", [
            "Set up a safe corner: a sturdy bench or table, good light, eye and ear protection, a dust mask, a first-aid kit (2 hours).",
            "Learn the rules for the tools you own: read each manual's safety pages; for any power saw, learn kickback and never reach over a blade (45 minutes).",
            "Make a list of the starter kit: tape, square, marking knife or pencil, crosscut saw, chisels (1/4\", 1/2\", 3/4\"), a block plane, clamps, sandpaper, glue (30 minutes).",
            "Practise measuring and marking: mark 10 square lines around a board and check each with the square (30 minutes).",
          ], "Is your space safe enough that you'd let a beginner friend use it?"),
          W("Understanding wood", [
            "Read the Wood Handbook's first chapter on wood structure (sapwood, heartwood, growth rings, grain) (45 minutes).",
            "Read about moisture and movement: why boards cup and why wood moves across the grain, not along it (30 minutes).",
            "At a lumber yard or store, look at 5 boards: read the grain, spot flat-sawn versus quarter-sawn, check for twist and cup (1 hour).",
            "Buy pine or poplar for practice and one hardwood board (maple or cherry) for the cutting board.",
          ], "Why must a tabletop be allowed to move across its width?"),
          W("Sharpening and sawing", [
            "Learn to sharpen a chisel and a plane iron (sandpaper on glass or stones): flatten the back, then hone the bevel (2 sessions of 45 minutes).",
            "Saw practice: 20 crosscuts to a knife line in scrap, checking square each time (3 sessions of 20 minutes).",
            "Rip-cut practice: 5 cuts along a line of at least 12 inches (30 minutes).",
            "Plane the edge of a board straight and square, checking with a straightedge (30 minutes).",
          ], "Can you saw to a line and stay square within a hair?"),
        ],
      },
      {
        title: "Joints and first projects",
        weeks: [
          W("A cutting board", [
            "Plan an edge-grain cutting board about 10 by 15 inches from 3 to 5 strips; draw it with measurements (30 minutes).",
            "Cut and plane the strips, then glue and clamp them with even pressure; let it cure overnight (2 hours).",
            "Flatten, sand (80, 120, 180, 220 grit) and round the edges (1.5 hours).",
            "Finish with food-safe mineral oil; let it soak and wipe off (20 minutes, twice).",
          ], "Is your board flat (no rocking) and smooth to the hand?"),
          W("Basic joints", [
            "Cut 3 butt joints with screws and 3 with glue only; break-test one of each (1 hour).",
            "Cut a rabbet and a dado by hand in scrap, 3 of each (2 sessions of 45 minutes).",
            "Cut 2 half-lap joints that fit snugly without force (1 hour).",
            "Read the Wood Handbook's section on adhesives and glue joints (30 minutes).",
          ], "Which of your joints is strongest, and why?"),
          W("A small box", [
            "Design a box about 8 x 5 x 4 inches with rabbet corners and a glued-in bottom; draw a cut list (30 minutes).",
            "Cut the sides to exact matching lengths (cut pairs together) and the rabbets (1.5 hours).",
            "Dry-fit, then glue up square (check corner to corner diagonals) (1 hour).",
            "Fit a lid (a simple flat lid with a lip, or a lift-off one), sand and finish (1.5 hours).",
          ], "Are the box's diagonals equal, and does the lid sit flat?"),
        ],
      },
      {
        title: "A real piece of furniture",
        weeks: [
          W("Planning a stool", [
            "Design a simple step stool or low bench (about 12 to 16 inches tall), with legs joined by half-laps or dados; draw front and side views with sizes (1 hour).",
            "Make a cut list and a step-by-step order of work (30 minutes).",
            "Buy or mill the wood; let it sit in your shop a few days to settle (1 hour).",
            "Make a test joint in scrap at full size (45 minutes).",
          ], "Does your drawing show every size you'll need, so you never measure twice from the piece?"),
          W("Building the stool", [
            "Cut all parts to size and mark every face with its place (1.5 hours).",
            "Cut the joints, testing each fit as you go (2 sessions of 1.5 hours).",
            "Dry-fit the whole stool; check it sits flat and square (30 minutes).",
            "Glue up in stages, clamping and checking diagonals (1 hour).",
          ], "Does the stool sit flat on the floor without rocking?"),
          W("Finishing and the next step", [
            "Level the legs if needed, sand and soften every edge (1 hour).",
            "Apply a finish (oil, or a wipe-on varnish for wear), at least 2 coats with light sanding between (3 short sessions). Rags with drying oil or oil-based finish can catch fire on their own as they dry: lay them flat outdoors to dry, or keep them in a closed metal can filled with water.",
            "Stand on it, use it, and write down 3 things you'd do differently next time (15 minutes).",
            "Pick your next project (a shelf, a small table, a tool tote) and draw it (30 minutes).",
          ], "What did the stool teach you that the box didn't?"),
        ],
      },
    ],
  },
  {
    id: "selling-a-house",
    name: "Selling a house",
    icon: "🏠",
    area: "project",
    goal: "A short project path: price it well, get it ready, choose how to sell, and get to closing with the paperwork and taxes understood.",
    notice: NOT_ADVICE,
    materials: [
      { title: "IRS Publication 523: Selling Your Home", url: "https://www.irs.gov/publications/p523", why: "The official guide to tax on a home sale, including the exclusion of up to $250,000 of gain ($500,000 for most married couples filing jointly) if you qualify." },
      { title: "EPA: Real estate disclosures about lead", url: "https://www.epa.gov/lead/real-estate-disclosure", why: "What a seller must disclose for homes built before 1978." },
      { title: "HUD: Talk to a housing counselor", url: "https://www.hud.gov/counseling", why: "Free or low-cost HUD-approved counselors, useful if you're also buying, or behind on payments." },
      { title: "Consumer Financial Protection Bureau", url: "https://www.consumerfinance.gov/", why: "Plain guides to mortgages and closing documents, and where to complain if something goes wrong." },
      { title: "HUD.gov", url: "https://www.hud.gov/", why: "Federal housing guides, fair-housing rules and contacts for your state." },
    ],
    stages: [
      {
        title: "Getting ready",
        weeks: [
          W("Your numbers", [
            "Ask your lender for a payoff amount and write down what you owe, including any second loan or lien (30 minutes).",
            "Look up 5 to 8 recently sold homes near you that are like yours (size, age, beds, baths) and note their sold prices and days on market (1 hour).",
            "Estimate your costs: agent commission if any, closing costs, repairs, moving, and any overlap of payments (30 minutes).",
            "Read IRS Publication 523's summary of the home-sale exclusion and check whether you meet the ownership and use tests (30 minutes).",
          ], "Roughly what would you walk away with at a realistic price?"),
          W("Repairs and first impressions", [
            "Walk through the house and outside with a notebook as if you were a buyer; list everything that needs fixing or cleaning (1 hour).",
            "Sort the list: must fix (safety, leaks, anything an inspector will flag), worth fixing (cheap, visible), and leave alone (1 hour).",
            "Declutter one room a day: pack what you won't need for 2 months (5 sessions of 45 minutes).",
            "Get quotes for any big repair, or decide to price it in (1 hour).",
          ], "Which 3 fixes would change a buyer's first 30 seconds the most?"),
        ],
      },
      {
        title: "Listing and selling",
        weeks: [
          W("How to sell", [
            "Interview 2 or 3 local agents: their pricing view, their plan, the commission and the contract length; or, if selling yourself, list what you'll have to do instead (2 hours).",
            "Learn your state's required seller disclosure form and fill in a draft; if the home was built before 1978, read the EPA lead disclosure page (1 hour).",
            "Set your price from the sold homes, not the hopes (30 minutes).",
            "Plan photos on a bright day after cleaning; every room, the outside, and the best feature (1 hour).",
          ], "Why is your price the right price? Can you say it in two sentences with numbers?"),
          W("Showings and offers", [
            "Keep a 15-minute daily reset for showings: beds made, counters clear, lights on, pets out (daily).",
            "For each offer, compare the net to you, not just the price: concessions, closing date, contingencies, financing type (30 minutes per offer).",
            "Write down your lowest acceptable net and your must-haves before you negotiate (20 minutes).",
            "Respond to offers in writing and in time; keep copies of everything in one folder.",
          ], "Which offer nets you the most with the least risk of falling through?"),
        ],
      },
      {
        title: "To closing",
        weeks: [
          W("Inspection, appraisal and closing", [
            "Read the buyer's inspection report and decide: repair, credit or decline, item by item (1 hour).",
            "Keep a checklist of deadlines from the contract (inspection, appraisal, financing, closing) and check it every 2 days.",
            "Book movers and arrange to switch off or transfer utilities on closing day (1 hour).",
            "Read the settlement statement line by line before closing; ask about anything you don't understand (45 minutes).",
            "Keep the closing papers for your taxes; note what IRS Publication 523 says to keep (15 minutes).",
          ], "Is there any deadline or document you aren't sure about? Ask now."),
        ],
      },
    ],
  },
  {
    id: "songwriting-theory",
    name: "Music theory for songwriting",
    icon: "✍️",
    area: "music",
    suggested: true,
    goal: "Use keys, chord progressions, melody and song form on purpose, and finish two short songs of your own.",
    materials: [
      { title: "musictheory.net", url: "https://www.musictheory.net/", why: "Free lessons on keys, diatonic chords and Roman numerals." },
      { title: "Open Music Theory", url: "https://openmusictheory.github.io/", why: "A free open textbook with chapters on pop and rock harmony and song form." },
      { title: "Chord progression (Wikipedia)", url: "https://en.wikipedia.org/wiki/Chord_progression", why: "Common progressions with examples, for quick reference." },
      { title: "Circle of fifths (Wikipedia)", url: "https://en.wikipedia.org/wiki/Circle_of_fifths", why: "Keys and borrowed chords at a glance." },
      { title: "MuseScore", url: "https://musescore.org/", why: "Free notation software to write down a melody and hear it back." },
    ],
    stages: [
      {
        title: "Harmony you can use",
        weeks: [
          W("Keys and the six chords", [
            "Learn the chords of a major key (I ii iii IV V vi) and play them in C and G on your instrument (3 sessions of 15 minutes).",
            "Take 3 songs you like and write their chords as Roman numerals (30 minutes).",
            "Play I V vi IV, I vi IV V and vi IV I V and write one line of feeling for each (20 minutes).",
          ], "Can you name the key of a simple song from its chords?"),
          W("Colour: minor keys and borrowed chords", [
            "Learn the natural minor key's chords and play i iv v and i VI III VII in A minor (2 sessions of 15 minutes).",
            "Try one borrowed chord (the iv in a major key, e.g. Fm in C) in a progression you know and note how it feels (20 minutes).",
            "Write 4 progressions of your own, 4 chords each, and record them (30 minutes).",
          ], "Which of your 4 progressions makes you want to write words? Why?"),
        ],
      },
      {
        title: "Melody and form",
        weeks: [
          W("Melody over chords", [
            "Hum a melody over one of your progressions, keeping long notes on chord tones; record 5 tries (3 sessions of 15 minutes).",
            "Learn 'motif': write a 4-note idea and repeat it 3 ways (higher, longer, changed ending) (20 minutes).",
            "Write the best melody down in letters or in MuseScore (20 minutes).",
          ], "Does your melody have one idea that comes back?"),
          W("Song form", [
            "Map 3 favourite songs: verse, pre-chorus, chorus, bridge; count the bars of each (30 minutes).",
            "Learn the jobs: verse tells, chorus sums up, bridge turns; write the plan of your own song (20 minutes).",
            "Give your chorus a different range or rhythm from your verse (2 sessions of 15 minutes).",
          ], "Can you tell where the chorus starts in your song just by the music?"),
        ],
      },
      {
        title: "Finishing songs",
        weeks: [
          W("First finished song", [
            "Write lyrics for one verse and one chorus that show a picture rather than explain a feeling (2 sessions of 30 minutes).",
            "Fit the words to your melody; change words that fight the rhythm (30 minutes).",
            "Record a rough version, voice and instrument, start to end (30 minutes).",
          ], "Is the song finished enough that someone could hear it once and hum the chorus?"),
          W("Second song and a listener", [
            "Write a second short song with a different key or feel (3 sessions of 30 minutes).",
            "Play one song for someone and ask what line they remember (20 minutes).",
            "Write down 3 things you'll try in the next song (10 minutes).",
          ], "What line did your listener remember, and why that one?"),
        ],
      },
    ],
  },
  {
    id: "public-speaking",
    name: "Public speaking",
    icon: "🎤",
    area: "life",
    suggested: true,
    goal: "Plan and give a clear 5-minute talk with calm nerves, a simple structure and a strong ending.",
    materials: [
      { title: "Stand up, Speak out (University of Minnesota Libraries)", url: "https://open.lib.umn.edu/publicspeaking/", why: "A free open textbook on planning, practising and giving speeches." },
      { title: "Toastmasters International", url: "https://www.toastmasters.org/", why: "Find a local club to visit as a guest; guests can usually watch a meeting free." },
      { title: "TED", url: "https://www.ted.com/", why: "Free talks to study: openings, structure and endings." },
      { ...GUT, why: "Public-domain classics on speaking, such as Esenwein and Carnegie's The Art of Public Speaking (1915)." },
    ],
    stages: [
      {
        title: "Structure",
        weeks: [
          W("One message", [
            "Watch 2 TED talks and write each one's single main message in one sentence (40 minutes).",
            "Pick a topic you know well and write your own one-sentence message (15 minutes).",
            "Outline a 3-minute talk: opening, 3 points with one story or example each, ending that returns to the message (30 minutes).",
          ], "Can you say your talk's message in one sentence a stranger would understand?"),
          W("Openings and endings", [
            "Write 3 possible openings: a story, a question, a surprising fact; pick the best (20 minutes).",
            "Write an ending that tells the listener what to think or do (15 minutes).",
            "Read the textbook's chapter on introductions and conclusions (40 minutes).",
          ], "Would your opening make you want to hear the rest?"),
        ],
      },
      {
        title: "Delivery",
        weeks: [
          W("Practice out loud", [
            "Say the talk aloud from short notes (not a script) once a day (5 sessions of 10 minutes).",
            "Record it on video once; watch for filler words, pace and where you look (20 minutes).",
            "Practise 3 slow breaths before starting and a pause after each point (daily, 2 minutes).",
          ], "How many 'ums' did you count, and did it drop by the end of the week?"),
          W("Nerves and the room", [
            "Read the textbook's section on speaking anxiety and write down 2 things you'll try (30 minutes).",
            "Give the talk to one friend or family member and ask one question: what stuck? (20 minutes)",
            "Stretch the talk to 5 minutes by deepening one point, not adding more (30 minutes).",
          ], "What did your listener remember? Was it the part you meant?"),
        ],
      },
      {
        title: "A real audience",
        weeks: [
          W("The 5-minute talk", [
            "Rehearse the 5-minute version 4 times, timed (4 sessions of 10 minutes).",
            "Find a real chance to speak: a Toastmasters guest visit, a small group, a family gathering or a meeting at work.",
            "Give the talk, then write down what went well before what didn't (15 minutes).",
          ], "What went well? Name it before anything else."),
          W("Thinking on your feet", [
            "Practise 1-minute answers to random questions (pick topics from a jar): 5 a day for 4 days.",
            "Use a simple shape for each: point, reason, example, point (daily).",
            "Plan your next talk's message and outline (30 minutes).",
          ], "Can you answer a surprise question with a clear point in under a minute?"),
        ],
      },
    ],
  },
  {
    id: "personal-finance",
    name: "Personal finance basics",
    icon: "💵",
    area: "life",
    suggested: true,
    goal: "Know where your money goes, have a simple budget and a starter emergency fund, a plan for any debt, and a first understanding of saving for later.",
    notice: NOT_ADVICE,
    materials: [
      { title: "Khan Academy: Personal finance", url: "https://www.khanacademy.org/college-careers-more/personal-finance", why: "Free short lessons on budgeting, saving, credit, debt and investing." },
      { title: "Consumer Financial Protection Bureau", url: "https://www.consumerfinance.gov/", why: "Plain, free guides on credit reports, debt collection, loans and budgeting tools." },
      { title: "AnnualCreditReport.com", url: "https://www.annualcreditreport.com/", why: "The official free site for your credit reports from the three bureaus." },
      { title: "Investor.gov: Compound interest calculator", url: "https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator", why: "The SEC's free calculator to see how saving adds up over time." },
      { title: "MyMoney.gov", url: "https://www.mymoney.gov/", why: "The US government's free hub of money basics." },
    ],
    stages: [
      {
        title: "Seeing clearly",
        weeks: [
          W("Where the money goes", [
            "Write down every dollar in and out for the last 30 days from bank and card statements (2 sessions of 45 minutes).",
            "Sort the spending into needs, wants and debts; total each (30 minutes).",
            "Watch Khan Academy's budgeting lessons (about 30 minutes).",
          ], "What surprised you most in your 30 days?"),
          W("A simple budget", [
            "Make a one-page budget for next month: income, fixed bills, food, transport, giving, debt payments, savings (45 minutes).",
            "Pick one want to cut or trim this month and name where that money goes instead (15 minutes).",
            "Check your budget against real spending twice this week (2 sessions of 10 minutes).",
          ], "Did the money go where your budget told it to?"),
        ],
      },
      {
        title: "Safety and debt",
        weeks: [
          W("A starter emergency fund", [
            "Set a first target (for example one month of bare-bones costs) and open or label a separate savings account for it (30 minutes).",
            "Set up an automatic transfer, even a small one, on payday (15 minutes).",
            "Pull your free credit reports at AnnualCreditReport.com and check them for mistakes (45 minutes).",
          ], "Is anything on your credit report wrong? If so, the CFPB explains how to dispute it."),
          W("A plan for debt", [
            "List every debt: balance, interest rate, minimum payment (30 minutes).",
            "Learn the two common payoff orders, highest interest first (avalanche) or smallest balance first (snowball), and pick one (Khan Academy or CFPB, 30 minutes).",
            "Write the month-by-month plan for your first debt and set the payment (30 minutes).",
          ], "Which debt goes first, and when will it be paid off at your plan's pace?"),
        ],
      },
      {
        title: "Looking ahead",
        weeks: [
          W("Saving for later", [
            "Learn compound interest and try the Investor.gov calculator with 3 monthly amounts (30 minutes).",
            "Learn what a retirement account is (401(k), IRA) and what an index fund is from Khan Academy or Investor.gov (45 minutes).",
            "Write one sentence: what you'd like money to make possible in 5 years (10 minutes).",
          ], "What small monthly amount would you be glad you started now?"),
          W("A money routine", [
            "Set a 20-minute weekly money check: balances, bills due, budget versus real (put it on your calendar).",
            "Do the check twice this week to make it a habit (2 sessions of 20 minutes).",
            "Write your 3 money rules in your own words (15 minutes).",
          ], "Will you keep your weekly money check? What would make it easier?"),
        ],
      },
    ],
  },
];

/* ---------------- progress (stored in the lab's earned store, as strings) ---------------- */

/** The start of every task tick's key (KEYS.tick). */
export const TICK_PREFIX = "lp:t:";

/** The keys in va-lab-earned:v1 (all values strings, so older clients keep them through sync). */
export const KEYS = {
  /** a path you're on -> JSON {pace, start} */
  on: (pid: string) => `lp:on:${pid}`,
  /** a task ticked -> the day it was ticked (YYYY-MM-DD) */
  tick: (pid: string, s: number, w: number, t: number) => `${TICK_PREFIX}${pid}:${s}.${w}.${t}`,
  /** a week's notes -> the text */
  note: (pid: string, s: number, w: number) => `lp:n:${pid}:${s}.${w}`,
  /** a path made on this page -> JSON of OwnPath */
  own: (id: string) => `lp:own:${id}`,
  /** how many tasks Today picks (1 to 3) */
  today: "lp:today",
  /** a reader's story read -> the day it was ticked (YYYY-MM-DD); n = the story's chapter in the book (added Dec 7) */
  read: (pid: string, n: number) => `lp:r:${pid}:${n}`,
};
export const isLearningKey = (k: string) => k.indexOf("lp:") === 0;

/** Stories of a path's reader ticked as read, and how many it has. */
export function readerCounts(store: Record<string, string>, p: LearningPath): { done: number; total: number } {
  const stories = p.readers ? p.readers.stories : [];
  return { done: stories.filter((x) => !!store[KEYS.read(p.id, x.n)]).length, total: stories.length };
}
/** How many tasks Today picks: the saved choice, 1 to 3 (2 when unset). */
export const todayCount = (store: Record<string, string>) => Math.max(1, Math.min(3, Number(store[KEYS.today]) || 2));
/** How many tasks were ticked on `day` (YYYY-MM-DD; a tick's value is the day it was ticked). */
export function ticksOn(store: Record<string, string>, day: string): number {
  let n = 0;
  for (const [k, v] of Object.entries(store)) if (k.indexOf(TICK_PREFIX) === 0 && v === day) n++;
  return n;
}

export type Enrolment = { pace: Pace; start: string };
/**
 * A path made on this page: `blocks` are the weeks' task lists in order, the last one repeating up to `n` weeks (so a
 * list that repeats every week is stored once). Older entries (first version) had `weeks`, one list per week.
 */
export type OwnPath = { name: string; goal: string; n: number; blocks: string[][] };
/** Size caps (the store syncs whole entries, so keep them small). */
export const LIMITS = { noteChars: 4000, ownWeeks: 52, ownTasks: 12, taskChars: 200, nameChars: 80, goalChars: 300 } as const;

/** Tasks as typed (a blank line starts the next week) to blocks within the caps. */
export function toBlocks(text: string): string[][] {
  return text
    .split(/\n\s*\n/)
    .map((b) =>
      b
        .split("\n")
        .map((t) => t.trim().slice(0, LIMITS.taskChars))
        .filter(Boolean)
        .slice(0, LIMITS.ownTasks),
    )
    .filter((b) => b.length)
    .slice(0, LIMITS.ownWeeks);
}
/** A weeks count from a form field: whole, 1 to 52 (1 when empty or not a number). */
export const clampWeeks = (v: unknown) => {
  const n = Math.round(Number(v));
  return isFinite(n) && n >= 1 ? Math.min(LIMITS.ownWeeks, n) : 1;
};

/** A week's note as stored: a JSON string {t: when written, x: the text}, so sync keeps the later-written one. */
export const noteValue = (text: string, t = Date.now()) => JSON.stringify({ t, x: text.slice(0, LIMITS.noteChars) });
/** A stored note's text (older plain-text notes read as they are). */
export function noteText(raw: string | undefined): string {
  if (!raw) return "";
  try {
    const o = JSON.parse(raw) as { x?: unknown };
    if (o && typeof o === "object" && typeof o.x === "string") return o.x;
  } catch {
    /* a plain note */
  }
  return raw;
}

const parse = <T,>(s: string | undefined): T | null => {
  try {
    return s ? (JSON.parse(s) as T) : null;
  } catch {
    return null;
  }
};

export function enrolmentOf(store: Record<string, string>, pid: string): Enrolment | null {
  const e = parse<Partial<Enrolment>>(store[KEYS.on(pid)]);
  if (!e || typeof e.start !== "string") return null;
  return { pace: e.pace === "accelerated" ? "accelerated" : "standard", start: e.start };
}

/** Paths made on this page, as full paths (one stage, the weeks as given). */
export function ownPaths(store: Record<string, string>): LearningPath[] {
  const out: LearningPath[] = [];
  for (const k of Object.keys(store)) {
    if (k.indexOf("lp:own:") !== 0) continue;
    const o = parse<Partial<OwnPath> & { weeks?: unknown }>(store[k]);
    if (!o || typeof o.name !== "string") continue;
    const clean = (list: unknown): string[][] =>
      (Array.isArray(list) ? list : [])
        .map((w) => (Array.isArray(w) ? w.filter((t): t is string => typeof t === "string" && !!t.trim()).slice(0, LIMITS.ownTasks) : []))
        .filter((w) => w.length);
    // new form: blocks + n (the last block repeats); first-version form: one list per week
    const blocks = clean(o.blocks ?? o.weeks);
    if (!blocks.length) continue;
    const n = Array.isArray(o.blocks) ? clampWeeks(o.n) : Math.min(blocks.length, LIMITS.ownWeeks);
    const weeks: Week[] = [];
    for (let i = 0; i < n; i++) weeks.push(W(`Week ${i + 1}`, blocks[Math.min(i, blocks.length - 1)], "How did this week go? What will you keep or change?"));
    out.push({ id: k.slice("lp:own:".length), name: o.name, icon: "🌱", area: "life", goal: typeof o.goal === "string" ? o.goal : "", own: true, materials: [], stages: [{ title: "Your plan", weeks }] });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** Every week of a path in order, with its stage and week index. */
export type WeekRef = { s: number; w: number; n: number; week: Week; stage: Stage };
export function weeksOf(p: LearningPath): WeekRef[] {
  const out: WeekRef[] = [];
  p.stages.forEach((stage, s) => stage.weeks.forEach((week, w) => out.push({ s, w, n: out.length, week, stage })));
  return out;
}

export const weekDone = (store: Record<string, string>, pid: string, r: WeekRef) => r.week.tasks.length > 0 && r.week.tasks.every((_, t) => !!store[KEYS.tick(pid, r.s, r.w, t)]);
export const stageDone = (store: Record<string, string>, p: LearningPath, s: number) => weeksOf(p).filter((r) => r.s === s).every((r) => weekDone(store, p.id, r));

export function pathCounts(store: Record<string, string>, p: LearningPath): { done: number; total: number } {
  let done = 0;
  let total = 0;
  for (const r of weeksOf(p))
    r.week.tasks.forEach((_, t) => {
      total++;
      if (store[KEYS.tick(p.id, r.s, r.w, t)]) done++;
    });
  return { done, total };
}

/** Day number of a YYYY-MM-DD date (local days, no time zone surprises). */
export function dayNumber(ymd: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return NaN;
  return Math.round(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000);
}
/** Local YYYY-MM-DD (one implementation, shared with the site's other day counts: local-day.ts). */
export { ymd };

/**
 * Where a path stands: `focus` is the first week not finished (what to do now; the last week once all are done) and
 * `scheduled` the week the start date and pace point to. `ahead` > 0 ahead of schedule, < 0 behind.
 */
export function standing(store: Record<string, string>, p: LearningPath, e: Enrolment, today: string) {
  const weeks = weeksOf(p);
  const firstOpen = weeks.findIndex((r) => !weekDone(store, p.id, r));
  const focus = firstOpen < 0 ? weeks.length - 1 : firstOpen;
  const days = dayNumber(today) - dayNumber(e.start);
  const scheduled = days < 0 ? -1 : Math.min(weeks.length - 1, Math.floor(days / PACES[e.pace].days));
  return { weeks, focus, scheduled, finished: firstOpen < 0, notStarted: days < 0, ahead: scheduled < 0 ? 0 : focus - scheduled };
}

/** Monday-based week number of a day number (day 0 = Thursday, 1 Jan 1970). */
const weekOfDay = (d: number) => Math.floor((d + 3) / 7);

/**
 * Weeks in a row with at least one task ticked, ending this week (or last week, if nothing is ticked yet this week),
 * and the best run ever.
 */
export function streaks(store: Record<string, string>, today: string, paths: LearningPath[]): { current: number; best: number } {
  // only ticks of tasks that still exist (a deleted path's leftovers don't count)
  const valid = new Set<string>();
  for (const p of paths) for (const r of weeksOf(p)) r.week.tasks.forEach((_, t) => valid.add(KEYS.tick(p.id, r.s, r.w, t)));
  const weeks = new Set<number>();
  for (const [k, v] of Object.entries(store)) if (valid.has(k)) {
    const d = dayNumber(v);
    if (isFinite(d)) weeks.add(weekOfDay(d));
  }
  const now = weekOfDay(dayNumber(today));
  let current = 0;
  let w = weeks.has(now) ? now : now - 1;
  while (weeks.has(w)) {
    current++;
    w--;
  }
  let best = 0;
  const sorted = Array.from(weeks).sort((a, b) => a - b);
  let run = 0;
  sorted.forEach((x, i) => {
    run = i > 0 && sorted[i - 1] === x - 1 ? run + 1 : 1;
    if (run > best) best = run;
  });
  return { current, best };
}

/* ---------------- badges (remembered with the lab's, lab-badges.ts rememberEarned) ---------------- */

export type LearningBadge = { id: string; name: string; icon: string; how: string };
/**
 * The learning paths' badges. Ids start with "learn-" so they never meet a lab or article badge. Private: they are
 * not in lab-badges.ts ALL_LAB_BADGES, so they show only on this page and add no XP.
 */
export const LEARNING_BADGES: LearningBadge[] = [
  { id: "learn-first-week", name: "First week done", icon: "🌱", how: "Tick every task of one week on any path." },
  { id: "learn-four-weeks", name: "Four weeks in a row", icon: "🔥", how: "Tick at least one task in 4 weeks running." },
  { id: "learn-stage", name: "A stage finished", icon: "🪜", how: "Finish every week of one stage." },
  { id: "learn-path", name: "A whole path", icon: "🏔️", how: "Finish every week of a path." },
];

/** Which learning badges the store has met (earned or not yet remembered). */
export function badgesMet(store: Record<string, string>, paths: LearningPath[], today: string): string[] {
  let week = false;
  let stage = false;
  let whole = false;
  for (const p of paths) {
    const ws = weeksOf(p);
    if (ws.some((r) => weekDone(store, p.id, r))) week = true;
    if (p.stages.some((_, s) => stageDone(store, p, s))) stage = true;
    if (ws.length && ws.every((r) => weekDone(store, p.id, r))) whole = true;
  }
  const out: string[] = [];
  if (week) out.push("learn-first-week");
  if (streaks(store, today, paths).best >= 4) out.push("learn-four-weeks");
  if (stage) out.push("learn-stage");
  if (whole) out.push("learn-path");
  return out;
}

/** Up to `n` tasks for today across the paths you're on: the next open task of each focus week, turning daily. */
export type TodayTask = { pid: string; path: string; s: number; w: number; t: number; text: string };
export function todayPicks(store: Record<string, string>, paths: LearningPath[], today: string, n: number): TodayTask[] {
  const pool: TodayTask[][] = [];
  for (const p of paths) {
    const e = enrolmentOf(store, p.id);
    if (!e) continue;
    const st = standing(store, p, e, today);
    if (st.finished) continue;
    const r = st.weeks[st.focus];
    const open = r.week.tasks.map((text, t) => ({ pid: p.id, path: p.name, s: r.s, w: r.w, t, text })).filter((x) => !store[KEYS.tick(p.id, x.s, x.w, x.t)]);
    if (open.length) pool.push(open);
  }
  if (!pool.length) return [];
  const day = dayNumber(today);
  const start = isFinite(day) ? day % pool.length : 0;
  const order = pool.slice(start).concat(pool.slice(0, start));
  const out: TodayTask[] = [];
  // one task from each path first, then a second round
  for (let round = 0; out.length < n && round < 6; round++)
    for (const list of order) {
      if (out.length >= n) break;
      if (list[round]) out.push(list[round]);
    }
  return out;
}

# Every text in every language: the multilingual plan (Dec 22, 2026)

Goal (Skylar): every work on Verses Across readable in as many languages as possible, so the site works for as many
people as possible. This doc is research + a plan; nothing here is built yet. Roadmap rows it feeds: **AX** (fill the
gaps in a column's language), **AT** (AI translations of texts with no English), **SH** (share our AI translations),
**SEO** (hreflang). Verified = checked on the web on Dec 22, 2026 (eBible.org's `translations.csv`, Tanzil's
translation page, the Sefaria API, Hugging Face / GitHub voice lists). Unverified = from memory or a search snippet;
check before importing.

## 1. Where we are

- **218 versions of 158 works** (`data/catalog.json`), 16 language codes (`src/lib/languages.ts`). 208 versions are
  human or public-domain; 10 are our AI translations (`kind: "ai"`).
- **178 of 218 versions are English.** 134 of 158 works exist only in English (about 16.1 million words).
- Works a reader can use in each non-English language today (human/PD text unless marked AI):

| Language | Works | Which |
|---|---:|---|
| Spanish | 4 | Bible (RVR 1909 + AI Deuterocanon), Qur'an (Cortés, Tanzil non-commercial), Popol Vuh (Ximénez), Cuentos y leyendas |
| French | 4 | Bible (Segond 1910 + AI Deuterocanon), Qalēmentos (Grébaut), Testament in Galilee (Guerrier), Contes et légendes |
| German | 1 | Bible (Luther 1912 + AI Deuterocanon, Elberfelder 1905) |
| Italian | 1 | Bible (Riveduta, Diodati) |
| Portuguese | 1 | Bible (Bíblia Livre) |
| Russian | 1 | Bible (Synodal) |
| Arabic | 3 | Bible (Van Dyck), Qur'an (Tanzil Uthmani), Hadith |
| Hebrew | 4 | Bible (WLC + Salkinson–Ginsburg Hebrew NT), Tanakh (Masoretic), Mishnah, Talmud |
| Classical Chinese | 6 | Tao Te Ching, Analects, Mencius, Great Learning, Doctrine of the Mean, I Ching (originals, not modern Chinese) |
| Pali / Sanskrit / Gurmukhi / Ge'ez / Greek / Latin | 3 / 1 / 1 / 2 / 2 / 1 | originals: Dhammapada, Tipiṭaka, Abhidhamma; Gita; Guru Granth Sahib; Meqabyan, Sinodos; Greek Bible ×2; Vulgate |

- **Not one** of the world's next-largest reading languages (Hindi, Bengali, Urdu, Indonesian, modern Chinese,
  Japanese, Swahili, Turkish, Persian...) has a single version.
- **The interface is English only** (section 5). So even the Spanish Bible sits inside English menus.
- Full per-work matrix: appendix A at the end of this doc.

## 2. Target languages (ranked)

Ranking = (a) people reached (approximate total speakers, L1+L2, rounded from public Ethnologue-style summaries; not
re-verified this session), (b) where the readers of each tradition live, (c) what we can do cheaply (existing PD texts,
voices, model quality).

**Tier 1 (first 8): Spanish, Portuguese (BR), French, Hindi, Arabic, Chinese (Simplified + Traditional),
Indonesian, Russian.**

| Lang | ~Speakers | Why first |
|---|---|---|
| es | 560M | Latin America + Spain; Bible and Qur'an already; Kokoro voices; best AI quality |
| pt | 265M | Brazil (largest Catholic + large evangelical population); Bible already; Kokoro voices |
| fr | 310M | France + francophone Africa (Christian and Muslim); Bible, Qur'an PD (Kazimirski) |
| hi | 600M | Hindu, Buddhist, Sikh, Jain readers; Gita/Upanishads/GGS home; Kokoro Hindi voices; Bible IRV (CC BY-SA) |
| ar | 330M+ | Qur'an, Hadith, Bible (Van Dyck) already; RTL UI is the main work |
| zh | 1.1B+ | Tao/Confucian/Buddhist home; Chinese Union Version Bible is PD (we don't have it yet!) |
| id | ~200M+ | Largest Muslim country; Tanzil has 3 Indonesian Qur'an translations; Bible options open-licensed |
| ru | 255M | Orthodox + Central Asian Muslim readers; Bible already; Krachkovsky/Kuliev Qur'an on Tanzil |

**Tier 2 (next 11): Bengali, Urdu, German, Japanese, Turkish, Persian, Swahili, Vietnamese, Korean, Tagalog, Italian
(finish).** Bengali and Urdu are huge (≈280M / ≈230M) and share Hindi's Bible (IRV) and Tanzil Qur'an sources; German
is a big reading/search audience with lots of PD; Japanese/Korean/Vietnamese are the Mahayana + Confucian homes;
Turkish and Persian are Muslim and Sufi homes (Rumi, Hafiz, Sadi, Attar were written in Persian); Swahili + Tagalog
open East Africa and the Philippines.

**Tier 3: Tamil, Telugu, Marathi, Punjabi, Thai, Amharic, Yoruba, Hausa, Polish, Ukrainian, Hebrew (UI), Malay,
Nepali, Gujarati, Burmese, Sinhala, Khmer.**

**Tradition-home track (runs beside the tiers).** Some works should get their home language early even if the
language is Tier 3, because that is who they belong to:

| Works | Home language(s) | Note |
|---|---|---|
| Meqabyan, Sinodos, Didascalia, Qalēmentos, Galilee, Testament of Our Lord, Kebra Nagast, 1 Enoch, Jubilees | Amharic (+ Ge'ez original) | Ethiopian/Eritrean Orthodox canon; we already hold Ge'ez for two |
| Guru Granth Sahib | Punjabi (Gurmukhi) + Hindi | Gurbani stays in Gurmukhi; add Punjabi/Hindi meaning + transliteration |
| Kojiki, Nihongi | Japanese | Original is classical Japanese/kanbun |
| Rumi, Hafiz, Sadi (Gulistan, Bustan), Attar, Khayyam; Avesta texts | Persian | Persian originals are PD (source licences to check) |
| Dhammapada, Jataka, Tipiṭaka | Sinhala, Thai, Burmese, Khmer | Theravada countries |
| Lotus, Diamond Sutra | Chinese (Kumārajīva), Japanese, Korean, Vietnamese | Chinese originals exist (CBETA; licence unverified) |
| Kalevala | Finnish | Original is Finnish and PD |
| Yoruba Legends | Yoruba | |
| Popol Vuh | Spanish (have), K'iche' original | |

## 3. Free / public-domain translations that already exist

### Bibles (eBible.org, verified from its translations.csv, Dec 22)

`import-ebible.ts` already imports any eBible id, so each of these is a catalog entry + one import run.

| Lang | Have | Add (full OT+NT, redistributable) | Licence |
|---|---|---|---|
| es | RVR 1909 | (spabes, spabll = "Free Bible" drafts, see note) | PD |
| pt | Bíblia Livre | porbrbsl (draft series) | PD |
| fr | Segond 1910 | fra_fob (Ostervald), frajnd (Darby) | PD |
| de | Luther 1912, Elb. 1905 | deutkw (Kautzsch-Weizsäcker Textbibel), deu1951 (Schlachter 1951) | PD; Schlachter CC BY |
| zh | — | **cmn-cu89s / cmn-cu89t (Chinese Union Version, simplified + traditional)** | PD |
| hi | — | hin2017 (Indian Revised Version) | CC BY-SA |
| bn | — | benirv (IRV) | CC BY-SA |
| ur | — | urd (IRV, Urdu script); urdgvu (Geo) | BY-SA; Geo is BY-NC-ND |
| id | — | ind (TSI; OT only 502 of 929 ch), indayt (AYT, full) | BY-SA; AYT BY-NC |
| ko | — | kor (1910) | PD |
| vi | — | vie1934 (1923/1934) | PD |
| fa | — | pesOPV (Old Persian Version) | PD |
| uk | — | ukr1871 (Kulish/Puluj 1905) | PD |
| tl | — | tglulb (Unlocked Literal) | CC BY-SA |
| sw | — | swhulb (Unlocked Literal), swhonen (Biblica) | CC BY-SA |
| ta / te / mr / pa | — | tam2017, tel2017, mar, pan (IRV) | CC BY-SA |
| yo / ha | — | yor, hausa (Biblica Open) | CC BY-SA |
| tr / pl | — | turytc, polubg | CC BY-**ND** (no changes, no gap-fill inside) |
| ja | — | only jpnm "Freedom Bible" (draft) | PD |
| am | — | eBible has the NT only, "Other licence" | not usable yet |
| nl | — | nld (1917), nld1939 (Canisius, with DC) | PD |

Note on eBible's 2026 "Freedom Bible" / "Free Bible for the World" series (es spablm/spabll, fr frasbl, pt porbrbsl,
it itafb, ru rusfb, ja jpnm, th thafb, uk ukrfb): public domain, but the Japanese copyright page says "this is a draft
translation" and none states how they were made or from what source (verified for jpnm; my guess is machine-assisted).
Don't present them as established human translations; if used, label them "draft".

### Qur'an (Tanzil, verified)

Tanzil's terms: "The translations provided at this page are for non-commercial purposes only. If used otherwise, you
need to obtain necessary permission from the translator or the publisher." Using more than three needs a link back to
tanzil.net/trans. We already use Cortés (Spanish) on these terms. Tier 1-2 options on Tanzil: pt El-Hayek; fr
Hamidullah; de Bubenheim & Elyas (+3); ru Kuliev, Krachkovsky, Sablukov (+6); hi Farooq Khan & Ahmed; bn Muhiuddin
Khan, Zohurul Hoque; ur Jalandhry, Maududi (+6); id Kemenag (Ministry), Quraish Shihab; zh Ma Jian (Hans + Hant); ja,
ko (translator unknown); tr Diyanet (+9); fa Fooladvand, Ansarian (+11); sw Al-Barwani; ha Gumi; ta Jan Trust; ms
Basmeih. Truly PD options: French **Kazimirski** (1869 ed., full text on fr.wikisource, verified), Du Ryer, Savary;
German Henning 1901 / Rückert (unverified); Russian Sablukov (19th c., PD by age).

### Jewish texts (Sefaria API, verified for Genesis, Mishnah Berakhot, Berakhot, Pirkei Avot)

PD on Sefaria: French Bible du Rabbinat 1899 (Torah; Zadoc Kahn); German Zunz Bible 1838, Hirsch Pentateuch
1867-78, Wohlgemuth 1899; Italian Luzzatto Pentateuch 1872; Polish Cylkow Bible; Esperanto Zamenhof OT; Yiddish
Yehoyesh Tanakh (CC0); **German Talmud Bavli, Lazarus Goldschmidt 1929** (PD) and German Mischnajot (Berlin
1887-1933); French Jerusalem Talmud (Schwab 1878-90). Many others are "unknown" or CC BY-NC (e.g. Russian Torah by
Slivniak) or CC BY-NC-ND (Ribco Spanish Tanakh).

### Buddhist texts (SuttaCentral)

Translations made in SuttaCentral's Bilara system must be CC0, including non-English ones (e.g. German by
Sabbamitta); legacy translations carry their own licences (often CC BY-NC-SA). **Important:** SuttaCentral's
licensing page politely asks that its content "not be scraped or used in any way for the creation of datasets for
generative AI or similar" (quoted in a SuttaCentral forum thread, Dec 2026; verified via the thread, not the page
itself). It is a request, not a licence term, but it is the community's clear wish. See decision D4.

### Other major works (sample; mostly unverified)

| Work | Tier 1/2 PD options | Status |
|---|---|---|
| Tao Te Ching | de Richard Wilhelm (1911/1919; Projekt Gutenberg-DE has it) | verified listing; Wilhelm d. 1930 = PD |
| Analects, Mencius, I Ching | de Wilhelm (1910-24); fr Couvreur (d. 1919) | unverified |
| Bhagavad Gita | es Roviralta Borrell 1896/1910 (d. 1926) | translator dates verified; only a PDF scan found |
| Dhammapada | de K. E. Neumann 1893 | unverified |
| Iliad / Odyssey | es Segalá y Estalella; fr Leconte de Lisle; de Voss | unverified |
| Talmud, Mishnah | de Goldschmidt / Mischnajot | verified (Sefaria, PD) |
| Guru Granth Sahib | Hindi/Devanagari transliteration (mechanical); Punjabi/Hindi meaning (BaniDB etc.) | licences unclear |
| Hadith | fawazahmed0/hadith-api has many languages, but the translations come from copyrighted editions | risky, unverified |
| Kitáb-i-Aqdas, Hidden Words | Bahá'í Reference Library has authorized translations in many languages | copyrighted; terms unverified |

**Originals in living languages (quick human versions, no AI):** many works we show only in English were written
in a language people still read, and those originals are PD: Montaigne, Pascal, Descartes, Rousseau, Le Bon (French);
Kant ×4, Nietzsche ×2, Schopenhauer, Freud, Jung (German); Kalevala (Finnish); Rumi, Hafiz, Sadi, Attar, Khayyam
(Persian); Spinoza, Imitation of Christ, Augustine, Lucretius, Ovid, Virgil (Latin); Homer, Hesiod, Plato, Aristotle,
Epictetus, Marcus Aurelius, the tragedians (Greek; Perseus texts are CC BY-SA). Sources: Wikisource in each
language, Gutenberg / Projekt Gutenberg-DE, Perseus (all per-text, unverified). These double as the source text for any
later AI translation.

## 4. AI translation where nothing free exists

**Rule of the source.** Translate from the original language whenever we hold it (Hebrew, Greek, Arabic, Pali,
Sanskrit, Classical Chinese, Ge'ez, Gurmukhi); otherwise import the original first if it is PD; only then fall back to
a PD English translation, labelled as a double hop ("AI translation of Legge's English (1891), not of the Chinese").
Translating 19th-century English inherits its archaisms and its translator's interpretations, so the double hop is the
weakest option and should be marked as such.

**Size and effort.** Word counts below use the shortest full English version of each work (our own count).

| Set | Works | Words | × 8 Tier-1 langs | Rough Claude effort |
|---|---:|---:|---:|---|
| Shelf A: short, most-read texts (Gita, Dhammapada, Tao Te Ching, Analects, Yoga Sutras, Thomas, Hidden Words*, Diamond Sutra, Great Learning, Mean, Golden Verses, Enchiridion, Ptahhotep, Art of War, Sepher Yetzirah, Popol Vuh, Enuma Elish, Gathas, Hsiao King, Rubaiyat) | 20 | ~160k | ~1.3M | ~13 session-days; ~6-9M tokens |
| Shelf B: core mid-size (Upanishads, 1 Enoch, Lotus, Kojiki, Gilgamesh, Jubilees, Meditations, Imitation, Book of the Dead, HYP, Epistle of the Apostles, Hammurabi, Cloud of Unknowing, Kebra Nagast, Edda, Hafiz, Attar, Jataka, Zhuangzi, Liezi, Mencius, Shih King, I Ching) | ~23 | ~1.0M | ~8M | ~80 session-days; ~40-60M tokens |
| Everything except the Talmud | 157 | ~20.3M | ~160M | not realistic on a plan; would be ~1B tokens |

How the numbers were made (estimates, not measurements): our own record is "roughly a day of work per ~100k words with
checking" (roadmap AT) and the Deuterocanon gap-fill (4,082 verses per language from the Greek, 13 workers, one day
per language). Tokens: ~0.5M per 100k words per language for Latin-script targets (source in, translation out, 20%
review); I'm guessing Indic, Arabic and CJK cost 1.5-3× more output tokens per word. Conclusion: **Shelf A in all of
Tier 1 fits in the Dec 24 - Jan 3 window; Shelf B is a multi-month track; "everything in every language" needs a
priority list, not a sprint.**

\* Hidden Words and Aqdas: see decision D3.

**QA method (proven on the Deuterocanon; extend it):**
1. **Brief per language and tradition:** a style anchor (a PD human translation's register, as RVR 1909 style was
   used for Spanish), a **glossary** per tradition per language (divine names: "el Señor" vs "Jehová"; keep Dao/Tao,
   dharma/dhamma, Allah, Waheguru untranslated where the community does; Sanskrit terms in Hindi stay Sanskrit), names
   and numbers rules.
2. **Verse-locked output:** one line per source verse id; machine checks for count, empty/duplicate lines, digits
   and numbers, wrong-script characters, untranslated English left in, length-ratio outliers.
3. **Second pass, fresh reviewer model, ~20% sample against the original**, plus targeted scans of every number,
   negation and proper name. Benchmark from AX Spanish: 7 real errors in 791 sampled verses (~1%).
4. **Back-translation spot check (~5%)** by a different model into English, compared with the source meaning; a
   disagreement sends the passage back for review.
5. **Fluent-reader invite:** every AI verse gets the existing feedback button; corrections from native readers are
   logged and applied (credited by name only with the reader's consent).
6. **Labels in the reader's own language:** "AI translation · not checked by a human translator · from the Pali",
   never mixed into a human column (the AX pattern), never a default column, never in daily-verse cards.

**Never:** replace an original-language text; AI-translate the **Qur'an** (see D1); present AI as a community's
authorized translation; AI-translate text whose source licence is ND, or SA text into a non-SA output.

## 5. The interface (UI) itself

**Dec 28 update (the owner's yes): the foundation is built, and Spanish is on.** `src/i18n/` has `t()` / `useT()` /
`<T>` / `plural()`, one string file per area (`src/i18n/strings/*.ts`, English + Spanish), modern Spanish book names
for the chrome (mostly as in the Reina-Valera; `books-es.ts`), and the setting "Interface language" in Settings >
Reading (`settings.ts uiLang`, `ui-lang-flag.ts UI_LANG_DEFAULT_ON = true`; it shipped dark first). English stays the
default; `?ui=es` / `?ui=en` pick a language from a link. No `/es/` paths yet; the server still renders English. What is and isn't extracted: `docs/i18n-es-glossary.md`.
**Dec 28, later: Portuguese (Brazil) and French too**, the same way: `src/i18n/strings/pt/*.ts`, `strings/fr/*.ts`
(100% of the keys), book names as in the Bíblia Livre (`books-pt.ts`) and the Louis Segond 1910 (`books-fr.ts`), shelf
names for all three (`shelves.ts`), `?ui=pt` / `?ui=fr`, plurals with 0 in the singular for both (`pluralForm`).
Glossaries: `docs/i18n-pt-glossary.md`, `docs/i18n-fr-glossary.md`. Tests:
`scripts/test-i18n.mts` (missing keys, coverage), `scripts/test-ui-lang.mts` (the flag). The paragraphs below are the
Dec 22 research, kept as written.

**Today:** English only. No i18n library (`next-intl`, `i18next`, `react-intl`: none), no string tables;
`<html lang="en">` is hard-coded in `src/app/layout.tsx`. Text is inline across 489 source files (~136k lines):
~1,250 JSX text nodes, ~920 `title=`/`aria-label=`/`placeholder=`/`label=` strings, plus thousands of string
literals in `.ts` (many are data). Editorial content: catalog "about" texts ~42k words, tradition doorways ~40k,
study paths ~11k, people ~19k, themes ~3.6k, articles ~266k.

What already helps: each version carries `dir`, and reader columns render RTL text correctly; `navigator.language`
is already read in two places (`today-card.tsx`, `speech.ts`); fonts for Greek, Hebrew, Arabic load lazily via
`next/font` and Ge'ez falls back to system Ethiopic fonts.

What's missing:
- **String extraction.** Add `src/i18n/en.ts` (a typed object, the source of truth) + `src/i18n/<lang>.ts`, and a
  tiny `t()` / `useT()` (no library needed; keeps bundles small and works on old Safari). Move strings file by file
  with parallel workers; `tsc` catches missing keys.
- **Locale choice.** `/es/...` path prefix via Next 16's `proxy.ts` (installed docs:
  `node_modules/next/dist/docs/01-app/02-guides/internationalization.md`), a cookie, and a first-visit suggestion
  from `Accept-Language`. Language picker in the header and settings. The version picker defaults to the locale's
  version(s) plus the original.
- **RTL chrome.** Columns are fine, but the chrome uses 465 physical-side Tailwind classes (`ml-`, `pr-`, `left-`,
  `text-right`...) vs 24 logical ones. A mechanical pass to `ms-/me-/ps-/pe-/start-/end-` is needed before ar, ur, fa,
  he UIs.
- **Fonts.** Add lazy `:lang()` rules + Noto fonts (not preloaded) for Devanagari, Bengali, Gurmukhi, Tamil, Telugu,
  Thai, CJK (system fonts first: CJK webfonts are huge), Ethiopic (Noto Serif Ethiopic).
- **Search.** `RAW_WORD = /[\p{L}\p{M}\p{N}]+/gu` treats a whole Chinese, Japanese or Thai sentence as one "word".
  Segment at build time (Node `Intl.Segmenter`) and use character bigrams for queries as a fallback for old browsers.
- **SEO / hreflang (row SEO).** Chapter canonicals currently ignore `?v=`, so non-English text isn't indexed on its
  own. Give each localized chapter a real URL (`/es/read/bible/jhn/3`, Spanish UI + Spanish column first), hreflang
  alternates + `x-default`, a sitemap per locale. Only emit a localized page when that work actually has text in that
  language (UI-only translations of English text would be thin duplicates).

**Effort (estimate):** extraction + plumbing ~4-6 session-days (once). Per language: UI strings (~30k words)
half a day with review; editorial content (catalog/doorways/study paths, ~100k words) ~1 day; articles ~3 days
(later). RTL pass ~1-2 days once.

## 6. Audio

Recorded voices today (`.cache-audio/index.json`, which goes to R2; `public/audio/index.json` is an old local copy):

| Lang | Recorded | Engine |
|---|---|---|
| en | WEB, KJV full; ASV, YLT, BBE, JPS 1917 human | Kokoro (af_heart, am_michael, bf_emma, bm_george); LibriVox; Armenta |
| es | RVR 1909 full ×2 | Kokoro ef_dora; LibriVox (1,167 chapters) |
| fr | Segond full | Kokoro ff_siwis; LibriVox (41) |
| it | Riveduta full; Vulgate (read with the Italian voice) | Kokoro if_sara |
| pt | Bíblia Livre full | Kokoro pf_dora |
| el | Greek Bible (Septuagint + TR) | Piper el_GR-rapunzelina; LibriVox (66) |
| de, he | partial | LibriVox (59 / 88 chapters) |

Every other language falls back to the device's own voice (Web Speech API, `src/lib/speech.ts`), which works for any
language the phone has.

What local TTS can add (verified lists): **Kokoro-82M** supports 9 languages: US/UK English, Spanish, French,
Italian, Brazilian Portuguese, **Hindi (4 voices, grade C), Japanese (5, C), Mandarin (8, D)**. **Piper** (VOICES.md,
now archived) has Arabic, German, Russian, Hindi, Swahili, Chinese, Turkish, Persian, Vietnamese, Polish, Ukrainian,
Malayalam, Nepali; none for Bengali, Urdu, Indonesian, Japanese, Korean, Tagalog, Thai, Amharic, Yoruba, Hausa,
Tamil, Telugu, Marathi, Punjabi, Hebrew. Beyond that: Meta's MMS-TTS covers 1,000+ languages but is CC BY-NC
(unverified; fine for a free site, not commercial); Qwen3-TTS (local skill notes) for zh/ja/ko. Audio is GPU work:
heavy-jobs rules, one job at a time.

## 7. Phased plan

**Phase 1 - biggest reach, least effort (Dec 24 - Jan 3 window)**
No AI translation of scripture needed except finishing AX.
1. Language plumbing: add `hi, bn, ur, id, zh-Hant, ja, ko, vi, fa, uk, tl, sw, tr, ta, te, mr, yo, ha, am, fi` to
   `languages.ts` (with `dir`), `:lang()` font rules, and a `licenseFlags` field in the catalog (`nc`, `sa`, `nd`) so
   NC texts can be switched off if the site ever earns money.
2. Import the PD/open Bibles above: **Chinese Union Version (Hans + Hant)**, Hindi/Bengali/Urdu/Tamil/Telugu/
   Marathi/Punjabi IRV, Korean 1910, Vietnamese 1923, Persian OPV, Ukrainian Kulish, Swahili, Tagalog, Indonesian,
   Yoruba, Hausa, Dutch 1917, French Ostervald, German Textbibel. ~20 versions, catalog + `import-ebible.ts` runs.
3. Qur'an: add human Tanzil translations (unchanged, credited, link back): fr Hamidullah (or PD Kazimirski), pt
   El-Hayek, ru Kuliev, hi Farooq Khan, bn Muhiuddin Khan, ur Jalandhry, id Kemenag, zh Ma Jian, tr Diyanet, fa
   Fooladvand, sw Al-Barwani, ha Gumi, ta Jan Trust, de Bubenheim.
4. Sefaria PD: French Rabbinat Torah, German Zunz Tanakh, German Goldschmidt Talmud + Mischnajot, Italian Luzzatto,
   Polish Cylkow, Yiddish Yehoyesh.
5. Originals in living languages: Kalevala (fi), Montaigne/Pascal/Descartes/Rousseau/Le Bon (fr), Kant/Nietzsche/
   Freud/Jung/Schopenhauer (de), Wilhelm's Tao Te King (de), Kazimirski Qur'an (fr).
6. Finish AX: Deuterocanon in Italian (Diodati) and Russian (Synodal) from the Greek, the existing method.
7. Start UI extraction (`src/i18n/en.ts` + `t()`), language picker, `/es` prefix; ship Spanish, Portuguese and
   French UI first.

**Phase 2 - Tier 1 complete (January - February)**
8. Shelf A AI translations into all 8 Tier-1 languages, from originals where held (Gita from Sanskrit, Dhammapada
   from Pali subject to D4, Tao/Analects/Mean/Great Learning from Chinese, Thomas/Enoch from English only after
   checking for PD originals), with the QA steps in section 4.
9. UI in Hindi, Arabic (after the RTL pass), Chinese, Indonesian, Russian; editorial content (catalog, doorways,
   study paths) in all Tier 1.
10. hreflang + per-locale sitemaps; CJK/Thai search segmentation.
11. Audio: Kokoro Hindi (Gita, Hindi Bible), Mandarin (CUV), Japanese later; Piper Arabic/Russian/German.
12. Amharic tradition-home track: Ethiopian corpus (Meqabyan, Sinodos from Ge'ez; Kebra Nagast, Enoch, Jubilees).

**Phase 3 - Tier 2 and depth (March onward)**
13. Tier 2 UI + Shelf A; Shelf B into Tier 1; Persian originals for the Sufi poets; Japanese Kojiki/Nihongi originals.
    - Dec 28: the Persian originals and the Kojiki are done. **The Nihon Shoki original is HELD** (not in the catalog;
      `data/texts/nihongi/shoki-kanbun/` and `scripts/import-nihongi.ts` stay uncommitted). The Chinese Wikisource copy
      has about 150 missing characters that show as blanks (e.g. 1.json:42, 11.json:28), ■ placeholders, 24 "《十三》" day
      marks, about 80 unpaired 』, mixed brackets, a stray ":" and inserted headings. It also likely descends from the
      J-TEXT files at kikuchi2.com, so the 95-98% match against them was not an independent check. To ship it, find a
      clean source with a separate line of typing (or proofread against page images of a public-domain edition).
14. Tier 3 UIs; MMS or device voices; community correction loop; SH: publish our AI translations (CC0) per
    language on the Internet Archive.

**Top 10 first steps, in order**
1. Add the new language codes + font rules + catalog licence flags.
2. Import Chinese Union Version (simplified + traditional).
3. Import Hindi IRV, Bengali IRV, Urdu IRV, Korean 1910, Vietnamese 1923, Persian OPV, Ukrainian Kulish.
4. Import Indonesian, Swahili, Tagalog, Yoruba, Hausa, Tamil, Telugu, Marathi, Punjabi Bibles.
5. Add Tanzil human Qur'an translations for every Tier 1 + Tier 2 language (needs D1/D2 decision).
6. Import Sefaria PD German/French/Italian/Polish Jewish texts.
   Held (2026-12-28): the French Bible du Rabbinat (`rabbinat-1899`). Sefaria's text is French Wikisource's, not
   proofread there, and some words and names differ from the 1899 print (Lia/Léa, Genesis 31:2), so it may follow a
   later printing still under copyright. The importer makes it only with `--held`.
7. Finish AX Italian + Russian Deuterocanon.
8. Build `src/i18n` + `t()` + language picker; extract strings; ship es/pt/fr UI.
9. Write per-language glossaries + briefs; run Shelf A into Spanish and Hindi first as the pilot, measure error rate.
10. Import PD originals in living languages (Kalevala, French and German philosophers, Wilhelm, Kazimirski).

## 8. Decisions for Skylar (and risks)

- **D1. Qur'an: no AI translations.** Muslims treat any translation as "translation of the meanings", the Arabic
  is never replaced, and established translations are strongly preferred. Egypt's Dar al-Ifta (Jan 2026) ruled
  that relying on AI to interpret the Qur'an is impermissible (press reports differ on whether "translation" is
  covered; the Arabic title mentions only tafsir). Tanzil already offers human translations in ~40 languages.
  Recommendation: human translations only, Arabic always beside them, labelled "translation of the meaning". The
  same caution applies to Hadith.
- **D2. Non-commercial texts.** Tanzil translations, Indonesian AYT, several Sefaria texts and the Urdu Geo Bible
  are non-commercial only. Fine while Verses Across is free with no ads, but the site belongs to E-Knapp LLC: the
  licence flags make them easy to switch off if that ever changes.
- **D3. Communities with authorized translations.** The Bahá'í Faith (Aqdas, Hidden Words), Sikh bodies (GGS
  meaning) and some churches have official or authorized translations. AI renderings there can look like rivals.
  Recommendation: link to or import the authorized ones where the terms allow; AI only with a clear "unofficial"
  label, or not at all.
- **D4. SuttaCentral's AI request.** Their CC0 texts are legally free, but they ask that nobody use them for
  generative AI. Recommendation: don't AI-translate Sujato's English; use SuttaCentral's own human translations in
  other languages (CC0), and for AI work start from a Pali edition from another source, or ask SuttaCentral first.
- **D5. Share-alike / no-derivatives.** The Indian IRV Bibles and Biblica Open versions are CC BY-SA: displaying
  them is fine; anything derived from them (edits, gap-fills translated from them) must also be CC BY-SA, so
  gap-fills come from the Hebrew/Greek instead. Turkish YTC and Polish UBG are CC BY-ND: show unchanged and don't
  gap-fill inside their columns.
- **D6. AI scripture in languages that already have beloved translations.** For the Bible in Tier 1 we import
  human translations and never AI-translate whole Bibles; AI fills only real gaps (AX). For works where a language
  has no translation at all, AI is a first bridge, labelled, with native-reader corrections invited.
- **D7. eBible "Freedom Bible" drafts.** Public domain but marked as drafts with no stated method. Recommendation:
  skip, or label "draft".
- **D8. Budget.** Shelf A × Tier 1 fits the Dec 24 - Jan 3 window; Shelf B is months; "all 158 works in 30
  languages" is not a sprint. The priority list above is the honest version of "everything everywhere".

## Appendix A. Coverage matrix (all 158 works)

Words = the largest English version (or the only version). "Human/PD versions" counts versions by language code
(`en×3` = three English versions). Tradition = first tradition that lists the work in the catalog.

| Tradition | Work id | Words (largest EN) | Human/PD versions (lang×n) | AI versions |
|---|---|---:|---|---|
| African & Diaspora Traditions | yoruba | 12.8k | en | - |
| Ancient Egypt & Near East | book-of-the-dead | 58.3k | en | - |
| Ancient Egypt & Near East | gilgamesh | 18.6k | en | - |
| Ancient Egypt & Near East | hammurabi | 10.6k | en | - |
| Ancient Egypt & Near East | enuma-elish | 7.6k | en | - |
| Ancient Egypt & Near East | ptahhotep | 5.5k | en | - |
| Ancient Egypt & Near East | egypt-hittite-treaty | 1.6k | en | - |
| Ancient Egypt & Near East | mesha-stele | 0.6k | en | - |
| Bahá'í Faith | aqdas | 19.2k | en | - |
| Bahá'í Faith | hidden-words | 8.1k | en | - |
| Buddhism | tipitaka | 2217.3k | en pi | - |
| Buddhism | abhidhamma | 812.6k | pi | - |
| Buddhism | lotus-kern | 95.4k | en | - |
| Buddhism | jataka | 87.8k | en | - |
| Buddhism | lotus | 41.3k | en | - |
| Buddhism | dhammapada | 10.0k | en pi | - |
| Buddhism | diamond-sutra | 7.1k | en | - |
| Christianity | summa | 2485.9k | en | - |
| Christianity | bible | 933.0k | en×13 es fr it×2 pt de×2 ru la el×2 ar he | es fr de |
| Christianity | ante-nicene-fathers | 527.5k | en | - |
| Christianity | baltimore-catechism | 198.8k | en | - |
| Christianity | confessions | 111.8k | en | - |
| Christianity | pistis-sophia | 96.9k | en | - |
| Christianity | apostolic-fathers | 87.5k | en×2 | - |
| Christianity | kebra-nagast | 77.4k | en | - |
| Christianity | imitation | 60.2k | en | - |
| Christianity | didascalia | 59.1k | en | - |
| Christianity | jubilees | 51.2k | en | - |
| Christianity | meqabyan | 47.1k | gez | en |
| Christianity | qalementos | 46.1k | fr | en |
| Christianity | enoch | 36.4k | en | - |
| Christianity | cloud-of-unknowing | 34.1k | en | - |
| Christianity | testament-of-our-lord | 23.7k | en | - |
| Christianity | enoch3 | 19.8k | en | - |
| Christianity | sinodos | 17.2k | gez | en |
| Christianity | enoch2 | 11.2k | en | - |
| Christianity | epistle-apostles | 9.5k | en | - |
| Christianity | thomas | 4.7k | en | - |
| Christianity | galilee | 2.1k | fr | en |
| Confucianism | mencius | 48.8k | en zh | en |
| Confucianism | shu-king | 46.9k | en | - |
| Confucianism | analects | 28.1k | en×2 zh | - |
| Confucianism | shih-king | 18.5k | en | - |
| Confucianism | i-ching | 14.6k | zh en | - |
| Confucianism | art-of-war | 10.5k | en | - |
| Confucianism | mean | 6.6k | zh en | - |
| Confucianism | hsiao-king | 3.5k | en | - |
| Confucianism | great-learning | 3.1k | zh en | - |
| European Mythology | kalevala | 135.6k | en | - |
| European Mythology | mabinogion | 104.6k | en | - |
| European Mythology | edda | 53.4k | en | - |
| European Mythology | prose-edda | 37.7k | en | - |
| Greek & Roman Mythology | metamorphoses | 204.2k | en | - |
| Greek & Roman Mythology | iliad | 152.6k | en | - |
| Greek & Roman Mythology | euripides | 129.8k | en | - |
| Greek & Roman Mythology | odyssey | 117.4k | en | - |
| Greek & Roman Mythology | fasti | 114.0k | en | - |
| Greek & Roman Mythology | aeneid | 107.5k | en | - |
| Greek & Roman Mythology | sophocles | 81.0k | en | - |
| Greek & Roman Mythology | aeschylus | 68.7k | en | - |
| Greek & Roman Mythology | argonautica | 59.5k | en | - |
| Greek & Roman Mythology | hesiod | 50.4k | en | - |
| Greek & Roman Mythology | apollodorus | 49.7k | en | - |
| Greek & Roman Mythology | pindar | 45.3k | en | - |
| Greek & Roman Mythology | astronomica | 42.9k | en | - |
| Greek & Roman Mythology | aesop | 34.1k | en | - |
| Greek & Roman Mythology | callimachus | 14.0k | en | - |
| Greek & Roman Mythology | alexandra | 12.6k | en | - |
| Greek & Roman Mythology | phaenomena | 11.0k | en | - |
| Hinduism | mahabharata | 2401.8k | en | - |
| Hinduism | vedas | 536.9k | en | - |
| Hinduism | ramayana | 334.3k | en | - |
| Hinduism | vishnu-purana | 144.3k | en | - |
| Hinduism | upanishads | 120.8k | en | - |
| Hinduism | manu | 82.4k | en | - |
| Hinduism | panchasiddhantika | 17.2k | en | - |
| Hinduism | surya-siddhanta | 17.1k | en | - |
| Hinduism | gita | 16.9k | en sa | - |
| Indigenous & Shamanic Traditions | navaho | 71.4k | en | - |
| Indigenous & Shamanic Traditions | sioux | 43.0k | en | - |
| Indigenous & Shamanic Traditions | popol-vuh-full | 37.3k | es | en |
| Indigenous & Shamanic Traditions | australian | 29.5k | en | - |
| Indigenous & Shamanic Traditions | popol-vuh | 4.2k | en | - |
| Islam | quran | 171.6k | en×3 ar es | - |
| Islam | masnavi | 75.4k | en | - |
| Islam | hadith | 42.4k | ar | en |
| Islam | gulistan | 42.1k | en | - |
| Islam | alchemy-happiness | 22.6k | en | - |
| Islam | bustan | 20.6k | en | - |
| Islam | ghazali | 11.5k | en | - |
| Islam | bird-parliament | 11.3k | en | - |
| Islam | hafiz | 10.3k | en | - |
| Islam | rubaiyat | 5.4k | en | - |
| Jainism | jaina | 151.9k | en | - |
| Judaism | talmud | 8032.7k | he en×2 | - |
| Judaism | josephus | 682.4k | en | - |
| Judaism | tanakh | 611.7k | en he | - |
| Judaism | legends-jews | 497.1k | en | - |
| Judaism | mishnah | 417.3k | en×3 he | - |
| Judaism | guide-perplexed | 241.6k | en | - |
| Judaism | kuzari | 77.8k | en | - |
| Judaism | sepher-yetzirah | 2.9k | en | - |
| Other | star-names | 200.6k | en | - |
| Other | diodorus | 199.8k | en | - |
| Other | pausanias | 134.4k | en | - |
| Other | tetrabiblos | 83.9k | en | - |
| Other | age-of-reason | 65.2k | en | - |
| Other | hippocrates | 37.5k | en | - |
| Other | contes-et-legendes | 32.8k | fr | - |
| Other | ptolemy-catalogue | 22.0k | en | - |
| Other | cuentos-y-leyendas | 15.0k | es | - |
| Philosophy & Secular Thought | montaigne | 480.8k | en | - |
| Philosophy & Secular Thought | leviathan | 210.7k | en | - |
| Philosophy & Secular Thought | kant-pure | 198.8k | en | - |
| Philosophy & Secular Thought | republic | 118.3k | en | - |
| Philosophy & Secular Thought | epictetus | 117.4k | en | - |
| Philosophy & Secular Thought | metaphysics | 111.4k | en | - |
| Philosophy & Secular Thought | seneca-morals | 106.6k | en | - |
| Philosophy & Secular Thought | social-contract | 106.4k | en | - |
| Philosophy & Secular Thought | pensees | 94.0k | en | - |
| Philosophy & Secular Thought | nicomachean | 92.6k | en | - |
| Philosophy & Secular Thought | spinoza-ethics | 85.6k | en | - |
| Philosophy & Secular Thought | zarathustra | 84.9k | en | - |
| Philosophy & Secular Thought | plato-dialogues | 83.9k | en | - |
| Philosophy & Secular Thought | lucretius | 73.7k | en | - |
| Philosophy & Secular Thought | emerson-essays | 73.2k | en | - |
| Philosophy & Secular Thought | beyond-good-evil | 61.7k | en | - |
| Philosophy & Secular Thought | kant-practical | 59.1k | en | - |
| Philosophy & Secular Thought | second-treatise | 55.3k | en | - |
| Philosophy & Secular Thought | on-liberty | 46.6k | en | - |
| Philosophy & Secular Thought | meditations | 46.1k | en×2 | - |
| Philosophy & Secular Thought | russell-problems | 42.5k | en | - |
| Philosophy & Secular Thought | wisdom-of-life | 35.7k | en | - |
| Philosophy & Secular Thought | hume-dialogues | 35.2k | en | - |
| Philosophy & Secular Thought | kant-groundwork | 28.8k | en | - |
| Philosophy & Secular Thought | discourse-method | 22.8k | en | - |
| Philosophy & Secular Thought | perpetual-peace | 16.1k | en | - |
| Philosophy & Secular Thought | enchiridion | 7.1k | en | - |
| Philosophy & Secular Thought | golden-verses | 0.6k | en | - |
| Psychology | jung-unconscious | 163.0k | en | - |
| Psychology | varieties | 153.9k | en | - |
| Psychology | freud-intro | 153.6k | en | - |
| Psychology | the-crowd | 50.7k | en | - |
| Shinto | nihongi | 230.3k | en | - |
| Shinto | kojiki | 45.3k | en | - |
| Sikhism | ggs | 810.5k | pa en | - |
| Taoism & Chinese Folk Religion | chinese-myths | 114.5k | en | - |
| Taoism & Chinese Folk Religion | zhuangzi | 85.0k | en | - |
| Taoism & Chinese Folk Religion | liezi | 19.1k | en | - |
| Taoism & Chinese Folk Religion | tao-te-ching | 10.3k | en zh | - |
| Yoga | hyp | 11.5k | en | - |
| Yoga | yoga-sutras | 3.7k | en×3 | - |
| Zoroastrianism | dadestan-i-denig | 52.8k | en | - |
| Zoroastrianism | yashts | 50.9k | en | - |
| Zoroastrianism | vendidad | 43.0k | en | - |
| Zoroastrianism | yasna | 28.9k | en | - |
| Zoroastrianism | gathas | 15.9k | en | - |
| Zoroastrianism | zadspram | 14.6k | en | - |

## Appendix B. Sources checked (Dec 22, 2026)

- eBible.org translations list: https://ebible.org/Scriptures/translations.csv (all Bible rows in section 3);
  Freedom Bible draft note: https://ebible.org/jpnm/copyright.htm; Korean 1910: https://ebible.org/kor/copyright.htm
- Tanzil translations and terms: https://tanzil.net/trans/
- Sefaria versions: `https://www.sefaria.org/api/v3/texts/<ref>?version=all` (Genesis.1, Mishnah_Berakhot.1,
  Berakhot.2a, Pirkei_Avot.1)
- SuttaCentral: bilara-data README (CC0 rule) https://github.com/suttacentral/bilara-data ; AI request quoted in
  https://discourse.suttacentral.net/t/licensing-question-retrieval-over-cc0-texts-does-this-fall-under-your-ai-request/45514
- Kazimirski Qur'an: https://fr.wikisource.org/wiki/Le_Koran_(Traduction_de_Kazimirski)
- Wilhelm Tao Te King: https://projekt-gutenberg.org/authors/richard-wilhelm/books/tao-te-king/
- Kokoro voices: https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md ; Piper voices:
  https://github.com/rhasspy/piper/blob/master/VOICES.md
- Dar al-Ifta AI ruling (press): https://www.middleeastainews.com/p/egypts-dar-al-ifta-bans-ai-for-quran ,
  https://minutemirror.com.pk/using-chatgpt-to-translate-or-interpret-the-holy-quran-ruled-impermissible-egypts-dar-al-ifta-497387/
- Repo counts: `data/catalog.json`, `data/texts/**` word counts, `src/**` grep counts, `.cache-audio/index.json`

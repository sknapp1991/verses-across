# The Across knowledge base: our own wiki, a reviewed Q&A library, and a bigger in-house helper (plan, Dec 22, 2026)

Skylar, Dec 22: "like how we use Wiki for sources and stuff, would it be better to build our own repository off them
since its all open source so that way its all local and doesnt have to give links for further explanation and
whatnot? I want to expand our in house bot as much as possible off what's available."

And: "I would definitely want to build up a potential library if that makes sense and is beneficial similar to how i
built a library with skiesacross for voices, similar with AI questions and similarities, Kinda like building our own
wiki, adding to that of all the articles and cross themes and whatnot to expand on it as well for our own in-house AI."
He OK'd Cloudflare spend (Vectorize, Workers AI) for this; section 10 has current prices and a monthly estimate.

This plan is roadmap **OL** step 2 (the "Across reference layer") grown into three things that share one build:

1. **Our own wiki**: entries for people, places, deities, terms, councils, schools, events and texts, **plus
   everything we already wrote** (articles, tradition doorways, themes, study paths, word journeys, cross references,
   councils, people profiles), all indexed together and linked both ways.
2. **A reviewed Q&A library** grown from Ask AI: good answers with their citations, saved only with the reader's OK and
   stripped of anything personal, reviewed, grouped by similarity, then served instantly and used as context.
3. **The helper on top of it**: new tools that look things up in our wiki, search every text by meaning, and cite our
   own pages; "Others also asked" and "See also" for readers.

It follows the same rule as the SkiesAcross library ("Grounded and fresh", its ROADMAP 12-05): **the library holds the
facts, the AI writes the wording fresh from them, and every answer can show its work.** It also feeds **ML** (names
in ~30 languages come free from Wikidata) and **GB** (all of it is a dataset we can give back). Research only: nothing
is built, downloaded in bulk or deployed. Two small Wikidata samples (Moses Q9077, Jerusalem Q1218) were fetched into
`data/raw/kb-samples/` to measure entry sizes.

## 0. The short version

**Yes, build our own, but not a copy of Wikipedia.** Copying Wikipedia's text makes our pages CC BY-SA forever and
still needs a Wikipedia credit on every page. Better: take the **facts and cross-links** from sources that allow it
(Wikidata is CC0: no credit needed, no strings), put the **old public-domain encyclopedias** in the Library as books,
write **our own short summaries** from at least two sources, and tie them to everything we already wrote. Then every
"read more" is one of our pages, and the helper answers from our own data instead of from memory.

Recommended architecture in 10 lines:

1. One **node list** for the whole wiki: reference entries (keyed by our slug + Wikidata QID) and every page we
   already have (article, theme, study path, doorway, council, word journey, chapter, reviewed answer) as nodes.
2. **Edges both ways**, made by the build: an article that names Moses links to `/ref/moses`, and Moses' page lists
   that article ("What links here", like a wiki); same for themes, study paths, verses, councils, places, answers.
3. Facts and names from **Wikidata (CC0)**; Bible people/places from **TIPNR (CC BY 4.0)** and **OpenBible (CC BY 4.0,
   already used)**; other ancient places from **Pleiades (CC BY 3.0)**.
4. **Public-domain dictionaries and encyclopedias as Library books** (Easton, Smith, Hitchcock, Hastings, ISBE, then
   1911 Britannica / Catholic Encyclopedia 1913 / Jewish Encyclopedia 1906 / Hastings' ERE via Wikisource), so "read
   more" is a `/read` link of ours, with a "written in 1911" note where views are dated.
5. A **summary written by us** for every entry (Sonnet drafts from ≥2 sources, Fable reviews, our licence); never
   pasted Wikipedia.
6. Built by one script (`scripts/kb/`) into **static JSON shards** (`public/ref/…`) at deploy; works offline; **D1** only
   for the Q&A library (it changes at runtime).
7. **Cloudflare Vectorize** for meaning search: the **348,472 verse embeddings we already made** for cross references
   (bge-base-en-v1.5, 768 dims; Workers AI has the same model for the question), plus our pages, entries and answers.
8. Two new helper tools: **`reference_lookup`** (a name → our entry + what links to it) and **`search_knowledge`**
   (meaning search over texts, our pages and reviewed answers); answers cite our pages and exact verses.
9. A **reviewed Q&A library**: opt-in, de-personalised, deduplicated by similarity, Fable + human reviewed; a close
   match answers instantly, near matches go to the model as context, and readers see "Others also asked".
10. The fallback models (Gemini, gpt-oss) get the same retrieved notes in their prompt, so every service answers from
    the same ground. Cloudflare cost for all of it: **about $0.15 a month at today's scale, ~$2.50 at 10× (section 10)**.

First slice (about 3-4 working days of sessions): the 77 profile people + the 100 most-named Bible places + the 52
councils and 20 traditions as entries; articles, themes and study paths indexed and back-linked; `/ref/<slug>`; name
cards on our data; `reference_lookup` and `search_knowledge` (texts + our pages) on Vectorize. The Q&A library comes
right after (section 11).

## 1. Where we are today (checked in the code, Dec 22)

- **Outside links left: 93 static + 1 live.** 77 Wikipedia links in the people profiles (`src/lib/people-data.ts`,
  built by `scripts/build-people.mts`; its `summary` field is Wikipedia's own text, CC BY-SA, shown credited), 16 in
  the study paths (`src/lib/learning-paths.ts`), and the live one: Ask AI's blue name cards fetch
  `en.wikipedia.org/api/rest_v1/page/summary/…` straight from the reader's browser (`src/components/entity-link.tsx`
  line 36; Wikipedia sees the reader's IP). ~420 Wikimedia picture credits stay as plain text (licences require them).
- **Own pages already wired** (OL step 1, `src/lib/own-pages.ts`): the 20 tradition pages and books whose title is the
  name; on a founder's device also the lab's councils (52 entries, `src/lib/councils.ts`) and sacred trees.
- **The helper** (`src/app/api/ask/route.ts`, `src/lib/helper/*`): Claude Opus 5.5 with 3 server tools (`search_texts`
  = keyword search of one version, `get_passage`, `catalog_lookup`) and 7 client actions; capped at 300 Claude
  questions a day (`HELPER_DAILY_CAP`), then the free fallbacks. Gemini and Workers AI gpt-oss are silent fallbacks
  **with no tools**: they see only the passage on screen (`fallbackSystem`). The frozen system prompt tells Claude to
  wrap names as `[[English Wikipedia title]]`. Nothing about a question is stored today.
- **Knowledge we already hold, not yet joined up:** 61 article folders (50 built in `public/articles`, up to three
  depths each), 111 themes (`data/themes.json`), study paths (`data/study-paths/`: creation, flora, mercy, water, word,
  plus `learning-paths.ts`), 20 tradition doorways (`data/traditions/`), 52 councils/creeds, 77 people profiles with our
  own bios (`data/people/bios-*.json`), word journeys (Strong's, `public/word-journeys/G.json`, `H.json`; lexicon
  `data/lexicon/strongs.json` 3.6 MB), cross references ("echoes", `public/echoes/`, R2 `xref/…`), 1,170 mapped places
  (`public/places/`; 655 of the 1,342 OpenBible places already carry a Wikidata QID, 1,054 a TIPNR-style id like
  `Abana@2Ki.5.12`, 122 mention Pleiades), STEPBible TAHOT/TAGNT (`data/raw/stepbible/`), and the library itself
  (1,227 work folders in `public/texts`).
- **Embeddings we already made:** `data/raw/xref-embeddings.pt`: 348,472 passages × 768 dims, bge-base-en-v1.5, one
  English version per work (`scripts/xref/build.py`), 1.07 GB.
- `docs/psychology-for-people-and-ai.md` does not exist yet; the guardrails in section 7.4 stand on their own.

## 2. Sources and licences (checked Dec 22, 2026; not legal advice)

| Source | Licence / status (checked) | How we use it | Caution |
|---|---|---|---|
| **Wikidata** structured data | **CC0** ("All structured data … main, Property, Lexeme, and EntitySchema namespaces"; wikidata.org/wiki/Wikidata:Licensing) | The backbone: QIDs, kinds, dates, family, places, coordinates, labels/aliases in ~30 languages, the enwiki title (crosswalk to today's `[[…]]` names), P1343 "described by source" + P805 links to Wikisource encyclopedia articles (Moses → his 1911 Britannica article, Q120359105) | No credit required; we credit anyway (good manners, and GB). Facts can be wrong: never the only source for a sentence in a summary. |
| **Wikipedia** text | **CC BY-SA 4.0**: credit by link or URL, by a stable copy, or by a list of authors; changes must be BY-SA and marked as changed (en.wikipedia.org/wiki/Wikipedia:Reusing_Wikipedia_content) | **Research aid only**: to find facts and where they come from. Not stored, not pasted, not closely paraphrased | Facts aren't copyrightable (US), but close paraphrase is adaptation. If an entry ever reuses Wikipedia wording, flag it `wikipedia_derived`, credit it in plain text (a URL as text satisfies "URL to the page", no outside link needed) and license that entry BY-SA. |
| **Wiktionary** | CC BY-SA 4.0 + GFDL (en.wiktionary.org/wiki/Wiktionary:Copyrights) | Term etymologies (our `data/words` already derive from it) | Copied material stays BY-SA with credit. |
| **Wikimedia Commons** pictures | Per-file licence | Entry pictures, as today | Keep each credit. Prefer self-hosting the file (fewer outside requests), credit unchanged. |
| **Wikisource** transcriptions of PD works | Works PD | **The preferred copy** of the 1911 Britannica (~37,400 of ~40,000 articles proofread per a third-party count; Wikisource's own talk page says "incomplete"), Catholic Encyclopedia 1913, Jewish Encyclopedia 1906, Hastings' ERE | Check each article's proofread status; unproofread pages get our OCR checks. |
| **Easton's Bible Dictionary** (1897) | PD | Source text + Library book | Machine-readable: CCEL ThML XML (DC.Rights "Public Domain"), collected in github.com/neuu-org/bible-dictionary-dataset (3,962 entries); CrossWire SWORD module (PD); Hugging Face JWBickel/BibleDictionaries (Easton JSONL 2.69 MB). Check each CCEL file's rights line (CCEL's commentaries are on our "permission pending" list; its PD dictionaries carry a PD line). |
| **Smith's Bible Dictionary** (1863), **Hitchcock's Bible Names** (1869), **Hastings' Dictionary of the Bible** (1898) | PD | As Easton (4,561 / 2,619 / 5,033 entries in the CCEL XML) | 19th-century scholarship: dates, authorship and archaeology often out of date. |
| **ISBE** (1915), **Nave's Topical Bible** (1896), **Torrey's Topical Textbook** | PD | Source text; Nave/Torrey give verse lists for terms | CrossWire ISBE module marked PD; scans on archive.org. |
| **1911 Encyclopaedia Britannica** | PD | Source text for non-biblical people, places, religions | **Strong bias**: colonial and racial views, dismissive of non-Christian religions. Never quoted as current (section 9). |
| **Catholic Encyclopedia** (1907-1914) | Text PD. **New Advent's transcription** says "Copyright © 2026 by New Advent LLC" on every page and posts no reuse permission | **Wikisource copy** or archive.org scans, **not New Advent** | Confessional source: "a Catholic reference of 1913". |
| **Jewish Encyclopedia** (1901-1906) | Text PD. **jewishencyclopedia.com's terms forbid reuse**: "solely for your personal, internal use", no "systematic downloading", no derivative works (Terms of Use s. 3.2) | **Wikisource** (partial) or **archive.org scans + our OCR** | Never scrape jewishencyclopedia.com. |
| **Hastings' Encyclopaedia of Religion and Ethics** (13 vols, 1908-1926) | PD in the US (published before 1931; Wikisource and Commons treat it as PD) | The best old source for non-Christian traditions, deities, movements | Outside the US some contributors died after 1956: say "PD in the US" when giving back. Dated views. |
| Smith's **Dictionary of Greek and Roman Biography and Mythology** (1849), **Geography** (1854); **Hughes' Dictionary of Islam** (1885); **Dowson's Classical Dictionary of Hindu Mythology** (1879); **Giles' Chinese Biographical Dictionary** (1898); **Schaff-Herzog** (1908-14) | PD (use Wikisource/scans; Perseus's TEI markup of Smith is CC BY-SA 3.0 US) | Coverage beyond the Bible | Outsider views of their time (Hughes is a missionary's Islam, Dowson a colonial Hinduism): always checked against modern scholarship and the tradition's own voice. |
| **TIPNR** (STEPBible) | **CC BY 4.0**; credit "STEP Bible" with stepbible.org; mirrors welcome if kept current; please record changes (github.com/STEPBible/STEPBible-Data) | Every Bible proper noun (~4,200) split into individuals, with family, Hebrew/Greek forms, every reference; places geolocated from OpenBible | Its three-length descriptions were **written with Claude 3** (their README): a draft source, not a fact source. One old STEP set (TTESV) was CC BY-NC: don't touch it. |
| **OpenBible.info geocoding** | CC BY 4.0 (already in LICENSES.md) | Places, coordinates, confidence, modern sites | Already in `data/raw/places/`. |
| **Pleiades** | **CC BY 3.0** (pleiades.stoa.org/credits) | Ancient places beyond the Bible world | Credit "Pleiades" + place URL as text. |
| Theographic Bible Metadata; PeriodO; GeoNames | BY-SA 4.0 / CC0 / CC BY 4.0 (from memory: verify before use) | Cross-checks, era names, modern names | Theographic only as a cross-check (BY-SA). |
| Encyclopaedia Iranica, SEP, Brill's Encyclopaedia of Islam, modern Bible dictionaries | Copyrighted | **No.** | Fable checks for it. |

**Our own output.** Following `docs/give-back-plan.md`: our summaries and our page graph are original → **CC0**. The
dataset as a whole carries the CC BY credits it must (TIPNR, OpenBible, Pleiades), so a public release is "CC BY 4.0,
our prose also CC0" plus a credits file. Reviewed Q&A answers: CC0 too (they are AI-written from our data, which the
give-back plan already treats as CC0), except where an answer quotes a version with its own licence (quotes are
rendered at view time, section 6.5, so the stored answer holds references, not the quoted text). Before publishing any
of it as a dataset aimed at training, read the Anthropic consumer-terms clause the give-back plan flags.

## 3. Scope

### 3.1 New reference entries

| Kind | Where the list comes from | Estimate |
|---|---|---|
| People (Bible) | TIPNR individuals | ~3,000 (most a line + refs; ~400 full entries) |
| People (beyond the Bible) | our 77 profiles, catalog authors, founders, saints, sages, prophets, philosophers (Wikidata) | ~1,500 |
| Places | OpenBible (1,342), Pleiades, sacred sites of every tradition | ~2,500 |
| Deities, spirits, creatures, legendary figures | `people.ts` kinds, Hastings' ERE, Smith's mythology, Dowson, Wikidata | ~800 |
| Councils, creeds, schools, movements, denominations | `councils.ts` (52 already ours), Wikidata, Schaff-Herzog | ~450 |
| Terms (karma, grace, dharma, halakha, wu wei, fana…) | Nave/Torrey, ERE, Hughes, our themes and articles; Strong's stays its own layer, linked | ~2,500 |
| Events (Exodus, Exile, Hijra, Great Renunciation…) | Wikidata + our time-and-place eras | ~300 |
| **Total new entries** | | **~11,000**, in waves (section 11) |

### 3.2 What we already have, joined into the wiki (no new writing, just indexed and linked)

| Node type | Count today | Becomes |
|---|---|---|
| Texts: works / books / chapters | 1,227 works | a thin `/ref` card per work pointing to the reader; chapters are link targets ("In the texts") |
| Articles (three depths) | 50 published | nodes; chunked for search; auto-linked to entries they name |
| Themes | 111 | nodes; their passages give "Themes that include this chapter" |
| Study paths | 5 sets + `learning-paths.ts` | nodes; lessons linked to entries and passages |
| Tradition doorways | 20 | the top node of each tradition's part of the wiki |
| Councils and creeds | 52 | become reference entries (already ours) |
| People profiles | 77 | become reference entries (our bios already written) |
| Word journeys / Strong's | ~14,000 lexicon entries | terms link to their Hebrew/Greek words and back |
| Cross references (echoes) | every verse, R2 `xref/` | "Echoes" edges between passages, shown on entries via their refs |
| Places on the map | 1,170 | place entries link to the map view and back |
| Reviewed answers (section 6) | 0 today | nodes with their own page and "see also" |

### 3.3 Languages
Names come free: Wikidata labels for our ~30 target languages (the multilingual plan's tiers: en es pt fr de it ru
zh-hans zh-hant hi bn ur ar fa id sw ko vi uk pl tr ja he el am ta te tl ro nl). Moses has 193 labels on Wikidata,
Jerusalem 280; we keep ~30. Names in their original script (Hebrew, Greek, Arabic, Sanskrit, Chinese) are a field of
their own. Summaries start in English; translated later with the ML pipeline (glossary, labelled AI), Tier 1 first.
A reader asking in Spanish finds "Moisés" through the labels from day one.

## 4. Our own wiki: data model, links both ways, storage, build

### 4.1 A reference entry (`public/ref/e/<shard>.json`)

```jsonc
{
  "slug": "moses", "qid": "Q9077", "kind": "person",        // person|place|deity|spirit|creature|legendary|group|council|school|term|event|text
  "name": "Moses", "aka": ["Moshe", "Musa"],
  "original": [{ "lang": "he", "text": "מֹשֶׁה" }, { "lang": "ar", "text": "موسى" }],
  "labels": { "es": "Moisés", "hi": "मूसा", "zh-hans": "摩西" },          // Wikidata, CC0
  "line": "Prophet and lawgiver of the Hebrew Bible, honoured in Judaism, Christianity, Islam and the Bahá'í Faith",
  "summary": "…120-200 words, ours…",                                     // CC0
  "summary_by": { "drafted": "2027-01-05", "sources": ["easton:moses", "wd:Q9077", "isbe:moses"], "reviewed": "fable" },
  "views": [                                                              // whose reading, attributed, never ranked
    { "who": "Jewish tradition", "text": "Moshe Rabbenu, 'our teacher'…" },
    { "who": "Islam", "text": "Musa, a great prophet; the Qur'an names him more than any other…" },
    { "who": "Modern historians", "text": "…historicity debated…" }
  ],
  "facts": { "father": "amram", "mother": "jochebed", "siblings": ["aaron", "miriam"], "coords": null, "era": "bronze-age" },
  "refs": ["Exod 2:10", "Deut 34:5-6", "Surah 20:9-98", "Acts 7:20-44"],  // the app links these
  "read_more": [                                                          // all on OUR site
    { "label": "Easton's Bible Dictionary (1897)", "href": "/read/easton/m/moses" },
    { "label": "1911 Britannica (dated views)", "href": "/read/eb1911/m/moses" }
  ],
  "related": ["aaron", "mount-sinai", "exodus-event", "torah"],
  "image": { "file": "…", "credit": "…, CC BY-SA 4.0, via Wikimedia Commons" },
  "credits": ["Wikidata (CC0)", "TIPNR, STEP Bible, CC BY 4.0"],
  "flags": { "wikipedia_derived": false, "contested": true, "needs_review": false }
}
```

### 4.2 The graph: every page a node, every link both ways

`public/ref/graph/<shard>.json` holds, per node, its **backlinks** grouped by type, built at deploy:

```jsonc
{ "node": "ref:moses",
  "in_texts":   [{ "ref": "Exod 3:1-15", "why": "named" }, …],            // from TIPNR refs + our refs
  "articles":   [{ "slug": "lawgivers", "title": "…", "depths": ["short","medium"] }],
  "themes":     [{ "id": "covenant", "title": "Covenant" }],
  "paths":      [{ "id": "word", "lesson": 3, "title": "…" }],
  "doorways":   ["judaism", "christianity", "islam"],
  "councils":   [],
  "words":      [{ "strongs": "H4872", "lemma": "מֹשֶׁה" }],
  "places":     ["mount-sinai", "egypt", "midian", "mount-nebo"],
  "answers":    [{ "id": "q-…", "q": "Why couldn't Moses enter the promised land?" }],
  "echoes":     [{ "from": "Deut 18:15", "to": "Acts 3:22" }],
  "see_also":   ["aaron", "elijah", "musa-in-the-quran"]                    // nearest entries by meaning (va-ref)
}
```

Where the edges come from (all at build time, no runtime cost):

- **The auto-linker** (`scripts/kb/link.mts`): scans articles (all depths), themes, study paths, doorways, council
  texts and reviewed answers for entry names and aliases. Rules: first mention per section only, longest match wins,
  ambiguous names (James, Zechariah, Bethsaida) only when the context picks one (the passage refs nearby, or a
  hand-written override list), never inside quotations of scripture. Output: the `mentions` edges, plus inline links
  added to those pages ("People and places in this article" chips first; inline links once it proves accurate).
- **Refs** → "In the texts", and through the cross-reference files → "Echoes".
- **Themes' passage lists** → "Themes that include this chapter" on the chapter and on entries whose refs fall in it.
- **Strong's**: TIPNR and STEP give each name's Hebrew/Greek word → word journeys link both ways.
- **Places**: OpenBible ids ↔ entries ↔ the map's place ids.
- **"See also"**: nearest neighbours by meaning in the `va-ref` index, precomputed at build (top 5, cosine ≥ 0.75),
  hand-overrides allowed.

This is what makes it "our own wiki" rather than a dictionary: every page knows what points at it.

### 4.3 Where it lives (our stack)

- **Static JSON, built before deploy** (like `public/places/`): `public/ref/index.json` (slug, kind, name, aka, enwiki
  title, QID, labels: the lookup table for name cards and the helper; ~11,000 × ~250 B ≈ 2.7 MB raw, ~0.8 MB gzip;
  split per kind if it grows), entries in `public/ref/e/<00-ff>.json` (256 shards) and backlinks in
  `public/ref/graph/<00-ff>.json`. The Worker reads them through the ASSETS binding the way the helper's `assetReader`
  reads texts now. ~520 files: far inside the static-asset limits.
- **D1** (`STATS_DB` or a new `KB_DB`): only for the Q&A library, which changes at runtime (section 6). FTS5 is
  supported in D1 (virtual tables don't export, so they're rebuilt from the base table when needed).
- **Cloudflare Vectorize**, 768-dim cosine indexes (limits: 20M vectors/index, 1,536 dims, 10 KiB metadata, topK 50
  with metadata):
  - `va-texts`: the 348,472 library passages we already embedded (metadata: work, book, chapter, verse, tradition).
  - `va-site`: our pages, chunked (~300 words): articles at every depth, themes, study-path lessons, doorways, councils,
    entries' summaries. ~6,000 chunks at first, ~20,000 with all entries.
  - `va-qa`: reviewed and candidate questions (the canonical question text only). Grows with use.
  Question embeddings: Workers AI `@cf/baai/bge-base-en-v1.5` (the same model, so new vectors match the old ones; BGE's
  query prefix "Represent this sentence for searching relevant passages: " for questions).
  Optional re-ranking of the top 30 with `@cf/baai/bge-reranker-base` (very cheap, section 10).
- **The source books** (Easton, Smith, Hitchcock, Hastings DB, ISBE, then matched EB1911 / CE / JE / ERE articles) go
  into the Library as works on a "Reference shelf", so they get `/read` pages, search, offline and the reader's tools.

**Sizes.** Entries ~3.5 KB each with 30 labels and a 150-word summary (the trimmed Wikidata part measured 2.3 KB for
Moses, 2.8 KB for Jerusalem) → ~40 MB raw / ~10 MB gzip for 11k; backlinks ~15 MB raw. First slice (~250 entries):
~1-2 MB. Source books: Easton 2.7 MB, Smith ~5, Hitchcock <1, Hastings DB ~10, ISBE ~20; matched EB1911/CE/JE/ERE
articles ~5,000 × 8 KB ≈ 40 MB. Vectorize upload of `va-texts`: 1.07 GB on disk → ~70 batches of 5,000 vectors via
the HTTP API (100 MB per upload).

### 4.4 The build (rebuild any time; nothing live depends on outside sites)

`scripts/kb/` (new), writing to `data/kb/` (git) and `public/ref/` (built):

1. `seed.mts`: the entity list = 77 profiles + councils + traditions + OpenBible places + TIPNR + catalog authors + a
   hand list per wave. Matching: enwiki title → QID (Wikidata sitelinks), OpenBible's QIDs, TIPNR's `Name@Ref` ids,
   by hand for the rest. Output `data/kb/entities.json` (slug ↔ QID ↔ TIPNR ↔ OpenBible ↔ Pleiades).
2. `wikidata.mts`: `wbgetentities`, 50 QIDs a request (11k entries ≈ 220 polite requests with a generic User-Agent; no
   ~130 GB dump: we need 0.01% of it). Keep labels/aliases/descriptions in our languages and ~25 properties (P31 kind,
   P569/P570 dates, P19/P20, P22/P25/P26/P40/P3373 family, P625 coords, P1584 Pleiades id, P18 image, P140 religion,
   P1343 + P805 source articles, P1438 Jewish Encyclopedia id, P3241 Catholic Encyclopedia id). Cached in
   `data/raw/kb/wd/` so reruns are offline.
3. `sources.mts`: PD dictionaries (CCEL XML / SWORD) into Library works; matched Wikisource articles via P805.
4. `draft.mts`: summary drafting, batches of ~25 entries to one Sonnet helper (token-budget rule), each prompt holding
   only that entry's facts, PD excerpts and refs; output our prose + which source supports each sentence.
5. `review.mts`: the scripted checks (section 9) + Fable; fixes applied; `reviewed` set.
6. `link.mts`: the auto-linker and all backlinks (4.2).
7. `build.mts`: index, shards, graph; `embed.py` (same bge model) for `va-site`/`va-ref` chunks; `upload-vectors.mts`
   upserts changed vectors only (a hash file, like `scripts/xref/upload.ts`).
8. `scripts/test-kb.mts`: every ref resolves in our catalog; every `read_more` href exists; no slug collisions; ≥2
   sources per summary; no text overlap with Wikipedia's (n-grams against the cached summaries in
   `data/articles/refs-cache.json`); 20 known verses return their known `.cache-xref` neighbours from `va-texts`.

**Updates:** rerun for a wave; the graph and `va-site` rebuild whenever an article, theme or path ships (a step in
the existing release routine). Wikidata refresh every few months is optional.
**Offline:** `index.json` + entry shards for the reader's traditions join the offline pack (~2-4 MB gzipped for
everything; cached like versions). Meaning search and the helper need the network; reviewed answers already opened
stay cached.

## 5. Site integration

- **One route, `/ref/<slug>`**, for every entry kind (`/ref/moses`, `/ref/jerusalem`, `/ref/council-of-nicaea`,
  `/ref/karma`), plus `/ref` (browse by kind and tradition, A-Z, search the index) and **`/questions/<slug>`** for
  reviewed answers (section 6). Server-rendered from the shards; Simple mode shows the summary, refs and "See also";
  Advanced shows every backlink group, views, facts, sources and credits. Listed in the sitemap (like SkiesAcross'
  489 `/learn` pages, they also bring readers in from search).
- **Name cards** (`entity-link.tsx`): resolve `[[Title|shown]]` through `public/ref/index.json` first (enwiki title,
  name, aka, labels), then `own-pages.ts`, then (until zero) Wikipedia. The card shows our line + summary + "Open on
  Verses Across". No prompt change needed at first; later the prompt says "the name as in reference_lookup".
- **People profiles and study paths**: the 77 + 16 Wikipedia links swap to `/ref/…` as entries land; profile
  `summary` (Wikipedia text) is replaced by our bio-based summary. The live Wikipedia fetch goes when coverage of the
  names readers actually ask about is high (logged, 6.6).
- **"See also" everywhere** (build-time, free to serve): chapter pages ("People and places here", "Themes with this
  chapter", "Questions about this chapter"), article pages ("People and places in this article", "Related themes"),
  entries (the backlink groups), reviewed answers ("Similar questions").
- **Track "outside links left"** on roadmap OL until zero: today 93 static + the live card source.

## 6. The reviewed Q&A library ("AI questions and similarities")

The SkiesAcross idea applied to questions: a growing library of good, checked answers that the helper can reuse and
build on, and readers can browse.

### 6.1 Where questions come from (two streams)

1. **Seeded by us (no privacy question at all):** questions we write or generate: the helper's own "Next:" lines,
   "frequently asked" sets per popular chapter (John 3, Genesis 1-3, Psalm 23, Surah 1, Gita 2…), per theme, per
   entry ("Who was Melchizedek?"), and per study-path lesson. Answered by the helper pipeline offline, reviewed, then
   published. This alone can give a few thousand good answers before any reader contributes.
2. **From readers, opt-in only:** under an answer, a small "Add this to the shared answers (no personal details)"
   button. Tapping it shows **exactly what would be saved** (the rewritten general question, 6.2, and the answer)
   before the reader confirms. Off in Private mode, never in group chats, never automatic. Nothing about a question is
   stored without that tap (as today).

### 6.2 Privacy-first, de-personalised

- **Saved:** the *canonical question* (a general rewrite), the answer, its citations (tool results: refs, entry slugs,
  page paths), the scope (work/book/chapter or entry, not the reader's versions), language, model, date.
- **Never saved:** IP, device or sync id, group, the earlier conversation, the reader's own wording, names, places,
  dates of their life, health, family, or anything else about them.
- **The rewrite:** a cheap model (Workers AI gpt-oss or Gemini) turns the question into a general one ("my mom died
  and I'm angry at God, what does Job say?" → "What does the Book of Job say about anger at God in grief?"), then a
  regex pass removes emails, phones, URLs and @handles; an answer that speaks to the person ("I'm sorry about your
  mother") is either rewritten general or not taken.
- **Personal and pastoral questions stay out of the library** even with the tap: a classifier marks questions about
  the asker's own pain, health, relationships or crises as "personal"; they are answered normally and never stored.
  The library is for questions about the texts, traditions, people, places and the app.
- **Retention:** rejected candidates deleted within 30 days; About → Privacy says all of this in plain words.

### 6.3 Similarity and dedup

On every new candidate: embed the canonical question (`bge-base-en-v1.5`), query `va-qa` (top 5):

- **≥ 0.92 cosine** (same question): attach as a variant of the existing one (`asks` count +1); no new answer stored;
  if the new answer looks better, it goes to review as a possible replacement.
- **0.80-0.92** (related): stored as its own candidate, linked as "similar" to its neighbours.
- **< 0.80**: a new cluster.

Thresholds are starting guesses: tune them on the first 200 seeded questions (Fable marks true duplicates; pick the
cut that keeps false merges near zero). The scope matters: "What does this verse mean?" on John 3:16 and on Surah 2:255
are different questions, so the scope is part of the match.

### 6.4 Review

- A **review queue in the private lab** (founder-only, like the people profiles): candidate, its neighbours, its
  citations, and three buttons: publish, edit then publish, reject.
- **Scripted checks first:** every reference resolves; every quote matches the text exactly (re-run `get_passage`);
  every entry/page cited exists; no personal data (the regex + classifier again); length; ranking words (section 9).
- **Fable** reviews in weekly batches: facts against the cited sources, fairness to each tradition ("would a member
  recognise this?"), whose-view labels, tone. Then Skylar or my brother publishes (or a standing OK for Fable-passed
  seeded answers, his call: decision 7 in section 12).
- Published answers are **frozen with their citations**; a rebuild re-checks them against the texts, and a changed
  text or entry sends the answer back to review.

### 6.5 Serving

- **Stored with reference placeholders, rendered for the reader:** the answer keeps `{{quote:John 3:16}}` markers
  instead of quoted text, and the page fills them in the reader's own versions (the same code as `get_passage`), so a
  cached answer still reads in KJV for one reader and Reina-Valera for another, and carries no version's licence.
- **Instant answers:** when a question matches a published answer at ≥ 0.93 in the same scope, the helper shows it at
  once, labelled "From our reviewed answers", with "Ask fresh instead" (a reader's own situation may need a fresh
  answer). No model call: free and instant.
- **Context for fresh answers:** published answers between 0.80 and 0.93 go to the model (Claude through
  `search_knowledge`, the fallbacks through the pre-retrieval block) as "earlier reviewed answers", to reuse and cite,
  never to copy blindly.
- **"Others also asked":** under every helper answer, up to 3 published questions near this one (≥ 0.75), tap to open
  instantly. On `/questions/<slug>`, "Similar questions" precomputed at build.

### 6.6 What we learn (aggregate only)

A daily count per marked name (`[[Title]]`) and per canonical cluster (no question text unless opted in) in
`STATS_DB` tells us which entries and seed questions to write next. Titles only, never who asked.

### 6.7 Storage (D1)

```sql
CREATE TABLE qa (
  id TEXT PRIMARY KEY, slug TEXT UNIQUE, question TEXT NOT NULL, answer TEXT NOT NULL,   -- answer with {{quote:…}} markers
  citations TEXT NOT NULL,            -- JSON: refs, entry slugs, page paths, tool results' ids
  scope TEXT,                         -- "bible/jhn/3" | "ref:moses" | "app" | null
  lang TEXT NOT NULL DEFAULT 'en', source TEXT NOT NULL,          -- 'seed' | 'reader'
  status TEXT NOT NULL,               -- candidate | reviewed | published | rejected | retired
  cluster TEXT, asks INTEGER NOT NULL DEFAULT 1, helpful INTEGER NOT NULL DEFAULT 0,
  model TEXT, created TEXT NOT NULL, reviewed_by TEXT, reviewed_at TEXT, review_note TEXT
);
CREATE TABLE qa_similar (a TEXT, b TEXT, score REAL, PRIMARY KEY (a, b));
```

Published answers are also exported at deploy into `public/qa/…` static shards, so `/questions` pages and "Others
also asked" are served without D1 reads; D1 holds the working queue.

## 7. How the helper uses all of it

### 7.1 Two new server tools (appended to `SERVER_TOOLS` and to the end of `HELPER_TOOLS`, so the frozen order stays cache-stable; the cache re-warms once)

```ts
reference_lookup: z.object({
  query: shortText(80),                    // a name, title or term, any language ("Moisés", "Nicaea", "wu wei")
  kind: z.enum(["person","place","deity","group","council","school","term","event","any"]).optional(),
})
// → up to 3 entries: name, kind, line, our summary, views (attributed), key facts, up to 8 refs, read_more (our
//   paths), page /ref/<slug>, and the top backlinks (2 articles, 2 themes, 2 answers). Unknown: "No reference entry
//   for X" (not an error) + close names.

search_knowledge: z.object({
  query: shortText(200),                   // an idea in plain words: "giving in secret", "the self is not the body"
  in: z.array(z.enum(["texts","guides","answers"])).max(3).optional(),   // default all three
  work: shortText(60).optional(), tradition: shortText(40).optional(),
  k: z.number().int().min(1).max(12).optional(),
})
// texts   → va-texts: passages with exact text from our files in the reader's versions (getPassage's code),
//           grouped by tradition, each with its reference
// guides  → va-site: our articles, themes, study paths, doorways and entries, each with title + path + a 2-line extract
// answers → va-qa: published answers only, question + short answer + path
// Results ≤ 2,500 characters in all, labelled by kind.
```

Tool descriptions: `reference_lookup` "Call before telling a reader who someone was, what a place or term is, or when
something happened; answer from it, and say plainly when there is no entry." `search_knowledge` "Find passages by
meaning across every text in the library (search_texts finds exact words), and our own articles, themes, study paths
and reviewed answers. Use it for 'where does X talk about…', 'what do other traditions say about…', and before
comparing traditions." `search_texts` stays (exact words); later `search_knowledge` merges both (reciprocal-rank).

### 7.2 One question, start to finish

1. The route embeds the question once (Workers AI, ~20 tokens) and checks `va-qa`: a published match ≥ 0.93 in scope →
   the instant reviewed answer (6.5), done.
2. Otherwise Claude runs with its tools; typical turn: `reference_lookup` for the names, `search_knowledge` for the
   idea, `get_passage` for exact quotes. `MAX_STEPS` stays 6.
3. If Claude is unavailable or over the day's cap, a **pre-retrieval block** (names matched in the index + top 5 of
   `search_knowledge`, ≤ 3,000 characters, "Reference notes from the site: cite them, don't go beyond them for
   facts") goes into `fallbackSystem` for Gemini / gpt-oss, so their answers are grounded too.
4. The answer streams with a **Sources** line (tap to open), like SkiesAcross' "show your work": our entries, pages,
   reviewed answers and verse references, all internal links.
5. Under it: "Others also asked" (6.5) and the opt-in "Add to the shared answers" button (6.1).

### 7.3 How answers cite
- Names: `[[Title|shown]]` → our card (section 5).
- Facts from an entry: the Sources line names "our entry on Moses", "Easton's Bible Dictionary", "our article
  Lawgivers…", each an internal link. Verses stay plain references (the app links them).
- Old encyclopedias only as "the 1911 Britannica said…", never as current fact.

### 7.4 Guardrails (one block added to the frozen prompt)
- Facts about people, places, dates and terms come from `reference_lookup`, `search_knowledge` or the texts; when
  none has it, say "our references don't cover that" and give only what is widely agreed, marked as general knowledge.
- Keep three voices apart: what the text says; what a tradition holds (the entry's `views`, named); what modern
  historians think. Never collapse them, never rank traditions.
- Contested matters (historicity, dating, authorship) say "debated" and give the main positions in a line each.
- No invented references: refs come from tools; quotes only through `get_passage`.
- Reviewed answers are context, not scripture: reuse their substance, check quotes, cite them.
- Psychology note (Skylar's wider wish): questions about suffering, guilt or fear get a warm, plain answer that points
  to the texts and to the reader's own people; never a diagnosis, never pressure toward a belief; and those questions
  never enter the shared library (6.2). A fuller "psychology for people and AI" doc can refine this later.

## 8. (Reserved) Library Across

The same build works for Library Across (literature) later: authors, characters and places of the novels as entries,
the `lit-*` embeddings already in `va-texts`. Not in scope now (LA is shelved).

## 9. Quality: written by us, checked, fair to every tradition

- **≥2 sources per summary**, at least one not Wikipedia; Wikidata counts as one only for plain facts.
- **Drafting:** Sonnet, from the entry's facts + PD excerpts + the tradition's own texts only, marking which source
  supports each sentence. Nothing copied; 1911-era wording never carried over.
- **Scripted checks per batch:** every name/date in a summary appears in a cited source; no n-gram overlap with
  Wikipedia's text beyond a small threshold; ~grade 8 reading level; 120-200 words; no ranking or dated words
  ("true/false religion", "primitive", "heathen", "savage", "Mohammedan", "Hindoo"…) outside a quotation.
- **Fable:** all of the first slice; then ~1 in 5 per batch, and every entry for living traditions' founders and the
  most sensitive names (Muhammad, the Buddha, Krishna, Guru Nanak, Jesus, indigenous deities). Fixes applied before
  `reviewed`; `needs_review` entries don't ship.
- **Old-encyclopedia bias:** each PD source page carries a note ("Written in 1911. Some views here are outdated or
  offensive; our own summary is on the entry page."); `views` from old sources are labelled with the year; each source
  book is tagged by stance in the catalog (19th-c. Protestant, Catholic 1913, Jewish 1906, missionary, colonial).
- **Corrections:** "Report a problem" on `/ref` and `/questions` pages → the existing feedback route; my brother's
  Ideas & Bugs sheet works as now.

## 10. Cloudflare cost (current prices, checked Dec 22, 2026)

| Service | Price (Workers Paid) | Included |
|---|---|---|
| Vectorize, stored | $0.05 per 100M dimensions | first 10M dimensions |
| Vectorize, queried | $0.01 per 1M dimensions | first 50M dimensions a month |
| Workers AI | $0.011 per 1,000 neurons | 10,000 neurons a day free |
| … `bge-base-en-v1.5` embeddings | $0.067 per M tokens (6,058 neurons/M) | |
| … `bge-m3` (multilingual) | $0.012 per M tokens | |
| … `bge-reranker-base` | $0.003 per M tokens | |
| … `gpt-oss-120b` (today's fallback) | $0.35 per M in, $0.75 per M out | |
| D1 | $0.001 per M rows read; $1.00 per M rows written; $0.75/GB-month | 25B reads, 50M writes, 5 GB a month |
| Static assets (the `public/ref` shards) | free | |

**At our scale.** Vectors stored: `va-texts` 348,472 + `va-site` ~20,000 + `va-qa` ~20,000 → ~389k × 768 ≈ 299M
dimensions → (299M - 10M) × $0.05/100M ≈ **$0.14 a month**. Per question: ~3.5 vector queries (QA check, ~1.5 tool
searches, "Others also asked") ≈ 2,700 dimensions; ~4 embeddings (~160 tokens ≈ 1 neuron) + up to two reranks of 30
candidates (~7,200 tokens ≈ 2 neurons) ≈ 3 neurons a question.

| | ~9,000 questions/month (today's Claude cap, 300/day) | 100,000 questions/month |
|---|---|---|
| Vectorize storage | $0.14 | $0.14 |
| Vectorize queries | 24M dims: included, $0 | 270M dims → 220M over × $0.01/M = $2.20 |
| Workers AI (embed + rerank) | ~27k neurons/month ≈ 900/day: free | ~300k/month ≈ 10k/day: at the free line, ≤ $0.10 |
| D1 (Q&A queue) | included, $0 | included, $0 |
| **Added Cloudflare cost** | **≈ $0.15/month** | **≈ $2.50/month** |

Plus the Workers Paid base ($5/month), which the site already needs for D1 and Workers AI. One-time: uploading the
vectors has no write fee listed in Vectorize pricing; summaries and seed answers drafted in Claude Code sessions don't
touch the API bill. **Not counted here: Claude API tokens.** The new tools add tool-result tokens to some answers
(≤2,500 characters each), and every instant reviewed answer saves a whole Claude call; check current Opus 5.5 prices
(the claude-api skill) before estimating that side, and keep the daily cap.

## 11. Phased plan

### Phase 1: the first slice (~3-4 working days of sessions)
1. **Seed + crosswalk (2-3 h):** 77 profile people, the 100 most-named Bible places (our places index ranks them:
   Jerusalem, Egypt, Babylon, Jordan, Moab, Zion, Assyria, Samaria, Ammon, Edom…; cut-off at weight 12), the 52
   councils/creeds and 20 traditions (already ours: index, no new prose). Wikidata pull for ~180 QIDs (4 requests).
2. **Source books (3-4 h):** Easton, Smith and Hitchcock into the Library as a "Reference shelf", from the CCEL/SWORD
   PD files after checking each rights line, with the OCR-import checks.
3. **Summaries (3-4 h + review):** the 77 people reuse our bios (cut to entry length), so ~100 places are truly new;
   Sonnet in batches of 25; Fable reviews the whole slice.
4. **Graph v1 (3-4 h):** the auto-linker over articles, themes, study paths and doorways for the slice's ~250 names;
   backlinks; "People and places in this article" chips.
5. **`/ref/<slug>` + name cards (3-4 h):** the route, Simple and Advanced views; `entity-link.tsx` resolves through the
   index first; profile and study-path links swapped where entries exist.
6. **`reference_lookup` (2-3 h):** tool, zod input, runner in `server-tools.ts`, tests in `scripts/test-helper.mts`.
7. **`search_knowledge` (4-5 h + a heavy job):** convert `xref-embeddings.pt` (~1.5 GB RAM: a heavy-jobs line) to
   NDJSON with ids rebuilt from `build.py`'s own verse order (never guessed), create `va-texts` and `va-site`, upload,
   add the `VECTORIZE` bindings to `wrangler.jsonc` (both envs), the tool, the 20-verse neighbour test.
8. **Fallback grounding (1-2 h):** the pre-retrieval block in `fallbackSystem`.
9. Fable review of the whole slice, typecheck clean, deploy with Skylar's OK; roadmap OL updated with "outside links left".

### Phase 2: the Q&A library (~1 week)
D1 tables, the seed sets (start with ~300 questions over the 30 most-read chapters, 20 themes and the slice's
entries), the offline answering script, scripted checks, Fable batches, the lab review queue, `va-qa`, instant answers,
"Others also asked", `/questions/<slug>` pages; then the reader opt-in button with the preview, the rewrite and the
personal-question filter; About → Privacy updated. Thresholds tuned on the seeds.

### Phase 3: all Bible people and places, the glossary core (~1-2 weeks, in waves)
TIPNR's ~400 major people, the remaining ~1,000 OpenBible places (short entries for minor ones: a line + refs),
Hastings DB + ISBE on the Reference shelf, 500 core terms linked to word journeys. Study-path links reach zero.
Tier 1 labels shown on `/ref` pages.

### Phase 4: every tradition (~3-4 weeks, in waves)
Deities, founders, sages, schools and sacred places of all 20 traditions, from ERE + Wikidata + each tradition's own
texts (and a reader from inside the tradition for samples, when we can find one). Matched EB1911 / Catholic / Jewish
Encyclopedia articles from Wikisource on the Reference shelf. `va-ref` "See also" for all entries. Summaries and
reviewed answers translated into Tier 1 languages (ML pipeline; `bge-m3` index for non-English questions). Name cards
stop calling Wikipedia: the last live outside request is gone.

### Phase 5: give it back (ties to GB)
Publish entries, the graph, the crosswalk and the reviewed answers (CC0 prose, CC BY credits) on GitHub / Zenodo /
Internet Archive; add our missing P1343/P805 and OpenBible↔QID links to Wikidata (CC0 both ways); send OCR fixes of
PD encyclopedias to Wikisource; offer TIPNR corrections to STEPBible (their README asks for them).

## 12. Decisions for Skylar

1. **Wikipedia's role:** research aid only, nothing copied (recommended), or allow BY-SA entries with a plain-text
   credit where it's faster?
2. **Licence of our summaries and answers:** CC0 (matches the give-back plan) or CC BY 4.0 (credit asked)?
3. **Old encyclopedias on the site as readable books** with a "written in 1911" note (recommended: they are what
   "read more" points to), or used behind the scenes only?
4. **Vectorize + Workers AI search** (~$0.15/month now): OK'd in principle (Dec 22); confirm the bindings at deploy.
5. **Name logging** (title + daily count only, no question text) to pick the next waves: OK?
6. **Public or lab first:** `/ref` and `/questions` public from the first slice, or behind the founder gate until
   phase 3?
7. **Who publishes answers:** every answer by Skylar or my brother, or a standing OK for Fable-passed *seeded* answers
   (reader-contributed ones always get a human look)?
8. **Seed answers:** written through the live helper (Claude API spend) or drafted in Claude Code sessions with the
   same data (no API bill, a little slower)? Recommended: sessions.

## 13. Risks

- **Licence drift:** one pasted Wikipedia paragraph makes that entry BY-SA. The n-gram check and Fable catch it.
- **Bad matches:** two Jameses, three Zechariahs, several Bethsaidas. TIPNR and OpenBible ids guard Bible names;
  ambiguous names get a disambiguation entry and the auto-linker skips them unless context decides.
- **Embedding order mismatch** in the `va-texts` upload would make every result wrong: the 20-verse test gates the tool.
- **Privacy slip in the Q&A library:** the preview-before-save, the rewrite, the regex, the personal-question filter,
  human review of every reader answer, and no raw text ever stored without the tap. If in doubt, don't keep it.
- **Stale cached answers:** "Ask fresh instead" on every instant answer; a text or entry change sends dependent answers
  back to review; a "helpful?" count retires weak ones.
- **One voice drowning the others:** the reviewed library could tilt toward the most-asked tradition. Seed sets are
  written per tradition on purpose; "views" stay attributed.
- **English-only embeddings:** bge-base-en matches English. Until the `bge-m3` index, translate non-English questions
  first (cheap, works now).
- **Old views leaking into answers:** the guardrail block, `views` labelled by year, Fable samples of helper answers on
  sensitive names.
- **Cost creep:** `MAX_STEPS` stays 6, tool results ≤ 2,500 characters, the Claude day cap stays.

## Sources checked (Dec 22, 2026)

- Wikidata licensing: https://www.wikidata.org/wiki/Wikidata:Licensing
- Reusing Wikipedia content: https://en.wikipedia.org/wiki/Wikipedia:Reusing_Wikipedia_content
- Wiktionary copyrights: https://en.wiktionary.org/wiki/Wiktionary:Copyrights
- New Advent page footer (copyright claim, no reuse terms found): https://www.newadvent.org/cathen/00002a.htm
- Jewish Encyclopedia site terms: https://www.jewishencyclopedia.com/terms_of_use
- Pleiades credits/licence: https://pleiades.stoa.org/credits
- STEPBible data licence and requests: https://github.com/STEPBible/STEPBible-Data
- Hastings ERE status: https://en.wikisource.org/wiki/Author:James_Hastings ;
  https://onlinebooks.library.upenn.edu/webbin/book//lookupid?key=olbp94180
- PD dictionaries, machine-readable: https://github.com/neuu-org/bible-dictionary-dataset ;
  https://huggingface.co/datasets/JWBickel/BibleDictionaries
- EB1911 on Wikisource (third-party count; progress note): https://github.com/chenla/eb1911-dict ;
  https://en.wikisource.org/wiki/Talk:1911_Encyclop%C3%A6dia_Britannica
- Vectorize limits and pricing: https://developers.cloudflare.com/vectorize/platform/limits/ ;
  https://developers.cloudflare.com/vectorize/platform/pricing/
- Workers AI pricing and models: https://developers.cloudflare.com/workers-ai/platform/pricing/ ;
  https://developers.cloudflare.com/workers-ai/models/bge-base-en-v1.5/ ; https://developers.cloudflare.com/workers-ai/models/bge-m3/
- D1 limits, pricing, SQL (FTS5): https://developers.cloudflare.com/d1/platform/limits/ ;
  https://developers.cloudflare.com/d1/platform/pricing/ ; https://developers.cloudflare.com/d1/sql-api/sql-statements/
- SkiesAcross library pattern: `../Astrology and Tarot/CLAUDE.md` and its ROADMAP ("Grounded and fresh", 12-05; `/learn`
  library pages, 12-09; "Show your work").
- Measured locally: `data/raw/kb-samples/Q9077.json`, `Q1218.json`, `data/raw/xref-embeddings.pt`,
  `data/raw/places/ancient.jsonl`, `public/places/index.json`, `src/lib/people-data.ts`, `src/lib/learning-paths.ts`.

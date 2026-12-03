# SEO plan: Verses Across (and Library Across)

Research only, Dec 2, 2026. Nothing was changed on the site. Every finding below comes from fetching the live HTML
with curl (raw server response, no JavaScript run) unless it says "guess". Guesses are marked. Search results were
checked with a web search tool (not Google itself), so treat the SERP notes as a sanity check, not rank tracking.

Already in place (from ROADMAP History, Nov 7 and Nov 10): Google Search Console and Bing Webmaster verified for
both sites, sitemaps submitted. The verification meta tags are on every page.

---

## 1. Technical audit of the live site

### 1.1 Page types at a glance

| URL fetched | Status | Title | Canonical | Robots | Server text* | Notes |
|---|---|---|---|---|---|---|
| `/` | 200 | Verses Across | `https://versesacross.com` | index | ~600 chars | 6 links total; no JSON-LD; the scripture list is client-only |
| `/read/bible/jhn/3` | 200 | John 3 · Holy Bible – KJV, WEB & RVR 1909 · Verses Across | self | index | ~14k | KJV, WEB and Spanish RVR 1909 verses in HTML, `id="v16"` anchors, two `<h1>` |
| `/read/bible/psa/23` | 200 | (same pattern) | self | index | yes | |
| `/read/quran/quran/2` | 200 | Surah 2 · The Quran – Pickthall & Arabic | self | index | ~127k | 920 KB HTML (129 KB brotli), the heaviest page seen |
| `/read/tao-te-ching/ttc/1` | 200 | Tao Te Ching 1 – Legge & Chinese | self | index | ~2.7k | Chinese column has no `lang="zh"` |
| `/read/meqabyan/1mq/1` | 200 | 1 Meqabyan 1 · Meqabyan – AI & Ge'ez | self | index | ~10k | description says "AI translation from the Ge'ez" (good disclosure) |
| `/read/enoch/1en/1` | 200 | 1 Enoch 1 – Charles | self | index | ~4.9k | |
| `/read/gita/gita/2` | 200 | Bhagavad Gita, Chapter 2 – Besant & Sanskrit | self | index | ~19k | |
| `/read/thomas/gth/1` | 200 | Gospel of Thomas 1 – Mattison | self | index | ~32k | all 114 sayings on ONE url (anchors v1..v114) |
| `/read/dhammapada/dhp/1` | 200 | Dhammapada 1 – Sujato & Pāli | self | index | ~7.5k | |
| `/read/talmud/berakhot/2` | 200 | Berakhot 2 · Talmud Bavli – Davidson & Talmud | self | index | ~25k | |
| `/themes` | 200 | Themes · Verses Across | self | index | ~9.5k | og:title/og:url = home page (inherited) |
| `/themes/forgiveness` | 200 | Forgiveness across the world's scriptures | self | index | ~22k | **no og:image / twitter:image** |
| `/articles` | 200 | Articles · Verses Across | self | index | ~4k | og:url = home page |
| `/articles/clean-vs-pure` | 200 | Clean, Pure, and the Pork Question | self | index | ~16.6k | Article JSON-LD; **no og:image**; no author |
| `/differences` | 200 | Why Bibles differ: verses some leave out | self | index | ~14k | strong page; og:url = home |
| `/bible-history` | 200 | How the Bible came to be | self | index | ~13k | og:url = home |
| `/about` | 200 | About, terms and privacy | self | index | ~10k | only 1 internal link in the HTML |
| `/whats-new`, `/coming-soon` | 200 | ok | self | index | | low value but harmless |
| `/study-lab` and its 14 layers (`/echoes`, `/word-journeys`, `/translation-lab`, `/pop-culture-bible`, `/aleph-alpha-alif`, `/study-paths`, `/memorize`, `/speed-reader`, `/slow-reading`, `/learn-alphabets`, `/time-and-place`, `/literary-shape`, `/commentary`, `/groups`) | 200 | ok | **`https://versesacross.com` (home)** | **noindex, nofollow** | 0.5k–11k | deliberate: "visible tab but hidden from search view for now" (brother, Nov 28) |
| `/compare` | 200 | AI translation comparison | home | noindex | 52 chars | client-only |
| `/read` | 200 | Home · Verses Across | home | noindex, follow | 22 chars | client-only app home |
| `/testers`, `/badge` | 200 | | | noindex | | correct |
| `/nonexistent-page-xyz` | **404** | | | noindex | | correct |
| `/read/bible/jhn/99`, `/read/meqabyan/1/1`, `/read/bible/john/3` | **200** | Verses Across | home | noindex | "Passage not found" | **soft 404** |
| `/read/bible/jhn`, `/read/bible`, `/read/plato-dialogues` | 404 | | | | | no book or work landing pages exist |
| `/read/BIBLE/JHN/3` | 200 | | home | noindex | | soft 404 (case) |
| `/read/bible/jhn/3/` | 308 → no slash | | | | | correct |
| `/read/bible/jhn/3?v=16`, `?utm_source=x`, `?v=kjv` | 200 | | self (clean) | index | | fine: canonical strips the query |
| `http://versesacross.com/` | 301 → https | | | | | correct |
| `https://www.versesacross.com/...` | **200** (no redirect) | | apex | | | duplicate host, only held together by canonical |

\* "Server text" = visible characters left after stripping tags and scripts from the raw HTML. Everything above
with real numbers is server-rendered, so Google sees the scripture text without running JS. Good.

Library Across (libraryacross.com):

| URL | Status | Notes |
|---|---|---|
| `/` | 200 | title "Library Across", 3 links, ~360 chars of text. Same thin-home problem. |
| `/read/lit-wuthering-heights/wuthering-heights/1` and `/2` | 200 | good titles ("Wuthering Heights 2 – Brontë · Library Across"), self canonical, text in HTML, but og:image is the generic site image |
| `/read/freud-intro/freud-intro/16` | 200 | three `<h1>` (one is the next chapter's title) |
| `/read/plato-dialogues/republic/1` | 200 | noindex soft 404 (wrong book id); Plato lives on VA |
| `/read/bible/jhn/3` on LA | 200 | canonical → versesacross.com (correct cross-domain canonical) |
| `versesacross.com/read/lit-wuthering-heights/...` | 200 | canonical → libraryacross.com (correct) |
| `https://www.libraryacross.com/` | **200** | no redirect, canonical → apex |
| `/sitemap.xml` | 1,218 URLs | 1,071 novels get **only chapter 1**; chapters 2+ only reachable through in-page chapter links |

### 1.2 Titles, descriptions, H1s

- Reader titles are good: book + chapter + the work + the versions + brand. Descriptions open with the first verse in
  quotes, then "side by side. Free, no ads, no sign-up." That is a strong snippet. Built in `src/lib/seo.ts`
  (`chapterMetadata`).
- Titles say "John 3", never "John 3 KJV" or "Juan 3". People search "John 3 KJV" and "Juan 3:16"; the title
  already contains "KJV", which helps. Spanish searchers get an English title (see hreflang note below).
- **Two `<h1>` on every reader page** (one in the top bar, `truncate ... text-xl`, one in the page,
  `text-2xl`). LA pages showed three. Not a penalty, but the top-bar one should be a `<div>`/`<p>`.
- Home H1 is just "Verses Across". It should say what the site is ("The world's scriptures side by side").
- Study-lab pages: their descriptions are very short ("Letters as numbers.", "Deeper ways into the texts.").
  Only matters if they are ever indexed.

### 1.3 Canonicals, robots meta, duplicates

- Reader canonicals are clean (no `?v=`); query variants all canonicalize to the clean URL. Trailing slash 308s.
- **Internal links all carry `?v=...`** (e.g. `/read/bible/jhn/4?v=kjv,web,rvr1909`, theme pages link
  `/read/tipitaka/an10/79?v=sc-en,sc-pli#v1`). Google will crawl each variant and then fold it into the canonical.
  With 31k chapters, that roughly doubles crawl work and splits link signals until consolidation. Guess: low
  harm today, worth fixing because it is cheap (link to the clean URL when the versions equal the defaults).
- **Soft 404s**: invalid reader paths return 200 + `noindex` + "Passage not found". Google reports these as
  "Soft 404" in Search Console. `chapterMetadata` already knows the ref is invalid (`parseChapter` returns null);
  the page should call `notFound()` so the status is 404.
- **noindex pages canonicalize to the home page** (`/study-lab`, `/echoes`, `/compare`, `/read`, the soft 404s). Mixed
  signals (noindex + "my main copy is the home page"). Harmless while noindexed; give them a self canonical (or none)
  so that the day they are opened to search they don't point at `/`.
- **www hosts serve 200** on both sites. Add a 301 www → apex (Cloudflare redirect rule, no code).
- Upper-case paths (`/read/BIBLE/JHN/3`) soft-404. Optional: 301 lower-case. Nobody links that way; low priority.

### 1.4 hreflang and lang

- `<html lang="en">` everywhere; no hreflang. Reader columns carry `lang` (Quran page: 286 `lang="ar"`, John 3 has
  one `lang="es"` block). The Tao Te Ching Chinese column has no `lang="zh"` (minor; helps screen readers and
  language detection).
- hreflang does not fit the current URL model: one URL shows several languages at once, and there are no
  translated interfaces. Don't add hreflang now. If Spanish (or other) landing pages are built later
  (`/es/juan/3`), that is when hreflang comes in. The ROADMAP already says "once indexing shows it would help".

### 1.5 Structured data (JSON-LD), parsed and checked

All blocks parse as valid JSON.

- Reader: `@graph` of `BreadcrumbList` + `WebPage` (with `about: Book`, `inLanguage`, `isAccessibleForFree`). Valid
  shape. Small issues:
  - `inLanguage: ["en","en","es"]`: duplicates (KJV and WEB are both "en"). De-duplicate.
  - Breadcrumb level 2 ("John") points to chapter 1, because no book page exists; on chapter 1 pages items 2 and 3
    are the same URL (seen on `/read/tao-te-ching/ttc/1`, Wuthering Heights 1). Google accepts it, but a real
    book/work landing page would make the crumb meaningful.
  - `Book` has no `author`, `inLanguage` or `url`. Fine for now.
- Themes: `BreadcrumbList` + `CollectionPage`. Valid. Could add an `ItemList` of the quoted passages (optional).
- Articles: `Article` with headline, description, datePublished, keywords, publisher, image. Missing `author`
  (Google recommends it for Article rich results), `dateModified`, `mainEntityOfPage`, and the image is the generic
  site card. Add `author` (an Organization "Verses Across" is fine if no person is named; the brother is never
  named publicly) and the article's own image.
- **Home has no JSON-LD.** Add `WebSite` (name, url, alternateName "VersesAcross") and `Organization` (name, url,
  logo, `sameAs` the YouTube/X profiles if Skylar is OK linking them). This is what makes Google show "Verses Across"
  as the site name in results instead of the domain.
- No `SearchAction` (sitelinks search box): Google retired that feature in 2024, so skip it.

### 1.6 Internal linking and breadcrumbs

- **The home page links to 6 places** (John 1, Themes, Bible history, Differences, Articles, About). The list of
  scriptures is client-only, so in the raw HTML **no page links to the 125 works**. A reader page links only to the
  other chapters of the same book (John 3 → John 1–21) plus Themes, Articles, Study lab, About. The sidebar tree of
  traditions and books is buttons/JS, not `<a href>`.
- Result: discovery of 31k chapter URLs depends almost entirely on the sitemap. Pages found only through a sitemap
  with weak internal links tend to sit in "Discovered, currently not indexed" (guess, but a well-known pattern;
  Search Console's Pages report will confirm).
- Visible breadcrumb ("Scriptures › Christianity › New Testament › John 3") is plain text, not links.
- Theme pages are the best-linked hubs (49 internal links each into reader passages). Articles link into verses
  (14 internal links on clean-vs-pure).
- LA ↔ VA: VA's About page mentions libraryacross.com; the home pages don't cross-link in their HTML.

### 1.7 Sitemaps and robots.txt

- `versesacross.com/robots.txt`: `Allow: /`, `Disallow: /api/`, `Sitemap:` line. Correct. No AI-crawler rules
  (a choice, see plan).
- `versesacross.com/sitemap.xml`: **one file, 31,478 URLs, 2.28 MB**, generated by `src/app/sitemap.ts`. Under the
  50,000-URL / 50 MB limit, so it is valid today, but only ~18,500 URLs of headroom. Breakdown: Tipitaka 12,365,
  Talmud 2,744, Mahabharata 2,107, Vedas 1,826, Guru Granth Sahib 1,430, Bible 1,379, Abhidhamma 1,102, Tanakh 929,
  Mishnah 525, Summa 512 ... ; 81 non-reader URLs (home, about, 6 articles, 74 themes, etc).
- **No `<lastmod>`** anywhere (0 of 31,478). Google uses lastmod when it is reliable; without it, it can't tell what
  changed. Add per-work lastmod (e.g. from the text file's git date or a build stamp per work).
- Not in the sitemap (and noindexed, consistently): study lab pages. In the sitemap but low value: `/coming-soon`,
  `/whats-new` (keep or drop; harmless).
- Prepare to **split with a sitemap index** (`generateSitemaps` in Next.js) per side/tradition: e.g.
  `sitemap/bible.xml`, `sitemap/tipitaka.xml`, `sitemap/pages.xml`. Benefit beyond the limit: Search Console shows
  indexed counts per sitemap, which tells you which traditions Google is ignoring. Read the Next 16 docs in
  `node_modules/next/dist/docs/` before writing it (AGENTS.md).
- LA sitemap: 1,218 URLs. It lists each novel's chapter 1 only (by design, to stay under 50k). With a sitemap
  index, LA could list every chapter.

### 1.8 Speed / Core Web Vitals risks (estimated from assets; no field data fetched)

PageSpeed Insights API was over its anonymous quota when tried, so these are lab estimates from file sizes.
Skylar can see real field data in Search Console → Core Web Vitals.

- **JavaScript: ~1.75 MB raw / ~525 KB brotli on the home page and on reader pages (27 script files)**; ~1.1 MB raw /
  320 KB br on theme pages. That is heavy for a mid-range phone and the main risk for INP and TBT. Guess: mobile
  Lighthouse performance in the 40–70 range.
- HTML: John 3 = 237 KB raw / 25 KB br; Quran Surah 2 = 920 KB raw / 129 KB br (the verse text is in the HTML and
  again in the React payload). Big DOM on long chapters (Surah 2: 286 Arabic + 287 English verse nodes, doubled).
- Caching: home, themes, articles: `s-maxage=31536000` and `x-opennext-cache: HIT` (good). **Reader pages:
  `Cache-Control: private, no-cache, no-store`** (dynamic every hit). TTFB measured 0.2–0.33 s from Atlanta, which
  is fine now but is Worker CPU per crawl hit across 31k URLs.
- Fonts: CSS declares Noto Serif, Literata, Inter, Source Serif 4, Noto Naskh Arabic and more; no `<link rel=preload
  as=font>`. Risk: layout shift / late text paint (CLS, LCP). Guess: moderate.
- Images: almost none on reader pages (good). OG images are pre-built per book (`/og/bible/jhn.png`).
- Mobile: viewport meta correct, responsive layout, phones get Simple mode. Fine.

### 1.9 Open Graph / Twitter cards

- Reader pages: complete (title, description, url, type=article, per-book image, `summary_large_image`).
- **Theme pages and article pages: no `og:image` / `twitter:image`.** Cause (guess, very likely): the page sets its
  own `openGraph` object, which replaces the layout's (Next.js merges metadata shallowly, so the image is lost).
  Shared theme/article links show no picture on Facebook/X/iMessage.
- `/themes`, `/articles`, `/about`, `/differences`, `/bible-history`, `/whats-new`: `og:title` "Verses Across" and
  `og:url` = home page, inherited from the layout. A share of `/differences` previews as the home page.
- LA novels use the generic LA image (by design, to avoid 1,000 files). Fine.

### 1.10 noindex review

| Page | Now | Recommendation |
|---|---|---|
| `/pop-culture-bible` | noindex,nofollow, 11k chars, 54 links | Strong search demand ("phrases from the Bible", "sayings that come from the Bible"). Ask the brother if it can open. |
| `/translation-lab`, `/word-journeys` | noindex | Candidates for later; need per-verse/per-word URLs to be useful in search |
| `/echoes`, `/time-and-place`, `/literary-shape`, `/aleph-alpha-alif` | noindex | Leave until the brother says they're ready |
| `/memorize`, `/speed-reader`, `/slow-reading`, `/groups`, `/badge`, `/testers`, `/read`, `/compare` | noindex | Correct; these are tools, not content |
| 12 articles with status "review" | noindex | Correct until published; publishing them is the single cheapest content gain |
| `/coming-soon` | indexed | Fine either way; could be noindex |

---

## 2. Keyword and demand research

No keyword-volume tool was used (none available without an account), so volumes are guesses from how the SERPs look.

### 2.1 Where the big sites own the results (hard to win)

- Single Bible verses in mainstream versions ("John 3:16", "Psalm 23 KJV", "John 3:16 NIV"): BibleGateway,
  BibleHub, YouVersion (bible.com), Bible Study Tools, Blue Letter Bible. BibleHub has a page per verse with every
  translation, plus `/p/<version>/heb/` parallel pages (seen for "Psalm 23 in Hebrew Greek Latin parallel").
- "John 3:16 in Spanish": bibliavida.com, Bible Study Tools, Blue Letter Bible, bible.com/es, USCCB, Bibleserver.
  All have per-verse URLs in Spanish versions (RVR60, NVI). We only have RVR 1909 and no per-verse URL.
- Strong's numbers / interlinear: BibleHub, Blue Letter Bible own "H7462", "G26 agape" etc.
- Quran ayah lookups: Quran.com, sunnah.com (hadith). Talmud/Tanakh: Sefaria.
- Gita verses ("Bhagavad Gita 2.47"): shlokam.org, holy-bhagavad-gita.org, sacred-texts; each has per-verse pages.

Takeaway: don't fight for head terms. Win long-tail queries where the answer is "several texts side by side" or
"a rare text in readable form".

### 2.2 Gaps where Verses Across can win

1. **Cross-tradition comparisons** ("forgiveness in the Bible and the Quran", "golden rule in different religions",
   "what Buddhism says about anger vs the Bible", "flood stories in different religions"). The SERP is essays
   (Greater Good, EPFL, Medium, Wikipedia) and a 1990s static site (unification.net "World Scripture"). Nobody shows
   the primary texts side by side. Our 74 theme pages already do that. This is the clearest win.
2. **Rare and wider-canon texts**: Meqabyan (search found only translator notes on tips.translation.bible and a PDF,
   no readable full English text online, and our 3 Meqabyan books are the only ones I found), Ethiopian Sinodos,
   Didascalia, Testament of Our Lord, Epistle of the Apostles, Galilee discourse, Jubilees, 1 Enoch (SERP: PDFs,
   scribd, CCEL's old Charles pages). Meqabyan is close to uncontested. The value is real; volume is small (guess).
3. **"<Text> chapter N" for Eastern classics**: Tao Te Ching chapter N (SERP: Wikisource, Gutenberg, MIT classics
   plain text; only Yellowbridge has Chinese side by side), Dhammapada verses, Analects, Zhuangzi, Yoga Sutras. We
   have the original beside the English, which most of those don't.
4. **"Bible verses missing from modern translations"**: SERP is Wikipedia, GotQuestions, Biblica, Catholic.com,
   GTY. Our `/differences` page shows KJV/WEB/ASV side by side for exactly that list. Worth a better title and links.
5. **Gospel of Thomas saying N** ("Thomas saying 77 meaning"): SERP is earlychristianwritings, wisdomlib, unity.org.
   Our Thomas is one URL with 114 anchors, so we cannot rank per saying today.
6. **Verse in many languages**: we hold KJV, WEB, ASV, YLT, BBE, Darby, Webster, Geneva, Tyndale, DRA, plus Spanish
   (RVR 1909, RV 1895), French (LSG 1910), Italian (Riveduta, Diodati), Portuguese, German (Luther 1912, Elberfelder
   1905), Russian (Synodal), Arabic (Van Dyck), Latin (Vulgate), Greek, Hebrew. "John 3:16 in 20 languages" pages
   exist (BibleHub `/multi/`, some blogs) but few show the original + Latin + many modern languages together.
   Moderate opportunity for famous verses only.
7. **Theme × tradition** ("what the Quran says about mercy", "Buddhist teachings on death", "Tao Te Ching on
   water"): mid-tail, mostly listicles and essays. Programmatic pages could cover these if each has enough real text.
8. **Pop culture → verse** ("where does 'the writing on the wall' come from", "Bible verse in Shawshank"): high
   curiosity search; our `/pop-culture-bible` page and the review-stage pop-culture articles (Dune, LOTR, Matrix,
   Shawshank, Terminator 2, Monte Cristo, Avatar) target it but are noindex.

### 2.3 Brand

A web search for "versesacross.com" returned no page from the site (only similarly named apps "Verses", "Verses
Versus"). Guess: the site is new to the index and the brand isn't recognized yet. Organization/WebSite JSON-LD and
a few real mentions/links fix that over time. Check the actual index count with `site:versesacross.com` in Google and
in Search Console → Pages.

---

## 3. Prioritized plan

Owner: **code** = a Claude session in this repo; **Skylar** = needs his hands or accounts; **brother** = his call.
Impact and effort are estimates.

| # | Action | Why | Impact | Effort | Owner |
|---|---|---|---|---|---|
| 1 | Check Search Console Pages report + Bing for both sites: indexed vs "Discovered/Crawled – not indexed", soft 404s, sitemap status; export once as a baseline | Everything else depends on knowing what Google actually indexed | H | S | Skylar |
| 2 | Make invalid reader URLs return a real 404 (`notFound()` when `parseChapter` fails) | Soft-404 reports, wasted crawl | M | S | code |
| 3 | Add crawlable HTML links to every work/book: a server-rendered "All scriptures" directory (home section or `/scriptures`) and make the visible breadcrumb real links | 31k pages are reachable only via the sitemap; links pass discovery and weight | H | M | code |
| 4 | Book and work landing pages (`/read/bible/jhn`, `/read/enoch` now 404): short intro (what, when, tradition, versions we have), chapter list, links to themes. Write the intros by hand or carefully reviewed, not bulk AI | Ranks for "1 Enoch", "Book of Meqabyan", "Dhammapada online"; makes breadcrumbs meaningful | H | M–L | code + review |
| 5 | Fix og:image on theme and article pages, and og:title/og:url on `/themes`, `/articles`, `/about`, `/differences`, `/bible-history` | Shares look broken; social is the current traffic source | M | S | code |
| 6 | Home page: real H1 + a few paragraphs + links to traditions, top themes, articles; add `WebSite` + `Organization` JSON-LD | Home is the strongest page and links almost nowhere; site-name in results | H | S–M | code |
| 7 | Internal links without `?v=` when the versions are the defaults (chapter grid, theme links) | Fewer duplicate crawls, cleaner link signals | M | S | code |
| 8 | 301 `www.` → apex on both domains (Cloudflare Rules → Redirect Rules or a Bulk Redirect) | One host | L–M | S | Skylar (dashboard) or code via wrangler routes |
| 9 | Publish the 12 review articles as the brother approves them; each links to 5–15 verses and 1–2 themes; add `author`, `dateModified`, own image to Article JSON-LD | Articles target the curiosity queries the big Bible sites don't answer | H | M (review time) | brother + code |
| 10 | Theme pages: better titles for the query form ("What the Bible, Quran, Gita and Buddha say about forgiveness"), a 2–4 sentence human-written intro, "see also" related themes; link themes from reader verses that appear in them | These are our most unique pages and face weak competition | H | M | code + Skylar/brother wording |
| 11 | Sitemap index split per tradition (`generateSitemaps`) + `lastmod` per work | Headroom past 50k (more texts are coming), per-tradition coverage reports in Search Console | M | M | code |
| 12 | Resubmit the new sitemap index in Search Console and Bing; turn on IndexNow (Cloudflare Crawler Hints, or a small ping on deploy) | Faster Bing/Yandex pickup of new texts | M | S | Skylar (toggle) |
| 13 | Rename the `/differences` title toward the query ("Bible verses missing from modern translations: KJV vs modern, side by side") and add one link from each affected verse's chapter | Clear existing demand, page already strong | M | S | code |
| 14 | Per-unit pages only where units ARE the search unit: Gospel of Thomas sayings (114), Gita verses (~700), Dhammapada verses (423), Yoga Sutras (196), famous Bible verses (curated ~300–500) | Matches how people search these; small, finite sets | M | M | code |
| 15 | "Verse in N languages" page for the curated famous verses only (John 3:16, Psalm 23:1, Lord's Prayer, Genesis 1:1...), showing original + Latin + every language we hold, one line each | Unique-ish asset; avoid 31k×N thin pages | M | M | code |
| 16 | Theme × tradition pages only where a theme has ≥5 strong passages in that tradition (e.g. "Forgiveness in the Quran", "Death in the Pali Canon"); otherwise no page | Mid-tail demand; quality gate keeps them from being thin | M | M | code |
| 17 | Speed: cut JS on reader pages (lazy-load study tools, sidebar tree, audio, settings; check which of the 27 chunks the first paint needs), preload 1–2 main fonts with `font-display: swap`, cache reader HTML at the edge (it is `no-store` today) | INP/LCP on phones; less Worker CPU per crawl | M | M–L | code (run `cloudflare:web-perf` skill later) |
| 18 | Ask the brother whether `/pop-culture-bible` (and later `/translation-lab`) can be indexed | Real demand, page already has 11k chars | M | S | brother |
| 19 | VA ↔ LA linking: a "Sister site" link in both footers and home pages; on the few works that live on both (e.g. Bible as literature), keep the cross-domain canonicals as they are | Shares authority between the two domains; same owner, so honest linking | L | S | code |
| 20 | Backlinks/outreach (below) | Authority is the long pole | H over time | ongoing | Skylar |
| 21 | Single `<h1>` per page (top-bar title as plain text); `lang="zh"`/`lang` on every original-language column; de-duplicate `inLanguage` | Hygiene | L | S | code |
| 22 | Decide AI-crawler policy in robots.txt (allow, or block training bots like GPTBot/CCBot while allowing search bots). Today all are allowed | Free texts may be fine to share; AI answers can cite the site (traffic) or not | L | S | Skylar decides |

### 3.1 Per-verse pages: yes or no

- **No, not for every verse.** 31k Bible verses alone (×120+ works ≈ hundreds of thousands of URLs) would be mostly
  thin pages (one line plus chrome), would compete with BibleHub's 15-year-old per-verse pages, and would dilute
  crawl budget on a domain with little authority. Google's "scaled content" policy targets exactly this.
- **Yes, for curated sets** where the verse/saying is the search unit and our page adds something others lack: the
  original language beside several translations, cross-tradition parallels (from the existing similarity data),
  themes it belongs to, and any human-written note. Start with Thomas sayings, Gita, Dhammapada, Yoga Sutras and
  ~300 famous Bible verses. Measure in Search Console for 6–8 weeks before expanding.
- Until then, the chapter page with `#v16` anchors is the right target for verse queries. Google sometimes shows
  "Jump to" links for anchors.

### 3.2 Programmatic pages: the quality bar

Build a programmatic page only if all of these hold:
1. The page contains real primary text (several passages), not just links.
2. It answers a query people type (theme × tradition, verse × languages), with the query in the title and H1.
3. Each has a short intro written or carefully edited by a person (Skylar/brother), or says plainly that it was
   generated (as the theme one-liners already do: "Each theme's one-line description was written with AI").
4. It links into the reader and back to its parents (theme, tradition, work).
5. Below a threshold (e.g. fewer than 5 good passages), the page isn't built.

### 3.3 Helper / AI content policy (proposal)

- Keep doing what the site already does well: label AI translations in the title/description ("AI translation from
  the Ge'ez"), keep translation notes and sources (`data/ai-translations/...`), and say on theme pages that passages
  are matched by meaning.
- No bulk AI "meaning of <verse>" pages. That is the thin-AI pattern Google's spam policies name ("scaled content
  abuse"). If verse explanations ever ship, they should be few, reviewed, cite the text and the classic commentary
  (Matthew Henry is already on hand), and show who reviewed them.
- AI-translated texts (Meqabyan, Sinodos, Didascalia, etc.) are fine to index: they are the actual primary text,
  disclosed, with the Ge'ez beside them, and there is almost no alternative online. Add an "About this
  translation" block on the work landing page (method, review passes, known issues), which also helps trust.
- Articles: keep the three depths, but the URL should rank on the deepest version's content (it is, since all depths
  are on one page). Name a reviewer role ("Reviewed by the Verses Across team") rather than a person's name.

### 3.4 Backlinks and outreach (not spammy)

- **Wikipedia/Wikisource-style references**: where a Wikipedia article on Meqabyan, Sinodos, Didascalia, Testament
  of Our Lord etc. lacks an online English text, a link is a legitimate "External links" entry. Skylar should not add
  it himself in bulk (conflict of interest rules); one honest suggestion on each article's Talk page is acceptable.
- **Ethiopian Orthodox and Tewahedo communities**: forums, subreddits (r/OrthodoxChristianity, r/EthiopianOrthodox),
  and churches' resource pages. A free readable Meqabyan is genuinely new. Post once, answer questions, no repeats.
- **Comparative religion teachers**: a short email to university religious-studies departments and high-school
  world-religions teachers (theme pages are classroom-ready). Offer, don't ask for links.
- **Open-source**: the repo is public (AGPL). A "Show HN"/r/webdev-style write-up of "125 scriptures side by side on
  Cloudflare Workers" earns developer links.
- **Free-resource lists**: "free Bible study tools", "best parallel Bible sites", "sacred texts online" listicles and
  library guides (LibGuides at universities list resources like sacred-texts.com). Submit to the maintainers.
- **YouTube/X**: the verse-of-the-day clips and shorts already exist; put the chapter URL in each description.
- **Data credit pages**: sources we use (SuttaCentral, eBible, Sefaria-licensed texts, Project Gutenberg) sometimes
  list projects built on their data. Ask politely.
- Avoid: link exchanges, paid links, directory blasts, comment links. They don't help and can hurt.

### 3.5 Linking between Verses Across and Library Across

- Keep the cross-domain canonicals (already correct both ways).
- Add one visible "Sister site" link in both footers and on both home pages. Link LA themes that overlap VA themes
  (e.g. LA "freedom" ↔ VA "freedom") with a plain sentence.
- Don't mass-link every page to the other site; a few contextual links are enough.

---

## 4. Quick wins (each under a day)

1. **Skylar, 30 min**: open Search Console for both sites → Pages report and Sitemaps; note indexed count, top
   "not indexed" reasons, and Core Web Vitals (mobile). Same in Bing Webmaster. Run PageSpeed Insights on `/` and
   `/read/bible/jhn/3` (mobile). Paste the numbers into a hub ticket so the next code session has a baseline.
2. **Skylar, 10 min**: Cloudflare redirect rule `www.versesacross.com/*` → `https://versesacross.com/$1` (301), same
   for libraryacross.com. Turn on Crawler Hints (IndexNow) in Cloudflare → Caching → Configuration.
3. **code, ~1 h**: `notFound()` for invalid reader refs (soft 404 → 404).
4. **code, ~1 h**: og:image + own og:title/og:url on themes, articles and the static pages.
5. **code, ~1 h**: `WebSite` + `Organization` JSON-LD on the home page; de-dup `inLanguage`; `author`/`dateModified`
   on Article.
6. **code, ~2 h**: home page server-rendered list of traditions → works (links to chapter 1 until landing pages
   exist) and a better H1/intro.
7. **code, ~1 h**: drop `?v=` from internal links when it equals the defaults.
8. **code, ~30 min**: one `<h1>` per reader page; `lang` on the Chinese column.
9. **code, ~30 min**: retitle `/differences` toward "verses missing from modern Bibles".
10. **brother, 5 min**: decide on indexing `/pop-culture-bible`, and the order for publishing the 12 review articles.

---

## Appendix: evidence

- Live fetches: Dec 3, 2026 02:57–03:00 UTC, curl, no JS. Pages saved in the session scratchpad (not kept).
- Sitemap counts: `grep -c "<loc>"` on the live sitemap (31,478) and LA sitemap (1,218); no `<lastmod>` elements.
- JS weight: sum of every `/_next/static/*.js` referenced in the HTML, fetched raw and with `Accept-Encoding: br`.
- Code read: `src/app/sitemap.ts`, `src/app/robots.ts`, `src/lib/seo.ts`, `src/lib/seo-shared.ts`,
  `src/app/study-lab/page.tsx` and the `robots:` settings across `src/app`.
- SERP checks (web search tool, Dec 2): "John 3:16 in Spanish", "Meqabyan English translation online", "forgiveness
  in Bible Quran and Buddhism compared", "Tao Te Ching chapter 1 Legge Chinese side by side", "Gospel of Thomas
  saying 77 meaning", "Bhagavad Gita 2.47 Sanskrit translation", "Bible verses missing in modern translations",
  "1 Enoch chapter 6", "golden rule in different religions", "Psalm 23 in Hebrew Greek Latin parallel",
  "versesacross.com".

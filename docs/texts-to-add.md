# Texts to add (Verses Across): inventory, sources and download batches

Research only, Nov 30 2026 (no downloads, no code changes). Source: every row of `ROADMAP.md` that names a text or version
(GL, GL2, PU, QR, AT, EC, CT, CM, ST, TX, ET batch 2, AX, N), checked against `data/catalog.json` (114 works, 151 versions),
`public/texts/*` and `data/raw/*`. Audio is out of scope. ET batch 1 (Jubilees, Didascalia, Covenant, Epistle of the
Apostles, 4 Ezra, Prayer of Manasseh) is in progress elsewhere and left out.

**How sizes were measured:** eBible and CrossWire sizes are the real `Content-Length` of the zip; Gutenberg sizes are the
real `.txt` on the gutenberg.pglaf.org mirror (gutenberg.org itself still answers 503); archive.org (IA) sizes are the
`_djvu.txt` OCR text from the IA metadata API; Sacred Texts pages were **not fetched** (a scripted fetch was denied on
Nov 23; the standing rule is Chrome, one book a day), so their sizes are estimated from the IA copy of the same book (~).

**Licence basis used:** US public domain = published before 1931 (1930 works entered the US public domain on Jan 1 2026),
or released as PD/CC0/CC BY/CC BY-SA/MIT. Anything else is flagged.

**Done (ET batch 2, Dec 2 2026):** Didascalia (Harden 1920): the unreadable OCR passages were retyped from the page
images of archive.org cu31924096083336 (66 places, `scripts/lib/didascalia-retyped.ts`) and the book is back in the
catalog under *Broader New Testament*.

**Skylar OK for ALL downloads (chat, Dec 3 2026 ~9:40 PM ET: "OK for all downloads"):** covers batch C (C1-C12; licence checks for C10 Lane and C11 BDB still first) and the source texts for batch D / section 3. Sacred Texts books (C2, C9, B11) stay on the one-a-day Chrome rule.

**Batch B (Dec 3 2026, B1-B10; B11 not part of it):** on the site: Summa Supplement (B2), Ante-Nicene Fathers
(B3: Didache, Justin's Apologies and Trypho, Irenaeus I-V, Tertullian's Apology, Prescription, Against Marcion I-V; Against Praxeas added Dec 8 2026),
Vivekananda's Yoga Sutras (B7), the Rameses-Hittite treaty and the Moabite Stone (B10). Data only: the four
commentaries MHC, JFB, Clarke, Barnes (B1, `data/commentary/<id>/`, local and git-ignored) and Vivekananda's commentary. Held (reasons in
LICENSES.md "Batch B texts"): Swete LXX (OCR, CC BY-SA), Trent (the scan is the 1934 edition), Telang and Besant-Das,
Müller's Dhammapada, Fragments of a Faith Forgotten (OCR), Palmer's Qur'an (needs a verse alignment).

**Batch C (Dec 2026, Internet Archive items of C1-C11; branch `texts-batch-c`):** on the site: Dadestan-i Denig 42-94
(now complete) and the Selections of Zadspram 1-25 (C6, avesta.org e-texts, CC BY 4.0), Woods' Yoga Sutras (C8, sutra
text only). Held (reasons in LICENSES.md "Batch C texts"): the Cowell Jataka (C1: OCR too rough, footnotes and junk
lines in the text, scrambled dialogue; next Sacred Texts bud/j1-j6 in the B11 Chrome queue), Keith's Black Yajur Veda
(C3), Eggeling's Satapatha (C4) and Legge's Li Ki (C5) for garbled OCR; the rest of West's Pahlavi texts (C6: the
Internet Archive OCR misreads West's italics, and avesta.org's Menog-i Khrad, Shkand-gumanig Vizar and Denkard pages
carry no licence); the Puranas (C7: Markandeya, Agni, Matsya, Garuda, Brahmavaivarta) for OCR or garbled chapter
headings, with better copies noted for Markandeya and Matsya. C3, C4 and C5 have clean Sacred Texts transcriptions for
the Chrome queue. C2 and C9 stay on the Chrome queue; C12 skipped. Licence checks: C11 BDB (openscriptures/HebrewLexicon)
is CC BY 4.0 (credit the Open Scriptures Hebrew Bible Project); C10 Lane's Lexicon: the app repo has no licence file,
its database (laneslexicon/LexiconDatabase) is GPL-3.0; nothing imported.

---

## 1. Inventory

Status: **have** = on the site; **partly** = some of it on the site; **missing**.
Work: S = a few hours with an existing importer; M = a day (new parser, OCR clean-up of a small book, or SWORD conversion);
L = several days (multi-volume OCR, heavy notes, lexicon structure).

### Already on the site (no action)

Laws of Manu, Poetic and Prose Edda, Kalevala, Book of the Dead, Gilgamesh, Shu/Shih/Hsiao King, Enuma Elish, Hammurabi,
Ptah-hotep, Diamond Sutra, Art of War, Golden Verses, Rubaiyat, Hafiz, Legends of the Jews I-IV, Guide for the Perplexed,
Mabinogion, Bustan, Josephus, Aesop, al-Ghazali's Confessions, Sophocles, Aeschylus, Euripides (vol. I), Epictetus,
Cloud of Unknowing, Sepher Yetzirah (Westcott), Kuzari, Vishnu Purana, 1 Enoch, Gospel of Thomas, KJV/WEB/ASV/YLT/BBE,
JPS 1917, Greek (LXX + TR), Hebrew, Vulgate, Strong's + STEP interlinear data, Matthew Henry's Concise (Study lab).
The GL substitutions stand (Renouf for Budge's Book of the Dead, Anderson for Brodeur, Kirby for Crawford).

### Partly have / missing

| Item | Row | Status | Best source (URL) | Format | Size | Translator, year | Licence | Work |
|---|---|---|---|---|---|---|---|---|
| Kebra Nagast | GL | missing | sacred-texts.com/chr/kn/ (Chrome); alt IA `budge-1922-kebra-nagast` | HTML / OCR txt | ~0.64 MB | E. A. W. Budge, 1922 | PD (US, pre-1931) | M |
| 2 Enoch (Slavonic Enoch, Book of the Secrets of Enoch) | GL | **have** (Dec 20 2026: Platt's Forgotten Books of Eden text from Sacred Texts, `scripts/import-enoch2.ts`; the Morfill/Charles OCR below was too rough) | IA `cu31924014633568` (Cornell scan, _djvu.txt); alt `bookofsecretsofe00morf`, `booksecretsenoc00morfgoog` | OCR txt | ~0.3 MB | W. R. Morfill, ed. R. H. Charles, 1896 | PD (1896) | M (OCR clean-up; keep Charles's two recensions marked, skip his notes) |
| 3 Enoch (Hebrew Enoch, Sefer Hekhalot) | GL | missing, HELD (Dec 20 2026: OCR import draft in scripts/import-enoch23.ts, uncommitted; too rough, needs a hand-check vs the scan, esp. ch 26, 34, 50) | IA `3enochorhebrewbo00unse` (Princeton scan, _djvu.txt); alt IA `ksigaxiienochorthehebrewbookofenoch_202012`; HathiTrust ia.ark:/13960/s28p8vbb318 says 'Public Domain in the United States' | OCR txt | translation ~179 pp of a 500-page volume | Hugo Odeberg, Cambridge UP 1928 | PD in US (published 1928; HathiTrust rights = PD-US) | M (translation part only; skip the Hebrew text + commentary groups) |
| Pirkei Avot | GL | missing | Taylor: sacred-texts.com/jud/sjf/ (Chrome). Clean alternative: Gutenberg #8547 gutenberg.pglaf.org/8/5/4/8547/8547.txt | HTML / plain text | ~0.6 MB / 0.18 MB | C. Taylor 1897 / J. I. Gorfinkle 1913 | PD | S (Gorfinkle) / M (Taylor) |
| Lotus Sutra, full | GL | partly (Soothill abridged) | sacred-texts.com/bud/lotus/ ; IA `saddharmapundar00cambuoft` | HTML / OCR | ~1.0 MB | H. Kern, SBE 21, 1884 | PD | M |
| Jataka, 6 vols | GL | partly (vol. 1 Rhys Davids) | sacred-texts.com/bud/j1/ … /j6/ ; IA `jatakaorstoriesofb01cowe` … 06 | HTML / OCR | ~6 MB | E. B. Cowell ed., 1895-1907 | PD | L |
| Masnavi, all 6 books | GL | partly (Book I Redhouse) | sacred-texts.com/isl/masnavi/ ; IA `masnaviimanavisp00jala_0` | HTML / OCR | ~0.8 MB | E. H. Whinfield, 1898 (abridged) | PD | M |
| Pyramid Texts | GL2 | missing | (Mercer 1952, not online as text) | - | - | S. A. B. Mercer, 1952 | **doubt**: needs a renewal check | skip for now |
| Garuda Purana | GL2, PU | missing | sacred-texts.com/hin/gpu/ ; IA `in.ernet.dli.2015.45762` | HTML / OCR | ~0.3 MB | E. Wood & S. V. Subrahmanyam, 1911 | PD | S-M |
| Garuda Purana (full) | PU | missing | IA `in.ernet.dli.2015.33648`, `.189320`, `.189321` (3 vols) | OCR | ~1.75 MB | M. N. Dutt, 1908 | PD | L |
| Devi Bhagavatam | GL2, PU | missing | sacred-texts.com/hin/db/ (Chrome) | HTML | ~4 MB | Swami Vijnanananda, 1921-22 | PD | L |
| Black Yajur Veda | GL2 | missing | sacred-texts.com/hin/yv/ ; IA `vedaofblackyajus01keit` + `02keit` | HTML / OCR | ~2.8 MB | A. B. Keith, 1914 | PD | L |
| Satapatha Brahmana | GL2 | missing | sacred-texts.com/hin/sbr/ ; IA `satapathabrhma01eggeuoft` etc. (SBE 12, 26, 41, 43, 44) | HTML / OCR | ~6 MB | J. Eggeling, 1882-1900 | PD | L |
| Questions of King Milinda | GL2 | missing | sacred-texts.com/bud/sbe35/, /sbe36/ ; IA `questionsofkingm01davi`, `questionsofkingm02daviuoft` | HTML / OCR | ~1.7 MB | T. W. Rhys Davids, 1890-94 | PD | M |
| Mahayana texts (Heart, Pure Land sutras, Buddhacarita) | GL2 | missing (Diamond have) | sacred-texts.com/bud/sbe49/ ; IA `buddhistmahy01cowe`, `buddhistmahy02cowe` | HTML / OCR | ~0.85 MB | Cowell, Müller, Takakusu, SBE 49, 1894 | PD | M |
| Fo-sho-hing-tsan-king (Buddhacarita, Chinese) | GL2 | missing | sacred-texts.com/bud/sbe19/ ; IA `wg919` | HTML / OCR | ~0.75 MB | S. Beal, SBE 19, 1883 | PD | M |
| Book of Rites (Li Ki) | GL2 | missing | sacred-texts.com/cfu/liki/ ; IA `wg927`, `wg928` | HTML / OCR | ~1.9 MB | J. Legge, SBE 27-28, 1885 | PD | L |
| Jyotisha batch (Vedic): Brihat Jataka, Brihat Samhita, Surya Siddhanta, Panchasiddhantika | - (Skylar OK in chat Dec 7 2026, list from the Astro Claude's research `Astrology and Tarot/research/verses-across-books.md` section A) | Surya Siddhanta and Panchasiddhantika added Dec 8 2026 (`scripts/import-jyotisha.ts`, Hinduism > Jyotisha); Brihat Jataka HELD (chapters 3-28 need a full proofread, local model when the GPU is free; entries kept in `scripts/jyotisha/held-bj.json`); Brihat Samhita still being proofread; figures cropped to `data/raw/<work>/figures/`, not on the site yet). Greek/Roman astrology and astronomy is the next batch | IA `b2488442x`, `b29353130`, `jstor-592174`, `dli.csl.6388` | OCR + page images | ~0.35 / 1.2 / 1.5 / 0.5 MB | N. Chidambaram Iyer 1885 / Iyer 1884 / E. Burgess & W. D. Whitney 1860 / G. Thibaut & S. Dvivedi 1889 | PD (US, pre-1931) | M-L |
| Greek & Roman sky books (Astro list section B, Skylar OK in chat Dec 8 2026): Allen's Star-Names; Tetrabiblos; Aratus + Callimachus + Lycophron; Apollodorus 1-2; Ovid Fasti; Pindar; Ptolemy's Catalogue of Stars; Manilius; Pausanias 1; Argonautica; Diodorus 1; Hippocrates 1 | - | Star-Names ADDED Dec 8 2026 (Library Across, Non-fiction > Science, `scripts/import-star-names.ts`, from LacusCurtius). Tetrabiblos ADDED Dec 8 2026 (same shelf, `scripts/import-tetrabiblos.ts`, from sacred-texts). Argonautica (Gutenberg #13977) and Apollodorus (Perseus TEI, CC BY-SA) ADDED Dec 8 2026 (Verses Across Greek & Roman); Pausanias I-V ADDED (Perseus TEI; Library Across; VI-X wait: 1933/1935 vols). Manilius (Creech 1697, typed from the scan; Verses Across) and Ptolemy's Catalogue of Stars (Catalogue I, typed from the scan; Library Across) ADDED Dec 8 2026. Hippocrates 1 ADDED (Perseus + OCR; Library Across). Aratus + Callimachus + Lycophron ADDED (Mair 1921, OCR by position; Verses Across). Pindar (Sandys) and Fasti (Riley) ADDED (two-OCR merge / OCR; Verses Across). Diodorus I-V ADDED Dec 8 2026 (Oldfather, Loeb 1933-1939, copyright not renewed; Thayer's LacusCurtius transcription; Library Across, Non-fiction > Science, `scripts/import-diodorus-oldfather.ts`); the Booth vol. 2 (Books XV-XX) OCR is set aside; XI-XX and the fragments may come later. The rest downloaded to data/raw/ (myth/poetry -> Verses Across Greek & Roman shelf; reference books -> Library Across non-fiction) | LacusCurtius ALLSTA; IA `ptolemystetrabi00procgoog`, `callimachuslycop00calluoft`, `apollodoruslibra01apol`/`02apol`, `fastitristiapont00ovid`, `odesofpindarsand00pinduoft`, `cu31924012300491`, Creech Manilius 1697, `pausaniasgreece01pausuoft`, `argonautica01apol`, `historicallibra00diodgoog`, `hippocrates01hippuoft` | HTML / OCR | ~13 MB text | Allen 1899; Ashmand 1822; Mair 1921; Frazer 1921; Riley 1851; Sandys 1915; Peters & Knobel 1915; Creech 1697; Jones 1918; Seaton 1912; Booth 1814; Jones 1923 | PD (US, pre-1931) | L |
| Liezi | GL2, AT | missing | IA `taoistteachingsf00liezrich` ; sacred-texts.com/tao/tt/ | OCR / HTML | 0.18 MB | L. Giles, 1912 (selections, ~1/4 of the book) | PD | S |
| Engishiki norito | GL2 | missing | sacred-texts.com/shi/jr/ (Chrome) | HTML | ~0.3 MB | E. Satow 1879-81, K. Florenz 1899 | PD | M |
| Bundahishn + Pahlavi texts | GL2 | missing | avesta.org/mp/bundahis.html (147 KB), avesta.org/mp/dd.htm (185 KB) + other SBE 18/24/37/47 pages there; IA `pahlavitexts01west` … 05 | clean HTML / OCR | 0.33 MB clean; ~4.5 MB all 5 vols | E. W. West, SBE 5/18/24/37/47, 1880-97 | PD | M (Bundahishn) / L (all) |
| Gulistan | GL2 | missing | Gutenberg #13060 (Ross, in "Persian Literature" vol. 2) gutenberg.pglaf.org/1/3/0/6/13060/13060-0.txt ; Rehatsek: sacred-texts.com/isl/gulistan/ ; Eastwick: IA `gulistanorrosega00sadiuoft` | plain text / HTML / OCR | 0.25 / ~0.5 / 0.9 MB | J. Ross 1823 / E. Rehatsek 1888 / E. B. Eastwick 1880 | PD | S (Ross) / M |
| Attar, Conference of the Birds | GL2 | missing | IA `BirdParliamentEnglishFareeduddinAttaarFitzgerald` | OCR | 0.24 MB | E. FitzGerald, "Bird-Parliament", 1889 (verse paraphrase, abridged) | PD (Nott 1954 is not) | S |
| Alchemy of Happiness | GL2 | missing | IA `alchemyofhappine00algh` ; sacred-texts.com/isl/aoh/ | OCR / HTML | 0.17 MB | Claud Field, 1910 | PD | S |
| Mishkat al-Anwar | GL2 | missing | sacred-texts.com/isl/mishkat/ (Chrome; the IA copy is a restricted 1952 reprint) | HTML | ~0.2 MB | W. H. T. Gairdner, 1924 | PD (US, 1924) | S |
| Corpus Hermeticum | GL2 | missing | sacred-texts.com/gno/th2/ (Mead vol. 2 = the Corpus) ; IA `thricegreatesthe02hermuoft` ; Everard: sacred-texts.com/eso/pym/ | HTML / OCR | ~0.7 MB | G. R. S. Mead, 1906 (alt. Everard 1650) | PD | M |
| Cave of Treasures | GL2 | missing | sacred-texts.com/chr/bct/ ; IA `budge-1927-cave-of-treasures` | HTML / OCR | 0.44 MB | Budge, 1927 | PD (US, since 2023) | M |
| Book of the Bee | GL2 | missing | sacred-texts.com/chr/bb/ ; IA `bookofbee00solo` (Syriac + English) | HTML / OCR | ~0.4 MB English | Budge, 1886 | PD | M |
| Orphic Hymns | GL2 | missing | sacred-texts.com/cla/hoo/ ; IA `dli.ministry.28841` | HTML / OCR | 0.26 MB | Thomas Taylor, 1792 | PD | S-M |
| Kumulipo | GL2 | missing | sacred-texts.com/pac/lku/ (Chrome) | HTML | ~0.15 MB | Queen Liliʻuokalani, 1897 | PD | S |
| Markandeya Purana | PU | missing | IA `in.ernet.dli.2015.47519` | OCR | 1.65 MB | F. E. Pargiter, 1904 | PD | L |
| Agni Purana | PU | missing | IA `in.ernet.dli.2015.279469` (vol. 1), `.189132` (3), `.33602` (4), vol. 2 to find | OCR | ~3.5 MB | M. N. Dutt, 1903-04 | PD | L |
| Matsya Purana | PU | missing | IA `in.ernet.dli.2015.45856` + `.45858` | OCR | ~2.5 MB | "A Taluqdar of Oudh", SBH 17, 1916-17 | PD | L |
| Brahmavaivarta Purana | PU | missing | IA `brahmavaivartapu04allauoft` | OCR | 1.8 MB | R. N. Sen, SBH 24, 1920-22 | PD | L |
| Bhagavata Purana | PU | missing | Sanyal (1929-39) not used; Burnouf French IA `lebhgavatapurna00burngoog` + `lebhgavatapurna00hauvgoog` | OCR (French) | 1.3 MB | E. Burnouf 1840-47 / Hauvette-Besnault 1884-98 | PD (French); Sanyal = **doubt** | AI (see 4) |
| Quran: Yusuf Ali | QR | missing | Gutenberg #16955 (three translations side by side) gutenberg.pglaf.org/1/6/9/5/16955/16955.txt ; or tanzil.net `en.yusufali` (0.94 MB) | plain text | 2.8 MB | A. Yusuf Ali, 1934-38 | **doubt** (see 5) | S |
| Quran: Rodwell | QR | missing | Gutenberg #2800 gutenberg.pglaf.org/2/8/0/2800/2800.txt | plain text | 1.1 MB | J. M. Rodwell, 1861 (chronological order) | PD | S-M |
| Quran: Sale | QR | missing | Gutenberg #7440 gutenberg.pglaf.org/7/4/4/7440/7440.txt | plain text | 2.4 MB | George Sale, 1734 (notes inline) | PD | M |
| Quran: Palmer | QR | missing | en.wikisource.org/wiki/The_Qur'an_(Palmer) (65 of 114 suras) + IA `thequraan09unknuoft`, `in.ernet.dli.2015.461228` for the rest | wiki / OCR | ~1.3 MB | E. H. Palmer, SBE 6 & 9, 1880 | PD | M |
| Lane's Arabic-English Lexicon | QR | missing | github.com/laneslexicon/lexicon (from the Perseus TEI) ; IA scans are useless OCR | XML | ~25 MB repo | E. W. Lane, 1863-93 | PD text; digital edition licence **to check** | L |
| Quran word-by-word (Quranic Arabic Corpus) | QR | missing | corpus.quran.com download (mirrors on GitHub) | text | ~8 MB | K. Dukes et al. | GPL, "no changes" terms: **check** | M |
| Tafsir al-Jalalayn (Arabic) | QR, AT | missing | tanzil.net/trans `ar.jalalayn` | text | 1.9 MB | al-Mahalli & al-Suyuti (15th c.) | Text PD; Tanzil file "non-commercial only": **check** | AI |
| Aquinas, Summa Theologiae | CT | missing | Gutenberg #17611, #17897, #18755, #19950 (Parts I, I-II, II-II, III) + Wikisource "Summa Theologiae/Supplement to the Third Part" (101 pages) | plain text + wiki | 12.8 MB + ~2 MB | English Dominican Fathers, 1911-25 | PD (US) | M (big but clean) |
| Catechism of the Council of Trent | CT | missing | IA `catechismofcounc0000pope` (open) | OCR | 1.32 MB | J. A. McHugh & C. J. Callan, 1923 | PD (US, 1923) | M |
| Baltimore Catechism | CT | missing | Gutenberg #14551, #14552, #14553 (Nos. 1-3), #14554 (Kinkead's explanation) | plain text | 1.36 MB | Third Plenary Council, 1885/1891; Kinkead 1891 | PD | S |
| Apostolic Fathers | EC | missing | Gutenberg #77576 gutenberg.pglaf.org/7/7/5/7/77576/77576-0.txt (Clement, Polycarp, Barnabas, Ignatius, Diognetus, Hermas, Papias) | plain text | 0.92 MB | Roberts, Donaldson & Crombie, ANCL vol. 1, 1867/1870 | PD | S-M |
| Didache | EC | missing | en.wikisource.org "Ante-Nicene Fathers/Volume VII" ; or Lake: IA `apostolicfathers01lake` | wiki / OCR | ~0.05 MB | ANF 7, 1886 / K. Lake 1912 | PD | S |
| Justin Martyr, Irenaeus | EC | missing | en.wikisource.org "Ante-Nicene Fathers/Volume I/…" (67 pages, transcribed; Trypho 437 KB) | wiki HTML | ~2.5 MB | ANF vol. 1, 1885 | PD | M |
| Tertullian (Apology, Against Marcion, Prescription) | EC | missing | en.wikisource.org "Ante-Nicene Fathers/Volume III/…" (500+ pages) | wiki HTML | ~1.5 MB for those three | ANF vol. 3, 1885 | PD | M |
| Pistis Sophia | EC | missing | Mead 1921: sacred-texts.com/chr/ps/ or IA `pistissophiagnos1921mead` ; Horner 1924: Gutenberg #76266 | HTML / OCR / plain text | 0.78 / 0.68 MB | G. R. S. Mead 1921 / G. Horner 1924 | PD (US) | S (Horner) / M (Mead) |
| Fragments of a Faith Forgotten | EC | missing | IA `fragmentsoffaith00meaduoft` | OCR | 1.26 MB | G. R. S. Mead, 1900 (2nd ed. 1906) | PD | M |
| Mesha Stele, Egyptian-Hittite treaty | EC | missing | IA Records of the Past, e.g. `recordsofthepast04unknuoft` (Ramses II treaty), vol. 11 (Moabite Stone) | OCR | ~0.05 MB each (vols ~0.3 MB) | Birch / Sayce eds., 1873-92 | PD | S each |
| Nag Hammadi | EC | missing | Coptic transcriptions only (Coptic Scriptorium etc., licence per text) | - | - | - | **check** | AI |
| Gita with notes | CM | partly (Besant 1922 text) | Telang: sacred-texts.com/hin/sbe08/ or IA `bhagavadgtwi00tela` ; Besant & Das: IA `wg1100` | HTML / OCR | 1.2 / 0.38 MB | K. T. Telang 1882 / Besant & Bhagavan Das 1905 | PD | M |
| Upanishads with Müller's notes | CM | partly (text have; raw is sacred-texts sbe01 pages) | already in data/raw/upanishads (re-parse footnotes); SBE 15 pages at sacred-texts.com/hin/sbe15/ | HTML | ~0 new (sbe15 ~1 MB) | F. Max Müller, 1879-84 | PD | M |
| Dhammapada with Müller's notes | CM | missing | IA `thedhammapada00unknuoft` (SBE 10 with notes) ; Gutenberg #2017 (text only, 69 KB) | OCR / plain text | 0.81 MB | F. Max Müller, 1881 | PD | M |
| Yoga Sutras with commentary | CM | partly (Johnston 1912) | Vivekananda: IA `RajaYogaAndPatanjalisYogaAphorisms` ; Woods: IA `yogasystemofpata00wooduoft` | OCR | 0.36 / 1.34 MB | Vivekananda 1896 / J. H. Woods 1914 (with Vyasa's Bhashya) | PD | M / L |
| Tao Te Ching, Analects with Legge's notes | CM | partly (Legge texts have) | TTC: sacred-texts.com/tao/sbe39/ ; Analects: IA Chinese Classics vol. 1 (Chinese OCR is poor) | HTML / OCR | ~0.5 / ~2 MB | J. Legge 1891 / 1893 | PD | M / L |
| Commentaries: Matthew Henry (full), JFB, Clarke, Barnes | ST3 | missing (MHCC have) | CrossWire SWORD: crosswire.org/ftpmirror/pub/sword/packages/rawzip/MHC.zip, JFB.zip, Clarke.zip, Barnes.zip | SWORD zCom zip | 15.2 + 5.7 + 8.6 + 5.8 MB | Henry 1706-21; JFB 1871; Clarke 1810-26; Barnes 1834-85 | PD | M each (one SWORD reader for all) |
| Gill's Exposition | ST3 | missing | sacred-texts.com/bib/cmt/gill/ (Chrome; very many pages) | HTML | ~30 MB | John Gill, 1746-63 | PD | L |
| Treasury of Scripture Knowledge | ST4 | missing | crosswire.org/…/rawzip/TSK.zip | SWORD zCom | 2.6 MB | R. A. Torrey, c. 1880 | PD | M |
| Nave's, Torrey's, Easton's, Smith's | ST later | missing | crosswire.org/…/rawzip/Nave.zip, Torrey.zip, Easton.zip, Smith.zip | SWORD zLD | 1.3 + 0.4 + 1.4 + 1.2 MB | 1896 / 1897 / 1897 / 1863 | PD | M |
| BDB lexicon | ST later | partly (Strong's + STEP TBESH have) | github.com/openscriptures/HebrewLexicon | XML | 9 MB repo | Brown, Driver & Briggs, 1906 | PD text; repo has no licence file: **check** | M |
| Thayer, Gesenius | ST later | partly (STEP TBESG covers Greek) | no clean open digital edition found in this pass; IA OCR only | OCR | - | 1886 / 1857 | PD | L, low value |
| Darby | ST later | missing | ebible.org/Scriptures/engDBY_vpl.zip | VPL zip | 4.3 MB | J. N. Darby, 1890 | PD | S |
| Douay-Rheims | ST later | missing | ebible.org/Scriptures/engDRA_vpl.zip | VPL zip | 5.0 MB | Challoner rev., 1899 American ed. | PD | S |
| Webster | ST later | missing | ebible.org/Scriptures/engwebster_vpl.zip | VPL zip | 4.3 MB | Noah Webster, 1833 | PD | S |
| Optional extra PD English | ST "…" | missing | eBible: eng-Brenton (4.2 MB), enggnv Geneva 1599 (4.4), eng-rv RV 1895 + Apocrypha (5.2), engtnt Tyndale NT (1.1), englee Leeser Tanakh (3.5) | VPL zip | 18.4 MB | various | PD | S each |
| Westcott-Hort Greek NT | TX3 | missing | crosswire.org/…/rawzip/WHNU.zip ; or github.com/byztxt/greektext-westcott-hort | SWORD / text | 1.0 MB | Westcott & Hort, 1881 | PD | S-M |
| Tischendorf 8th | TX3 | missing | ebible.org/Scriptures/grc-tisch_vpl.zip | VPL zip | 1.4 MB | Tischendorf, 1869-72 | PD | S |
| Scrivener's TR | TX3 | have (eBible grctr is in data/raw) | - | - | - | - | - | - |
| Swete's Septuagint | TX3 | missing | github.com/nathans/lxx-swete | text | 13 MB repo | H. B. Swete, 1887-94 | PD text, repo MIT | M |
| Peshitta | TX3 | missing | crosswire Peshitta.zip (0.3 MB, NT); github.com/ETCBC/peshitta (OT) | SWORD / Text-Fabric | 0.3 / 10.7 MB | - | **check** (ETCBC data comes from the Leiden edition) | M |
| Samaritan Pentateuch | TX3 | missing | github.com/DT-UCPH/sp | Text-Fabric | 122 MB repo | (Tal's edition) | **doubt**: no licence asserted | skip |

---

## 2. Proposed download batches (for one OK from Skylar)

Text files only (no PDFs or page images), each into its own new folder under `data/raw/` as usual. Sacred Texts books stay
on the existing rule: downloaded through Chrome, **one book a day**.

### Batch A: quick wins (clean public-domain text, small) — about 70 MB

| # | File | URL | Size |
|---|---|---|---|
| A1 | Pirkei Avot (Gorfinkle 1913) | https://gutenberg.pglaf.org/8/5/4/8547/8547.txt | 0.18 MB |
| A2 | Apostolic Fathers (ANCL vol. 1) | https://gutenberg.pglaf.org/7/7/5/7/77576/77576-0.txt | 0.92 MB |
| A3 | Pistis Sophia (Horner 1924) | https://gutenberg.pglaf.org/7/6/2/6/76266/76266-0.txt | 0.68 MB |
| A4 | Baltimore Catechism 1-3 + Kinkead | https://gutenberg.pglaf.org/1/4/5/5/14551/14551-0.txt, …/14552/14552-0.txt, …/14553/14553-0.txt, …/14554/14554-0.txt | 1.36 MB |
| A5 | Quran, Rodwell | https://gutenberg.pglaf.org/2/8/0/2800/2800.txt | 1.1 MB |
| A6 | Quran, Sale | https://gutenberg.pglaf.org/7/4/4/7440/7440.txt | 2.4 MB |
| A7 | Gulistan (Ross 1823) | https://gutenberg.pglaf.org/1/3/0/6/13060/13060-0.txt | 0.25 MB |
| A8 | Summa Theologiae I, I-II, II-II, III | https://gutenberg.pglaf.org/1/7/6/1/17611/17611-0.txt, …/1/7/8/9/17897/17897.txt, …/1/8/7/5/18755/18755-8.txt, …/1/9/9/5/19950/19950.txt | 12.8 MB |
| A9 | Darby, Douay-Rheims, Webster | https://ebible.org/Scriptures/engDBY_vpl.zip, …/engDRA_vpl.zip, …/engwebster_vpl.zip | 13.6 MB |
| A10 | Tischendorf 8th | https://ebible.org/Scriptures/grc-tisch_vpl.zip | 1.4 MB |
| A11 | Optional PD English (Brenton LXX, Geneva, RV 1895, Tyndale NT, Leeser) | https://ebible.org/Scriptures/eng-Brenton_vpl.zip, enggnv_vpl.zip, eng-rv_vpl.zip, engtnt_vpl.zip, englee_vpl.zip | 18.4 MB |
| A12 | TSK + Nave, Torrey, Easton, Smith + Westcott-Hort | https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/TSK.zip, Nave.zip, Torrey.zip, Easton.zip, Smith.zip, WHNU.zip | 7.9 MB |
| A13 | Small IA texts: Liezi (Giles), Alchemy of Happiness, Bird-Parliament, Orphic Hymns | https://archive.org/download/taoistteachingsf00liezrich/taoistteachingsf00liezrich_djvu.txt, …/alchemyofhappine00algh/alchemyofhappine00algh_djvu.txt, …/BirdParliamentEnglishFareeduddinAttaarFitzgerald/ (its _djvu.txt), …/dli.ministry.28841/ (its _djvu.txt) | 0.85 MB |
| A14 | Bundahishn + Dadestan-i Denig | https://www.avesta.org/mp/bundahis.html, https://www.avesta.org/mp/dd.htm | 0.33 MB |

### Batch B: medium (Sacred Texts via Chrome one a day, moderate OCR, SWORD commentaries, wiki pages) — about 75 MB

| # | File | URL | Size |
|---|---|---|---|
| B1 | Commentaries: Matthew Henry (full), JFB, Clarke, Barnes | https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/MHC.zip, JFB.zip, Clarke.zip, Barnes.zip | 35.3 MB |
| B2 | Summa Supplement | en.wikisource.org "Summa Theologiae/Supplement to the Third Part" (101 pages, API, 1 page / 3 s) | ~2 MB |
| B3 | Justin Martyr, Irenaeus; Tertullian's three works; Didache | en.wikisource.org "Ante-Nicene Fathers/Volume I/…", "…/Volume III/…", "…/Volume VII/…" | ~4 MB |
| B4 | Catechism of Trent (McHugh & Callan) | https://archive.org/download/catechismofcounc0000pope/catechismofcounc0000pope_djvu.txt | 1.32 MB |
| B5 | Quran, Palmer | en.wikisource.org "The Qur'an (Palmer)" (65 pages) + https://archive.org/download/thequraan09unknuoft/thequraan09unknuoft_djvu.txt + in.ernet.dli.2015.461228 | ~1.9 MB |
| B6 | Gita notes: Telang, Besant & Das | https://archive.org/download/bhagavadgtwi00tela/bhagavadgtwi00tela_djvu.txt (or sacred-texts hin/sbe08), https://archive.org/download/wg1100/ (its _djvu.txt) | 1.56 MB |
| B7 | Dhammapada (Müller, SBE 10); Raja Yoga (Vivekananda) | https://archive.org/download/thedhammapada00unknuoft/…_djvu.txt, https://archive.org/download/RajaYogaAndPatanjalisYogaAphorisms/…_djvu.txt | 1.17 MB |
| B8 | Fragments of a Faith Forgotten | https://archive.org/download/fragmentsoffaith00meaduoft/fragmentsoffaith00meaduoft_djvu.txt | 1.26 MB |
| B9 | Swete's LXX | https://github.com/nathans/lxx-swete (zip) | 13 MB |
| B10 | Records of the Past (Mesha Stele, Ramses-Hittite treaty) | https://archive.org/download/recordsofthepast04unknuoft/…_djvu.txt + the volume with the Moabite Stone | ~0.6 MB |
| B11 | Sacred Texts, one a day via Chrome (22 days): ~~Kebra Nagast (chr/kn)~~ **done Dec 6 2026** (Budge 1922, 117 chapters, 452 verses, Christianity › Teaching › Ethiopian Orthodox Tradition), ~~Pirkei Avot Taylor (jud/sjf)~~ **done Dec 7 2026** (Taylor 1897, version "taylor" of the Mishnah beside Gorfinkle: 6 chapters, 143 sayings on 108 mishnayot, Kulp numbering; next: Lotus Kern, bud/lotus), ~~Lotus Kern (bud/lotus)~~ **done Dec 8 2026** (Kern 1884, SBE 21, its own book "The Lotus Sutra (Kern, complete)" on Buddhism › Mahayana: 27 chapters, 1603 verses; next: Masnavi Whinfield, isl/masnavi), Masnavi Whinfield (isl/masnavi), Milinda (bud/sbe35, sbe36), SBE 49 (bud/sbe49), SBE 19 (bud/sbe19), Garuda Wood (hin/gpu), Mishkat (isl/mishkat), Corpus Hermeticum (gno/th2), Cave of Treasures (chr/bct), Book of the Bee (chr/bb), Kumulipo (pac/lku), Norito (shi/jr), Gulistan Rehatsek (isl/gulistan, optional), Pistis Sophia Mead (chr/ps, optional), TTC SBE 39 notes (tao/sbe39), Jataka Cowell (bud/j1, j2, j3, j4, j5, j6; batch C held the IA OCR) | https://sacred-texts.com/<path>/ | ~10 MB |

### Batch C: large or OCR-heavy — about 60-100 MB

| # | File | URL | Size |
|---|---|---|---|
| C1 | Jataka (Cowell, 6 vols) | sacred-texts.com/bud/j1/ … /j6/ (6 days) or IA `jatakaorstoriesofb01cowe`, `…02cowe`, `…03cowe`, `jatakaorstorieso04…`, `…05…`, `jatakaorstorieso06cowe` | ~6 MB |
| C2 | Devi Bhagavatam | sacred-texts.com/hin/db/ (Chrome, a few days) | ~4 MB |
| C3 | Black Yajur Veda | sacred-texts.com/hin/yv/ or IA `vedaofblackyajus01keit`, `vedaofblackyajus02keit` | ~2.8 MB |
| C4 | Satapatha Brahmana (5 vols) | sacred-texts.com/hin/sbr/ or IA `satapathabrhma01eggeuoft` + 4 more | ~6 MB |
| C5 | Book of Rites (Li Ki) | sacred-texts.com/cfu/liki/ or IA `wg927`, `wg928` | 1.9 MB |
| C6 | Pahlavi texts, remaining vols (SBE 18, 24, 37, 47) | avesta.org/mp/ pages or IA `pahlavitexts02…` … `05west` | ~4 MB |
| C7 | Puranas: Markandeya, Agni (4 vols), Matsya (2), Brahmavaivarta, Garuda (Dutt, 3) | IA `in.ernet.dli.2015.47519`; `.279469`, `.189132`, `.33602` (+ vol. 2); `.45856`, `.45858`; `brahmavaivartapu04allauoft`; `.33648`, `.189320`, `.189321` | ~11 MB |
| C8 | Woods, Yoga-System of Patanjali | https://archive.org/download/yogasystemofpata00wooduoft/…_djvu.txt | 1.34 MB |
| C9 | Gill's Exposition | sacred-texts.com/bib/cmt/gill/ (many days at one a day; or ask for a faster OK) | ~30 MB |
| C10 | Lane's Lexicon | https://github.com/laneslexicon/lexicon (after the licence check) | ~25 MB |
| C11 | BDB (openscriptures) | https://github.com/openscriptures/HebrewLexicon (after the licence check) | 9 MB |
| C12 | Legge's Analects notes | IA Chinese Classics vol. 1 (Chinese OCR poor) | ~2 MB |

### Batch D: needs an AI translation (sources only, no English download)

See section 3.

---

## 3. Items that need an AI translation (labelled "AI translation")

| Item | Row | Source text to translate from | Note |
|---|---|---|---|
| The other Puranas (Brahma, Brahmanda, Padma, Naradiya, Varaha, Vamana, Bhavishya, Kurma, Linga, Shiva, Skanda, most Upapuranas) | PU | Sanskrit: GRETIL (gretil.sub.uni-goettingen.de), licence per text | Huge (Skanda alone ~80k verses); start with the short ones |
| Bhagavata Purana | PU | Burnouf's French (IA, PD) or Sanskrit (GRETIL) | Sanyal's 1929-39 English: copyright doubt, skip |
| Tafsir al-Jalalayn | AT, QR | Arabic: Tanzil `ar.jalalayn` (1.9 MB; "non-commercial only") or another PD-text source | The English by Feras Hamza (altafsir.com) is copyrighted |
| Jain Agamas (~41 of 45) | AT | Prakrit: GRETIL / jainqq | Two more PD English Agamas exist and could be added as human translations first: Hoernle's Uvasagadasao (1888-90, IA `hoernle-the-uvasagadasao-v.-2-1888`) and Barnett's Antagada-dasao (1907, IA `antagadadasaoanu00royauoft`, 0.39 MB) |
| Dasam Granth | AT | Gurmukhi: BaniDB / SikhiToTheMax database (licence to check) | Macauliffe's The Sikh Religion vol. 5 (1909, IA) has PD English selections |
| Zohar (more) | AT | Aramaic: Sefaria (Vilna text, PD) | Sperling & Simon (Soncino 1931-34): copyright doubt |
| Mishneh Torah | AT | Hebrew: Sefaria (PD) | Hyamson's 1937 English (Book of Knowledge, IA `mishnehtorah0000mose`): renewal check first |
| Huainanzi; Liezi (rest) | AT | Classical Chinese: zh.wikisource (PD) | Giles 1912 covers about a quarter of Liezi |
| ET batch 2: 1-3 Meqabyan, Galilee discourse, Ethiopic Clement, missing Sinodos parts, Josippon | ET | Ge'ez editions (to find); Guerrier's French (Patrologia Orientalis 9, 1913) for the Galilee discourse; Grébaut's French (ROC 1911-27) for Clement; Hebrew Sefer Yosippon | |
| Nag Hammadi codices | EC | Coptic transcriptions with an open licence | Modern English is copyrighted |
| Pyramid Texts | GL2 | Sethe's edition (1908-22, PD) if Mercer 1952 turns out renewed | |
| Gap-fill (Deuterocanon etc. in RVR, Segond, Luther, Diodati, Synodal) | AX | Greek LXX already on disk | No download |

---

## 4. Licence doubts (skip until checked)

- **Yusuf Ali** (1934-38, Lahore): Gutenberg hosts it (#16955), but a 1934 foreign work restored under the URAA would stay
  protected in the US until 2030. Tanzil's copy is "non-commercial only". Ask before adding.
- **Pyramid Texts, Mercer 1952**: PD only if the copyright was not renewed (1980). The Stanford renewal database blocks
  scripts; check by hand.
- **Bhagavata, Sanyal (1929-39)**; **Hyamson's Mishneh Torah (1937)**; **Soncino Zohar (1931-34)**: post-1930, check first.
- **Tanzil translations / Jalalayn**: "non-commercial only; otherwise permission". The site is non-commercial, but the
  repo is AGPL and public; prefer Gutenberg copies where they exist.
- **CCEL** editions (ANF, Summa): its terms ask permission to republish its editions (the Matthew Henry request is still
  pending). Use Gutenberg and Wikisource instead (done above).
- **Lane's Lexicon digital edition, BDB repo, Quranic Arabic Corpus (GPL, "no changes")**, **ETCBC Peshitta**,
  **Samaritan Pentateuch (DT-UCPH)**, **GRETIL texts**: data licences to read before use.
- **Attar, Nott 1954 / Sacred Texts' Conference of the Birds**: not PD; use FitzGerald's Bird-Parliament only.
- **Sacred Texts**: their terms allow PD files to be copied, robots one text a day; keep the Chrome, one-a-day rule.

---

## 5. Disk space

Batches A + B + C as text: roughly **200-250 MB** in total (A ~70 MB, B ~75 MB, C ~60-100 MB). C: has ~195 GB free, so
space is not a concern. Downloading IA PDFs or page images instead of `_djvu.txt` would be 50-100x larger; not needed.

---

## 6. Library Across (paused; for later, not Verses Across)

- LibriVox new books the Library lacks: Uncle Tom's Cabin (Gutenberg #203), Bleak House (#1023), King Solomon's Mines (#2166).
- LT1 Standard Ebooks (CC0) replacements for the Gutenberg files where a book exists there (~1,000 books).
- LT2 original languages: Les Misérables (French), War and Peace and Crime and Punishment (Russian), Faust (German),
  Iliad/Odyssey (Greek), Aeneid/Metamorphoses (Latin), Chekhov and Tolstoy stories.
- LD4 more Gutenberg collections (poetry, drama, mythology, history, philosophy, travel).
- The pop-culture deep-dive books are already on the Library (Ben-Hur, Pilgrim's Progress, Paradise Lost, Karamazov,
  Les Misérables, Moby-Dick, Frankenstein, A Christmas Carol); East of Eden and Narnia are still in copyright.

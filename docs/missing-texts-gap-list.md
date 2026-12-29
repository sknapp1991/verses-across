# Missing texts: gap list for the roadmap (Verses Across)

Research only, Dec 22 2026. Nothing was downloaded or imported. This list covers the world's sacred and ancient texts and
the traditions the site does **not** hold yet, so they can be put on the roadmap (GL / GL2 / PU / EC / CT / ET / AT / QR /
CM / TD). Works already on the site (`data/catalog.json`, 158 works, 218 versions) are not listed again. Items already
downloaded and **held**, or in progress, are listed in section 2 with the reason. Library Across (`lit-*`) already holds
some religious classics (Divine Comedy, Paradise Lost, Pilgrim's Progress, Gibran's Prophet, the Táin, Volsunga Saga,
Beowulf, Arabian Nights, The Woman's Bible), so they are not counted as gaps.

**How to read the source column.** "seen" means I found the item myself today: `IA <id>` = an Internet Archive search
hit (title and year checked, not the OCR quality); `PG #n` = in the local Gutenberg catalog
(`data/raw/gutenberg-catalog/pg_catalog.csv`, Nov 7 copy); `Sefaria (seen)` = Sefaria's API listed that version and the
licence shown. Everything else is from my own knowledge and is marked **unverified**: the edition exists as far as I know,
but I did not open it today. Sacred Texts pages were **not** fetched (the standing rule is Chrome, one book a day).

**Licence rule used:** US public domain = published before 1931 (1930 works entered the US public domain on Jan 1 2026).
For 1931-1963 US books: PD only if the copyright was not renewed. Foreign books from 1931 on: usually restored by the
URAA (1996), so treat them as protected for 95 years from publication unless they were published in the US at the same
time. The site already uses some non-commercial licences (the Davidson Talmud is CC BY-NC; the Bahá'í texts are under
the Bahá'í Reference Library terms), so CC BY-NC sources are marked as usable "by precedent", but they are still the
owner's call.

**Priority:** H = a major text of a living tradition, a widely requested text, or a whole tradition we lack; M = important
but secondary or partly covered already; L = niche, scholarly, or a big effort for little gain.

**Size:** rough English words (k = thousand) or printed pages.

---

## 1. Top 25 next (in suggested order)

Chosen for: weight in a living tradition, how thin our shelf for that tradition is today, and how clean the source is
(a clean digital text beats an OCR clean-up).

| # | What | Why now |
|---|---|---|
| 1 | **Midrash Rabbah** (all ten books), Sefaria's 2022 English (CC BY) | The core of rabbinic Bible commentary, and a clean digital text with an open licence. Our Judaism shelf has the Tanakh, Mishnah, Bavli and Legends, but no midrash at all. |
| 2 | **Jerusalem Talmud** (Guggenheimer, Sefaria, CC BY; Hebrew/Aramaic also CC BY) | Completes the Talmud pair. Clean, openly licensed, whole. |
| 3 | **Mishneh Torah** (Maimonides): Touger on Sefaria (CC BY-NC, complete) or Glazer 1927 / Hyamson (PD per Sefaria, partial) | The great code of Jewish law, already on the AT list as an AI job. It doesn't need one: human translations are on Sefaria. |
| 4 | **The Siddur** (Singer's Authorised Daily Prayer Book, 1890/1912, PD; or Metsudah linear on Sefaria, CC BY) | Jewish daily prayer, read by more people every day than any other Jewish book. We have no liturgy for any tradition. |
| 5 | **Zohar**: Mathers' *Kabbalah Unveiled* (1887, PD, the Zohar's three core "Idra" books) now; the Soncino Zohar (1931-34) after a licence check (Sefaria marks it PD) | The central book of Kabbalah. Our Kabbalah shelf has only Sefer Yetzirah. |
| 6 | **Old Testament Pseudepigrapha** from Charles, *APOT* vol. 2 (1913, PD): Testaments of the Twelve Patriarchs, 2 and 3 Baruch, Psalms of Solomon, Life of Adam and Eve, Letter of Aristeas, Assumption of Moses, Martyrdom of Isaiah, Sibylline Oracles, Ahikar, the Zadokite (Damascus) Document | Widely asked for, and the natural shelf beside 1-3 Enoch and Jubilees. One scan holds about 12 books. |
| 7 | **New Testament Apocrypha**, M. R. James 1924 (PD): infancy gospels (James, Thomas), Gospel of Peter and of Nicodemus, apocryphal Acts (Paul and Thecla, Thomas, John, Peter), Apocalypses of Peter and Paul | Very often requested. We already use this exact book for the Epistle of the Apostles. |
| 8 | **Church Fathers after Nicaea** (NPNF, 1886-1900, PD, through Wikisource and Gutenberg): Augustine's *City of God*, Athanasius' *On the Incarnation*, Eusebius' *Church History*, Chrysostom's homilies, and the *Seven Ecumenical Councils* (creeds and canons) | Our Early Church shelf stops in about 200 AD. The creeds and councils also feed TX phase 4 (the canon). |
| 9 | **Christian mystics**: Julian of Norwich (PG #52958), Brother Lawrence (PG #5657), Teresa's *Interior Castle* (1921), John of the Cross' *Dark Night* (1905/1908), Eckhart (Evans, 1924), *Theologia Germanica* (Winkworth) | A small, loved shelf. All PD and short. The Cloud of Unknowing is already there to anchor it. |
| 10 | **Protestant confessions and prayer**: Book of Concord (Triglotta 1921), Westminster Confession and Catechisms (1646), Heidelberg Catechism, Calvin's *Institutes* (Beveridge 1845), Book of Common Prayer (1662 / US 1928) | We have Catholic theology (Summa, Baltimore, Trent soon) but nothing Protestant. Balance matters on a neutral site. |
| 11 | **Mandukya Upanishad + Hume's *Thirteen Principal Upanishads*** (1921, PD) | The Mandukya is a principal Upanishad missing from our twelve. Hume also gives a second complete English. Quick job. |
| 12 | **Tulsidas, *Ramcharitmanas*** (Growse 1877-83, PD) | The most-read Hindu scripture across North India. We hold only Valmiki's Ramayana. |
| 13 | **Tamil scripture: *Tirukkural*** (Pope 1886, PD) **and *Tiruvacagam*** (Pope 1900, PD) | South India has no shelf at all. The Kural is read across faiths. |
| 14 | **Vedanta: Shankara** (*Brahma Sutras with Shankara's commentary*, Thibaut SBE 34/38, 1890-96, PD; *Vivekachudamani*, Madhavananda 1921, PD) | The best-known Hindu philosophy. We hold none of the Vedanta sutra literature. |
| 15 | **Mahayana core**: SBE 49 (Heart Sutra, the three Pure Land sutras, Buddhacarita), the **Platform Sutra** (Wong Mou-lam 1930, PD since Jan 2026), *Awakening of Faith* (Suzuki 1900) | East Asian Buddhism is barely on the site (Lotus, Diamond). Zen and Pure Land, the two largest schools, have nothing. |
| 16 | ***Tibetan Book of the Dead*** (Evans-Wentz 1927, PD since 2023) and ***Milarepa*** (1928, PD since 2024) | Tibetan Buddhism isn't on the site at all. Both are famous, and both have Wikisource transcription projects. |
| 17 | **Jain *Tattvartha Sutra*** (J. L. Jaini 1920, PD) | The one text all Jain sects accept. Our Jain shelf has only four Svetambara Agamas. |
| 18 | **Bahá'í**: *Kitáb-i-Íqán*, *Seven Valleys and Four Valleys* (PG / IA 1906), *Gleanings*, *Some Answered Questions* | Same Bahá'í Reference Library terms as the Hidden Words and Aqdas already live. The Íqán is the main doctrinal book. |
| 19 | **First Shia texts**: *Nahj al-Balagha* and *al-Sahifa al-Sajjadiyya* (AI translations from the PD Arabic) | Shia Islam is about 10-15% of Muslims, and our Islam shelf has no Shia text (the Shia tafsir is "coming soon"). |
| 20 | **Rumi's Masnavi, all six books**: Nicholson (Books I-II 1926 and III-IV 1930 are PD; V-VI 1934 needs a check), or Whinfield 1898 (abridged, already queued) | We show Book I only. Nicholson is the standard complete English. |
| 21 | **Corpus Hermeticum** (Mead 1906, PD; already on GL2) | Founding text of Western esotericism, short, often asked for. |
| 22 | **Pyramid Texts** (Mercer 1952) | The renewal doubt in docs/texts-to-add.md looks resolved. Sacred Texts, HathiTrust (full view) and netjeru.org's renewal search all say it was not renewed. The oldest religious texts in the world. |
| 23 | **Sumerian literature** (ETCSL, about 394 compositions, CC BY-NC-SA 3.0 per the Oxford Text Archive) | Would open a Sumer shelf (Inanna's Descent, Enki and Ninhursag, the Lament for Ur) with an open, scholarly English. Share-alike is required. |
| 24 | **Avesta, the rest**: the Khorda Avesta prayers (Nyayesh, Gah, Sirozah, Afrinagan, in Darmesteter SBE 23), the Vispered (Mills SBE 31) and *Arda Viraf* (Haug & West 1872) | Completes Zoroastrian daily prayer. Arda Viraf is their Divine Comedy. |
| 25 | **Taoist tractates and the Li Ki**: Legge SBE 40's *Kan-ying P'ien*, *Qingjing Jing* and *Yinfu Jing*; Legge's *Li Ki* (held, Sacred Texts queue) | The most-printed Taoist morality book in China, plus the Classic of Rites to finish the Five Classics. |

Just behind these: the **Dasam Granth** and **Bhai Gurdas** (Sikh; AI, source licence to check), **Mandaean Ginza**
(AI from Lidzbarski's 1925 German), **Kumulipo** (both Liliʻuokalani 1897 and Beckwith 1951 look PD), **Philo**
(Yonge 1854), **Yoga Vasistha** (Mitra, on Gutenberg), **Mahavamsa** (Geiger 1912), **Xunzi** (Dubs 1928) and **Mozi**
(Mei 1929), the **Iroquois Code of Handsome Lake** (Parker 1913), the **Holy Piby** (1924), and the **Book of Mormon**
(if the owner says yes, see section 5).

---

## 2. Held, in progress, or blocked (already tried)

| Text | Status | Why held / what's next |
|---|---|---|
| Jataka, Cowell ed., 6 vols (1895-1907) | held (batch C) | IA OCR too rough (footnotes as verses, scrambled dialogue). Next: Sacred Texts bud/j1-j6 via the Chrome queue. |
| Satapatha Brahmana (Eggeling, SBE 12/26/41/43/44) | held (C4) | Transliterated Sanskrit garbled in nearly every paragraph. Sacred Texts has a clean transcription (Chrome queue). |
| Black Yajur Veda, Taittiriya Samhita (Keith 1914) | held (C3) | Sanskrit names garbled, side notes merged. Sacred Texts transcription (Chrome queue). |
| Li Ki / Book of Rites (Legge, SBE 27-28) | held (C5) | Romanised Chinese garbled. Sacred Texts transcription (Chrome queue). |
| Swete's Septuagint (First1KGreek) | held (B9) | Uncorrected OCR (~450 bad verses), Ecclesiastes missing, CC BY-SA. |
| Fragments of a Faith Forgotten (Mead 1900) | held (B8) | Side-headings merged into text, Greek garbled. |
| Orphic Hymns (Taylor 1792) | held, in `data/texts/orphic-hymns`, not in the catalog | 54 of 79 hymns are OCR junk (long s read as f). Sacred Texts cla/hoo (Chrome) is the fix. |
| Palmer's Qur'an (SBE 6/9, 1880) | not imported (B5) | Suras 1-16 only on Wikisource as unnumbered paragraphs, so it needs a verse alignment. |
| Markandeya Purana (Pargiter 1904) | held, untracked in `data/texts` | Line ends cut off in the DLI scan. A better copy is noted (`dli.bengal.10689.924`). The audit found OCR slips. |
| Agni Purana (Dutt 1903-04) | held (C7) | OCR errors, cropped lines, vol. 2 not found. |
| Matsya Purana (SBH 17, 1916-17) | held (C7) | OCR. `india.history.resource.118363` (part 2) looks cleaner. |
| Garuda Purana (Dutt 1908) | in progress (`data/texts/garuda-purana/dutt-gp`, 248 files, not in the catalog) | Garbled or missing chapter headings (40, 81, 92). Wood & Subrahmanyam's 1911 Preta Kalpa is in the Chrome queue. |
| Brahmavaivarta Purana (Sen 1920-22) | held (C7) | Text layer is Devanagari-engine OCR, unreadable. |
| Devi Bhagavatam (Vijnanananda 1921-22) | queued | Sacred Texts only (Chrome, several days). |
| Bhagavata Purana | blocked | Sanyal (1929-39) copyright doubt. Burnouf's French (PD) as an AI base. |
| Pahlavi texts: Menog-i Khrad, Shkand-gumanig Vizar, Denkard 5/7/8/9, Shayast ne-Shayast, Bahman Yasht (West, SBE 5/18/24/37/47) | held (C6) | IA OCR misreads West's italics. The avesta.org e-texts of these carry no licence. |
| Bundahishn (West, SBE 5) | in progress (`data/texts/bundahishn/west-bd`, not in the catalog) | Being re-sourced from a scan instead of the unlicensed e-text. |
| Telang's Gita (SBE 8) and Besant & Das (1905) | held (B6) | Telang's proper names garbled; Besant & Das verse numbers unreadable. |
| Müller's Dhammapada (SBE 10) | held (B7) | OCR loses verse numbers and page order. A clean text-only copy is PG #2017, notes excluded. |
| Catechism of Trent | in progress (`data/texts/trent-catechism`, not in the catalog) | The only scan is the 1934 revised edition, so a renewal check is needed. |
| Brihat Jataka, Brihat Samhita | held | Proofreading (Jyotisha batch). |
| Diodorus, Booth 1814 (Library Across) | held | About 40% junk OCR. |
| Huainanzi | in progress (AI translation, `data/texts/huainanzi`) | AT row, Skylar's go Dec 22. |
| Ethiopic Clement books 4-7 | not available | Grébaut's French stops in book 3. |
| Yusuf Ali's Qur'an (1934-38) | blocked | URAA doubt (protected in the US until 2030 if restored). Tanzil's copy is non-commercial. |
| Tafsir (Jalalayn, Ibn Kathir, al-Mizan, al-Qummi, al-Qushayri, al-Tustari, al-Kashani, al-Sa'di, Wahiduddin Khan) | "coming soon" placeholders | No open English. Aal al-Bayt asked Nov 6, no reply. Jalalayn is on the AT list as an AI job (Tanzil Arabic is "non-commercial only"). |
| Nag Hammadi codices | blocked | Modern English is copyrighted. Route: Coptic Scriptorium transcriptions (reported CC BY 4.0 by projects reusing them; not confirmed on its own site) plus a labelled AI translation. |
| Gill's Exposition | queued | Sacred Texts only, many pages. |
| Masnavi II-VI (Whinfield 1898) | queued | Sacred Texts isl/masnavi (Chrome). Nicholson is the better option (see top 25). |

---

## 3. The gap list, by tradition

### 3.1 Judaism

| Text | Best PD / open English | Source (verified?) | Copyright note | Size | Original language source | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Midrash Rabbah (Genesis to Deuteronomy + 5 Megillot) | "The Sefaria Midrash Rabbah, 2022" | Sefaria (seen: Bereshit, Shemot, Eikhah, Shir HaShirim) | CC BY | ~1.5M words | Hebrew/Aramaic on Sefaria (Wikisource CC BY-SA; Daat PD) | H | Soncino 1939 (Freedman & Simon) is in copyright. Wünsche's German (1880-85, PD, on Sefaria) suits a German column. |
| Jerusalem Talmud (Yerushalmi) | Heinrich Guggenheimer (de Gruyter), on Sefaria | Sefaria (seen) | CC BY (both Hebrew and English) | ~3M words with commentary | Guggenheimer Hebrew CC BY | H | French by Schwab 1878-90 (PD, on Sefaria) for a French column. |
| Mishneh Torah (Maimonides) | Touger (Moznaim) complete; Glazer 1927 and Hyamson 1937-49 partial | Sefaria (seen) | Touger CC BY-NC; Glazer and Hyamson marked PD by Sefaria (Hyamson's US status not checked) | ~1.5M words | Hebrew: Wikisource CC BY-SA; Torat Emet CC BY-NC | H | Replaces the AT plan to AI-translate it. |
| Siddur (daily, Sabbath and festival prayers) | S. Singer, Authorised Daily Prayer Book (1890; 9th ed. 1912) | IA `AuthorisedDailyPrayerBook9thEdition1912`, `authoriseddailyp00sing` (seen) | PD | ~150k | Hebrew in the same book (PD) | H | Metsudah linear siddur on Sefaria is CC BY (seen). Liturgy needs a different reader shape (no chapters), so a design call is needed. |
| Passover Haggadah | Many PD English versions (1787, 1837, 1840, 1862, 1879, 1897, 1901) | Sefaria (seen) | PD | ~10k | Hebrew PD | M | Short, seasonal, good for a Passover plan. |
| Zohar | Sperling & Simon (Soncino 1931-34); Mathers, *Kabbalah Unveiled* 1887 (Sifra Dtzeniouta, Idra Rabba, Idra Zuta) | Sefaria (seen, "The Zohar; London, Soncino Press, 1933", marked PD); IA `b24884443` (Mathers 1887, seen) | Mathers PD. Soncino: UK, 1931-34, URAA restoration likely, so PD in the US 2027-2030 unless Sefaria knows otherwise. **Check before use.** | Soncino ~1M; Mathers ~120k | Aramaic on Sefaria (Vilna, PD) | H | Mathers now; Soncino after the check. The rest by AI (already on the AT list). |
| Tikkunei Zohar | David Solomon 2024 | Sefaria (seen) | CC BY-NC | ~300k | Aramaic PD | L | |
| Sefer ha-Bahir | none human, PD in English | Sefaria (seen: Community translation CC0, partial) | Scholem's German 1923 is PD | ~15k | Hebrew: Torat Emet PD, Wikisource CC BY-SA | M | Short. AI from the Hebrew, or the CC0 community text if complete. |
| Tanya (Chabad) | Kehot English | Sefaria (seen) | CC BY-NC | ~150k | Hebrew Kehot CC BY-NC | M | Central Hasidic text. |
| Likutei Moharan (Breslov) | Mykoff (Breslov Research Inst.) | Sefaria (seen) | CC BY-NC | ~600k | Hebrew CC BY-SA | L | |
| Pirkei de-Rabbi Eliezer | Gerald Friedlander, 1916 | Sefaria (seen) | PD | ~120k | Hebrew PD (Sefaria) | M | Creation-to-Exodus midrash, much loved. |
| Avot de-Rabbi Natan | A. Cohen (Soncino Minor Tractates); David Kasher 2019 | Sefaria (seen) | both CC BY | ~60k | Hebrew Schechter 1887, PD | M | Natural companion to Pirkei Avot. |
| Minor tractates of the Talmud (Soferim, Semachot, Kallah, Derekh Eretz...) | A. Cohen, Soncino | Sefaria (seen for ARN; others unverified) | CC BY on Sefaria | ~150k | Vilna PD | L | |
| Mekhilta, Sifra, Sifrei (halakhic midrash) | Rabbi Shraga Silverstein | Sefaria (seen) | CC BY | ~600k | Hebrew PD / CC BY-NC | M | Sifrei Devarim also Jaffee 2015 (CC BY-NC). |
| Midrash Tanhuma | Samuel A. Berman | Sefaria (seen) | CC BY | ~250k | Hebrew PD | M | |
| Ein Yaakov (Aggadah of the Talmud) | S. H. Glick, 1916 | Sefaria (seen) | PD | ~400k | Hebrew PD | M | All the stories of the Talmud in one place, a good reader. |
| Midrash Tehillim, Pesikta, Seder Olam | Sefaria community / Feuer anthology (partial) | Sefaria (seen) | CC0 / CC BY, partial | varies | Hebrew PD | L | Mostly partial: AI for the gaps. |
| Shulchan Arukh | partial only (Wikisource / community, CC BY-SA / CC0) | Sefaria (seen) | | huge | Hebrew PD (Lemberg 1893) | M | |
| Kitzur Shulchan Arukh | Metsudah (Davis 1996); Hyman Goldin, *Code of Jewish Law* 1927 | Sefaria (seen, Metsudah CC BY); Goldin unverified | CC BY / PD (1927) | ~250k | Hebrew PD | M | The everyday law handbook. |
| Sefer HaChinukh (the 613 commandments) | Francis Nataf 2018 | Sefaria (seen) | CC0 | ~400k | Hebrew PD | M | CC0, easy. |
| Duties of the Heart (Bahya) | Hyamson 1925 (PD); Sebag (CC BY) | Sefaria (seen) | PD / CC BY | ~150k | Hebrew PD | M | Jewish ethics classic. |
| Mesillat Yesharim (Luzzatto) | Yosef Sebag | Sefaria (seen) | CC BY | ~50k | Hebrew PD | M | |
| Orchot Tzaddikim | Seymour Cohen (Ktav 1982) | Sefaria (seen) | CC BY | ~80k | Hebrew PD | L | |
| Targum Onkelos and Pseudo-Jonathan (Pentateuch) | J. W. Etheridge, 1862-65 | Sefaria (seen); IA `cu31924074296975`, `targumsofonkelos00okel` (seen) | PD | ~400k | Aramaic PD | M | Also useful to TX. Targum to the Prophets: Stenning 1949 (Isaiah) not checked. |
| Philo of Alexandria | C. D. Yonge, 1854-55 | IA `worksphilojudaeu01philuoft`, `TheWorksOfPhiloJudaeusVolII` (seen) | PD | ~800k | Greek: Perseus / First1KGreek (CC BY-SA) | M | A key bridge between Judaism and Greek thought. |
| Dead Sea Scrolls | none PD | - | All modern translations (Vermes, Wise-Abegg-Cook, García Martínez) and most transcriptions are copyrighted | - | Leon Levy DSS Digital Library images (terms restrict reuse) | M | Only the Damascus Document is free (Schechter's 1910 Cairo copy, PD: IA `SchechterFragmentsOfAZadokiteWork1910`, seen; and in Charles APOT). An AI translation needs an openly licensed transcription, and none was found. Owner's call. |
| Elephantine papyri | A. Cowley, 1923 | IA `aramaicpapyrioff00ahikuoft` (seen) | PD | ~60k | Aramaic in the same book | L | Letters of the Jewish temple in Egypt, plus the oldest Ahikar. |
| Book of Jasher (the 1840 Noah/Gould "Sefer haYashar") | M. M. Noah, 1840 | unverified (IA and Sacred Texts have it) | PD | ~150k | Hebrew 1625 PD | M | Often asked for. A medieval midrash, not the lost book named in Joshua 10:13, so label it. |
| Josippon | none full PD | - | | ~100k | Hebrew PD | L | Already on ET "still to do (maybe)". AI. |
| Karaite texts (Anan, Benjamin Nahawendi) | none PD | - | | | | L | |

### 3.2 Christianity

| Text | Best PD English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| OT Pseudepigrapha bundle (see top 25 #6) | R. H. Charles ed., *APOT* vol. 2, 1913 | IA `apocryphapseudep02charuoft` (seen) | PD | ~400k (vol. 2) | Greek/Ethiopic/Syriac in various PD editions | H | Already have from it: Jubilees, 1 Enoch, 4 Ezra, 4 Macc., Pirke Aboth. Import the rest book by book. |
| Odes of Solomon | J. Rendel Harris (1909/1911; with Mingana 1916-20) | IA `TheOdesAndPsalmsOfSolomon` (1911), `odespsalmsofsolo02harruoft` (1916) (seen) | PD | ~25k | Syriac in the same book | M | Earliest Christian hymnbook. |
| Apocalypse of Abraham | G. H. Box, 1918 | IA `apocalypseofabrabgh00boxg` (seen) | PD | ~15k | Slavonic | M | Box's SPCK series also has the Testament of Abraham (1927), Joseph and Aseneth (Brooks 1918) and others (unverified). |
| Testament of Job | Kohler, 1897 | unverified | PD | ~12k | Greek | L | |
| Book of Adam and Eve (Ethiopic Conflict of Adam and Eve) | S. C. Malan 1882; Platt 1926 (PG #398, seen) | PG #398 (seen) | PD | ~60k | Ge'ez | M | Popular; fits the Ethiopian shelf. |
| NT Apocrypha bundle (top 25 #7) | M. R. James, 1924 | IA `JAMESApocryphalNewTestament1924` (seen) | PD (US) | ~250k | various | H | Also Walker, ANF vol. 8 (1886) for the Arabic Infancy Gospel and the Acts of Philip. |
| Book of the Bee, Cave of Treasures | Budge 1886 / 1927 | already listed in docs/texts-to-add.md | PD | ~60k each | Syriac | M | GL2 queue. |
| Coptic apocrypha and martyrdoms | Budge 1913, 1914 | IA `copticapocryphai00budguoft` (seen) | PD | ~150k | Coptic in the same book | L | |
| Armenian apocrypha | Issaverdens 1901-07 | unverified | PD | ~150k | Armenian | L | |
| Ante-Nicene Fathers, the rest (Clement of Alexandria, Origen, Hippolytus, Cyprian, Lactantius, Methodius; ANF 8 apocrypha) | ANF 1885-96 | Wikisource "Ante-Nicene Fathers/Volume II-X" (unverified page by page) | PD; CCEL's edition asks permission, so use Wikisource | ~6M total | Greek/Latin PD | M | Origen's *On First Principles* and Clement's *Exhortation* first. |
| Nicene and Post-Nicene Fathers (top 25 #8) | Schaff & Wace, NPNF series 1-2, 1886-1900 | Wikisource NPNF pages (unverified); PG #45304-45305 City of God (Dods), seen | PD | 28 vols, ~15M | Greek/Latin PD | H | Start with City of God, On the Incarnation, Eusebius, the Seven Councils (NPNF2-14), Basil *On the Holy Spirit*, Gregory of Nyssa, Jerome's letters, Ephrem's hymns (NPNF2-13). |
| Desert Fathers | Budge, *The Paradise or Garden of the Holy Fathers*, 1907 | IA `theparadiseorgar01unkwuoft`, `ParadiseOfTheHolyFathersV2` (seen) | PD | ~400k | Syriac | M | Helen Waddell (1936) is probably restored or renewed, so not used. |
| Pseudo-Dionysius | John Parker, 1897-99 | IA `theworksofdionys00dionuoft` (seen) | PD | ~120k | Greek PD | M | |
| Boethius, *Consolation of Philosophy* | H. R. James 1897 | PG #14328 (seen) | PD | ~45k | Latin PD | M | Possibly Library Across instead. |
| Augustine, other works (On Christian Doctrine, Enchiridion, On the Trinity) | NPNF 1st series | Wikisource (unverified) | PD | ~400k | Latin PD | M | |
| Julian of Norwich, *Revelations of Divine Love* | Grace Warrack, 1901 | PG #52958 (seen) | PD | ~60k | Middle English | H | |
| Brother Lawrence, *Practice of the Presence of God* | 1895 tr. | PG #5657, #13871 (seen) | PD | ~10k | French PD | H | Short and very popular. |
| Teresa of Ávila: *Interior Castle*, *Life*, *Way of Perfection* | Benedictines of Stanbrook (1906/1921, 1911); Lewis 1870 (*Life*) | IA `interiorcastleor00tere` (1921, seen); PG #8120 (*Life*, seen) | PD | ~350k | Spanish PD | H | |
| John of the Cross: *Dark Night*, *Ascent*, *Spiritual Canticle*, *Living Flame* | David Lewis (1864; rev. 1906-12), Zimmerman | IA `darknightofsoul00johnuoft` (1905), `darknightofsoul00sain` (1908) (seen) | PD (Peers 1934 is not) | ~250k | Spanish PD | H | |
| Meister Eckhart, sermons and treatises | C. de B. Evans (Pfeiffer), vol. 1 1924 | IA `in.ernet.dli.2015.31707` (seen) | PD | ~200k | Middle High German PD | H | Vol. 2 (1931) is restored until 2027. |
| *Theologia Germanica* | Susanna Winkworth, 1854 | IA `theologiagerman00winkgoog` (seen) | PD | ~40k | German PD | M | |
| Ruusbroec, *Adornment of the Spiritual Marriage* | Wynschenk, 1916 | IA `adornmentofspiri00janv` (seen) | PD | ~80k | Dutch PD | M | |
| Catherine of Siena, *Dialogue* | Algar Thorold, 1896 | IA `seraphicvirginca00cathuoft` (seen) | PD | ~150k | Italian PD | M | |
| *Little Flowers of St Francis* | T. W. Arnold, 1898 / 1907-08 | IA `littleflowersofs00arnouoft` (seen) | PD | ~70k | Italian PD | M | |
| Ignatius, *Spiritual Exercises* | Elder Mullan, 1914 | IA `spiritualexercis00ignauoft` (seen) | PD | ~40k | Spanish PD | M | |
| Francis de Sales, *Introduction to the Devout Life* | 1885 tr. | unverified | PD | ~100k | French PD | M | |
| *The Way of a Pilgrim* (Russian Orthodox) | R. M. French, Sept. 1930 | CCEL / web search (seen: title page "First Impression September 1930") | PD in the US since Jan 2026 (1930). The 1954 sequel is not PD. | ~45k | Russian 1884 PD | H | The Jesus Prayer classic. Note CCEL's republishing terms: take it from a scan. |
| Philokalia | none PD in English | - | Kadloubovsky & Palmer 1951 and Palmer-Sherrard-Ware 1979+ in copyright | huge | Greek 1782 PD | M | AI from the Greek, selections. Owner's call on scale. |
| Ladder of Divine Ascent (John Climacus) | none PD English found | - | Moore 1959 in copyright | ~90k | Greek PD | M | AI from the Greek. |
| Divine Liturgy of St John Chrysostom | several 1890s-1920s English versions (Hapgood 1906 service book) | unverified | PD | ~30k (Hapgood is ~600 pp of services) | Greek PD | M | The liturgy design question again (like the Siddur). |
| Book of Concord | Bente & Dau, *Concordia Triglotta*, 1921 | IA `concordiatriglot0000vari` (seen); PG #1722 Large Catechism, #273 Smalcald, #275 Augsburg (seen) | PD | ~400k | German/Latin PD | H | Lutheran confessions. |
| Westminster Confession, Larger and Shorter Catechisms | original English, 1646-47 | unverified (many PD copies) | PD | ~40k | - | H | Presbyterian and Reformed. |
| Heidelberg Catechism, Belgic Confession, Canons of Dort | 19th-c. English | unverified | PD | ~40k | German/Latin/Dutch PD | M | |
| Calvin, *Institutes* | Henry Beveridge, 1845 | IA `instituteschrist01calvuoft` (seen) | PD | ~600k | Latin PD | H | |
| Thirty-nine Articles, Book of Common Prayer (1662; US 1928) | original English | unverified (PG #29622 is the Scottish BCP, seen) | PD | ~200k | - | H | Anglican. |
| Luther's other writings (Freedom of a Christian, 95 Theses, Galatians) | various | PG #1911, #274, #1549 (seen) | PD | ~200k | German/Latin PD | M | |
| Anabaptist: Schleitheim Confession, Dordrecht Confession (1632) | 17th-19th c. English | unverified | PD | ~10k | German/Dutch | L | |
| Wesley's Standard Sermons; Jonathan Edwards | originals | unverified | PD | ~300k | - | L | |
| George Fox's *Journal* (Quaker) | original | unverified | PD | ~250k | - | L | |
| Syriac New Testament (Peshitta) in English | James Murdock, 1851; Etheridge 1846-49 | IA `newtestamentorbo00murd` (seen) | PD | ~180k | Syriac: CrossWire Peshitta (licence to check) | M | A Bible version (TX). Lamsa 1933 is in copyright. |
| Coptic New Testament (Bohairic and Sahidic) | George Horner, 1898-1924, with English | IA `copticversionofn01horn` (1898), `copticversionofn02hornuoft` (1911) (seen) | PD | ~180k each | Coptic in the same books | L | TX witness texts. |
| Ethiopian: *Book of the Saints* (Synaxarium) | Budge, 1928 | IA `bookofsaintsofet0001unse` (seen) | PD in the US since 2024 | ~600k, 4 vols | Ge'ez | M | Daily saints' readings of the Ethiopian church. Fits ET. |
| Ethiopian: Lady Meux MSS (Miracles of Mary, Life of Hanna), *Life of Takla Haymanot* | Budge 1898-1906 | unverified | PD | ~150k | Ge'ez | L | |
| Nag Hammadi (Gospel of Truth, Philip, Apocryphon of John, Thunder...) | none PD | see section 2 | Robinson / Meyer / Brill in copyright | ~150k | Coptic Scriptorium (CC BY 4.0, reported) | H | AI route. Mattison's public-domain Gospel of Thomas is already live; he has released other texts PD (unverified which). |
| Bruce and Askew codices beyond Pistis Sophia (Books of Jeu) | Schmidt (German 1892/1905, PD); Baynes 1933 English | unverified | Baynes 1933 (UK) probably restored | ~50k | Coptic | L | |
| Gospel of Mary (Berlin Codex) | none PD | - | | ~3k | Coptic (Till 1955) | M | AI from an openly licensed transcription if found. |
| Gospel of Barnabas (medieval) | Lonsdale & Laura Ragg, 1907 | unverified | PD | ~90k | Italian | L | Label it (a 14th-16th c. work). |

### 3.3 Islam

| Text | Best PD / open English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Qur'an, Muhammad Ali (1917) | Maulana Muhammad Ali, 1917 | IA `in.ernet.dli.2015.41790` (1917, seen) | PD (1917) | ~600k with notes | Arabic have | M | A clean, verse-numbered English. Its notes reflect the Lahore Ahmadiyya view, so label it (owner's call). |
| Nahj al-Balagha (sermons of Ali) | none PD English found | - | Jafery 1965 etc. in copyright | ~150k | Arabic PD (Wikisource ar; licence per page) | H | First Shia text. AI. |
| al-Sahifa al-Sajjadiyya (prayers of Zayn al-Abidin) | none PD found | - | Chittick 1988 in copyright | ~40k | Arabic PD | H | AI. Prayer book, short. |
| al-Kafi (Kulayni), Shia hadith | none PD | - | | huge | Arabic PD | M | AI, selections first (Usul, Book of Intellect). |
| Riyad as-Salihin (Nawawi) | none PD English | - | | ~200k | Arabic PD | H | The most-read hadith reader worldwide. AI. |
| Bulugh al-Maram; Shama'il at-Tirmidhi; al-Adab al-Mufrad | none PD | - | | ~50-150k each | Arabic PD | M | AI. Our hadith English is book 1 only (AI). Finishing the Six Books in English is the bigger job. |
| Sirah: Ibn Ishaq / Ibn Hisham | none PD English | - | Guillaume 1955 in copyright | ~300k | Arabic PD | H | Life of the Prophet. AI. |
| Masnavi, books II-VI | Nicholson (vols II 1926, IV 1930: PD; VI 1934: check); Whinfield 1898 abridged | IA `mathnawiofjalalu0002unse`, `...0004unse`, `...0006unse` (via Bahá'í Library index; search seen) | see note | ~450k | Persian (Nicholson's own text, 1925-33) | H | Top 25 #20. |
| Rumi, Divan-e Shams (selections) | Nicholson, 1898 | IA `in.ernet.dli.2015.52959` (seen) | PD | ~40k | Persian in the same book | M | |
| Attar, *Tadhkirat al-Awliya* (Memorial of the Saints) | none PD | - | Arberry 1966 in copyright | ~150k | Persian PD | M | AI. |
| Hujwiri, *Kashf al-Mahjub* | R. A. Nicholson, 1911 | PG #64786 (seen) | PD | ~150k | Persian | M | Oldest Persian Sufi treatise. Clean text. |
| al-Ghazali, *Mishkat al-Anwar* | W. H. T. Gairdner, 1924 | Sacred Texts isl/mishkat (already in queue) | PD | ~25k | Arabic PD | M | GL2 queue. |
| al-Ghazali, *Ihya Ulum al-Din* | none full PD | - | | ~1M | Arabic PD | M | AI, select books. |
| Ibn Arabi, *Tarjuman al-Ashwaq* | Nicholson, 1911 | IA `tarjumanalashwaq00ibnaiala` (seen) | PD | ~25k | Arabic in the same book | M | |
| Ibn Arabi, *Fusus al-Hikam* | none PD | - | | ~60k | Arabic PD | M | AI. |
| Jami, *Lawa'ih*; *Salaman and Absal*; *Yusuf and Zulaikha* | Whinfield 1906; FitzGerald 1856; Griffith 1882 | IA `LawaihVolXVI` (seen); others unverified | PD | ~100k | Persian | L | |
| Nizami, *Layla and Majnun*, *Haft Paykar* | Atkinson 1836; Wilson 1924 | unverified | PD | ~150k | Persian | L | Library Across? |
| Ferdowsi, *Shahnameh* | A. G. and E. Warner, 9 vols 1905-25 | IA `shahnama01firduoft` (seen) | PD | ~1.2M | Persian PD | M | Persian epic, rich in Zoroastrian lore. Could go to Library Across. |
| Hafiz, complete Divan | H. Wilberforce Clarke, 1891 | IA `in.ernet.dli.2015.62436` (seen) | PD | ~200k | Persian | L | We have Bell's selections. |
| Ibn Tufayl, *Hayy ibn Yaqzan* | Simon Ockley, 1708 | IA `improvementhuma00ocklgoog` (seen) | PD | ~40k | Arabic | L | |
| Qushayri's *Risala*, Kalabadhi, Niffari | none PD found | - | | | Arabic PD | L | |
| Lane's Lexicon | - | already on QR | - | - | - | - | See QR. |

### 3.4 Hinduism

| Text | Best PD English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Mandukya Upanishad (+ Gaudapada's Karika) | R. E. Hume 1921 (Thirteen Principal Upanishads); Manilal Dvivedi 1894 | IA `thirteenprincipa00hume` (seen) | PD | Hume ~150k total | Sanskrit: GRETIL (licence per file) | H | Also a second full English for all twelve we hold. |
| Minor Upanishads | K. Narayanasvami Aiyar, *Thirty Minor Upanishads*, 1914 | IA `thirtyminorupani00xxxxuoft` (seen) | PD | ~100k | Sanskrit PD | M | |
| Vedanta Sutras with Shankara's commentary | G. Thibaut, SBE 34 and 38 (1890-96) | PG #16295 (SBE 34, seen); IA `vedntasutrastr03badauoft` (seen) | PD | ~400k | Sanskrit PD | H | Ramanuja's commentary (Thibaut SBE 48, 1904, PD) for Vishishtadvaita. |
| Vivekachudamani (Shankara) | Swami Madhavananda, 1921 | IA `vivekachudamanio00sankrich` (seen) | PD | ~40k | Sanskrit in the same book | H | |
| Yoga Vasistha | Vihari-Lala Mitra, 1891-99 | PG #71326, #71063-4, #71095, #46531, #71248-9 (seen; vol. 3 pt 2 is #46531) | PD | ~1.5M | Sanskrit PD | M | Clean Gutenberg text. Big. |
| Ramcharitmanas (Tulsidas) | F. S. Growse, 1877-83 (5th ed. 1914) | IA `rmyanaoftuls00tulauoft` (1914), `in.ernet.dli.2015.283665` (1883) (seen) | PD | ~250k | Awadhi PD (licence of digital text to check) | H | |
| Harivamsa | M. N. Dutt, 1897 | IA `AProseEnglishTranslationOfHarivamsh` (seen) | PD | ~300k | Sanskrit PD | M | The Mahabharata's appendix (Krishna's life). |
| The other Puranas (Brahma, Padma, Shiva, Linga, Skanda, Kurma, Vayu...) | none PD | - | Motilal 1950s+ in copyright | huge | Sanskrit: GRETIL (per file) | M | Already on PU as AI work. |
| Aitareya and Kaushitaki Brahmanas | Haug 1863; Keith, *Rigveda Brahmanas* 1920 | IA `aitareyabrahman00hauggoog`, `rigvedabrahmana00keitgoog` (seen) | PD | ~300k | Sanskrit PD | M | Plus Satapatha (held). |
| Jaiminiya Upanishad Brahmana | H. Oertel, 1896 (JAOS) | unverified | PD | ~60k | Sanskrit | L | |
| Taittiriya and Sankhayana Aranyakas | Keith 1908 (Sankhayana) | unverified | PD | ~80k | Sanskrit | L | |
| Grihya Sutras (domestic rites) | H. Oldenberg, SBE 29-30 (1886-92) | IA `grihyasutrasrule02olde` (seen) | PD | ~250k | Sanskrit | M | |
| Dharma Sutras (Apastamba, Gautama, Vasishtha, Baudhayana) | G. Bühler, SBE 2 and 14 (1879-82) | IA `sacredlawsofarya00buhliala` (seen) | PD | ~200k | Sanskrit | M | Beside Manu. |
| Yajnavalkya, Narada, Vishnu smritis | S. C. Vidyarnava 1918 (Yajnavalkya); J. Jolly, SBE 7 and 33 | IA `sacredlawsofarya03yajuoft` (1913, seen); others unverified | PD | ~200k | Sanskrit | L | |
| Arthashastra | R. Shamasastry, 1915 (2nd ed. 1923, 3rd 1929) | IA `KautilyasArthasastra` (1929, seen) | PD (1929) | ~200k | Sanskrit | L | Statecraft more than scripture. Library Across? |
| Tantra: Mahanirvana Tantra | Arthur Avalon (Woodroffe), 1913 | IA `b24878376` (seen) | PD | ~150k | Sanskrit | M | The Shakta/Tantra tradition has no text on the site. |
| Tantra: *Serpent Power* (Shat-chakra-nirupana), *Hymns to the Goddess* (1913), *Wave of Bliss* (Saundarya Lahari, 1917) | Avalon | IA `TheSerpentPowerByArthurAvalon` (undated, seen); 1919 1st ed. unverified | PD for pre-1931 editions | ~150k | Sanskrit | M | Use the 1919 first edition, not the 1950 reprint. |
| Shaiva Agamas / Shaiva Siddhanta (*Sivajnana Bodham*) | J. M. Nallaswami Pillai, 1895 | unverified | PD | ~20k | Tamil/Sanskrit | L | |
| Tirukkural | G. U. Pope, 1886 | IA `tiruvalluvanayan00tiruuoft` (seen) | PD | ~40k | Tamil in the same book | H | |
| Tiruvacagam (Manikkavacakar) | G. U. Pope, 1900 | IA `tiruvacagamorsac00maniuoft` (seen) | PD | ~80k | Tamil in the same book | H | |
| Tevaram (Shaiva hymns) | Kingsbury & Phillips, *Hymns of the Tamil Saivite Saints*, 1921 | IA `hymnsoftamilsaiv00kinguoft` (seen) | PD | ~20k (selections) | Tamil | M | |
| Alvars (Vaishnava hymns, Divya Prabandham) | J. S. M. Hooper, *Hymns of the Alvars*, 1929 | IA `HymnsOfTheAlvars` (1928/29 listed, seen) | PD (1929) | ~20k (selections) | Tamil | M | |
| Kabir, *Bijak* | Ahmad Shah, 1917 | IA `bijakofkabirtran00kabiuoft` (seen) | PD | ~40k | Hindi | H | Tagore's *Songs of Kabir* (1915, PG #6519, seen) is a second. Kabir is also in the Guru Granth. |
| Tukaram, Abhangas | Fraser & Marathe, 1909-15 | IA `in.ernet.dli.2015.38766` (seen) | PD | ~150k | Marathi | M | |
| Jnaneshwari, Mirabai, Surdas, Chaitanya Charitamrita, Basavanna's vachanas | none PD complete found | - | | | regional languages | M | AI per text. Mirabai and Surdas have small PD selections (unverified). |
| Gita Govinda (Jayadeva) | Edwin Arnold, *Indian Song of Songs*, 1875 | PG #25965 (in *Indian Poetry*, seen) | PD | ~10k | Sanskrit | L | |
| Anu Gita and other Gitas (Ashtavakra, Avadhuta, Uttara) | Telang SBE 8 (Anu Gita); others unverified | | Anu Gita PD | ~50k | Sanskrit | L | |
| Rig Veda, second translation with Sayana | H. H. Wilson, 1850-88 | IA `rigvedasanhita01wils` (seen) | PD | ~1M | Sanskrit: Aufrecht 1877 (PD), digital copies licence per site | M | Also gives us a reason to find the missing Vedic Sanskrit. |
| Atharva Veda, second translation | W. D. Whitney, 1905 | IA `atharvavedasamhi01whituoft` (seen) | PD | ~500k | Sanskrit | M | |
| Panchatantra, Hitopadesha, Kathasaritsagara | Ryder 1925; Arnold 1861; Tawney 1880-84 | unverified | PD | various | Sanskrit | L | Story literature, better for Library Across. |

### 3.5 Buddhism

| Text | Best PD English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Heart Sutra, Pure Land sutras (Larger and Smaller Sukhavativyuha, Amitayurdhyana), Vajracchedika, Buddhacarita | Müller, Takakusu, Cowell, SBE 49 (1894) | already in docs/texts-to-add.md (Sacred Texts bud/sbe49, queue) | PD | ~150k | Sanskrit/Chinese | H | |
| Platform Sutra (Huineng) | Wong Mou-lam, 1930 (Shanghai, Yu Ching Press) | web search (seen: 1930 publication confirmed); scan unverified | PD in the US since Jan 2026. Humphreys' 1944+ revisions are not. | ~30k | Chinese: CBETA T2008 (CC BY-NC-SA 4.0) | H | Find a scan of the 1930 printing, not the 1944 Luzac edition. |
| *Awakening of Faith* | D. T. Suzuki, 1900; Timothy Richard 1907 | IA `avaghoshasdisc00asva` (seen) | PD | ~30k | Chinese CBETA | H | |
| Sutra of 42 Sections | Suzuki 1906 (in *Sermons of a Buddhist Abbot*); Beal 1862 | IA `sermonsofbuddhis00shakrich` (seen) | PD | ~5k | Chinese CBETA | M | Chinese on PG #23585 (seen). |
| Vimalakirti Sutra | Hokei Idzumi, in *The Eastern Buddhist*, 1924-28 | unverified | PD (pre-1931) if the dates hold | ~40k | Chinese CBETA | M | |
| Lankavatara, Shurangama, Avatamsaka, Golden Light, Mahaparinirvana (Mahayana) | none PD complete | - | Suzuki's Lankavatara (1932, UK) probably restored; Goddard's *Buddhist Bible* 1932/1938 renewal unknown | huge | Chinese CBETA (CC BY-NC-SA); Sanskrit GRETIL | M | AI from CBETA (NC share-alike) or a renewal check on Goddard. |
| Shinran, hymns | L. Adams Beck & S. Yamabe, *Buddhist Psalms*, 1921 | PG #7015 (seen) | PD | ~10k | Japanese | M | First Pure Land (Jodo Shinshu) text. |
| Zen: Mumonkan, Blue Cliff Record, Xinxin Ming | none clearly PD | - | Senzaki & Reps 1934 (US, renewal unknown); Suzuki's *Manual* 1935 (UK) | ~30k (Mumonkan) | Chinese CBETA | M | Renewal check on the 1934 Mumonkan, else AI. Nukariya's *Religion of the Samurai* (1913, PG #5173) has some translations. |
| Shobogenzo (Dogen), Nichiren's writings | none PD | - | | large | Japanese | L | AI if wanted. |
| Bardo Thodol, *Tibetan Book of the Dead* | Evans-Wentz / Kazi Dawa-Samdup, 1927 | Wikisource "The Tibetan Book of the Dead" (seen); IA `TheTibetanBookOfTheDead` (Summum text, seen) | PD in the US since 2023 (1927; Summum also reports no registration). Later editions' added forewords are not PD. | ~60k | Tibetan (licence of digital texts to check) | H | |
| Milarepa, life and songs | Evans-Wentz, *Tibet's Great Yogi Milarepa*, 1928 | Wikisource PDF (seen; the scan may be the 1951 2nd ed.) | PD (1928 text); check that the scan isn't 1951 | ~90k | Tibetan | H | |
| *Tibetan Yoga and Secret Doctrines* (Evans-Wentz 1935), Padmasambhava (1954) | - | - | 1935 UK: probably restored | | | L | Skip for now. |
| Tibetan Kangyur (84000 translations) | 84000 | web search (seen) | CC BY-NC-ND (3.0/4.0): may be shared unaltered, non-commercially, with credit | ~huge | Tibetan | M | Usable by precedent if shown unaltered. No-derivatives rules out our own edits and splitting. Owner's call. |
| Shantideva, *Bodhicaryavatara* | L. D. Barnett, *The Path of Light*, 1909 (abridged) | IA `pathoflight00santiala` (seen) | PD | ~30k | Sanskrit | M | Central to Tibetan practice. AI for the full text. |
| Shantideva, *Shiksha-samuccaya* | Bendall & Rouse, 1922 | IA `sikshasamuccayac00santuoft` (seen) | PD | ~150k | Sanskrit | L | |
| Nagarjuna, *Mulamadhyamakakarika* | none PD complete (Stcherbatsky 1927 has chs. 1 and 25) | unverified | | ~10k | Sanskrit | M | AI. |
| Questions of King Milinda | T. W. Rhys Davids, SBE 35-36, 1890-94 | IA `questionsofkingm01davi` (seen) | PD | ~250k | Pali (in the Burmese canon) | M | Queued on Sacred Texts too. |
| Visuddhimagga (Buddhaghosa) | Pe Maung Tin, *The Path of Purity*, 1922-31 | IA `pathofpuritybein01budduoft` (seen, vol. 1) | PD for the 1922-29 volumes; vol. 3 (1931) restored until 2027 | ~400k | Pali (VRI / SuttaCentral) | M | |
| Abhidhamma in English: Dhammasangani, Kathavatthu | C. A. F. Rhys Davids 1900; Aung & Rhys Davids, *Points of Controversy*, 1915 | IA `buddhistmanualof00davirich`, `PointsOfControversyKathavatthu` (seen) | PD | ~350k | Pali have | M | We show the Abhidhamma in Pali only. These give two of the seven books in English. The Puggalapannatti (Law, 1924) is unverified. |
| Khuddaka Nikaya, the rest (Petavatthu, Vimanavatthu, Buddhavamsa, Cariyapitaka, Apadana, Niddesa, Patisambhidamagga, Nettipakarana) | partial PD (Gooneratne's Petavatthu 1904, unverified); SuttaCentral has some newer English | SuttaCentral (unverified per book) | SuttaCentral's own translations are CC0 | ~600k | Pali have (sc-pli) | M | Check which books SuttaCentral has in English. Jataka verses are part of the held Cowell job. |
| Mahavamsa and Dipavamsa (Sri Lankan chronicles) | Geiger 1912; Oldenberg 1879 | IA `mahavamsagreatch00geigrich`, `dpavasaanancien00oldegoog` (seen) | PD | ~150k + 50k | Pali | M | |
| Jatakamala (Aryasura) | J. S. Speyer, 1895 | unverified (search hit was Rhys Davids' Jataka) | PD | ~80k | Sanskrit | L | |
| Lalitavistara, Mahavastu, Divyavadana | Mitra 1881-86 (partial); Jones 1949-56 (Mahavastu, renewal?) | unverified | | large | Sanskrit | L | |
| Fa-hsien's travels | Legge 1886 | PG #2124 (seen) | PD | ~40k | Chinese | L | Travel record, Library Across maybe. |
| Korean: *Samguk Yusa* | none PD | - | | ~120k | Classical Chinese PD | L | AI. |

### 3.6 Jainism

| Text | Best PD English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Tattvartha Sutra (Umasvati) | J. L. Jaini, *Sacred Books of the Jainas* vol. 2, 1920 | IA `in.ernet.dli.2015.344459` (undated "Volume II", seen; the 1920 date is unverified) | PD (1920) | ~40k | Sanskrit/Prakrit PD | H | |
| Uvasagadasao | A. F. R. Hoernle, 1885-90 | IA `in.ernet.dli.2015.406802` (seen) | PD | ~60k | Prakrit in the same book | M | Already named in docs/texts-to-add.md. |
| Antagada-dasao and Anuttarovavaiya-dasao | L. D. Barnett, 1907 | IA `antagadadasaoanu00royauoft` (seen) | PD | ~40k | Prakrit | M | |
| Dravya-samgraha (Digambara) | S. C. Ghoshal, SBJ 1, 1917 | IA `in.ernet.dli.2015.344430` (seen) | PD | ~20k | Prakrit | M | First Digambara text. |
| Panchastikayasara, Samayasara (Kundakunda) | A. Chakravarti 1920; J. L. Jaini 1930 | unverified | PD (1930 since 2026) | ~60k | Prakrit | H | Kundakunda is the most important Digambara author. |
| Gommatsara | J. L. Jaini, SBJ 5-6, 1927 | IA `sacredbooksofthe029558mbp` (seen) | PD | ~150k | Prakrit | L | |
| The other ~37 Svetambara Agamas | none PD | - | | huge | Prakrit (licence per source) | M | Already on AT. |
| Bhaktamara Stotra | none PD English found | - | | ~3k | Sanskrit PD | M | Short and the most recited Jain hymn. AI. |

### 3.7 Sikhism

| Text | Best PD English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Dasam Granth | partial in Macauliffe, *The Sikh Religion* vol. 5, 1909 | IA `thesikhreligioni05macauoft` (seen) | PD | ~600k (whole) | Gurmukhi: BaniDB / SikhiToTheMax (licence to check) | H | Already on AT. Some sections (Charitropakhyan) are contested within Sikhism, so start with Jaap Sahib, Akal Ustat, Bachittar Natak, Zafarnama. |
| Vaaran Bhai Gurdas | none PD complete found | - | | ~100k | Gurmukhi (same databases) | H | Called "the key to the Guru Granth". AI. |
| Macauliffe, *The Sikh Religion* (6 vols) | M. A. Macauliffe, 1909 | IA `thesikhreligion01macauoft`, `TheSikhReligionVolII` (seen) | PD | ~1M | - | M | Lives of the Gurus plus a PD second English for much of the Guru Granth. |
| Janamsakhis, Rahitnamas, Sarbloh Granth | Trumpp 1877 (has Janamsakhi parts; hostile tone) | unverified | PD | | Gurmukhi | L | Owner's call on Trumpp. |

### 3.8 Zoroastrianism

| Text | Best PD English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Khorda Avesta (Nyayesh, Gah, Sirozah, Afrinagan, misc.) | J. Darmesteter, SBE 23, 1883 | unverified (same volume as our Yashts) | PD | ~30k | Avestan: avesta.org (licence issue) / Geldner 1886-96 (PD) | H | Check first whether the yashts import already includes them (24 chapters suggests not). |
| Vispered | L. H. Mills, SBE 31, 1887 | unverified (same volume as our Yasna) | PD | ~15k | Avestan | H | |
| Arda Viraf Namag | Haug & West, 1872 | IA `bookofardaviraf00haug` (seen) | PD | ~30k | Pahlavi in the same book | M | |
| Denkard | West (SBE 37, books 8-9); Sanjana, 19 vols 1874-1928 | IA `in.ernet.dli.2015.24749` (Sanjana vol. 13, 1912, seen) | PD | ~800k | Pahlavi | M | Sanjana's volumes cover books 3-9. A big OCR job. |
| Shayast ne-Shayast, Bahman Yasht, Menog-i Khrad, Shkand-gumanig Vizar, Sad Dar | West, SBE 5/24 | held (section 2) | PD | ~200k | Pahlavi | M | Held: OCR / avesta.org licence. Sacred Texts has transcriptions (Chrome). |
| Karnamag-i Ardashir, Ayadgar-i Zariran, Pand-namags | Sanjana 1896 etc. | unverified | PD | ~40k | Pahlavi | L | |

### 3.9 Bahá'í and Bábí

| Text | Best English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Kitáb-i-Íqán (Book of Certitude) | Shoghi Effendi 1931 (Bahá'í Reference Library); Ali-Kuli Khan, *The Book of Ighan* 1904 (PD) | unverified (my IA query failed) | BRL terms as for our Hidden Words; the 1904 text is PD | ~60k | Persian (BRL) | H | Prefer the BRL text, same terms as what's live. |
| Seven Valleys and Four Valleys | Ali-Kuli Khan 1906 (PD); BRL current | IA `sevenvalleysreve00bah` (1906, seen); PG `thesevenvalleysa16986gut` (seen in IA) | PD / BRL | ~10k | Persian | H | |
| Gleanings, Epistle to the Son of the Wolf, Tablets, Prayers and Meditations | Shoghi Effendi | BRL (unverified) | BRL terms | ~200k | Persian/Arabic | M | |
| ʻAbdu'l-Bahá, *Some Answered Questions*, *Paris Talks*; *A Traveller's Narrative* (Browne 1891) | 1908 / 1912 / 1891 | unverified | pre-1931 editions PD; BRL for the revised text | ~150k | Persian | M | |
| The Báb, Persian Bayan | A.-L.-M. Nicolas, French, 1911-14 | IA `lebyanpersan01babauoft` (seen) | PD (French) | ~150k | Persian | L | AI from the French or Persian. BRL has only selections in English. |

### 3.10 Daoism and Chinese religion

| Text | Best PD English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Taoist tractates: *Taishang Ganying Pian*, *Qingjing Jing*, *Yinfu Jing*, + Legge's Zhuangzi | J. Legge, SBE 39-40, 1891; Suzuki & Carus *Kan-ying P'ien* 1906 | IA `sacredbooksofchi00laozuoft` (seen); `cu31924023154390` (1918 Kan ying pien, seen) | PD | ~250k (both vols) | Chinese: zh.wikisource (PD) | H | Legge's Zhuangzi would be a second version beside Giles. |
| Liezi, complete | Giles (selections, live); A. Forke, *Yang Chu's Garden of Pleasure* 1912 (ch. 7) | IA `yangchusgardenof00yang` (seen) | PD | ~70k | Chinese zh.wikisource | H | Already on AT. Forke covers one more chapter for free. |
| Baopuzi (Ge Hong) | none PD | - | Ware 1966 in copyright | ~150k | Chinese PD | M | AI. |
| *Secret of the Golden Flower* | Wilhelm German 1929 (PD); Baynes English 1931 | unverified | Baynes 1931 (UK/US): renewal check | ~15k | Chinese PD | M | AI from the Chinese if Baynes isn't clear. |
| Daozang texts (Wenzi, Huahujing, Duren jing...) | none PD | - | | huge | Chinese PD (zh.wikisource / ctext: ctext's licence forbids bulk reuse) | L | AI, selections. |
| *Classic of Mountains and Seas* (Shanhaijing) | none PD | - | | ~30k | Chinese PD | M | Mythology. AI. |
| Chu Ci (Elegies of Chu: Li Sao, Nine Songs) | Legge 1895 (Li Sao); Waley 1918 (partial) | unverified | PD | ~40k | Chinese PD | L | Shamanic hymns. |
| *Investiture of the Gods* (Fengshen Yanyi), *Journey to the West* | Timothy Richard 1913 (abridged JttW) | unverified | PD (Richard) | huge | Chinese PD | L | Popular-religion novels, Library Across. |

### 3.11 Confucianism

| Text | Best PD English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Li Ki (Book of Rites) | Legge, SBE 27-28 | held (section 2) | PD | ~350k | Chinese PD | H | |
| Shijing, complete (not only the religious odes) | Legge, *Chinese Classics* vol. 4, 1871 | unverified (IA has later reprints) | PD | ~150k | Chinese in the same book | M | |
| Spring and Autumn Annals + Zuo zhuan | Legge, *Chinese Classics* vol. 5, 1872 | IA `chineseclassics50005unse` (1960 HK reprint, seen; use the 1872 printing) | PD (1872) | ~700k | Chinese in the same book | M | |
| Xunzi | H. H. Dubs, 1928 (selections) | IA `in.ernet.dli.2015.103953` (seen) | PD | ~60k | Chinese PD | H | The third great Confucian. AI for the rest. |
| Mozi | Y. P. Mei, 1929 | unverified (IA has only a 1973 reprint) | PD (1929) | ~90k | Chinese PD | M | Mohism, a rival tradition. |
| Yi Li (ceremonial) | J. Steele, 1917 | IA `iliorbookofetiqu01stee` (seen) | PD | ~100k | Chinese | L | |
| Neo-Confucian: Zhu Xi; Wang Yangming | J. P. Bruce 1922; F. G. Henke 1916 | IA `thephilosophyofh00chuhuoft`, `thephilosophyofw00henkuoft` (seen) | PD | ~150k + 150k | Chinese PD | M | |
| Hanfeizi | W. K. Liao 1939 | - | renewal unknown | | Chinese PD | L | Legalism; skip. |

### 3.12 Shinto and Japanese religion

| Text | Best PD English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Norito (Engishiki book 8) | E. Satow 1879-81; K. Florenz 1899 | Sacred Texts shi/jr (queue; IA search found nothing) | PD | ~30k | Japanese PD | M | Already on GL2. |
| Kogoshui | Genchi Kato & Hoshino, 1924/1926 | IA `Kogoshui` (1924), `dli.ernet.16216` (1925) (seen) | PD | ~15k | Japanese PD | M | |
| Fudoki, Sendai Kuji Hongi, Man'yoshu (religious poems) | Pierson Man'yoshu 1929-63 (early vols PD) | unverified | | | Japanese PD | L | AI. |
| Tenrikyo, *Ofudesaki* / *Mikagura-uta* | official English (Tenrikyo HQ) | - | official English in copyright; Nakayama Miki's Japanese (d. 1887) PD | ~20k | Japanese PD | L | Owner's call (living NRM). |
| Oomoto, *Ofudesaki* of Deguchi Nao | none | - | Japanese PD (d. 1918) | large | Japanese | L | Owner's call. |

### 3.13 Ancient Egypt

| Text | Best PD English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Pyramid Texts | S. A. B. Mercer, 1952 | Sacred Texts egy/pyt; HathiTrust mdp.39015004976067 full view; netjeru.org says Stanford DB has no renewal (all seen in search) | PD in the US (not renewed). Not PD in Canada, UK or EU until 2040. | vol. 1 ~200k | Sethe 1908-22 (PD) | H | Was a "doubt" in docs/texts-to-add.md. Looks resolved; one manual Stanford search would close it. |
| Coffin Texts | none PD | - | Faulkner 1973+ in copyright | huge | de Buck (OIP 1935-61, copyright) | L | Skip. |
| Amduat, Book of Gates | Budge, *The Egyptian Heaven and Hell*, 1905 | IA `theegyptianheave01budgiala` (seen) | PD | ~150k | hieroglyphs | M | |
| Literature of the Ancient Egyptians (Sinuhe, Shipwrecked Sailor, Eloquent Peasant, Man and his Ba, hymns) | Erman, tr. Blackman, 1927 | IA `literatureofanci0000adol` (1927, seen) | PD (US, 1927) | ~150k | - | H | One anthology covers most of the canon. |
| Great Hymn to the Aten, Memphite Theology | J. H. Breasted, *Development of Religion and Thought*, 1912 | IA `developmentofrel00brea` (seen) | PD | ~100k (book) | - | M | Extract the hymns. |
| Admonitions of Ipuwer | A. H. Gardiner, 1909 | IA `admonitionsofegy00gard` (seen) | PD | ~10k | hieratic | M | |
| Instruction of Amenemope | Budge 1924; Griffith 1926 | IA `teachingofamenem0000eawa` (1924, seen) | PD | ~8k | - | M | The parallel to Proverbs 22-24: strong for cross references. |
| Papyrus of Ani, second Book of the Dead translation | Budge 1895 | unverified (PG has it) | PD | ~150k | - | L | A second version beside Renouf. |
| Demotic Magical Papyrus; Greek Magical Papyri | Griffith & Thompson 1904; Preisendanz (German, 1928-31) | unverified | 1904 PD; Betz 1986 in copyright | | | L | |
| Plutarch, *On Isis and Osiris* | C. W. King 1889; Mead 1906 | unverified | PD | ~25k | Greek PD | M | |

### 3.14 Mesopotamia, Anatolia and the Levant

| Text | Best PD / open English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Sumerian literature (Inanna's Descent, Enki and Ninhursag, Lugalbanda, Lament for Ur, hymns...) | ETCSL (Black et al., 1998-2006) | Oxford Text Archive ota:2518 (seen in search) | CC BY-NC-SA 3.0 | ~394 texts, ~500k | Sumerian transliteration, same licence | H | Opens a Sumer shelf. |
| Descent of Ishtar, Adapa, Etana, Babylonian hymns | R. F. Harper ed., *Assyrian and Babylonian Literature*, 1901 | IA `cu31924083983944` (seen); PG #10887 (seen) | PD | ~150k | Akkadian | M | Also covers Gilgamesh fragments, letters, laws. |
| Atrahasis (flood epic) | partial only: A. T. Clay, *A Hebrew Deluge Story in Cuneiform*, 1922 | unverified | PD (fragments) | ~5k | Akkadian | M | The full epic (Lambert & Millard 1969) is copyrighted. |
| Sumerian paradise / flood tablets, Sumerian psalms | S. Langdon 1915; 1909 | IA `sumerianepicpar00langgoog`, `cu31924026807028` (seen) | PD | ~60k + 80k | Sumerian/Akkadian | L | Old readings, superseded; label them. |
| Babylonian wisdom (Ludlul, Theodicy) | Langdon, *Babylonian Wisdom*, 1923 | unverified (search found only Lambert 1960) | PD (1923) | ~30k | Akkadian | L | |
| Erra and Ishum, Anzu | none PD | - | | | Akkadian | L | |
| Behistun inscription (Darius) | King & Thompson, 1907 | IA `sculpturesinscri00brituoft` (seen) | PD | ~15k | Old Persian/Elamite/Akkadian | L | |
| Phoenician: Sanchuniathon (via Philo of Byblos), Berossus, Manetho | I. P. Cory, *Ancient Fragments*, 1828/1832/1876 | IA `ancientfragments00coryuoft`, `corysancientfrag00coryuoft` (seen) | PD | ~80k | Greek | M | Only surviving Phoenician mythology. |
| Lucian, *The Syrian Goddess* | Strong & Garstang, 1913 | IA `syriangoddessbei00luciuoft` (seen) | PD | ~20k | Greek | L | |
| Ugaritic Baal Cycle, Aqhat, Kirta | none PD found | - | Ginsberg (ANET 1950), Gaster 1950, Gordon 1949: renewal / URAA unchecked; KTU in copyright | ~15k | Ugaritic (no openly licensed transliteration found) | H | Canaanite religion behind much of the Hebrew Bible. Owner's call: renewal check on Gaster 1950 / Gordon 1949, or AI from an openly licensed transliteration if one turns up. |
| Hittite myths (Illuyanka, Telipinu, Kumarbi cycle) | none PD | - | Güterbock 1946+ in copyright | ~20k | Hittite: Hethitologie-Portal Mainz (licence unverified) | M | AI. |
| Hittite Laws | B. Hrozný, French 1922 | unverified | PD | ~10k | Hittite | L | |

### 3.15 Greek, Roman and late-antique religion and philosophy

| Text | Best PD English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Corpus Hermeticum and Asclepius | G. R. S. Mead, *Thrice-Greatest Hermes*, 1906 | IA `thricegreatesthe02hermuoft` (seen) | PD | ~120k (vol. 2) | Greek/Latin PD | H | On GL2 already. Walter Scott's *Hermetica* vol. 1 (1924) is also PD. |
| Plotinus, *Enneads* | Stephen MacKenna, 1917-30 (all five vols now PD in the US); K. S. Guthrie 1918 | IA `plotinustranslat01burkuoft` (1917, seen); PG #42930-42933 Guthrie (seen) | PD | ~450k | Greek: First1KGreek / Perseus | H | The centre of Neoplatonism. Guthrie is clean on Gutenberg; MacKenna is the classic. |
| Iamblichus, *On the Mysteries* | Thomas Taylor 1821 (1895 reprint); Wilder 1911 | IA `b24884170` (seen); PG #72815 (seen) | PD | ~80k | Greek | M | |
| Proclus, *Theology of Plato*, *Elements of Theology* | Taylor 1816; Dodds 1933 (UK, restored) | PG #77393, #78800 (seen) | Taylor PD | ~300k | Greek | L | |
| Porphyry (Cave of the Nymphs, Letter to Marcella, On Abstinence) | Taylor 1823; Zimmern 1896 (Marcella) | PG #77014 (seen) | PD | ~80k | Greek | M | |
| Sallustius, *On the Gods and the World* | Gilbert Murray 1925 (in *Five Stages of Greek Religion*); Taylor 1793 | unverified | PD | ~8k | Greek | M | Short pagan catechism. |
| Chaldean Oracles | W. W. Westcott 1895; Mead 1908 | IA `chaldeanoracles` (undated, seen) | PD | ~5k | Greek fragments | M | |
| Sibylline Oracles | M. S. Terry, 1890 (verse); Lanchester in APOT 1913 | IA `sibyllineoracles00terruoft` (seen) | PD | ~60k | Greek | M | |
| Mithras Liturgy | Mead, *A Mithraic Ritual*, 1907 | unverified | PD | ~5k | Greek | L | |
| Julian, *Hymn to King Helios*, *Hymn to the Mother of the Gods* | W. C. Wright, Loeb 1913 | unverified | PD | ~25k | Greek | L | |
| Cleanthes' Hymn to Zeus, Orphic fragments, Derveni papyrus | various | unverified | Cleanthes PD | small | Greek | L | |
| Apuleius, *Golden Ass* book XI (Isis) | Adlington 1566 / Gaselee 1915 | unverified | PD | ~10k (book XI) | Latin | L | Library Across has the novel? (unchecked) |
| Cicero, *On the Nature of the Gods* | Yonge 1853 | unverified | PD | ~60k | Latin | L | Secular shelf. |
| Epicurus (Letters, Principal Doctrines) | Cyril Bailey, 1926 | unverified | PD | ~15k | Greek | M | Fits Philosophy & Secular. |
| Seneca, *Moral Letters* | R. M. Gummere, Loeb 1917-25 | unverified (Wikisource has them) | PD | ~300k | Latin | M | Stoic shelf beside Epictetus and Marcus. |
| Diogenes Laertius | R. D. Hicks, Loeb 1925 | unverified | PD | ~250k | Greek | L | |
| Plutarch, *Moralia* religious essays (Delphic E, Oracles, Isis) | Babbitt Loeb 1927-36 (early vols PD) | unverified | 1927-30 vols PD | | Greek | L | |

### 3.16 European (Celtic, Norse-Germanic, Finnic, Slavic, Baltic)

| Text | Best PD English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Irish: *Cath Maige Tuired* (Second Battle of Moytura) | Whitley Stokes, 1891 | IA `revueceltique12pari` (Revue Celtique 12; done) | PD | ~15k | Old Irish | M | **Done** (on the site, `cath-maige-tuired`). The Tuatha Dé Danann myth. |
| Irish: *Voyage of Bran* | Kuno Meyer, 1895 | IA `voyageofbransono01meye` (done) | PD | ~30k | Old Irish | M | **Done** (on the site, `voyage-of-bran`). |
| Irish: Lady Gregory, *Gods and Fighting Men* (1904), *Cuchulain of Muirthemne* (1902) | retellings | IA `godsfightingmens00gregrich` (seen) | PD | ~150k each | - | M | Retellings: label them. The Táin is on Library Across. |
| Irish: *Lebor Gabála Érenn* | Macalister, 1938-56 | - | Irish Texts Society, URAA restored | ~200k | Old Irish | M | AI from the Irish (CELT texts; licence to check). |
| Welsh: Book of Taliesin, Black Book of Carmarthen (Four Ancient Books of Wales) | W. F. Skene, 1868 | IA `fourancientbooks01skenuoft` (seen) | PD | ~150k | Middle Welsh | M | |
| Welsh Triads | Skene 1868 / Probert | unverified | PD | ~15k | Middle Welsh | L | Avoid Iolo's *Barddas* (1862) unless labelled a forgery. |
| Scottish Gaelic: *Carmina Gadelica* vols 1-2 | A. Carmichael, 1900 | IA vol 1 `carminagadelicah03carm`, vol 2 `carminagadelicah04carm` (1900; done). `h01carm`/`h02carm` are the 1928 2nd ed. | PD (1900; vols 3+ are 1940-71, not) | ~200k | Gaelic in the same book | M | **Done** (English only, `carmina-gadelica`; Gaelic still to do). Prayers and blessings, Celtic Christian. Beloved. |
| Norse: Heimskringla (Ynglinga saga) | Samuel Laing, 1844 | Wikisource (validated transcription of the 1844 vol 1, IA `b29324920_0001`); `heimskringlaorsa01snor` is the 1889 revision; PG #598 has no Ynglinga saga | PD | ~15k (Ynglinga + Preface) | Old Norse PD | L | **Done** (Ynglinga saga + Snorri's Preface only, `ynglinga-saga`). The later sagas of the Heimskringla not done. |
| Danish: Saxo Grammaticus books 1-9 | Oliver Elton, 1894 | IA `cu31924089406593` (done; `firstninebookso00saxo` lacks pp. 32-84) | PD | ~140k | Latin | M | **Done** (on the site, `saxo`; Preface and Books 1-9). Norse gods and Hamlet's source. |
| Germanic: Nibelungenlied | Shumway / Armour | PG #1151, #3636 (seen) | PD | ~120k | MHG | L | Library Across maybe. |
| Estonian: *Kalevipoeg* | W. F. Kirby, *Hero of Esthonia*, 1895 (retelling) | IA `heroofesthoniaot02kirbuoft` (seen) | PD | ~80k | Estonian 1857-61 PD | L | AI from the Estonian for a real translation. |
| Finnish: *Kanteletar* | none PD English | - | | ~50k | Finnish PD | L | |
| Slavic: Russian ritual songs and mythology | W. R. S. Ralston, *Songs of the Russian People*, 1872 | IA `songsofrussianpe00ralsuoft` (seen) | PD | ~107k (done) | Russian | M | **Done** (on the site, `russian-songs`; Preface and Chapters I-VI). No Slavic scripture survives. This and the Primary Chronicle are the best primary sources. |
| Slavic: *Russian Primary Chronicle* | S. H. Cross, 1930 (Harvard Studies 12) | IA `doncarlosthemeha0000fred` (the 1930 Harvard Studies volume, seen) | PD (1930) | ~70k | Old East Slavic PD | M | The baptism of Rus and the old gods (Perun, Veles). |
| Baltic: Latvian dainas | none PD English | - | | ~huge | Latvian: K. Barons, *Latvju dainas* 1894-1915 (PD) | M | AI selections. Lithuanian dainos too (Rhesa 1825 German). |
| Book of Veles | - | - | | | | - | Modern forgery: do not add as scripture. |

### 3.17 Africa and the African diaspora

| Text | Best PD English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Ifá verses (Odu Ifá) | no PD corpus found | - | Abimbola 1975+ in copyright | - | Yoruba (no open corpus found) | H | Yoruba is our only African shelf, and it holds tales. AI from Yoruba needs an open source. Owner's call; maybe fieldwork-era collections (Frobenius 1913, PD) as context. |
| Zulu religion in their own words | Henry Callaway, *The Religious System of the Amazulu*, 1868-70 | IA `relamazulu00calluoft` (seen) | PD | ~150k | isiZulu in the same book | M | Rare: Zulu speakers' own words beside the English. |
| Akan / Ashanti | R. S. Rattray, *Ashanti Proverbs* 1916; *Religion and Art in Ashanti* 1927 | IA `religionartinash0000ratt_p4f9` (1969 reprint, seen; use the 1927 printing) | PD (1927) | ~150k | Twi | M | Colonial-era ethnography: framing note as with Parker. |
| Rastafari: *Holy Piby* | Robert Athlyi Rogers, 1924 | PG #61962 (seen) | PD | ~25k | - | M | |
| Rastafari: *Royal Parchment Scroll of Black Supremacy* | F. G. Pettersburg, 1925-26 | IA `isbn_9781434682581` (listed 1925, seen) | PD (1925/26) | ~15k | - | L | |
| Rastafari: *The Promised Key* (Leonard Howell) | 1935 (Jamaica) | unverified | status unclear (foreign 1935) | ~8k | - | L | Owner's call. |
| Moorish Science: *Circle Seven Koran* | Noble Drew Ali, 1927 | IA `holy_koran_of_the_moorish_holy_temple_of_science` (seen) | PD (1927) | ~25k | - | L | Owner's call (NRM; borrows the Aquarian Gospel). |
| Ethiopian texts | see 3.2 | | | | | | |
| Vodou, Santería, Candomblé | no scriptures | - | | | | - | Oral traditions: covered better by the TD doorway article than by texts. |

### 3.18 Indigenous Americas

| Text | Best PD English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Maya: *Chilam Balam of Chumayel* | Ralph L. Roys, 1933 (Carnegie) | Sacred Texts nam/maya/cbc (seen in search, notice: not renewed); HathiTrust full view | PD per Sacred Texts (non-renewal) and HathiTrust. No primary renewal check done. | ~60k | Yucatec Maya in the same book | M | |
| Maya: *Annals of the Cakchiquels* | D. G. Brinton, 1885 | IA `annalsofcakchiqu00darich` (seen) | PD | ~40k | Kaqchikel in the same book | M | Sister text of the Popol Vuh. |
| Maya: *Maya Chronicles* | Brinton, 1882 | PG #20205 (seen) | PD | ~30k | Maya | L | |
| Maya: *Rabinal Achi* | Brasseur, French 1862 | unverified | PD | ~15k | K'iche' | L | AI. |
| Aztec: Sahagún's 20 sacred hymns | Brinton, *Rig Veda Americanus*, 1890 | PG #14993 (seen) | PD | ~10k | Nahuatl in the same book | M | |
| Aztec: *Ancient Nahuatl Poetry* | Brinton, 1887 | PG #12219 (seen) | PD | ~20k | Nahuatl | L | |
| Aztec: Florentine Codex (Sahagún, *Historia general*) | no PD English | IA `historiagenerald01saha` (1829 Spanish, seen) | Anderson & Dibble 1950-82 in copyright; Spanish 1829 PD | ~800k | Spanish PD; Nahuatl via Anderson & Dibble (copyright) | M | AI from the 1829 Spanish. Book 3 (the gods) and book 6 (prayers) first. |
| Aztec: *Legend of the Suns* (Codex Chimalpopoca) | none PD English | - | | ~10k | Nahuatl | L | |
| Andes: Huarochirí manuscript (1608) | partial: Markham, *Narratives of the Rites and Laws of the Yncas*, 1873 (with Molina's *Fables and Rites*) | IA `narrativesofrite00moli` (seen) | PD (1873) | ~80k (book) | Quechua manuscript PD; Salomon & Urioste 1991 in copyright | H | The one great Andean religious text. Markham covers Avila's account and Molina. A full AI from the Quechua needs an open transcription. |
| Andes: *Apu Ollantay* | Markham 1871 | PG #9068 (seen) | PD | ~20k | Quechua | L | Drama. |
| Taíno: Ramón Pané's account (the first book written in the Americas) | E. G. Bourne, 1906 | IA `columbusramonpan00bour` (seen) | PD | ~10k | Spanish/Italian | M | |
| Haudenosaunee: *Code of Handsome Lake* (Gaiwiio) | A. C. Parker, 1913 | IA `codeofhandsomela01hand` (seen) | PD | ~40k | Seneca | H | Scripture of a living religion (the Longhouse). Sensitivity note: ask whether the Longhouse objects to publication. |
| Haudenosaunee: *Iroquois Book of Rites* (Condolence Council) | Horatio Hale, 1883 | PG #8567; IA `iroquoisbookofri00hale` (seen) | PD | ~40k | Mohawk/Onondaga in the same book | M | |
| Cherokee: *Myths* (1900) and *Sacred Formulas* (1891) | James Mooney | IA `mythsofcherokee00moon` (seen); Formulas unverified | PD | ~250k + 50k | Cherokee | M | Sacred Formulas are healing prayers. Sensitivity note. |
| Ghost Dance songs and doctrine | Mooney, *The Ghost-Dance Religion*, 1896 | IA `ghostdancesioux00moonrich` (seen) | PD | ~300k (book) | various | M | |
| Lakota | J. R. Walker, *Sun Dance and other Ceremonies of the Oglala*, 1917 | unverified | PD | ~60k | Lakota | M | Black Elk (1932, 1953) is in copyright. |
| Diné (Navajo) chantways | W. Matthews, *Night Chant* 1902; *Mountain Chant* 1887 | IA `b3134902x` (seen) | PD | ~100k | Navajo | M | We hold his Navaho Legends. Ceremonial knowledge: sensitivity note. |
| Hopi, Zuni | Voth, *Traditions of the Hopi*, 1905; Cushing, *Zuñi Creation Myths*, 1896 | IA `traditionsofhopi08voth`, `outlinesofzuicre48342gut` (seen) | PD | ~100k + 40k | | M | |
| Pawnee *Hako*, Osage rites | A. Fletcher 1904; F. La Flesche 1921-30 | unverified | PD | | | L | |
| Ojibwe Midewiwin | W. J. Hoffman, 1891 | unverified | PD | | | L | |
| Blackfoot | G. B. Grinnell, *Blackfoot Lodge Tales*, 1892 | PG #11547 (seen) | PD | ~80k | | L | |
| Pacific Northwest (Haida, Tlingit, Kwakwaka'wakw) | Swanton 1905-09; Boas 1910 | unverified | PD | | | L | |
| Inuit | Rasmussen, Fifth Thule reports 1929-30 | unverified | 1929-30 PD | | | L | |
| Native American Church (peyote) | no scripture | - | | | | - | Ceremony, not text: the TD article covers it. |
| Guaraní *Ayvu Rapyta* | León Cadogan, 1959 (Spanish) | - | in copyright | | Guaraní | L | |

### 3.19 Oceania

| Text | Best PD English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Kumulipo | Queen Liliʻuokalani 1897; Martha Beckwith 1951 | Sacred Texts pac/lku and pac/ku (seen in search; Sacred Texts says it checked the 1951 renewal records) | 1897 PD; 1951 PD per Sacred Texts, Wikisource and donch.com (not renewed). The 1972 foreword is not PD. | ~25k (1897); ~100k with Beckwith's notes | Hawaiian in Beckwith | H | Already on GL2. Beckwith adds the full Hawaiian text. |
| Fornander Collection of Hawaiian Antiquities | A. Fornander, 1916-20 | IA `fornander-collection-of-hawaiian-antiquities-volume-4` (seen; others unverified) | PD | ~1M | Hawaiian in the same books | M | |
| Pele and Hiʻiaka; hula chants | N. B. Emerson 1915; 1909 | IA `pelehiiakamythfr00emer`, `unwritten00emer` (seen) | PD | ~100k + 100k | Hawaiian in the same books | M | |
| *Laieikawai* | Beckwith 1919 | PG #13603 (seen) | PD | ~60k | Hawaiian | L | |
| Māori | Sir George Grey, *Polynesian Mythology*, 1855; S. Percy Smith, *Lore of the Whare-wānanga*, 1913-15 | IA `polynesianmythol00greyuoft` (seen); Smith unverified | PD | ~100k + 150k | Māori (Grey's Māori text also PD) | M | Smith's book draws on the contested Whatahoro manuscripts: label it. |
| Tahiti | Teuira Henry, *Ancient Tahiti*, 1928 | IA `30081001140304` (seen) | PD (1928) | ~250k | Tahitian chants | L | |
| Aboriginal Australia, more | Spencer & Gillen 1899/1904 etc. | unverified | PD | | | L | Secret-sacred material: owner's call, probably no. |

### 3.20 Gnostic-family and Middle Eastern minority religions

| Text | Best PD English | Source (verified?) | Copyright note | Size | Original | Pri | Notes |
|---|---|---|---|---|---|---|---|
| Mandaean: *Ginza Rba* | none PD English (Gelbert 2011, Al-Saadi 2012 in copyright) | IA `ginza.-der-schatz-der-mandaer` (Lidzbarski 1925, seen) | Lidzbarski's German PD (1925; d. 1928) | ~250k | Mandaic: Petermann 1867 (PD) | H | Whole tradition missing. AI from Lidzbarski (labelled), as Wikisource did for the Qolasta. |
| Mandaean: *Book of John*, *Qolasta* | Mead, *The Gnostic John the Baptizer*, 1924 (selections); Lidzbarski German 1915 / 1920 | IA `gnosticjohnbapti00mead` (seen) | PD | ~40k (Mead) | Mandaic | M | Wikisource has English made from Lidzbarski's Qolasta (licence: Wikisource translation, CC BY-SA). |
| Yazidi: *Kitab al-Jilwa* and *Meshaf Resh* | Isya Joseph, *Devil Worship: the Sacred Books and Traditions of the Yezidiz*, 1919 | IA `devilworship00jose` (seen) | PD | ~8k texts (~40k book) | Arabic (the texts' authenticity is debated) | M | Whole tradition missing. The book title is hostile, so frame carefully. |
| Druze: *Epistles of Wisdom* | none in English; Silvestre de Sacy, French 1838 (summary/extracts) | IA `exposdelareligi02sacygoog` (seen) | PD | | Arabic | L | **Owner's call.** The Druze hold these texts secret; publishing them is offensive to many. Suggest: doorway article only. |
| Alawite: *Kitab al-Majmu* | E. Salisbury, JAOS 1864 | unverified | PD | ~10k | Arabic | L | **Owner's call**, same reason as the Druze. |
| Yarsan (Ahl-e Haqq), Ismaili ginans | none PD found | - | | | Persian/Gujarati | L | |
| Samaritan: Samaritan Pentateuch | none PD English | - | DT-UCPH digital text has no licence | ~300k | von Gall 1914-18 (PD print) | M | TX interest. AI or the Hebrew only, after an OCR source. |
| Samaritan: *Samaritan Chronicle* (Book of Joshua) | O. T. Crane, 1890 | IA `samaritanchronic00josh` (seen) | PD | ~40k | Arabic | L | |
| Manichaean: Psalm-book, Kephalaia, Turfan hymns | none PD English (Allberry 1938 UK; Jackson 1932 US renewal?) | - | | | Coptic, Middle Persian, Parthian | M | Whole tradition missing. A renewal check on Jackson's *Researches in Manichaeism* (Columbia 1932) is the cheapest route. Augustine's anti-Manichaean works (NPNF) give the opponent's view meanwhile. |

### 3.21 Western esotericism and new religious movements (most need the owner's decision, see section 5)

| Text | Edition | Source (verified?) | Copyright note | Size | Pri | Notes |
|---|---|---|---|---|---|---|
| Book of Mormon | 1830 / 1920 edition | PG #17 (seen) | PD | ~270k | H if yes | Owner's call. Largest NRM scripture (~17M members). The 1981 LDS footnotes are copyrighted; the text is not. |
| Doctrine and Covenants; Pearl of Great Price | 1921 editions | IA `thedoctrineandco00smituoft` (1908, seen) | PD (pre-1931 editions) | ~120k + 30k | H if yes | Use a pre-1931 edition. Later sections (e.g. 137-138, OD2) are newer and may be in copyright. |
| Science and Health (Christian Science) | 1910 final edition | PG #3458 (seen) | PD | ~200k | M | Owner's call. |
| Swedenborg: *Heaven and Hell*, *Divine Love and Wisdom*, *Divine Providence*, *True Christian Religion*, *Arcana Coelestia* | Ager etc., 19th-early 20th c. | PG #17368, #16627, #18507 (seen) | PD (Wunsch's 1920s versions too) | ~2M+ | M | Scripture of the New Church. |
| Theosophy: *Voice of the Silence* (1889), *Secret Doctrine* (1888), *Isis Unveiled* (1877), *Light on the Path* (1885) | Blavatsky; Mabel Collins | unverified (PG has related) | PD | ~2M | L | Owner's call. |
| *Aquarian Gospel of Jesus the Christ* | Levi Dowling, 1908 | PG #44073 (seen) | PD | ~150k | L | Owner's call. |
| *Oahspe* | 1882 | IA `oahspe-bible` (seen) | PD | ~900k | L | Owner's call. |
| *The Urantia Book* | 1955 | web search (seen: 2001 Oklahoma jury, upheld 10th Cir. 2003, cert. denied: PD in the US) | PD in the US; a circuit split exists (9th Cir. 1997 held the renewal valid) | ~1.1M | L | Owner's call. Legal footing is unusual, so get advice before use. |
| *The Kybalion* | "Three Initiates", 1908 | PG #14209 (seen) | PD | ~30k | L | Owner's call. |
| Rosicrucian manifestos (*Fama*, *Confessio*, *Chymical Wedding*) | Vaughan 1652; Foxcroft 1690 | unverified | PD | ~60k | L | |
| *Aradia, or the Gospel of the Witches* | C. G. Leland, 1899 | IA `aradiaorgospelw00lelagoog` (seen) | PD | ~30k | L | Owner's call. Early modern-pagan text, authenticity debated. |
| Wicca (Gardner's Book of Shadows, 1949-50s) | - | - | in copyright / unpublished | - | - | Not possible. |
| Thelema: *The Book of the Law* | Crowley, 1904 (printed 1909, 1913) | unverified | the 1909/1913 printings are PD in the US; OTO asserts rights | ~10k | L | Owner's call. |
| LaVey, *Satanic Bible* (1969) | - | - | in copyright | - | - | Not possible. |
| Scientology, Unification Principle, Raëlian, Eckankar, Falun Gong (*Zhuan Falun* 1994), Jehovah's Witnesses NWT | - | - | in copyright | - | - | Not possible without permission. Falun Gong distributes freely but keeps copyright. |
| Shaker *Holy, Sacred and Divine Roll and Book* (1843) | original | unverified | PD | ~150k | L | |
| Cao Đài, *Thánh Ngôn Hiệp Tuyển* (collected divine messages, 1920s-30s) | none PD English | - | Vietnamese originals: status unclear | ~100k | L | Owner's call. AI from the Vietnamese if the original is clear. |
| Cheondogyo, *Donggyeong Daejeon* (1880s) | none PD English | - | Korean/classical Chinese PD | ~20k | L | AI. |
| Ahmadiyya: Mirza Ghulam Ahmad, *The Teachings of Islam* (1905 English) | 1905 | unverified | PD | ~40k | L | Owner's call (contested within Islam). |
| Universal Sufism: Inayat Khan, *Gayan* (1923) etc. | 1920s | unverified | pre-1931 PD | ~50k | L | |
| Freemasonry: Pike, *Morals and Dogma* (1871) | 1871 | unverified | PD | ~600k | L | Owner's call. Not a religion by its own account. |

---

## 4. Traditions we don't cover at all yet

From the 20 tradition doorways' point of view, these have **no text** on the site today:

- **Mandaeism** (Ginza Rba, Book of John, Qolasta).
- **Manichaeism**.
- **Yazidism**.
- **Druze** and **Alawite** (secret scriptures, so probably a doorway article only).
- **Samaritanism** (the Samaritan Pentateuch, the Chronicle).
- **Shia Islam** (no Shia text at all; tafsir only "coming soon") and **Ismailism**.
- **Bábí** (Persian Bayan).
- **Tibetan Buddhism**, **Zen/Chan** and **Pure Land** (the whole of East Asian and Himalayan Buddhist practice beyond the Lotus and Diamond sutras).
- **Theravada beyond the canon** (Milinda, Visuddhimagga, the chronicles).
- **Vedanta** (Shankara, Ramanuja), **Shakta/Tantra**, **Tamil Shaivism and Vaishnavism** (Tirumurai, Divya Prabandham), **Bhakti poets** (Kabir, Tulsidas, Tukaram, Mirabai) and **Tamil ethics** (Tirukkural).
- **Digambara Jainism** (Kundakunda, Tattvartha).
- **Jewish liturgy, midrash, Kabbalah beyond Sefer Yetzirah**, and **Hasidism**.
- **Protestant Christianity** (confessions, catechisms, prayer book) and **Eastern Orthodox** spirituality (Philokalia, Way of a Pilgrim, liturgy). Also the **Syriac, Coptic and Armenian** churches beyond Ethiopia, and **Christian mysticism** beyond the Cloud and the Imitation.
- **Hermeticism and Neoplatonism** (Corpus Hermeticum, Plotinus, Iamblichus).
- **Sumer**, **Canaan/Ugarit** (only the Mesha Stele), **Hittite religion** (only the treaty) and **Phoenicia**.
- **Celtic religion** beyond the Welsh Mabinogion (Irish myth, Carmina Gadelica).
- **Slavic** and **Baltic** religion.
- **Andean** (Huarochirí), **Aztec/Nahua**, **Taíno**.
- **Haudenosaunee Longhouse** (Handsome Lake).
- **Polynesian/Hawaiian/Māori**.
- **Zulu** and **Akan** (Africa beyond Yoruba tales and Ethiopia), and **Rastafari** (beyond the Kebra Nagast).
- **New religious movements**: Latter Day Saints, Christian Science, Swedenborgian New Church, Theosophy, Cao Đài, Tenrikyo, Cheondogyo.

---

## 5. Needs the owner's decision

1. **New religious movements.** Book of Mormon / D&C / Pearl of Great Price, Science and Health, Swedenborg,
   Theosophy, Aquarian Gospel, Oahspe, Urantia, Kybalion, Aradia, Book of the Law, Circle Seven Koran, Holy Piby,
   Cao Đài, Tenrikyo. All but Urantia (unusual court history) and Cao Đài/Tenrikyo (original-language status) are
   plainly PD. The question is scope and framing: is "the world's scriptures" every living community's scripture,
   or the classical canon? My suggestion: yes to the Book of Mormon set, Science and Health, Swedenborg's main works and
   the Holy Piby, each with the same neutral intro as everything else; hold Urantia, Oahspe and Thelema for now.
2. **Copyrighted modern scriptures: not possible without permission.** LaVey's Satanic Bible, Scientology, the Unification
   Principle, Raëlian books, Eckankar, Falun Gong's Zhuan Falun, Gardnerian Wicca, the Jehovah's Witnesses' New World
   Translation, the Catechism of the Catholic Church, modern Bible translations. A doorway article can describe them;
   their texts can't be shown.
3. **Secret or restricted sacred material.** Druze Epistles of Wisdom, the Alawite Kitab al-Majmu, Aboriginal secret-sacred
   records, some Native American ceremonial texts (Cherokee Sacred Formulas, Navajo chantways, the Code of Handsome Lake).
   They are legally PD, but publishing them goes against the communities' wishes. Suggest: doorway articles for the
   first three; ask or add a clear framing note for the Native American texts.
4. **Non-commercial or no-derivative licences.** Sefaria's CC BY-NC texts (Touger, Tanya, Kehot, Breslov), ETCSL
   (CC BY-NC-SA, share-alike), CBETA Chinese (CC BY-NC-SA), 84000 Tibetan (CC BY-NC-ND: unaltered only). By precedent
   (the Davidson Talmud) NC is fine while the site stays free; ND means showing 84000 exactly as published.
5. **Licence checks to run before import.** The Soncino Zohar (Sefaria says PD; the URAA suggests 2027-2030); Hyamson's
   Mishneh Torah; Nicholson's Masnavi vol. VI (1934); Gaster/Gordon's Ugaritic (1949-50); Jackson's Manichaean texts (1932);
   Senzaki & Reps' Mumonkan (1934); Baynes' Golden Flower (1931); Goddard's Buddhist Bible (1932). The Pyramid Texts and
   Chilam Balam look PD from three independent sources but no one has opened the renewal record itself (a 2-minute check in
   the Stanford Copyright Renewal Database by hand).
6. **Labelled forgeries and contested texts.** Book of Jasher (1840), the Gospel of Barnabas, Iolo's Barddas, the Walam
   Olum, the Book of Veles, Whatahoro's Māori lore. Add with a plain "date and authenticity" note, or leave out.
7. **Liturgy.** The Siddur, Haggadah, Book of Common Prayer, Divine Liturgy and Khorda Avesta are prayer books, not
   chapter-and-verse texts. They need a small reader design decision (sections and rubrics instead of verses).

---

## 6. For the many-languages goal (short)

Several of the sources above already come in other languages, all PD: Schwab's French Yerushalmi (1878-90) and Wünsche's
German Midrash Rabbah (both on Sefaria); Mandelstamm and Soloweyczik's Mishneh Torah; Goldin's English and the German
Kitzur; Lidzbarski's German Ginza; Nicolas' French Bayan; Burnouf's French Bhagavata; the 1829 Spanish Sahagún; Wilhelm's
German Golden Flower; Scholem's German Bahir. For texts we already hold, PD second languages to look for first:
the Qur'an (Kasimirski French 1840, Henning German 1901, Sablukov Russian 1878, Girish Chandra Sen Bengali 1886, Shah
Rafiuddin Urdu), the Gita and Upanishads (Deussen's German 1897; Hindi and Bengali editions), the Dhammapada (Neumann's
German 1893), the Tao Te Ching (Wilhelm German 1911, Julien French 1842), and the Avesta (Darmesteter's French 1892-93).
Where no PD human translation exists, the AX/AT route (labelled AI translations from the original) applies.

---

**Row count:** 353 table rows: 29 held or in progress (section 2) and 324 candidates (section 3; Christianity 47,
Judaism 30, Hinduism 30, Buddhism 25, Indigenous Americas 25, Islam 22, NRMs 21, the rest 4-17 each). Some rows are
bundles (e.g. "NPNF", "APOT vol. 2"), so the number of separate books is higher.

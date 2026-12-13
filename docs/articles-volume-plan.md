# Articles: a foundation in every volume (my brother, Dec 6, hub 779b53f9)

Goal: 2-3 articles in each of the ten volumes before the library grows anywhere else, so every volume has
something to read and the sections link to each other. Still 3 a week (Mon/Wed/Fri 7 AM), each approved the day
before on the hub, and each with one free "Read the book itself" link to Library Across (hub 70070689).

## Where each volume stands (Dec 6)

| Vol | Name | Published | In review | Needs |
|---|---|---|---|---|
| 1 | Pillars of the Soul | 4 | 3 | done |
| 2 | The Sacred Bestiary | 0 | 0 | 2 |
| 3 | Sacred Flora & Harvest | 0 | 0 | 2 |
| 4 | Elements, Cosmos & Geography | 0 | 0 | 2 |
| 5 | Sacred Numbers, Geometry & Objects | 0 | 0 | 2 |
| 6 | Archetypal Figures & Roles | 0 | 1 (if-i-were-the-devil) | 1 |
| 7 | Parables, Myths & Narratives | 1 | 7 (Pop culture deep dives) | done |
| 8 | Sacred Practices & Rituals | 0 | 0 | 2 |
| 9 | Comparative Theology & Metaphysics | 3 | 0 | done |
| 10 | Eschatology & the Afterlife | 0 | 0 | 2 |

13 new articles fill every volume to at least 2: about 4½ weeks at 3 a week.

## Schedule (proposed; topics and order are my brother's to change)

Already set: Mon Dec 7 sanctity-of-rhythm (1), Wed Dec 9 eden-what-if (1), Fri Dec 11 beyond-the-binary (1).
Dec 12 (my brother, hub 70070689): if-i-were-the-devil moves to Mon Jan 18; its Dec 14 slot goes to a volume with no
article yet, so everything below moves up one slot.

Round 1, one in each empty volume:

| Date | Vol | Topic | Free book in our library |
|---|---|---|---|
| Mon Dec 14 | 2 | The serpent: Eden, the bronze serpent, the nagas, Quetzalcoatl, the ouroboros | Aesop or the Panchatantra |
| Wed Dec 16 | 3 | The world tree: Tree of Life, Yggdrasil, the Bodhi tree, the ashvattha | Poetic Edda (Bellows) |
| Fri Dec 18 | 4 | The waters: chaos waters, the flood, baptism, the Ganges | Gilgamesh (Thompson) |
| Mon Dec 21 | 5 | Letters as numbers: gematria, abjad, the Sefer Yetzirah | Sefer Yetzirah (Westcott) |
| Wed Dec 23 | 8 | Fasting: Yom Kippur, Lent, Ramadan, Ekadashi, the middle way | al-Ghazali, Alchemy of Happiness |
| Mon Dec 28 | 10 | The weighing of the soul: Ma'at, Michael's scales, the Mizan, the Chinvat bridge | Book of the Dead |
| Wed Dec 30 | 6 | The shepherd: Abel, David, Krishna the cowherd, the Good Shepherd | Bhagavad Gita or Psalms |

(Fri Dec 25 skipped for Christmas.)

Round 2, the second article in each:

| Date | Vol | Topic (suggested) | Free book |
|---|---|---|---|
| Fri Jan 1 | 6 | The shepherd: Abel, David, Krishna the cowherd, the Good Shepherd | Bhagavad Gita or Psalms |
| Mon Jan 4 | 2 | The dove and the raven: the flood birds, the Spirit, Noah, Odin's ravens | Prose Edda (Anderson) |
| Wed Jan 6 | 3 | Bread and the harvest: manna, the showbread, the Eucharist, the first fruits | Josephus, Antiquities |
| Fri Jan 8 | 4 | The holy mountain: Sinai, Zion, Meru, Olympus, Kailash | Vishnu Purana |
| Mon Jan 11 | 5 | Seven: creation days, the menorah, the chakras, the heavens | Sefer Yetzirah or Enoch |
| Wed Jan 13 | 8 | Pilgrimage: Jerusalem, Mecca, Varanasi, Santiago | Bunyan, The Pilgrim's Progress (add to the library if missing) |
| Fri Jan 15 | 10 | The underworld journey: Inanna, Orpheus, the harrowing of hell, the Bardo | Gilgamesh or Book of the Dead |

Added later (my brother's own topics):

| Date | Vol | Topic | Free book in our library |
|---|---|---|---|
| Mon Jan 18 | 6 | If I were the devil (moved from Dec 14) | (as drafted) |
| Wed Jan 20 | 5 | God and music, a treatise (my brother, Dec 13, hub adb47233): the fifth and the circle of fifths, the comma and temperament, the modes, home and longing; lenses from Pythagoras, Boethius, Kepler, Genesis 1 and John 1, the eighth day, Augustine, Hildegard, Bach, Messiaen; and the cautions. His full prompt is on the ticket. Long ~5,000 words (his 4,000-6,000), Medium and Short as usual | Augustine, Confessions (Pusey): the restless heart (Book 1) and his worry about music in worship (Book 10) |

After that every volume has 2-3, and new articles go wherever the library needs them (and the Pop culture deep
dives keep their own weekly slot in volume 7).

How each is made: he gives facts or a direction (or OKs the topic), I draft all three depths, a fact-check runs,
and the preview goes on the hub the day before for "approved".

## Paintings: three in every article (my brother, Dec 8, hub 8f5d7081: "Lets adopt this strategy of 3 images per each article ... apply to previous articles and plan for future")

- Three paintings per article, each placed inside the section it illustrates (beside the text on a computer, full width
  on a phone), in every depth that has that section (Short can carry two).
- Made on our own PC with FLUX.2 klein 4B (Apache 2.0), offline, house style "warm, muted classical oil, no text, no
  faces"; captioned with one short line about the scene (8-22 words: what it shows and the story, verse or idea in the
  text around it; same caption in every depth), and the build adds "· AI illustration" after it; files in
  `public/article-img/<slug>/<name>.webp`
  (1216x832, about 90 KB each); markdown `![alt](/article-img/<slug>/<name>.webp "caption")` on its own line.
- Symbolic scenes only: no depictions of God or Muhammad, no recognisable faces, nothing gory. Pop-culture articles
  never show a film's or book's characters, creatures, costumes, logos or well-known scenes (copyright): only the
  article's ideas.
- New articles get their three paintings before they are published; one GPU job at a time via heavy-jobs.md.

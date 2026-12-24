# Doorway pages for texts a community keeps secret (built, pending the owner's OK)

Some sacred texts are legally public domain but their community holds them secret or restricted. Publishing
them goes against the community's wishes, and many members find it offensive (docs/missing-texts-gap-list.md,
section 3.19 Aboriginal row, 3.20 Druze and Alawite rows, section 5 item 3). For these the site shows a
**doorway**: a page about the tradition and the text, saying plainly why the text itself isn't here, with links to
respectful sources. No text, no excerpts, no "read it elsewhere" links to leaked copies.

## Which texts

| Tradition | Text | Why a doorway |
|---|---|---|
| Druze | Epistles of Wisdom (Rasa'il al-Hikma) | Read only by initiates, the uqqal; the community asks outsiders not to publish them. |
| Alawite ('Alawi, Nusayri) | Kitab al-Majmu' and the other initiatory texts | Passed on to initiated men only; Salisbury's English (*Journal of the American Oriental Society* vol. 8, 1864-66; the gap list's "1864" is the volume's first year) came from the exposé of a former member (Sulayman al-Adhani). |
| Aboriginal Australian | Secret-sacred (men's and women's) ceremonial material | Restricted by gender, age and initiation; AIATSIS guidelines and many communities ask that it not be published. Spencer and Gillen and similar records stay out. |

Later, on the same pattern, if the owner agrees: some Native American ceremonial texts (Cherokee Sacred Formulas,
Navajo chantways), asking or adding a framing note first (gap list, section 5 item 3). The Navajo Legends and the
Sioux myths already on the shelf are published story collections and stay as they are.

## What a doorway page has

1. **The tradition** in a few plain sentences: who, where, roughly how many, beliefs in outline (from published
   scholarship and the community's own public statements, never from the secret text).
2. **The text**: its name, what is publicly known about it (age, language, size, who may read it), and one plain
   sentence on why it isn't shown: "The community keeps this text for initiates, so Verses Across doesn't publish
   it, though old translations exist." Neutral, no mystery-selling.
3. **Respectful sources**: the community's own public sites where they exist, and standard scholarship (for example
   Druze community organisations' public sites; Yaron Friedman, *The Nusayri-Alawis* (Brill, 2010);
   AIATSIS's *Code of Ethics for Aboriginal and Torres Strait Islander Research*). Every link checked by hand.
4. **Readable neighbours**: what the site does have from or near the tradition (for the Druze, the Ismaili and Sufi
   shelves; for Aboriginal Australia, *Australian Legendary Tales*, a published collection of Euahlayi stories).

## Where it fits

- **Data**: a catalog item with `status: "restricted"` and a `doorway` id instead of `work` and `chapters`
  (src/lib/schema.ts `itemSchema`; validate-data skips it like "coming-soon"). The doorway's words live in
  `data/doorways/<id>.json` (title, tradition, text, sources, neighbours), reviewed like `data/traditions/*.json`.
- **Library menu and All scriptures page**: the item shows with a small "about this text" mark instead of a
  chapter grid, and links to the doorway.
- **Page**: `/read/<doorway-id>` rendered on the server like the work landing pages (src/components/landing-page.tsx),
  with no "Start reading" button and no chapter grid; listed in the sitemap like the other book pages.
- **Tradition pages**: the Druze and Alawite doorways sit under the Islam page's "related traditions" (or a new
  small "Druze" tradition page later, src/lib/tradition-ids.ts + data/traditions/); the Aboriginal one under
  Indigenous (data/traditions/indigenous.json), as a point in an existing section.
- **Ask AI**: catalog_lookup returns the doorway with "restricted: not published at the community's wish"; the
  helper's rule: describe the tradition, never quote or reconstruct the text, and point to the doorway.
- **Tests**: a doorway has no text files, no chapter addresses, no search index entries, and its page has no quote
  longer than a title.

## Order

1. Owner OK on the three texts and the wording of the "why" sentence.
2. Draft the three doorway JSON files; Fable review for accuracy and tone; links checked.
3. Schema + validate-data + the page + menu entries + Ask AI line + tests.

# French interface: glossary and style (Dec 28, 2026)

The French interface (`src/i18n/strings/fr/*.ts`, one `fr` table per area) follows the Spanish one
(docs/i18n-es-glossary.md): Settings > Reading > "Interface language", English by default; `?ui=fr` chooses it from a
link. This page keeps the words consistent. Scripture text is never touched: each version keeps its own language.

## Tone

- Standard French (France and international), plain and warm, like the English: short words, no marketing, no
  exclamation marks.
- **vous**, never tu: "Choisissez vos versions", "Vous ne trouvez pas ?". The usual register for a French app and for a
  reading and scripture site.
- Buttons are infinitives ("Enregistrer", "Rechercher", "Partager"); hints and help are full sentences with vous
  ("Touchez un verset…").
- Sentence case, as in English ("Lecture guidée", not "Lecture Guidée").
- French typography: a non-breaking space (U+00A0, written `\u00a0` in the tables) before `? ! : ;` and `%`, and
  inside « » ("«\u00a0Jean 3:16\u00a0»"). Not inside a Bible reference (3:16) or a shortcut ("(/)").
- Typographic apostrophe ’ (U+2019) everywhere in French text, never '.
- The app's own names keep their English brand: Verses Across, Library Across, KJV+, Strong's (in a sentence: "numéro
  de Strong", "numéros de Strong").
- Numbers and placeholders stay as written: `{n}`, `{name}`. Plurals use the `key.one` / `key.other` pair, but French
  takes **one for 0 and 1** ("0 nouveau", "1 nouveau") and other for 2 and up, so every `.one` line must read right with
  n = 0 too ("0 membre a lu aujourd’hui").
- Avoid lines that change with the reader's gender ("Là où j’en étais", not "Là où je me suis arrêté"; "Bon retour", not
  "Content de vous revoir").
- Keep the English symbols: —, ·, →, ‹ ›, ✓, ★, ☰, ….

## Bible book names (as in the Louis Segond 1910)

Chrome only (menu, titles, "Aller à Jean 3:16"). Names as in the Louis Segond 1910, the French Bible we carry, with
modern accented capitals (Ésaïe, Ézéchiel, Éphésiens, where the 1910 printing writes Esaïe, Ezéchiel, Ephésiens):
Genèse, Exode, Lévitique, Nombres, Deutéronome, Josué, Juges, Ruth, 1-2 Samuel, 1-2 Rois, 1-2 Chroniques, Esdras,
Néhémie, Esther, Job, Psaumes (chapter: "Psaume 23"), Proverbes, Ecclésiaste, Cantique des cantiques, Ésaïe, Jérémie,
Lamentations, Ézéchiel, Daniel, Osée, Joël, Amos, Abdias, Jonas, Michée, Nahum, Habakuk, Sophonie, Aggée, Zacharie,
Malachie; Matthieu, Marc, Luc, Jean, Actes (Segond: "Actes des apôtres"), Romains, 1-2 Corinthiens, Galates,
Éphésiens, Philippiens, Colossiens, 1-2 Thessaloniciens, 1-2 Timothée, Tite, Philémon, Hébreux, Jacques, 1-2 Pierre,
1-3 Jean, Jude, Apocalypse. Ancien Testament, Nouveau Testament.

The Deuterocanon (not in the Segond 1910) takes the usual French Catholic names, as our own AI French Deuterocanon in
Segond's style is named: Tobie, Judith, Sagesse, Siracide, Baruch, 1-2 Maccabées.
Other works keep their catalog (English) names for now. Traditions (Christianisme, Judaïsme, Islam, Bouddhisme…) and
the menu's group and layer rows (Canon catholique, Hors du canon) are in `src/i18n/books-fr.ts`; every other shelf
(Torah (Pentateuque), Coran, Homère, Romans classiques…) is in `src/i18n/shelves.ts`.

## Glossary

| English | French | Note |
|---|---|---|
| Home | Accueil | |
| Menu | Menu | |
| Settings | Paramètres | not "Réglages" for the panel; "Réglages du texte" for Text settings |
| More | Plus | |
| Search | Rechercher (verb), Recherche (noun) | the short labels (bar, tab) use "Recherche" |
| My Study | Mon étude | |
| Guided reading | Lecture guidée | Guided (short) = Guidée |
| Plan, reading plan | Plan, plan de lecture | |
| Study path | Parcours d’étude | |
| Theme | Thème | |
| Article | Article | |
| Study lab | Laboratoire d’étude (short: Laboratoire) | |
| Progress | Progrès | "progression" in running text ("la progression de lecture") |
| Level | Niveau | |
| Streak | Série | |
| Badge | Badge | |
| Group, study group | Groupe, groupe d’étude | |
| Read together | Lire ensemble | |
| Library | Bibliothèque | |
| Scriptures | Écritures | lower case for "mes écritures", "les écritures du monde" |
| Shelf | Rayon | not "étagère" |
| Tradition | Tradition | |
| Book, chapter, verse | Livre, chapitre, verset | "chap." in a count |
| Version, translation | Version, traduction | |
| Language | Langue | |
| Interface language | Langue de l’interface | |
| Original language | Langue originale | |
| Original-word numbers | Numéros des mots originaux | |
| Word study | Étude des mots | |
| Cross references, related verses | Références croisées, versets liés | |
| Commentary | Commentaire | |
| Note | Note | |
| Highlight (noun / verb) | Surlignage / Surligner | |
| Favorite | Favori, favoris | |
| Study later | À étudier plus tard | |
| Bookmark | Signet | |
| Copy, share | Copier, partager | |
| Copied | Copié | toast |
| Saved | Enregistré | toast |
| Listen, read aloud | Écouter, lire à voix haute | the player = le lecteur audio |
| Ask (the helper) | Demander (à l’assistant) | helper = assistant |
| Prompt (for ChatGPT, Claude) | Question | |
| Feedback | Avis | "Envoyer un avis" |
| Tour | Visite | "Faire la visite" |
| Layout | Disposition (Settings: Mise en page) | Columns = Colonnes, Stacked = Empilé |
| Setup (saved set of versions) | Configuration | |
| Width | Largeur | |
| Text size | Taille du texte | |
| Font | Police | |
| Line spacing | Interligne | |
| Contrast | Contraste | |
| Alignment | Alignement | |
| Colours | Couleurs | |
| Look | Apparence | |
| Light / Dark | Clair / Sombre | |
| Zoom | Zoom | Zoom in / out = Zoomer / Dézoomer |
| Swipe | Balayer, balayage | |
| Simple / Advanced (mode) | Simple / Avancé | Mode = Mode |
| Private mode | Mode privé | |
| Offline | Hors ligne | |
| Download | Télécharger, téléchargement | |
| Install (the app) | Installer | |
| Add | Ajouter | |
| Off (a switch, a setting) | Désactivé | on = activé |
| Across (the traditions, the books) | à travers les traditions, dans plusieurs religions | say it naturally per sentence |
| Notification | Notification | |
| Verse of the day | Verset du jour | |
| Coming soon | Bientôt | |
| Close, Cancel, Done | Fermer, Annuler, Terminé | OK where English says OK |
| Back | Retour | |
| Next, Previous (chapter) | Suivant, Précédent | |
| Show / Hide | Afficher / Masquer | |
| Clear | Effacer | |
| Reset | Rétablir | "Rétablir les valeurs par défaut" |
| Rename, Delete | Renommer, Supprimer | |
| Undo | Annuler | |
| Contents | Sommaire | |
| Tap / Click | Toucher / Cliquer | |
| Email | E-mail | |

## What is and isn't extracted (Dec 28)

Same scope as Spanish. Extracted (every table): the top bar, the menu and library list, the reader's toolbar and quick
controls (controls.tsx), the verse menu, the version picker, Settings, the front door, Home's main cards, search, the
phone's bottom tabs and More sheet, panel headers, the Listen buttons, the original-word numbers (Strong's) switch and
its hints, the AI gap-fill note and offer (the note's own text stays English), the most common empty states and toasts.
aria-labels and titles too. The front door's "Read the Bible" opens John 1 in la Louis Segond 1910 (LSG 1910) for a French
interface (since Dec 28; front-door.ts BIBLE_VERSION_UI), and its line and hint say so.

Since Dec 28 also: the reader's versions chip, "Aa" button and table labels, the swipe hint, the "AI translation" badge
over a column, the end-of-chapter "Sources & credits" and "Appears in themes", the "Lost? Ask me." bubble, language
names in the versions list (books-fr.ts, else the browser's `Intl.DisplayNames`), and every shelf name (`shelves.ts`).

Not extracted (stay English): articles and their reader, About / info / help pages, the Study lab and its views, the
catalog's texts ("about" notes; theme names after "Appears in themes"), doorway pages, study paths,
themes, people, the helper's replies, group chat, the print view, page titles and metadata (SEO is English until real
`/fr/` pages exist), and every other component not named above. `scripts/test-i18n.mts` lists each table's coverage.

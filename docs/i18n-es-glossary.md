# Spanish interface: glossary and style (Dec 28, 2026)

The Spanish interface (`src/i18n/strings/*.ts`, the `es` tables) is on for everyone since Dec 28 (it shipped dark
first): Settings > Reading > "Interface language", English by default; `?ui=es` / `?ui=en` choose from a link. This page
keeps the words consistent. Scripture text is never
touched: each version keeps its own language.

## Tone

- Neutral Latin-American Spanish, plain and warm, like the English: short words, no marketing, no exclamation marks.
- **tú**, never usted or vos: "Elige tus versiones", "¿No lo encuentras?".
- Buttons are infinitives ("Guardar", "Buscar", "Compartir"); hints and help are full sentences in tú.
- Sentence case, as in English ("Lectura guiada", not "Lectura Guiada"). Opening ¿ and ¡ always.
- Typographic quotes as in English (“ ”); the app's own names keep their English brand: Verses Across, Library Across,
  KJV+, Strong's.
- Numbers and placeholders stay as written: `{n}`, `{name}`. Plurals use the same one/other split as English
  (`key.one`, `key.other`).

## Bible book names (modern Spanish, mostly as in the Reina-Valera)

Chrome only (menu, titles, "Ir a Juan 3:16"): `src/i18n/books-es.ts`. Génesis, Éxodo, Levítico, Números, Deuteronomio,
Josué, Jueces, Rut, 1-2 Samuel, 1-2 Reyes, 1-2 Crónicas, Esdras, Nehemías, Ester, Job, Salmos (chapter: "Salmo 23"),
Proverbios, Eclesiastés, Cantares, Isaías, Jeremías, Lamentaciones, Ezequiel, Daniel, Oseas, Joel, Amós, Abdías, Jonás,
Miqueas, Nahúm, Habacuc, Sofonías, Hageo, Zacarías, Malaquías; Mateo, Marcos, Lucas, Juan, Hechos, Romanos,
1-2 Corintios, Gálatas, Efesios, Filipenses, Colosenses, 1-2 Tesalonicenses, 1-2 Timoteo, Tito, Filemón, Hebreos,
Santiago, 1-2 Pedro, 1-3 Juan, Judas, Apocalipsis. Where the 1909 printing spells a name the older way (Ruth, Esther, Haggeo, Nahum), the modern form is used, as later
Reina-Valera revisions do. The Deuterocanon (not in the RVR 1909) takes the usual Spanish
Catholic names: Tobías, Judit, Sabiduría, Eclesiástico, Baruc, 1-2 Macabeos. Antiguo Testamento, Nuevo Testamento.
Other works keep their catalog (English) names for now.
Traditions (Cristianismo, Judaísmo…) and the menu's group and layer rows (Canon católico, Fuera del canon) are in the
same file. Every other shelf (Torá, Corán, Homero, Novelas clásicas...) is in `src/i18n/shelves.ts`, beside its
Portuguese and French names (Dec 28).

## Glossary

| English | Spanish | Note |
|---|---|---|
| Home | Inicio | |
| Menu | Menú | |
| Settings | Ajustes | not "Configuración" (that is a saved setup) |
| More | Más | |
| Search | Buscar (verb), Búsqueda (noun) | |
| My Study | Mi estudio | |
| Guided reading | Lectura guiada | Guided (short) = Guiado |
| Plan, reading plan | Plan, plan de lectura | |
| Study path | Ruta de estudio | |
| Theme | Tema | |
| Article | Artículo | |
| Study lab | Laboratorio de estudio (short: Laboratorio) | |
| Progress | Progreso | |
| Level | Nivel | |
| Streak | Racha | |
| Badge | Insignia | |
| Group, study group | Grupo, grupo de estudio | |
| Read together | Leer juntos | |
| Library | Biblioteca | |
| Scriptures | Escrituras | |
| Shelf | Estante | |
| Tradition | Tradición | |
| Book, chapter, verse | Libro, capítulo, versículo | |
| Version, translation | Versión, traducción | |
| Language | Idioma | not "lengua" |
| Interface language | Idioma de la interfaz | |
| Original language | Idioma original | |
| Word study | Estudio de palabras | |
| Cross references, related verses | Referencias cruzadas, versículos relacionados | |
| Commentary | Comentario | |
| Note | Nota | |
| Highlight (noun / verb) | Resaltado / Resaltar | |
| Favorite | Favorito | |
| Bookmark | Marcador | |
| Copy, share | Copiar, compartir | |
| Copied | Copiado | toast |
| Saved | Guardado | toast |
| Listen, read aloud | Escuchar, leer en voz alta | |
| Ask (the helper) | Preguntar (al asistente) | helper = asistente |
| Feedback | Comentarios | "Enviar comentarios" |
| Tour | Recorrido | "Hacer el recorrido" |
| Layout | Diseño | Columns = Columnas, Stacked = Apilado |
| Width | Ancho | |
| Text size | Tamaño del texto | |
| Font | Tipo de letra | |
| Line spacing | Interlineado | |
| Contrast | Contraste | |
| Alignment | Alineación | |
| Colours | Colores | |
| Look | Aspecto | |
| Light / Dark | Claro / Oscuro | |
| Zoom | Zoom | |
| Simple / Advanced (mode) | Sencillo / Avanzado | Mode = Modo |
| Private mode | Modo privado | |
| Offline | Sin conexión | |
| Download | Descargar, descarga | |
| Install (the app) | Instalar | |
| Add | Agregar | not "añadir" (Latin American usage) |
| Off (a switch, a setting) | Desactivado | not "apagado" |
| Across (the traditions, the books) | en todas las tradiciones, en distintos libros | not a word-for-word "entre"; say it naturally per sentence |
| Notification | Notificación | |
| Verse of the day | Versículo del día | |
| Coming soon | Muy pronto | |
| Close, Cancel, Done | Cerrar, Cancelar, Listo | |
| Back | Atrás | |
| Next, Previous (chapter) | Siguiente, Anterior | |
| Show all / Show less | Mostrar todo / Mostrar menos | |
| Clear | Borrar | |
| Reset | Restablecer | |
| Rename, Delete | Cambiar nombre, Eliminar | |
| Undo | Deshacer | |
| Contents | Contenido | |

## What is and isn't extracted (Dec 28)

Extracted (both tables): the top bar, the menu and library list, the reader's toolbar and quick controls
(controls.tsx), the verse menu, the version picker, Settings, the front door, Home's main cards, search, the phone's
bottom tabs and More sheet, panel headers, the Listen buttons, the original-word numbers (Strong's) switch and its
hints, the AI gap-fill note and offer (the note's own text stays English), the most common empty states and toasts.
Since Dec 28 also: the reader's versions chip, "Aa" button and table labels, the swipe hint, the "AI translation" badge
over a column, the end-of-chapter "Sources & credits" and "Appears in themes", the "Lost? Ask me." bubble, language
names in the versions list and colours list (`languageHeading`; languages beyond the tables come from the browser's
`Intl.DisplayNames`), and every shelf name (`shelves.ts`).
aria-labels and titles too. The front door's "Read the Bible" opens John 1 in la Reina-Valera 1909 (RVR 1909) for a Spanish
interface (since Dec 28; front-door.ts BIBLE_VERSION_UI), and its line and hint say so.

Not extracted (stay English): articles and their reader, About / info / help pages, the Study lab and its views, the
catalog's texts (tradition and shelf names other than the Bible's, "about" notes), doorway pages, study paths,
themes, people, the helper's replies, group chat, the print view, page titles and metadata (SEO is English until real
`/es/` pages exist), and every other component not named above. `scripts/test-i18n.mts` lists each table's coverage.

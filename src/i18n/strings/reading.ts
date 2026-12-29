/** The reader's own words beyond its bar: the versions chip, the swipe hint, the AI badge, the table's labels and titles, the end of a chapter, and the Ask bubble (Dec 28). See src/i18n/index.ts. */
export const en = {
  // The versions chip and the text settings button (reader.tsx)
  "reader.versionsLabel": "Versions: {list}. Change versions and languages",
  "reader.textSettingsTitle": "Text size, columns or stacked, width, alignment and colours",
  // Swiping to the next chapter
  "reader.swipeKeep": "Keep swiping",
  "reader.swipeLetGo": "Let go to open",
  // A version's label over its column
  "reader.aiBadge": "AI translation",
  // Labels for screen readers, and titles on hover
  "reader.breadcrumb": "Where this book sits",
  "reader.chapterNav": "Chapter navigation",
  "reader.parallel": "Parallel versions",
  "reader.headTitle": "Heading, not a numbered verse",
  "reader.notPresent": "Not present in this version",
  "reader.joinedTitle": "This version prints this verse together with an earlier one",
  "reader.joinedV": "joined with v. {v}",
  "reader.joinedRef": "joined with {ref}",
  // A verse's own numbering, and a column that failed
  "reader.numbered": "Numbered {n} in {abbr}",
  "reader.asOne": "{abbr} prints these verses as one",
  "reader.aiComing": "an AI translation into {lang} is coming",
  "reader.loadFailed": "Couldn’t load ({msg}).",
  "reader.retry": "Retry",
  // The end of a chapter
  "reader.themes": "Appears in themes:",
  "reader.credits": "Sources & credits: {list}",
  "reader.source": "Source",
  // Under an AI translation's credit: the methods page (/about/ai-translations, English only)
  "reader.aiMethods": "How we make our AI translations",
  // The one-time bubble by the Ask button (ai-button.tsx; helper-showcase.ts HINT_TEXT)
  "ask.hint": "Lost? Ask me. I'll pull it up.",
  "ask.hintClose": "Close the tip",
} as const satisfies Record<string, string>;

export const es: Partial<Record<keyof typeof en, string>> = {
  // The versions chip and the text settings button (reader.tsx)
  "reader.versionsLabel": "Versiones: {list}. Cambiar versiones e idiomas",
  "reader.textSettingsTitle": "Tamaño del texto, columnas o apilado, ancho, alineación y colores",
  // Swiping to the next chapter
  "reader.swipeKeep": "Sigue deslizando",
  "reader.swipeLetGo": "Suelta para abrir",
  // A version's label over its column
  "reader.aiBadge": "Traducción con IA",
  // Labels for screen readers, and titles on hover
  "reader.breadcrumb": "Dónde está este libro",
  "reader.chapterNav": "Navegación entre capítulos",
  "reader.parallel": "Versiones en paralelo",
  "reader.headTitle": "Encabezado, no un versículo numerado",
  "reader.notPresent": "No está en esta versión",
  "reader.joinedTitle": "Esta versión imprime este versículo junto con uno anterior",
  "reader.joinedV": "unido al v. {v}",
  "reader.joinedRef": "unido a {ref}",
  // A verse's own numbering, and a column that failed
  "reader.numbered": "Número {n} en {abbr}",
  "reader.asOne": "{abbr} imprime estos versículos como uno solo",
  "reader.aiComing": "pronto habrá una traducción con IA al {lang}",
  "reader.loadFailed": "No se pudo cargar ({msg}).",
  "reader.retry": "Reintentar",
  // The end of a chapter
  "reader.themes": "Aparece en los temas:",
  "reader.credits": "Fuentes y créditos: {list}",
  "reader.source": "Fuente",
  "reader.aiMethods": "Cómo hacemos nuestras traducciones con IA (en inglés)",
  // The one-time bubble by the Ask button
  "ask.hint": "¿Perdido? Pregúntame y te lo muestro.",
  "ask.hintClose": "Cerrar el consejo",
};

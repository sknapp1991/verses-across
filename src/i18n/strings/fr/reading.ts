/** The reader's own words beyond its bar, in French (docs/i18n-fr-glossary.md). */
import type { en } from "../reading";
export const fr: Partial<Record<keyof typeof en, string>> = {
  // The versions chip and the text settings button (reader.tsx)
  "reader.versionsLabel": "Versions\u00a0: {list}. Changer de versions et de langues",
  "reader.textSettingsTitle": "Taille du texte, colonnes ou empilé, largeur, alignement et couleurs",
  // Swiping to the next chapter
  "reader.swipeKeep": "Continuez à glisser",
  "reader.swipeLetGo": "Relâchez pour ouvrir",
  // A version's label over its column
  "reader.aiBadge": "Traduction par IA",
  // Labels for screen readers, and titles on hover
  "reader.breadcrumb": "Où se trouve ce livre",
  "reader.chapterNav": "Navigation entre chapitres",
  "reader.parallel": "Versions en parallèle",
  "reader.headTitle": "Titre, pas un verset numéroté",
  "reader.notPresent": "Absent de cette version",
  "reader.joinedTitle": "Cette version imprime ce verset avec un verset précédent",
  "reader.joinedV": "joint au v. {v}",
  "reader.joinedRef": "joint à {ref}",
  // A verse's own numbering, and a column that failed
  "reader.numbered": "Numéroté {n} dans {abbr}",
  "reader.asOne": "{abbr} imprime ces versets en un seul",
  "reader.aiComing": "une traduction par IA en {lang} arrive bientôt",
  "reader.loadFailed": "Impossible de charger ({msg}).",
  "reader.retry": "Réessayer",
  // The end of a chapter
  "reader.themes": "Dans les thèmes\u00a0:",
  "reader.credits": "Sources et crédits\u00a0: {list}",
  "reader.source": "Source",
  "reader.aiMethods": "Comment nous faisons nos traductions par IA (en anglais)",
  // The one-time bubble by the Ask button
  "ask.hint": "Perdu\u00a0? Demandez-moi, je vous le montre.",
  "ask.hintClose": "Fermer l’astuce",
};

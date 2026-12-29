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
  // Translator's notes on AI translations (translation-notes.tsx); the notes themselves stay in their own language
  "tn.mark": "Note du traducteur (faite par IA) sur le verset {v}",
  "tn.markChapter": "Note du traducteur (faite par IA) sur la note de ce chapitre",
  "tn.title": "Note du traducteur (faite par IA)",
  "tn.chapterNote": "note du chapitre",
  "tn.source": "Source\u00a0:",
  "tn.wrote": "Nous avons écrit\u00a0:",
  "tn.others": "D’autres façons de le rendre\u00a0:",
  "tn.leaveOut": "l’omettre",
  "tn.why": "Pourquoi\u00a0:",
  "tn.earlier": "Brouillon précédent\u00a0:",
  "tn.earlierNone": "rien à cet endroit",
  "tn.made.draft": "Faite par IA pendant la rédaction. Aucun traducteur humain ne l’a vérifiée.",
  "tn.made.review": "Faite par IA pendant la relecture. Aucun traducteur humain ne l’a vérifiée.",
  "tn.made.both": "Faite par IA pendant la rédaction et la relecture. Aucun traducteur humain ne l’a vérifiée.",
  "tn.made.xfam": "Faite par IA pendant une vérification par un second modèle d’IA. Aucun traducteur humain ne l’a vérifiée.",
  "tn.made.all": "Faite par IA pendant la rédaction et la relecture, avec une vérification par un second modèle d’IA. Aucun traducteur humain ne l’a vérifiée.",
  "tn.madeBy.draft": "Faite par IA ({model}) pendant la rédaction. Aucun traducteur humain ne l’a vérifiée.",
  "tn.madeBy.review": "Faite par IA ({model}) pendant la relecture. Aucun traducteur humain ne l’a vérifiée.",
  "tn.madeBy.both": "Faite par IA ({model}) pendant la rédaction et la relecture. Aucun traducteur humain ne l’a vérifiée.",
  "tn.madeBy.xfam": "Faite par IA ({model}) pendant une vérification par un second modèle d’IA. Aucun traducteur humain ne l’a vérifiée.",
  "tn.madeBy.all": "Faite par IA ({model}) pendant la rédaction et la relecture, avec une vérification par un second modèle d’IA. Aucun traducteur humain ne l’a vérifiée.",
  "tn.kind.variant": "Autre leçon",
  "tn.kind.correction": "Correction",
  "tn.kind.ruling": "Décision",
  "tn.kind.key-term": "Mot clé",
  "tn.kind.source-note": "Sur la source",
};

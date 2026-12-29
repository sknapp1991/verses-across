/** The reader's own words beyond its bar, in Brazilian Portuguese (docs/i18n-pt-glossary.md). */
import type { en } from "../reading";
export const pt: Partial<Record<keyof typeof en, string>> = {
  // The versions chip and the text settings button (reader.tsx)
  "reader.versionsLabel": "Versões: {list}. Mudar versões e idiomas",
  "reader.textSettingsTitle": "Tamanho do texto, colunas ou empilhado, largura, alinhamento e cores",
  // Swiping to the next chapter
  "reader.swipeKeep": "Continue deslizando",
  "reader.swipeLetGo": "Solte para abrir",
  // A version's label over its column
  "reader.aiBadge": "Tradução por IA",
  // Labels for screen readers, and titles on hover
  "reader.breadcrumb": "Onde fica este livro",
  "reader.chapterNav": "Navegação entre capítulos",
  "reader.parallel": "Versões em paralelo",
  "reader.headTitle": "Título, não um versículo numerado",
  "reader.notPresent": "Não está nesta versão",
  "reader.joinedTitle": "Esta versão imprime este versículo junto com um anterior",
  "reader.joinedV": "junto com o v. {v}",
  "reader.joinedRef": "junto com {ref}",
  // A verse's own numbering, and a column that failed
  "reader.numbered": "Número {n} em {abbr}",
  "reader.asOne": "{abbr} imprime estes versículos como um só",
  "reader.aiComing": "em breve, uma tradução por IA para o {lang}",
  "reader.loadFailed": "Não foi possível carregar ({msg}).",
  "reader.retry": "Tentar de novo",
  // The end of a chapter
  "reader.themes": "Aparece nos temas:",
  "reader.credits": "Fontes e créditos: {list}",
  "reader.source": "Fonte",
  "reader.aiMethods": "Como fazemos nossas traduções por IA (em inglês)",
  // The one-time bubble by the Ask button
  "ask.hint": "Perdido? Pergunte e eu mostro para você.",
  "ask.hintClose": "Fechar a dica",
  // Translator's notes on AI translations (translation-notes.tsx); the notes themselves stay in their own language
  "tn.mark": "Nota do tradutor (feita por IA) sobre o versículo {v}",
  "tn.markChapter": "Nota do tradutor (feita por IA) sobre a nota deste capítulo",
  "tn.title": "Nota do tradutor (feita por IA)",
  "tn.chapterNote": "nota do capítulo",
  "tn.source": "Fonte:",
  "tn.wrote": "Escrevemos:",
  "tn.others": "Outras formas de traduzir:",
  "tn.leaveOut": "omitir",
  "tn.why": "Por quê:",
  "tn.earlier": "Rascunho anterior:",
  "tn.earlierNone": "não havia nada",
  "tn.made.draft": "Feita por IA durante a redação. Nenhum tradutor humano a verificou.",
  "tn.made.review": "Feita por IA durante a revisão. Nenhum tradutor humano a verificou.",
  "tn.made.both": "Feita por IA durante a redação e a revisão. Nenhum tradutor humano a verificou.",
  "tn.made.xfam": "Feita por IA durante uma verificação por um segundo modelo de IA. Nenhum tradutor humano a verificou.",
  "tn.made.all": "Feita por IA durante a redação e a revisão, com uma verificação por um segundo modelo de IA. Nenhum tradutor humano a verificou.",
  "tn.madeBy.draft": "Feita por IA ({model}) durante a redação. Nenhum tradutor humano a verificou.",
  "tn.madeBy.review": "Feita por IA ({model}) durante a revisão. Nenhum tradutor humano a verificou.",
  "tn.madeBy.both": "Feita por IA ({model}) durante a redação e a revisão. Nenhum tradutor humano a verificou.",
  "tn.madeBy.xfam": "Feita por IA ({model}) durante uma verificação por um segundo modelo de IA. Nenhum tradutor humano a verificou.",
  "tn.madeBy.all": "Feita por IA ({model}) durante a redação e a revisão, com uma verificação por um segundo modelo de IA. Nenhum tradutor humano a verificou.",
  "tn.kind.variant": "Outra leitura",
  "tn.kind.correction": "Correção",
  "tn.kind.ruling": "Decisão",
  "tn.kind.key-term": "Termo-chave",
  "tn.kind.source-note": "Sobre a fonte",
};

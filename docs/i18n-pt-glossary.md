# Portuguese (Brazil) interface: glossary and style (Dec 28, 2026)

The Brazilian Portuguese interface (`src/i18n/strings/pt/*.ts`, the `pt` tables, one file per area beside the English
and Spanish ones) follows the Spanish one (docs/i18n-es-glossary.md): Settings > Reading > "Interface language".
This page keeps the words consistent. Scripture text is never touched: each version keeps its own language.

## Tone

- Brazilian Portuguese, plain and warm, like the English: short words, no marketing, no exclamation marks.
- **você** (verbs in the third person), never tu: "Escolha suas versões", "Não encontrou?".
- Buttons are infinitives ("Salvar", "Buscar", "Compartilhar"); hints and help are full sentences with você.
- Sentence case, as in English ("Leitura guiada", not "Leitura Guiada").
- Typographic quotes as in English (“ ”); the app's own names keep their English brand: Verses Across, Library Across,
  KJV+, Strong's. A site name takes the masculine article: "do Verses Across", "no {site}".
- A version's abbreviation takes the feminine article (a versão, a Bíblia): "a KJV", "na {abbr}", "Ler na {name}".
- Numbers and placeholders stay as written: `{n}`, `{name}`. Plurals use `key.one` and `key.other`, but Portuguese
  picks **one for 0 and 1** (CLDR: i = 0 or 1) and other for 2 and up, so every `.one` line must read right with
  n = 0 as well as n = 1 ("{n} novo", "{n} leu hoje").
- Watch the contractions: "em + a" is "na", "de + o" is "do". A placeholder that brings its own article (the Strong's
  hint's `{list}`: "a Bíblia inglesa e os textos em grego e hebraico") goes after a word that doesn't contract
  ("Disponível para {list}"), never after "em" or "de".

## Bible book names (as in the Bíblia Livre)

Chrome only (menu, titles, "Ir para João 3:16"): names as in the Bíblia Livre (2018, an update of Almeida 1819), the
Portuguese Bible we carry, in current spelling. Gênesis, Êxodo, Levítico, Números, Deuteronômio, Josué, Juízes,
Rute, 1-2 Samuel, 1-2 Reis, 1-2 Crônicas, Esdras, Neemias, Ester, Jó, Salmos (chapter: "Salmo 23"), Provérbios,
Eclesiastes, Cantares, Isaías, Jeremias, Lamentações, Ezequiel, Daniel, Oseias, Joel, Amós, Obadias, Jonas, Miqueias,
Naum, Habacuque, Sofonias, Ageu, Zacarias, Malaquias; Mateus, Marcos, Lucas, João, Atos, Romanos, 1-2 Coríntios,
Gálatas, Efésios, Filipenses, Colossenses, 1-2 Tessalonicenses, 1-2 Timóteo, Tito, Filemom, Hebreus, Tiago,
1-2 Pedro, 1-3 João, Judas, Apocalipse. The Deuterocanon (not in the Bíblia Livre) takes the usual Brazilian
Catholic names: Tobias, Judite, Sabedoria, Eclesiástico, Baruc, 1-2 Macabeus. Antigo Testamento, Novo Testamento.
Other works keep their catalog (English) names for now. Traditions (Cristianismo, Judaísmo, Islã, Budismo…) and the
menu's group and layer rows (Cânon católico, Além do cânon) follow the same rule as Spanish.

## Glossary

| English | Portuguese | Note |
|---|---|---|
| Home | Início | |
| Menu | Menu | |
| Settings | Configurações | so a saved setup is a "predefinição" |
| Saved setup | Predefinição (Predefinições salvas) | not "configuração" (that is Settings) |
| More | Mais | |
| Search | Buscar (verb), Busca (noun) | not "pesquisar" |
| My Study | Meu estudo | |
| Guided reading | Leitura guiada | Guided (short) = Guiado |
| Plan, reading plan | Plano, plano de leitura | |
| Study path | Trilha de estudo | |
| Theme | Tema | |
| Article | Artigo | essays = textos |
| Study lab | Laboratório de estudo (short: Laboratório) | |
| Progress | Progresso | |
| Level | Nível | |
| Streak | Sequência | |
| Badge | Medalha | |
| Group, study group | Grupo, grupo de estudo | |
| Read together | Ler juntos | |
| Library | Biblioteca | |
| Scriptures | Escrituras | |
| Shelf | Estante | |
| Tradition | Tradição | |
| Book, chapter, verse | Livro, capítulo, versículo | passage = passagem |
| Version, translation | Versão, tradução | |
| Language | Idioma | not "língua" |
| Interface language | Idioma da interface | |
| Original language | Idioma original | |
| Word study | Estudo de palavras | |
| Cross references, related verses | Referências cruzadas, versículos relacionados | |
| Commentary | Comentário | |
| Note | Nota | |
| Highlight (noun / verb) | Destaque / Destacar | not "grifar"; so a look's accent colour is "Cor principal" |
| Favorite | Favorito | |
| Bookmark | Marcador | |
| Copy, share | Copiar, compartilhar | |
| Copied | Copiado | toast |
| Saved | Salvo | toast |
| Listen, read aloud | Ouvir, ler em voz alta | player = player |
| Ask (the helper) | Perguntar (ao assistente) | helper = assistente |
| Feedback | Comentários | "Enviar comentários" |
| Tour | Tour | "Fazer o tour" |
| Layout | Layout | Columns = Colunas, Stacked = Empilhado |
| View | Visualização | |
| Width | Largura | |
| Text size | Tamanho do texto | |
| Font | Fonte | |
| Line spacing | Espaçamento entre linhas | |
| Contrast | Contraste | |
| Alignment | Alinhamento | |
| Colours | Cores | |
| Look | Aparência | |
| Light / Dark | Claro / Escuro | |
| Zoom | Zoom | |
| Simple / Advanced (mode) | Simples / Avançado | Mode = Modo |
| Private mode | Modo privado | |
| Offline | Offline | |
| Device | Aparelho | phone = celular |
| Screen | Tela | |
| Download | Baixar, download | |
| Install (the app) | Instalar | app = app |
| Add | Adicionar | |
| Off (a switch, a setting) | Desativado | |
| Across (the traditions, the books) | em todas as tradições, que atravessam os livros | say it naturally per sentence |
| Notification | Notificação | |
| Verse of the day | Versículo do dia | |
| Coming soon | Em breve | |
| Close, Cancel, Done | Fechar, Cancelar, Concluído | |
| Back | Voltar | |
| Next, Previous (chapter) | Próximo, Anterior | |
| Show all / Show less | Mostrar tudo / Mostrar menos | |
| Clear | Limpar | |
| Reset | Restaurar (o padrão) | |
| Rename, Delete | Renomear, Excluir | |
| Undo | Desfazer | |
| Contents | Sumário | |
| Email | E-mail | |

## What is and isn't extracted (Dec 28)

The same scope as Spanish. Extracted (the `pt` tables): the top bar, the menu and library list, the reader's toolbar
and quick controls (controls.tsx), the verse menu, the version picker, Settings, the front door, Home's main cards,
search, the phone's bottom tabs and More sheet, panel headers, the Listen buttons, the original-word numbers
(Strong's) switch and its hints, the AI gap-fill note and offer (the note's own text stays English), the most common
empty states and toasts. aria-labels and titles too. The front door's "Read the Bible" opens John 1 in a Bíblia Livre (BLIVRE) for a Portuguese interface (since Dec 28; front-door.ts
BIBLE_VERSION_UI), and its line and hint say so.

Since Dec 28 also: the reader's versions chip, "Aa" button and table labels, the swipe hint, the "AI translation" badge
over a column, the end-of-chapter "Sources & credits" and "Appears in themes", the "Lost? Ask me." bubble, language
names in the versions list (books-pt.ts, else the browser's `Intl.DisplayNames`), and every shelf name (`shelves.ts`).

Not extracted (stay English): articles and their reader, About / info / help pages, the Study lab and its views, the
catalog's texts ("about" notes; theme names after "Appears in themes"), doorway pages, study paths,
themes, people, the helper's replies, group chat, the print view, page titles and metadata (SEO is English until real
`/pt/` pages exist), and every other component not named above. `scripts/test-i18n.mts` lists each table's coverage.

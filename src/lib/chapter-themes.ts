/**
 * Which chapters have themes, as the reader learns them (hub af30dc19): the chapter's page comes with the themes its
 * verses are in (found by the server: landing-server.ts chapterThemeLinks, the reader's "Appears in themes" line), and
 * ReaderView notes here whether there were any. The verse menu reads it to show "Themes in this chapter" only when the
 * chapter has some, without loading /themes/refs.json itself. In memory only (this visit, this tab); a chapter not
 * seen yet reads as unknown, and the menu leaves the row out.
 */
const known = new Map<string, boolean>();

/** `chapter`: "bible/jhn/3". */
export function noteChapterThemes(chapter: string, has: boolean) {
  known.set(chapter, has);
}

/** true or false once the reader has shown the chapter; undefined before. */
export const chapterHasThemes = (chapter: string): boolean | undefined => known.get(chapter);

/** /themes opened on the finder showing one chapter's themes ("bible/jhn/3"; themes-browse.ts readChapterParam reads it). */
export const chapterThemesHref = (chapter: string) => `/themes?ch=${chapter}#in-a-chapter`;

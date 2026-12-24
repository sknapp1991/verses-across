/**
 * Letters as numbers: the three first verses in English, for the tones (layers-view.tsx). Plain data: safe on the
 * server, in the browser and in scripts.
 */
/**
 * Each first verse in English (public domain: KJV; Pickthall's Quran, 1930), shown above the original, with which of
 * the original's words (as wordsOf counts them) each English phrase translates: so while the tones play, or a word is
 * pointed at, the English for it lights too (my brother, hub fee6cfd5: "when playing hebrew or greek tones, also
 * highlight english words so both languages can be tracked"). Hand-aligned from the interlinear glosses (layer-glosses);
 * a word with no English of its own (the Hebrew object marker et) lights nothing. scripts/test-letters-numbers.mts checks
 * the parts join back into the text and point at real words.
 */
export type EnglishPart = string | [string, number[]];
export const ENGLISH: Record<string, { text: string; from: string; parts: EnglishPart[] }> = {
  gen: {
    text: "In the beginning God created the heaven and the earth.",
    from: "KJV",
    parts: [["In the beginning", [0]], " ", ["God", [2]], " ", ["created", [1]], " ", ["the heaven", [4]], " ", ["and", [5]], " ", ["the earth", [6]], "."],
  },
  jhn: {
    text: "In the beginning was the Word, and the Word was with God, and the Word was God.",
    from: "KJV",
    // (Greek word order: "and God was the Word"; the English lights in its own order)
    parts: [
      ["In", [0]], " ", ["the beginning", [1]], " ", ["was", [2]], " ", ["the", [3]], " ", ["Word", [4]], ", ",
      ["and", [5]], " ", ["the", [6]], " ", ["Word", [7]], " ", ["was", [8]], " ", ["with", [9]], " ", ["God", [10, 11]], ", ",
      ["and", [12]], " ", ["the", [15]], " ", ["Word", [16]], " ", ["was", [14]], " ", ["God", [13]], ".",
    ],
  },
  fatiha: {
    text: "In the name of Allah, the Beneficent, the Merciful.",
    from: "Pickthall",
    parts: [["In the name of", [0]], " ", ["Allah", [1]], ", ", ["the Beneficent", [2]], ", ", ["the Merciful", [3]], "."],
  },
};

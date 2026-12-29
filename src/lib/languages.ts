/** Base + comparison languages. `phase` marks languages whose native texts arrive later. */
export type Language = {
  code: string;
  name: string;
  native: string;
  dir: "ltr" | "rtl";
};

export const BASE_LANGUAGE = "en";

export const LANGUAGES: Language[] = [
  { code: "en", name: "English", native: "English", dir: "ltr" },
  { code: "es", name: "Spanish", native: "Español", dir: "ltr" },
  { code: "fr", name: "French", native: "Français", dir: "ltr" },
  { code: "it", name: "Italian", native: "Italiano", dir: "ltr" },
  { code: "pt", name: "Portuguese", native: "Português", dir: "ltr" },
  { code: "de", name: "German", native: "Deutsch", dir: "ltr" },
  { code: "fi", name: "Finnish", native: "Suomi", dir: "ltr" },
  { code: "ru", name: "Russian", native: "Русский", dir: "ltr" },
  { code: "uk", name: "Ukrainian", native: "Українська", dir: "ltr" },
  { code: "pl", name: "Polish", native: "Polski", dir: "ltr" },
  { code: "nl", name: "Dutch", native: "Nederlands", dir: "ltr" },
  { code: "cs", name: "Czech", native: "Čeština", dir: "ltr" },
  { code: "hu", name: "Hungarian", native: "Magyar", dir: "ltr" },
  { code: "da", name: "Danish", native: "Dansk", dir: "ltr" },
  { code: "nb", name: "Norwegian", native: "Norsk bokmål", dir: "ltr" },
  { code: "tr", name: "Turkish", native: "Türkçe", dir: "ltr" },
  // Modern Chinese: the script is part of the code (zh-Hans / zh-Hant), so the reader's `lang` attribute picks the right
  // glyph forms and `:lang(zh)` font rules still match. Plain "zh" stays the Classical Chinese of the originals.
  { code: "zh-Hans", name: "Chinese (Simplified)", native: "简体中文", dir: "ltr" },
  { code: "zh-Hant", name: "Chinese (Traditional)", native: "繁體中文", dir: "ltr" },
  { code: "hi", name: "Hindi", native: "हिन्दी", dir: "ltr" },
  { code: "bn", name: "Bengali", native: "বাংলা", dir: "ltr" },
  { code: "ur", name: "Urdu", native: "اردو", dir: "rtl" },
  { code: "fa", name: "Persian", native: "فارسی", dir: "rtl" },
  { code: "ko", name: "Korean", native: "한국어", dir: "ltr" },
  { code: "ta", name: "Tamil", native: "தமிழ்", dir: "ltr" },
  { code: "te", name: "Telugu", native: "తెలుగు", dir: "ltr" },
  { code: "mr", name: "Marathi", native: "मराठी", dir: "ltr" },
  { code: "ne", name: "Nepali", native: "नेपाली", dir: "ltr" },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી", dir: "ltr" },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ", dir: "ltr" },
  { code: "ml", name: "Malayalam", native: "മലയാളം", dir: "ltr" },
  { code: "or", name: "Odia", native: "ଓଡ଼ିଆ", dir: "ltr" },
  { code: "my", name: "Burmese", native: "မြန်မာ", dir: "ltr" },
  // Languages with little or no other Bible online (docs/underserved-languages-survey.md): ISO 639-3 codes, as they have
  // no two-letter one. A native name only where the source gives one (Ahirani's own script; Holiya calls itself Gohllaru).
  // Dhanki, Lodhi and Vidunda have none in their sources, so `native` repeats the English name, as for Hausa and
  // Tagalog: the language list (controls.tsx) shows a native name only when it differs from the English one.
  { code: "ahr", name: "Ahirani", native: "अहिराणी", dir: "ltr" },
  { code: "dhn", name: "Dhanki", native: "Dhanki", dir: "ltr" },
  { code: "hoy", name: "Holiya", native: "Gohllaru", dir: "ltr" },
  { code: "lbm", name: "Lodhi", native: "Lodhi", dir: "ltr" },
  { code: "vid", name: "Vidunda", native: "Vidunda", dir: "ltr" },
  // Wave 1 of the same push. Native names where the source gives one (Apalɨ, Kiyombi, Luqa); else the English name.
  { code: "aab", name: "Alumu-Tesu", native: "Alumu-Tesu", dir: "ltr" },
  { code: "ena", name: "Apal", native: "Apalɨ", dir: "ltr" },
  { code: "bsp", name: "Baga Sitemu", native: "Baga Sitemu", dir: "ltr" },
  { code: "asg", name: "Cishingini", native: "Cishingini", dir: "ltr" },
  { code: "ada", name: "Dangme", native: "Dangme", dir: "ltr" },
  { code: "eka", name: "Ekajuk", native: "Ekajuk", dir: "ltr" },
  { code: "lga", name: "Lungga", native: "Luqa", dir: "ltr" },
  { code: "mfo", name: "Mbe", native: "Mbe", dir: "ltr" },
  { code: "mbu", name: "Mbula-Bwazza", native: "Mbula-Bwazza", dir: "ltr" },
  { code: "sav", name: "Saafi-Saafi", native: "Saafi-Saafi", dir: "ltr" },
  { code: "msc", name: "Sankaran Maninka", native: "Sankaran Maninka", dir: "ltr" },
  { code: "yer", name: "Tarok", native: "Tarok", dir: "ltr" },
  { code: "lth", name: "Thur", native: "Thur", dir: "ltr" },
  { code: "wlo", name: "Wolio", native: "Wolio", dir: "ltr" },
  { code: "yom", name: "Yombe", native: "Kiyombi", dir: "ltr" },
  // Wave 2. Native names where the source gives one (ବଡ଼ ପରଜା, Didayi, Shipogoro, Chisoli, Chingoni, Ciyawo); else the English name.
  { code: "bdv", name: "Bodo Parja", native: "ବଡ଼ ପରଜା", dir: "ltr" },
  { code: "dif", name: "Dieri", native: "Dieri", dir: "ltr" },
  { code: "utr", name: "Etulo", native: "Etulo", dir: "ltr" },
  { code: "gaq", name: "Gata'", native: "Didayi", dir: "ltr" },
  { code: "goj", name: "Gowlan", native: "Gowlan", dir: "ltr" },
  { code: "hlb", name: "Halbi", native: "Halbi", dir: "ltr" },
  { code: "juy", name: "Juray", native: "Juray", dir: "ltr" },
  { code: "kff", name: "Koya", native: "Koya", dir: "ltr" },
  { code: "lyn", name: "Luyana", native: "Luyana", dir: "ltr" },
  { code: "mgv", name: "Matengo", native: "Matengo", dir: "ltr" },
  { code: "mpa", name: "Mpoto", native: "Mpoto", dir: "ltr" },
  { code: "mwe", name: "Mwera", native: "Mwera", dir: "ltr" },
  { code: "nlx", name: "Nahali", native: "Nahali", dir: "ltr" },
  { code: "dne", name: "Ndendeule", native: "Ndendeule", dir: "ltr" },
  { code: "nww", name: "Ndwewe", native: "Ndwewe", dir: "ltr" },
  { code: "xnj", name: "Ngoni", native: "Chingoni", dir: "ltr" },
  { code: "poy", name: "Pogolo", native: "Shipogoro", dir: "ltr" },
  { code: "thr", name: "Rana Tharu", native: "Rana Tharu", dir: "ltr" },
  { code: "sby", name: "Soli", native: "Chisoli", dir: "ltr" },
  { code: "yao", name: "Yao", native: "Ciyawo", dir: "ltr" },
  // Wave 3. Native names where the source gives one; else the English name.
  { code: "asj", name: "Sari", native: "Sari", dir: "ltr" },
  { code: "bkw", name: "Bekwel", native: "Bekwel", dir: "ltr" },
  { code: "bhi", name: "Bhilali", native: "Bhilali", dir: "ltr" },
  { code: "bhu", name: "Bhunjia", native: "Bhunjia", dir: "ltr" },
  { code: "cug", name: "Cung", native: "Chung", dir: "ltr" },
  { code: "dso", name: "Desiya", native: "ଦେଶିଆ", dir: "ltr" },
  { code: "hwo", name: "Hwana", native: "Hona", dir: "ltr" },
  { code: "ikz", name: "Ikizu", native: "Ikikiizʉ", dir: "ltr" },
  { code: "ztp", name: "Loxicha Zapotec", native: "Zapoteco de Loxicha", dir: "ltr" },
  { code: "bfz", name: "Mahasu Pahari", native: "बघल्याणी", dir: "ltr" },
  { code: "unx", name: "Munda", native: "Munda", dir: "ltr" },
  { code: "ncr", name: "Ncane", native: "Nchane", dir: "ltr" },
  { code: "lag", name: "Rangi", native: "Rangi", dir: "ltr" },
  { code: "sk", name: "Slovak", native: "Slovenčina", dir: "ltr" },
  { code: "tvn", name: "Tavoyan", native: "ထားဝယ်", dir: "ltr" },
  { code: "tyx", name: "Teke-Tyee", native: "Teke-Tyee", dir: "ltr" },
  { code: "yns", name: "Yansi", native: "Iyansi", dir: "ltr" },
  { code: "vi", name: "Vietnamese", native: "Tiếng Việt", dir: "ltr" },
  { code: "id", name: "Indonesian", native: "Bahasa Indonesia", dir: "ltr" },
  { code: "tl", name: "Tagalog", native: "Tagalog", dir: "ltr" },
  { code: "sw", name: "Swahili", native: "Kiswahili", dir: "ltr" },
  { code: "yo", name: "Yoruba", native: "Yorùbá", dir: "ltr" },
  { code: "ha", name: "Hausa", native: "Hausa", dir: "ltr" },
  { code: "la", name: "Latin", native: "Latina", dir: "ltr" },
  { code: "el", name: "Greek", native: "Ελληνικά", dir: "ltr" },
  { code: "ar", name: "Arabic", native: "العربية", dir: "rtl" },
  { code: "he", name: "Hebrew", native: "עברית", dir: "rtl" },
  { code: "yi", name: "Yiddish", native: "ייִדיש", dir: "rtl" },
  { code: "pi", name: "Pali", native: "Pāli", dir: "ltr" },
  { code: "sa", name: "Sanskrit", native: "संस्कृतम्", dir: "ltr" },
  { code: "zh", name: "Classical Chinese", native: "文言", dir: "ltr" },
  // The Kojiki: Old Japanese written in Chinese characters (the Nihon Shoki, in Chinese proper, stays "zh").
  { code: "ja", name: "Classical Japanese (in Chinese characters)", native: "上代日本語", dir: "ltr" },
  { code: "pa", name: "Punjabi (Gurmukhi)", native: "ਪੰਜਾਬੀ", dir: "ltr" },
  { code: "gez", name: "Ge'ez", native: "ግዕዝ", dir: "ltr" },
  { code: "nah", name: "Nahuatl (Classical)", native: "Nāhuatlahtōlli", dir: "ltr" },
];

export function getLanguage(code: string): Language {
  return LANGUAGES.find((l) => l.code === code) ?? { code, name: code, native: code, dir: "ltr" };
}

/**
 * The interface's words in English: THE list of keys (i18n/index.ts), gathered from one file per area
 * (src/i18n/strings/*.ts, each with its English `en` and its Spanish `es`). Every other language's table (es.ts) is keyed
 * by these; a key missing there shows in English. Keys are "area.thing"; {name} is a placeholder. A key in two areas
 * is a mistake (scripts/test-i18n.mts checks).
 * Long editorial content (articles, about and info pages, catalog texts) is not here: it stays in English for now
 * (docs/i18n-es-glossary.md lists what is and isn't extracted).
 */
import * as chrome from "./strings/chrome";
import * as controls from "./strings/controls";
import * as verse from "./strings/verse";
import * as search from "./strings/search";
import * as settings from "./strings/settings";
import * as home from "./strings/home";
import * as common from "./strings/common";
import * as reading from "./strings/reading";

export const en = { ...chrome.en, ...controls.en, ...verse.en, ...search.en, ...settings.en, ...home.en, ...common.en, ...reading.en };

export type MsgKey = keyof typeof en;
/** The areas, for the tests (each area's own keys). */
export const AREAS = { chrome: chrome.en, controls: controls.en, verse: verse.en, search: search.en, settings: settings.en, home: home.en, common: common.en, reading: reading.en } as const;

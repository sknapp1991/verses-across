/**
 * The interface in French (docs/i18n-fr-glossary.md keeps the words consistent: "vous", plain and warm, Louis Segond 1910
 * book names, French spacing before : ; ? !), gathered from the areas' `fr` tables (src/i18n/strings/fr/*.ts). A key
 * missing here shows in English (scripts/test-i18n.mts reports the coverage).
 */
import type { MsgKey } from "./en";
import * as chrome from "./strings/fr/chrome";
import * as controls from "./strings/fr/controls";
import * as verse from "./strings/fr/verse";
import * as search from "./strings/fr/search";
import * as settings from "./strings/fr/settings";
import * as home from "./strings/fr/home";
import * as common from "./strings/fr/common";
import * as reading from "./strings/fr/reading";

export const fr: Partial<Record<MsgKey, string>> = { ...chrome.fr, ...controls.fr, ...verse.fr, ...search.fr, ...settings.fr, ...home.fr, ...common.fr, ...reading.fr };

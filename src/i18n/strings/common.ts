/** Shared words: panel headers, toasts, empty states (see src/i18n/index.ts; Spanish words: docs/i18n-es-glossary.md). */
export const en = {
  // Shared
  "common.close": "Close",
  "common.panelOpen": "Open this panel",
  "common.panelFold": "Fold this panel up",
} as const satisfies Record<string, string>;

export const es: Partial<Record<keyof typeof en, string>> = {
  // Shared
  "common.close": "Cerrar",
  "common.panelOpen": "Abrir este panel",
  "common.panelFold": "Plegar este panel",
};

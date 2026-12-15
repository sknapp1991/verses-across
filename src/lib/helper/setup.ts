/**
 * "Set me up" (owner idea, Dec 15: the helper builds a custom plan and sets things up, with the reader's OK): the
 * whitelist of settings the helper may SUGGEST, checked field by field. Pure (no storage, no React), shared by the
 * Worker (server-tools.ts checks what Claude sends), the browser (protocol.ts re-checks every action it receives, the
 * card lists the changes in plain words, helper-actions.ts applies them only after the reader taps Apply) and
 * scripts/test-helper.mts. Anything not named here (notifications, Private mode, sync, accounts…) can never be set.
 */
import { ADDONS, PRESETS } from "../my-scriptures";
import { MAIN_PALETTES } from "../palette";
import { starterById } from "../starter-plans";

export const TEXT_SIZES = { small: 16, normal: 18, large: 22, xlarge: 26 } as const;
export type TextSize = keyof typeof TEXT_SIZES;
export const LOOKS = MAIN_PALETTES;
export const LIGHT_DARK = ["light", "dark", "system"] as const;
export const MODES = ["simple", "advanced"] as const;

/** What the reader can be asked to change. Keys are the only ones accepted. */
export type SettingsChanges = {
  /** A canon / scripture preset id (my-scriptures.ts PRESETS). */
  preset?: string;
  addons_on?: string[];
  addons_off?: string[];
  text_size?: TextSize;
  look?: (typeof MAIN_PALETTES)[number];
  light_dark?: (typeof LIGHT_DARK)[number];
  mode?: (typeof MODES)[number];
  /** A starter plan id (starter-plans.ts). */
  start_plan?: string;
};
export const CHANGE_KEYS = ["preset", "addons_on", "addons_off", "text_size", "look", "light_dark", "mode", "start_plan"] as const;

const addonIds = ADDONS.map((a) => a.id);
const isOneOf = (list: readonly string[], v: unknown): v is string => typeof v === "string" && list.includes(v);
const idList = (v: unknown) => Array.isArray(v) && v.length > 0 && v.length <= 6 && v.every((x) => isOneOf(addonIds, x));

/** Checks a suggestion: only whitelisted keys, each with a known value, at least one. `error` is a message for Claude. */
export function cleanChanges(raw: unknown): { ok: true; value: SettingsChanges } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, error: "propose_settings needs an object of changes." };
  const x = raw as Record<string, unknown>;
  const out: SettingsChanges = {};
  for (const k of Object.keys(x)) {
    if (x[k] === undefined) continue;
    if (!(CHANGE_KEYS as readonly string[]).includes(k)) return { ok: false, error: `"${k}" is not something you can suggest. Allowed: ${CHANGE_KEYS.join(", ")}. For anything else, open that part of Settings with open_panel and let the reader do it.` };
    switch (k) {
      case "preset":
        if (!isOneOf(PRESETS.map((p) => p.id), x[k])) return { ok: false, error: `preset must be one of ${PRESETS.map((p) => p.id).join(", ")}.` };
        out.preset = x[k];
        break;
      case "addons_on":
      case "addons_off":
        if (!idList(x[k])) return { ok: false, error: `${k} must list add-on ids from: ${addonIds.join(", ")}.` };
        out[k] = [...new Set(x[k] as string[])];
        break;
      case "text_size":
        if (!isOneOf(Object.keys(TEXT_SIZES), x[k])) return { ok: false, error: `text_size must be one of ${Object.keys(TEXT_SIZES).join(", ")}.` };
        out.text_size = x[k] as TextSize;
        break;
      case "look":
        if (!isOneOf(MAIN_PALETTES, x[k])) return { ok: false, error: `look must be one of ${MAIN_PALETTES.join(", ")}.` };
        out.look = x[k] as SettingsChanges["look"];
        break;
      case "light_dark":
        if (!isOneOf(LIGHT_DARK, x[k])) return { ok: false, error: `light_dark must be one of ${LIGHT_DARK.join(", ")}.` };
        out.light_dark = x[k] as SettingsChanges["light_dark"];
        break;
      case "mode":
        if (!isOneOf(MODES, x[k])) return { ok: false, error: `mode must be simple or advanced.` };
        out.mode = x[k] as SettingsChanges["mode"];
        break;
      case "start_plan":
        if (typeof x[k] !== "string" || !starterById(x[k] as string)) return { ok: false, error: "start_plan must be the id of a starter plan (e.g. start-bible-14)." };
        out.start_plan = x[k] as string;
        break;
    }
  }
  const on = out.addons_on ?? [];
  if (on.some((id) => out.addons_off?.includes(id))) return { ok: false, error: "An add-on can't be both on and off." };
  if (!Object.keys(out).length) return { ok: false, error: "No changes given." };
  return { ok: true, value: out };
}

/** The same check for a value arriving in the browser (an action from the stream or restored from storage). */
export const isSettingsChanges = (x: unknown): x is SettingsChanges => cleanChanges(x).ok;

const addonLabel = (id: string) => ADDONS.find((a) => a.id === id)?.label ?? id;
const LOOK_NAMES: Record<string, string> = { warm: "Warm", calm: "Calm", sepia: "Sepia", night: "Night (always dark)", olive: "Olive Umber", seashell: "Seashell" };

/** The changes in plain words, one line each (the confirm card lists exactly these). */
export function describeChanges(c: SettingsChanges): string[] {
  const out: string[] = [];
  if (c.preset) out.push(`Show only: ${PRESETS.find((p) => p.id === c.preset)?.short ?? c.preset}`);
  for (const id of c.addons_on ?? []) out.push(`Turn on: ${addonLabel(id)}`);
  for (const id of c.addons_off ?? []) out.push(`Turn off: ${addonLabel(id)}`);
  if (c.text_size) out.push(`Text size: ${c.text_size === "xlarge" ? "extra large" : c.text_size} (${TEXT_SIZES[c.text_size]} px)`);
  if (c.look) out.push(`Colour look: ${LOOK_NAMES[c.look] ?? c.look}`);
  if (c.light_dark) out.push(`Light or dark: ${c.light_dark === "system" ? "follow my device" : c.light_dark}`);
  if (c.mode) out.push(c.mode === "simple" ? "Mode: Simple (one version, fewer buttons)" : "Mode: Advanced (every tool)");
  if (c.start_plan) out.push(`Start the plan: ${starterById(c.start_plan)?.name ?? c.start_plan}`);
  return out;
}

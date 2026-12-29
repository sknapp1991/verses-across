import { SITE_ORIGIN, SITE_SIDE } from "./site";
import { startModeJs } from "./simple-home";
import { startAccentJs, startPaletteJs } from "./palette";
import { customTokensJs } from "./custom-palette";
import { themeColorJs } from "./theme-color";
import { readingVarsJs } from "./text-spacing";
import { moodInitJs } from "./book-mood-flag";
import { uiLangInitJs } from "@/i18n/ui-lang-flag";

/** Shared by the server layout (inline <head> script) and the client settings store. */
export const STORAGE_KEY = "gs:settings:v1";

/**
 * Runs before first paint:
 * - old addresses (snoopwiggy.com, www.*) jump straight to versesacross.com when there's nothing left to
 *   carry over (data already sent once, or none saved) — no blank page while the app loads;
 *   otherwise src/components/domain-move.tsx sends the data first;
 * - applies the dark class so there is no light/dark flash (same rule as settings.ts themeIsDark, used by app-shell.tsx and theme-toggle.tsx);
 * - sets the colour palette, html[data-palette="warm|calm|classic|sepia|night|olive|seashell"] (palette.ts startPalette: Warm on a
 *   first visit, Classic for settings saved before palettes, else the saved one); unreadable storage sets none, which is
 *   Classic. Night is always dark, so it turns the dark class on whatever the theme (settings.ts themeIsDark);
 * - sets the browser bar's colour (a live <meta name="theme-color">, theme-color.ts) to the look's page, light or dark;
 * - Custom (custom-palette.ts): copies the saved derived tokens for light or dark onto <html> as inline custom
 *   properties (they win over every look's CSS block) and sets no Accent (Custom's accent is one of its own picks);
 * - sets the Accent, html[data-accent] (palette.ts startAccent; Auto, the default, sets none);
 * - marks Simple mode (html[data-mode="simple"], src/lib/mode.ts) and hidden version notes (html[data-notes],
 *   version-note.tsx) so what they hide never shows first. The mode is the saved one; with nothing saved on this
 *   device (a first visit), the device rule (simple-home.ts deviceMode: Simple on a phone); saved settings without a
 *   mode are Advanced (settings.ts read() follows the same three cases);
 * - marks the phone's bottom tab bar (html[data-btabs], bottom-tabs.tsx; Verses Across only) (on unless saved settings say false) so its room under the text is
 *   there from the first paint (globals.css --tabbar-room), with no jump when the bar mounts;
 * - sets the reading text's typeface and letter and word spacing on <html> (text-spacing.ts readingVarsJs: --reader-font,
 *   --reader-tracking, --reader-wordsp; Dec 24), so the chapter text that comes with the page is drawn as chosen from the
 *   first paint (the Readable font, "Easier reading"), with no jump when the app starts;
 * - marks book mood, html[data-mood="on"] (book-mood-flag.ts: the Settings switch, the default and this device's ?mood=1
 *   preview), so a chapter's painting has its room from the first paint and a #verse link lands on its verse. Its own
 *   step, after the rest: a failure above (or unreadable settings) can't stop it.
 * - the interface language (i18n/ui-lang-flag.ts uiLangInitJs, Dec 28; English unless the reader chose Español): applies a ?ui=es / ?ui=en
 *   and, for a non-English interface only, sets <html lang> and data-ui and hides the page until the app's words are in.
 *   English (everyone who hasn't opted in) changes nothing. Its own step too.
 */
const OLD_HOSTS = SITE_SIDE === "library" ? String.raw`/^www\.libraryacross\.com$/` : String.raw`/^(www\.)?snoopwiggy\.com$|^www\.versesacross\.com$/`;
export const THEME_INIT_SCRIPT = `(function(){try{var h=location.hostname;if(${OLD_HOSTS}.test(h)&&(localStorage.getItem("gs:moved:v1")==="1"||!localStorage.getItem(${JSON.stringify(
  STORAGE_KEY,
)}))){location.replace(${JSON.stringify(SITE_ORIGIN)}+location.pathname+location.search+location.hash);return;}}catch(e){}try{var r=localStorage.getItem(${JSON.stringify(
  STORAGE_KEY,
)}),s=JSON.parse(r||"{}");var t=s.theme,p=${startPaletteJs("r", "s")};var d=p==="night"||t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);document.documentElement.setAttribute("data-palette",p);${themeColorJs("p", "d", "s")}if(p==="custom"){${customTokensJs("s", "d")}}var a=p==="custom"?"":${startAccentJs("s")};if(a)document.documentElement.setAttribute("data-accent",a);if(${startModeJs("r", "s")})document.documentElement.setAttribute("data-mode","simple");if(localStorage.getItem("va-version-notes:v1")==="hidden")document.documentElement.setAttribute("data-notes","hidden");${SITE_SIDE === "scriptures" ? 'if(s.bottomTabs!==false)document.documentElement.setAttribute("data-btabs","1");' : ""}var z=s.appZoom;if(typeof z==="number"&&z!==100&&z>=70&&z<=150)document.documentElement.style.setProperty("--zoom",String(z/100));${readingVarsJs("s")}}catch(e){}})();(function(){var s={};try{s=JSON.parse(localStorage.getItem(${JSON.stringify(
  STORAGE_KEY,
)})||"{}")||{}}catch(e){}try{${moodInitJs("s")}}catch(e){}try{${uiLangInitJs("s")}}catch(e){}try{if(document.referrer.indexOf("android-app://")===0)sessionStorage.setItem("va-twa","1")}catch(e){}})();`;

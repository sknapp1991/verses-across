import { SITE_ORIGIN, SITE_SIDE } from "./site";

/** Shared by the server layout (inline <head> script) and the client settings store. */
export const STORAGE_KEY = "gs:settings:v1";

/**
 * Runs before first paint:
 * - old addresses (snoopwiggy.com, www.*) jump straight to versesacross.com when there's nothing left to
 *   carry over (data already sent once, or none saved) — no blank page while the app loads;
 *   otherwise src/components/domain-move.tsx sends the data first;
 * - applies the dark class so there is no light/dark flash (same rule as settings.ts themeIsDark, used by app-shell.tsx and theme-toggle.tsx);
 * - marks Simple mode (html[data-mode="simple"], src/lib/mode.ts) and hidden version notes (html[data-notes],
 *   version-note.tsx) so what they hide never shows first.
 */
const OLD_HOSTS = SITE_SIDE === "library" ? String.raw`/^www\.libraryacross\.com$/` : String.raw`/^(www\.)?snoopwiggy\.com$|^www\.versesacross\.com$/`;
export const THEME_INIT_SCRIPT = `(function(){try{var h=location.hostname;if(${OLD_HOSTS}.test(h)&&(localStorage.getItem("gs:moved:v1")==="1"||!localStorage.getItem(${JSON.stringify(
  STORAGE_KEY,
)}))){location.replace(${JSON.stringify(SITE_ORIGIN)}+location.pathname+location.search+location.hash);return;}}catch(e){}try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(
  STORAGE_KEY,
)})||"{}");var t=s.theme;var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);if(s.uiMode==="simple")document.documentElement.setAttribute("data-mode","simple");if(localStorage.getItem("va-version-notes:v1")==="hidden")document.documentElement.setAttribute("data-notes","hidden");var z=s.appZoom;if(typeof z==="number"&&z!==100&&z>=70&&z<=150)document.documentElement.style.setProperty("--zoom",String(z/100));}catch(e){}})();`;

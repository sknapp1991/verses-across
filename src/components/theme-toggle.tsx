"use client";
import { useEffect, useSyncExternalStore } from "react";
import { themeIsDark, updateSettings, useMediaQuery, usePaletteSync, useSettings } from "@/lib/settings";
import { paletteForcesDark } from "@/lib/palette";
import { pageColor, setThemeColor } from "@/lib/theme-color";
import { applyCustomLook, colourEditorOpen } from "@/lib/custom-look";
import { MoonIcon, SunIcon } from "./icons";

/**
 * Light / dark button at the top right of the Study lab pages (my brother, hub 3d223a69: "For Studylab private and
 * public, add a light/dark mode button in top right"). It uses the site's own theme setting (settings.ts `theme`,
 * the same one the reader's Settings panel sets), so the two stay in step: from "system" it switches away from what
 * the device shows now. The first paint is already themed by theme-script.ts; these pages sit outside the reader's
 * AppShell, so the button also keeps <html class="dark"> in step with the setting (a change in another tab or a sync).
 * Until it mounts it renders an empty circle of the same size (no hydration mismatch, no jump).
 */
const noop = () => () => {};

/**
 * Keeps <html class="dark">, the palette, the Custom look and the browser bar in step with the settings on pages outside
 * the reader's AppShell (articles, the Study lab). It used to ride along inside ThemeToggle; when the bars dropped the
 * sun button (light or dark now lives in Colours, hub 531db170) a Colours change only showed after a reload (hub 44b018ff).
 */
export function useStandaloneThemeSync() {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const { theme, uiPalette, customTokens } = useSettings();
  const osDark = useMediaQuery("(prefers-color-scheme: dark)");
  const dark = themeIsDark(theme, osDark, uiPalette);
  usePaletteSync(); // the colour palette, html[data-palette]
  useEffect(() => {
    if (!mounted || colourEditorOpen()) return; // (the Custom colours editor owns the look while it is open)
    document.documentElement.classList.toggle("dark", dark);
    applyCustomLook(uiPalette === "custom" && customTokens ? customTokens[dark ? "dark" : "light"] : null);
    setThemeColor(pageColor(uiPalette, dark, customTokens));
  }, [mounted, dark, uiPalette, customTokens]);
}

/** `inline`: sits in a bar of its own (the article page's top bar, article-top-bar.tsx) instead of fixed at the top right. */
export function ThemeToggle({ inline = false }: { inline?: boolean }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const { theme, uiPalette, customTokens } = useSettings();
  const osDark = useMediaQuery("(prefers-color-scheme: dark)");
  const dark = themeIsDark(theme, osDark, uiPalette);
  const night = paletteForcesDark(uiPalette); // the Night look is always dark: the button says so and does nothing
  usePaletteSync(); // and the colour palette, html[data-palette], likewise
  useEffect(() => {
    if (!mounted || colourEditorOpen()) return; // (the Custom colours editor owns the look while it is open)
    document.documentElement.classList.toggle("dark", dark);
    applyCustomLook(uiPalette === "custom" && customTokens ? customTokens[dark ? "dark" : "light"] : null); // (the Custom look, custom-look.ts; its own page sets the dark class)
    setThemeColor(pageColor(uiPalette, dark, customTokens)); // (the browser bar, theme-color.ts)
  }, [mounted, dark, uiPalette, customTokens]);
  const label = night ? "The Night look is always dark" : dark ? "Switch to light mode" : "Switch to dark mode";
  return (
    <button
      type="button"
      onClick={() => updateSettings({ theme: dark ? "light" : "dark" })}
      aria-label={mounted ? label : "Light or dark mode"}
      title={mounted ? label : undefined}
      disabled={!mounted || night}
      className={`${inline ? "shrink-0" : "fixed right-[max(0.5rem,env(safe-area-inset-right))] top-[max(0.25rem,env(safe-area-inset-top))] z-30"} flex h-11 w-11 items-center justify-center rounded-full border border-line bg-panel text-ink shadow-sm outline-none hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent print:hidden`}
    >
      {mounted && (dark ? <SunIcon width={20} height={20} /> : <MoonIcon width={20} height={20} />)}
    </button>
  );
}

/*
 * (Dec 2: the Study lab pages, public and private, no longer use the fixed button: each draws the lab top bar,
 * lab-top-bar.tsx, with this button `inline` at its right, so the old StudyLabThemeToggle and its PUBLIC_LAB set went.)
 */

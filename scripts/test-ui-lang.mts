/**
 * The interface language switch (Dec 28; src/i18n/ui-lang-flag.ts, use-t.tsx, settings.ts uiLang): on for everyone,
 * English the default.
 *   npx tsx scripts/test-ui-lang.mts
 *
 *  - Portuguese and French (Dec 28) work as Spanish does: ?ui=pt / ?ui=fr, saved, html lang, the wait
 *  - THE flag is on: Settings offers the switch to everyone, English stays the default, nobody gets Spanish without
 *    choosing it; ?ui=en sticks (saved) once the flag is on; with the flag off (as it shipped first) only a ?ui=es
 *    preview device gets it
 *  - the rule (effectiveUiLang) and the pre-paint script's copy of it (run in a stand-in page) agree for every case of
 *    saved setting x stored preview x address; ?ui=es turns the preview on, ?ui=en off; for English the script touches
 *    nothing at all (no attribute, no hidden page), and blocked storage is English with no error
 *  - ?ui= parsing and withoutUi (the rest of the address kept, in order)
 *  - settings.ts: uiLang defaults to English, a saved "es" stays, junk reads as English, not synced
 *  - the server (and the hydration render) is English even on a Spanish device: no hydration mismatch
 *  - the pieces are wired: the pre-paint script carries the rule, the layout mounts UiLangSync, globals.css hides the
 *    page only under html[data-ui-wait], Settings shows the switch only where it is available, 44px choices
 */
import { readFileSync } from "node:fs";

let pass = 0;
let fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const good = JSON.stringify(got) === JSON.stringify(want);
  if (good) pass++;
  else {
    fail++;
    console.log(`FAIL ${name}\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`);
  }
};

// a stand-in browser: storage only
const store = new Map<string, string>();
const g = globalThis as unknown as Record<string, unknown>;
g.localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() {
    return store.size;
  },
};

const F = await import("../src/i18n/ui-lang-flag");
const { STORAGE_KEY, THEME_INIT_SCRIPT } = await import("../src/lib/theme-script");

/* ---------- 1. the flag is off ---------- */
check("THE flag: on (the owner's yes, Dec 28)", F.UI_LANG_DEFAULT_ON, true);
check("flag on: the switch is offered to everyone", F.uiLangAvailable(false), true);
check("flag on: nothing saved is English (the default)", F.effectiveUiLang(undefined, false, null), "en");
check("flag on: an older save without uiLang is English", F.effectiveUiLang(undefined, false, null), "en");
check("flag on: a saved Español shows", F.effectiveUiLang("es", false, null), "es");
check("flag on: junk is English", F.effectiveUiLang("klingon", false, null), "en");
// the flag off (as it shipped first): only a preview device
check("flag off: not offered without the preview", F.uiLangAvailable(false, false), false);
check("flag off: offered with this device's preview", F.uiLangAvailable(true, false), true);
check("flag off: a saved Español without the preview is English", F.effectiveUiLang("es", false, null, false), "en");
check("flag off: a saved Español with the preview", F.effectiveUiLang("es", true, null, false), "es");
// ?ui= saves the choice, so it sticks on the next visit (the flag on: the saved setting decides)
check("?ui=es: preview on, Español saved", F.uiParamStep("es", "en"), { preview: true, save: "es" });
check("?ui=en: preview off, English saved", F.uiParamStep("en", "es"), { preview: false, save: "en" });
check("?ui=en with English saved: nothing written", F.uiParamStep("en", "en"), { preview: false, save: null });
check("?ui=es with Español saved: nothing written", F.uiParamStep("es", "es"), { preview: true, save: null });
check("?ui=pt: preview on, Português saved", F.uiParamStep("pt", "en"), { preview: true, save: "pt" });
check("?ui=fr over Español: Français saved", F.uiParamStep("fr", "es"), { preview: true, save: "fr" });
check("the languages offered: English, Español, Português, Français (each in itself)", F.UI_LANGS.map((l) => `${l.id}:${l.name}`), ["en:English", "es:Español", "pt:Português", "fr:Français"]);
check("flag on: a saved Português / Français shows", [F.effectiveUiLang("pt", false, null), F.effectiveUiLang("fr", false, null)], ["pt", "fr"]);
check("isUiLang: the four, nothing else", [F.isUiLang("en"), F.isUiLang("pt"), F.isUiLang("fr"), F.isUiLang("de"), F.isUiLang("pt-BR"), F.isUiLang(3)], [true, true, true, false, false, false]);
{
  const saved = F.uiParamStep("en", "es").save ?? "es";
  check("flag on: ?ui=en sticks on the next visit (no ?ui=)", F.effectiveUiLang(saved, false, null, true), "en");
  const saved2 = F.uiParamStep("es", "en").save ?? "en";
  check("flag on: ?ui=es sticks on the next visit", F.effectiveUiLang(saved2, false, null, true), "es");
}

/* ---------- 2. ?ui= ---------- */
check("?ui=es", F.uiAsked("?ui=es"), "es");
check("?ui=en", F.uiAsked("?ui=en"), "en");
check("in the middle", F.uiAsked("?v=web&ui=es&x=1"), "es");
check("?ui=pt", F.uiAsked("?ui=pt"), "pt");
check("?ui=fr in the middle", F.uiAsked("?v=lsg1910&ui=fr&x=1"), "fr");
check("another language: ignored", F.uiAsked("?ui=de"), null);
check("a longer value: ignored (pt-BR)", F.uiAsked("?ui=pt-BR"), null);
check("a longer value: ignored (fra)", F.uiAsked("?ui=fra"), null);
check("a longer name: ignored", F.uiAsked("?xui=es"), null);
check("a longer value: ignored", F.uiAsked("?ui=esp"), null);
check("withoutUi: alone", F.withoutUi("?ui=es"), "");
check("withoutUi: the rest kept, in order", F.withoutUi("?v=web,kjv&ui=es&nums=1"), "?v=web,kjv&nums=1");
check("withoutUi: nothing to take", F.withoutUi("?v=web"), "?v=web");

/* ---------- 3. the pre-paint script agrees with the rule ---------- */
check("the pre-paint script carries the rule", THEME_INIT_SCRIPT.includes(F.uiLangInitJs("s")), true);
{
  type Page = { attrs: Record<string, string>; timers: number };
  const run = (s: unknown, search: string): Page => {
    const page: Page = { attrs: {}, timers: 0 };
    const document = { documentElement: { setAttribute: (k: string, v: string) => (page.attrs[k] = v), removeAttribute: (k: string) => delete page.attrs[k] } };
    new Function("s", "document", "localStorage", "location", "setTimeout", F.uiLangInitJs("s"))(s, document, g.localStorage, { search }, () => page.timers++);
    return page;
  };
  let agree = 0;
  let total = 0;
  let englishTouched = 0;
  for (const setting of [undefined, null, "en", "es", "pt", "fr", "de", 3])
    for (const stored of [false, true])
      for (const search of ["", "?ui=es", "?ui=en", "?ui=pt", "?ui=fr", "?a=1&ui=fr&b=2", "?a=1&ui=es&b=2", "?ui=de", "?ui=pt-BR", "?xui=es"]) {
        total++;
        store.clear();
        if (stored) store.set(F.UI_PREVIEW_KEY, "1");
        const page = run({ uiLang: setting }, search);
        const scriptLang = page.attrs.lang ?? "en";
        const scriptPreview = store.get(F.UI_PREVIEW_KEY) === "1";
        store.clear();
        if (stored) store.set(F.UI_PREVIEW_KEY, "1");
        const want = F.effectiveUiLang(setting, F.applyUiPreview(search), F.uiAsked(search));
        const wantPreview = store.get(F.UI_PREVIEW_KEY) === "1";
        if (scriptLang === want && scriptPreview === wantPreview) agree++;
        else console.log(`  differs: setting ${JSON.stringify(setting)}, stored ${stored}, ${search}: script ${scriptLang}/${scriptPreview}, rule ${want}/${wantPreview}`);
        if (scriptLang === "en" && (Object.keys(page.attrs).length || page.timers)) englishTouched++;
        if (scriptLang !== "en") check(`${scriptLang} (${JSON.stringify(setting)}, ${stored}, ${search}): lang, data-ui and the wait (with its time limit)`, [page.attrs.lang, page.attrs["data-ui"], "data-ui-wait" in page.attrs, page.timers], [scriptLang, scriptLang, true, 1]);
      }
  check(`the script and the rule agree (${agree} of ${total})`, agree, total);
  check("English: the script sets nothing (no attribute, no hidden page)", englishTouched, 0);
  // a first visit with no ?ui=: nothing changes for anyone who hasn't opted in
  store.clear();
  check("a first visit: English, nothing set, nothing stored", [run({}, ""), store.size], [{ attrs: {}, timers: 0 }, 0]);
  // blocked storage
  const blocked = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); }, removeItem: () => { throw new Error("blocked"); } };
  const attrs: Record<string, string> = {};
  let threw = false;
  try {
    new Function("s", "document", "localStorage", "location", "setTimeout", F.uiLangInitJs("s"))({ uiLang: "es" }, { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) } }, blocked, { search: "" }, () => 0);
  } catch {
    threw = true;
  }
  check("storage blocked: no error, the saved Español (flag on)", [threw, attrs.lang ?? "en"], [false, F.UI_LANG_DEFAULT_ON ? "es" : "en"]);
  // ?ui=es works even when storage is blocked (for this page)
  const attrs2: Record<string, string> = {};
  new Function("s", "document", "localStorage", "location", "setTimeout", F.uiLangInitJs("s"))({}, { documentElement: { setAttribute: (k: string, v: string) => (attrs2[k] = v) } }, blocked, { search: "?ui=es" }, () => 0);
  check("storage blocked, ?ui=es: Spanish for this page", attrs2.lang, "es");
  const attrs3: Record<string, string> = {};
  new Function("s", "document", "localStorage", "location", "setTimeout", F.uiLangInitJs("s"))({}, { documentElement: { setAttribute: (k: string, v: string) => (attrs3[k] = v) } }, blocked, { search: "?ui=fr" }, () => 0);
  check("storage blocked, ?ui=fr: French for this page (html lang=fr)", attrs3.lang, "fr");
}

/* ---------- 4. settings.ts ---------- */
{
  const fresh = async (n: number) => (await import(`../src/lib/settings.ts?u=${n}`)) as typeof import("../src/lib/settings");
  store.clear();
  check("settings: a first visit is English", (await fresh(1)).getSettings().uiLang, "en");
  store.set(STORAGE_KEY, JSON.stringify({ uiMode: "advanced" }));
  check("settings: an older save is English", (await fresh(2)).getSettings().uiLang, "en");
  const s3 = await fresh(3);
  s3.updateSettings({ uiLang: "es" });
  check("settings: Español is saved under the settings key", (JSON.parse(store.get(STORAGE_KEY)!) as { uiLang?: unknown }).uiLang, "es");
  check("settings: read back on the next visit", (await fresh(4)).getSettings().uiLang, "es");
  store.set(STORAGE_KEY, JSON.stringify({ uiLang: "fr" }));
  check("settings: a saved Français stays", (await fresh(41)).getSettings().uiLang, "fr");
  store.set(STORAGE_KEY, JSON.stringify({ uiLang: "pt" }));
  check("settings: a saved Português stays", (await fresh(42)).getSettings().uiLang, "pt");
  store.set(STORAGE_KEY, JSON.stringify({ uiLang: "klingon" }));
  const s5 = await fresh(5);
  check("settings: junk reads as English", s5.getSettings().uiLang, "en");
  check("settings: per device, not synced", (s5.SYNCED_SETTINGS as readonly string[]).includes("uiLang"), false);
}

/* ---------- 5. the server renders English, even on a Spanish device ---------- */
{
  store.clear();
  store.set(F.UI_PREVIEW_KEY, "1");
  store.set(STORAGE_KEY, JSON.stringify({ uiLang: "es" }));
  const { createElement } = await import("react");
  const { renderToString } = await import("react-dom/server");
  const { T } = await import("../src/i18n/use-t");
  check("the server's HTML is English (the hydration render matches it)", renderToString(createElement(T, { k: "bar.menu" })), "Menu");
}

/* ---------- 6. wired ---------- */
{
  const read = (p: string) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
  const layout = read("src/app/layout.tsx");
  check("layout: UiLangSync mounted once", (layout.match(/<UiLangSync \/>/g) ?? []).length, 1);
  check("layout: <html lang> is still English on the server", /<html lang="en"/.test(layout) && /suppressHydrationWarning/.test(layout), true);
  const css = read("src/app/globals.css");
  check("globals.css: the page waits only under html[data-ui-wait]", /html\[data-ui-wait\] body \{\s*visibility: hidden;\s*\}/.test(css), true);
  const panel = read("src/components/settings-panel.tsx");
  check("Settings: the switch where it is available (everyone, flag on)", /\{uiLangOffered && <InterfaceLanguage \/>\}/.test(panel) && /const uiLangOffered = useUiLangAvailable\(\);/.test(panel), true);
  check("Settings: the four choices wrap at 320px (flex-wrap)", /role="radiogroup" aria-label=\{t\("set\.uiLang"\)\} className="flex flex-wrap/.test(panel), true);
  check("globals.css: narrow top-bar labels shrink for every non-English interface", /html\[data-ui\] header\[data-top-bar\]/.test(css), true);
  check("Settings: each choice 44px, named in its own language", /role="radio"\s*lang=\{l\.id\}/.test(panel) && /h-11 min-w-11/.test(panel.slice(panel.indexOf("function InterfaceLanguage"))), true);
  const sync = read("src/i18n/use-t.tsx");
  check("UiLangSync: takes ui= out of the address with the rest kept", /replaceState\(window\.history\.state, "", `\$\{pathname\}\$\{withoutUi\(search\)\}\$\{hash\}`\)/.test(sync), true);
  check("UiLangSync: ?ui= saved through uiParamStep (so ?ui=en sticks)", /const step = uiParamStep\(asked, getSettings\(\)\.uiLang\);/.test(sync) && /if \(step\.save\) updateSettings\(\{ uiLang: step\.save \}\);/.test(sync), true);
  check("UiLangSync: the page shows only once the reader's language is drawn", /if \(lang !== getUiLang\(\)\) return;/.test(sync) && /removeAttribute\("data-ui-wait"\)/.test(sync), true);
  for (const f of ["src/i18n/ui-lang-flag.ts", "src/i18n/use-t.tsx", "src/i18n/index.ts"]) {
    const src = read(f);
    check(`${f}: nothing Safari 15.6 lacks`, /\.at\(|structuredClone|findLast|replaceAll|\(\?<[!=]|Object\.hasOwn\b/.test(src), false);
  }
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

/**
 * The interface language switch, shipped dark (Dec 28; src/i18n/ui-lang-flag.ts, use-t.tsx, settings.ts uiLang).
 *   npx tsx scripts/test-ui-lang.mts
 *
 *  - THE flag is off: nobody gets Spanish, and Settings doesn't offer the switch, unless this device opted in (?ui=es)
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
check("THE flag: off (shipped dark)", F.UI_LANG_DEFAULT_ON, false);
check("without the preview: the switch is not offered", F.uiLangAvailable(false), false);
check("with this device's preview: offered", F.uiLangAvailable(true), true);
check("a saved Español without the preview: English", F.effectiveUiLang("es", false, null), "en");
check("a saved Español with the preview: Español", F.effectiveUiLang("es", true, null), "es");
check("the flag on later: a saved Español shows for anyone", F.effectiveUiLang("es", false, null, true), "es");
check("nothing saved, flag on later: still English", F.effectiveUiLang(undefined, false, null, true), "en");

/* ---------- 2. ?ui= ---------- */
check("?ui=es", F.uiAsked("?ui=es"), "es");
check("?ui=en", F.uiAsked("?ui=en"), "en");
check("in the middle", F.uiAsked("?v=web&ui=es&x=1"), "es");
check("another language: ignored", F.uiAsked("?ui=de"), null);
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
  for (const setting of [undefined, null, "en", "es", "fr", 3])
    for (const stored of [false, true])
      for (const search of ["", "?ui=es", "?ui=en", "?a=1&ui=es&b=2", "?ui=de", "?xui=es"]) {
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
        if (scriptLang === "es") check(`Spanish (${JSON.stringify(setting)}, ${stored}, ${search}): lang, data-ui and the wait (with its time limit)`, [page.attrs.lang, page.attrs["data-ui"], "data-ui-wait" in page.attrs, page.timers], ["es", "es", true, 1]);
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
  check("storage blocked: no error, English", [threw, attrs.lang ?? "en"], [false, "en"]);
  // ?ui=es works even when storage is blocked (for this page)
  const attrs2: Record<string, string> = {};
  new Function("s", "document", "localStorage", "location", "setTimeout", F.uiLangInitJs("s"))({}, { documentElement: { setAttribute: (k: string, v: string) => (attrs2[k] = v) } }, blocked, { search: "?ui=es" }, () => 0);
  check("storage blocked, ?ui=es: Spanish for this page", attrs2.lang, "es");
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
  check("Settings: the switch only where it is available", /\{uiLangOffered && <InterfaceLanguage \/>\}/.test(panel) && /const uiLangOffered = useUiLangAvailable\(\);/.test(panel), true);
  check("Settings: each choice 44px, named in its own language", /role="radio"\s*lang=\{l\.id\}/.test(panel) && /h-11 min-w-11/.test(panel.slice(panel.indexOf("function InterfaceLanguage"))), true);
  const sync = read("src/i18n/use-t.tsx");
  check("UiLangSync: takes ui= out of the address with the rest kept", /replaceState\(window\.history\.state, "", `\$\{pathname\}\$\{withoutUi\(search\)\}\$\{hash\}`\)/.test(sync), true);
  check("UiLangSync: the page shows only once the reader's language is drawn", /if \(lang !== getUiLang\(\)\) return;/.test(sync) && /removeAttribute\("data-ui-wait"\)/.test(sync), true);
  for (const f of ["src/i18n/ui-lang-flag.ts", "src/i18n/use-t.tsx", "src/i18n/index.ts"]) {
    const src = read(f);
    check(`${f}: nothing Safari 15.6 lacks`, /\.at\(|structuredClone|findLast|replaceAll|\(\?<[!=]|Object\.hasOwn\b/.test(src), false);
  }
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

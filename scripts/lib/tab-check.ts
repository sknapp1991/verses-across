/**
 * The two-tab design in a real browser (hub 531db170; Fable, Dec 24): on a study page (an article, the Study lab,
 * Themes), a click on a link into the reader opens the reader's tab and the study page stays. Three starting tabs: a
 * fresh one (no name), one the site already named after itself (as DomainMove names every unnamed tab before the page's
 * own code runs: the case that used to fail), and the installed app (one window: no new tab). A real mouse click on
 * the page's first visible /read/ link (or, where the page has none, a plain /read/ link added to it: the same click
 * listener sees it); the new tab, if any, is found and closed. Used by scripts/preview-articles.mts and
 * scripts/preview-lab-landing.mts with --tabs (preview-themes.mts round 4 runs its own copy on a theme page).
 */
type Cdp = <T = Record<string, unknown>>(method: string, params?: Record<string, unknown>) => Promise<T>;
type Deps = { cdp: Cdp; evalJs: <T>(expr: string) => Promise<T>; sleep: (ms: number) => Promise<unknown>; open: (url: string) => Promise<unknown> };
type Target = { targetId: string; type: string; url: string };

export async function tabCheck(d: Deps, url: string, path: string) {
  const fails: string[] = [];
  const report: Record<string, string> = {};
  const run = async (label: string, before: string, inject?: string) => {
    let script: string | undefined;
    if (inject) script = (await d.cdp<{ identifier: string }>("Page.addScriptToEvaluateOnNewDocument", { source: inject })).identifier;
    await d.evalJs(`window.name = ${JSON.stringify(before)}`);
    await d.open(url);
    const name = await d.evalJs<string>("window.name");
    const box = await d.evalJs<{ x: number; y: number; href: string; added: boolean }>(`(() => {
      let a = [...document.querySelectorAll('main a[href^="/read/"]')].filter((x) => x.offsetParent && !x.target)[0], added = false;
      if (!a) { a = document.createElement("a"); a.href = "/read/bible/jhn/3"; a.textContent = "John 3"; a.style.cssText = "position:relative;display:inline-block;padding:12px;z-index:99"; (document.querySelector("main h1") || document.querySelector("main")).after(a); added = true; }
      a.scrollIntoView({ block: "center" }); const b = a.getBoundingClientRect();
      return { x: b.left + Math.min(20, b.width / 2), y: b.top + b.height / 2, href: a.getAttribute("href"), added };
    })()`);
    const pages = async () => (await d.cdp<{ targetInfos: Target[] }>("Target.getTargets")).targetInfos.filter((t) => t.type === "page");
    const before0 = (await pages()).map((t) => t.targetId);
    await d.cdp("Input.dispatchMouseEvent", { type: "mousePressed", x: box.x, y: box.y, button: "left", clickCount: 1 });
    await d.cdp("Input.dispatchMouseEvent", { type: "mouseReleased", x: box.x, y: box.y, button: "left", clickCount: 1 });
    await d.sleep(2500);
    const fresh = (await pages()).filter((t) => before0.indexOf(t.targetId) < 0);
    // (only reader tabs count: headless Edge now and then opens a page of its own, a sign-in "/oauth/authorize")
    const opened = fresh.filter((t) => /^\/read\//.test(new URL(t.url).pathname));
    const others = fresh.filter((t) => opened.indexOf(t) < 0);
    const here = await d.evalJs<string>("location.pathname").catch(() => "?");
    for (const t of fresh) await d.cdp("Target.closeTarget", { targetId: t.targetId });
    // (this page to the front again: a page left in the background runs no CSS transitions, which later checks need)
    await d.cdp("Page.bringToFront");
    if (script) await d.cdp("Page.removeScriptToEvaluateOnNewDocument", { identifier: script });
    report[label] = `tab named ${JSON.stringify(name)}; clicked ${box.href.split("?")[0]}${box.added ? " (added)" : ""}; new tabs ${opened.length}${opened.length ? " (" + opened.map((t) => new URL(t.url).pathname).join(",") + ")" : ""}${others.length ? `; ignored ${others.map((t) => new URL(t.url).pathname).join(",")}` : ""}; this tab now ${here}`;
    return { name, opened: opened.length, here };
  };
  const fresh = await run("fresh", "");
  if (!(fresh.name === "va-study" && fresh.opened === 1 && fresh.here === path)) fails.push(`${path}: a fresh tab (${report.fresh})`);
  const site = await run("site-named", "", `if (!window.name) window.name = "site-" + location.host;`);
  if (!(site.name === "va-study" && site.opened === 1 && site.here === path)) fails.push(`${path}: a tab the site named after itself (${report["site-named"]})`);
  const app = await run("standalone", "", `Object.defineProperty(navigator, "standalone", { get: () => true });`);
  if (app.opened !== 0) fails.push(`${path}: the installed app opened a new tab (${report.standalone})`);
  await d.evalJs(`window.name = ""`);
  return { report, fails };
}

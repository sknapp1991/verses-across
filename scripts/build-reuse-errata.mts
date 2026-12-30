/**
 * Which errata log (docs/errata/*.md) goes with each version, for the "Reuse this text" box (src/lib/reuse.ts): the
 * pages are rendered on the Worker, which can't read docs/, so the answer is kept in data/reuse-errata.json.
 *
 *   "version": the log names this version itself (eBible: its import id in a "## id:" heading or a numbered "**id (" item;
 *              Project Gutenberg: its "### #<ebook>" heading; Brenton's Greek: ebible-grcbrent.md)
 *   "source":  the log is for the version's source site as a whole (Sefaria, Wikisource, Perseus...), not sorted by text
 *
 * Run after an errata log changes: npx tsx scripts/build-reuse-errata.mts  (scripts/test-reuse.mts checks it's current)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { catalog } from "../src/lib/catalog";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "data", "reuse-errata.json");
const read = (f: string) => readFileSync(join(ROOT, "docs", "errata", f), "utf8");

export type ErrataEntry = { file: string; scope: "version" | "source" };

/** Source sites whose log isn't sorted by text: the version's link says "this source's texts". */
const BY_HOST: [RegExp, string][] = [
  [/(^|\.)sefaria\.org$/, "sefaria.md"],
  [/(^|\.)wikisource\.org$/, "wikisource.md"],
  [/(^|\.)sacred-texts\.com$/, "sacred-texts.md"],
  [/^classics\.mit\.edu$/, "internet-classics-archive.md"],
  [/^penelope\.uchicago\.edu$/, "lacuscurtius.md"],
  [/^justus\.anglican\.org$/, "justus-anglican.md"],
];

export function buildReuseErrata(): Record<string, ErrataEntry> {
  // eBible ids the log names on purpose: "## dhn: ..." / "## vid, lbm: ..." headings and "1. **asg (...)" items
  // (not passing mentions, and not "**ada, lga.** No source problems found")
  const ebibleIds = new Set<string>();
  for (const line of read("ebible.md").split("\n")) {
    // (eBible ids may hold capitals: "gubBl", "nchBl")
    const h = /^## ([A-Za-z0-9]+(?:, [A-Za-z0-9]+)*):/.exec(line);
    const item = /^\d+\. \*\*([A-Za-z0-9]+(?:, [A-Za-z0-9]+)*)[ .(]/.exec(line);
    const m = h ?? (item && !/no source problems/i.test(line) ? item : null);
    if (m) for (const id of m[1].split(", ")) ebibleIds.add(id);
  }
  const gutenberg = new Set([...read("gutenberg.md").matchAll(/^### #(\d+)/gm)].map((m) => m[1]));
  const perseus = read("perseus.md");

  const out: Record<string, ErrataEntry> = {};
  for (const v of catalog.versions) {
    const imp = (v as { import?: { provider?: string; id?: string; parts?: { id: string }[] } }).import;
    const ids = imp ? [imp.id, ...(imp.parts ?? []).map((p) => p.id)].filter(Boolean) as string[] : [];
    const host = new URL(v.sourceUrl).host;
    const gid = /gutenberg\.org\/ebooks\/(\d+)/.exec(v.sourceUrl)?.[1];
    if (ids.includes("grcbrent")) out[v.id] = { file: "ebible-grcbrent.md", scope: "version" };
    else if (imp?.provider === "ebible" && ids.some((id) => ebibleIds.has(id))) out[v.id] = { file: "ebible.md", scope: "version" };
    else if (gid && gutenberg.has(gid)) out[v.id] = { file: "gutenberg.md", scope: "version" };
    else if (/github\.com\/PerseusDL\//.test(v.sourceUrl)) {
      // Perseus: the log's headings carry the text's CTS id (tlg0627.tlg002...); the version's link names its author's folder
      const author = /\/data\/(tlg\d+|phi\d+)/.exec(v.sourceUrl)?.[1];
      if (author && perseus.includes(`${author}.`)) out[v.id] = { file: "perseus.md", scope: "version" };
      else out[v.id] = { file: "perseus.md", scope: "source" };
    } else {
      const f = BY_HOST.find(([re]) => re.test(host))?.[1];
      if (f) out[v.id] = { file: f, scope: "source" };
    }
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const data = buildReuseErrata();
  writeFileSync(OUT, `{\n${Object.entries(data).map(([k, e]) => ` ${JSON.stringify(k)}: ${JSON.stringify(e)}`).join(",\n")}\n}\n`);
  const n = Object.values(data);
  console.log(`reuse-errata: ${n.filter((e) => e.scope === "version").length} versions named in a log, ${n.filter((e) => e.scope === "source").length} by source site → data/reuse-errata.json`);
}

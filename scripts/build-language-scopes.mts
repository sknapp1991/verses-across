/**
 * What each version covers and where "Start reading" opens, for the language pages (src/app/languages), read once from
 * data/texts into data/language-scopes.json (src/lib/language-scope-server.ts does the reading; language-scopes.ts
 * serves the JSON to the pages). The pages never read data/texts themselves: doing that inside next build pushed the
 * Workers build past its 20 minutes (Dec 30).
 *
 *   npx tsx scripts/build-language-scopes.mts           write the file (after importing or changing any text)
 *   npx tsx scripts/build-language-scopes.mts --check   fail if the file is out of date (scripts/test-languages-pages.mts runs this check too)
 *
 * Every version except Library books (one book each, opened at its first chapter: worked out without files) and gap
 * fillers (shown inside another version's column). A version whose text folder is missing fails the script.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { catalog, isLiteratureWork } from "../src/lib/catalog";
import { computeVersionScope } from "../src/lib/language-scope-server";
import { packScope, type PackedScope } from "../src/lib/language-scopes";

const OUT = join(process.cwd(), "data", "language-scopes.json");

export function buildLanguageScopes(): Record<string, PackedScope> {
  const out: Record<string, PackedScope> = {};
  for (const v of catalog.versions) if (!v.fillsGap && !isLiteratureWork(v.work)) out[v.id] = packScope(computeVersionScope(v));
  return out;
}

/** One version per line, so a change shows as a one-line diff. */
export const languageScopesJson = (data: Record<string, PackedScope>) =>
  `{\n${Object.entries(data).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`;

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/build-language-scopes.mts")) {
  const t0 = Date.now();
  const text = languageScopesJson(buildLanguageScopes());
  if (process.argv.includes("--check")) {
    let old = "";
    try {
      old = readFileSync(OUT, "utf8").replace(/\r\n/g, "\n");
    } catch {
      /* missing */
    }
    if (old !== text) {
      console.error("data/language-scopes.json is out of date: run npx tsx scripts/build-language-scopes.mts");
      process.exit(1);
    }
    console.log(`data/language-scopes.json is current (${Date.now() - t0} ms)`);
  } else {
    writeFileSync(OUT, text);
    console.log(`data/language-scopes.json: ${Object.keys(JSON.parse(text)).length} versions, ${text.length} bytes, ${Date.now() - t0} ms`);
  }
}

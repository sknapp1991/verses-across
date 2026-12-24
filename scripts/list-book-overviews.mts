/**
 * Writes src/lib/book-overviews-data.ts, the list of every file in data/book-overviews/. Run after adding one:
 *   npx tsx scripts/list-book-overviews.mts
 */
import { readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIR = path.join(ROOT, "data", "book-overviews");
const files: string[] = [];
for (const w of readdirSync(DIR).sort()) for (const f of readdirSync(path.join(DIR, w)).sort()) if (f.endsWith(".json")) files.push(`${w}/${f}`);

const out = `/**
 * Every book overview (book-overviews.ts). Written by scripts/list-book-overviews.mts: don't edit by hand.
 * Server only (landing-page.tsx): all the files together are too big to send to a browser.
 */
import type { BookOverview } from "./book-overviews";
${files.map((f, i) => `import o${i} from "../../data/book-overviews/${f}";`).join("\n")}

export const BOOK_OVERVIEWS = [
${files.map((_, i) => `  o${i},`).join("\n")}
] as unknown as BookOverview[];

/** A book's overview, when it has one that isn't a draft. */
export const overviewOf = (work: string, book: string): BookOverview | undefined => BOOK_OVERVIEWS.find((o) => !o.draft && o.work === work && o.book === book);
`;
writeFileSync(path.join(ROOT, "src", "lib", "book-overviews-data.ts"), out);
console.log(`${files.length} overviews listed`);

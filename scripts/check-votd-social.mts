/**
 * Checks data/social/votd-*.json (the verse-of-the-day rows handed to the social session): one row per day with no gaps,
 * each passageId ("work/book/chapter:verse") is the daily list's entry for that date (src/lib/daily.ts), and each
 * shortQuote is at most 100 characters (YouTube title limit) and a verbatim substring of that verse in data/texts (a trailing "…" is ignored),
 * starting and ending at word boundaries. Exits 1 on any failure.
 *
 *   npx tsx scripts/check-votd-social.mts [file.json]
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { dailyOnDay } from "../src/lib/daily";

const ROOT = path.resolve(import.meta.dirname, "..");
const FILE = path.resolve(process.argv[2] ?? path.join(ROOT, "data", "social", "votd-2026-12-28-to-2027-01-10.json"));
type Row = { date: string; reference: string; passageId: string; version: string; shortQuote: string; shareUrl: string };
const rows: Row[] = JSON.parse(readFileSync(FILE, "utf8"));
const day = (s: string) => Date.parse(`${s}T00:00:00Z`) / 86_400_000;
const letter = /[\p{L}\p{M}\p{N}]/u;

let failed = 0;
rows.forEach((r, i) => {
  const errors: string[] = [];
  if (i > 0 && day(r.date) !== day(rows[i - 1].date) + 1) errors.push("date does not follow the previous row");
  const d = dailyOnDay(day(r.date));
  if (r.passageId !== `${d.work}/${d.book}/${d.chapter}:${d.verse}`) errors.push("not the daily list's passage for this date");
  const file = JSON.parse(readFileSync(path.join(ROOT, "data", "texts", d.work, r.version, d.book, `${d.chapter}.json`), "utf8"));
  const text: string = file.verses.find((v: { v: string }) => v.v === d.verse)?.t ?? "";
  const quote = r.shortQuote.replace(/…$/, "");
  if ([...r.shortQuote].length > 100) errors.push(`${[...r.shortQuote].length} characters`);
  const at = text.indexOf(quote);
  if (!quote || at < 0) errors.push("not a verbatim substring of the verse");
  else if (letter.test(text[at - 1] ?? "") || letter.test(text[at + quote.length] ?? "")) errors.push("cut inside a word");
  if (!r.shareUrl.endsWith(`?v=${r.version}#v${d.verse}`) || !r.shareUrl.includes(`/read/${d.work}/${d.book}/${d.chapter}?`)) errors.push("shareUrl does not match the passage");
  console.log(`${errors.length ? "FAIL" : "ok  "} ${r.date} ${r.passageId} [${[...r.shortQuote].length}]${errors.length ? ` ${errors.join("; ")}` : ""}`);
  failed += errors.length;
});
if (rows.length !== 14) (failed++, console.log(`FAIL ${rows.length} rows, expected 14`));
console.log(failed ? `\n${failed} FAILED` : "\nall good");
process.exit(failed ? 1 : 0);

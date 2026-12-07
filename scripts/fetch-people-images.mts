/**
 * Pictures for the private lab's people profiles (my brother, hub b81ba4ff): for every name in
 * data/articles/references.json `names` with a `wiki` title, the Wikipedia page's lead image (prop=pageimages, any
 * licence, so the non-free ones can be counted and left out), then that file's licence and author from Wikimedia
 * Commons (imageinfo + extmetadata). A picture is KEPT only when
 * - the file is on Commons itself (a file Wikipedia hosts locally is non-free or fair use: never kept), and
 * - its licence is Public domain, CC0, CC BY or CC BY-SA (any version);
 * and the name is not on the SKIP list. Nothing is downloaded into the repo: the site hotlinks the ~320 px Commons
 * thumbnail (upload.wikimedia.org) with the credit beneath it.
 *
 *   npx tsx scripts/fetch-people-images.mts
 *     → data/people/images.json   name → { thumbUrl, pageUrl, artist, license, licenseUrl }
 *     (then npx tsx scripts/build-people.mts, or build-articles, to put them in src/lib/people-data.ts)
 *
 * Polite: a plain User-Agent with no personal details, one request at a time (50 titles each, so 4 or so in all), a
 * pause between requests, and the server's Retry-After honoured when it asks us to slow down.
 */
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Names that never get a figural picture, whatever Wikipedia leads with: the profile shows the initial card instead.
 * Add more here with the reason.
 */
export const SKIP: Record<string, string> = {
  "al-Khidr": "no figural image of al-Khidr (Islamic sensitivities)",
  "Ibn Arabi": "no figural portrait of a revered Sufi master (Islamic sensitivities)",
  Lotan: "Wikipedia's lead image is Doré's biblical Leviathan, not the Ugaritic Lotan",
  Vasuki: "Wikipedia's lead image is a statue of Shiva, not of Vasuki",
};

export type PersonImage = { thumbUrl: string; pageUrl: string; artist: string; license: string; licenseUrl: string };

/** Public domain (also the Public Domain Mark, "PDM-owner"), CC0, CC BY or CC BY-SA, any version (Commons' LicenseShortName). Nothing else. */
export const freeLicense = (lic: string) =>
  /^public domain\b/i.test(lic) || /^pdm?\b/i.test(lic) || /^cc0\b/i.test(lic) || /^cc[ -]by(-sa)?([ -]\d(\.\d)?)?( [a-z-]{2,})?$/i.test(lic.trim());

const ROOT = path.resolve(import.meta.dirname, "..");
const UA = "VersesAcross/1.0 (build script)";
const WIKI = "https://en.wikipedia.org/w/api.php";
const COMMONS = "https://commons.wikimedia.org/w/api.php";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function api<T>(base: string, params: Record<string, string>): Promise<T> {
  const url = `${base}?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", ...params })}`;
  for (let tries = 0; tries < 8; tries++) {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    const text = await res.text();
    if (res.ok) {
      try {
        const json = JSON.parse(text) as T;
        await sleep(1500);
        return json;
      } catch {
        // not JSON: asked to slow down
      }
    }
    // 429 and friends: wait as long as the server asks (Retry-After), and longer each time
    const wait = Math.max(Number(res.headers.get("retry-after")) || 0, 15 * (tries + 1)) * 1000;
    console.error(`  ${res.status} from ${new URL(base).host}; waiting ${Math.round(wait / 1000)} s`);
    await sleep(wait);
  }
  throw new Error(`the API kept refusing: ${url}`);
}

const plain = (html = "") =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:)])/g, "$1")
    .trim();
/** "Unknown author Unknown author" (Commons' template says it twice) → once; footnote marks ("[1]") out. */
export const tidyArtist = (s: string) =>
  s
    .replace(/\s*\[\d+\]/g, "")
    .replace(/^(.+?) \1$/, "$1")
    .trim();
const short = (s: string, n = 100) => (s.length > n ? `${s.slice(0, n - 1).trim()}…` : s);

/** Commons' thumbnail address on upload.wikimedia.org, without the tracking query. */
export const uploadThumb = (u: string) => u.replace(/^https:\/\/thumb\.wikimedia\.org\//, "https://upload.wikimedia.org/").replace(/\?.*$/, "");

type ExtMeta = Record<string, { value: string } | undefined>;
type FilePage = { title: string; missing?: boolean; imagerepository?: string; imageinfo?: { thumburl?: string; descriptionurl: string; extmetadata?: ExtMeta }[] };

async function main() {
  const refs = JSON.parse(readFileSync(path.join(ROOT, "data/articles/references.json"), "utf8")) as { names: Record<string, { wiki?: string }> };
  const out: Record<string, PersonImage> = {};
  const none: string[] = [];
  const rejected: string[] = [];
  const skipped: string[] = [];
  // 1. each page's lead image, any licence (so the non-free ones are seen and counted), 50 pages a request
  const ask: [string, string][] = [];
  for (const [name, r] of Object.entries(refs.names)) {
    if (SKIP[name]) skipped.push(`${name} (${SKIP[name]})`);
    else if (!r.wiki) none.push(`${name}: no Wikipedia page`);
    else ask.push([name, r.wiki]);
  }
  const lead = new Map<string, string>(); // wiki title as asked → file name
  for (let i = 0; i < ask.length; i += 50) {
    const batch = ask.slice(i, i + 50).map((a) => a[1]);
    const res = await api<{ query?: { normalized?: { from: string; to: string }[]; redirects?: { from: string; to: string }[]; pages?: { title: string; pageimage?: string }[] } }>(WIKI, {
      titles: batch.join("|"),
      redirects: "1",
      prop: "pageimages",
      piprop: "name",
      pilicense: "any",
      pilimit: "50",
    });
    const q = res.query ?? {};
    const byTitle = new Map((q.pages ?? []).map((p) => [p.title, p.pageimage]));
    const step = (t: string, list?: { from: string; to: string }[]) => list?.find((x) => x.from === t)?.to ?? t;
    for (const t of batch) {
      const file = byTitle.get(step(step(t, q.normalized), q.redirects));
      if (file) lead.set(t, file);
    }
    console.error(`  lead images: ${Math.min(i + 50, ask.length)} of ${ask.length} pages asked`);
  }
  // 2. Commons itself, 50 files a request: a file only Wikipedia hosts comes back missing (non-free or fair use)
  const files = Array.from(new Set(lead.values()));
  const info = new Map<string, FilePage>(); // file name with underscores → its Commons page
  const key = (f: string) => f.replace(/^File:/, "").replace(/ /g, "_");
  for (let i = 0; i < files.length; i += 50) {
    const batch = files.slice(i, i + 50);
    const res = await api<{ query?: { normalized?: { from: string; to: string }[]; pages?: FilePage[] } }>(COMMONS, {
      titles: batch.map((f) => `File:${f}`).join("|"),
      prop: "imageinfo",
      iiprop: "url|extmetadata",
      iiurlwidth: "320",
    });
    for (const p of res.query?.pages ?? []) info.set(key(p.title), p);
    console.error(`  Commons: ${Math.min(i + 50, files.length)} of ${files.length} files asked`);
  }
  for (const [name, wiki] of ask) {
    const file = lead.get(wiki);
    if (!file) {
      none.push(`${name}: the page has no lead image`);
      continue;
    }
    const page = info.get(key(file));
    const ii = page?.imageinfo?.[0];
    if (!page || page.missing || page.imagerepository !== "local" || !ii) {
      rejected.push(`${name}: ${file} is not on Commons (Wikipedia's own copy: non-free or fair use)`);
      continue;
    }
    const m = ii.extmetadata ?? {};
    const license = plain(m.LicenseShortName?.value);
    if (!license || !freeLicense(license) || /^true$/i.test(plain(m.NonFree?.value))) {
      rejected.push(`${name}: ${file}: ${license || "no licence"}`);
      continue;
    }
    if (!ii.thumburl) {
      none.push(`${name}: ${file} has no thumbnail`);
      continue;
    }
    const artist = short(tidyArtist(plain(m.Artist?.value) || plain(m.Credit?.value)) || "Unknown author");
    const pageUrl = ii.descriptionurl;
    out[name] = {
      thumbUrl: uploadThumb(ii.thumburl),
      pageUrl,
      artist,
      license,
      licenseUrl: plain(m.LicenseUrl?.value) || pageUrl,
    };
  }
  mkdirSync(path.join(ROOT, "data", "people"), { recursive: true });
  writeFileSync(path.join(ROOT, "data", "people", "images.json"), `${JSON.stringify(out, null, 2)}\n`);
  const total = Object.keys(refs.names).length;
  console.log(`images.json: ${Object.keys(out).length} of ${total} names have a free picture; ${rejected.length} rejected; ${none.length} without one; ${skipped.length} skipped`);
  for (const s of skipped) console.log(`SKIPPED ${s}`);
  for (const s of rejected) console.log(`REJECTED ${s}`);
  for (const s of none) console.log(`NONE ${s}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) await main();

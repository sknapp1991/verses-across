/**
 * The Wikimedia Commons files behind two private lab pages: Sacred art across the ages (src/lib/sacred-art.ts) and
 * Sacred music across the ages (src/lib/sacred-music.ts). For every file named there it asks the Commons API for the
 * licence (extmetadata.LicenseShortName), the 500 px thumbnail, a 1280 px view for the in-page viewer, the original's
 * address and the credit, and keeps only files whose licence is Public domain or CC0 (pictures) or Public domain,
 * CC0 or CC BY without ShareAlike (recordings). Anything else is listed as DROPPED and left out of the output, so
 * the pages simply don't show it.
 *
 *   npx tsx scripts/build-sacred-commons.mts
 *     → src/lib/sacred-commons.ts   (re-run after adding or changing a file in either data module)
 *
 * Polite: a plain User-Agent with no personal details, up to 50 titles per request, a pause between requests.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { ART_FILES } from "../src/lib/sacred-art";
import { AUDIO_FILES } from "../src/lib/sacred-music";

const ROOT = path.resolve(import.meta.dirname, "..");
const UA = "VersesAcrossBot/1.0 (build script)";
const API = "https://commons.wikimedia.org/w/api.php";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Info = {
  url: string;
  thumburl?: string;
  width: number;
  height: number;
  mime: string;
  extmetadata?: Record<string, { value: string }>;
  derivatives?: { src: string; type: string }[];
};
type Page = { title: string; missing?: string; imageinfo?: Info[]; videoinfo?: Info[] };

/** Pictures through imageinfo (with a thumbnail width); recordings through videoinfo, which also lists Commons' MP3 copies. */
async function query(titles: string[], width?: number, audio = false): Promise<Map<string, Info>> {
  const out = new Map<string, Info>();
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      formatversion: "2",
      titles: batch.map((t) => `File:${t}`).join("|"),
      ...(audio
        ? { prop: "videoinfo", viprop: "url|extmetadata|size|mime|derivatives" }
        : { prop: "imageinfo", iiprop: "url|extmetadata|size|mime", ...(width ? { iiurlwidth: String(width) } : {}) }),
    });
    let json: { query?: { pages?: Page[]; normalized?: { from: string; to: string }[] } } | null = null;
    for (let tries = 0; tries < 5 && !json; tries++) {
      const res = await fetch(`${API}?${params}`, { headers: { "User-Agent": UA } });
      const text = await res.text();
      try {
        json = JSON.parse(text);
      } catch {
        await sleep(15000 * (tries + 1)); // asked to slow down
      }
    }
    if (!json) throw new Error("Commons API kept refusing");
    const norm = new Map((json.query?.normalized ?? []).map((n) => [n.to, n.from]));
    for (const p of json.query?.pages ?? []) {
      const asked = (norm.get(p.title) ?? p.title).replace(/^File:/, "");
      const info = (audio ? p.videoinfo : p.imageinfo)?.[0];
      if (info) out.set(asked, info);
    }
    await sleep(1500);
  }
  return out;
}

const plain = (html = "") =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const short = (s: string, n = 110) => (s.length > n ? `${s.slice(0, n - 1).trim()}…` : s);

const pictureOk = (lic: string) => /^public domain$/i.test(lic) || /^pd\b/i.test(lic) || /^cc0/i.test(lic);
const audioOk = (lic: string) => pictureOk(lic) || (/^cc by \d/i.test(lic) && !/sa/i.test(lic));

export type CommonsFile = { thumb?: string; large?: string; mp3?: string; full: string; page: string; licence: string; credit: string; w: number; h: number; mime: string };

const art = [...new Set(ART_FILES)];
const audio = [...new Set(AUDIO_FILES)];
const thumbs = await query(art, 500);
const larges = await query(art, 1280);
const sounds = await query(audio, undefined, true);

const keep: Record<string, CommonsFile> = {};
const dropped: string[] = [];
function add(title: string, info: Info | undefined, ok: (l: string) => boolean, large?: Info) {
  if (!info) {
    dropped.push(`${title}: not found on Commons`);
    return;
  }
  const m = info.extmetadata ?? {};
  const licence = plain(m.LicenseShortName?.value) || "unknown";
  if (!ok(licence)) {
    dropped.push(`${title}: ${licence}`);
    return;
  }
  const artist = plain(m.Artist?.value);
  const credit = plain(m.Credit?.value);
  // an MP3 copy for browsers that can't play Ogg or FLAC (old Safari): Commons' own transcode, or the file itself
  const mp3 = info.mime === "audio/mpeg" ? info.url : info.derivatives?.find((d) => /audio\/mpeg/.test(d.type))?.src;
  keep[title] = {
    ...(info.thumburl ? { thumb: info.thumburl } : {}),
    ...(large?.thumburl ? { large: large.thumburl } : {}),
    ...(mp3 ? { mp3 } : {}),
    full: info.url,
    page: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(title.replace(/ /g, "_"))}`,
    licence,
    credit: short([artist, credit].filter(Boolean).join(" · ") || "Wikimedia Commons"),
    w: info.width,
    h: info.height,
    mime: info.mime,
  };
}
for (const t of art) add(t, thumbs.get(t), pictureOk, larges.get(t));
for (const t of audio) add(t, sounds.get(t), audioOk);

const file = `/**
 * GENERATED by scripts/build-sacred-commons.mts from the Wikimedia Commons API (${new Date().toISOString().slice(0, 10)}): every picture
 * and recording on the Sacred art and Sacred music pages, with the licence Commons gives it, its thumbnail, a larger
 * view, the original and the credit. Only Public domain / CC0 pictures and Public domain / CC0 / CC BY recordings are
 * kept. Don't edit by hand; re-run the script.
 */
export type CommonsFile = { thumb?: string; large?: string; mp3?: string; full: string; page: string; licence: string; credit: string; w: number; h: number; mime: string };

export const COMMONS: Record<string, CommonsFile> = ${JSON.stringify(keep, null, 2)};
`;
await writeFile(path.join(ROOT, "src", "lib", "sacred-commons.ts"), file);
console.log(`${Object.keys(keep).length} files kept (${art.filter((t) => keep[t]).length} pictures, ${audio.filter((t) => keep[t]).length} recordings) → src/lib/sacred-commons.ts`);
for (const d of dropped) console.log(`DROPPED ${d}`);

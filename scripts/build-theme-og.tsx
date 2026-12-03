/**
 * Share pictures for the scripture themes (docs/seo-plan.md 1.9: theme pages had no og:image): one 1200×630 PNG per
 * Verses Across theme in public/themes/index.json, made at build time into public/og/themes/<id>.png (git-ignored,
 * like the books' and the articles' pictures). The picture is the theme's name and how widely it runs, beside the
 * articles' cover drawing (src/lib/article-cover.ts: a circle per tradition, here the theme's leading ones). Library
 * Across's themes use that site's picture. Static files: no image rendering on the server, nothing fetched.
 *
 * Runs in `npm run pack` (prebuild) and `npm run og`, after build-og.tsx (which clears public/og/ when it redraws).
 * Skips work when the themes, the cover and this script haven't changed since the last run.
 *   npx tsx scripts/build-theme-og.tsx
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { coverSvg } from "../src/lib/article-cover";
import type { Theme, ThemeSummary } from "../src/lib/themes";

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "public", "og", "themes");
const STAMP = path.join(OUT, ".stamp");

// the site's light look (as build-og.tsx)
const INK = "#1f1d1a";
const MUTED = "#5f5a52";
const ACCENT = "#b45309";
const BG = "#fbfaf7";
const LINE = "#e7e2d8";

// the traditions most readers know first (as the theme pages' descriptions: src/lib/themes-server.ts LEAD)
const LEAD = ["christianity", "islam", "judaism", "buddhism", "hinduism"];
const rank = (id: string) => (LEAD.includes(id) ? LEAD.indexOf(id) : LEAD.length);

async function main() {
  const all = JSON.parse(await readFile(path.join(ROOT, "public", "themes", "index.json"), "utf8")) as ThemeSummary[];
  const index = all.filter((t) => (t.side ?? "scriptures") === "scriptures");
  // each theme's traditions, most-known first (from its own file)
  const traditions = new Map<string, string[]>();
  for (const t of index) {
    try {
      const full = JSON.parse(await readFile(path.join(ROOT, "public", "themes", `${t.id}.json`), "utf8")) as Theme;
      traditions.set(t.id, [...full.traditions].sort((a, b) => rank(a.id) - rank(b.id)).map((tr) => tr.name));
    } catch {
      traditions.set(t.id, []);
    }
  }
  const stamp = createHash("sha1")
    .update(JSON.stringify(index.map((t) => [t.id, t.name, t.group, t.traditions, t.passages, traditions.get(t.id)])))
    .update(await readFile(__filename, "utf8"))
    .update(await readFile(path.join(ROOT, "src", "lib", "article-cover.ts"), "utf8"))
    .digest("hex");
  if (existsSync(STAMP) && (await readFile(STAMP, "utf8")) === stamp) return console.log("theme og: up to date");
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  const icon = `data:image/png;base64,${(await readFile(path.join(ROOT, "public", "icon-192.png"))).toString("base64")}`;
  const t0 = Date.now();
  for (const t of index) {
    const names = traditions.get(t.id) ?? [];
    const cover = `data:image/svg+xml;base64,${Buffer.from(coverSvg({ slug: `theme-${t.id}`, traditions: names }, { w: 480, h: 630, ground: BG, ring: LINE, alpha: 0.7, px: true })).toString("base64")}`;
    const title = t.name.length > 60 ? `${t.name.slice(0, 59)}…` : t.name;
    const size = title.length > 36 ? 60 : title.length > 20 ? 72 : 88;
    const n = names.length || t.traditions;
    const shown = names.slice(0, 3).join(" · ") + (names.length > 3 ? ` · +${names.length - 3}` : "");
    const img = new ImageResponse(
      (
        <div style={{ display: "flex", width: "100%", height: "100%", background: BG, fontFamily: "Geist" }}>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 720, padding: "60px 40px 56px 72px" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 26, letterSpacing: 3, color: ACCENT, textTransform: "uppercase" }}>{`Theme · ${t.group}`}</div>
              <div style={{ fontSize: size, color: INK, marginTop: 26, lineHeight: 1.08 }}>{title}</div>
              <div style={{ fontSize: 30, color: MUTED, marginTop: 22 }}>{`across ${n} ${n === 1 ? "tradition" : "traditions"}, side by side`}</div>
              {shown && <div style={{ fontSize: 24, color: MUTED, marginTop: 14 }}>{shown}</div>}
            </div>
            <div style={{ display: "flex", alignItems: "center" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={icon} width={64} height={64} style={{ borderRadius: 14 }} alt="" />
              <div style={{ display: "flex", flexDirection: "column", marginLeft: 20 }}>
                <div style={{ fontSize: 34, color: INK }}>Verses Across</div>
                <div style={{ fontSize: 24, color: MUTED }}>versesacross.com/themes</div>
              </div>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cover} width={480} height={630} alt="" />
        </div>
      ),
      { width: 1200, height: 630 },
    );
    await writeFile(path.join(OUT, `${t.id}.png`), Buffer.from(await img.arrayBuffer()));
  }
  await writeFile(STAMP, stamp);
  console.log(`theme og: ${index.length} images in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

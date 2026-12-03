/**
 * Share pictures for the articles (docs/articles-review.md, 9; docs/seo-plan.md: articles had no og:image): one
 * 1200×630 PNG per article in public/articles/index.json, made at build time into public/og/articles/<slug>.png
 * (git-ignored, like the books' pictures from build-og.tsx). The picture is the article's cover (src/lib/article-cover.ts:
 * its volume's motif in the colours of the traditions it compares, varied by slug) beside its title. Static files: no
 * image rendering on the server, no image services, nothing fetched.
 *
 * Runs in `npm run pack` (prebuild) and `npm run og`, after build-og.tsx (which clears public/og/ when it redraws).
 * Skips work when the articles, the cover and this script haven't changed since the last run.
 *   npx tsx scripts/build-article-og.tsx
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { coverSvg } from "../src/lib/article-cover";
import { volumeName, type ArticleSummary } from "../src/lib/articles";

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "public", "og", "articles");
const STAMP = path.join(OUT, ".stamp");

// the site's light look (as build-og.tsx)
const INK = "#1f1d1a";
const MUTED = "#5f5a52";
const ACCENT = "#b45309";
const BG = "#fbfaf7";
const LINE = "#e7e2d8";

async function main() {
  const index = JSON.parse(await readFile(path.join(ROOT, "public", "articles", "index.json"), "utf8")) as ArticleSummary[];
  const stamp = createHash("sha1")
    .update(JSON.stringify(index.map((a) => [a.slug, a.title, a.volume, a.traditions])))
    .update(await readFile(__filename, "utf8"))
    .update(await readFile(path.join(ROOT, "src", "lib", "article-cover.ts"), "utf8"))
    .digest("hex");
  if (existsSync(STAMP) && (await readFile(STAMP, "utf8")) === stamp) return console.log("article og: up to date");
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  const icon = `data:image/png;base64,${(await readFile(path.join(ROOT, "public", "icon-192.png"))).toString("base64")}`;
  const t0 = Date.now();
  for (const a of index) {
    const cover = `data:image/svg+xml;base64,${Buffer.from(coverSvg(a, { w: 480, h: 630, ground: BG, ring: LINE, alpha: 0.7, px: true })).toString("base64")}`;
    const title = a.title.length > 90 ? `${a.title.slice(0, 89)}…` : a.title;
    const size = title.length > 60 ? 52 : title.length > 36 ? 62 : 74;
    const traditions = a.traditions.slice(0, 4).join(" · ") + (a.traditions.length > 4 ? ` · +${a.traditions.length - 4}` : "");
    const img = new ImageResponse(
      (
        <div style={{ display: "flex", width: "100%", height: "100%", background: BG, fontFamily: "Geist" }}>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 720, padding: "60px 40px 56px 72px" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 26, letterSpacing: 3, color: ACCENT, textTransform: "uppercase" }}>{`Vol. ${a.volume} · ${volumeName(a.volume)}`}</div>
              <div style={{ fontSize: size, color: INK, marginTop: 26, lineHeight: 1.08 }}>{title}</div>
              <div style={{ fontSize: 28, color: MUTED, marginTop: 26 }}>{traditions}</div>
            </div>
            <div style={{ display: "flex", alignItems: "center" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={icon} width={64} height={64} style={{ borderRadius: 14 }} alt="" />
              <div style={{ display: "flex", flexDirection: "column", marginLeft: 20 }}>
                <div style={{ fontSize: 34, color: INK }}>Verses Across</div>
                <div style={{ fontSize: 24, color: MUTED }}>versesacross.com/articles</div>
              </div>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cover} width={480} height={630} alt="" />
        </div>
      ),
      { width: 1200, height: 630 },
    );
    await writeFile(path.join(OUT, `${a.slug}.png`), Buffer.from(await img.arrayBuffer()));
  }
  await writeFile(STAMP, stamp);
  console.log(`article og: ${index.length} images in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

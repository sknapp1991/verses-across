// Small copies of the Explore tiles' paintings for phones, where a tile shows its painting at 44px
// (src/components/home-page.tsx TRADITION_ART). Writes <name>-sm.webp beside each painting; rerun after adding or
// changing one.
//   npx tsx scripts/build-explore-thumbs.mts
import { readFileSync, statSync } from "node:fs";
import sharp from "sharp";

const WIDTH = 192;
const src = readFileSync("src/components/home-page.tsx", "utf8");
const block = /export const TRADITION_ART[^=]*=\s*\{([\s\S]*?)\n\};/.exec(src)?.[1] ?? "";
const arts = [...block.matchAll(/^\s*"?[a-z-]+"?: "([^"]+)",?\r?$/gm)].map((m) => m[1]);
if (!arts.length) throw new Error("no TRADITION_ART in src/components/home-page.tsx");

let full = 0;
let small = 0;
for (const a of arts) {
  const from = `public/article-img/${a}.webp`;
  const to = `public/article-img/${a}-sm.webp`;
  await sharp(from).resize({ width: WIDTH }).webp({ quality: 75 }).toFile(to);
  full += statSync(from).size;
  small += statSync(to).size;
  console.log(`${to}  ${(statSync(to).size / 1024).toFixed(1)} KB (from ${(statSync(from).size / 1024).toFixed(0)} KB)`);
}
console.log(`${arts.length} thumbnails: ${(small / 1024).toFixed(0)} KB for ${(full / 1024).toFixed(0)} KB of paintings`);

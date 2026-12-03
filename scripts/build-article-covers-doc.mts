// The cover gallery for review (docs/articles-covers.md): every volume's motif on a few made-up slugs, plus the real
// articles, in a light and a dark look, as SVG files under docs/articles-covers/ (the Markdown shows them as images).
// Run: npx tsx scripts/build-article-covers-doc.mts
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { coverSvg, motifOf } from "../src/lib/article-cover";
import { VOLUMES, type ArticleSummary } from "../src/lib/articles";

const DIR = new URL("../docs/articles-covers/", import.meta.url);
rmSync(DIR, { recursive: true, force: true });
mkdirSync(DIR, { recursive: true });

// two of the six looks: the default light (--raised / --line) and the default dark
const LOOKS = { light: { ground: "#ffffff", ring: "#e2ded6" }, dark: { ground: "#24211c", ring: "#34302a" } };
const SAMPLE_TRADITIONS = [["Judaism", "Christianity", "Islam"], ["Hinduism", "Buddhism"], ["Judaism", "Christianity", "Islam", "Hinduism"]];
const SAMPLE_SLUGS = ["sample-one", "another-sample", "a-third-sample"];

const save = (name: string, svg: string) => writeFileSync(new URL(name, DIR), svg);
const img = (name: string, alt: string) => `<img src="articles-covers/${name}" width="280" alt="${alt}">`;

let md = `# Article covers: the generative system

Made by \`scripts/build-article-covers-doc.mts\` from \`src/lib/article-cover.ts\` (re-run it after changing the covers).
Each volume has its own motif, and the colours are the traditions an article compares. So two articles in the same
volume comparing the same traditions share the motif and the colours, and differ in layout: each article's slug
picks its own count, placement, rotation, scale and faint texture (rings, dots or fine lines). The same slug always
draws the same picture. On the site the ground and the faint lines are the look's own colours, so the covers sit in all six
looks; here they are shown on the default light and dark grounds. The share pictures (scripts/build-article-og.tsx)
use the same drawing, standing up, beside the title.

## Every volume, three sample slugs each

| Volume | Motif | Light | Dark |
| --- | --- | --- | --- |
`;
for (const v of VOLUMES) {
  const light: string[] = [];
  const dark: string[] = [];
  SAMPLE_SLUGS.forEach((slug, i) => {
    const a = { slug: `${slug}-${v.n}`, traditions: SAMPLE_TRADITIONS[i], volume: v.n };
    for (const [look, c] of Object.entries(LOOKS)) {
      const name = `v${v.n}-${i + 1}-${look}.svg`;
      save(name, coverSvg(a, { w: 560, h: 100, ...c, px: true }));
      (look === "light" ? light : dark).push(img(name, `${v.name}, sample ${i + 1}, ${look}`));
    }
  });
  md += `| ${v.n}. ${v.name} | ${motifOf(v.n)} | ${light.join("<br>")} | ${dark.join("<br>")} |\n`;
}

const index = JSON.parse(readFileSync(new URL("../public/articles/index.json", import.meta.url), "utf8")) as ArticleSummary[];
md += `\n## The articles today (cards, light)\n\n| Article | Volume | Cover |\n| --- | --- | --- |\n`;
for (const a of index) {
  const name = `a-${a.slug}.svg`;
  save(name, coverSvg(a, { w: 560, h: 100, ...LOOKS.light, px: true }));
  md += `| ${a.title.replace(/\|/g, "/")} | ${a.volume} | ${img(name, a.title)} |\n`;
}

md += `\n## Share pictures (the standing version, as in the 1200×630 image)\n\n`;
// one article from each volume that has any
for (const a of index.filter((x, i) => index.findIndex((y) => y.volume === x.volume) === i)) {
  const name = `og-${a.slug}.svg`;
  save(name, coverSvg(a, { w: 480, h: 630, ground: "#fbfaf7", ring: "#e7e2d8", alpha: 0.7, px: true }));
  md += `<img src="articles-covers/${name}" width="160" alt="${a.title}"> `;
}
md += "\n";
writeFileSync(new URL("../docs/articles-covers.md", import.meta.url), md);
console.log("docs/articles-covers.md written");

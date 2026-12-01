/**
 * Spot-check of the batch A13 imports (scripts/import-ia-batch-a.ts) against their OCR sources: how many words the
 * vocabulary (modern English + the KJV) doesn't know, the verses with the most such words, and a few random verses
 * shown beside the raw OCR lines they came from.
 *
 *   npx tsx scripts/check-ia-batch-a.ts [work] [--samples=3] [--worst=8]
 */
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const WORKS: Record<string, { version: string; raw: string }> = {
  liezi: { version: "giles-liezi", raw: "liezi/taoistteachingsf00liezrich_djvu.txt" },
  "alchemy-happiness": { version: "field-aoh", raw: "alchemy-happiness/alchemyofhappine00algh_djvu.txt" },
  "bird-parliament": { version: "fitzgerald-bp", raw: "bird-parliament/bird-parliament_djvu.txt" },
  "orphic-hymns": { version: "taylor-orphic", raw: "orphic-hymns/orphic-hymns_djvu.txt" },
};

async function vocab() {
  const v = new Set(Object.keys(JSON.parse(await readFile(path.join(ROOT, "data", "words", "freq-en.json"), "utf8"))));
  const kjv = path.join(ROOT, "data", "texts", "bible", "kjv");
  for (const book of await readdir(kjv)) {
    if (book.endsWith(".json")) continue;
    for (const f of await readdir(path.join(kjv, book))) {
      const c = JSON.parse(await readFile(path.join(kjv, book, f), "utf8"));
      for (const x of c.verses as { t: string }[]) for (const m of x.t.matchAll(/[A-Za-z]+/g)) v.add(m[0].toLowerCase());
    }
  }
  return v;
}

/** Known if the word or a stem of it is in the vocabulary ("officials" → "official", "carried" → "carry"). */
function known(w: string, v: Set<string>): boolean {
  const l = w.toLowerCase();
  if (v.has(l)) return true;
  const stems = [
    l.replace(/s$/, ""), l.replace(/es$/, ""), l.replace(/ies$/, "y"), l.replace(/ied$/, "y"), l.replace(/ed$/, ""), l.replace(/d$/, ""),
    l.replace(/ing$/, ""), l.replace(/ing$/, "e"), l.replace(/(.)(ed|ing)$/, "$1"), l.replace(/ly$/, ""), l.replace(/est$/, ""), l.replace(/eth$/, ""),
    l.replace(/st$/, ""), l.replace(/t$/, ""), l.replace(/ness$/, ""), l.replace(/ment$/, ""), l.replace(/^un/, ""),
  ];
  return stems.some((x) => x.length > 2 && x !== l && v.has(x));
}

// A small seeded random, so the samples are the same on each run.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

async function main() {
  const only = process.argv.slice(2).find((a) => !a.startsWith("--"));
  const samples = Number(process.argv.find((a) => a.startsWith("--samples="))?.slice(10) ?? 3);
  const worstN = Number(process.argv.find((a) => a.startsWith("--worst="))?.slice(8) ?? 8);
  const v = await vocab();
  for (const [work, { version, raw }] of Object.entries(WORKS)) {
    if (only && only !== work) continue;
    const rawText = (await readFile(path.join(ROOT, "data", "raw", raw), "utf8")).replace(/\s+/g, " ");
    const dir = path.join(ROOT, "data", "texts", work, version);
    const verses: { ref: string; t: string; bad: string[]; words: number }[] = [];
    const ownCount = new Map<string, number>();
    for (const book of await readdir(dir))
      for (const f of await readdir(path.join(dir, book))) {
        const c = JSON.parse(await readFile(path.join(dir, book, f), "utf8"));
        for (const x of c.verses) for (const m of (x.t as string).matchAll(/[A-Za-z]+/g)) ownCount.set(m[0].toLowerCase(), (ownCount.get(m[0].toLowerCase()) ?? 0) + 1);
      }
    let words = 0;
    let unknown = 0;
    let unknownLower = 0;
    for (const book of await readdir(dir))
      for (const f of (await readdir(path.join(dir, book))).sort((a, b) => parseInt(a) - parseInt(b))) {
        const c = JSON.parse(await readFile(path.join(dir, book, f), "utf8"));
        for (const x of c.verses) {
          const ws = [...(x.t as string).matchAll(/[A-Za-z]+/g)].map((m) => m[0]);
          // Unknown: not in the vocabulary and not a name the text uses three times or more.
          const bad = ws.filter((w) => !known(w, v) && (ownCount.get(w.toLowerCase()) ?? 0) < 3);
          words += ws.length;
          unknown += bad.length;
          unknownLower += bad.filter((w) => /^[a-z]/.test(w)).length;
          verses.push({ ref: `${book} ${c.chapter}:${x.v}`, t: x.t, bad, words: ws.length });
        }
      }
    console.log(`\n══ ${work}/${version}: ${verses.length} verses, ${words} words; unknown ${unknown} (${((100 * unknown) / words).toFixed(2)}%), lower-case unknown ${unknownLower} (${((100 * unknownLower) / words).toFixed(2)}%)`);
    const garbled = verses.filter((x) => x.words >= 8 && x.bad.length / x.words > 0.05);
    console.log(`verses with more than 5% unknown words: ${garbled.length} of ${verses.length}`);
    for (const x of [...verses].sort((a, b) => b.bad.length / Math.max(b.words, 1) - a.bad.length / Math.max(a.words, 1)).slice(0, worstN))
      console.log(`  ${x.ref} (${x.bad.length}/${x.words}): ${x.bad.slice(0, 12).join(" ")}`);
    const all = [...new Map(verses.flatMap((x) => x.bad.map((w) => [w, 0]))).keys()];
    console.log(`  distinct unknown words (first 80): ${all.slice(0, 80).join(" ")}`);
    for (let i = 0; i < samples; i++) {
      const x = verses[Math.floor(rnd() * verses.length)];
      const probe = x.t.split(/\s+/).slice(3, 8).join(" ");
      const firstWord = x.t.split(/\s+/).slice(2, 4).join(" ");
      const at = rawText.indexOf(firstWord);
      console.log(`\n  sample ${x.ref}:\n    ours: ${x.t.slice(0, 300).replace(/\n/g, " / ")}\n    raw:  ${at >= 0 ? rawText.slice(at, at + 300) : `(not found verbatim: "${probe}")`}`);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

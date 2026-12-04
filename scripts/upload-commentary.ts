/**
 * Upload the classic commentaries (data/commentary/<id>/<book>.json, made locally by scripts/import-commentaries.mts
 * and git-ignored) to R2 as commentary/<id>/<book>/<chapter>.json and commentary/<id>/<book>/intro.json, read by
 * /api/commentary for the reader's Commentary panel (ROADMAP ST3). One file per chapter, not per book: a book is up to
 * ~1.8 MB, a chapter ~17 KB on average for Clarke and ~57 KB for Barnes (largest ~180 KB), and the panel needs one
 * chapter at a time. Writes data/commentary/manifest.json (committed): per commentary its content hash (the ?v= that
 * keeps browsers from showing an old copy after a new upload), file count, bytes, and per book [chapters, intro?].
 *
 * Only files that changed since the last upload are sent (hashes in .cache-commentary/.uploaded.json). --dry-run
 * prints the sizes and whether the manifest would change, and writes nothing to the repo.
 * By default: the published ones (Clarke and Barnes). Matthew Henry (mhc) and JFB are CCEL's transcriptions and stay
 * unpublished until CCEL's permission (src/lib/commentary.ts CCEL_PERMISSION); naming them is refused until then.
 *
 *   npx tsx scripts/upload-commentary.ts --dry-run            sizes and the manifest, nothing sent
 *   npx tsx scripts/upload-commentary.ts                      upload clarke + barnes
 *   npx tsx scripts/upload-commentary.ts clarke               one of them
 *   --src <dir>   where the imported JSON is (default: data/commentary in this checkout, where the importer writes it)
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { CCEL_PERMISSION, COMMENTARIES, isPublished, type CommentaryManifest, type CommentaryNote } from "../src/lib/commentary";

const ROOT = path.resolve(__dirname, "..");
const STAGE = path.join(ROOT, ".cache-commentary");
const DONE = path.join(STAGE, ".uploaded.json");
const MANIFEST = path.join(ROOT, "data", "commentary", "manifest.json");
const BUCKET = "snoopwiggy-audio";
const PARALLEL = 8;

const args = process.argv.slice(2);
const dry = args.includes("--dry-run");
const srcAt = args.indexOf("--src");
if (srcAt >= 0 && (!args[srcAt + 1] || args[srcAt + 1].startsWith("--"))) {
  console.error("--src needs a folder: --src <dir that holds clarke/ and barnes/>");
  process.exit(1);
}
const SRC = srcAt >= 0 ? path.resolve(args[srcAt + 1]) : path.join(ROOT, "data", "commentary");
/** Book file names are passed to wrangler through a shell: only plain ones. */
const SAFE_NAME = /^[a-z0-9-]+\.json$/;
const named = args.filter((a, i) => !a.startsWith("--") && !(srcAt >= 0 && i === srcAt + 1));
const r2 = COMMENTARIES.filter((c) => c.store === "r2");
const ids = named.length ? named : r2.filter((c) => isPublished(c)).map((c) => c.id);

function put(key: string, file: string): Promise<boolean> {
  return new Promise((resolve) => {
    const p = spawn(
      "npx",
      ["wrangler", "r2", "object", "put", `"${BUCKET}/${key}"`, "--file", `"${file}"`, "--content-type", "application/json", "--remote"],
      { cwd: ROOT, shell: true, stdio: ["ignore", "ignore", "pipe"] },
    );
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.on("close", (code) => {
      if (code !== 0) console.error(`  failed ${key}: ${err.split("\n").find((l) => l.includes("ERROR")) ?? code}`);
      resolve(code === 0);
    });
  });
}

const mb = (n: number) => `${(n / 1e6).toFixed(1)} MB`;

async function main() {
  for (const id of ids) {
    const c = r2.find((x) => x.id === id);
    if (!c) throw new Error(`unknown commentary "${id}" (one of: ${r2.map((x) => x.id).join(", ")})`);
    if (!isPublished(c)) throw new Error(`${id} is CCEL's transcription: not uploaded until CCEL's permission (CCEL_PERMISSION in src/lib/commentary.ts is ${CCEL_PERMISSION})`);
  }
  const manifest: CommentaryManifest = JSON.parse(await readFile(MANIFEST, "utf8").catch(() => "{}"));
  const done: Record<string, string> = JSON.parse(await readFile(DONE, "utf8").catch(() => "{}"));
  const todo: { key: string; file: string; hash: string; size: number }[] = [];
  let biggest = { key: "", size: 0 };

  for (const id of ids) {
    const dir = path.join(SRC, id);
    const files = (await readdir(dir).catch(() => [] as string[])).filter((f) => f.endsWith(".json")).sort();
    const odd = files.filter((f) => !SAFE_NAME.test(f));
    if (odd.length) throw new Error(`unexpected file names in ${dir}: ${odd.join(", ")} (only a-z, 0-9 and - allowed)`);
    if (!files.length) throw new Error(`no ${id} data in ${dir}: run scripts/import-commentaries.mts ${id} first (or pass --src)`);
    await rm(path.join(STAGE, id), { recursive: true, force: true });
    const all = createHash("sha1");
    const books: CommentaryManifest[string]["books"] = {};
    let bytes = 0;
    let count = 0;
    for (const f of files) {
      const book = f.replace(/\.json$/, "");
      const data = JSON.parse(await readFile(path.join(dir, f), "utf8")) as { intro?: string; chapters: Record<string, CommentaryNote[]> };
      const chapters = Object.keys(data.chapters).map(Number).sort((a, b) => a - b);
      await mkdir(path.join(STAGE, id, book), { recursive: true });
      const out: [string, string][] = chapters.map((ch) => [String(ch), JSON.stringify(data.chapters[String(ch)])]);
      if (data.intro) out.push(["intro", JSON.stringify({ intro: data.intro })]);
      for (const [name, json] of out) {
        const file = path.join(STAGE, id, book, `${name}.json`);
        await writeFile(file, json);
        const hash = createHash("sha1").update(json).digest("hex");
        all.update(`${book}/${name}:${hash}\n`);
        const key = `commentary/${id}/${book}/${name}.json`;
        const size = Buffer.byteLength(json);
        bytes += size;
        count++;
        if (size > biggest.size) biggest = { key, size };
        if (done[key] !== hash) todo.push({ key, file, hash, size });
      }
      books[book] = [chapters.length, data.intro ? 1 : 0];
    }
    manifest[id] = { v: all.digest("hex").slice(0, 10), files: count, bytes, books };
    console.log(`${id}: ${Object.keys(books).length} books, ${count} files, ${mb(bytes)} (average ${Math.round(bytes / count / 1000)} KB)`);
  }
  // In a fixed order, so the committed file only changes when the data does.
  const sorted = Object.fromEntries(Object.keys(manifest).sort().map((k) => [k, manifest[k]]));
  const json = JSON.stringify(sorted) + "\n";
  const same = json === (await readFile(MANIFEST, "utf8").catch(() => ""));
  const sending = todo.reduce((n, t) => n + t.size, 0);
  console.log(`largest file: ${biggest.key} (${Math.round(biggest.size / 1000)} KB)`);
  console.log(`${todo.length} files to upload (${mb(sending)}) to R2 bucket ${BUCKET}`);
  if (dry) {
    console.log(`--dry-run: nothing sent; ${path.relative(ROOT, MANIFEST)} ${same ? "is up to date" : "would change (not written)"}`);
    return;
  }
  if (!same) {
    await writeFile(MANIFEST, json);
    console.log(`manifest written: ${path.relative(ROOT, MANIFEST)} (commit it)`);
  }
  let i = 0;
  let ok = 0;
  const worker = async () => {
    while (i < todo.length) {
      const t = todo[i++];
      if (await put(t.key, t.file)) {
        done[t.key] = t.hash;
        ok++;
        if (ok % 50 === 0) {
          console.log(`  ${ok}/${todo.length}`);
          await writeFile(DONE, JSON.stringify(done));
        }
      }
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  await writeFile(DONE, JSON.stringify(done));
  console.log(`uploaded ${ok}/${todo.length}${ok < todo.length ? " (run it again to retry the rest)" : ""}`);
  if (ok < todo.length) process.exit(1);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});

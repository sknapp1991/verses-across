/**
 * Checks the local upload packages in give-back/ (gitignored): every package has its README, licence, metadata, upload
 * steps and checksums, the checksums match, nothing private is in them, and no text differs from the site's data
 * (data/texts at the commit each README names, not the working tree). Uploads nothing.  npx tsx scripts/check-give-back.mts
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "give-back");
const fails: string[] = [];
const bad = (m: string) => fails.push(m);
const read = (p: string) => readFileSync(p, "utf8");

const git = (...a: string[]) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 });
const siteChapters = (commit: string, work: string, version: string, book: string) => {
  const dir = `data/texts/${work}/${version}/${book}`;
  return git("ls-tree", "--name-only", commit, `${dir}/`)
    .split("\n")
    .map((f) => path.posix.basename(f))
    .filter((f) => /^\d+\.json$/.test(f))
    .sort((a, b) => parseInt(a) - parseInt(b))
    .map((f) => JSON.parse(git("show", `${commit}:${dir}/${f}`)));
};

/** The .txt must be the header, then exactly the site's chapters, notes and verses, with nothing else. */
function checkTxt(file: string, header: string[], chapters: any[], where: string) {
  const t = read(file);
  let at = 0;
  const take = (s: string) => {
    if (!t.startsWith(s, at)) return false;
    at += s.length;
    return true;
  };
  if (!take(header.join("\n") + "\n")) return bad(`${where}: header differs`);
  for (const c of chapters) {
    if (!take(`\n=== Chapter ${c.chapter}${c.title ? `: ${c.title}` : ""} ===\n`)) return bad(`${where}: chapter ${c.chapter} heading differs`);
    if (c.note && !take(`[Chapter note: ${c.note}]\n`)) return bad(`${where}: chapter ${c.chapter} note differs`);
    for (const v of c.verses) if (!take(`${c.chapter}:${v.v} ${v.t}\n`)) return bad(`${where}: ${c.chapter}:${v.v} differs`);
  }
  if (at !== t.length) bad(`${where}: extra text at the end`);
}

if (!existsSync(OUT)) {
  console.error("no give-back/ folder (build it first: npx tsx scripts/build-give-back.mts)");
  process.exit(1);
}
const packages = readdirSync(OUT).filter((d) => statSync(path.join(OUT, d)).isDirectory());
if (!packages.length) bad("no packages");

for (const name of packages) {
  const dir = path.join(OUT, name);
  const files = path.join(dir, "files");
  for (const f of ["metadata.json", "UPLOAD-STEPS.md", "files/README.md", "files/LICENSE.txt", "files/SHA256SUMS.txt"])
    if (!existsSync(path.join(dir, f)) || !read(path.join(dir, f)).trim()) bad(`${name}: missing ${f}`);
  if (fails.length) continue;

  const meta = JSON.parse(read(path.join(dir, "metadata.json")));
  for (const k of ["identifier", "mediatype", "title", "creator", "date", "subject", "description"]) if (!meta[k]?.length) bad(`${name}: metadata has no ${k}`);
  if (!/^[A-Za-z0-9._-]{5,80}$/.test(meta.identifier ?? "")) bad(`${name}: bad identifier`);
  if (!meta.licenseurl && !meta.rights) bad(`${name}: metadata has neither licenseurl nor rights`);

  const listed = new Map(read(path.join(files, "SHA256SUMS.txt")).trim().split("\n").map((l) => [l.slice(66), l.slice(0, 64)]));
  const there = readdirSync(files).filter((f) => f !== "SHA256SUMS.txt");
  for (const f of there) {
    const sum = createHash("sha256").update(readFileSync(path.join(files, f))).digest("hex");
    if (listed.get(f) !== sum) bad(`${name}: checksum wrong or missing for ${f}`);
    if (!/^[A-Za-z0-9._-]+$/.test(f)) bad(`${name}: non-ASCII or spaced file name ${f}`);
  }
  for (const f of listed.keys()) if (!there.includes(f)) bad(`${name}: ${f} listed but not there`);

  // private things: an email address, the owner's name or account, a local path
  for (const f of [...there.map((f) => `files/${f}`), "metadata.json", "UPLOAD-STEPS.md"]) {
    const m = /[\w.+-]+@[\w-]+\.[a-z]{2,}|skylar|sknap|knapp|[A-Z]:\\Users|C:\/Users/i.exec(read(path.join(dir, f)));
    if (m) bad(`${name}: ${f} holds "${m[0]}"`);
  }

  const commit = /data as of commit ([0-9a-f]{7,40})\./.exec(read(path.join(files, "README.md")))?.[1];
  if (!commit) {
    bad(`${name}: README names no commit`);
    continue;
  }
  for (const f of there.filter((f) => f.includes("corrections-")))
    if (!read(path.join(files, f)).startsWith("Reviewers, workers and coordinator here are all AI (Claude) sessions.\n")) bad(`${name}: ${f} lacks the AI line`);

  const jsons = there.filter((f) => f.endsWith(".json") && f !== "print-daggers.json");
  if (!jsons.length) bad(`${name}: no texts`);
  for (const f of jsons) {
    const j = JSON.parse(read(path.join(files, f)));
    const site = siteChapters(commit, j.work, j.version, j.book);
    if (!isDeepStrictEqual(j.chapters, site)) bad(`${name}: ${f} differs from data/texts`);
    const txt = f.replace(/json$/, "txt");
    if (!there.includes(txt)) bad(`${name}: ${txt} missing`);
    else checkTxt(path.join(files, txt), [j.title, j.label, j.licence], site, `${name}/${txt}`);
  }
  const size = there.reduce((n, f) => n + statSync(path.join(files, f)).size, statSync(path.join(files, "SHA256SUMS.txt")).size);
  console.log(`${name}: ${there.length + 1} files, ${(size / 1024).toFixed(0)} KB, ${jsons.length} books`);
}

if (fails.length) {
  console.error(`FAILED (${fails.length})\n${fails.join("\n")}`);
  process.exit(1);
}
console.log("OK: all packages complete and identical to data/texts at the named commit");

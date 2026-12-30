/**
 * Door43 (git.door43.org, unfoldingWord's catalogue) as a source for scripts/import-ebible.ts: a repo's USFM, at one
 * release tag, turned into the VPL lines ("GEN 1:1 text") the rest of the importer reads.
 *
 * The catalog's import block: {"provider": "door43", "repo": "owner/name", "ref": "<release tag>", "commit": "<sha>"}.
 * The tag's archive is cached in data/raw/door43/ (git-ignored); the archive names the commit it was made from (its zip
 * comment), and a tag that has moved to another commit fails the import until the catalog is updated by a person.
 *
 * Aligned Bibles (tCore) wrap every word in alignment markup: \zaln-s |x-strong=… x-content=…\* … \zaln-e\* milestones
 * and \w word|x-occurrence=…\w*. Both go, leaving the words and the punctuation between them.
 */
import { access, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { strFromU8, unzipSync } from "fflate";

export type Door43Source = { repo: string; ref: string; commit: string };

async function exists(p: string) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

/** The cached archive of one tag: data/raw/door43/<owner>_<name>@<tag>.zip (scripts/check-ebible-import.mts reads it too). */
export function door43ZipPath(rawDir: string, src: { repo: string; ref: string }) {
  return path.join(rawDir, "door43", `${src.repo.replace("/", "_")}@${src.ref}.zip`);
}

/** The zip's own comment: git.door43.org (Gitea) writes the commit sha the archive was made from. */
export function zipComment(bytes: Uint8Array) {
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) {
    if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x05 && bytes[i + 3] === 0x06) {
      const len = bytes[i + 20] | (bytes[i + 21] << 8);
      return strFromU8(bytes.subarray(i + 22, i + 22 + len)).trim();
    }
  }
  return "";
}

/**
 * Downloads (or reads the cached) archive and checks it is the catalog's commit. Returns the USFM files by name. A fresh
 * download (--force, or none cached) goes to a temporary file first and replaces the cache only once its commit checks out.
 */
export async function door43Files(rawDir: string, src: Door43Source, force: boolean) {
  const file = door43ZipPath(rawDir, src);
  const check = (bytes: Uint8Array) => {
    const commit = zipComment(bytes);
    if (commit !== src.commit)
      throw new Error(`${src.repo}@${src.ref}: the archive is commit "${commit}", the catalog expects ${src.commit} (has the tag moved?)`);
  };
  let bytes: Uint8Array;
  if (force || !(await exists(file))) {
    const url = `https://git.door43.org/${src.repo}/archive/${encodeURIComponent(src.ref)}.zip`;
    console.log(`Downloading ${url}`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`download failed: ${res.status} ${url}`);
    bytes = new Uint8Array(await res.arrayBuffer());
    await mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.download`;
    await writeFile(tmp, bytes);
    try {
      check(bytes);
    } catch (e) {
      await rm(tmp, { force: true });
      throw e;
    }
    await rename(tmp, file);
  } else {
    console.log(`Using cached ${path.relative(path.resolve(rawDir, "..", ".."), file)}`);
    bytes = new Uint8Array(await readFile(file));
    check(bytes);
  }
  const out: Record<string, string> = {};
  for (const [name, data] of Object.entries(unzipSync(bytes))) if (/\.u?sfm$/i.test(name)) out[name] = strFromU8(data);
  return out;
}

/** Alignment markup and word attributes out; the words, and what stands between them, kept. */
export function stripAlignment(src: string) {
  return src
    .replace(/\\zaln-s\s?[^\\]*?\\\*/g, "") // \zaln-s |x-strong="…" …\*
    .replace(/\\zaln-e\\\*/g, "")
    .replace(/\\(\+?)w\s([^\\|]*?)(?:\|[^\\]*?)?\\\1w\*/g, "$2"); // \w word|x-occurrence="1"\w* -> word
}

/**
 * Every verse of the repo as a VPL line, in book order, then chapter and verse order as in the file. Footnotes,
 * cross-references, pictures, headings (tStudio's \s5 chunk marks among them), chapter labels and remarks are left out;
 * words between a chapter number and its verse 1 (a psalm's title, as \d or as a paragraph of its own) are given with
 * verse 1, as eBible's plain-text files give a \d title. A verse range ("\v 3-4") is given as
 * its first verse: the versification map joins the rest.
 */
export function door43Lines(files: Record<string, string>) {
  const books: { code: string; sort: string; lines: string[] }[] = [];
  for (const [name, raw] of Object.entries(files)) {
    const src = stripAlignment(raw.replace(/^\uFEFF/, "").replace(/[\u200e\u200f]/g, "")).replace(/[ \t]*\/\/[ \t]*/g, " ");
    const code = /\\id\s+(\S+)/.exec(src)?.[1].toUpperCase();
    if (!code) continue;
    const body = src
      .replace(/\\(f|fe|x|ef|ex)\s[\s\S]*?\\\1\*/g, " ") // footnotes and cross-references
      .replace(/\\fig\s[\s\S]*?\\fig\*/g, " ")
      .replace(/\\(va|vp|ca|cp)\s[\s\S]*?\\\1\*/g, " ") // alternate and published numbers
      .split(/\r?\n/)
      // Headings, labels, remarks, titles and introductions: the same list scripts/check-ebible-import.mts leaves out.
      .filter((l) => !/^\\(s\d?|ms\d?|mr|r|sr|sp|qa|cl|d0|rem|sts|toc\d?|h|mt\d?|mte\d?|ip|is\d?|imt\d?|io\d?|iot|ili\d?|ie|iex|lit|restore|periph|cd|ide|usfm)(?![a-z0-9])/.test(l))
      .join("\n");
    const unmark = (s: string) => s.replace(/\\\+?[a-z]+\d*\*/g, " ").replace(/\\\+?[a-z]+\d*(?![a-z0-9-])\s?/g, " ").replace(/\s+/g, " ").trim();
    const lines: string[] = [];
    let ch = "";
    let v = "";
    let text = "";
    let title = "";
    const flush = () => {
      if (ch && v) lines.push(`${code} ${ch}:${v} ${unmark(text)}`.trimEnd());
      text = "";
    };
    for (const part of body.split(/(\\c\s+\d+|\\v\s+\d+[a-z]?(?:[-\u2010-\u2015]\d+[a-z]?)?)/)) {
      const c = /^\\c\s+(\d+)/.exec(part);
      const vm = /^\\v\s+(\d+)/.exec(part);
      if (c) {
        flush();
        ch = c[1];
        v = "";
        title = "";
      } else if (vm) {
        flush();
        v = vm[1];
        text = v === "1" ? title : "";
      } else if (v) text += part;
      else if (ch) title = part; // a psalm's title (\d, or a paragraph of its own before verse 1)
    }
    flush();
    books.push({ code, sort: path.basename(name), lines });
  }
  books.sort((a, b) => a.sort.localeCompare(b.sort, "en", { numeric: true }));
  return books.flatMap((b) => b.lines);
}

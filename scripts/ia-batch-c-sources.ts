/**
 * Batch C of docs/texts-to-add.md (Skylar's OK in chat, Dec 3 2026): the Internet Archive items, read from the
 * archive's OCR text (`_djvu.txt`). `npx tsx scripts/ia-batch-c-sources.ts` downloads each file once into its own
 * folder under data/raw/batch-c/ (git-ignored). The files are data only: nothing in them is ever run.
 * All were published before 1931 (public domain in the US); the year is the volume's own title-page year.
 */
import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const RAW_C = path.join(path.resolve(__dirname, ".."), "data", "raw", "batch-c");

export type Source = { id: string; folder: string; what: string; year: number };
export const SOURCES: Source[] = [
  // C1 Jataka, ed. E. B. Cowell (Cambridge, 1895-1907)
  { id: "jatakaorstoriesofb01cowe", folder: "c1-jataka", what: "Jataka vol. 1, tr. R. Chalmers", year: 1895 },
  { id: "jatakaorstoriesofb02cowe", folder: "c1-jataka", what: "Jataka vol. 2, tr. W. H. D. Rouse", year: 1895 },
  { id: "jatakaorstoriesofb03cowe", folder: "c1-jataka", what: "Jataka vol. 3, tr. H. T. Francis and R. A. Neil", year: 1897 },
  { id: "jatakaorstorieso0000whdr", folder: "c1-jataka", what: "Jataka vol. 4, tr. W. H. D. Rouse", year: 1901 },
  { id: "cup-jataka-vol-5-francis-cowell-1905", folder: "c1-jataka", what: "Jataka vol. 5, tr. H. T. Francis", year: 1905 },
  { id: "jatakaorstorieso06cowe", folder: "c1-jataka", what: "Jataka vol. 6, tr. E. B. Cowell and W. H. D. Rouse", year: 1907 },
  // C3 Black Yajur Veda, tr. A. B. Keith (Harvard Oriental Series 18-19, 1914)
  { id: "vedaofblackyajus01keit", folder: "c3-yajur", what: "Taittiriya Sanhita, Kandas I-III", year: 1914 },
  { id: "vedaofblackyajus02keit", folder: "c3-yajur", what: "Taittiriya Sanhita, Kandas IV-VII", year: 1914 },
  // C4 Satapatha Brahmana, tr. J. Eggeling (SBE 12, 26, 41, 43, 44; 1882-1900)
  { id: "satapathabrhma01eggeuoft", folder: "c4-satapatha", what: "Satapatha Brahmana part 1 (SBE 12)", year: 1882 },
  { id: "satapathabrhma02eggeuoft", folder: "c4-satapatha", what: "Satapatha Brahmana part 2 (SBE 26)", year: 1885 },
  { id: "satapathabrhma03eggeuoft", folder: "c4-satapatha", what: "Satapatha Brahmana part 3 (SBE 41)", year: 1894 },
  { id: "satapathabrhma04eggeuoft", folder: "c4-satapatha", what: "Satapatha Brahmana part 4 (SBE 43)", year: 1897 },
  { id: "satapathabrhma05eggeuoft", folder: "c4-satapatha", what: "Satapatha Brahmana part 5 (SBE 44)", year: 1900 },
  // C5 Li Ki, tr. J. Legge (SBE 27-28, 1885)
  { id: "wg927", folder: "c5-liki", what: "Li Ki I-X (SBE 27)", year: 1885 },
  { id: "wg928", folder: "c5-liki", what: "Li Ki XI-XLVI (SBE 28)", year: 1885 },
  // C6 Pahlavi Texts, tr. E. W. West (SBE 18, 24, 37, 47)
  { id: "pahlavitexts0018west", folder: "c6-pahlavi", what: "Pahlavi Texts part 2 (SBE 18)", year: 1882 },
  { id: "pahlavitexts0024west", folder: "c6-pahlavi", what: "Pahlavi Texts part 3 (SBE 24)", year: 1885 },
  { id: "pahlavitexts0037west", folder: "c6-pahlavi", what: "Pahlavi Texts part 4 (SBE 37)", year: 1892 },
  { id: "pahlavitexts05westuoft", folder: "c6-pahlavi", what: "Pahlavi Texts part 5 (SBE 47)", year: 1897 },
  // C7 Puranas
  { id: "in.ernet.dli.2015.47519", folder: "c7-puranas", what: "Markandeya Purana, tr. F. E. Pargiter", year: 1904 },
  { id: "in.ernet.dli.2015.279469", folder: "c7-puranas", what: "Agni Puranam vol. 1, tr. M. N. Dutt", year: 1903 },
  { id: "in.ernet.dli.2015.33600", folder: "c7-puranas", what: "Agni Puranam vol. 2, tr. M. N. Dutt", year: 1904 },
  { id: "in.ernet.dli.2015.189132", folder: "c7-puranas", what: "Agni Puranam vol. 3, tr. M. N. Dutt", year: 1904 },
  { id: "in.ernet.dli.2015.33602", folder: "c7-puranas", what: "Agni Puranam vol. 4, tr. M. N. Dutt", year: 1904 },
  { id: "in.ernet.dli.2015.45856", folder: "c7-puranas", what: "Matsya Puranam part 1 (SBH 17)", year: 1916 },
  { id: "in.ernet.dli.2015.45858", folder: "c7-puranas", what: "Matsya Puranam part 2 (SBH 17)", year: 1917 },
  { id: "brahmavaivartapu04allauoft", folder: "c7-puranas", what: "Brahma-vaivarta Puranam, tr. R. N. Sen (SBH 24)", year: 1920 },
  { id: "in.ernet.dli.2015.33648", folder: "c7-puranas", what: "Garuda Purana vol. 1, tr. M. N. Dutt", year: 1908 },
  { id: "in.ernet.dli.2015.189320", folder: "c7-puranas", what: "Garuda Purana vol. 2, tr. M. N. Dutt", year: 1908 },
  { id: "in.ernet.dli.2015.189321", folder: "c7-puranas", what: "Garuda Purana vol. 3, tr. M. N. Dutt", year: 1908 },
  // The same Garuda translation in one volume, scanned at Cornell (a cleaner text layer than the three DLI volumes)
  { id: "cu31924023202819", folder: "c7-puranas", what: "The Garuda Puranam, tr. M. N. Dutt (Cornell copy)", year: 1908 },
  // C8 Woods, The Yoga-System of Patanjali (Harvard Oriental Series 17, 1914)
  { id: "yogasystemofpata00wooduoft", folder: "c8-woods", what: "The Yoga-System of Patanjali, tr. J. H. Woods", year: 1914 },
];

export const rawFile = (s: Source) => path.join(RAW_C, s.folder, `${s.id}_djvu.txt`);

const exists = (p: string) => access(p).then(() => true, () => false);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  for (const s of SOURCES) {
    const out = rawFile(s);
    if (await exists(out)) continue;
    const meta = (await (await fetch(`https://archive.org/metadata/${s.id}`)).json()) as { files?: { name: string }[]; metadata?: Record<string, unknown> };
    const f = meta.files?.find((x) => x.name.endsWith("_djvu.txt"));
    if (!f) throw new Error(`${s.id}: no _djvu.txt`);
    const res = await fetch(`https://archive.org/download/${s.id}/${encodeURIComponent(f.name)}`, { headers: { "user-agent": "VersesAcross-import" } });
    if (!res.ok) throw new Error(`${s.id}: ${res.status}`);
    await mkdir(path.dirname(out), { recursive: true });
    await writeFile(out, Buffer.from(await res.arrayBuffer()));
    console.log(`${s.id}: ${f.name}`);
    await sleep(1000);
  }
}

if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });

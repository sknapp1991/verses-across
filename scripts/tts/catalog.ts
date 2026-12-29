/**
 * List generated recordings (.cache-audio/<version>/<voice>/<book>/<chapter>.mp3) in .cache-audio/index.json,
 * and (with --local) copy everything to public/audio so `next dev` / `next start` can play it.
 * In production the same folder (files + index.json) is uploaded to Cloudflare R2 and
 * NEXT_PUBLIC_AUDIO_BASE points there.
 *
 *   npx tsx scripts/tts/catalog.ts --local
 */
import { cp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { booksOfWork, getVersion, versionsForWork } from "../../src/lib/catalog";
type Recording = {
  id: string;
  version: string;
  voice: string;
  label: string;
  engine: string;
  license: string;
  url?: string;
  reader?: string;
  rev?: string;
  chapters?: Record<string, number[]>;
};
/** Bumped when a voice's files are redone under the same names (browsers keep audio a year): Nov 14, LibriVox intros
 * cut; Nov 18, word times added to the timing files (scripts/tts/word-times.py). */
const REV: Record<string, string> = { armenta: "3", librivox: "4" }; // librivox 4: every LibriVox voice re-cut Nov 21 (chapter boundaries)

const ROOT = path.resolve(__dirname, "..", "..");
const SRC = path.join(ROOT, ".cache-audio");
const LOCAL = path.join(ROOT, "public", "audio");

/** Kokoro voice ids → readable labels. */
const VOICES: Record<string, string> = {
  af_heart: "Heart · US English (female)",
  af_bella: "Bella · US English (female)",
  af_nicole: "Nicole · US English (female, soft)",
  af_sarah: "Sarah · US English (female)",
  am_michael: "Michael · US English (male)",
  am_fenrir: "Fenrir · US English (male)",
  am_puck: "Puck · US English (male)",
  bf_emma: "Emma · British English (female)",
  bm_george: "George · British English (male)",
  bm_fable: "Fable · British English (male)",
  ef_dora: "Dora · Spanish (female)",
  em_alex: "Alex · Spanish (male)",
  ff_siwis: "Siwis · French (female)",
  if_sara: "Sara · Italian (female)",
  im_nicola: "Nicola · Italian (male)",
  pf_dora: "Dora · Brazilian Portuguese (female)",
  pm_alex: "Alex · Brazilian Portuguese (male)",
  rapunzelina: "Rapunzelina · Greek (female)",
  armenta: "Michael Armenta · human reader (LibriVox)",
  librivox: "LibriVox volunteers · human readers",
};
/** Human recordings (not generated): public-domain readings, cut into chapters by scripts/tts/align-librivox.py. */
const HUMAN: Record<string, string> = {
  armenta: "Read by Michael Armenta for LibriVox (2001), public domain",
  // scripts/tts/librivox-sets.py: Spanish, French, German, Hebrew and Greek readings (Nov 12)
  librivox: "Read by LibriVox volunteers, public domain",
};
/** Voices made with Piper instead of Kokoro (licence noted per voice). */
const PIPER: Record<string, string> = {
  rapunzelina: "Generated with Piper (GPL-3.0 tool), voice el_GR-rapunzelina trained from scratch on a CC0 dataset",
};
/** Kokoro voices whose training data asks for its own credit (LICENSES.md, "Recorded audio"). */
const KOKORO_CREDIT: Record<string, string> = {
  ff_siwis: "Generated with Kokoro-82M (Apache-2.0); voice ff_siwis trained partly on the SIWIS French Speech Synthesis Database (CC BY 4.0)",
};

/** Library Across books read by one LibriVox reader (scripts/tts/librivox-lit.json, cut by librivox-sets.py --lit):
 * version ("pg<N>") → reader and project page, so the picker names the reader and the player links the recording. */
type LitReading = { work: string; lv_id: number; reader: string; url: string; version?: string };
async function litReadings(): Promise<Record<string, LitReading>> {
  const list: LitReading[] = JSON.parse(await readFile(path.join(__dirname, "librivox-lit.json"), "utf8").catch(() => "[]"));
  const out: Record<string, LitReading> = {};
  for (const x of list) {
    const v = x.version ?? versionsForWork(x.work)[0]?.id;
    if (v) out[v] = x;
  }
  return out;
}

const dirs = async (p: string) => (await readdir(p, { withFileTypes: true }).catch(() => [])).filter((d) => d.isDirectory()).map((d) => d.name);

async function main() {
  const local = process.argv.includes("--local");
  const recs: Recording[] = [];
  const lit = await litReadings();
  // Voices not to list yet (still being imported or checked): "<version>/<voice>" per line in .cache-audio/hold.txt.
  const held = (await readFile(path.join(SRC, "hold.txt"), "utf8").catch(() => ""))
    .split(/\r?\n/)
    .map((l) => l.replace(/#.*/, "").trim())
    .filter(Boolean);
  for (const version of await dirs(SRC)) {
    if (version === "hf" || version === "piper" || version.startsWith("librivox")) continue; // tools / raw downloads, not recordings
    for (const voice of await dirs(path.join(SRC, version))) {
      if (held.includes(`${version}/${voice}`)) continue;
      const chapters: Record<string, number[]> = {};
      let total = 0;
      let all = true;
      for (const b of booksOfWork(getVersion(version)?.work ?? "bible")) {
        const files = (await readdir(path.join(SRC, version, voice, b.id)).catch(() => [] as string[])).filter((f) => f.endsWith(".mp3"));
        const nums = files.map((f) => parseInt(f, 10)).sort((x, y) => x - y);
        if (nums.length) chapters[b.id] = nums;
        if (nums.length !== b.chapters) all = false;
        total += nums.length;
      }
      if (!total) continue;
      // One named reader (a Library book): "Read by Kara Shallenberg (1969-2023) · human reader (LibriVox)".
      const one = voice === "librivox" ? lit[version] : undefined;
      recs.push({
        id: `${version}/${voice}`,
        version,
        voice,
        label: one ? `Read by ${one.reader} · human reader (LibriVox)` : (VOICES[voice] ?? voice),
        engine: HUMAN[voice] ? "Human" : PIPER[voice] ? "Piper" : "Kokoro-82M",
        license: one ? `Read by ${one.reader} for LibriVox, public domain` : (HUMAN[voice] ?? PIPER[voice] ?? KOKORO_CREDIT[voice] ?? "Generated with Kokoro-82M (Apache-2.0)"),
        ...(one ? { url: one.url, reader: one.reader } : {}),
        ...(REV[voice] ? { rev: REV[voice] } : {}),
        ...(all ? {} : { chapters }),
      });
      console.log(`  ${version}/${voice}: ${total} chapters${all ? " (complete)" : ""}`);
    }
  }
  // Best-sounding voices first (Kokoro's own quality grades), then the rest.
  const order = ["armenta", "librivox", ...Object.keys(VOICES)]; // a human reader first
  recs.sort((a, b) => a.version.localeCompare(b.version) || (order.indexOf(a.voice) + 1 || 99) - (order.indexOf(b.voice) + 1 || 99));
  const index = JSON.stringify({ generatedAt: new Date().toISOString(), recordings: recs });
  await writeFile(path.join(SRC, "index.json"), index);
  if (local) {
    await rm(LOCAL, { recursive: true, force: true });
    for (const r of recs) await cp(path.join(SRC, r.version, r.voice), path.join(LOCAL, r.version, r.voice), { recursive: true });
    await writeFile(path.join(LOCAL, "index.json"), index);
    console.log("copied to public/audio");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

"""The Verses Across narrator: a script file in, finished narration out (Skylar 12-13: our own storyteller voice for
VA shorts, "take the best things learned from Fish, Breeze, Chatterbox, and Kokoro"; he picked "P2 quiet reader").

  python -I scripts/voice/narrate.py <script.txt> <out.wav> [--takes 3]

Script format, one spoken line per line (keep lines to a sentence or a clause):
  # a comment
  The Lord is my shepherd; I shall not want.
  [pause 1.2]                  extra silence (seconds) after the line above
  He restoreth my soul.

The pipeline (the tricks we kept from each engine and from narration research):
  1. Voice: Qwen3-TTS, designed from a description then cloned, so it's the same voice every time (gen_takes.py,
     run in the qwen-tts venv; needs the GPU, ~8 GB: add a heavy-jobs line for long scripts).
  2. Best of N per line (the cheap cousin of Fish Drama 3's preference training): N takes, keep the one with the best
     Whisper word accuracy, tie-broken by pitch movement (flat = robotic).
  3. Pronunciation list (lexicon.json): respellings fed to the voice only (Kokoro-style steady pronunciation).
  4. Pauses by meaning, not equal gaps (audiobook pacing): 0.3 s after a comma, 0.45 s after ";", 0.7 s after a
     sentence, 0.8 s after ":", plus any [pause N].
  5. Trim, stitch, level. Also writes <out>.json with each line's start/end time, for captions.
Runs with the system Python (faster-whisper, parselmouth, soundfile).
"""
import json, pathlib, re, subprocess, sys, tempfile
import numpy as np, soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
QWEN_PY = "C:/Users/sknap/ai-tools/qwen-tts/Scripts/python"
GAP = {",": 0.3, ";": 0.45, ".": 0.7, "?": 0.7, "!": 0.7, ":": 0.8}
HEAD, TAIL = 0.3, 0.4


def parse(text):
    lines = []
    for raw in text.splitlines():
        s = raw.strip()
        if not s or s.startswith("#"):
            continue
        m = re.fullmatch(r"\[pause\s+([\d.]+)\]", s)
        if m:
            if lines:
                lines[-1]["extra"] += float(m.group(1))
            continue
        lines.append({"text": s, "extra": 0.0})
    return lines


def respell(s, lex):
    for word, say in lex.items():
        s = re.sub(rf"\b{re.escape(word)}\b", say, s, flags=re.I)
    return s


norm = lambda s: re.sub(r"[^a-z0-9 ]", " ", s.lower()).split()
NUMBER_WORDS = set("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen "
                   "seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand".split())


def pitch_movement(x, sr):
    import parselmouth
    f = parselmouth.Sound(x, sr).to_pitch().selected_array["frequency"]
    f = f[f > 0]
    return float(np.std(12 * np.log2(f / np.median(f)))) if len(f) > 5 else 0.0


def trim(x, sr, th=0.01):
    idx = np.where(np.abs(x) > th)[0]
    return x[max(0, idx[0] - int(0.05 * sr)): idx[-1] + int(0.12 * sr)] if len(idx) else x


def main():
    args = sys.argv[1:]
    takes = 3
    if "--takes" in args:
        k = args.index("--takes"); takes = int(args[k + 1]); del args[k:k + 2]
    src, out = pathlib.Path(args[0]), pathlib.Path(args[1])
    lines = parse(src.read_text(encoding="utf-8"))
    lex = {k: v for k, v in json.loads((HERE / "lexicon.json").read_text(encoding="utf-8")).items() if not k.startswith("_")}
    with tempfile.TemporaryDirectory() as tmp:
        job = {"out": tmp, "takes": takes, "lines": [{"i": i, "tts": respell(l["text"], lex)} for i, l in enumerate(lines)]}
        jp = pathlib.Path(tmp) / "job.json"; jp.write_text(json.dumps(job), encoding="utf-8")
        subprocess.run([QWEN_PY, "-I", str(HERE / "gen_takes.py"), str(jp)], check=True)
        from faster_whisper import WhisperModel
        asr = WhisperModel("small", device="cpu", compute_type="int8")
        sr0, parts, cues, t = None, [], [], HEAD
        for i, l in enumerate(lines):
            want = norm(l["text"]); best = None
            for k in range(1, takes + 1):
                f = pathlib.Path(tmp) / f"l{i}_t{k}.wav"
                x, sr = sf.read(f); sr0 = sr
                heard = norm(" ".join(s.text for s in asr.transcribe(str(f))[0]))
                # Whisper writes numbers as digits ("23") where the script says "twenty three": count number words as
                # heard when the transcript has any digits (12-13: the intro "Psalm twenty-three, verse one" false alarm)
                digits = any(h.isdigit() for h in heard)
                acc = sum(1 for w in want if w in heard or (digits and w in NUMBER_WORDS)) / max(1, len(want))
                score = acc * 10 + pitch_movement(x, sr)
                if best is None or score > best[0]:
                    best = (score, trim(x, sr), acc, k)
            seg = best[1]; d = len(seg) / sr0
            cues.append({"line": i, "text": l["text"], "start": round(t, 3), "end": round(t + d, 3), "take": best[3], "word_accuracy": round(best[2], 2)})
            gap = GAP.get(l["text"][-1], 0.5) + l["extra"] if i < len(lines) - 1 else 0.0
            parts += [seg, np.zeros(int(gap * sr0))]
            t += d + gap
            if best[2] < 0.8:
                print(f"WARN line {i}: best take only {best[2]:.0%} of words heard: {l['text']}")
    audio = np.concatenate([np.zeros(int(HEAD * sr0))] + parts + [np.zeros(int(TAIL * sr0))])
    loud = audio[np.abs(audio) > 0.01]
    audio = np.clip(audio / (np.sqrt(np.mean(loud ** 2)) + 1e-9) * 0.1, -0.98, 0.98).astype(np.float32)
    sf.write(out, audio, sr0)
    out.with_suffix(".json").write_text(json.dumps({"duration": round(len(audio) / sr0, 3), "lines": cues}, indent=1), encoding="utf-8")
    print(f"{out}: {len(audio) / sr0:.1f}s, {len(lines)} lines")


if __name__ == "__main__":
    main()

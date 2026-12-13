"""Stage 1 of the VA narrator (run with the qwen-tts venv: C:/Users/sknap/ai-tools/qwen-tts/Scripts/python -I).
Renders N takes of every line in the Verses Across narrator voice (Qwen3-TTS Base, cloned from va-narrator/ref.wav;
the voice was designed with Qwen3-TTS VoiceDesign and picked by Skylar on 12-13: "P2 quiet reader").

  gen_takes.py <job.json>     job: {"out": dir, "takes": 3, "lines": [{"i": 0, "tts": "text to speak"}, ...]}
Writes <out>/l{i}_t{take}.wav. Called by narrate.py; not meant to be run by hand.
"""
import json, pathlib, sys
import soundfile as sf, torch
from qwen_tts import Qwen3TTSModel

HERE = pathlib.Path(__file__).resolve().parent
VOICE = json.loads((HERE / "va-narrator" / "voice.json").read_text(encoding="utf-8"))
job = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
out = pathlib.Path(job["out"])
m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base", device_map="cuda:0", dtype=torch.bfloat16)
prompt = m.create_voice_clone_prompt(ref_audio=str(HERE / "va-narrator" / VOICE["ref_audio"]), ref_text=VOICE["ref_text"])
for line in job["lines"]:
    for take in range(1, job.get("takes", 3) + 1):
        torch.manual_seed(take * 100 + line["i"])
        w, sr = m.generate_voice_clone(text=line["tts"], language="English", voice_clone_prompt=prompt)
        sf.write(out / f"l{line['i']}_t{take}.wav", w[0], sr)
    print("line", line["i"], flush=True)

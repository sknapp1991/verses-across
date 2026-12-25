"""Local LLM (Ollama, qwen3.8:27b) second opinion on flagged AI-translation verses.
Reads data/raw/text-audit/ai-translations.json (non-Ge'ez), asks whether the English
faithfully renders the source, writes ai-translations-triage.json/.md. Leads only.
Run: python -I scripts/audit/triage-ai-flags.py"""
import json, os, sys, urllib.request
sys.stdout.reconfigure(encoding="utf-8")
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
D = os.path.join(ROOT, "data", "raw", "text-audit")
MODEL = os.environ.get("TRIAGE_MODEL", "qwen3.8:27b")
flags = [f for f in json.load(open(os.path.join(D, "ai-translations.json"), encoding="utf-8")) if "Ge'ez" not in f["note"]]
TEXTS = os.path.join(ROOT, "data", "texts")
def full(work, ver, b, c, v):
    d = json.load(open(os.path.join(TEXTS, work, ver, b, f"{c}.json"), encoding="utf-8"))
    return next((x["t"] for x in d["verses"] if str(x["v"]) == str(v)), "")
out = []
for i, f in enumerate(flags):
    a = full(f["work"], f["ai"], f["book"], f["chapter"], f["verse"]); s = full(f["work"], f["src"], f["book"], f["chapter"], f["verse"])
    prompt = ("You check translations. SOURCE is the original text; TRANSLATION is an English (or other) rendering of it.\n"
              f"SOURCE:\n{s[:2500]}\n\nTRANSLATION:\n{a[:2500]}\n\n"
              "Does TRANSLATION faithfully render SOURCE? Reply with JSON only: "
              '{"verdict":"faithful"|"minor issue"|"missing text"|"wrong passage"|"mistranslation","note":"<=25 words"}')
    body = json.dumps({"model": MODEL, "prompt": prompt, "stream": False, "format": "json", "think": False, "options": {"temperature": 0, "num_ctx": 8192}}).encode()
    try:
        r = json.loads(urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:11434/api/generate", body, {"Content-Type": "application/json"}), timeout=600).read())
        v = json.loads(r["response"])
    except Exception as e:
        v = {"verdict": "error", "note": str(e)[:80]}
    out.append({**{k: f[k] for k in ("work", "ai", "src", "book", "chapter", "verse", "why")}, **v})
    print(i + 1, len(flags), f["ai"], f["book"], f["chapter"], f["verse"], v.get("verdict"), "|", v.get("note", ""), flush=True)
json.dump(out, open(os.path.join(D, "ai-translations-triage.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)

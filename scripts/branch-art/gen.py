"""Branch-tree pictures for the tradition pages (my brother, Dec 12, hub 6cd64bea: pictures, "branch tree to start").
One small round painting per branch (and the root), symbols and places only: no faces, no depictions of God or Muhammad.
FLUX.2 klein 4B (Apache 2.0) on this PC, the same memory-safe two-step method as SkiesAcross gen_bg.py
(encode in one process, render in another; RAM watchdog). Skips images that exist. Drafts go to ./drafts.
Run: C:/Users/sknap/ai-tools/images/Scripts/python -I gen.py [seeds]
"""
import os, sys, time, pathlib, subprocess, threading
import psutil
os.environ["USE_HUB_KERNELS"] = "0"; os.environ["HF_HUB_OFFLINE"] = "1"
HERE = pathlib.Path(__file__).resolve().parent
MODEL = r"C:/Users/sknap/ai-tools/images/models/flux2-klein-4b"
OUT = HERE / "drafts"; OUT.mkdir(exist_ok=True); EMB = OUT / "_embeds.pt"
LOOK = ("Warm, muted classical oil painting, soft painterly brushwork, gentle golden light, centred subject with simple "
        "background so it reads small inside a circle, no text, no letters, no writing, no faces, no people, no frame.")
SCENES = {
    "christianity-root": "A simple fish symbol scratched on an old stone catacomb wall, an oil lamp burning beside it in the dark.",
    "christianity-church-of-the-east": "A carved stone cross with flared ends rising from a lotus flower, on an old weathered stone stele, silk road hills behind.",
    "christianity-oriental-orthodox": "A church carved down into red rock in the shape of a cross, seen from above, in the Ethiopian highlands.",
    "christianity-catholic": "A great Renaissance dome over Rome at sunset, a colonnaded square before it.",
    "christianity-eastern-orthodox": "A vast Byzantine domed church with a ring of small windows in its dome, golden mosaic light inside, a hanging oil lamp.",
    "christianity-protestant": "A heavy old wooden church door with a single blank sheet of paper nailed to it and a hammer resting below.",
    "islam-root": "A simple early mosque of palm trunks and mud brick with a palm-leaf roof, in a desert oasis at dawn.",
    "islam-sunni": "Slender stone minarets and domes of an old Cairo mosque and university against a warm evening sky.",
    "islam-shia": "A shrine with a shining golden dome and golden minarets at night, its courtyard lamps glowing.",
    "islam-ibadi": "A plain whitewashed mosque with a small dome among rugged brown mountains and date palms in Oman.",
    "islam-sufism": "A reed flute and an open book resting on a woven rug beside a lantern, soft candlelight, a whirling skirt of white cloth blurred in the background.",
}
SIZES = {"square": (768, 768)}
PEAK = 0.0
def watchdog():
    me = psutil.Process()
    while True:
        rss = me.memory_info().rss / 1e9; global PEAK; PEAK = max(PEAK, rss)
        if rss > 10 or psutil.virtual_memory().available / 1e9 < 3.0: print("WATCHDOG stop", flush=True); os._exit(3)
        time.sleep(0.25)
def jobs(seeds):
    js = [(k, f"{v} {LOOK}", wh) for k, v in SCENES.items() for s, wh in SIZES.items()]
    return [j for j in js if any(not (OUT / f"{j[0]}-s{n}.png").exists() for n in range(1, seeds + 1))]
def encode(seeds):
    import torch
    from transformers import Qwen3ForCausalLM, Qwen2TokenizerFast
    from diffusers import Flux2KleinPipeline
    te = Qwen3ForCausalLM.from_pretrained(MODEL, subfolder="text_encoder", torch_dtype=torch.bfloat16, device_map="cuda", use_kernels=False)
    tok = Qwen2TokenizerFast.from_pretrained(MODEL, subfolder="tokenizer")
    pipe = Flux2KleinPipeline.from_pretrained(MODEL, text_encoder=te, tokenizer=tok, transformer=None, vae=None)
    emb = {}
    with torch.no_grad():
        for stem, prompt, _ in jobs(seeds):
            o = pipe.encode_prompt(prompt=prompt, device="cuda"); emb[stem] = (o[0] if isinstance(o, tuple) else o).to("cpu")
    torch.save(emb, EMB); print("encoded", len(emb), flush=True)
def render(seeds):
    import torch
    from diffusers import Flux2KleinPipeline, Flux2Transformer2DModel, AutoencoderKLFlux2
    emb = torch.load(EMB)
    tr = Flux2Transformer2DModel.from_pretrained(MODEL, subfolder="transformer", torch_dtype=torch.bfloat16, device_map="cuda", use_kernels=False)
    vae = AutoencoderKLFlux2.from_pretrained(MODEL, subfolder="vae", torch_dtype=torch.bfloat16, device_map="cuda", use_kernels=False)
    pipe = Flux2KleinPipeline.from_pretrained(MODEL, transformer=tr, vae=vae, text_encoder=None, tokenizer=None)
    for stem, _, (w, h) in jobs(seeds):
        for n in range(1, seeds + 1):
            p = OUT / f"{stem}-s{n}.png"
            if p.exists(): continue
            t = time.time()
            pipe(prompt_embeds=emb[stem].to("cuda"), height=h, width=w, guidance_scale=1.0, num_inference_steps=4,
                 generator=torch.Generator("cuda").manual_seed(n)).images[0].save(p)
            print(p.name, f"{time.time() - t:.1f}s", flush=True)
if __name__ == "__main__":
    a = sys.argv[1:]; st = a.pop(0) if a and a[0] in ("encode", "render") else None; seeds = int(a[0]) if a else 2
    if st is None:
        print(len(jobs(seeds)), "to do", flush=True)
        for s in ("encode", "render"):
            r = subprocess.run([sys.executable, "-I", __file__, s, str(seeds)])
            if r.returncode: sys.exit(r.returncode)
        EMB.unlink(missing_ok=True)
    else:
        threading.Thread(target=watchdog, daemon=True).start(); (encode if st == "encode" else render)(seeds)

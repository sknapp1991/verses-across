"""Colours for each book painting, taken from the painting itself: python scripts/book-art/palette.py  (needs Pillow).

Writes src/lib/book-art.json: per book a light and a dark accent and soft tint, the backdrop strength, and the
contrast ratios they were checked against (every palette's paper, panel and raised, with the backdrop mixed in).
"""
import colorsys, json, pathlib, re
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
BOOKS = {  # "work/book": folder under public/book-art, alt text, and the hue to take (degrees): the painting's light
    "bible/gen": ("gen", "First light breaking through heavy cloud over a dark sea", (20, 55)),
    "bible/jhn": ("jhn", "A small clay lamp burning on a stone by a still lake before dawn", (200, 250)),
    "enoch/1en": ("1en", "A sky full of stars over high snowy mountains and misty valleys", (200, 250)),
}
AA = 4.6  # a little over 4.5, so rounding never drops under

def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def hexs(c): return "#%02x%02x%02x" % tuple(round(v) for v in c)
def lum(c):
    f = lambda v: v / 3294.6 if v <= 10 else (((v / 255) + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])
def ratio(a, b):
    x, y = sorted((lum(a), lum(b)), reverse=True)
    return (x + 0.05) / (y + 0.05)
def mix(over, under, a): return tuple(over[i] * a + under[i] * (1 - a) for i in range(3))

def surfaces():
    """Every look's backgrounds and text colours, read from globals.css. Dark = a dark paper (Night's block doesn't say dark)."""
    css = (ROOT / "src/app/globals.css").read_text(encoding="utf-8")
    out = {"light": [], "dark": []}
    for _, body in re.findall(r"^([^\n{}]*(?::root|\.dark|data-palette)[^\n{}]*)\{([^}]*)\}", css, re.M):
        v = dict(re.findall(r"--(paper|panel|raised|ink|muted|faint):\s*(#[0-9a-fA-F]{6})", body))
        if "paper" in v and "faint" in v:
            out["light" if lum(rgb(v["paper"])) > 0.3 else "dark"].append({k: rgb(x) for k, x in v.items()})
    return out

def hue_colour(im, lo, hi):
    """The average hue and saturation of the painting's pixels in that band, weighted by how coloured they are."""
    px = im.resize((160, 66)).convert("RGB").get_flattened_data()
    sx = sy = ss = w = 0.0
    import math
    for r, g, b in px:
        h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
        if not (lo <= h * 360 <= hi) or not 0.12 < l < 0.9:
            continue
        k = s * s
        sx += math.cos(h * 2 * math.pi) * k; sy += math.sin(h * 2 * math.pi) * k; ss += s * k; w += k
    if w == 0:
        raise SystemExit(f"no pixels in hue band {lo}-{hi}")
    return (math.atan2(sy, sx) / (2 * math.pi)) % 1, ss / w

def at(h, s, l): return tuple(v * 255 for v in colorsys.hls_to_rgb(h, l, s))

def main():
    looks = surfaces()
    result = {}
    for key, (folder, alt, band) in BOOKS.items():
        im = Image.open(ROOT / "public/book-art" / folder / "header.webp").convert("RGB")
        h, s = hue_colour(im, *band)
        s = min(max(s, 0.42), 0.78)
        # the backdrop's darkest and brightest spots, after its blur
        back = list(Image.open(ROOT / "public/book-art" / folder / "bg.webp").convert("RGB").convert("RGB").get_flattened_data())
        ends = [min(back, key=lum), max(back, key=lum)]
        entry = {"dir": folder, "alt": alt}
        for mode in ("light", "dark"):
            # strongest backdrop (up to the cap) that keeps every text colour at AA over it
            alpha = 0.10 if mode == "light" else 0.16
            while alpha > 0.02:
                worst = min(ratio(p[t], mix(e, p[g], alpha)) for p in looks[mode] for t in ("ink", "muted", "faint") for g in ("paper",) for e in ends)
                if worst >= AA:
                    break
                alpha = round(alpha - 0.005, 3)
            grounds = [mix(e, p["paper"], alpha) for p in looks[mode] for e in ends] + [p[g] for p in looks[mode] for g in ("paper", "panel", "raised")]
            # the soft tint: the accent's hue washed into the look's paper
            base = looks[mode][0]["paper"]
            wash = 0.13 if mode == "light" else 0.22
            soft = mix(at(h, s, 0.5), base, wash)
            while wash > 0.02 and min(ratio(p[t], soft) for p in looks[mode] for t in ("ink", "muted", "faint")) < AA:
                wash -= 0.01
                soft = mix(at(h, s, 0.5), base, wash)
            l = 0.50 if mode == "light" else 0.55
            while True:
                acc = at(h, s, l)
                worst = min(ratio(acc, g) for g in grounds + [soft])
                if worst >= AA or not 0.05 < l < 0.95:
                    break
                l += -0.005 if mode == "light" else 0.005
            if worst < AA:
                raise SystemExit(f"{key} {mode}: accent can't reach AA ({worst:.2f})")
            acc_ink = (255, 255, 255) if mode == "light" else (16, 14, 11)
            entry[mode] = {
                "accent": hexs(acc), "soft": hexs(soft), "ink": hexs(acc_ink), "backdrop": alpha,
                "contrast": {
                    "accentWorstBackground": round(worst, 2),
                    "accentOnClassicPaper": round(ratio(acc, base), 2),
                    "textOnSoftWorst": round(min(ratio(p[t], soft) for p in looks[mode] for t in ("ink", "muted", "faint")), 2),
                    "inkOnAccent": round(ratio(acc_ink, acc), 2),
                    "textOverBackdropWorst": round(min(ratio(p[t], mix(e, p["paper"], alpha)) for p in looks[mode] for t in ("ink", "muted", "faint") for e in ends), 2),
                },
            }
        result[key] = entry
    (ROOT / "src/lib/book-art.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, indent=2))
    print("looks checked:", {k: len(v) for k, v in looks.items()})

main()

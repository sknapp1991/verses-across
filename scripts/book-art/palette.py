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
    # the rest of the Bible (Dec 28): painted by FLUX, cut by finish.py; the hue is the painting's own colour that
    # the book's scene brief asked for where the painting has it (docs/book-mood-scenes.md)
    "bible/1ch": ("1ch", "Stacks of cut cedar logs and squared stone blocks on a hilltop above rolling valleys in morning light", (10, 30)),
    "bible/1co": ("1co", "A bronze hand mirror lying on a dark wooden table, dimly reflecting a window", (0, 20)),
    "bible/1es": ("1es", "A wooden cart loaded with silver and gold jugs packed in straw on a dusty road through dry golden hills", (38, 55)),
    "bible/1jn": ("1jn", "Sunlight pouring through a forest canopy onto a quiet path beside a still pool", (55, 90)),
    "bible/1ki": ("1ki", "A view from the mouth of a rocky cave over a misty mountain valley under clearing storm clouds", (260, 320)),
    "bible/1ma": ("1ma", "An altar of uncut stones in a stone hall, cut greenery heaped around its base and small clay lamps burning along the walls", (200, 260)),
    "bible/1pe": ("1pe", "A house of many-coloured fitted stones with a tiled roof in warm afternoon light", (15, 40)),
    "bible/1sa": ("1sa", "Five smooth pale stones and a leather pouch on a flat rock beside a clear stream in a green valley", (150, 200)),
    "bible/1th": ("1th", "Wooden sailing boats moored along a stone quay in a calm harbour as the sun rises over the hills", (160, 230)),
    "bible/1ti": ("1ti", "A single marble column on a broad stone base among pale ruins under a clear blue sky", (200, 225)),
    "bible/2ch": ("2ch", "Tall bronze pillars in a stone temple courtyard, a glowing golden cloud pouring from its open doorway", (35, 55)),
    "bible/2co": ("2co", "A cracked clay jar in a dark stone niche, golden light shining through its cracks", (20, 45)),
    "bible/2es": ("2es", "A wide field of wildflowers under a lilac evening sky, the sun setting behind a line of trees", (250, 290)),
    "bible/2jn": ("2jn", "A straight path between apple trees heavy with red fruit, leading to a sunlit cottage", (0, 20)),
    "bible/2ki": ("2ki", "A towering flame-coloured cloud shaped like galloping horses above a river at sunset, a cloak lying on the bank", (12, 35)),
    "bible/2ma": ("2ma", "Flames leaping from wood on a round stone altar on a hilltop as the sun breaks through storm clouds", (195, 230)),
    "bible/2pe": ("2pe", "A bright morning star over dark mountain valleys at dawn, a lantern glowing on a wall in the foreground", (255, 290)),
    "bible/2sa": ("2sa", "Wet new grass on rolling green hills as sunlight breaks through retreating rain clouds", (55, 95)),
    "bible/2th": ("2th", "A massive rock standing in a dark, restless sea under heavy clouds, sunlight on its face", (200, 240)),
    "bible/2ti": ("2ti", "A laurel branch and a worn cloak on a stone bench below a barred window in a bare room at evening", (15, 35)),
    "bible/3jn": ("3jn", "A sunny courtyard with an open wooden door, bread and a clay jug set on a table beside it", (5, 20)),
    "bible/3ma": ("3ma", "Two elephants walking away down a straight dusty road across dry plains as a great shaft of light opens in the clouds", (180, 240)),
    "bible/4ma": ("4ma", "A tall grassy headland of grey rock standing firm as green waves break around its base", (120, 200)),
    "bible/act": ("act", "Wind blowing a white curtain through an open shuttered window into a bare whitewashed room, small lamps burning on the walls and dry leaves on the floor", (15, 35)),
    "bible/amo": ("amo", "A broad waterfall pouring into a rushing stream between brown moorland banks", (25, 45)),
    "bible/bar": ("bar", "Stars and the Milky Way over a quiet river winding through a flat plain lined with date palms", (215, 245)),
    "bible/bel": ("bel", "Footprints in fine ash across the stone floor of a pillared temple at dawn, empty dishes on a wooden table", (25, 45)),
    "bible/col": ("col", "A great old tree with deep roots beside a stream and a low stone wall in green meadows", (55, 85)),
    "bible/dan": ("dan", "Two lions asleep side by side in a stone den, a shaft of light falling from a round opening above", (28, 45)),
    "bible/deu": ("deu", "The view from a bare mountain ridge over green and golden plains, a winding river and a hazy distant sea", (60, 95)),
    "bible/ecc": ("ecc", "A bare tree leaning on dry hills as a large pale sun sets in a dusty pink sky", (10, 30)),
    "bible/eph": ("eph", "A bronze helmet, a round shield, sandals and leather belts laid on a stone bench under an arch open to the hills", (180, 240)),
    "bible/est": ("est", "A golden sceptre resting on a purple cushion on white marble steps between purple and cream drapes", (295, 330)),
    "bible/exo": ("exo", "A wet sandy path running out across the sea between high cliffs toward a low sun on the horizon", (170, 200)),
    "bible/ezk": ("ezk", "A wide river running between sandy banks lined with fruit trees in full leaf", (100, 170)),
    "bible/ezr": ("ezr", "Courses of pale foundation stones laid on cleared earth, mallets and coiled ropes set down, under a pink dawn sky", (0, 25)),
    "bible/gal": ("gal", "A wooden ox yoke lying in the grass by an open field gate, a path running off across the fields", (55, 90)),
    "bible/hab": ("hab", "A stone watchtower on a ridge at dawn, looking over a wide plain toward a thin line of light", (250, 280)),
    "bible/hag": ("hag", "Cut logs stacked beside a mountain path, a stone house on the green slope below high peaks", (70, 150)),
    "bible/heb": ("heb", "An iron anchor with its rope on a pebble shore beside a calm sea, a soft glow on the horizon", (35, 55)),
    "bible/hos": ("hos", "Rain falling on ploughed fields running toward a misty valley between wooded hills", (160, 200)),
    "bible/isa": ("isa", "A straight earthen road through a desert in bloom with coral flowers and new pools, toward pink mountains", (160, 200)),
    "bible/jas": ("jas", "Young green shoots in a furrowed field under gathering rain clouds, two water jars by a stone wall", (20, 40)),
    "bible/jdg": ("jdg", "A white fleece glistening with dew on a dry earthen threshing floor", (30, 50)),
    "bible/jdt": ("jdt", "A cloth travel bag, a clay jug, figs and a round loaf on a stone sill above a hill town at night", (250, 320)),
    "bible/jer": ("jer", "A potter's workshop with a large clay jar on a stone wheel, finished pots on the shelves and light from one window", (20, 35)),
    "bible/job": ("job", "A huge tower of dust and cloud rising over an empty desert plain under a dark stormy sky", (15, 35)),
    "bible/jol": ("jol", "Sheaves of cut wheat on a stone threshing floor between rows of vines heavy with dark grapes", (0, 15)),
    "bible/jon": ("jon", "A small wooden sailing ship tossed on high green waves, two large fish leaping from the water nearby", (100, 180)),
    "bible/jos": ("jos", "A heap of large wet river stones on the bank of a broad brown river in clear morning sun", (20, 40)),
    "bible/jud": ("jud", "Withered trees with dry hanging fruit on a cliff above a foaming sea under racing clouds", (160, 220)),
    "bible/lam": ("lam", "An empty walled hilltop city with an open gate under heavy violet evening clouds", (210, 290)),
    "bible/lev": ("lev", "A fire burning on a low square altar of rough stones at dusk, thin smoke rising over dark hills", (5, 25)),
    "bible/luk": ("luk", "A flock of sheep around a small campfire on a night hillside, a great swirl of light in the sky above a village", (205, 230)),
    "bible/mal": ("mal", "Calves leaping in a pasture by an open wooden stall as a bright sun rises behind rays of cloud", (20, 40)),
    "bible/man": ("man", "A heavy iron chain lying in loops on a stone floor as warm light comes through a small high window", (200, 230)),
    "bible/mat": ("mat", "A hillside of white wild lilies above a wide blue lake, small birds in a bright sky", (180, 240)),
    "bible/mic": ("mic", "A grapevine heavy with purple grapes shading a wooden bench by a low stone wall on a sunny hillside", (230, 330)),
    "bible/mrk": ("mrk", "An empty rowing boat on a glassy lake at sunset as the storm clouds peel away", (160, 220)),
    "bible/nam": ("nam", "Dark storm clouds and lightning over mountains and a winding river through a dry golden valley", (40, 70)),
    "bible/neh": ("neh", "A rebuilt city wall of mixed red and sandy stone with a heavy timber gate, shovels leaning against it in low sun", (8, 25)),
    "bible/num": ("num", "Rows of thatched tents across a wide desert valley below a tall white cloud", (30, 45)),
    "bible/oba": ("oba", "An eagle on a large nest high on a sheer red sandstone cliff above a narrow gorge", (5, 20)),
    "bible/phm": ("phm", "An open wooden gate in a dry-stone wall at evening, a dirt path leading to a village on the hills", (330, 360)),
    "bible/php": ("php", "A straight packed-earth track between two posts hung with laurel wreaths, open fields beyond", (60, 120)),
    "bible/pro": ("pro", "A sunlit hall of stone pillars and arches with a table laid with loaves and a clay jug", (20, 40)),
    "bible/psa": ("psa", "Sheep grazing on green pastures beside a still, winding stream among gentle hills", (60, 100)),
    "bible/rev": ("rev", "A clear river running through a green valley between rows of fruit trees, pale cliffs in the distance", (150, 220)),
    "bible/rom": ("rom", "An old olive tree with bands tied around its trunk on a sunny hillside of terraced groves", (60, 120)),
    "bible/rut": ("rut", "A wheat field in late afternoon light, part of it flattened with loose stalks lying between the standing rows", (35, 50)),
    "bible/sir": ("sir", "A tall evergreen on a mountain slope with wild roses blooming at its foot and snowy peaks behind", (0, 12)),
    "bible/sng": ("sng", "A blossoming tree with young green fruit beside a vineyard, lilies and wildflowers below and doves on a low stone wall", (0, 15)),
    "bible/sus": ("sus", "A walled garden with a still pool shaded by olive trees, folded linen and a flask of oil on a stone bench", (55, 100)),
    "bible/tit": ("tit", "A rocky island harbour with moored sailing boats, white stone houses and tall cypresses above clear turquoise water", (160, 200)),
    "bible/tob": ("tob", "A brown dog on a riverside path beside a large silver fish lying on a flat rock", (190, 230)),
    "bible/wis": ("wis", "A fountain of bright sparks rising from a stubble field into a blue evening sky", (210, 230)),
    "bible/zec": ("zec", "Two olive trees on either side of a golden bowl of oil on a stone wall, oil running down the stones, in soft evening light", (45, 65)),
    "bible/zep": ("zep", "Early sunlight over the flat roofs of a quiet hill town, hazy hills beyond", (20, 40)),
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

# Bible order (docs/book-mood-scenes.md), for the spread step; other works come after, in BOOKS order
ORDER = ("gen exo lev num deu jos jdg rut 1sa 2sa 1ki 2ki 1ch 2ch ezr neh tob jdt est 1ma 2ma job psa pro ecc sng wis sir "
         "isa jer lam bar ezk dan sus bel hos jol amo oba jon mic nam hab zep hag zec mal 1es 2es man 3ma 4ma mat mrk luk "
         "jhn act rom 1co 2co gal eph php col 1th 2th 1ti 2ti tit phm heb jas 1pe 2pe 1jn 2jn 3jn jud rev").split()
PILOT = {"bible/gen", "bible/jhn", "enoch/1en"}  # made by the first method below; kept exactly as published
APART = 6.0  # the smallest colour difference (CIE76 delta E) wanted between two books' accents
SAT_FLOOR = 0.15  # (Dec 28) the least HLS saturation an accent may have, so none comes out nearly grey (eph, jdt, mrk
#                   were); not for the pilot. Measured on the final hex, after rounding.


def sat(c):
    """HLS saturation of the colour as it will be written (rounded to hex)."""
    r, g, b = (int(hexs(c)[i:i + 2], 16) / 255 for i in (1, 3, 5))
    return colorsys.rgb_to_hls(r, g, b)[2]


def lab(c):
    f = lambda v: v / 3294.6 if v <= 10 else (((v / 255) + 0.055) / 1.055) ** 2.4
    r, g, b = (f(v) for v in c)
    x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047
    y = 0.2126 * r + 0.7152 * g + 0.0722 * b
    z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883
    t = lambda v: v ** (1 / 3) if v > 0.008856 else 7.787 * v + 16 / 116
    return (116 * t(y) - 16, 500 * (t(x) - t(y)), 200 * (t(y) - t(z)))
def de(a, b): return sum((p - q) ** 2 for p, q in zip(a, b)) ** 0.5


def dominant(im, lo, hi):
    """The painting's own accent in that hue band: mean hue, saturation and lightness, weighted by how coloured."""
    import math
    px = im.resize((160, 66)).convert("RGB").get_flattened_data()
    sx = sy = ss = sl = w = 0.0
    for r, g, b in px:
        h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
        if not (lo <= h * 360 <= hi) or not 0.12 < l < 0.9:
            continue
        k = s * s
        sx += math.cos(h * 2 * math.pi) * k; sy += math.sin(h * 2 * math.pi) * k; ss += s * k; sl += l * k; w += k
    if w == 0:
        raise SystemExit(f"no pixels in hue band {lo}-{hi}")
    return (math.atan2(sy, sx) / (2 * math.pi)) % 1, ss / w, sl / w


def grounds_and_soft(looks, mode, back_ends, h, s):
    """What an accent sits on in this mode: every look's paper (with the backdrop at its strength), panel and raised,
    and the soft tint. Backdrop strength and soft tint are chosen exactly as for the pilot."""
    alpha = 0.10 if mode == "light" else 0.16
    while alpha > 0.02:
        worst = min(ratio(p[t], mix(e, p["paper"], alpha)) for p in looks[mode] for t in ("ink", "muted", "faint") for e in back_ends)
        if worst >= AA:
            break
        alpha = round(alpha - 0.005, 3)
    grounds = [mix(e, p["paper"], alpha) for p in looks[mode] for e in back_ends] + [p[g] for p in looks[mode] for g in ("paper", "panel", "raised")]
    base = looks[mode][0]["paper"]
    wash = 0.13 if mode == "light" else 0.22
    soft = mix(at(h, s, 0.5), base, wash)
    while wash > 0.02 and min(ratio(p[t], soft) for p in looks[mode] for t in ("ink", "muted", "faint")) < AA:
        wash -= 0.01
        soft = mix(at(h, s, 0.5), base, wash)
    return alpha, grounds + [soft], soft, base


def record(acc, acc_ink, alpha, grounds, soft, base, looks, mode, back_ends):
    return {
        "accent": hexs(acc), "soft": hexs(soft), "ink": hexs(acc_ink), "backdrop": alpha,
        "contrast": {
            "accentWorstBackground": round(min(ratio(acc, g) for g in grounds), 2),
            "accentOnClassicPaper": round(ratio(acc, base), 2),
            "textOnSoftWorst": round(min(ratio(p[t], soft) for p in looks[mode] for t in ("ink", "muted", "faint")), 2),
            "inkOnAccent": round(ratio(acc_ink, acc), 2),
            "textOverBackdropWorst": round(min(ratio(p[t], mix(e, p["paper"], alpha)) for p in looks[mode] for t in ("ink", "muted", "faint") for e in back_ends), 2),
        },
    }


def pilot_entry(key, folder, alt, band, looks):
    """The pilot's method (Genesis, John, 1 Enoch): the band's mean hue, saturation held between 0.42 and 0.78, then
    the lightness stepped until every ground passes AA."""
    im = Image.open(ROOT / "public/book-art" / folder / "header.webp").convert("RGB")
    h, s = hue_colour(im, *band)
    s = min(max(s, 0.42), 0.78)
    back = list(Image.open(ROOT / "public/book-art" / folder / "bg.webp").convert("RGB").get_flattened_data())
    ends = [min(back, key=lum), max(back, key=lum)]
    entry = {"dir": folder, "alt": alt}
    for mode in ("light", "dark"):
        alpha, grounds, soft, base = grounds_and_soft(looks, mode, ends, h, s)
        l = 0.50 if mode == "light" else 0.55
        while True:
            acc = at(h, s, l)
            worst = min(ratio(acc, g) for g in grounds)
            if worst >= AA or not 0.05 < l < 0.95:
                break
            l += -0.005 if mode == "light" else 0.005
        if worst < AA:
            raise SystemExit(f"{key} {mode}: accent can't reach AA ({worst:.2f})")
        entry[mode] = record(acc, (255, 255, 255) if mode == "light" else (16, 14, 11), alpha, grounds, soft, base, looks, mode, ends)
    return entry


def candidates(h0, band, mode, grounds):
    """AA-passing colours in the hue band: for each hue and saturation, the lightness where AA is first met and a few
    steps further in. AA is a luminance limit (light mode: darker than every ground by 4.6; dark: lighter)."""
    lums = [lum(g) for g in grounds]
    limit = (min(lums) + 0.05) / AA - 0.05 if mode == "light" else AA * (max(lums) + 0.05) - 0.05
    ok = (lambda c: lum(c) <= limit) if mode == "light" else (lambda c: lum(c) >= limit)
    hues = sorted({round(h0 * 360)} | set(range(band[0], band[1] + 1, 2)))
    out = []
    for hd in hues:
        h = (hd % 360) / 360
        for si in range(2, 31):
            s = si * 0.03
            lo, hi = 0.02, 0.98  # the boundary lightness, by halving (luminance rises with lightness)
            if not ok(at(h, s, lo if mode == "light" else hi)):
                continue
            for _ in range(16):
                mid = (lo + hi) / 2
                if ok(at(h, s, mid)) == (mode == "light"):
                    lo = mid
                else:
                    hi = mid
            edge = lo if mode == "light" else hi
            for k in range(8):
                l = edge - 0.025 * k if mode == "light" else edge + 0.025 * k
                if 0.04 < l < 0.96:
                    c = at(h, s, l)
                    if ok(c):
                        out.append((c, lab(c)))
    return out


def painted_entry(key, folder, alt, band, looks, placed, recent, kept=None):
    """Everything else: the AA-passing colour nearest (in Lab) to the painting's own accent, then nudged inside its
    hue band until it is APART from every earlier book (or, failing that, from the books just before it).
    `kept` = {mode: hex}: an accent already published, used as it is when it still passes AA and the saturation floor."""
    im = Image.open(ROOT / "public/book-art" / folder / "header.webp").convert("RGB")
    h, s, l = dominant(im, *band)
    want = lab(at(h, s, l))
    back = list(Image.open(ROOT / "public/book-art" / folder / "bg.webp").convert("RGB").get_flattened_data())
    ends = [min(back, key=lum), max(back, key=lum)]
    entry = {"dir": folder, "alt": alt}
    for mode in ("light", "dark"):
        alpha, grounds, soft, base = grounds_and_soft(looks, mode, ends, h, min(s, 0.78))
        old = (kept or {}).get(mode)  # the published record for this mode
        # (WCAG's 4.5 on the hex as shipped: a published hex can land a rounding step under the 4.6 it was picked for)
        if old and sat(rgb(old["accent"])) >= SAT_FLOOR and min(ratio(rgb(old["accent"]), g) for g in grounds) >= 4.5:
            again = record(rgb(old["accent"]), (255, 255, 255) if mode == "light" else (16, 14, 11), alpha, grounds, soft, base, looks, mode, ends)
            # looks unchanged: the published record byte for byte (its ratios were taken before the hex was rounded)
            entry[mode] = old if all(again[k] == old.get(k) for k in ("soft", "ink", "backdrop")) else again
            continue
        cands = candidates(h, band, mode, grounds)
        if not cands:
            raise SystemExit(f"{key} {mode}: accent can't reach AA in hue band {band}")
        # never nearly grey: keep only colours at or over the saturation floor (all of them, if none is)
        cands = [c for c in cands if sat(c[0]) >= SAT_FLOOR] or cands
        pick = None
        for against in (placed[mode], recent[mode], []):
            fine = [c for c in cands if all(de(c[1], o) >= APART for o in against)]
            if fine:
                pick = min(fine, key=lambda c: de(c[1], want))[0]
                break
        acc = rgb(hexs(pick))  # (the hex as shipped, so the recorded ratios are the real ones)
        if min(ratio(acc, g) for g in grounds) < 4.5:
            raise SystemExit(f"{key} {mode}: accent can't reach AA")
        entry[mode] = record(acc, (255, 255, 255) if mode == "light" else (16, 14, 11), alpha, grounds, soft, base, looks, mode, ends)
    return entry


def main():
    """Published accents stay as they are (the owner saw them) while they pass AA and the saturation floor; only the
    others are picked again, clear of every kept one. --fresh picks every book again from scratch."""
    import sys
    looks = surfaces()
    out = ROOT / "src/lib/book-art.json"
    published = {} if "--fresh" in sys.argv or not out.exists() else json.loads(out.read_text(encoding="utf-8"))
    kept = {k: {m: e[m] for m in ("light", "dark") if sat(rgb(e[m]["accent"])) >= SAT_FLOOR}
            for k, e in published.items() if k in BOOKS and k not in PILOT}
    rank = {f"bible/{b}": i for i, b in enumerate(ORDER)}
    keys = sorted(BOOKS, key=lambda k: (rank.get(k, len(ORDER)), list(BOOKS).index(k)))
    result, placed, order_done = {}, {"light": [], "dark": []}, []
    pilots = {k: pilot_entry(k, *BOOKS[k], looks) for k in keys if k in PILOT}  # fixed: every other book keeps clear of them
    for m in ("light", "dark"):
        placed[m] += [lab(rgb(e[m]["accent"])) for e in pilots.values()]
        placed[m] += [lab(rgb(v[m]["accent"])) for v in kept.values() if m in v]  # (a re-picked book keeps clear of them too)
    for key in keys:
        if key in PILOT:
            result[key] = pilots[key]
            order_done.append(key)
            continue
        folder, alt, band = BOOKS[key]
        recent = {m: [lab(rgb(result[k][m]["accent"])) for k in order_done[-2:]] for m in ("light", "dark")}
        result[key] = painted_entry(key, folder, alt, band, looks, placed, recent, kept.get(key))
        for m in ("light", "dark"):
            placed[m].append(lab(rgb(result[key][m]["accent"])))
        order_done.append(key)
    out.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, indent=2))
    print("looks checked:", {k: len(v) for k, v in looks.items()})

main()

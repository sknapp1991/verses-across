"""A chosen FLUX painting -> the book's header.webp (1600 wide), header-sm.webp (800) and bg.webp (48, blurred).
Run from anywhere, then run palette.py for the colours:

    python scripts/book-art/finish.py exo=path/to/exo-s1.png jer=path/to/jer-s2.png@0.3

Same steps as the pilot (Genesis, John, 1 Enoch): trim the painted canvas edge (8 px each side, 6 top and bottom),
then, for a taller picture than the pilot's 1536x640, cut the wide band the reader shows (1600:661, the size
book-mood.tsx gives the <img>). "@y" places that band: 0 = top, 1 = bottom, default 0.5 (middle). Then resize with
Lanczos; bg gets a 2 px blur; webp quality 72 / 66 / 60, lowered in steps of 4 (not under 50) while a file is over
100 KB. (The pilot used 80 / 76 and a 140 KB cap; with those numbers this script makes its John and 1 Enoch files
byte for byte. 72 / 66 keep the rest near 78 KB a book and still look clean at full size.) Needs Pillow.
"""
import pathlib, sys
from PIL import Image, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parents[2]
RATIO = 661 / 1600  # height / width of header.webp
SIZES = (("header", 1600, 72), ("header-sm", 800, 66), ("bg", 48, 60))
CAP = 100_000


def band(im: Image.Image, y: float) -> Image.Image:
    im = im.crop((8, 6, im.width - 8, im.height - 6))  # the painted canvas edge
    h = round(im.width * RATIO)
    if h >= im.height:  # already as wide as the band (the pilot's pictures)
        return im
    top = round((im.height - h) * min(max(y, 0.0), 1.0))
    return im.crop((0, top, im.width, top + h))


def finish(book: str, src: pathlib.Path, y: float = 0.5) -> list[tuple[str, tuple[int, int], int, int]]:
    im = band(Image.open(src).convert("RGB"), y)
    out = ROOT / "public/book-art" / book
    out.mkdir(parents=True, exist_ok=True)
    done = []
    for name, w, q in SIZES:
        r = im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
        if name == "bg":
            r = r.filter(ImageFilter.GaussianBlur(2))
        p = out / f"{name}.webp"
        r.save(p, quality=q, method=6)
        while p.stat().st_size > CAP and q > 50:
            q -= 4
            r.save(p, quality=q, method=6)
        done.append((name, r.size, p.stat().st_size, q))
    return done


def main(args: list[str]) -> None:
    if not args:
        raise SystemExit(__doc__)
    total = 0
    for arg in args:
        book, _, rest = arg.partition("=")
        path, _, y = rest.rpartition("@") if "@" in rest else (rest, "", "")
        if not book or not path:
            raise SystemExit(f"expected book=path[@y], got {arg!r}")
        for name, size, n, q in finish(book, pathlib.Path(path), float(y) if y else 0.5):
            total += n
            print(f"{book}/{name}.webp {size[0]}x{size[1]} {n} bytes q{q}")
    print("total", total, "bytes")


if __name__ == "__main__":
    main(sys.argv[1:])

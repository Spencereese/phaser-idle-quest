"""Key green-screen backgrounds out of fire-mutation JPGs -> RGBA PNGs."""
from __future__ import annotations

from collections import deque
from pathlib import Path

from PIL import Image

FIRE_DIR = Path(r"C:\Users\PC\Projects\phaser-idle-quest-repo\public\assets\sprites\hero\fire-mutations")
ARCHIVE = FIRE_DIR / "Archive"
HARD_DIST = 38
SOFT_DIST = 58


def border_average(im: Image.Image, band: int = 12) -> tuple[int, int, int]:
    w, h = im.size
    acc = [0, 0, 0]
    n = 0
    for x in range(w):
        for y in range(band):
            for px in (im.getpixel((x, y)), im.getpixel((x, h - 1 - y))):
                for i in range(3):
                    acc[i] += px[i]
                n += 1
    for y in range(h):
        for x in range(band):
            for px in (im.getpixel((x, y)), im.getpixel((w - 1 - x, y))):
                for i in range(3):
                    acc[i] += px[i]
                n += 1
    return (acc[0] // n, acc[1] // n, acc[2] // n)


def dist(a: tuple[int, int, int], b: tuple[int, int, int]) -> float:
    return ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) ** 0.5


def key_image(src: Path, dst: Path) -> dict:
    rgb = Image.open(src).convert("RGB")
    w, h = rgb.size
    key = border_average(rgb)
    px = rgb.load()
    out = Image.new("RGBA", (w, h))
    op = out.load()

    visited = [[False] * h for _ in range(w)]
    q: deque[tuple[int, int]] = deque()

    def try_seed(x: int, y: int) -> None:
        if visited[x][y]:
            return
        if dist(px[x, y], key) <= SOFT_DIST:
            visited[x][y] = True
            q.append((x, y))

    for x in range(w):
        try_seed(x, 0)
        try_seed(x, h - 1)
    for y in range(h):
        try_seed(0, y)
        try_seed(w - 1, y)

    bg = set()
    while q:
        x, y = q.popleft()
        bg.add((x, y))
        if dist(px[x, y], key) > HARD_DIST:
            continue
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h and not visited[nx][ny]:
                if dist(px[nx, ny], key) <= SOFT_DIST:
                    visited[nx][ny] = True
                    q.append((nx, ny))

    transparent = 0
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            if (x, y) in bg:
                d = dist((r, g, b), key)
                if d <= HARD_DIST:
                    op[x, y] = (r, g, b, 0)
                    transparent += 1
                else:
                    t = (d - HARD_DIST) / max(1e-6, (SOFT_DIST - HARD_DIST))
                    alpha = max(0, min(255, int(255 * t)))
                    op[x, y] = (r, g, b, alpha)
                    if alpha < 128:
                        transparent += 1
            else:
                op[x, y] = (r, g, b, 255)

    out.save(dst, "PNG", optimize=True)
    return {
        "file": src.name,
        "size": f"{w}x{h}",
        "key": key,
        "transparent_frac": round(transparent / (w * h), 3),
        "out": dst.name,
        "out_bytes": dst.stat().st_size,
    }


def main() -> None:
    ARCHIVE.mkdir(exist_ok=True)
    results = []
    seen = set()
    for src in sorted(FIRE_DIR.iterdir(), key=lambda p: p.name.lower()):
        if src.suffix.lower() != ".jpg" or not src.is_file():
            continue
        keyname = src.name.lower()
        if keyname in seen:
            continue
        seen.add(keyname)
        out_name = src.stem.lower() + ".png"
        if not out_name.startswith("fire-"):
            out_name = "fire-" + out_name
        # Fire-4.jpg -> fire-4.png via stem.lower()
        out_name = src.stem.lower() + ".png"
        dst = FIRE_DIR / out_name
        info = key_image(src, dst)
        dest_jpg = ARCHIVE / src.name
        if dest_jpg.exists():
            dest_jpg.unlink()
        src.rename(dest_jpg)
        info["archived"] = dest_jpg.name
        results.append(info)
        print(info)
    print("done", len(results))


if __name__ == "__main__":
    main()

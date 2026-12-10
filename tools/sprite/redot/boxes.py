import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB'); W, H = im.size; p = im.load()
BG = p[5, 5]; print('bg', BG, im.size)
def fg(c): return sum(abs(a - b) for a, b in zip(c, BG)) > 40
for (y0, y1) in ((50, 420), (530, 800)):
    cols = [any(fg(p[x, y]) for y in range(y0, y1, 2)) for x in range(W)]
    segs = []; s = None
    for x, c in enumerate(cols + [False]):
        if c and s is None: s = x
        if not c and s is not None:
            if x - s > 20: segs.append((s, x - 1))
            s = None
    for (a, b) in segs:
        ys = [y for y in range(y0, y1) for x in range(a, b + 1, 2) if fg(p[x, y])]
        hair = [(x, y) for y in range(y0, y1) for x in range(a, b + 1) if sum(p[x, y]) > 560]
        hx = [x for x, _ in hair]
        print((y0, y1), a, b, min(ys), max(ys), 'h', max(ys) - min(ys) + 1, 'hairw', (max(hx) - min(hx) + 1) if hx else None)

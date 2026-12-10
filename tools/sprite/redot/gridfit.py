import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB'); p = im.load()
box = tuple(int(v) for v in sys.argv[2].split(','))
a, y0, b, y1 = box
def var(s, ox, oy):
    tot = 0; n = 0
    y = y0 - 4 + oy
    while y + s < y1 + 4:
        x = a - 4 + ox
        while x + s < b + 4:
            xs = range(int(x) + 1, int(x + s) - 1); ys = range(int(y) + 1, int(y + s) - 1)
            px = [p[i, j] for j in ys for i in xs]
            if px:
                m = [sum(c[k] for c in px) / len(px) for k in range(3)]
                tot += sum(sum((c[k] - m[k]) ** 2 for k in range(3)) for c in px); n += len(px)
            x += s
        y += s
    return tot / n
best = []
for s10 in range(56, 68):
    s = s10 / 10
    for ox in range(0, int(s) + 1, 1):
        for oy in range(0, int(s) + 1, 1):
            best.append((var(s, ox, oy), s, ox, oy))
best.sort(); print(best[:5])

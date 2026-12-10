# 참고 원화(앉은 자세)를 48×72 격자로 다시 찍기 — 머리 위치를 기준으로 맞춤
import sys
from PIL import Image
sys.path.insert(0, '/tmp/claude-0/s/789478777992/scratchpad/bd2')
from redot import PAL, near
from rdclean import clean
def redot(img, box, s, ox, oy, bg):
    a, y0, b, y1 = box
    crop = img.crop((a - 6 - ox, y0 - 6 - oy, b + 7, y1 + 7)); w, h = crop.size; cp = crop.load()
    def nearbg(c): return sum(abs(p - q) for p, q in zip(c, bg)) <= 24
    bgm = set(); st = [(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)]
    st = [q for q in st if nearbg(cp[q])]; bgm.update(st)
    while st:
        x, y = st.pop()
        for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
            q = (x + dx, y + dy)
            if 0 <= q[0] < w and 0 <= q[1] < h and q not in bgm and nearbg(cp[q]): bgm.add(q); st.append(q)
    cells = {}
    for ty in range(int(h / s)):
        for tx in range(int(w / s)):
            xs = range(int(tx * s), min(w, int((tx + 1) * s))); ys = range(int(ty * s), min(h, int((ty + 1) * s)))
            f = [cp[x, y] for y in ys for x in xs if (x, y) not in bgm]
            if len(f) < len(xs) * len(ys) * 0.45: continue
            inner = [cp[x, y] for y in ys[1:-1] for x in xs[1:-1] if (x, y) not in bgm] or f
            inner.sort(key=sum); cells[(tx, ty)] = near(inner[len(inner) // 2])
    return cells
def place(cells, top=6, hx=None):
    hair = [(x, y) for (x, y), c in cells.items() if sum(c) > 560]
    ty0 = min(y for _, y in cells); hcx = (min(x for x, _ in hair) + max(x for x, _ in hair)) / 2
    o = Image.new('RGBA', (48, 72), (0, 0, 0, 0)); p = o.load()
    for (x, y), c in cells.items():
        X, Y = int(round(x - hcx + hx)), y - ty0 + top
        if 0 <= X < 48 and 0 <= Y < 72: p[X, Y] = c + (255,)
    return o
def score(o):
    q = o.load(); n = 0
    for y in range(71):
        for x in range(47):
            if q[x, y][3] and q[x, y] == q[x + 1, y]: n += 1
            if q[x, y][3] and q[x, y] == q[x, y + 1]: n += 1
    return n
if __name__ == '__main__':
    img = Image.open(sys.argv[1]).convert('RGB'); bg = img.getpixel((5, 5))
    s = 97 / 21
    # 서 있는 원본 뒷모습의 머리 가운데 x
    def hcx(fn):
        q = Image.open(fn).convert('RGBA').load()
        xs = [x for y in range(72) for x in range(48) if q[x, y][3] and sum(q[x, y][:3]) > 560]
        return (min(xs) + max(xs)) / 2
    boxes = {'bl_sit0': ((851, 545, 977, 795), 'bl'), 'bl_sit1': ((1020, 545, 1147, 795), 'bl'),
             'br_sit0': ((1195, 544, 1322, 790), 'br'), 'br_sit1': ((1365, 545, 1494, 790), 'br')}
    for k, (bx, side) in boxes.items():
        hx = hcx(f'/tmp/claude-0/s/789478777992/scratchpad/bd2/base_{side}.png')
        best = max(((score(place(redot(img, bx, s, ox, oy, bg), 6, hx)), ox, oy) for ox in range(5) for oy in range(5)))
        o = clean(place(redot(img, bx, s, best[1], best[2], bg), 6, hx), waist=40)
        o.save(f'/tmp/claude-0/s/789478777992/scratchpad/bd2/{k}.png'); print(k, best)

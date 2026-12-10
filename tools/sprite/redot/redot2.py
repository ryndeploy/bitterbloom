# 원본 도트 비율에 맞춰 다시 찍기: 머리(폭 24px)와 몸(목~발)을 따로 배율 계산
import sys
from PIL import Image
sys.path.insert(0, '/tmp/claude-0/s/789478777992/scratchpad/bd2')
from redot import near
from rdclean import clean
def mask(img, box, bg):
    a, y0, b, y1 = box; m = 8
    crop = img.crop((a - m, y0 - m, b + m + 1, y1 + m + 1)); w, h = crop.size; cp = crop.load()
    def nb(c): return sum(abs(p - q) for p, q in zip(c, bg)) <= 24
    bgm = set(); st = [(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)]
    st = [q for q in st if nb(cp[q])]; bgm.update(st)
    while st:
        x, y = st.pop()
        for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
            q = (x + dx, y + dy)
            if 0 <= q[0] < w and 0 <= q[1] < h and q not in bgm and nb(cp[q]): bgm.add(q); st.append(q)
    return crop, cp, bgm, w, h
def measure(cp, bgm, w, h):
    rows = {}
    for y in range(h):
        xs = [x for x in range(w) if (x, y) not in bgm]
        if xs: rows[y] = (xs[0], xs[-1])
    top, bot = min(rows), max(rows)
    hair = [(x, y) for y in range(h) for x in range(w) if (x, y) not in bgm and sum(cp[x, y]) > 560]
    hx = [x for x, _ in hair]; hairw = max(hx) - min(hx) + 1; hcx = (max(hx) + min(hx)) / 2
    H = bot - top
    lo, hi = top + int(H * 0.18), top + int(H * 0.42)
    neck = min(range(lo, hi), key=lambda y: rows[y][1] - rows[y][0] if y in rows else 999)
    return top, bot, hairw, hcx, neck, rows
def redot2(img, box, bg, top_row, neck_row, foot_row, cx, hairw_t=24, sb=None, ox=0, oy=0):
    crop, cp, bgm, w, h = mask(img, box, bg)
    top, bot, hairw, hcx, neck, rows = measure(cp, bgm, w, h)
    sh = hairw / hairw_t
    nr = top_row + round((neck - top) / sh) if neck_row is None else neck_row
    if sb is None: sb = (bot - neck) / (foot_row - nr)
    ncx = (rows[neck][0] + rows[neck][1]) / 2
    cells = {}
    for ty in range(top_row - 1, 72):
        for tx in range(48):
            if ty < nr:
                sy0 = top + (ty - top_row) * sh + oy * sh / 6; s = sh; sx0 = hcx + (tx - cx - 0.5) * sh + ox * sh / 6
            else:
                sy0 = neck + (ty - nr) * sb + oy * sb / 6; s = sb; sx0 = ncx + (tx - (cx + (ncx - hcx) / sh) - 0.5) * sb + ox * sb / 6
            xs = range(int(sx0), int(sx0 + s)); ys = range(int(sy0), int(sy0 + s))
            px = [(x, y) for y in ys for x in xs if 0 <= x < w and 0 <= y < h]
            if not px: continue
            f = [cp[q] for q in px if q not in bgm]
            if len(f) < len(px) * 0.45: continue
            inner = [cp[x, y] for y in ys[1:-1] for x in xs[1:-1] if 0 <= x < w and 0 <= y < h and (x, y) not in bgm] or f
            inner.sort(key=sum); cells[(tx, ty)] = near(inner[len(inner) // 2])
    o = Image.new('RGBA', (48, 72), (0, 0, 0, 0)); p = o.load()
    for (x, y), c in cells.items():
        if 0 <= x < 48 and 0 <= y < 72: p[x, y] = c + (255,)
    return o, dict(sh=sh, sb=sb, neck_row=nr)
def score(o):
    q = o.load(); n = 0
    for y in range(71):
        for x in range(47):
            if q[x, y][3] and q[x, y] == q[x + 1, y]: n += 1
            if q[x, y][3] and q[x, y] == q[x, y + 1]: n += 1
    return n
def best(img, box, bg, **kw):
    r = max(((score(redot2(img, box, bg, ox=ox, oy=oy, **kw)[0]), ox, oy) for ox in range(6) for oy in range(6)))
    o, info = redot2(img, box, bg, ox=r[1], oy=r[2], **kw)
    # 실제 맨 아래가 foot_row에 닿도록 세로 보정
    q = o.load(); ys = [y for y in range(72) for x in range(48) if q[x, y][3]]
    return o, info
if __name__ == '__main__':
    out = '/tmp/claude-0/s/789478777992/scratchpad/bd2/'
    i86 = Image.open('/tmp/claude-0/s/789478777992/scratchpad/ref86/86.webp').convert('RGB')
    i88 = Image.open('/tmp/claude-0/s/789478777992/scratchpad/ref88/88.webp').convert('RGB')
    info = {}
    for side, box, cx in (('bl', (171, 544, 339, 936), 23), ('br', (848, 544, 1018, 936), 25)):
        o, inf = best(i86, box, (56, 61, 73), top_row=4, neck_row=None, foot_row=67, cx=cx)
        clean(o).save(out + f'b2_{side}.png'); info[side] = inf; print(side, inf)
    # 앉기: 같은 몸 배율(원화 크기 차이만 보정), 머리 꼭대기 6행
    for side, box, cx, hw86 in (('bl', (892, 70, 1068, 371), 23, 127), ('br', (1252, 70, 1429, 371), 25, 129)):
        crop, cp, bgm, w, h = mask(i88, box, i88.getpixel((5, 5))); m = measure(cp, bgm, w, h)
        k = m[2] / hw86
        o, inf = best(i88, box, i88.getpixel((5, 5)), top_row=6, neck_row=None, foot_row=67, cx=cx, sb=info[side]['sb'] * k)
        clean(o, waist=40).save(out + f's2_{side}.png'); print('sit', side, inf)

# 원작 비율로 다시 찍기 v3: 머리(가로·세로), 몸(가로·세로) 배율을 각각 원작 치수에 맞춤
import sys
from PIL import Image
sys.path.insert(0, '/tmp/claude-0/s/789478777992/scratchpad/bd2')
from redot import near
from redot2 import mask, measure
from rdclean import clean
HEAD_W, TOP_ROW, NECK_ROW, FOOT_ROW, CHEST_W = 24, 4, 28, 67, 26
def sample(cp, bgm, w, h, sx0, sy0, sxs, sys_):
    xs = range(int(sx0), max(int(sx0) + 1, int(sx0 + sxs))); ys = range(int(sy0), max(int(sy0) + 1, int(sy0 + sys_)))
    px = [(x, y) for y in ys for x in xs if 0 <= x < w and 0 <= y < h]
    if not px: return None
    f = [cp[q] for q in px if q not in bgm]
    if len(f) < len(px) * 0.45: return None
    inner = [cp[x, y] for y in ys[1:-1] for x in xs[1:-1] if 0 <= x < w and 0 <= y < h and (x, y) not in bgm] or f
    inner.sort(key=sum); return near(inner[len(inner) // 2])
def geom(img, box, bg):
    crop, cp, bgm, w, h = mask(img, box, bg)
    top, bot, hairw, hcx, neck, rows = measure(cp, bgm, w, h)
    return dict(cp=cp, bgm=bgm, w=w, h=h, top=top, bot=bot, hairw=hairw, hcx=hcx, neck=neck, rows=rows)
def scales(g):
    sh = g['hairw'] / HEAD_W
    shv = (g['neck'] - g['top']) / (NECK_ROW - TOP_ROW)
    sbv = (g['bot'] - g['neck']) / (FOOT_ROW - NECK_ROW)
    # 가슴 폭: 목 아래 몸 높이의 20~45% 구간 최대 폭
    span = g['bot'] - g['neck']
    ws = [g['rows'][y][1] - g['rows'][y][0] + 1 for y in range(g['neck'] + int(span * .2), g['neck'] + int(span * .45)) if y in g['rows']]
    sbx = max(ws) / CHEST_W
    return dict(sh=sh, shv=shv, sbx=sbx, sbv=sbv)
def render(g, S, cx, top_row=TOP_ROW, neck_row=NECK_ROW, foot_row=FOOT_ROW, ox=0, oy=0, neck_ref=None, top_ref=None):
    cp, bgm, w, h = g['cp'], g['bgm'], g['w'], g['h']
    top = g['top'] if top_ref is None else top_ref; neck = g['neck'] if neck_ref is None else neck_ref
    ncx = (g['rows'][neck][0] + g['rows'][neck][1]) / 2 if neck in g['rows'] else g['hcx']
    o = Image.new('RGBA', (48, 72), (0, 0, 0, 0)); p = o.load()
    for ty in range(top_row - 2, 72):
        for tx in range(48):
            if ty < neck_row:
                c = sample(cp, bgm, w, h, g['hcx'] + (tx - cx - .5) * S['sh'] + ox * S['sh'] / 6, top + (ty - top_row) * S['shv'] + oy * S['shv'] / 6, S['sh'], S['shv'])
            else:
                c = sample(cp, bgm, w, h, ncx + (tx - cx - .5) * S['sbx'] - (g['hcx'] - ncx) * (S['sbx'] / S['sh'] - 1) + ox * S['sbx'] / 6,
                           neck + (ty - neck_row) * S['sbv'] + oy * S['sbv'] / 6, S['sbx'], S['sbv'])
            if c: p[tx, ty] = c + (255,)
    return o
def score(o):
    q = o.load(); n = 0
    for y in range(71):
        for x in range(47):
            if q[x, y][3] and q[x, y] == q[x + 1, y]: n += 1
            if q[x, y][3] and q[x, y] == q[x, y + 1]: n += 1
    return n
def best(g, S, cx, **kw):
    r = max(((score(render(g, S, cx, ox=ox, oy=oy, **kw)), ox, oy) for ox in range(0, 6, 2) for oy in range(0, 6, 2)))
    return render(g, S, cx, ox=r[1], oy=r[2], **kw)
def to_foot(o, foot=FOOT_ROW):
    q = o.load(); ys = [y for y in range(72) for x in range(48) if q[x, y][3]]
    n = Image.new('RGBA', o.size, (0, 0, 0, 0)); n.paste(o, (0, foot - max(ys))); return n
def knot_side(o):
    q = o.load(); hair = [x for y in range(72) for x in range(48) if q[x, y][3] and sum(q[x, y][:3]) > 560]
    c = (min(hair) + max(hair)) / 2
    band = [x for y in range(8, 34) for x in range(48) if q[x, y][3] and q[x, y][2] - q[x, y][0] > 25]
    return 'R' if sum(1 for x in band if x > c) > sum(1 for x in band if x < c) else 'L'

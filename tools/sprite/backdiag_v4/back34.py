# 뒤-왼쪽 / 뒤-오른쪽 3/4 뒷모습을 각각 따로 조립 (좌우 반전 없음)
# 재료: 원작 정후면(up) 그림의 뒷머리·등판·팔(뒷면)·다리. 앞면 그림은 쓰지 않음. 앞치마 옆선은 직접 찍음.
from PIL import Image
OL = (24, 18, 30, 255); T = (0, 0, 0, 0)
AP = {'f': (190,161,117,255), 'd': (159,130,93,255), 'i': (138,122,103,255), 'a': (90,76,69,255)}
SKIN_EAR = [(192,166,146,255), (170,140,119,255), (125,100,87,255)]
def take(img, x0, x1, y0, y1):
    p = img.load(); return {(x, y): p[x, y] for y in range(y0, y1 + 1) for x in range(x0, x1 + 1) if p[x, y][3]}
def move(d, dx, dy): return {(x + dx, y + dy): c for (x, y), c in d.items()}
def drop_cols(d, cols, anchor):
    """cols 열을 빼고 anchor 쪽('l' 왼쪽 고정 / 'r' 오른쪽 고정)으로 당김"""
    out = {}
    xs = sorted({x for x, _ in d})
    keep = [x for x in xs if x not in cols]
    if anchor == 'l': m = {x: xs[0] + i for i, x in enumerate(keep)}
    else: m = {x: xs[-1] - (len(keep) - 1 - i) for i, x in enumerate(keep)}
    for (x, y), c in d.items():
        if x in m: out[(m[x], y)] = c
    return out
def widen(d, col):
    """col 열을 한 번 더 넣어 1px 넓힘 (가까운 쪽이라 크게)"""
    out = {}
    for (x, y), c in d.items():
        if x < col: out[(x, y)] = c
        else: out[(x + 1, y)] = c
        if x == col: out[(x, y)] = c
    return out
BAND = [(66,73,101,255), (62,72,107,255), (46,52,79,255), (25,34,66,255), (21,23,37,255)]
DH = [(79,71,75,255), (65,59,67,255), (59,56,68,255), (51,49,61,255), (39,38,54,255), (32,31,43,255)]
EAR = [(192,166,146,255), (170,140,119,255), (125,100,87,255)]
NECK = [(170,140,119,255), (125,100,87,255)]
def head_turn(up, side):
    L = side == 'L'; s = -1 if L else 1
    h = move(take(up, 0, 47, 0, 28), 2 * s, 0)
    rows = {}
    for (x, y), c in h.items(): rows.setdefault(y, {})[x] = c
    out = {}
    for y in range(0, 18):                               # 위쪽 머리카락은 원본 그대로
        for x, c in rows.get(y, {}).items(): out[(x, y)] = c
    for y in range(18, 29):
        xs = sorted(rows[y]); l, r = xs[0], xs[-1]
        out[(l, y)] = OL; out[(r, y)] = OL
        w = r - l
        for x in range(l + 1, r):
            u = (x - l) / w if L else (r - x) / w          # 0 = 바라보는 쪽, 1 = 카메라 쪽
            band_top = 18 + round(u * 2)                   # 띠는 카메라 쪽으로 갈수록 조금 내려감
            k = y - band_top
            if 0 <= k < 4:
                c = BAND[[1, 2, 2, 3][k]]
            elif y < band_top:
                c = rows[y].get(x, OL)
            else:
                d = y - band_top - 4                       # 띠 아래 어두운 뒷머리 (아래로 갈수록 어두움, 세로 결)
                base = min(5, d // 2 + (1 if u > .7 else 0))
                ph = (x + (0 if L else 1)) % 3
                if ph == 0: base = max(0, base - 2)          # 밝은 머리 결
                elif ph == 2: base = min(5, base + 1)        # 결 사이 그늘
                c = (100,88,85,255) if (ph == 0 and d <= 1 and u < .5) else DH[base]
            out[(x, y)] = c
        # 보이는 쪽 귀
        if 21 <= y <= 24:
            ex = l + 1 if L else r - 1
            out[(ex, y)] = EAR[min(2, y - 21)]
            if y in (22, 23): out[(ex + (1 if L else -1), y)] = EAR[y - 21]
    # 매듭: 뒤통수 카메라 쪽, 꼬리는 머리 밖으로 삐져나옴
    xs20 = sorted(x for (x, yy) in out if yy == 20)
    kx = (xs20[-1] - 6) if L else (xs20[0] + 6)
    knot = [".jj.", "jJjk", "kjkh", ".hh."]
    for j, rr in enumerate(knot):
        for i, ch in enumerate(rr):
            if ch != '.': out[(kx + i - 2, 18 + j)] = BAND[{'J': 0, 'j': 1, 'k': 2, 'h': 3}[ch]]
    tails = [(1, 19, 'k'), (2, 19, 'j'), (3, 18, 'k'), (1, 20, 'h'), (2, 20, 'k'), (3, 20, 'j'), (4, 21, 'k'), (2, 21, 'h'), (3, 21, 'h')]
    edge = xs20[-1] if L else xs20[0]
    for dx, y, ch in tails:
        out[(edge + (dx if L else -dx), y)] = BAND[{'j': 1, 'k': 2, 'h': 3}[ch]]
    return out
def build(up, side):
    L = side == 'L'
    # 몸통: 먼 쪽 4열을 줄여 원근 (먼 팔은 몸통 가장자리에 조금만 남음)
    core = take(up, 14, 33, 29, 53)
    core = drop_cols(core, {28, 29, 30, 31} if L else {16, 17, 18, 19}, 'l' if L else 'r')
    # 가까운 팔: 정후면 그림에서 같은 쪽 팔(뒷면), 1px 넓게·1px 낮게
    if L:
        arm = take(up, 10, 16, 32, 50); arm = {k: v for k, v in arm.items() if k[0] <= 15 or v[:3] == (1, 1, 1)}
        arm = move(widen(arm, 13), -2, 1)
    else:
        arm = take(up, 30, 37, 32, 50); arm = {k: v for k, v in arm.items() if k[0] >= 31 or v[:3] == (1, 1, 1) or v[:3] == (12,13,16)}
        arm = move(widen(arm, 34), 1, 1)
    # 다리: 가까운 다리는 아래(앞), 먼 다리는 위(뒤)·몸 쪽으로
    lleg = take(up, 14, 22, 54, 65); rleg = take(up, 23, 33, 54, 67)
    if L:
        near = move(lleg, -1, 2); near.update(move(take(up, 14, 22, 54, 55), -1, 0))
        far = move(rleg, -4, -2)
    else:
        near = move(rleg, 1, 0)                         # 원본도 오른다리가 아래
        far = move(lleg, 4, -2)
    g = {}
    for layer in (far, core, near, arm):
        g.update(layer)
    # 앞치마 옆선: 몸 앞쪽으로 감긴 앞치마의 가장자리가 가까운 쪽 엉덩이·허벅지 옆에 보임
    armset = set(arm)
    for y in range(46, 59):
        xs = sorted(x for (x, yy) in g if yy == y and (x, yy) not in armset and g[(x, yy)] != OL)
        if len(xs) < 4: continue
        w = 3 if y >= 50 else 2
        if L:
            x0 = xs[0] - (1 if y >= 50 else 0)
            cols = [AP['f'], AP['d'], AP['i']] if y < 56 else [AP['d'], AP['i'], AP['a']]
            for i in range(w): g[(x0 + i, y)] = cols[i]
        else:
            x0 = xs[-1] + (1 if y >= 50 else 0)
            cols = [AP['i'], AP['d'], AP['a']] if y < 56 else [AP['a'], AP['i'], AP['a']]
            for i in range(w): g[(x0 - i, y)] = cols[i]
    # 허리끈: 리본에서 가까운 쪽 옆구리로 감겨 앞치마 옆선까지
    for y, col in ((43, AP['d']), (44, AP['a'])):
        xs = sorted(x for (x, yy) in g if yy == y)
        bow_c = sum(xs) // len(xs) + (2 if L else -2)
        rng = range(xs[0] + 1, bow_c - 2) if L else range(bow_c + 3, xs[-1])
        for x in rng:
            if (x, y) not in armset and g[(x, y)][:3] not in ((215,195,177), (192,166,146), (170,140,119), (24,18,30)): g[(x, y)] = col
    g.update(head_turn(up, side))
    o = Image.new('RGBA', (48, 72), T); p = o.load()
    for (x, y), c in g.items():
        if 0 <= x < 48 and 0 <= y < 72: p[x, y] = c
    q = o.copy().load()
    for y in range(72):
        for x in range(48):
            if q[x, y][3] == 0:
                for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
                    xx, yy = x + dx, y + dy
                    if 0 <= xx < 48 and 0 <= yy < 72 and q[xx, yy][3] and q[xx, yy] != OL:
                        p[x, y] = OL; break
    return o
if __name__ == '__main__':
    H = Image.open('/home/user/bitterbloom/assets/sprites/player/hero0.png').convert('RGBA')
    up = H.crop((0, 216, 48, 288))
    ul = build(up, 'L'); ur = build(up, 'R'); ul.save('b34_ul.png'); ur.save('b34_ur.png')
    BG = (58, 62, 74, 255)
    fs = [H.crop((0, 72, 48, 144)), H.crop((0, 144, 48, 216)), ul, ur, up]
    out = Image.new('RGBA', (48 * 5, 72), BG)
    for i, f in enumerate(fs): out.paste(f, (i * 48, 0), f)
    out.resize((48 * 5 * 6, 72 * 6), Image.NEAREST).save('b34v.png')

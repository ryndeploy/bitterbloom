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
def head_turn(up, side):
    """뒷머리: 바라보는 쪽으로 2px, 매듭·뒤통수 중심은 카메라 쪽으로 2px, 보이는 쪽 귀"""
    h = take(up, 0, 47, 0, 28)
    s = -1 if side == 'L' else 1
    h = move(h, 2 * s, 0)
    rows = {}
    for (x, y), c in h.items(): rows.setdefault(y, {})[x] = c
    out = {}
    for y, r in rows.items():
        xs = sorted(r); l, rr = xs[0], xs[-1]
        for x in xs: out[(x, y)] = r[x]
        if 18 <= y <= 28 and rr - l > 6:
            for x in range(l + 1, rr):
                src = x + 2 * s         # 매듭을 카메라 쪽(바라보는 반대쪽)으로
                src = min(max(src, l + 1), rr - 1)
                if src in r: out[(x, y)] = r[src]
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
    for y in range(49, 58):
        xs = sorted(x for (x, yy) in g if yy == y and (x, yy) not in armset and g[(x, yy)] != OL)
        if len(xs) < 4: continue
        if L:
            g[(xs[0], y)] = AP['f'] if y < 54 else AP['d']
            if y >= 51: g[(xs[1], y)] = AP['d'] if y < 55 else AP['i']
        else:
            g[(xs[-1], y)] = AP['d'] if y < 54 else AP['i']
            if y >= 51: g[(xs[-2], y)] = AP['i'] if y < 55 else AP['a']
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

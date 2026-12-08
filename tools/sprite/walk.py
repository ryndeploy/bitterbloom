# 걷기·달리기·들고 걷기 프레임 생성 (6프레임 × 4방향)
# 머리·얼굴·옷 픽셀은 기존 시트의 기본 프레임을 그대로 쓴다.
#  - 정면/뒷모습: 다리를 통째로(회전·비틀기 없이) 위아래로만 옮긴다
#  - 옆모습: 허벅지·정강이를 관절(엉덩이→무릎→발목) 위치로 새로 그리고 외곽선을 한 번에 두른 뒤,
#            원본 신발 조각을 그대로 발목에 붙인다 → 외곽선·음영이 끊기지 않는다
#  - 손: 원본 손 조각을 통째로 옮긴다 (물건을 든 손은 고정)
# 사용: python3 tools/sprite/walk.py [시트...]  → assets/sprites/<dir>/<name>_walk.png  (열: walk 0-5 · run 6-11 · carrywalk 12-17)
import os, sys
from PIL import Image
R = os.path.join(os.path.dirname(__file__), '..', '..')
FW, FH = 48, 72
DIRS = ['down', 'left', 'right', 'up']
COL = {'idle': 0, 'carry': 26}        # 원본 시트의 기본 프레임 열 (characters.js ANIMS 순서)
OUTLINE = (24, 18, 30, 255)

# 캐릭터별 설정
#  top: 이 줄부터 아래가 다리 (위는 옷이 덮음) · hands: 흔드는 손 영역 (x0,y0,x1,y1) · stride: 보폭 배율
#  boot: 신발 줄 수 · feet: 치마 아래 발만 보임(신발만 옮김)
HERO = dict(top={'down': 58, 'left': 59, 'right': 59, 'up': 55},
            hands={'down': [(10, 43, 17, 52), (30, 43, 38, 52)], 'left': [(8, 40, 15, 49), (25, 43, 37, 53)],
                   'right': [(10, 43, 22, 53), (32, 40, 39, 49)], 'up': [(10, 43, 17, 50), (31, 43, 38, 50)]})
STAFF = dict(top={'down': 58, 'left': 59, 'right': 59, 'up': 55},
             hands={'down': [(10, 46, 16, 53), (31, 46, 36, 53)], 'left': [(28, 46, 37, 54)],
                    'right': [(10, 46, 19, 54)], 'up': []})
CFG = {
    'player/hero0': HERO, 'player/hero1': HERO, 'player/hero2': HERO,
    'staff/staff_navy': STAFF, 'staff/staff_brown': STAFF,
    # 상인: 왼손에 바구니(고정), 다른 손만 흔든다
    'npc/npc_merchant': dict(top={'down': 60, 'left': 60, 'right': 60, 'up': 60}, stride=0.9,
                             hands={'down': [(31, 43, 39, 52)], 'left': [(30, 44, 39, 53)], 'right': [(7, 44, 15, 53)], 'up': [(8, 40, 14, 49)]}),
    # 젊은 여성: 긴 치마 — 치마 아래 발만 보이고, 손은 가방을 들어 고정
    'npc/npc_woman': dict(top={'down': 64, 'left': 64, 'right': 64, 'up': 64}, feet=True, stride=0.6, hands={}),
    # 노인: 지팡이(고정) — 보폭 작게, 빈손만 조금
    'npc/npc_elder': dict(top={'down': 57, 'left': 57, 'right': 57, 'up': 57}, stride=0.7,
                          hands={'down': [(33, 47, 39, 54)], 'left': [], 'right': [], 'up': []}),
}

def skin(p): return p[3] > 128 and p[0] > 175 and p[0] - p[2] > 45
def lum(p): return p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11

def comps(mask):
    seen, out = set(), []
    for start in sorted(mask):
        if start in seen: continue
        st, c = [start], []
        seen.add(start)
        while st:
            x, y = st.pop(); c.append((x, y))
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q in mask and q not in seen: seen.add(q); st.append(q)
        out.append(c)
    return out

# 6프레임 한 주기: 딛기 → 무게 싣기 → 엇갈림 → (반대 발) 딛기 → 무게 싣기 → 엇갈림
#  (보폭A, 들림A, 보폭B, 들림B, 몸 내려감) — 보폭 +1 = 앞으로 최대, -1 = 뒤로 최대
CYCLE = [
    ( 1.0, 0, -1.0, 0, 0),
    ( 0.5, 0, -0.5, 1, 1),
    ( 0.0, 0,  0.0, 2, 0),
    (-1.0, 0,  1.0, 0, 0),
    (-0.5, 1,  0.5, 0, 1),
    ( 0.0, 2,  0.0, 0, 0),
]

def dist_seg(px, py, ax, ay, bx, by):
    vx, vy = bx - ax, by - ay; L = vx * vx + vy * vy
    t = 0 if L == 0 else max(0, min(1, ((px - ax) * vx + (py - ay) * vy) / L))
    cx, cy = ax + vx * t, ay + vy * t
    return ((px - cx) ** 2 + (py - cy) ** 2) ** 0.5, vx, vy

def draw_side_leg(o, leg, px, s, lift, stride_px, fwd, bob, boot_h):
    """옆모습 다리: 원본 다리 → 바지 색·굵기·신발 조각을 읽어 새 관절 위치로 다시 그린다"""
    ys = [y for _, y in leg]; y0, y1 = min(ys), max(ys)
    rows = {}
    for (x, y) in leg: rows.setdefault(y, []).append(x)
    bt = y1 - boot_h + 1                                    # 신발 윗줄
    boot = [(x, y) for (x, y) in leg if y >= bt]
    shaft = [(x, y) for (x, y) in leg if y < bt and px[x, y] != OUTLINE]
    if not shaft or not boot:
        return False
    cols = sorted({px[q] for q in shaft}, key=lum)
    n = len(cols)   # 튀는 색(반사광·지팡이)은 빼고 음영 3단을 고른다
    dark, mid, light = cols[int(n * 0.15)], cols[n // 2], cols[min(n - 1, int(n * 0.75))]
    widths = sorted(len([x for x in rows[y] if px[x, y] != OUTLINE]) for y in rows if y < bt)
    w = max(3, widths[len(widths) // 2])
    bx = [x for x, _ in boot]; ankle0 = ((min(bx) + max(bx)) / 2, bt)
    hip = ((min(rows[y0]) + max(rows[y0])) / 2, y0 - 6)
    # 발 위치: 앞뒤 보폭 · 들림, 무릎: 들린 다리는 앞으로 굽힌다
    dx = round(s * stride_px) * fwd
    dy = -lift + bob + (1 if s > 0.6 else 0)
    ankle = (ankle0[0] + dx, ankle0[1] + dy)
    hipb = (hip[0], hip[1] + bob)
    mx, my = (hipb[0] + ankle[0]) / 2, (hipb[1] + ankle[1]) / 2
    knee = (mx + fwd * (1.5 * lift), my)
    shape = {}
    r = w / 2.0
    for yy in range(int(hipb[1]) - 1, int(ankle[1]) + 2):
        for xx in range(int(min(hipb[0], ankle[0], knee[0]) - w - 1), int(max(hipb[0], ankle[0], knee[0]) + w + 2)):
            cx, cy = xx + 0.5, yy + 0.5
            best = None
            for (a, b) in ((hipb, knee), (knee, ankle)):
                d, vx, vy = dist_seg(cx, cy, a[0] + 0.5, a[1], b[0] + 0.5, b[1])
                if best is None or d < best[0]: best = (d, vx, vy, a)
            d, vx, vy, a = best
            if d <= r - 0.05:
                # 다리 방향에 수직인 위치로 음영: 앞쪽 1px 밝게, 뒤쪽 1px 어둡게
                L = (vx * vx + vy * vy) ** 0.5 or 1
                side = ((cx - a[0] - 0.5) * vy - (cy - a[1]) * vx) / L * -fwd
                shape[(xx, yy)] = light if side > r - 1.2 else dark if side < -(r - 1.2) else mid
    # 외곽선 → 채움 → 신발 (신발은 원본 픽셀 그대로, 통째로 이동)
    for (x, y) in shape:
        for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if q not in shape and 0 <= q[0] < FW and 0 <= q[1] < FH: o[q] = OUTLINE
    for (x, y), c in shape.items():
        if 0 <= x < FW and 0 <= y < FH: o[x, y] = c
    for (x, y) in boot:
        nx, ny = x + dx, y + dy
        if 0 <= nx < FW and 0 <= ny < FH: o[nx, ny] = px[x, y]
    return True

def build(src_img, d, base_col, cfg, stride_px, lift_k, arm_px, arms=True):
    fr = src_img.crop((base_col * FW, d * FH, base_col * FW + FW, d * FH + FH))
    px = fr.load(); name = DIRS[d]; top = cfg['top'][name]
    feet = cfg.get('feet')
    stride_px *= cfg.get('stride', 1); arm_px *= cfg.get('stride', 1)
    legmask = {(x, y) for x in range(FW) for y in range(top, FH) if px[x, y][3] > 128}
    # 치마단 바로 아래 줄은 두 다리가 붙어 있을 수 있어, 아래쪽에서 두 다리를 찾고 위 두 줄은 가까운 다리에 붙인다
    seeds = [c for c in comps({q for q in legmask if q[1] >= top + (0 if feet else 2)}) if max(x for x, _ in c) - min(x for x, _ in c) > 3]   # 가는 것(지팡이)은 제외
    seeds = sorted(seeds, key=len, reverse=True)[:2]
    if len(seeds) == 1:
        # 두 다리가 위쪽에서 붙어 있으면: 발 쪽 줄에서 픽셀이 가장 적은 세로줄을 경계로 나눈다
        c = seeds[0]; xs = [x for x, _ in c]; yb = max(y for _, y in c)
        lo, hi = min(xs), max(xs); a, b = lo + (hi - lo) * 0.3, lo + (hi - lo) * 0.7
        cnt = {x: sum(1 for (qx, qy) in c if qx == x and qy >= yb - 5) for x in range(lo, hi + 1)}
        cut = min((x for x in cnt if a <= x <= b), key=lambda x: (cnt[x], abs(x - (lo + hi) / 2)))
        seeds = [[q for q in c if q[0] < cut], [q for q in c if q[0] > cut]]
        mid = [q for q in c if q[0] == cut]
        for q in mid: (seeds[0] if px[q] == OUTLINE or True else seeds[1]).append(q)
    legs = [list(c) for c in seeds]
    cx = [sum(x for x, _ in c) / len(c) for c in seeds]
    for (x, y) in legmask:
        if y < top + 2 and legs and not any((x, y) in set(l) for l in legs):
            i = min(range(len(legs)), key=lambda k: abs(x - cx[k]))
            if abs(x - cx[i]) < 6: legs[i].append((x, y))
    inleg = set().union(*map(set, legs)) if legs else set()
    static = [q for q in legmask if q not in inleg]           # 지팡이·바구니 끝 등 다리 아닌 것: 그대로 둔다
    legs.sort(key=lambda c: min(x for x, _ in c))             # A = 화면 왼쪽 다리
    hands = []
    if arms:
        for (bx0, by0, bx1, by1) in cfg.get('hands', {}).get(name, []):
            c = [(x, y) for x in range(bx0, bx1 + 1) for y in range(by0, by1 + 1) if skin(px[x, y])]
            if len(c) < 4: continue
            m = set(c)
            for (x, y) in c:
                for ddx in (-1, 0, 1):
                    for ddy in (-1, 0, 1):
                        q = (x + ddx, y + ddy)
                        if 0 <= q[0] < FW and px[q][3] > 128 and q not in m and px[q][0] < 40: m.add(q)
            hands.append(m)
    side = name in ('left', 'right'); fwd = -1 if name == 'left' else 1
    out = []
    for (sa, la, sb, lb, bob) in CYCLE:
        im = Image.new('RGBA', (FW, FH), (0, 0, 0, 0)); o = im.load()
        for (x, y) in static: o[x, y] = px[x, y]
        # 1) 다리 (상체 뒤) — 먼 다리 먼저, 가까운(더 아래로 내려오는) 다리를 나중에
        order = [(legs[0], sa, la), (legs[1], sb, lb)] if len(legs) == 2 else []
        order.sort(key=lambda t: max(y for _, y in t[0]))
        for leg, s, lift in order:
            lift = round(lift * lift_k)
            if side and not feet and draw_side_leg(o, leg, px, s, lift, stride_px, fwd, bob, cfg.get('boot', 4)):
                continue
            # 통째로 이동 (정면·뒷모습, 치마 아래 발): 위로 몇 줄 늘려 엉덩이 쪽 틈을 막는다
            ys = [y for _, y in leg]; y0, y1 = min(ys), max(ys)
            rows = {}
            for (x, y) in leg: rows.setdefault(y, []).append(x)
            if side:
                ox, dy = round(s * stride_px * 0.6) * fwd, -lift + (1 if s > 0.6 else 0)
            else:
                k = 1 if name == 'down' else -1          # 정면: 앞발은 1~2px 아래(가까움), 뒷발은 위 · 뒷모습은 반대
                ox, dy = 0, round(s * k * stride_px * 0.5) - lift
            dy += bob
            ext = 0 if feet else 4
            for y in range(y0 - ext, y1 + 1):
                sy = y if y >= y0 + 1 else y0 + 1
                if sy not in rows: continue
                for x in rows[sy]:
                    if y < y0 + 1 and px[x, sy] == OUTLINE and x not in (min(rows[sy]), max(rows[sy])): continue
                    nx, ny = x + ox, y + dy
                    if 0 <= nx < FW and 0 <= ny < FH: o[nx, ny] = px[x, sy]
        # 2) 상체 (다리 윗부분을 덮음), 무게 싣는 프레임은 1px 내려감
        handset = set().union(*hands) if hands else set()
        for y in range(0, top):
            for x in range(FW):
                p = px[x, y]
                if p[3] <= 128: continue
                if (x, y) in handset:
                    # 손이 비키는 자리: 바로 위 소매 색으로 메움 (손 밖이면 비움)
                    q = y - 1
                    while q > 0 and (x, q) in handset: q -= 1
                    up = px[x, q]
                    if up[3] <= 128 or y - q > 4: continue
                    p = up
                ny = y + bob
                if ny < FH: o[x, ny] = p
        # 3) 손: 같은 쪽 다리와 반대로 흔든다 (통째로 이동)
        for m in hands:
            hx = sum(x for x, _ in m) / len(m)
            s = -(sa if hx < FW / 2 else sb)
            if side:
                near = (hx > 24) if name == 'left' else (hx < 24)
                ox = round(s * arm_px * (1 if near else 0.5)) * fwd * (1 if near else -1); oy = -1 if abs(s) > 0.6 else 0
            else:
                ox, oy = 0, (-1 if s > 0.3 else (1 if s < -0.3 else 0)) * (1 if arm_px else 0)
            for (x, y) in m:
                nx, ny = x + ox, y + oy + bob
                if 0 <= nx < FW and 0 <= ny < FH: o[nx, ny] = px[x, y]
        out.append(im)
    return out

def make(key):
    cfg = CFG[key]
    src = Image.open(os.path.join(R, 'assets/sprites', key + '.png')).convert('RGBA')
    sheet = Image.new('RGBA', (FW * 18, FH * 4), (0, 0, 0, 0))
    for d in range(4):
        sets = [build(src, d, COL['idle'], cfg, 4, 1, 2),                 # walk
                build(src, d, COL['idle'], cfg, 5, 1.5, 3),               # run
                build(src, d, COL['carry'], cfg, 4, 1, 0, arms=False)]    # carrywalk (손은 접시를 든 채)
        for si, frames in enumerate(sets):
            for i, f in enumerate(frames): sheet.alpha_composite(f, ((si * 6 + i) * FW, d * FH))
    sheet.save(os.path.join(R, 'assets/sprites', key + '_walk.png'))

if __name__ == '__main__':
    for k in sys.argv[1:] or list(CFG):
        make(k)
    print('ok')

# 걷기·달리기·들고 걷기 프레임 생성 (8프레임 × 4방향)
# 원칙: 원본 도트는 다시 그리거나 비틀지 않는다. 다리·손 조각을 통째로 1px 단위로만 옮긴다
#  → 외곽선·음영이 끊기거나 새 검은 줄이 생기지 않는다. 대신 8프레임으로 촘촘하게 움직인다.
#  - 다리: 옷단 아래 보이는 다리(정강이+신발)를 통째로 앞뒤(옆모습)·위아래(정면/뒷모습)로 이동, 앞으로 나가는 발은 들어 올림
#  - 손: 손 조각을 1px 이동하고, 비켜난 자리는 이동 반대쪽 이웃 픽셀로 채운다 (물건을 든 손은 고정)
#  - 상체: 발을 딛고 무게를 싣는 순간만 1px 내려감
# 사용: python3 tools/sprite/walk.py [시트...]  → assets/sprites/<dir>/<name>_walk.png  (열: walk 0-7 · run 8-15 · carrywalk 16-23)
import os, sys, math
from PIL import Image
R = os.path.join(os.path.dirname(__file__), '..', '..')
FW, FH = 48, 72
DIRS = ['down', 'left', 'right', 'up']
COL = {'idle': 0, 'carry': 26}        # 원본 시트의 기본 프레임 열 (characters.js ANIMS 순서)
OUTLINE = (24, 18, 30, 255)
N = 8

# 캐릭터별 설정
#  top: 이 줄부터 아래가 다리 (위는 옷이 덮음) · hands: 흔드는 손 영역 (x0,y0,x1,y1) · stride: 보폭 배율
#  feet: 치마 아래 발만 보임
HERO = dict(top={'down': 58, 'left': 59, 'right': 59, 'up': 55},
            hands={'down': [(10, 43, 17, 52), (30, 43, 38, 52)], 'left': [(25, 43, 37, 53)],
                   'right': [(10, 43, 22, 53)], 'up': [(10, 43, 17, 50), (31, 43, 38, 50)]})
STAFF = dict(top={'down': 58, 'left': 59, 'right': 59, 'up': 55},
             hands={'down': [(10, 46, 16, 53), (31, 46, 36, 53)], 'left': [(28, 46, 37, 54)],
                    'right': [(10, 46, 19, 54)], 'up': []})
CFG = {
    'player/hero0': HERO, 'player/hero1': HERO, 'player/hero2': HERO,
    'staff/staff_navy': STAFF, 'staff/staff_brown': STAFF,
    # 상인: 바구니를 든 손은 고정, 다른 손만
    'npc/npc_merchant': dict(top={'down': 60, 'left': 60, 'right': 60, 'up': 60}, stride=1,
                             hands={'down': [(31, 43, 39, 52)], 'left': [(30, 44, 39, 53)], 'right': [(7, 44, 15, 53)], 'up': []}),
    # 젊은 여성: 긴 치마 — 치마 아래 발만, 손은 가방을 들어 고정
    'npc/npc_woman': dict(top={'down': 64, 'left': 64, 'right': 64, 'up': 64}, feet=True, stride=0.67, hands={}),
    # 노인: 지팡이 고정 · 보폭 작게
    'npc/npc_elder': dict(top={'down': 57, 'left': 57, 'right': 57, 'up': 57}, stride=0.67,
                          hands={'down': [(33, 47, 39, 54)], 'left': [], 'right': [], 'up': []}),
}

def skin(p): return p[3] > 128 and p[0] > 175 and p[0] - p[2] > 45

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

# 8프레임 한 주기 (두 걸음): 다리 A 보폭 = cos, B = 반대. 앞으로 나가는 다리만 들린다
CYCLE = []
for k in range(N):
    ph = 2 * math.pi * k / N
    sa = math.cos(ph)
    la, lb = max(0.0, -math.sin(ph)), max(0.0, math.sin(ph))
    CYCLE.append((sa, la, -sa, lb, 1 if k in (1, 5) else 0))

def find_legs(px, top, feet):
    legmask = {(x, y) for x in range(FW) for y in range(top, FH) if px[x, y][3] > 128}
    seeds = [c for c in comps({q for q in legmask if q[1] >= top + (0 if feet else 2)})
             if max(x for x, _ in c) - min(x for x, _ in c) > 3]          # 가는 것(지팡이)은 다리가 아님
    seeds = sorted(seeds, key=len, reverse=True)[:2]
    cut = None
    if len(seeds) == 1:
        # 두 다리가 붙어 있으면: 발 쪽에서 픽셀이 가장 적은 세로줄을 경계로 나눈다 (경계줄은 두 다리 모두 외곽선)
        c = seeds[0]; xs = [x for x, _ in c]; yb = max(y for _, y in c)
        lo, hi = min(xs), max(xs); a, b = lo + (hi - lo) * 0.3, lo + (hi - lo) * 0.7
        cnt = {x: sum(1 for (qx, qy) in c if qx == x and qy >= yb - 5) for x in range(lo, hi + 1)}
        cut = min((x for x in cnt if a <= x <= b), key=lambda x: (cnt[x], abs(x - (lo + hi) / 2)))
        seeds = [[q for q in c if q[0] <= cut], [q for q in c if q[0] >= cut]]
    legs = [list(c) for c in seeds]
    have = set(q for l in legs for q in l)
    # 윗 두 줄: 그 아래 다리의 가로 범위 안에 있는 픽셀만 다리에 붙이고, 나머지(다리 사이 옷단)는 옷단으로 둔다
    span = [(min(x for x, y in c if y <= top + 4), max(x for x, y in c if y <= top + 4)) if any(y <= top + 4 for _, y in c) else (min(x for x, _ in c), max(x for x, _ in c)) for c in seeds]
    for (x, y) in sorted(legmask, key=lambda q: -q[1]):
        if y < top + 2 and legs and (x, y) not in have:
            for i, (a, b) in enumerate(span):
                if a <= x <= b and (cut is None or (x <= cut if i == 0 else x >= cut)): legs[i].append((x, y)); have.add((x, y)); break
    static = [q for q in legmask if q not in have]                          # 지팡이·바구니 등: 그대로
    legs.sort(key=lambda c: min(x for x, _ in c))
    return legs, static, cut

def build(src_img, d, base_col, cfg, stride_px, lift_k, arm_px, arms=True):
    fr = src_img.crop((base_col * FW, d * FH, base_col * FW + FW, d * FH + FH))
    px = fr.load(); name = DIRS[d]; top = cfg['top'][name]
    feet = cfg.get('feet')
    stride_px *= cfg.get('stride', 1)
    legs, static, cut = find_legs(px, top, feet)
    def col(x, y, i):        # 나눈 경계줄은 각 다리의 외곽선으로
        return OUTLINE if cut is not None and x == cut else px[x, y]
    hands = []
    if arms:
        for (bx0, by0, bx1, by1) in cfg.get('hands', {}).get(name, []):
            c = [(x, y) for x in range(bx0, bx1 + 1) for y in range(by0, by1 + 1) if skin(px[x, y])]
            if len(c) < 4: continue
            m = set(c)
            for (x, y) in c:                               # 손 둘레의 외곽선(정확히 외곽선 색)만 손에 포함
                for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= q[0] < FW and q not in m and px[q] == OUTLINE: m.add(q)
            hands.append(m)
    side = name in ('left', 'right'); fwd = -1 if name == 'left' else 1
    out = []
    for (sa, la, sb, lb, bob) in CYCLE:
        im = Image.new('RGBA', (FW, FH), (0, 0, 0, 0)); o = im.load()
        # 1) 다리 (상체 뒤) — 먼 다리 먼저, 가까운(더 아래로 내려오는) 다리를 나중에. 통째로만 이동
        order = [(0, legs[0], sa, la), (1, legs[1], sb, lb)] if len(legs) == 2 else []
        order.sort(key=lambda t: max(y for _, y in t[1]))
        for i, leg, s, lift in order:
            lift = round(lift * lift_k)
            ys = [y for _, y in leg]; y0, y1 = min(ys), max(ys)
            rows = {}
            for (x, y) in leg: rows.setdefault(y, []).append(x)
            if side:
                ox, dy = round(s * stride_px) * fwd, -lift
            else:
                k = 1 if name == 'down' else -1          # 정면: 앞발은 아래(가까움), 뒷발은 위 · 뒷모습은 반대
                ox, dy = 0, round(s * k * stride_px * 0.4) - lift
            dy += bob
            # 옷단 속(위로 6줄)까지 다리를 늘린다: 보이는 다리는 통째로 옮기고, 옷단 속 부분만 원래 자리 쪽으로
            # 비스듬히 이어 준다 → 다리가 옷 밖으로 나와도 위가 잘린 블록처럼 보이지 않고 대각선으로 매끈하게 이어짐
            ext = 0 if feet else 6
            for y in range(y0 - ext, y1 + 1):
                sy = y if y >= y0 + 1 else y0 + 1
                if sy not in rows: continue
                xs = rows[sy]
                sh = ox if y >= y0 + 1 else round(ox * (y - (y0 - ext)) / (ext + 1))
                for x in xs:
                    c = col(x, sy, i)
                    if y < y0 + 1 and c == OUTLINE and x not in (min(xs), max(xs)): continue
                    nx, ny = x + sh, y + dy
                    if 0 <= nx < FW and 0 <= ny < FH: o[nx, ny] = c
        # 옷단·지팡이 등 다리가 아닌 아래쪽 픽셀은 다리 위에 그대로 (상체와 함께 1px 내려가는 것은 옷단만)
        for (x, y) in static:
            ny = y + (bob if y < top + 2 else 0)
            if ny < FH: o[x, ny] = px[x, y]
        # 2) 손 이동량: 같은 쪽 다리와 반대로 1px (옆모습은 가까운 손만 앞뒤로, 정면은 위아래로)
        moves = []
        for m in hands:
            hx = sum(x for x, _ in m) / len(m)
            s = -(sa if hx < FW / 2 else sb)
            if side:
                ox, oy = round(s * arm_px) * fwd, 0
            else:
                ox, oy = 0, (-1 if s > 0.5 else (1 if s < -0.5 else 0)) if arm_px else 0
            moves.append((m, ox, oy))
        # 3) 상체 (다리 윗부분을 덮음) — 손이 비켜난 자리는 이동 반대쪽 이웃 픽셀로 채운다
        handof = {}
        for (m, ox, oy) in moves:
            for q in m: handof[q] = (ox, oy, m)
        for y in range(0, top):
            for x in range(FW):
                p = px[x, y]
                if (x, y) in handof:
                    ox, oy, m = handof[(x, y)]
                    if ox or oy:
                        sx, sy = (ox > 0) - (ox < 0), (oy > 0) - (oy < 0)
                        q = (x - sx, y - sy)
                        while q in m: q = (q[0] - sx, q[1] - sy)
                        p = px[q] if 0 <= q[0] < FW and 0 <= q[1] < FH else (0, 0, 0, 0)
                if p[3] <= 128: continue
                ny = y + bob
                if ny < FH: o[x, ny] = p
        for (m, ox, oy) in moves:
            for (x, y) in m:
                nx, ny = x + ox, y + oy + bob
                if 0 <= nx < FW and 0 <= ny < FH: o[nx, ny] = px[x, y]
        # 마무리: 1px 움푹 파인 곳(상하좌우 3곳 이상이 채워진 빈 픽셀)은 외곽선으로 메우고, 떨어진 외톨이 픽셀은 지운다
        base = fr.load()
        def opq(x, y): return 0 <= x < FW and 0 <= y < FH and o[x, y][3] > 128
        for _ in range(2):
            fix = []
            for y in range(36, FH):
                for x in range(FW):
                    n = sum(opq(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                    if not opq(x, y) and n >= 3: fix.append((x, y, OUTLINE))
                    elif opq(x, y) and n == 0: fix.append((x, y, (0, 0, 0, 0)))
            for x, y, c in fix: o[x, y] = c
        out.append(im)
    return out

def make(key):
    cfg = CFG[key]
    src = Image.open(os.path.join(R, 'assets/sprites', key + '.png')).convert('RGBA')
    sheet = Image.new('RGBA', (FW * N * 3, FH * 4), (0, 0, 0, 0))
    for d in range(4):
        sets = [build(src, d, COL['idle'], cfg, 3, 2, 1),                 # walk: 보폭 ±3px · 발 들기 2px · 손 ±1px
                build(src, d, COL['idle'], cfg, 4, 3, 1),                 # run
                build(src, d, COL['carry'], cfg, 3, 2, 0, arms=False)]    # carrywalk (손은 접시를 든 채)
        for si, frames in enumerate(sets):
            for i, f in enumerate(frames): sheet.alpha_composite(f, ((si * N + i) * FW, d * FH))
    sheet.save(os.path.join(R, 'assets/sprites', key + '_walk.png'))

if __name__ == '__main__':
    for k in sys.argv[1:] or list(CFG):
        make(k)
    print('ok')

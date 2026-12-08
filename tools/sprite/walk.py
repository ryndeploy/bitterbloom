# 걷기·달리기·들고 걷기 프레임 생성 (6프레임 × 4방향)
# 머리·얼굴·옷 픽셀은 기존 시트의 기본 프레임을 그대로 쓰고, 다리·손만 관절 포즈에 맞춰 다시 배치한다.
# 사용: python3 tools/sprite/walk.py  → assets/sprites/<dir>/<name>_walk.png  (열: walk 0-5 · run 6-11 · carrywalk 12-17)
import os, sys
from PIL import Image
R = os.path.join(os.path.dirname(__file__), '..', '..')
FW, FH = 48, 72
DIRS = ['down', 'left', 'right', 'up']
ANIM_COL = {'idle': 0, 'carry': 26}          # 원본 시트의 기본 프레임 열 (characters.js ANIMS 순서: idle4 walk4 run4 interact3 cook4 chop4 carry2 ...)
OUTLINE = (24, 18, 30, 255)
HAND_BOX = {   # 손이 있는 영역 (x0, y0, x1, y1) — 앞치마의 밝은 색을 손으로 오인하지 않게
    'down': [(10, 43, 17, 52), (30, 43, 38, 52)], 'left': [(8, 40, 15, 49), (25, 43, 37, 53)],
    'right': [(10, 43, 22, 53), (32, 40, 39, 49)], 'up': [(10, 43, 17, 50), (31, 43, 38, 50)]}
LEG_TOP = {'down': 58, 'left': 59, 'right': 59, 'up': 55}   # 이 줄부터 아래가 다리 (위는 앞치마·상체가 덮음)

def skin(p): return p[3] > 128 and p[0] > 175 and p[0] - p[2] > 45

def comps(mask):
    seen, out = set(), []
    for start in sorted(mask):
        if start in seen: continue
        st, c = [start], []
        seen.add(start)
        while st:
            x, y = st.pop(); c.append((x, y))
            for nx, ny in ((x+1, y), (x-1, y), (x, y+1), (x, y-1)):
                if (nx, ny) in mask and (nx, ny) not in seen: seen.add((nx, ny)); st.append((nx, ny))
        out.append(c)
    return out

# 6프레임 한 주기: 딛기 → 무게 싣기 → 엇갈림 → (반대 발) 딛기 → 무게 싣기 → 엇갈림
# 다리 A·B 각각 (보폭 -1..1: +앞 / -뒤, 들림 px). 팔은 같은 쪽 다리와 반대로 흔든다
CYCLE = [  # (strideA, liftA, strideB, liftB, bob)
    ( 1.0, 0,  -1.0, 0, 0),
    ( 0.45, 0, -0.55, 1, 1),
    ( 0.0, 0,   0.0, 3, 0),
    (-1.0, 0,   1.0, 0, 0),
    (-0.55, 1,  0.45, 0, 1),
    ( 0.0, 3,   0.0, 0, 0),
]

def build(src_img, d, base_col, stride_px, lift_k, arm_px, arms=True):
    fr = src_img.crop((base_col * FW, d * FH, base_col * FW + FW, d * FH + FH))
    px = fr.load(); name = DIRS[d]; top = LEG_TOP[name]
    # 다리: top 아래 불투명 픽셀의 연결 요소 (큰 것 2개)
    legmask = {(x, y) for x in range(FW) for y in range(top, FH) if px[x, y][3] > 128}
    # 치마단 바로 아래 줄은 두 다리가 붙어 있을 수 있어, 아래쪽(top+2~)에서 두 다리를 찾은 뒤 위 두 줄은 가까운 다리에 붙인다
    seeds = sorted(comps({q for q in legmask if q[1] >= top + 2}), key=len, reverse=True)[:2]
    legs = [list(c) for c in seeds]
    cx = [sum(x for x, _ in c) / len(c) for c in seeds]
    for (x, y) in legmask:
        if y < top + 2 and legs:
            i = min(range(len(legs)), key=lambda k: abs(x - cx[k])); legs[i].append((x, y))
    legs.sort(key=lambda c: min(x for x, _ in c))            # A = 화면 왼쪽 다리
    # 손: 피부색 덩어리(상체 아래쪽) + 둘레 1px (외곽선 포함)
    hands = []
    if arms:
        for (bx0, by0, bx1, by1) in HAND_BOX[name]:
            c = [(x, y) for x in range(bx0, bx1 + 1) for y in range(by0, by1 + 1) if skin(px[x, y])]
            if len(c) < 4: continue
            m = set(c)
            for (x, y) in c:
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        q = (x + dx, y + dy)
                        if 0 <= q[0] < FW and px[q][3] > 128 and q not in m and px[q][0] < 40: m.add(q)
            hands.append(m)
        hands.sort(key=lambda m: min(x for x, _ in m))
    side = name in ('left', 'right'); fwd = -1 if name == 'left' else 1
    # 옆모습: 화면에서 더 아래까지 내려오는 다리가 가까운 다리
    out = []
    for (sa, la, sb, lb, bob) in CYCLE:
        im = Image.new('RGBA', (FW, FH), (0, 0, 0, 0)); o = im.load()
        # 1) 다리 (상체 뒤) — 위쪽은 맨 윗줄을 복제해 늘려 둔다(엉덩이 쪽 틈 방지)
        order = [(legs[0], sa, la), (legs[1], sb, lb)] if len(legs) == 2 else []
        order.sort(key=lambda t: max(y for _, y in t[0]))        # 가까운(더 아래로 내려오는) 다리를 나중에 그려 위에 보이게
        for leg, s, lift in order:
            lift = round(lift * lift_k)
            ys = [y for _, y in leg]; y0, y1 = min(ys), max(ys); h = y1 - y0 + 1
            rows = {}
            for (x, y) in leg: rows.setdefault(y, []).append(x)
            if side:
                dx_foot, dy = round(s * stride_px) * fwd, (1 if s > 0.6 else 0) - lift
            else:
                # 정면: 앞으로 내딛는 발은 1px 아래(가까움), 뒤 발은 위(멀어짐·뒤꿈치 들림). 뒷모습은 반대
                k = 1 if name == 'down' else -1
                dx_foot, dy = 0, round(s * k * stride_px * 0.5) - lift
            dy += bob
            for y in range(y0 - 6, y1 + 1):
                sy = max(y, y0 + 1) if y < y0 + 1 else y           # 윗줄 위로는 둘째 줄(바지)을 복제
                if sy not in rows: continue
                t = (y - (y0 - 6)) / (h + 5)
                ox = round(dx_foot * t)
                for x in rows[sy]:
                    if sy == y0 + 1 and y < y0 + 1 and px[x, sy] == OUTLINE and x not in (min(rows[sy]), max(rows[sy])): continue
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
        # 3) 손: 같은 쪽 다리와 반대로 흔든다
        for i, m in enumerate(hands):
            s = -(sa if i == 0 else sb)
            if side:
                xs = [x for x, _ in m]; near = (max(xs) > 26) if name == 'left' else (min(xs) < 22)
                ox = round(s * arm_px * (1 if near else 0.5)) * fwd; oy = -1 if abs(s) > 0.6 else 0
                if not near: ox = -ox
            else:
                ox, oy = 0, (-1 if s > 0.3 else (1 if s < -0.3 else 0)) * (1 if arm_px else 0)
            for (x, y) in m:
                nx, ny = x + ox, y + oy + bob
                if 0 <= nx < FW and 0 <= ny < FH: o[nx, ny] = px[x, y]
        out.append(im)
    return out

def make(path_in, path_out):
    src = Image.open(path_in).convert('RGBA')
    sheet = Image.new('RGBA', (FW * 18, FH * 4), (0, 0, 0, 0))
    for d in range(4):
        sets = [build(src, d, ANIM_COL['idle'], 4, 1, 2),        # walk
                build(src, d, ANIM_COL['idle'], 6, 1.4, 3),      # run
                build(src, d, ANIM_COL['carry'], 4, 1, 0, arms=False)]  # carrywalk (손은 접시를 든 채)
        for si, frames in enumerate(sets):
            for i, f in enumerate(frames): sheet.alpha_composite(f, ((si * 6 + i) * FW, d * FH))
    sheet.save(path_out)

if __name__ == '__main__':
    for p in sys.argv[1:] or ['player/hero0', 'player/hero1', 'player/hero2']:
        make(os.path.join(R, 'assets/sprites', p + '.png'), os.path.join(R, 'assets/sprites', p + '_walk.png'))
    print('ok')

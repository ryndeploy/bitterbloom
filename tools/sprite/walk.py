# 걷기·달리기·들고 걷기 프레임 생성 (8프레임 × 4방향)
# 원칙: 원본 도트만 쓴다. 새 외곽선·새 픽셀을 그리지 않고, 얼굴·머리·옷은 그대로 둔다.
#  - 다리: 두 다리가 원래 떨어져 있는 줄(split) 아래만 움직인다. 그 위(가랑이·옷단)는 원본 그대로.
#          길게 = 다리 윗부분의 한 줄(양쪽 외곽선 포함)을 복제, 짧게(들기) = 그 줄을 뺀다 → 외곽선·발목·신발이 끊기지 않음
#          옆모습 보폭 = split 줄에서 0px, 1줄 내려갈 때마다 1px씩 비스듬히 → 몸에 붙은 채 1px 계단으로 이어짐
#  - 신발(아래 BOOT줄)은 픽셀 그대로 통째로 이동
#  - 손: 손 조각 1px 이동, 비켜난 자리는 이동 반대쪽 원래 픽셀로 채움 (물건을 든 손은 고정)
#  - 무게 싣는 순간 상체 1px 내려감 → 딛고 있는 다리는 1줄 짧아짐(발은 땅에 그대로)
#  - 마무리 정리: 원본에 없던 튀어나온 어두운 점(발 뒤 1px 등)은 지우고, 그 자리와 다리 계단 자리에서 드러난 안쪽 색은 외곽선 색으로 → 외곽선이 끊기지 않음
#  - 주인공도 이 방식(8프레임)을 쓴다.
# 사용: python3 tools/sprite/walk.py [시트...]  → assets/sprites/<dir>/<name>_walk.png  (열: walk 0-7 · run 8-15 · carrywalk 16-23)
import os, sys, math
from PIL import Image
R = os.path.join(os.path.dirname(__file__), '..', '..')
FW, FH = 48, 72
DIRS = ['down', 'left', 'right', 'up']
COL = {'idle': 0, 'carry': 26}        # 원본 시트의 기본 프레임 열 (characters.js ANIMS 순서)
OUTLINE = (24, 18, 30, 255)
N = 8
DARK = 260                            # 이 밝기 합 이하를 '어두운(외곽선·검정 계열)' 픽셀로 본다
BOOT = 4                              # 신발 줄 수 (늘이고 줄이는 데 쓰지 않는 아래쪽 줄)

# 캐릭터별 다리: 방향 → (갈라지는 줄, [(다리 A x0, x1), (다리 B x0, x1)])  · 범위 밖(바구니·지팡이)은 몸과 함께 고정
# hands: 흔드는 손 영역 · feet: 치마 아래 발만 보임 · stride: 보폭 배율
HERO = dict(legs={'down': (59, [(15, 22), (25, 32)]), 'left': (60, [(13, 20), (25, 32)]),
                  'right': (60, [(15, 22), (27, 34)]), 'up': (55, [(14, 21), (24, 32)])},
            hands={'down': [(10, 43, 17, 52), (30, 43, 38, 52)], 'left': [(25, 43, 37, 53)],
                   'right': [(10, 43, 22, 53)], 'up': [(10, 43, 17, 50), (31, 43, 38, 50)]})
CFG = {
    'player/hero0': HERO, 'player/hero1': HERO, 'player/hero2': HERO,
    'staff/staff_navy': dict(legs={'down': (62, [(15, 21), (24, 30)]), 'left': (61, [(15, 23), (27, 34)]),
                                   'right': (61, [(13, 20), (24, 32)]), 'up': (56, [(15, 21), (23, 32)])},
                             hands={'down': [(10, 46, 16, 53), (31, 46, 36, 53)], 'left': [(28, 46, 37, 54)], 'right': [(10, 46, 19, 54)], 'up': []}),
    'staff/staff_brown': dict(legs={'down': (60, [(16, 22), (25, 32)]), 'left': (61, [(15, 23), (28, 33)]),
                                    'right': (61, [(14, 19), (24, 32)]), 'up': (57, [(16, 22), (24, 31)])},
                              hands={'down': [(10, 46, 16, 53), (31, 46, 36, 53)], 'left': [(28, 46, 37, 54)], 'right': [(10, 46, 19, 54)], 'up': []}),
    # 상인: 바구니를 든 손·바구니는 고정, 다른 손만
    'npc/npc_merchant': dict(legs={'down': (56, [(15, 25), (27, 37)]), 'left': (57, [(15, 24), (26, 37)]),
                                   'right': (57, [(10, 21), (23, 32)]), 'up': (56, [(9, 18), (21, 31)])},
                             free={'down': 62, 'left': 60, 'right': 60, 'up': 64},
                             hands={'down': [(31, 43, 39, 52)], 'left': [(30, 44, 39, 53)], 'right': [(7, 44, 15, 53)], 'up': []}),
    # 젊은 여성: 긴 치마 — 치마 아래 발만, 손은 가방을 들어 고정
    'npc/npc_woman': dict(legs={'down': (65, [(15, 21), (25, 30)]), 'left': (64, [(13, 21), (24, 31)]),
                                'right': (64, [(16, 23), (26, 34)]), 'up': (65, [(16, 22), (25, 31)])}, feet=True, hands={}),
    # 노인: 지팡이 고정 · 보폭 작게
    'npc/npc_elder': dict(legs={'down': (55, [(14, 22), (24, 32)]), 'left': (63, [(16, 23), (26, 33)]),
                                'right': (63, [(14, 21), (24, 31)]), 'up': (63, [(14, 22), (24, 32)])}, stride=0.5,
                          free={'down': 99, 'left': 99, 'right': 99, 'up': 99},   # 지팡이 외곽선이 다리에 딸려 가지 않게
                          hands={'down': [(33, 47, 39, 54)], 'left': [], 'right': [], 'up': []}),
    # 손님 배달꾼: 손가락 사이 진한 점까지 손과 함께 움직임(handall)
    #  slant: 앞 대각선의 뒷다리는 두 다리 사이 주름(52줄)부터 비스듬히 움직여 바지 끝이 뒤에 남지 않게. {방향: (다리 번호, 시작 줄, {줄: 열 범위})}
    'customer/cust_courier': dict(legs={'down': (52, [(12, 22), (24, 35)]), 'left': (57, [(14, 25), (26, 34)]),
                                        'right': (57, [(13, 21), (22, 33)]), 'up': (52, [(12, 22), (24, 35)])}, handall=True,
                                  slant={'left': (1, 52, {52: (23, 34), 53: (23, 34), 54: (23, 34), 55: (24, 34), 56: (24, 34)}),
                                         'right': (0, 52, {52: (13, 24), 53: (13, 24), 54: (13, 24), 55: (13, 23), 56: (13, 23)})},
                                  hands={'down': [(10, 46, 14, 50), (32, 46, 36, 50)], 'left': [(30, 46, 36, 51)], 'right': [(11, 46, 17, 51)],
                                         'up': [(10, 46, 14, 50), (32, 46, 36, 50)]}),
    # 손님 대장장이: 앞치마 아래 다리. 앞 대각선의 가까운 다리는 앞치마 옆(54줄)부터 비스듬히
    'customer/cust_smith': dict(legs={'down': (59, [(12, 22), (25, 35)]), 'left': (59, [(9, 20), (22, 34)]),
                                      'right': (59, [(13, 25), (27, 38)]), 'up': (55, [(12, 22), (25, 35)])}, handall=True,
                                slant={'left': (1, 54, {y: (27, 34) for y in range(54, 59)}), 'right': (0, 54, {y: (13, 20) for y in range(54, 59)})},
                                hands={'down': [(7, 46, 12, 52), (35, 46, 40, 52)], 'left': [(29, 46, 37, 52)], 'right': [(10, 46, 18, 52)],
                                       'up': [(7, 46, 12, 52), (35, 46, 40, 52)]}),
    # 손님 야간 경비병: 누비 외투 아래 다리와 소매 밖 손
    'customer/cust_guard': dict(legs={'down': (55, [(13, 23), (25, 34)]), 'left': (57, [(13, 23), (24, 34)]),
                                      'right': (57, [(13, 23), (24, 34)]), 'up': (55, [(13, 23), (25, 34)])}, handall=True,
                                hands={'down': [(9, 47, 13, 51), (34, 47, 38, 51)], 'left': [(32, 49, 38, 53)], 'right': [(9, 49, 15, 53)],
                                       'up': [(9, 47, 13, 51), (34, 47, 38, 51)]}),
}

def skin(p): return p[3] > 128 and p[0] > 175 and p[0] - p[2] > 45

# 8프레임 한 주기 (두 걸음): 다리 A 보폭 = cos, B = 반대. 앞으로 나가는 다리만 들린다
CYCLE = []
for k in range(N):
    ph = 2 * math.pi * k / N
    sa = math.cos(ph)
    CYCLE.append((sa, max(0.0, -math.sin(ph)), -sa, max(0.0, math.sin(ph)), 1 if k in (1, 5) else 0))

def leg_rows(px, split, x0, x1, free=None):
    """split 줄부터 아래로, 범위 안의 불투명 픽셀을 줄 단위로 모은다 (빈 줄이 나오면 끝).
    free 줄부터는(바구니 등과 떨어진 아래쪽) 범위 밖으로 2px까지 이어진 픽셀도 다리에 포함 → 외곽선이 남겨지지 않게"""
    rows = []
    for y in range(split, FH):
        xs = {x for x in range(x0, x1 + 1) if px[x, y][3] > 128}
        if free is not None and y >= free and xs:
            for direc in (-1, 1):
                x = (min(xs) if direc < 0 else max(xs)) + direc
                for _ in range(2):
                    if 0 <= x < FW and px[x, y][3] > 128 and (min(xs) - x == 1 or x - max(xs) == 1): xs.add(x); x += direc
                    else: break
        if not xs: break
        rows.append([(x, px[x, y], y) for x in sorted(xs)])      # y = 원본 줄 (정리 단계에서 원본과 비교)
    return rows

def spurs(px):
    """어두운 픽셀 중 상하좌우로 붙은 불투명 픽셀이 1개 이하인 것 (튀어나온 점·떨어진 점)"""
    r = []
    for y in range(FH):
        for x in range(FW):
            p = px[x, y]
            if p[3] <= 128 or sum(p[:3]) > DARK: continue
            nb = sum(1 for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))
                     if 0 <= q[0] < FW and 0 <= q[1] < FH and px[q][3] > 128)
            if nb <= 1: r.append((x, y))
    return r

def cleanup(o, srcof, orig_spurs):
    """원본 정지 그림에서는 튀어나온 점이 아니었는데, 다리를 옮기면서 혼자 남은 어두운 점(발 뒤 1px 등)을 지운다.
    원본에 원래 있던 모양(치맛단 끝 등)은 그대로 둔다"""
    op = lambda x, y: 0 <= x < FW and 0 <= y < FH and o[x, y][3] > 128
    for _ in range(4):
        bad = [q for q in spurs(o) if srcof.get(q) not in orig_spurs]
        if not bad: return
        for (x, y) in bad:
            c = o[x, y]; o[x, y] = (0, 0, 0, 0)
            # 점이 붙어 있던 안쪽 픽셀이 이제 바깥에 드러나면 그 픽셀을 외곽선 색으로 → 외곽선이 끊기지 않음
            for (nx, ny) in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if op(nx, ny) and sum(o[nx, ny][:3]) >= 120:
                    o[nx, ny] = c; srcof[(nx, ny)] = srcof.get((x, y))

def exposed(px, y0):
    """y0 줄 아래에서, 외곽선이 아닌 색인데 바로 옆(상하좌우)이 투명한 픽셀"""
    r = set()
    for y in range(y0, FH):
        for x in range(FW):
            p = px[x, y]
            if p[3] <= 128 or sum(p[:3]) < 120: continue
            if any(not (0 <= q[0] < FW and 0 <= q[1] < FH) or px[q][3] <= 128
                   for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))): r.add((x, y))
    return r

def close_outline(o, srcof, orig_exposed, y0):
    """다리 계단 자리에서 외곽선 없이 드러난 안쪽 색(원본에서는 안쪽이던 픽셀)을 외곽선 색으로 → 외곽선이 끊기지 않음"""
    for q in exposed(o, y0):
        if srcof.get(q) not in orig_exposed: o[q] = OUTLINE

def reshape(rows, delta):
    """다리 길이 바꾸기: delta>0 이면 윗부분 한 줄을 delta번 복제, <0 이면 윗부분 줄을 뺀다. 신발(아래 BOOT줄)은 그대로"""
    n = len(rows); shin = n - BOOT                          # 늘이고 줄일 수 있는 줄: 1 .. shin-1
    if delta > 0 and shin >= 2: return rows[:2] + [rows[1]] * delta + rows[2:]
    if delta < 0 and shin >= 2:
        k = min(-delta, shin - 1)
        return rows[:1] + rows[1 + k:]
    return rows

def build(src_img, d, base_col, cfg, stride_px, lift_px, arm_px, arms=True):
    fr = src_img.crop((base_col * FW, d * FH, base_col * FW + FW, d * FH + FH))
    px = fr.load(); name = DIRS[d]
    split, ranges = cfg['legs'][name]
    feet = cfg.get('feet'); k_st = cfg.get('stride', 1)
    side = name in ('left', 'right'); fwd = -1 if name == 'left' else 1
    free = cfg.get('free', {}).get(name, split + 2)
    legs = [leg_rows(px, split, a, b, free) for (a, b) in ranges]
    top = [split, split]; sl = cfg.get('slant', {}).get(name)
    if sl:                                                  # 비스듬히 움직이는 다리: 시작 줄이 더 위
        k, y0, spans = sl; top[k] = y0
        legs[k] = [[(x, px[x, y], y) for x in range(spans[y][0], spans[y][1] + 1) if px[x, y][3] > 128] for y in range(y0, split)] + legs[k]
    orig_spurs = set(spurs(px)); orig_exposed = exposed(px, 0)
    inleg = {(x, top[j] + i) for j, rows in enumerate(legs) for i, r in enumerate(rows) for (x, _, _) in r}
    shin_ok = all(len(r) - BOOT >= 3 for r in legs)
    # 손
    hands = []
    if arms:
        for (bx0, by0, bx1, by1) in cfg.get('hands', {}).get(name, []):
            c = [(x, y) for x in range(bx0, bx1 + 1) for y in range(by0, by1 + 1) if skin(px[x, y]) or (cfg.get('handall') and px[x, y][3] > 128 and px[x, y] != OUTLINE and px[x, y][0] > px[x, y][2])]
            if len(c) < 4: continue
            m = set(c)
            for (x, y) in c:
                for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= q[0] < FW and q not in m and px[q] == OUTLINE: m.add(q)
            hands.append(m)
    out = []
    for (sa, la, sb, lb, bob) in CYCLE:
        if not shin_ok: bob = 0
        im = Image.new('RGBA', (FW, FH), (0, 0, 0, 0)); o = im.load(); srcof = {}
        # 1) 다리 — 먼 다리 먼저, 가까운(더 길게 내려오는) 다리를 나중에
        order = sorted([(legs[0], sa, la, top[0]), (legs[1], sb, lb, top[1])], key=lambda t: len(t[0])); late = []
        for rows, s, lift, y0 in order:
            if not rows: continue
            short = len(rows) - BOOT < 2
            if feet or short:
                # 치마 아래 발 / 아주 짧은 다리: 위로만 1px 들고(치마·옷단 속으로) 옆으로 1px
                dx = (round(s * 1) * fwd) if side else 0
                f = 1 if lift > 0.5 else 0
                new = rows[f:]                                # 위쪽 줄을 빼서 들림 (아래로는 안 내려감)
                for i, r in enumerate(new):
                    sh = dx                                   # 통째로 (신발 모양 그대로)
                    for (x, c, sy) in r:
                        nx, ny = x + sh, split + i
                        if 0 <= nx < FW and ny < FH: o[nx, ny] = c; srcof[(nx, ny)] = (x, sy)
                continue
            if side:
                dx = round(s * stride_px * k_st) * fwd
                foot = -round(lift * lift_px)
            else:
                dx = 0
                kk = 1 if name == 'down' else -1          # 정면: 앞으로 내딛는 발은 1px 아래(가까움) · 뒷모습은 반대
                foot = (round(s * kk) if abs(s) > 0.6 else 0) - round(lift * lift_px)
            new = reshape(rows, foot - bob)
            ramp = max(1, abs(dx)) if y0 == split else split + 1 - y0
            for i, r in enumerate(new):
                sh = round(dx * min(1.0, i / ramp))      # 갈라지는 줄에서 0 → 1줄마다 1px
                for (x, c, sy) in r:
                    nx, ny = x + sh, y0 + bob + i
                    if y0 < split: late.append((nx, ny, c, x, sy)); continue      # 가까운 다리: 몸을 그린 뒤 위에
                    if 0 <= nx < FW and 0 <= ny < FH: o[nx, ny] = c; srcof[(nx, ny)] = (x, sy)
        # 2) 손 이동량: 같은 쪽 다리와 반대로 1px (옆모습은 가까운 손 앞뒤, 정면은 위아래)
        moves = []
        for m in hands:
            hx = sum(x for x, _ in m) / len(m)
            s = -(sa if hx < FW / 2 else sb)
            ox, oy = ((round(s * arm_px) * fwd, 0) if side else (0, (-1 if s > 0.5 else (1 if s < -0.5 else 0)) if arm_px else 0))
            moves.append((m, ox, oy))
        handof = {}
        for (m, ox, oy) in moves:
            for q in m: handof[q] = (ox, oy, m)
        # 3) 몸(다리 아닌 모든 픽셀: 상체·가랑이·옷단·바구니·지팡이) — 다리 위에, 무게 싣는 순간 1px 내려감
        for y in range(FH):
            for x in range(FW):
                if (x, y) in inleg: continue
                p = px[x, y]
                if (x, y) in handof:
                    ox, oy, m = handof[(x, y)]
                    if ox or oy:
                        sx, sy = (ox > 0) - (ox < 0), (oy > 0) - (oy < 0)
                        q = (x - sx, y - sy)
                        while q in m: q = (q[0] - sx, q[1] - sy)
                        p = px[q] if 0 <= q[0] < FW and 0 <= q[1] < FH and q not in inleg else (0, 0, 0, 0)
                        if p[3] > 128: srcof[(x, y + bob)] = q
                if p[3] <= 128: continue
                ny = y + bob
                if ny < FH:
                    o[x, ny] = p; srcof.setdefault((x, ny), (x, y))
        for (nx, ny, c, x, sy) in late:
            if 0 <= nx < FW and 0 <= ny < FH: o[nx, ny] = c; srcof[(nx, ny)] = (x, sy)
        if sl:                                              # 다리가 비켜난 주름 자리는 외곽선 색으로
            for (x, y) in inleg:
                if y < split and o[x, y + bob][3] <= 128 and any(o[q, y + bob][3] > 128 for q in range(x)) and any(o[q, y + bob][3] > 128 for q in range(x + 1, FW)): o[x, y + bob] = OUTLINE
        for (m, ox, oy) in moves:
            for (x, y) in m:
                nx, ny = x + ox, y + oy + bob
                if 0 <= nx < FW and 0 <= ny < FH: o[nx, ny] = px[x, y]; srcof[(nx, ny)] = (x, y)
        if not os.environ.get("NOCLEAN"):
            cleanup(o, srcof, orig_spurs)
            close_outline(o, srcof, orig_exposed, 44 if cfg.get('handall') else split - 2)
        out.append(im)
    return out

def make(key):
    cfg = CFG[key]
    src = Image.open(os.path.join(R, 'assets/sprites', key + '.png')).convert('RGBA')
    sheet = Image.new('RGBA', (FW * N * 3, FH * 4), (0, 0, 0, 0))
    for d in range(4):
        sets = [build(src, d, COL['idle'], cfg, 2, 2, 1),                 # walk: 보폭 ±2px · 발 들기 2px · 손 ±1px
                build(src, d, COL['idle'], cfg, 2, 2, 1),                 # run (같은 동작을 더 빠르게 재생)
                build(src, d, COL['carry'], cfg, 2, 2, 0, arms=False)]    # carrywalk (손은 접시를 든 채)
        for si, frames in enumerate(sets):
            for i, f in enumerate(frames): sheet.alpha_composite(f, ((si * N + i) * FW, d * FH))
    sheet.save(os.path.join(R, 'assets/sprites', key + '_walk.png'))

if __name__ == '__main__':
    for k in sys.argv[1:] or list(CFG):
        make(k)
    print('ok')

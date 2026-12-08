# 주인공 걷기·달리기·들고 걷기 — 신체와 의상이 함께 움직이는 6프레임 (방향별)
# 원본 idle 한 장을 층으로 나눠 프레임마다 형태를 바꾼다. 얼굴·머리·비율·팔레트는 그대로.
#  다리   : 두 다리가 떨어지는 줄 아래만, 한 줄 복제/제거로 길이 조절 · 옆모습은 1px 계단으로 보폭 (walk.py 와 같은 방식)
#  앞치마 : 허리(위)는 고정, 아래로 갈수록 다리보다 1프레임 늦게 좌우/앞뒤로 흔들림 (밑단 최대 1px, 달리기 2px)
#           내딛는 다리 쪽 밑단은 무릎에 밀려 1px 내려와 밑단 실루엣이 바뀜 (정면)
#  손·소매: 손과 소매 끝 2줄이 함께 반대쪽 다리와 엇갈려 1px
#  허리 매듭(뒷모습)·머리띠 끈(옆모습): 몸보다 1프레임 늦게 1px 흔들림
#  몸통   : 발을 딛고 무게를 싣는 순간 1px 내려감
# hero1·hero2 는 hero0 과 앞치마 색만 다르므로, hero0 결과에 방향별 색 대응표를 입힌다.
# 사용: python3 tools/sprite/hero_rig.py  → assets/sprites/player/hero{0,1,2}_walk.png (열: walk 0-5 · run 6-11 · carrywalk 12-17)
import os
from collections import Counter, defaultdict
from PIL import Image
import walk as W

R = os.path.join(os.path.dirname(__file__), '..', '..')
FW, FH, N = 48, 72, 6
DIRS = W.DIRS
OUT = W.OUTLINE
CFG = W.CFG['player/hero0']

# 6프레임: 딛기(A 앞) → 무게 싣기 → 엇갈림(B 들림) → 딛기(B 앞) → 무게 싣기 → 엇갈림(A 들림)
#  (A 보폭, A 들림, B 보폭, B 들림, 몸 내려감)
CYCLE = [(1, 0, -1, 0, 0), (0.5, 0, -0.5, 0.5, 1), (0, 0, 0, 1, 0),
         (-1, 0, 1, 0, 0), (-0.5, 0.5, 0.5, 0, 1), (0, 1, 0, 0, 0)]
PASSING = (2, 5)                        # 두 발이 모인 프레임 (정지할 때 거쳐 가는 프레임)

# 방향별 의상 영역
SKIRT = {'down': (52, 58), 'left': (54, 59), 'right': (54, 59), 'up': None}     # 앞치마 밑자락: 손 아래 ~ 다리 위
BOW = {'up': (18, 44, 29, 52)}                                                   # 뒷모습 허리 매듭 끈
TAILS = {'left': (30, 14, 39, 23), 'right': (8, 14, 18, 23)}                     # 옆모습 머리띠 끈

def light(p): return p[3] > 128 and sum(p[:3]) > 330
def navy(p): return p[3] > 128 and p[2] > p[0] + 15 and sum(p[:3]) < 330

def frame(px, name, k, base_col, stride_px, lift_px, sway_amp, arms=True):
    split, ranges = CFG['legs'][name]
    side = name in ('left', 'right'); fwd = -1 if name == 'left' else 1
    sa, la, sb, lb, bob = CYCLE[k]
    pa, _, pb, _, _ = CYCLE[(k - 1) % N]                     # 한 프레임 전 (천의 관성)
    legs = [W.leg_rows(px, split, a, b, split + 2) for (a, b) in ranges]
    inleg = {(x, split + i) for rows in legs for i, r in enumerate(rows) for (x, _) in r}
    o = {}
    # ── 1) 다리 ──
    order = sorted([(legs[0], sa, la, 0), (legs[1], sb, lb, 1)], key=lambda t: len(t[0]))
    legx = {}
    for rows, s, lift, li in order:
        if side:
            dx = round(s * stride_px) * fwd; foot = -round(lift * lift_px)
        else:
            kk = 1 if name == 'down' else -1
            dx = 0; foot = (kk if s > 0.6 else -kk if s < -0.6 else 0) - round(lift * lift_px)
        new = W.reshape(rows, foot - bob)
        ramp = max(1, abs(dx))
        for i, r in enumerate(new):
            sh = round(dx * min(1.0, i / ramp))
            for (x, c) in r:
                if 0 <= x + sh < FW and split + bob + i < FH: o[(x + sh, split + bob + i)] = c
        legx[li] = (min(x for r in rows for x, _ in r), max(x for r in rows for x, _ in r))
    # ── 2) 손 + 소매 끝 ──
    hands = []
    if arms:
        for (bx0, by0, bx1, by1) in CFG['hands'].get(name, []):
            c = [(x, y) for x in range(bx0, bx1 + 1) for y in range(by0, by1 + 1) if W.skin(px[x, y])]
            if len(c) < 4: continue
            m = set(c)
            for (x, y) in c:
                for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= q[0] < FW and q not in m and px[q] == OUT: m.add(q)
            top = min(y for _, y in m); xs = sorted({x for x, _ in m})
            for y in (top - 1, top - 2):                       # 소매 끝 2줄도 손과 함께
                for x in xs:
                    if px[x, y][3] > 128: m.add((x, y))
            hx = sum(x for x, _ in m) / len(m)
            s = -(sa if hx < FW / 2 else sb)
            ox, oy = ((round(s) * fwd, 0) if side else (0, -1 if s > 0.4 else 1 if s < -0.4 else 0))
            hands.append((m, ox, oy))
    handof = {q: (m, ox, oy) for (m, ox, oy) in hands for q in m}
    # ── 3) 앞치마 밑자락 흔들림 (한 프레임 늦게) ──
    sway = 0
    if SKIRT.get(name):
        if side:
            near = sb if len(legs[1]) >= len(legs[0]) else sa      # 가까운 다리 (더 길게 내려옴)
            nearp = pb if len(legs[1]) >= len(legs[0]) else pa
            sway = round(sway_amp * nearp) * fwd                   # 무릎이 앞으로 나가면 밑단도 앞으로 (늦게)
        else:
            sway = round(sway_amp * pa)                             # 정면/뒷모습: 좌우로 (늦게)
    z = SKIRT.get(name)
    def skirt_dx(y):
        if not z or not sway or y < z[0] or y > z[1]: return 0
        t = (y - z[0] + 1) / (z[1] - z[0] + 1)
        return round(sway * t ** 1.3)
    # ── 4) 몸 (다리 아닌 모든 픽셀) ──
    body = {}
    for y in range(FH):
        for x in range(FW):
            if (x, y) in inleg: continue
            p = px[x, y]
            if (x, y) in handof:
                m, ox, oy = handof[(x, y)]
                if ox or oy:
                    sx, sy = (ox > 0) - (ox < 0), (oy > 0) - (oy < 0)
                    q = (x - sx, y - sy)
                    while q in m: q = (q[0] - sx, q[1] - sy)
                    p = px[q] if 0 <= q[0] < FW and 0 <= q[1] < FH and q not in inleg else (0, 0, 0, 0)
            if p[3] <= 128: continue
            body[(x + skirt_dx(y), y + bob)] = p
    # 앞치마 밑단 실루엣: 정면에서 내딛는 다리 쪽 밑단이 1px 내려옴 (밑단 두 줄을 그 다리 폭만큼 한 줄 아래로)
    if name == 'down' and z:
        fwd_leg = 0 if sa > 0.6 else 1 if sb > 0.6 else None
        if fwd_leg is not None:
            a, b = legx[fwd_leg]
            hy = z[1] + bob
            for x in range(a + 1, b):
                p1, p0 = body.get((x, hy)), body.get((x, hy - 1))
                if p1 and p0 and sum(p1[:3]) < 120 and sum(p0[:3]) >= 120: body[(x, hy + 1)] = p1; body[(x, hy)] = p0   # 밑단 외곽선(어두운 줄)을 한 줄 내리고 그 자리는 천 색
    # 허리 매듭(뒷모습) · 머리띠 끈(옆모습): 1프레임 늦게 1px
    def flutter(box, dx, dy, test):
        x0, y0, x1, y1 = box
        pts = [(x, y) for x in range(x0, x1 + 1) for y in range(y0 + bob, y1 + bob + 1) if (x, y) in body and test(body[(x, y)])]
        if not (dx or dy) or not pts: return
        moved = {q: body[q] for q in pts}
        for (x, y) in pts:
            q = (x - dx, y - dy)
            body[(x, y)] = body.get(q) if q not in moved and q in body else (0, 0, 0, 0)
        for (x, y), c in moved.items(): body[(x + dx, y + dy)] = c
    if name in BOW: flutter(BOW[name], round(pa), 0, light)
    if name in TAILS: flutter(TAILS[name], 0, 1 if abs(pa) > 0.6 else 0, navy)
    for q, c in body.items():
        if c[3] > 128 and 0 <= q[0] < FW and 0 <= q[1] < FH: o[q] = c
    for (m, ox, oy) in hands:
        for (x, y) in m:
            q = (x + ox, y + oy + bob)
            if 0 <= q[0] < FW and 0 <= q[1] < FH: o[q] = px[x, y]
    im = Image.new('RGBA', (FW, FH), (0, 0, 0, 0)); ip = im.load()
    for q, c in o.items(): ip[q] = c
    # 마무리: 1px 파인 곳은 이웃 색으로 메우고(외곽선이면 외곽선), 떨어진 외톨이 픽셀은 지운다
    def opq(x, y): return 0 <= x < FW and 0 <= y < FH and ip[x, y][3] > 128
    for _ in range(2):
        fix = []
        for y in range(36, FH):
            for x in range(FW):
                nb = [(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)) if opq(x + a, y + b)]
                if not opq(x, y) and len(nb) >= 3:
                    cs = Counter(ip[q] for q in nb); fix.append((x, y, OUT if OUT in cs else cs.most_common(1)[0][0]))
                elif opq(x, y) and not nb: fix.append((x, y, (0, 0, 0, 0)))
        for x, y, c in fix: ip[x, y] = c
    return im

def colormap(src0, srcN):
    """방향별 hero0 색 → heroN 색 (같은 위치 비교, 가장 많은 대응)"""
    a, b = src0.load(), srcN.load(); maps = []
    for d in range(4):
        cnt = defaultdict(Counter)
        for f in range(31):
            for y in range(FH):
                for x in range(FW):
                    p, q = a[f * FW + x, d * FH + y], b[f * FW + x, d * FH + y]
                    if p[3] > 128: cnt[p][q] += 1
        maps.append({p: c.most_common(1)[0][0] for p, c in cnt.items()})
    return maps

def main():
    src0 = Image.open(os.path.join(R, 'assets/sprites/player/hero0.png')).convert('RGBA')
    sheet = Image.new('RGBA', (FW * N * 3, FH * 4), (0, 0, 0, 0))
    for d, name in enumerate(DIRS):
        for si, (col, st, lp, amp, arms) in enumerate(((0, 2, 2, 1, True), (0, 3, 2, 2, True), (26, 2, 2, 1, False))):
            fr = src0.crop((col * FW, d * FH, col * FW + FW, d * FH + FH)); px = fr.load()
            for k in range(N):
                sheet.alpha_composite(frame(px, name, k, col, st, lp, amp, arms), ((si * N + k) * FW, d * FH))
    sheet.save(os.path.join(R, 'assets/sprites/player/hero0_walk.png'))
    for n in (1, 2):
        srcN = Image.open(os.path.join(R, f'assets/sprites/player/hero{n}.png')).convert('RGBA')
        maps = colormap(src0, srcN)
        out = sheet.copy(); op = out.load()
        for d in range(4):
            for y in range(d * FH, d * FH + FH):
                for x in range(out.width):
                    p = op[x, y]
                    if p[3] > 128: op[x, y] = maps[d].get(p, p)
        out.save(os.path.join(R, f'assets/sprites/player/hero{n}_walk.png'))
    print('ok')

if __name__ == '__main__':
    main()

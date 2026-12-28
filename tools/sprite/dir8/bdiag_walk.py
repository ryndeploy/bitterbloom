# 뒤 대각선 걷기 8칸 만들기: 게임 시트의 뒤 대각선 정지 그림(assets/sprites/<폴더>/<이름>_bdiag.png 왼쪽 칸)에서
# 다리·팔만 움직인다 (머리·몸통·색은 원화 그대로)
#   python bdiag_walk.py staff_navy            → 임시 폴더에 확대 미리보기만 (게임 파일은 그대로)
#   python bdiag_walk.py staff_navy --apply    → assets/sprites/<폴더>/<이름>_bdwalk.png (384×72, 뒤 왼쪽 8칸)
# 뒤 오른쪽은 게임에서 좌우 반전해 쓴다.
#
# 방법
# - 허리(hip) 아래를 다리 둘로 나눈다(split 열 왼쪽 = 앞쪽 다리 A, 오른쪽 = 뒤쪽 다리 B).
# - 칸마다 발 위치를 걷는 방향(화면 ↖)으로 앞뒤로 옮기고, 앞으로 나오는 발은 살짝 든다.
# - 허리에서 발까지 위치를 점점 옮겨(기울여) 다리가 끊기지 않게 한다. 칸을 거꾸로 따라가 읽어서 빈 칸이 생기지 않는다.
# - 두 발이 엇갈리는 칸(2·6번)에서 몸 전체를 1px 올린다.
import os, sys, math
from PIL import Image

import tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
FW, FH = 48, 72

# 캐릭터별: 정지 그림, 허리 줄, 다리 나누는 열, 게임 시트 폴더,
#   팔(arms): (화면 왼쪽 L/오른쪽 R, 어깨 줄, 손끝 줄, 열 범위 x0~x1) — 몸통과 외곽선 한 줄로 나뉜 팔 영역
STAFF_ARMS = [('L', 35, 51, 0, 20), ('R', 35, 47, 32, 47)]
# 은발: 줄마다 팔과 몸통(옷자락)을 나누는 외곽선 열 = 팔 안쪽 끝 (왼팔은 그 열까지, 오른팔은 그 열부터)
HERO_L = {36: 18, 37: 19, 38: 19, 39: 18, 40: 18, 41: 18, 42: 17, 43: 17, 44: 18, 45: 17, 46: 17, 47: 17, 48: 17, 49: 17, 50: 16, 51: 16}
HERO_R = {34: 30, 35: 30, 36: 30, 37: 29, 38: 30, 39: 33, 40: 29, 41: 31, 42: 31, 43: 33, 44: 30, 45: 30, 46: 31, 47: 31, 48: 30}
HERO_ARMS = [('L', 36, 51, 0, 18, HERO_L), ('R', 34, 48, 29, 47, HERO_R)]
CHARS = {
    'hero0':       dict(hip=53, split=24, dest='player', arms=HERO_ARMS, armmask='rows', also=['hero1', 'hero2']),   # 어두운 옷 안 주름선이 많아 팔 경계를 줄마다 직접   # 세 앞치마 모두 뒤 대각선 그림이 같음
    'staff_navy':  dict(hip=51, split=27, dest='staff', arms=STAFF_ARMS),
    'staff_brown': dict(hip=51, split=27, dest='staff', arms=STAFF_ARMS),
}
STRIDE, LIFT = 2.0, 1.5                  # 발이 앞뒤로 움직이는 거리(px) · 드는 높이
ARM = 2.0                                # 손이 앞뒤로 흔들리는 거리(px): 같은 쪽 다리와 반대로
ARM_SIDE = {'L': 1.0, 'R': 0.5}         # 화면 오른쪽 팔은 몸 너머라 덜 흔들림 (많이 흔들면 소매와 손이 끊겨 보임)
DIR = (-2 / math.sqrt(5), -1 / math.sqrt(5))   # 화면에서 뒤 왼쪽(↖)으로 걷는 방향
BOB = [0, 1, 1, 0, 0, 1, 1, 0]           # 몸 올림(px): 두 발이 엇갈리는 칸 주변


def frames(still, hip, split, arms=(), armmask='outline', lift=LIFT):
    src = still.load()
    # 팔 영역: 줄마다 바깥쪽부터 바깥 외곽선 → 팔 안쪽 → 안쪽 외곽선 1칸까지 (그 너머의 앞치마·몸통은 팔이 아님)
    dk = lambda c: c[3] and 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2] <= 40
    mask = set(); amask = [set() for _ in arms]
    for ai, (side, y0, y1, x0, x1, *_) in enumerate(arms if armmask == 'outline' else ()):
        for y in range(y0, y1 + 1):
            xs = range(x0, x1 + 1) if side == 'L' else range(x1, x0 - 1, -1)
            state = 0   # 0 빈칸 1 바깥 외곽선 2 안쪽
            for x in xs:
                c = src[x, y]
                if not c[3]:
                    if state: break
                    continue
                if state == 0: state = 1
                if dk(c):
                    if state == 2: amask[ai].add((x, y)); break
                else: state = 2
                amask[ai].add((x, y))
    if armmask == 'rows':   # 줄마다 정한 경계까지 칠해진 칸 전부 (옷 안쪽 주름선을 외곽선으로 잘못 읽지 않게)
        for ai, (side, y0, y1, x0, x1, b) in enumerate(arms):
            for y in range(y0, y1 + 1):
                xs = range(x0, b[y] + 1) if side == 'L' else range(b[y], x1 + 1)
                amask[ai] |= {(x, y) for x in xs if src[x, y][3]}
    mask = set().union(*amask)
    inarm = lambda x, y: (x, y) in mask
    dark = min((src[x, y] for x in range(FW) for y in range(FH) if src[x, y][3]), key=lambda c: sum(c[:3]))
    feet = {}
    for leg in 'AB':
        ys = [y for y in range(hip, FH) for x in range(FW) if (x < split) == (leg == 'A') and src[x, y][3]]
        feet[leg] = max(ys)
    out = []
    for f in range(8):
        p = 2 * math.pi * f / 8
        im = Image.new('RGBA', (FW, FH), (0, 0, 0, 0)); dst = im.load()
        bob = BOB[f]
        # 발 위치(px): A 는 cos, B 는 반대. 앞으로 나오는 중인 발만 든다
        foot = {}
        for leg, sgn in (('A', 1), ('B', -1)):
            s = STRIDE * sgn * math.cos(p)
            swing = max(0.0, -sgn * math.sin(p))
            # 발바닥은 원래 땅 줄(FOOT 67)보다 아래로 내려가지 않게
            foot[leg] = (DIR[0] * s, min(DIR[1] * s - lift * swing, 67 - feet[leg]))
        # 먼 다리(B) 먼저, 가까운 다리(A)를 위에 그린다
        # 허리는 몸과 함께 bob 만큼 올라가고(-bob), 발은 foot 위치로: 그 사이는 줄마다 비율대로
        for leg in 'BA':
            fx, fy = foot[leg]
            top, bot = hip - bob, feet[leg] + fy
            for y in range(hip - 3, FH):
                t = min(1.0, max(0.0, (y - top) / max(1, bot - top)))
                ox, oy = round(fx * t), round(-bob * (1 - t) + fy * t)
                sy = y - oy
                if not (hip <= sy < FH): continue
                for x in range(FW):
                    sx = x - ox
                    if not (0 <= sx < FW) or (sx < split) != (leg == 'A'): continue
                    c = src[sx, sy]
                    if c[3]: dst[x, y] = c
        # 허리 위 몸통은 통째로 bob 만큼 올린다 (팔은 따로)
        for y in range(hip):
            for x in range(FW):
                c = src[x, y]
                if c[3] and 0 <= y - bob and not inarm(x, y): dst[x, y - bob] = c
        # 팔: 어깨는 몸과 함께(bob), 손끝은 걷는 방향으로 앞뒤로 흔든다. 화면 왼쪽 팔은 왼쪽 다리(A)와 반대
        moved = []
        for side, y0, y1, x0, x1, *_ in arms:
            s = ARM * ARM_SIDE[side] * (-1 if side == 'L' else 1) * math.cos(p)
            hx, hy = DIR[0] * s, DIR[1] * s
            for y in range(y0 - 3, y1 + 4):
                t = min(1.0, max(0.0, (y - y0) / max(1, y1 - y0)))
                ox, oy = round(hx * t), round(hy * t) - bob
                sy = y - oy
                for x in range(FW):
                    sx = x - ox
                    if not (0 <= sx < FW and 0 <= sy < FH) or not (y0 <= sy <= y1 and x0 <= sx <= x1) or (sx, sy) not in mask: continue
                    c = src[sx, sy]
                    if c[3] and 0 <= y < FH: dst[x, y] = c; moved.append((x, y))
        # 팔이 비켜난 자리 (몸통·옷자락이 팔에 가려 있던 곳)
        #  몸통 윤곽은 팔 바로 아래 줄의 몸통 가장자리(edge)가 위로 곧게 이어진다고 보고,
        #  edge 칸은 외곽선, 그보다 몸통 쪽은 옷 색으로 메우고, 바깥쪽은 비워 둔다(팔 사이로 배경이 보임)
        mv = set(moved)
        isdark = lambda c: 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2] <= 40
        def cloth(x, y):   # 원래 그림에서 그 자리 주변(팔 아닌 몸통)의 가장 흔한 옷 색 (끈·외곽선 한두 칸에 끌려가지 않게)
            cnt = {}
            for yy_ in range(y - 3, y + 4):
                for xx in range(x - 4, x + 5):
                    if 0 <= xx < FW and 0 <= yy_ < FH and (xx, yy_) not in mask:
                        c = src[xx, yy_]
                        if c[3] and not isdark(c): cnt[c] = cnt.get(c, 0) + 1
            return max(cnt, key=cnt.get) if cnt else dark
        isdark = lambda c: 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2] <= 40
        for ai, (side, y0, y1, x0, x1, *_) in enumerate(arms):
            step = 1 if side == 'L' else -1          # 몸통 쪽 방향
            below = [x for x in range(FW) if src[x, y1 + 1][3]]
            edge = min(below) if side == 'L' else max(below)
            for y in range(y0, y1 + 1):
                yy = y - bob
                if not 0 <= yy < FH: continue
                for x in sorted({mx for mx, my in amask[ai] if my == y}, key=lambda v: -v * step):   # 몸통 쪽부터
                    if dst[x, yy][3]: continue
                    ox_ = x - step                     # 바깥쪽에 아직 칠해진 칸(팔)이 있으면 몸 안쪽에 갇힌 빈칸
                    while 0 <= ox_ < FW and not dst[ox_, yy][3]: ox_ -= step
                    enclosed = 0 <= ox_ < FW
                    d = (x - edge) * step
                    if d < 0 and not enclosed: continue          # 몸 바깥: 비워 둠
                    if d == 0 and not enclosed:                  # 몸 윤곽 칸: 옆이 이미 외곽선이면 비우고, 아니면 외곽선
                        if not isdark(dst[x + step, yy]) if dst[x + step, yy][3] else False: dst[x, yy] = dark
                        continue
                    dst[x, yy] = cloth(x, y)
        out.append(im)
    return out


# ---- 노인(지팡이)·여성(긴 치마·가방): 따로 움직이는 부분을 층으로 떼어 낸다 ----
# 줄마다 떼어 낼 열 범위(왼쪽 끝, 오른쪽 끝). 오른쪽 끝 = 몸통과 나누는 외곽선
ELDER_ARM = {37: (17, 20), 38: (16, 21), 39: (15, 22), 40: (15, 22), 41: (15, 22), 42: (14, 22), 43: (13, 21), 44: (10, 21),
             45: (9, 20), 46: (9, 19), 47: (9, 18), 48: (9, 18), 49: (9, 16), 50: (9, 16), 51: (10, 15),
             **{y: (11, 14) for y in range(52, 66)}}      # 52줄부터 지팡이
WOMAN_BAG = {36: (12, 19), 37: (11, 18), 38: (11, 18), 39: (11, 18), 40: (11, 18), 41: (11, 18), 42: (12, 18), 43: (12, 18),
             44: (11, 18), 45: (11, 19), 46: (10, 19), 47: (10, 19), 48: (10, 19), 49: (10, 19), 50: (10, 19), 51: (11, 19),
             52: (12, 19), 53: (13, 18), 54: (14, 17)}
blank = lambda: Image.new('RGBA', (FW, FH), (0, 0, 0, 0))
lum = lambda c: 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]


def cut(still, rows, fill=None):
    """rows 를 떼어 낸 층과 나머지 바탕. 떼어 낸 자리의 몸통 쪽 1칸은 옆 옷 색으로 메운다.
    그 옆이 이미 몸통 외곽선이면 비워 둔다 (메우면 외곽선 밖으로 옷이 튀어나옴). fill = {줄: 색} 은 직접 지정"""
    part, base = blank(), still.copy()
    s, p, b = still.load(), part.load(), base.load()
    for y, (x0, x1) in rows.items():
        for x in range(x0, x1 + 1):
            p[x, y] = s[x, y]; b[x, y] = (0, 0, 0, 0)
        c = s[x1 + 1, y]
        if fill and y in fill: b[x1, y] = fill[y]
        elif c[3] and lum(c) > 40: b[x1, y] = c
    return part, base


def swing_part(im, part, y0, y1, dx, dy, bob):
    """part 를 im 위에: y0 줄은 몸과 함께(bob), y1 줄부터는 통째로 (dx, dy) 만큼. 그 사이는 비율대로 기울인다"""
    s, d = part.load(), im.load()
    for y in range(FH):
        t = min(1.0, max(0.0, (y + bob - y0) / (y1 - y0)))
        ox, oy = round(dx * t), round(-bob * (1 - t) + dy * t)
        if not 0 <= y - oy < FH: continue
        for x in range(FW):
            if 0 <= x - ox < FW and s[x - ox, y - oy][3]: d[x, y] = s[x - ox, y - oy]


def elder_frames(still):
    arm, base = cut(still, ELDER_ARM)
    out = frames(base, 50, 28, [('R', 38, 48, 33, 47)], lift=1.2)
    for f, im in enumerate(out):
        p = 2 * math.pi * f / 8
        # 지팡이 든 팔: 왼쪽 다리와 반대로 1px. 정지 그림보다 1px 앞에 짚어 앞으로 나온 왼발과 겹치지 않게. 앞으로 옮기는 칸에서만 들고, 나머지는 땅을 짚은 채
        swing_part(im, arm, 37, 46, 0.55 * math.cos(p) - 1.1, -1 if math.sin(p) > 0.3 else 0, BOB[f])
    return out


def woman_frames(still):
    src = still.load()
    bag, top = cut(still, WOMAN_BAG, {46: src[20, 48]})
    # 신발(62~67줄)을 왼쪽·오른쪽 층으로 떼어 치마 뒤에 깐다. 밑단의 검은 줄은 치마에 남긴다
    t = top.load(); shoes = {'A': blank(), 'B': blank()}
    for y in range(62, 68):
        for x in range(FW):
            c = t[x, y]
            hem = y <= 64 and y - 46 <= x <= 155 - 2 * y and c[0] <= c[2] + 20
            if c[3] and not hem:
                shoes['A' if x < 27 else 'B'].load()[x, y] = c; t[x, y] = (0, 0, 0, 0)
    for q in shoes.values():      # 치마에 가려진 신발 윗줄 1칸 (뒤로 뺄 때 틈이 생기지 않게)
        g = q.load()
        for x in range(FW):
            ys = [y for y in range(FH) if g[x, y][3]]
            if ys and t[x, ys[0] - 1][3] and t[x, ys[0] - 2][3]: g[x, ys[0] - 1] = g[x, min(ys[0] + 1, ys[-1])]
    out = []
    for f in range(8):
        p = 2 * math.pi * f / 8; im = blank()
        for leg, sgn, stride in (('B', -1, 1.1), ('A', 1, 2.0)):   # 오른발은 치마 밖으로 길게 드러나지 않게 덜 움직임
            s = stride * sgn * math.cos(p); bottom = shoes[leg].getbbox()[3] - 1
            dx, dy = round(DIR[0] * s), round(min(DIR[1] * s - 1.2 * max(0.0, -sgn * math.sin(p)), 67 - bottom))
            moved = blank(); moved.paste(shoes[leg], (dx, dy)); im.alpha_composite(moved)
        body = blank(); swing_part(body, top, 52, 62, -0.8 * math.cos(p - 0.6), 0, BOB[f])   # 치마 밑단: 앞발 쪽으로 최대 1px, 조금 늦게
        im.alpha_composite(body)
        swing_part(im, bag, 38, 47, 0.9 * math.cos(p), -BOB[f], BOB[f])
        out.append(im)
    return out


# 배달꾼: 몸통 외곽선은 그대로 두고 팔(걷은 소매 아래 팔뚝·손)만 층으로 떼어 흔든다. 줄 → (바깥 열, 몸통과 나누는 외곽선 열)
COURIER_L = {46: (11, 19), 47: (12, 19), 48: (12, 18), 49: (12, 17), 50: (12, 17), 51: (12, 17), 52: (13, 17), 53: (14, 17), 54: (15, 17)}
COURIER_R = {y: (35, 32) for y in range(46, 51)}; COURIER_R[51] = (34, 32)

# 대장장이: 걷은 소매 아래 팔뚝·손
SMITH_L = {46: (7, 15), 47: (7, 14), 48: (6, 13), 49: (6, 13), 50: (7, 13), 51: (8, 13), 52: (9, 12)}
SMITH_R = {42: (40, 32), 43: (40, 32), 44: (39, 33), 45: (39, 33), 46: (39, 34), 47: (39, 34), 48: (39, 34), 49: (39, 35), 50: (38, 35)}


# 야간 경비병: 긴소매라 팔꿈치 아래 소매와 손을 함께 흔든다
GUARD_L = {**{y: (12, 19) for y in range(42, 47)}, 47: (13, 18), 48: (13, 17), 49: (13, 17), 50: (13, 17), 51: (14, 17), 52: (15, 16)}
GUARD_R = {42: (38, 33), 43: (38, 33), 44: (38, 33), 45: (38, 34), 46: (37, 34), 47: (37, 34), 48: (37, 34), 49: (36, 35)}


def courier_frames(still, L=COURIER_L, R=COURIER_R, hip=55, split=26, out_max=2):    # out_max: 왼손이 몸 바깥으로 나가는 최대 거리
    s = still.load(); E = (24, 18, 30, 255); base = still.copy(); b = base.load()
    for rows in (L, R):
        for y, (o, c) in rows.items():
            for x in range(min(o, c), max(o, c) + 1): b[x, y] = E if x == c else (0, 0, 0, 0)
    ok = set(lone(s)); out = []
    for f, im in enumerate(frames(base, hip, split)):
        d = im.load(); a = math.cos(2 * math.pi * f / 8)
        # 왼팔은 왼다리와 반대로 2px(팔뚝 위쪽 두 줄은 절반), 몸 너머 오른손은 1px
        for rows, far, side in ((L, max(-out_max, round(1.5 * a)), 1), (R, -round(a), -1)):
            for y, (o, c) in rows.items():
                dx = int(far / 2) if side == 1 and y < 48 and abs(far) > 1 else far
                away = dx * side == -1                       # 1px 떨어질 때: 외곽선이 두 겹이 되지 않게 팔을 한 칸 넓힌다
                for x in range(min(o, c), max(o, c) + 1):
                    if s[x, y][3] and not (away and x == c): d[x + dx, y - BOB[f]] = E if x == c else s[x, y]
                if away: d[c - side, y - BOB[f]] = s[c - side, y]
        for _ in range(3):                                   # 다리를 기울이며 혼자 남은 점은 지우고, 드러난 안쪽 색은 외곽선으로
            for q in lone(d):
                if q not in ok and (q[0], q[1] + BOB[f]) not in ok: d[q] = (0, 0, 0, 0)
        for y in range(40, FH):
            for x in range(1, FW - 1):
                if d[x, y][3] and sum(d[x, y][:3]) > 120 and any(not (y + j < FH and d[x + i, y + j][3]) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))): d[x, y] = E
        out.append(im)
    return out


def lone(p):
    at = lambda x, y: 0 <= x < FW and 0 <= y < FH and p[x, y][3] > 0
    return [(x, y) for y in range(FH) for x in range(FW) if at(x, y) and at(x + 1, y) + at(x - 1, y) + at(x, y + 1) + at(x, y - 1) <= 1]


CHARS['cust_courier'] = dict(dest='customer', make=courier_frames)
CHARS['cust_smith'] = dict(dest='customer', make=lambda s: courier_frames(s, SMITH_L, SMITH_R, 53, 24, 1))
CHARS['cust_guard'] = dict(dest='customer', make=lambda s: courier_frames(s, GUARD_L, GUARD_R, 55, 26, 1))
CHARS['npc_elder'] = dict(dest='npc', make=elder_frames)
CHARS['npc_woman'] = dict(dest='npc', make=woman_frames)


def main():
    name = sys.argv[1]; cfg = CHARS[name]
    sheet = os.path.join(ROOT, 'assets', 'sprites', cfg['dest'], f'{name}_bdiag.png')
    still = Image.open(sheet).convert('RGBA').crop((0, 0, FW, FH))   # 뒤 왼쪽 칸
    if 'make' in cfg: fr = cfg['make'](still)
    else: fr = frames(still, cfg['hip'], cfg['split'], cfg.get('arms', ()), cfg.get('armmask', 'outline'))
    strip = Image.new('RGBA', (FW * 8, FH), (0, 0, 0, 0))
    for i, im in enumerate(fr): strip.alpha_composite(im, (i * FW, 0))
    S = 4
    pv = Image.new('RGBA', strip.size, (60, 60, 70, 255)); pv.alpha_composite(strip)
    pvp = os.path.join(tempfile.gettempdir(), f'{name}_bdwalk_preview.png')
    pv.resize((pv.width * S, pv.height * S), Image.NEAREST).save(pvp); print('preview', pvp)
    if '--apply' in sys.argv:
        dest = os.path.join(ROOT, 'assets', 'sprites', cfg['dest'], f'{name}_bdwalk.png')
        strip.save(dest); print('applied', dest)
        for other in cfg.get('also', []):
            d2 = os.path.join(ROOT, 'assets', 'sprites', cfg['dest'], f'{other}_bdwalk.png'); strip.save(d2); print('applied', d2)
    print('saved', name, 'feet bottom rows', [im.getbbox()[3] - 1 for im in fr])


if __name__ == '__main__':
    main()

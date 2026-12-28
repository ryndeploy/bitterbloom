# 뒤 대각선 앉기 (_bdsit.png, 48×72 뒤 왼쪽 한 칸 · 뒤 오른쪽은 게임에서 좌우 반전)
# 확정된 뒤 대각선 서기 그림(_bdiag)의 윗몸을 내려 앉히고, 허벅지는 식탁 쪽(왼쪽 위)으로 뻗고, 종아리·신발은 서 있는 그림에서 그대로 옮긴다
# 의자 등받이는 게임에서 앉은 사람 위에 겹친다 (furniture.js chair backOnly · world.js)
#   python tools/sprite/dir8/back_sit.py            → 게임 파일 일곱 장
#   python tools/sprite/dir8/back_sit.py <출력폴더>  → 게임 파일은 두고 미리 보기만
import sys, os
from PIL import Image
W, H = 48, 72
# 다리 비율: 서 있을 때 허리~발끝이 17줄이므로 무릎 위~신발 바닥은 14~16줄. 의자 높이에 맞추려고 늘이지 않는다 (모든 인물 같게)
FWD = (-6, -3)          # 게임에서 의자 앞쪽으로 옮겨 그리는 거리 (actors.js SIT_FWD.upleft 와 같아야 한다)
HIP_CUT = (-2, -3, -4, -6, -7, -8)      # 허리 한 줄 위부터 줄마다 엉덩이가 끝나는 곳 (엉덩이 오른쪽 끝 기준)
DX, DY = -4, 1          # 윗몸을 옮기는 거리 (의자 앞쪽으로 조금)
# cut: 이 줄까지 윗몸 · keep: cut 아래에서도 남길 손 · drop: 뺄 곳(지팡이) — 원래 좌표 (x0,y0,x1,y1)
# hand: 뺄 손 — 팔을 앞(식탁 쪽)으로 뻗어 등 뒤에서는 소매까지만 보인다. 자른 곳은 외곽선으로 닫는다
# long: 종아리에서 되풀이할 줄(원래 좌표)
# hip: 엉덩이 x 범위(원래 좌표) · shin: 종아리·신발 조각들(원래 좌표) · to: 조각을 옮기는 거리
# skirt: 무릎에서 내려오는 치마 (왼쪽 x, 오른쪽 x, 아래 y)
# knee: 무릎 왼쪽 끝 x, 위 y · thick: 허벅지 두께 · c: 옷 색 밝은·중간·어두운 · e: 외곽선
HERO = dict(cut=50, hip=(16, 31), keep=[], hand=[(10, 46, 16, 53), (31, 43, 37, 49)], long=59, shin=[(13, 56, 22, 67)], to=(-11, -4), knee=(4, 47), thick=8,
            c=((70, 69, 84), (59, 56, 68), (31, 29, 39)), e=(8, 9, 10))
CFG = {
    'customer/cust_courier': dict(cut=50, hip=(17, 32), keep=[], hand=[(10, 49, 17, 55), (32, 46, 37, 52)], long=58, shin=[(14, 55, 24, 67)], to=(-13, -4), knee=(4, 47), thick=8,
                                  c=((60, 100, 106), (42, 78, 85), (30, 61, 67)), e=(24, 18, 30)),
    'customer/cust_smith': dict(cut=50, hip=(15, 33), keep=[], hand=[(5, 46, 13, 54), (33, 42, 41, 52)], long=58, shin=[(9, 56, 22, 67)], to=(-8, -4), knee=(4, 47), thick=8,
                                c=((57, 56, 63), (44, 44, 50), (36, 36, 43)), e=(24, 18, 30)),
    'customer/cust_guard': dict(cut=51, hip=(16, 33), keep=[], hand=[(11, 47, 17, 52), (35, 46, 40, 48), (34, 49, 40, 49)], flat=True, long=58, shin=[(13, 57, 25, 67)], to=(-11, -4), knee=(4, 47), thick=8,
                                c=((80, 78, 86), (63, 61, 69), (47, 45, 53)), e=(24, 18, 30)),
    'npc/npc_woman': dict(cut=51, hip=(16, 34), keep=[(10, 44, 19, 54)], shin=[(15, 63, 24, 67)], to=(-13, -6), long=62, skirt=(3, 11, 58), knee=(3, 48), thick=8,
                          c=((87, 92, 114), (68, 72, 89), (51, 55, 69)), e=(37, 36, 42)),
    'npc/npc_elder': dict(cut=50, hip=(18, 32), keep=[], drop=[(9, 50, 16, 66)], long=58, shin=[(16, 56, 26, 67)], to=(-14, -4), knee=(5, 47), thick=8,
                          c=((123, 96, 79), (94, 81, 75), (63, 57, 52)), e=(16, 16, 25)),
    # 상인: 뒤 대각선 원화가 없어 똑바른 뒷모습(up)을 turn() 으로 돌려 쓴다. dx·dy: 윗몸을 옮기는 거리(기본 DX·DY)
    'npc/npc_merchant': dict(up=True, dx=0, dy=1, cut=53, hip=(9, 30), keep=[(32, 44, 44, 64)], hand=[(3, 44, 8, 52)], long=58, shin=[(9, 56, 17, 66)], to=(-7, -4), knee=(3, 48), thick=8,
                             c=((111, 81, 60), (90, 65, 48), (65, 50, 40)), e=(24, 18, 30)),
    'player/hero0': HERO, 'player/hero1': HERO, 'player/hero2': HERO,
}


def turn(im):
    # 상인의 똑바른 뒷모습 → 뒤 왼쪽: 두건 매듭을 오른쪽으로 옮기고, 왼쪽에 옆얼굴(귀·볼·수염)이 보이게 하고, 조끼 단추를 오른쪽으로
    p = im.load(); o = im.copy(); q = o.load()
    K = (24, 18, 30, 255); SK, SD = (222, 157, 97, 255), (165, 113, 69, 255); HR, HD = (46, 39, 32, 255), (18, 18, 20, 255)
    RD, RM = (152, 58, 39, 255), (90, 34, 26, 255); VG, VD = (94, 91, 56, 255), (72, 70, 44, 255)
    red = lambda c: c[3] and c[0] > 60 and c[0] > 1.9 * c[1]
    knot = {(x, y): p[x, y] for y in range(25, 36) for x in range(14, 28) if red(p[x, y]) or p[x, y][:3] == K[:3] and y >= 30}
    for y in range(29, 36):                                   # 매듭이 있던 곳을 조끼로
        for x in range(13, 29): q[x, y] = VD if x in (13, 28) or y == 29 else VG
    for y in range(20, 30):                                   # 두건 아랫단: 왼쪽은 높고 오른쪽으로 갈수록 낮다. 그 아래는 뒷머리
        for x in range(9, 32):
            if not p[x, y][3]: continue
            rim = 17 + (x - 9) * 0.42
            q[x, y] = RM if rim - 1 <= y < rim else RD if y < rim else HD if (x * 3 + y * 2) % 5 == 0 or y >= 28 else HR
    face = ["KRRRRRRR", "KSSKHRRR", "KSSSHHHR", "KSSSHSSH", "KSSDKSDK", "KSSDKSSK", "KSDHHKSK", "KHHHHHHH", "KHHHHHHH", ".KHHHHHH", "..KKHHHH"]
    pal = {'K': K, 'S': SK, 'D': SD, 'H': HR, 'R': RM}
    for j, row in enumerate(face):
        for i, ch in enumerate(row):
            if ch in pal: q[8 + i, 18 + j] = pal[ch]
            elif ch == '.': q[8 + i, 18 + j] = (0, 0, 0, 0)
    for y in range(14, 30):
        for x in range(5, 8): q[x, y] = (0, 0, 0, 0)
    for y in range(14, 30):                                   # 오른쪽 귀와 삐친 머리는 뒤로 돌아가 안 보인다
        end = 32 - (y >= 20) - (y >= 24) - (y >= 26) - (y >= 28)   # 뒤통수가 목으로 둥글게 좁아진다
        for x in range(end + 1, 38): q[x, y] = (0, 0, 0, 0)
        q[end, y] = K
    for (x, y), c in knot.items():                            # 매듭: 오른쪽으로 6칸
        if q[x + 6, y][3] and not (y < 30 and x + 6 >= 29): q[x + 6, y] = c
    for y in range(42, 46):                                   # 조끼 단추
        for x in range(17, 24): q[x, y] = VG
        for x in range(17, 24): q[x + 5, y] = p[x, y]
    return o


def chair(x, y):
    # 이 도트가 의자(좌판 옆면·왼쪽 다리)에 가려지는가. 의자가 다리보다 앞에 있으므로 겹친 종아리는 그리지 않는다
    # 좌판: u·v 0.18~0.82, 높이 12~19 / 왼쪽 다리: u 0.2~0.26, v 0.74~0.8, 높이 0~14 (furniture.js chair) — 앉은 높이 7 기준 좌표
    x -= -FWD[0]; y -= -FWD[1]
    return x >= 3 and 54 - (x - 3.5) / 2 <= y <= 63 + (x - 3.5) / 2 or 4 <= x <= 9 and y >= 60


def build(name):
    c = CFG[name]; DX = c.get('dx', globals()['DX']); DY = c.get('dy', globals()['DY']); EXT = c.get('ext', 0)
    s = (turn(Image.open(f'assets/sprites/{name}.png').convert('RGBA').crop((0, 3 * H, W, 4 * H))) if c.get('up') else Image.open(f'assets/sprites/{name}_bdiag.png').convert('RGBA').crop((0, 0, W, H))).load()
    hi, mid, lo = [k + (255,) for k in c['c']]; e = c['e'] + (255,)
    inside = lambda x, y, bs: any(a <= x <= u and b <= y <= v for a, b, u, v in bs)
    body = {(x + DX, y + DY): s[x, y] for y in range(H) for x in range(W)
            if s[x, y][3] and (y <= c['cut'] and not inside(x, y, c.get('drop', []) + c.get('hand', [])) or inside(x, y, c['keep']))}
    for y in range(H - 1):                 # 손을 뺀 소매 끝을 외곽선으로 닫는다
        for x in range(W):
            if s[x, y][3] and inside(x, y, c.get('hand', [])) and (x + DX, y + DY - 1) in body and body[x + DX, y + DY - 1] != e: body[x + DX, y + DY] = e
    long = c['long']; at = lambda y: y if y <= long else max(long, y - EXT)
    shin = {(x + c['to'][0], y + c['to'][1]): s[x, at(y)] for y in range(H + EXT) for x in range(W) if at(y) < H and s[x, at(y)][3] and inside(x, at(y), c['shin'])}
    # 허벅지: 무릎(왼쪽 위)에서 엉덩이(오른쪽 아래)로 2:1 기울기. 윗면은 밝게, 아래는 어둡게
    thigh = {}; kx, ky = c['knee']; hx0, hx1 = c['hip'][0] + DX, c['hip'][1] + DX; base = c['cut'] + DY
    for x in range(kx, hx0 + 5):
        d = (x - kx) // c.get('slope', 3); r = max(1 if c.get('flat') and x < kx + 3 else 0, 2 - (x - kx))      # flat: 무릎 위에 한 칸만 솟는 점이 없게
        for y in range(ky + d + r, min(ky + d + c['thick'], base + 4)):
            t = y - ky - d; thigh[x, y] = hi if t <= 2 else mid if t <= c['thick'] - 3 else lo
    if 'skirt' in c:                       # 치마: 무릎에서 신발 위까지 곧게 내려온다
        a, b, bot = c['skirt']
        for y in range(ky + 4, bot + 1):
            for x in range(a - (y > ky + 11), b + 1): thigh[x, y] = lo if x >= b - 1 or x == a + 4 and y > ky + 7 else mid if x >= b - 3 or x == a + 3 and y > ky + 7 else hi
    # 엉덩이: 의자에 닿는 낮은 두 줄 (오른쪽 끝은 등받이가 가린다)
    hip = {}
    for i, inset in enumerate((0, 1, 2)):
        for x in range(hx0 + 2, hx1 - inset): hip[x, base + 1 + i] = mid if i == 0 and x < hx1 - 4 else lo
    full = {}
    for part in (shin, hip, thigh, body): full.update(part)
    o = Image.new('RGBA', (W, H)); p = o.load()
    for (x, y) in {**hip, **thigh}:        # 새로 그린 곳만 외곽선을 두른다
        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + a, y + b) not in full and 0 <= x + a < W: p[x + a, y + b] = e
    for y in range(c['knee'][1] + c['thick'] - 1, H):      # 허벅지 아래(종아리·신발)만: 의자와 겹친 도트를 지운다
        for x in range(c['knee'][0] + 12):
            if p[x, y][3] and (x, y) not in body and chair(x, y): p[x, y] = (0, 0, 0, 0); full.pop((x, y), None)
    for k, v in full.items():
        if 0 <= k[0] < W and k[1] < H: p[k] = v
    # 엉덩이 뒤쪽 아래 모서리는 없앤다 (사용자가 직접 칠해 표시한 선): 밑선이 뒤로 갈수록 비스듬히 올라간다
    kept = lambda x, y: inside(x - DX, y - DY, c['keep']) and s[x - DX, y - DY][3]
    prev = hx1 + 1
    for i, off in enumerate(HIP_CUT):
        y = base - 1 + i; lim = hx1 + off
        for x in range(lim + 1, hx1 + 3):
            if not kept(x, y): p[x, y] = (0, 0, 0, 0)
        for x in range(lim + 1, prev):     # 윗줄과 이어지는 외곽선
            if not kept(x, y - 1): p[x, y - 1] = e
        if not kept(lim, y): p[lim, y] = e
        prev = lim + 1
    return o


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites'
    for n in CFG: build(n).save(os.path.join(out, (n if out == 'assets/sprites' else os.path.basename(n)) + '_bdsit.png'))
    print('ok')

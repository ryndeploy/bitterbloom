# 뒤 대각선 앉기 (_bdsit.png, 48×72 뒤 왼쪽 한 칸 · 뒤 오른쪽은 게임에서 좌우 반전)
# 확정된 뒤 대각선 서기 그림(_bdiag)의 윗몸을 내려 앉히고, 허벅지는 식탁 쪽(왼쪽 위)으로 뻗고, 종아리·신발은 서 있는 그림에서 그대로 옮긴다
# 의자 등받이는 게임에서 앉은 사람 위에 겹친다 (furniture.js chair backOnly · world.js)
#   python tools/sprite/dir8/back_sit.py            → 게임 파일 여섯 장
#   python tools/sprite/dir8/back_sit.py <출력폴더>  → 게임 파일은 두고 미리 보기만
import sys, os
from PIL import Image
W, H = 48, 72
DX, DY = -2, 2          # 윗몸을 옮기는 거리 (의자 앞쪽으로 조금)
# cut: 이 줄까지 윗몸 · keep: cut 아래에서도 남길 손 · drop: 뺄 곳(지팡이) — 원래 좌표 (x0,y0,x1,y1)
# hip: 엉덩이 x 범위(원래 좌표) · shin: 종아리·신발 조각들(원래 좌표) · to: 조각을 옮기는 거리
# skirt: 무릎에서 내려오는 치마 (왼쪽 x, 오른쪽 x, 아래 y)
# knee: 무릎 왼쪽 끝 x, 위 y · thick: 허벅지 두께 · c: 옷 색 밝은·중간·어두운 · e: 외곽선
HERO = dict(cut=50, hip=(16, 31), keep=[(11, 46, 15, 52)], shin=[(13, 56, 22, 67)], to=(-12, -2), knee=(3, 46), thick=8,
            c=((70, 69, 84), (59, 56, 68), (31, 29, 39)), e=(8, 9, 10))
CFG = {
    'customer/cust_courier': dict(cut=50, hip=(17, 32), keep=[(12, 48, 17, 55)], shin=[(14, 55, 24, 67)], to=(-13, -2), knee=(4, 46), thick=8,
                                  c=((60, 100, 106), (42, 78, 85), (30, 61, 67)), e=(24, 18, 30)),
    'npc/npc_woman': dict(cut=51, hip=(16, 34), keep=[(10, 44, 19, 54)], shin=[(15, 63, 24, 67)], to=(-14, -2), skirt=(2, 11, 61), knee=(2, 46), thick=9,
                          c=((87, 92, 114), (68, 72, 89), (51, 55, 69)), e=(37, 36, 42)),
    'npc/npc_elder': dict(cut=50, hip=(18, 32), keep=[], drop=[(9, 50, 16, 66)], shin=[(16, 56, 26, 67)], to=(-14, -2), knee=(5, 46), thick=8,
                          c=((123, 96, 79), (94, 81, 75), (63, 57, 52)), e=(16, 16, 25)),
    'player/hero0': HERO, 'player/hero1': HERO, 'player/hero2': HERO,
}


def build(name):
    c = CFG[name]; s = Image.open(f'assets/sprites/{name}_bdiag.png').convert('RGBA').crop((0, 0, W, H)).load()
    hi, mid, lo = [k + (255,) for k in c['c']]; e = c['e'] + (255,)
    inside = lambda x, y, bs: any(a <= x <= u and b <= y <= v for a, b, u, v in bs)
    body = {(x + DX, y + DY): s[x, y] for y in range(H) for x in range(W)
            if s[x, y][3] and (y <= c['cut'] and not inside(x, y, c.get('drop', [])) or inside(x, y, c['keep']))}
    shin = {(x + c['to'][0], y + c['to'][1]): s[x, y] for y in range(H) for x in range(W) if s[x, y][3] and inside(x, y, c['shin'])}
    # 허벅지: 무릎(왼쪽 위)에서 엉덩이(오른쪽 아래)로 2:1 기울기. 윗면은 밝게, 아래는 어둡게
    thigh = {}; kx, ky = c['knee']; hx0, hx1 = c['hip'][0] + DX, c['hip'][1] + DX; base = c['cut'] + DY
    for x in range(kx, hx0 + 5):
        d = (x - kx) // 2; r = max(0, 2 - (x - kx))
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
    for k, v in full.items():
        if 0 <= k[0] < W: p[k] = v
    return o


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites'
    for n in CFG: build(n).save(os.path.join(out, (n if out == 'assets/sprites' else os.path.basename(n)) + '_bdsit.png'))
    print('ok')

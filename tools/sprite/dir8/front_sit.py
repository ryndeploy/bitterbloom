# 앞 대각선 앉기 (_fsit.png, 96×72 앞 왼쪽: 가만히 · 숨쉬기 / 앞 오른쪽은 게임에서 좌우 반전)
# 의자 끝에 걸터앉아 무릎이 꺾이고 종아리가 의자 아래로 내려오는 그림. 게임에서 의자 앞쪽으로 옮겨 그린다 (actors.js SIT_FWD)
#   python tools/sprite/dir8/front_sit.py [출력폴더]   (폴더를 주면 미리 보기만)
import sys, os
from PIL import Image
W, H, EXT = 48, 72, 0      # EXT: 종아리를 늘이는 줄 수. 늘이면 다리가 기괴하게 길어 보여서 0
# 1) 이미 무릎을 굽힌 앉기 그림(29번 칸)이 있는 캐릭터: 종아리만 EXT 줄 늘인다. legs: (x0, x1, 되풀이할 줄)
LONG = {
    'customer/cust_courier': [(6, 18, 56), (19, 30, 57)],
    'customer/cust_smith': [(6, 18, 56), (19, 34, 57)],
    'customer/cust_guard': [(5, 17, 56), (19, 31, 58)],
    'npc/npc_woman': [(6, 27, 59)],
    'player/hero0': [(2, 13, 55), (14, 23, 58)], 'player/hero1': [(2, 13, 55), (14, 23, 58)], 'player/hero2': [(2, 13, 55), (14, 23, 58)],
}
# 2) 선 그림뿐인 캐릭터: 윗몸을 3칸 내리고 허벅지를 새로 그리고, 종아리·신발은 선 그림에서 옮긴다
#    cut: 윗몸 마지막 줄 · keep: 그 아래에서도 남길 것(손·지팡이·바구니) · 다리(먼 쪽 먼저): thigh (무릎 x0, x1, 위 y, 엉덩이 x, 두께), shin 조각, 옮기는 거리
BEND = {
    'npc/npc_elder': dict(cut=48, keep=[(8, 44, 15, 66), (32, 46, 38, 52)], c=((112, 105, 92), (94, 88, 78), (62, 58, 54)), e=(24, 18, 30), legs=[
        dict(thigh=(13, 19, 52, 26, 6), shin=(16, 57, 23, 64), to=(-3, 1)), dict(thigh=(20, 27, 54, 33, 6), shin=(25, 59, 33, 67), to=(-6, 0))]),
    'npc/npc_merchant': dict(cut=52, keep=[(2, 44, 15, 60), (34, 46, 46, 54)], c=((97, 71, 50), (84, 58, 41), (56, 40, 33)), e=(24, 18, 30), legs=[
        dict(thigh=(12, 20, 55, 28, 7), shin=(13, 60, 23, 66), to=(-2, 0)), dict(thigh=(22, 32, 56, 37, 7), shin=(27, 62, 38, 67), to=(-5, 1))]),
}
DROP = 3


def load(n, col): return Image.open(f'assets/sprites/{n}.png').convert('RGBA').crop((col * W, H, col * W + W, 2 * H))


def longer(n):
    s = load(n, 29); p = s.load(); o = s.copy(); q = o.load()
    for x0, x1, r in LONG[n]:
        for x in range(x0, x1 + 1):
            for y in range(r + 1, H): q[x, y] = p[x, r] if y <= r + EXT else p[x, y - EXT]
    return o


def bend(n):
    c = BEND[n]; s = load(n, 0).load(); hi, mid, lo = [k + (255,) for k in c['c']]; e = c['e'] + (255,)
    inside = lambda x, y, b: b[0] <= x <= b[2] and b[1] <= y <= b[3]
    o = Image.new('RGBA', (W, H)); p = o.load()
    def put(m, line):
        if line:
            for x, y in line:
                for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    k = (x + a, y + b)
                    if k not in m and 0 <= k[0] < W and k[1] < H: p[k] = e
        for k, v in m.items():
            if 0 <= k[0] < W and k[1] < H: p[k] = v
    for g in c['legs']:
        x0, x1, ty, hx, th = g['thigh']; (a, b, u, v), (dx, dy) = g['shin'], g['to']
        shin = {(x + dx, y + dy): s[x, y] for y in range(b, v + 1) for x in range(a, u + 1) if s[x, y][3]}
        new = {}
        for x in range(x0, hx + 1):                                  # 허벅지: 오른쪽 위 엉덩이 → 왼쪽 아래 무릎
            t = ty - (x - x0) // 5 + (x == x0)
            for y in range(t, t + th): new[x, y] = hi if y <= t + 1 else lo if y >= t + th - 1 or x >= hx - 1 else mid
        for y in range(ty + 2, b + dy):                              # 무릎 → 종아리
            for x in range(x0, x1 + 1): new[x, y] = hi if x <= x0 + 2 else lo if x >= x1 - 1 else mid
        put({**shin, **new}, new)
    up = {(x, y + DROP): s[x, y] for y in range(H - DROP) for x in range(W) if s[x, y][3] and (y <= c['cut'] or any(inside(x, y, b) for b in c['keep']))}
    put(up, None)
    return o


def breathe(im, row=45):
    o = Image.new('RGBA', (W, H)); o.paste(im.crop((0, 0, W, row)), (0, 1)); o.paste(im.crop((0, row + 1, W, H)), (0, row + 1)); return o


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites'
    for n in [*LONG, *BEND]:
        f = longer(n) if n in LONG else bend(n)
        o = Image.new('RGBA', (2 * W, H)); o.paste(f, (0, 0)); o.paste(breathe(f), (W, 0))
        o.save(os.path.join(out, (n if out == 'assets/sprites' else os.path.basename(n)) + '_fsit.png'))
    print('ok')

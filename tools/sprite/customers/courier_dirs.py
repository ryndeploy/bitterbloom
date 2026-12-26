# 배달꾼 나머지 방향: OpenAI 원본 5장 → 48×72. 앞 왼쪽 확정 그림(courier_left.png)과 머리 크기·키·색을 맞춘다
# 머리는 줄이지 않는다. 키는 바지의 비슷한 줄만 빼서, 작게 나온 뒷머리는 비슷한 줄·열을 늘려서 맞춘다 (흐림 없음)
# 사용(저장소 루트): python tools/sprite/customers/courier_dirs.py 방향   → customers/courier_{방향}.png
import sys
import numpy as np
from PIL import Image
sys.path.insert(0, 'tools/sprite/customers')
from to_sprite import cells, EDGE, FOOT

SRC = 'tools/sprite/customers/oai/cust_courier_'
# drop: (시작 줄, 끝 줄, 뺄 수) · grow: (시작 줄, 끝 줄, 늘릴 수) · cols: 좌우 대칭으로 늘릴 열 수
FIT = {'front': dict(drop=[(45, 64, 7)]), 'bdiag': dict(drop=[(46, 68, 12)]), 'back': dict(drop=[(44, 60, 3)], grow=[(4, 20, 3)], cols=2),
       'sit': dict(drop=[(48, 63, 6), (31, 45, 2)]), 'sitback': dict(grow=[(4, 20, 3)], cols=2)}

# 손질: 칸 → 색을 가져올 칸 (겹친 모자 솔기, 소매에 홀로 남은 진한 점, 신발 옆 갈색 칸)
TOUCH = {'front': {(31, 42): (32, 42)}, 'bdiag': {(24, 62): (23, 62), (13, 43): (13, 44), (25, 62): (26, 62), (16, 56): (15, 56), (17, 56): (17, 55), (17, 57): (17, 55)}}


def cost(a):
    # 줄 y 와 바로 윗줄의 차이
    d = np.minimum(np.abs(np.diff(a.astype(int), axis=0)).sum(2), 200).sum(1); return np.concatenate([[1e9], d]).astype(float)


def pick(a, lo, hi, n):
    # 비슷한 줄부터 고르되 한곳에 몰리지 않게. 뺄 줄이 많으면 간격을 좁힌다
    c = cost(a); gap = max(1, (hi - lo) // (n + 1)); out = []
    while len(out) < n:
        r = [(c[y], y) for y in range(lo, hi) if all(abs(y - q) >= gap for q in out)]
        if not r: gap -= 1; continue
        out.append(min(r)[1])
    return sorted(out)


def fit(a, drop=(), grow=(), cols=0):
    for lo, hi, n in sorted(drop, reverse=True): a = np.delete(a, pick(a, lo, hi, n), 0)
    for lo, hi, n in grow:
        for y in reversed(pick(a, lo, hi, n)): a = np.insert(a, y, a[y], 0)
    if cols:
        t = a.transpose(1, 0, 2); w = len(t); c = cost(t); c = [c[x] + c[w - x] for x in range(4, w // 2 - 1)]
        s = []
        for _, i in sorted((v, i) for i, v in enumerate(c)):
            if all(abs(i - q) >= 2 for q in s): s.append(i)
            if len(s) == cols // 2: break
        for x in sorted([i + 4 for i in s] + [w - i - 4 for i in s], reverse=True): t = np.insert(t, x, t[x - (x > w // 2)], 0)
        a = t.transpose(1, 0, 2)
    return a


def build(v):
    a = fit(cells(SRC + v + '.png', True), **FIT[v])
    pal = np.array(sorted({c[:3] for _, c in Image.open('tools/sprite/customers/courier_left.png').getcolors(999) if c[3]}))
    m = a[..., 3] > 0; px = a[m][:, :3]
    # 색감(빨강-파랑, 초록-파랑 차이)까지 비교: 밝기만 비슷한 셔츠 그늘이 살구색·주황색으로 바뀌지 않게
    k = lambda c: np.concatenate([c * [1.7, 2, 1.4], np.stack([c[:, 0] - c[:, 2], c[:, 1] - c[:, 2], c[:, 0] - c[:, 1]], 1) * 2.0], 1)
    a[m, :3] = pal[((k(px)[:, None] - k(pal)[None]) ** 2).sum(2).argmin(1)]
    im = Image.fromarray(a.astype('uint8'), 'RGBA'); o = Image.new('RGBA', (48, 72)); o.paste(im, (24 - im.width // 2, FOOT + 1 - im.height))
    p = o.load(); e = (*EDGE, 255)       # 배경과 바로 닿은 밝은 칸 바깥에 외곽선을 둘러 닫는다
    gap = {(x + i, y + j) for y in range(1, 68) for x in range(1, 47) if p[x, y][3] and sum(p[x, y][:3]) > 150
           for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)) if not p[x + i, y + j][3]}
    for q in gap: p[q] = e
    for q, s in TOUCH.get(v, {}).items(): p[q] = p[s]
    if v == 'back': o = match_front(o)
    if v == 'sitback':                       # 모자 오른쪽 가장자리를 왼쪽과 대칭으로 (서 있는 뒷모습과 같게)
        for y in range(24, 33):
            for x in range(35, 40): p[x, y] = p[47 - x, y]
    print(v, '크기', im.size, '외곽선 메움', len(gap)); return o



def match_front(o):
    # 뒷모습의 팔·다리·신발을 정면과 같은 칸에 둔다 (돌아설 때 몸이 바뀌어 보이지 않게). 등·뒷머리만 뒷모습 그림
    f = Image.open('tools/sprite/customers/courier_front.png').convert('RGBA').load(); b = o.load()
    e = (*EDGE, 255); r = Image.new('RGBA', (48, 72)); p = r.load()
    teal = lambda c: c[3] and c[2] > c[0] + 8
    skin = lambda c: c[3] and c[0] > 190 and c[0] - c[2] > 60
    for y in range(29, 68):
        for x in range(48):
            if y >= 46 or x <= 15 or x >= 31: p[x, y] = f[x, y]
            elif b[x, y + 1][3]: p[x, y] = b[x, y + 1]                     # 등은 한 줄 올려 어깨·허리 높이를 정면에 맞춤
    base = f[19, 52]; dark = f[21, 52]
    for y in range(46, 50):                                                # 바지: 앞주머니 지우고 뒤 솔기
        for x in range(17, 30):
            if teal(p[x, y]) and sum(p[x, y][:3]) < sum(dark[:3]) + 12: p[x, y] = base
        p[23, y] = dark
    for y in range(47, 50):                                                # 손: 손가락 사이 진한 점 지우기 (뒤에서는 손등)
        for x in list(range(11, 14)) + list(range(33, 36)):
            if not skin(p[x, y]): p[x, y] = f[12, 48]
    mid = f[17, 64]
    for y in range(61, 67):                                                # 신발: 앞코의 밝은 점 대신 뒤꿈치
        for x in range(48):
            c = p[x, y]
            if c[3] and c[0] > 150: p[x, y] = mid
    for y in range(29):
        for x in range(48):
            q = (46 - x, y) if x >= 34 and y >= 14 else (x, y)             # 모자·머리 오른쪽 가장자리는 왼쪽과 대칭으로
            if b[q][3]: p[x, y] = b[q]
    for q in ((16, 30), (30, 30), (17, 29), (29, 29)): p[q] = e            # 어깨와 멜빵 사이·목 옆 빈칸
    p[33, 24] = p[13, 24]                                                  # 오른쪽 귓불
    return r


if __name__ == '__main__':
    build(sys.argv[1]).save(f'tools/sprite/customers/courier_{sys.argv[1]}.png')

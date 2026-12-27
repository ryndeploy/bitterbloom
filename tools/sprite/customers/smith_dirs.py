# 대장장이 나머지 방향: OpenAI 원본 5장 → 48×72. 앞 왼쪽 확정 그림(smith_left.png)과 머리 크기·키·색을 맞춘다
# 머리는 줄이지 않는다. 키는 셔츠·앞치마·바지에서 비슷한 줄만 빼서 띠·앞치마 끝·신발 높이를 앞 왼쪽과 맞춘다 (흐림 없음)
# 사용(저장소 루트): python tools/sprite/customers/smith_dirs.py   → customers/smith_{방향}.png 다섯 장
import sys
import numpy as np
from PIL import Image
sys.path.insert(0, 'tools/sprite/customers')
from to_sprite import cells, EDGE, FOOT
from courier_dirs import fit

SRC = 'tools/sprite/customers/oai/cust_smith_'; OUT = 'tools/sprite/customers/smith_'
FIT = {'front': dict(drop=[(29, 45, 4), (53, 63, 6), (66, 76, 7)]), 'back': dict(drop=[(31, 47, 5), (53, 65, 8), (66, 80, 7)]),
       'bdiag': dict(drop=[(29, 43, 4), (49, 62, 7), (63, 76, 7)]), 'sit': dict(drop=[(29, 43, 3), (47, 55, 3), (57, 73, 9)]), 'sitback': dict(drop=[(29, 46, 6), (54, 74, 13)])}
E = (*EDGE, 255); G1, G2, G3, G4 = [(*c, 255) for c in ((76, 76, 83), (57, 56, 63), (44, 44, 50), (36, 36, 43))]      # 바지 밝은 → 어두운


def halo(a):
    # 배경과 섞여 생긴 밝은 회색 칸을 지운다 (배경에 닿은 것부터 안쪽으로, 팔과 몸 사이 틈의 흰 칸 포함)
    a = a.copy(); c = a[..., :3].astype(int); grey = (a[..., 3] > 0) & (c.min(2) > 95) & (c.max(2) - c.min(2) < 22)
    h, w = grey.shape
    for y in range(h):
        for x in range(w):
            if not grey[y, x]: continue
            if y > 26 or x < 2 or x > w - 3 or any(not (0 <= y + j < h and 0 <= x + i < w and a[y + j, x + i, 3]) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))): a[y, x] = 0
    return a


def build(v, raw=None):
    a = fit(halo(cells(SRC + v + '.png', True) if raw is None else raw), **FIT[v])
    pal = np.array(sorted({c[:3] for _, c in Image.open(OUT + 'left.png').getcolors(999) if c[3]}))
    m = a[..., 3] > 0; px = a[m][:, :3]
    k = lambda c: np.concatenate([c * [1.7, 2, 1.4], np.stack([c[:, 0] - c[:, 2], c[:, 1] - c[:, 2], c[:, 0] - c[:, 1]], 1) * 2.0], 1)
    a[m, :3] = pal[((k(px)[:, None] - k(pal)[None]) ** 2).sum(2).argmin(1)]
    im = Image.fromarray(a.astype('uint8'), 'RGBA'); im = im.crop(im.getbbox())
    o = Image.new('RGBA', (48, 72)); o.paste(im, (24 - im.width // 2, FOOT + 1 - im.height)); p = o.load(); e = (*EDGE, 255)
    gap = {(x + i, y + j) for y in range(1, 68) for x in range(1, 47) if p[x, y][3] and sum(p[x, y][:3]) > 150      # 배경에 바로 닿은 밝은 칸 바깥을 외곽선으로 닫는다
           for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)) if not p[x + i, y + j][3]}
    for q in gap: p[q] = e
    {'front': front, 'back': back, 'bdiag': bdiag}.get(v, lambda o, p: None)(o, p); tidy(p)
    print(v, '크기', im.size, '외곽선 메움', len(gap)); return o


near = ((1, 0), (-1, 0), (0, 1), (0, -1))


def tidy(p):
    # 혼자 튀어나온 어두운 점을 지우고, 배경에 닿은 진한 회색·갈색 칸은 외곽선 색으로 맞춘다
    on = lambda x, y: 0 <= x < 48 and 0 <= y < 72 and p[x, y][3] > 0
    for _ in range(3):
        for q in [(x, y) for y in range(72) for x in range(48) if on(x, y) and sum(p[x, y][:3]) < 150 and sum(on(x + i, y + j) for i, j in near) <= 1]: p[q] = (0, 0, 0, 0)
    for q in [(x, y) for y in range(72) for x in range(48) if on(x, y) and sum(p[x, y][:3]) < 240 and not all(on(x + i, y + j) for i, j in near)]: p[q] = E


def shorten(p, cols, y0, n, bot):
    # 팔뚝에서 n줄을 빼고 손을 올린다 (손끝이 앞 왼쪽과 같은 높이)
    for x in cols:
        c = [p[x, y] for y in range(72)]; c = c[:y0] + c[y0 + n:bot + 1] + [(0, 0, 0, 0)] * n
        for y in range(y0, bot + 1): p[x, y] = c[y]


def front(o, p):
    for s in (lambda x: x, lambda x: 47 - x):                             # 어깨 끝·멜빵 위에 튀어나온 점 정리 (좌우 같게)
        for q in ((12, 30), (11, 31), (13, 30)): p[s(q[0]), q[1]] = (0, 0, 0, 0)
        for q in ((14, 30), (15, 30), (12, 31), (13, 31), (11, 32)): p[s(q[0]), q[1]] = E
    shorten(p, [*range(5, 13), *range(35, 43)], 48, 3, 57)
    for y in (60, 61): p[22, y] = E; p[23, y] = (0, 0, 0, 0)


def back(o, p):
    # 팔·다리·신발은 정면과 같은 칸 (돌아설 때 몸이 바뀌어 보이지 않게). 등·뒷머리·허리끈만 뒷모습 그림
    f = Image.open(OUT + 'front.png').convert('RGBA').load(); b = o.copy().load()
    for y in range(32, 72):
        for x in range(48):
            if y >= 59 or x <= 13 or x >= 34: p[x, y] = f[x, y]
    for x in (14, 33): p[x, 31] = E; p[x, 32] = b[17 if x == 14 else 30, 34]
    for y in range(31, 33):
        for x in (*range(0, 14), *range(34, 48)): p[x, y] = f[x, y] if y > 30 else (0, 0, 0, 0)
    brown = lambda c: c[3] and c[0] > c[2] + 14
    for y in range(50, 59):                                               # 바지: 정면 다리 폭에 맞춘 두 다리
        for l, r in ((13, 22), (25, 34)):
            for x in range(l, r + 1):
                if brown(b[x, y]) and (y <= 53 or x in (14, 33)): p[x, y] = b[x, y]; continue
                k = x - l
                p[x, y] = E if x in (13, 34) else G2 if 2 <= k <= 5 else G4 if k >= 8 else G3
                if k == 3 and 53 <= y <= 56: p[x, y] = G1
                if y == 58 and 2 <= k <= 7: p[x, y] = G4
        for x in (23, 24): p[x, y] = G4 if y < 54 else E if y == 54 else (0, 0, 0, 0)
        if y > 54: p[22, y] = p[25, y] = E
    for y in range(59, 68):                                               # 신발: 앞코의 밝은 칸 대신 뒤꿈치
        for x in range(48):
            if p[x, y] == G1: p[x, y] = G2
    for y in range(35, 41): p[13, y] = p[34, y] = (75, 25, 15, 255)
    for y in range(41, 50): p[13, y] = p[34, y] = E                       # 팔과 등 사이


def bdiag(o, p):
    p[13, 17] = E
    shorten(p, range(5, 14), 48, 2, 55)


if __name__ == '__main__':
    for v in FIT: build(v).save(OUT + v + '.png')

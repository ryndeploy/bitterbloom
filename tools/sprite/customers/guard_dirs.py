# 야간 경비병 나머지 방향: OpenAI 원본 5장 → 48×72. 앞 왼쪽 확정 그림(guard_left.png)과 머리 크기·키·색을 맞춘다
# 키는 몸의 비슷한 줄만 빼서, 작게 나온 머리는 투구·이마의 비슷한 줄을 늘려서 맞춘다 (흐림 없음)
# 사용(저장소 루트): python tools/sprite/customers/guard_dirs.py   → customers/guard_{방향}.png 다섯 장
import sys
import numpy as np
from PIL import Image
sys.path.insert(0, 'tools/sprite/customers')
from to_sprite import cells, EDGE, FOOT
from courier_dirs import fit
from guard_left import S, K, H, Y, B, L, M, P, WHITE

SRC = 'tools/sprite/customers/oai/cust_guard_'; OUT = 'tools/sprite/customers/guard_'
FIT = {'front': dict(grow=[(12, 14, 1), (3, 9, 2)], cols=2),
       'back': dict(drop=[(29, 36, 2), (41, 50, 4), (52, 66, 2)], grow=[(18, 22, 2), (3, 11, 1)], cols=2),
       'bdiag': dict(drop=[(29, 36, 2), (40, 45, 2), (52, 58, 2), (60, 70, 4)], grow=[(18, 21, 2), (3, 9, 1)], cols=2),
       'sit': dict(drop=[(33, 40, 2), (50, 58, 4), (61, 71, 4)]), 'sitback': dict(grow=[(17, 21, 2), (3, 10, 1)], cols=2)}
E = (*EDGE, 255); near = ((1, 0), (-1, 0), (0, 1), (0, -1))
ALL = S + K + H + Y + B + L + P + M[:1] + [WHITE, EDGE]


def halo(a):
    # 배경과 섞여 생긴 밝은 회색 칸을 지운다. 투구는 원래 회색이라 거의 흰 칸만
    a = a.copy(); c = a[..., :3].astype(int); h, w = a.shape[:2]
    for y in range(h):
        for x in range(w):
            if not a[y, x, 3] or c[y, x].max() - c[y, x].min() > 24 or c[y, x].min() < (95 if y > 26 else 205): continue
            if any(not (0 <= y + j < h and 0 <= x + i < w and a[y + j, x + i, 3]) for i, j in near): a[y, x] = 0
    return a


def build(v):
    a = fit(halo(cells(SRC + v + '.png', True)), **FIT[v]); m = a[..., 3] > 0; px = a[m][:, :3]; pal = np.array(ALL)
    k = lambda c: np.concatenate([c * [1.7, 2, 1.4], np.stack([c[:, 0] - c[:, 2], c[:, 1] - c[:, 2], c[:, 0] - c[:, 1]], 1) * 2.0], 1)
    a[m, :3] = pal[((k(px)[:, None] - k(pal)[None]) ** 2).sum(2).argmin(1)]
    a[m & (a[..., :3].sum(2) < 105), :3] = EDGE
    im = Image.fromarray(a.astype('uint8'), 'RGBA'); im = im.crop(im.getbbox())
    o = Image.new('RGBA', (48, 72)); o.paste(im, (24 - im.width // 2, FOOT + 1 - im.height)); p = o.load()
    {'front': front, 'back': back, 'bdiag': bdiag, 'sit': sit, 'sitback': sitback}[v](o, p); tidy(p)
    print(v, '크기', im.size, o.getbbox()); return o


def tidy(p):
    # 혼자 튀어나온 어두운 점을 지우고, 배경에 닿은 칸은 모두 외곽선 색으로
    on = lambda x, y: 0 <= x < 48 and 0 <= y < 72 and p[x, y][3] > 0
    for _ in range(3):
        for q in [(x, y) for y in range(72) for x in range(48) if on(x, y) and sum(p[x, y][:3]) < 150 and sum(on(x + i, y + j) for i, j in near) <= 1]: p[q] = (0, 0, 0, 0)
    for q in [(x, y) for y in range(72) for x in range(48) if on(x, y) and not all(on(x + i, y + j) for i, j in near)]: p[q] = E


def swap(p, box, a, b):
    # box 안에서 a 재료의 색을 b 재료에서 밝기가 가장 가까운 색으로 (재료끼리 섞인 칸 정리)
    x0, y0, x1, y1 = box; a = set(a)
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if p[x, y][3] and p[x, y][:3] in a: p[x, y] = (*min(b, key=lambda q: abs(sum(q) - sum(p[x, y][:3]))), 255)


def shade(p, y0, y1):
    # 투구 챙 아래 그늘은 한 줄만: 두 줄째 검은 칸은 어두운 머리색으로
    for x, y in [(x, y) for y in range(y0, y1 + 1) for x in range(15, 34) if p[x, y] == E and p[x, y - 1] == E and p[x, y + 1] != E]: p[x, y] = (*H[2], 255)


def key(p, x, y):
    # 앞 왼쪽 그림과 같은 놋쇠 열쇠 (x: 고리 왼쪽, y: 고리 위)
    for j, r in enumerate(('YYy', 'Y.y', 'YYy', '.Y.', '.Yy', '.Y.', '.Yy')):
        for i, c in enumerate(r): p[x + i, y + j] = (*{'Y': Y[1], 'y': Y[2], '.': B[4]}[c], 255)
    p[x, y] = (*Y[0], 255)


def front(o, p):
    put = lambda c, *q: [p.__setitem__(k, (*c, 255)) for k in q]
    put(K[0], *[(x, 19) for x in (*range(18, 22), *range(26, 30))])        # 눈썹은 한 줄만
    for y in (23, 24):                                                     # 눈: 눈동자 두 칸, 흰자는 바깥쪽 한 칸
        put(WHITE, (18, y), (29, y)); put(EDGE, (19, y), (20, y), (27, y), (28, y)); put(K[1], (21, y), (26, y), (30, y))
    put(EDGE, *[(x, 22) for x in (18, 19, 20, 27, 28, 29)]); put(K[1], (21, 22), (26, 22), (30, 22))
    put(K[2], (23, 28), (24, 28), (25, 28), (15, 23)); put(Y[3], (15, 28), (32, 28))
    swap(p, (9, 17, 38, 24), Y, H); swap(p, (9, 55, 38, 67), K + Y, L)
    for y in range(45, 52): put(B[2], (30, y), (31, y), (32, y))
    key(p, 30, 45)


def back(o, p):
    # 팔·다리·신발은 정면과 같은 칸 (돌아설 때 몸이 바뀌어 보이지 않게). 투구·뒷머리·목도리·등만 뒷모습 그림
    f = Image.open(OUT + 'front.png').convert('RGBA').load(); b = o.copy().load()
    swap(p, (9, 22, 38, 30), L + [K[3]], H); shade(p, 22, 25)
    rows = dict(zip(range(37, 53), (38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 48, 49, 50, 50, 51)))
    for y in range(35, 72):
        for x in range(48):
            if x <= 14 or x >= 33 or y >= 53: p[x, y] = f[x, y]
            elif y in rows: p[x, y] = b[x, rows[y]]
    for y in range(59, 67):                                                # 신발: 앞코의 밝은 칸 대신 뒤꿈치
        for x in range(48):
            if p[x, y][:3] == L[0]: p[x, y] = (*L[1], 255)


def bdiag(o, p):
    swap(p, (14, 30, 35, 35), [K[3]] + L, Y)
    swap(p, (9, 22, 38, 30), L + [K[3]], H); shade(p, 22, 25); swap(p, (9, 55, 38, 67), K + Y, L)
    for y in range(50, 68):                                                # 두 다리 사이에 남은 흰 칸
        for x in range(48):
            if p[x, y][:3] == WHITE: p[x, y] = (0, 0, 0, 0)


def sit(o, p):
    # 앉으면 열쇠는 엉덩이 뒤로 가려진다
    swap(p, (34, 44, 44, 57), Y + K + L + H + M + [WHITE], B[2:]); swap(p, (18, 29, 39, 40), [K[3]] + L, Y); swap(p, (4, 56, 34, 67), K + Y, L)


def sitback(o, p):
    swap(p, (11, 29, 37, 37), L + [K[3]], H); shade(p, 29, 33); swap(p, (9, 56, 38, 67), K + Y, L)


if __name__ == '__main__':
    for v in sys.argv[1:] or FIT: build(v).save(OUT + v + '.png')

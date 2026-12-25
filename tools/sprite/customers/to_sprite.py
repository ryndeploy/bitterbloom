# 새 손님 시안(OpenAI 그림) → 게임 크기 48×72 도트. 그림 자체의 도트 칸을 그대로 읽고, 거의 같은 줄만 빼서 키를 64줄에 맞춘다(흐림 없음)
# 사용(저장소 루트): python tools/sprite/customers/to_sprite.py 입력.png 출력.png [가로칸수] [색 수]
import sys
import numpy as np
from PIL import Image
sys.path.insert(0, 'tools/sprite/dir8')
from oai_redot import bgmask

TALL, FOOT, EDGE = 64, 67, (24, 18, 30)


def grid(sig, lo, hi):
    best = (-1,)
    for p in np.arange(lo, hi, 0.02):
        for f in np.arange(0, p, 0.25):
            s = sig[np.round(np.arange(f, len(sig) - 1, p)).astype(int)].mean()
            if s > best[0]: best = (s, p, f)
    return best[1:]


def square(dx, dy, lo=7.5, hi=12):
    # 가로·세로 같은 칸 크기로 함께 재기 (따로 재면 한쪽이 1~2% 어긋나 비스듬한 선이 깨짐)
    best = (-1,)
    for p in np.arange(lo, hi, 0.02):
        r = []
        for s in (dx, dy):
            v = [(s[np.round(np.arange(f, len(s) - 1, p)).astype(int)].sum(), f) for f in np.arange(0, p, 0.25)]
            r.append(max(v))
        m = r[0][0] / dx.sum() + r[1][0] / dy.sum() - 2 / p       # 경계가 칸 선에 얹힌 비율 - 우연히 얹힐 비율
        if m > best[0]: best = (m, p, r[0][1], r[1][1])
    return best[1:]


def cells(path, sq=False):
    im = Image.open(path).convert('RGB'); A = np.asarray(im).astype(int); h, w = A.shape[:2]
    B = np.frombuffer(bytes(bgmask(im.load(), w, h)), dtype=np.uint8).reshape(h, w)
    ys, xs = np.where(B == 0); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    dx = (np.abs(np.diff(A, axis=1)).sum(2) > 90)[y0:y1].sum(0).astype(float)
    dy = (np.abs(np.diff(A, axis=0)).sum(2) > 90)[:, x0:x1].sum(1).astype(float)
    py, fy = grid(dy, 6, 13)
    px, fx = grid(dx, py - 0.35, py + 0.35)      # 가로 칸은 세로 칸과 거의 같아야 한다 (따로 재면 잘못 잡히는 그림이 있음)
    if sq: px, fx, fy = square(dx, dy); py = px
    X = np.arange(fx + 1 - px, w, px); Y = np.arange(fy + 1 - py, h, py); out = np.full((len(Y), len(X), 4), 0)
    for j, y in enumerate(Y):
        for i, x in enumerate(X):
            sl = (slice(max(0, int(round(y))), int(round(y + py))), slice(max(0, int(round(x))), int(round(x + px))))
            if not B[sl].size or (B[sl] == 0).mean() < 0.5: continue
            c = A[sl][2:-2, 2:-2].reshape(-1, 3); m = B[sl][2:-2, 2:-2].reshape(-1) == 0; c = c[m] if m.any() else A[sl].reshape(-1, 3)
            out[j, i] = (*c[np.argsort(c.sum(1))[len(c) // 2]], 255)
    a = out[..., 3] > 0; r, c = np.where(a.any(1))[0], np.where(a.any(0))[0]
    print('칸 크기 %.2f × %.2f' % (px, py), '캐릭터', c[-1] - c[0] + 1, '×', r[-1] - r[0] + 1, '칸')
    return out[r[0]:r[-1] + 1, c[0]:c[-1] + 1]


def drop(a, n):
    # 바로 윗줄과 가장 비슷한 줄부터 하나씩 뺀다 (한곳에서 몰아 빼지 않게, 뺀 자리 근처는 벌점)
    pen = np.zeros(len(a))
    for _ in range(max(0, n)):
        d = np.abs(np.diff(a.astype(int), axis=0)).sum(2); cost = np.minimum(d, 200).sum(1) + pen[1:]
        cost[:3] = cost[-4:] = 1e9
        k = int(cost.argmin()) + 1
        for q in range(-4, 5):
            if 0 <= k + q < len(pen): pen[k + q] += 900 / (1 + abs(q))
        a = np.delete(a, k, 0); pen = np.delete(pen, k)
    return a


def main():
    src, dst = sys.argv[1:3]; wide = int(sys.argv[3]) if len(sys.argv) > 3 else 0; colors = int(sys.argv[4]) if len(sys.argv) > 4 else 32
    a = cells(src); a = drop(a, len(a) - TALL)
    if wide: a = drop(a.transpose(1, 0, 2), a.shape[1] - wide).transpose(1, 0, 2)
    im = Image.fromarray(a.astype('uint8'), 'RGBA'); al = im.getchannel('A')
    q = im.convert('RGB').quantize(colors, method=Image.Quantize.MEDIANCUT, kmeans=4, dither=Image.Dither.NONE).convert('RGBA'); q.putalpha(al)
    o = Image.new('RGBA', (48, 72)); o.paste(q, (24 - q.width // 2, FOOT + 1 - q.height)); p = o.load()
    for y in range(72):
        for x in range(48):
            if not p[x, y][3]: p[x, y] = (0, 0, 0, 0)
            elif sum(p[x, y][:3]) < 105: p[x, y] = EDGE + (255,)
    o.save(dst); print(dst, o.getbbox())


if __name__ == '__main__': main()

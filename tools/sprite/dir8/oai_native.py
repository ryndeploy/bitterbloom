# OpenAI 그림을 그 그림 자체의 픽셀 칸(원본 격자) 그대로 읽어 48×72로 옮기기
# 칸 크기·위상은 경계선 간격으로 자동 측정. 칸 가운데 영역의 중앙값 → 원작 팔레트
# 사용: python3 tools/sprite/dir8/oai_native.py 입력.png 출력.png
import sys
import numpy as np
from PIL import Image
sys.path.insert(0, 'tools/sprite/dir8')
from oai_redot import near, bgmask, FOOT

def grid(sig, lo=6, hi=13):
    best = None
    for p in np.arange(lo, hi, 0.01):
        for f in np.arange(0, p, 0.1):
            pos = np.round(np.arange(f, len(sig) - 1, p)).astype(int)
            s = sig[pos].mean()
            if best is None or s > best[0]: best = (s, p, f)
    return best[1], best[2]

def native(src):
    im = Image.open(src).convert('RGB'); A = np.asarray(im).astype(int); h, w = A.shape[:2]
    a = im.load(); bg = bgmask(a, w, h)
    B = np.frombuffer(bytes(bg), dtype=np.uint8).reshape(h, w)
    ys, xs = np.where(B == 0); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    dx = (np.abs(np.diff(A, axis=1)).sum(2) > 90)[y0:y1, :].sum(0).astype(float)
    dy = (np.abs(np.diff(A, axis=0)).sum(2) > 90)[:, x0:x1].sum(1).astype(float)
    px, fx = grid(dx); py, fy = grid(dy)
    # 경계 위치 = f + k*p 이므로 칸은 [f+k*p+1, f+(k+1)*p] 구간
    cols = [(int(round(fx + k * px)) + 1, int(round(fx + (k + 1) * px))) for k in range(int((w - fx) / px))]
    rows = [(int(round(fy + k * py)) + 1, int(round(fy + (k + 1) * py))) for k in range(int((h - fy) / py))]
    cells = {}
    for j, (ra, rb) in enumerate(rows):
        for i, (ca, cb) in enumerate(cols):
            blk = B[ra:rb + 1, ca:cb + 1]
            if blk.size == 0 or (blk == 0).mean() < 0.5: continue
            m = 2
            core = A[ra + m:rb + 1 - m, ca + m:cb + 1 - m].reshape(-1, 3)
            cm = B[ra + m:rb + 1 - m, ca + m:cb + 1 - m].reshape(-1)
            core = core[cm == 0] if (cm == 0).any() else A[ra:rb + 1, ca:cb + 1].reshape(-1, 3)
            c = core[np.argsort(core.sum(1))[len(core) // 2]]
            cells[(i, j)] = near(tuple(int(v) for v in c))
    I = [k[0] for k in cells]; J = [k[1] for k in cells]
    i0, i1, j0, j1 = min(I), max(I), min(J), max(J)
    o = Image.new('RGBA', (48, 72), (0, 0, 0, 0)); p = o.load()
    ox = 24 - (i0 + i1 + 1) // 2; oy = FOOT - j1
    for (i, j), c in cells.items():
        X, Y = i + ox, j + oy
        if 0 <= X < 48 and 0 <= Y < 72: p[X, Y] = c + (255,)
    print('칸 크기', round(px, 2), round(py, 2), '캐릭터', i1 - i0 + 1, '×', j1 - j0 + 1, '칸')
    return o

if __name__ == '__main__':
    native(sys.argv[1]).save(sys.argv[2])

def _cost(seq_a, seq_b):
    return sum(1 for u, v in zip(seq_a, seq_b) if u != v)

def drop_lines(o, n_rows=4, n_cols=2, gap=8, keep_rows=(), keep_cols=()):
    # 원작 키·머리 폭에 맞추려고, 바로 옆 줄과 거의 같은 줄(열)만 골라 통째로 뺌 (나머지 픽셀은 그대로)
    p = o.load()
    ys = [y for y in range(72) if any(p[x, y][3] for x in range(48))]
    xs = [x for x in range(48) if any(p[x, y][3] for y in range(72))]
    row = lambda y: [p[x, y] for x in range(48)]
    col = lambda x: [p[x, y] for y in range(72)]
    def pick(lines, get, n, keep):
        if n <= 0: return set()
        c = sorted((_cost(get(a), get(b)), b) for a, b in zip(lines, lines[1:]) if b not in keep and b != lines[-1])
        out = []
        for _, b in c:
            if all(abs(b - q) >= gap for q in out): out.append(b)
            if len(out) == n: break
        return set(out)
    dr = pick(ys, row, n_rows, keep_rows); dc = pick(xs, col, n_cols, keep_cols)
    src_rows = [y for y in range(72) if y not in dr]; src_cols = [x for x in range(48) if x not in dc]
    n = Image.new('RGBA', (48, 72), (0, 0, 0, 0)); q = n.load()
    for j, y in enumerate(src_rows):
        for i, x in enumerate(src_cols):
            q[i, j] = p[x, y]
    # 발바닥 67행, 가로 가운데 다시 맞춤
    m = n.load(); yy = [y for y in range(72) for x in range(48) if m[x, y][3]]; xx = [x for y in range(72) for x in range(48) if m[x, y][3]]
    f = Image.new('RGBA', (48, 72), (0, 0, 0, 0)); f.paste(n, (24 - (min(xx) + max(xx) + 1) // 2, FOOT - max(yy)))
    return f, sorted(dr), sorted(dc)

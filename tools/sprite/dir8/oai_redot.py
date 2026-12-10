# OpenAI가 그린 고해상도 도트 그림을 48×72 원작 격자로 옮기기
# - 배경: 그림 가장자리에서 흰 배경을 채워 나가며 찾음(어두운 옷이 배경으로 빠지지 않게)
# - 배율: 머리 꼭대기~발끝을 원작과 같은 63줄(5~67행)에 맞춤, 가로·세로 같은 배율
# - 칸 색: 칸 안쪽 픽셀의 중앙값 → 원작 팔레트에서 가장 가까운 색
# - 격자 위치: 칸 안 색이 가장 고르게 되는 위상을 찾음
# 사용: python3 tools/sprite/dir8/oai_redot.py 입력.png 출력.png [L|R]
import sys
from collections import deque
from PIL import Image
sys.path.insert(0, 'tools/sprite/dir8')
from check import palette, OL

TOP, FOOT = 5, 67
PAL = sorted(palette())

def near(c):
    return min(PAL, key=lambda q: (q[0]-c[0])**2*3 + (q[1]-c[1])**2*4 + (q[2]-c[2])**2*2)

def bgmask(a, w, h):
    isbg = lambda c: (255*3 - sum(c)) < 70
    seen = bytearray(w*h); dq = deque()
    for x in range(w):
        dq.append((x, 0)); dq.append((x, h-1))
    for y in range(h):
        dq.append((0, y)); dq.append((w-1, y))
    while dq:
        x, y = dq.popleft()
        if not (0 <= x < w and 0 <= y < h) or seen[y*w+x] or not isbg(a[x, y]): continue
        seen[y*w+x] = 1
        dq.extend(((x+1, y), (x-1, y), (x, y+1), (x, y-1)))
    return seen

def redot(src):
    im = Image.open(src).convert('RGB'); a = im.load(); w, h = im.size
    bg = bgmask(a, w, h)
    fg = [(x, y) for y in range(h) for x in range(w) if not bg[y*w+x]]
    x0 = min(p[0] for p in fg); x1 = max(p[0] for p in fg)
    y0 = min(p[1] for p in fg); y1 = max(p[1] for p in fg)
    s = (y1 - y0 + 1) / (FOOT - TOP + 1)
    cx = (x0 + x1) / 2

    def render(ox, oy):
        o = Image.new('RGBA', (48, 72), (0, 0, 0, 0)); p = o.load(); err = 0
        for ty in range(72):
            for tx in range(48):
                sx = cx + (tx - 24) * s + ox; sy = y0 + (ty - TOP) * s + oy
                xs = range(int(sx), int(sx + s)); ys = range(int(sy), int(sy + s))
                pts = [(x, y) for y in ys for x in xs if 0 <= x < w and 0 <= y < h]
                if not pts: continue
                f = [a[q] for q in pts if not bg[q[1]*w+q[0]]]
                if len(f) < len(pts) * 0.5: continue
                m = max(1, int(s * .25))
                inner = [a[x, y] for y in ys[m:-m] for x in xs[m:-m] if 0 <= x < w and 0 <= y < h and not bg[y*w+x]] or f
                inner.sort(key=sum); c = near(inner[len(inner)//2]); p[tx, ty] = c + (255,)
                err += sum(sum(abs(v-u) for v, u in zip(q, c)) for q in inner) / len(inner)
        return err, o
    best = min((render(ox * s / 4, oy * s / 4) for ox in range(4) for oy in range(4)), key=lambda r: r[0])
    return best[1]

def fix_outline(o):
    # 투명과 맞닿은 칸이 밝으면 바깥에 1px 외곽선을 둘러 원작처럼 테두리를 닫음
    p = o.load(); w, h = o.size; add = []
    for y in range(h):
        for x in range(w):
            if p[x, y][3] == 0:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    X, Y = x+dx, y+dy
                    if 0 <= X < w and 0 <= Y < h and p[X, Y][3] and sum(p[X, Y][:3]) > 120:
                        add.append((x, y)); break
    for x, y in add:
        p[x, y] = OL + (255,)
    return o

def drop_specks(o):
    # 외톨이 칸(상하좌우 이웃이 하나도 없는 칸) 제거
    p = o.load(); w, h = o.size
    for y in range(h):
        for x in range(w):
            if p[x, y][3] and not any(0 <= x+dx < w and 0 <= y+dy < h and p[x+dx, y+dy][3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                p[x, y] = (0, 0, 0, 0)
    return o

def to_foot(o):
    q = o.load(); ys = [y for y in range(72) for x in range(48) if q[x, y][3]]
    n = Image.new('RGBA', o.size, (0, 0, 0, 0)); n.paste(o, (0, FOOT - max(ys))); return n

if __name__ == '__main__':
    o = to_foot(fix_outline(drop_specks(redot(sys.argv[1]))))
    if len(sys.argv) > 3 and sys.argv[3] == 'R':
        o = o.transpose(Image.FLIP_LEFT_RIGHT)
    o.save(sys.argv[2])

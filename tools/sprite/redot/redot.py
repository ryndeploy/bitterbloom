# 참고 원화(고해상도 도트풍)를 게임 스프라이트 격자(48×72)로 다시 찍기
import sys
from PIL import Image
BG = (56, 61, 73)
OL = (24, 18, 30)
def fg(c): return sum(abs(a - b) for a, b in zip(c, BG)) > 40
def palette():
    H = Image.open('/home/user/bitterbloom/assets/sprites/player/hero0.png').convert('RGBA')
    cols = set()
    for r in range(4):
        f = H.crop((0, r * 72, 48, r * 72 + 72)); p = f.load()
        for y in range(72):
            for x in range(48):
                if p[x, y][3]: cols.add(p[x, y][:3])
    return sorted(cols)
PAL = palette()
def near(c):
    return min(PAL, key=lambda q: (q[0]-c[0])**2*0.3 + (q[1]-c[1])**2*0.59 + (q[2]-c[2])**2*0.11)
def redot(img, box, rows=64, cx=24, foot=67, ox=0, oy=0):
    a, y0, b, y1 = box
    crop = img.crop((a - 4 - ox, y0 - 4 - oy, b + 5, y1 + 5)); w, h = crop.size
    s = (y1 - y0 + 1) / rows
    tw, th = round(w / s), round(h / s)
    cp = crop.load()
    # 배경: 가장자리에서 시작해 배경색과 비슷한 칸만 채워 나감 (윤곽 안쪽의 어두운 셔츠는 배경이 아님)
    bgm = set(); st = [(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)]
    def nearbg(c): return sum(abs(a - b) for a, b in zip(c, BG)) <= 24
    st = [q for q in st if nearbg(cp[q])]; bgm.update(st)
    while st:
        x, y = st.pop()
        for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
            q = (x + dx, y + dy)
            if 0 <= q[0] < w and 0 <= q[1] < h and q not in bgm and nearbg(cp[q]):
                bgm.add(q); st.append(q)
    def isfg(x, y): return (x, y) not in bgm
    out = Image.new('RGBA', (48, 72), (0, 0, 0, 0)); op = out.load()
    # 셀마다: 전경 비율로 투명 판정, 전경 픽셀의 중앙값 색
    cells = {}
    for ty in range(th):
        for tx in range(tw):
            xs = range(int(tx * s), min(w, int((tx + 1) * s)))
            ys = range(int(ty * s), min(h, int((ty + 1) * s)))
            px = [cp[x, y] for y in ys for x in xs]
            f = [cp[x, y] for y in ys for x in xs if isfg(x, y)]
            if len(f) < len(px) * 0.45: continue
            # 셀 가운데 쪽 픽셀을 더 믿음
            inner = [cp[x, y] for y in ys[1:-1] for x in xs[1:-1] if isfg(x, y)] or f
            inner.sort(key=lambda c: sum(c))
            m = inner[len(inner) // 2]
            cells[(tx, ty)] = near(m)
    xs = [x for x, _ in cells]; ys = [y for _, y in cells]
    mx = (min(xs) + max(xs)) // 2; my = max(ys)
    for (tx, ty), c in cells.items():
        X, Y = tx - mx + cx, ty - my + foot
        if 0 <= X < 48 and 0 <= Y < 72: op[X, Y] = c + (255,)
    return out
if __name__ == '__main__':
    img = Image.open(sys.argv[1]).convert('RGB')
    boxes = {'fl': (164, 53, 348, 437), 'bl': (171, 544, 339, 936), 'b': (511, 542, 672, 936), 'br': (848, 544, 1018, 936), 'bs': (1189, 542, 1362, 936)}
    import itertools
    def score(o):
        q = o.load(); n = 0
        # 이웃과 색이 같은 비율(덩어리가 깔끔할수록 높음)
        for y in range(71):
            for x in range(47):
                if q[x, y][3] and q[x, y] == q[x + 1, y]: n += 1
                if q[x, y][3] and q[x, y] == q[x, y + 1]: n += 1
        return n
    for k, bx in boxes.items():
        best = max(((score(redot(img, bx, ox=ox, oy=oy)), ox, oy) for ox in range(6) for oy in range(6)))
        print(k, best)
        redot(img, bx, ox=best[1], oy=best[2]).save(f'/tmp/claude-0/s/789478777992/scratchpad/bd2/rd_{k}.png')

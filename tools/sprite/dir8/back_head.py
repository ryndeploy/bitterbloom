# 정후면(뒤) 머리 아랫부분 다시 찍기: 머리띠가 머리 폭 그대로 한 바퀴 감고, 그 아래 목덜미까지 은발이 둥글게 내려오게.
# 윗머리(18행 위)와 몸(29행부터)은 원작 픽셀 그대로. 원작 머리에 쓰인 색만 사용.
# 원작 서기 프레임 기준 19~28행을 새 도안으로 바꿈. 다른 프레임은 머리 위치(위아래·좌우 이동)를 찾아 같은 도안을 얹음.
from PIL import Image
C = {'#': (24, 18, 30), 'H': (238, 225, 209), 'L': (205, 193, 182), 'l': (212, 200, 188), 'M': (164, 152, 149),
     'D': (134, 122, 117), 'E': (100, 88, 85), 'n': (66, 73, 101), 'N': (47, 53, 81), 'K': (22, 29, 55)}
Y0, Y1 = 19, 28          # 다시 찍는 줄 (원작 서기 프레임 기준)
SPAN = {19: (10, 36), 20: (10, 36), 21: (10, 36), 22: (11, 35), 23: (11, 35), 24: (12, 34),
        25: (13, 33), 26: (15, 31), 27: (16, 30), 28: (18, 28)}
CX = 23

def band_top(x):
    # 머리띠가 둥근 머리를 감는 U자 곡선: 옆은 19행, 가운데(매듭 쪽)로 갈수록 21행까지 내려옴
    d = abs(x - CX)
    return 19 if d >= 9 else 20 if d >= 5 else 21

BAND_HALF = 11            # 머리띠는 가운데에서 좌우 11칸까지만 (그 바깥은 머리카락이 감싸 보이게)
DARKER = {'H': 'L', 'L': 'M', 'l': 'M', 'M': 'D', 'D': 'E', 'E': 'E'}
NAME = {v: k for k, v in C.items()}

def texture(src, x, y, x0, x1):
    # 원작 윗머리(같은 열, 8줄 위)의 실제 무늬를 가져와 아래쪽일수록 어둡게
    k = 'L'
    for dy in (8, 9, 7, 10, 6):
        c = src[x, y - dy] if src else None
        if c and c[3] and c[:3] in NAME and NAME[c[:3]] in 'HLlMDE': k = NAME[c[:3]]; break
    # 목덜미 가운데는 밝은 은발이 이어지고, 가장자리와 맨 아랫줄만 어둡게 (가운데가 구멍처럼 보이지 않게)
    steps = (1 if y >= 26 else 0) + (1 if min(x - x0, x1 - x) <= 1 else 0) + (1 if y >= 28 else 0)
    for _ in range(steps): k = DARKER[k]
    return k

def design(src=None):
    g = {}
    for y in range(Y0, Y1 + 1):
        x0, x1 = SPAN[y]
        for x in range(x0, x1 + 1):
            t = band_top(x); inband = abs(x - CX) <= BAND_HALF
            if x in (x0, x1): g[x, y] = '#'
            elif inband and y == t: g[x, y] = 'n'
            elif inband and y == t + 1: g[x, y] = 'N'
            elif inband and y == t + 2: g[x, y] = 'K'
            else: g[x, y] = texture(src, x, y, x0, x1)
            # 아랫줄이 좁아지는 계단 모서리: 바로 아래가 머리 밖이면 외곽선
            if y < Y1 and not (SPAN[y + 1][0] <= x <= SPAN[y + 1][1]): g[x, y] = '#'
    knot = {21: (19, '#nnn#nnn#'), 22: (18, '#NnnNKNnnN#'), 23: (18, '#KNNK#KNNK#'), 24: (19, '#KK#n#KK#'),
            25: (19, '#N#.#.#N#'), 26: (18, '#N#.....#N#'), 27: (18, '#K#.....#K#'), 28: (19, '#.......#')}
    for y, (x, s) in knot.items():
        for k, ch in enumerate(s):
            if ch != '.': g[x + k, y] = ch
    return g

def apply(fr, dx=0, dy=0):
    # fr: 48×72 원작 뒷모습 프레임 → 머리 아랫부분을 새 도안으로
    o = fr.copy(); p = o.load()
    for y in range(Y0 + dy, Y1 + dy + 1):
        for x in range(9 + dx, 38 + dx):
            if 0 <= x < 48 and 0 <= y < 72: p[x, y] = (0, 0, 0, 0)
    for (x, y), ch in design(fr.load()).items():
        X, Y = x + dx, y + dy
        if 0 <= X < 48 and 0 <= Y < 72: p[X, Y] = C[ch] + (255,)
    return o

if __name__ == '__main__' and False:
    H = Image.open('assets/sprites/player/hero0.png').convert('RGBA')
    apply(H.crop((0, 216, 48, 288))).save('tools/sprite/dir8/out/still_7_back_bighead.png')

def find_offset(fr, ref):
    # 서기 프레임 윗머리(4~18행)가 이 프레임 어디에 있는지 (좌우 ±3, 위아래 ±4). 일치하지 않는 칸 수도 돌려줌
    p, q = fr.load(), ref.load(); best = None
    for dy in range(-4, 14):
        for dx in range(-3, 4):
            bad = 0
            for y in range(4, 19):
                for x in range(6, 42):
                    X, Y = x + dx, y + dy
                    a = q[x, y]; b = p[X, Y] if 0 <= X < 48 and 0 <= Y < 72 else (0, 0, 0, 0)
                    if (a[3] > 0) != (b[3] > 0) or (a[3] and a[:3] != b[:3]): bad += 1
            if best is None or bad < best[0]: best = (bad, dx, dy)
    return best

def apply_sheet(path, out, row=3):
    im = Image.open(path).convert('RGBA'); ref = Image.open('assets/sprites/player/hero0.png').convert('RGBA').crop((0, 216, 48, 288))
    n = im.width // 48; done, skip = [], []
    for c in range(n):
        box = (c * 48, row * 72, c * 48 + 48, row * 72 + 72); fr = im.crop(box)
        if fr.getbbox() is None: continue
        bad, dx, dy = find_offset(fr, ref)
        if bad <= 4: im.paste(apply(fr, dx, dy), box); done.append((c, dx, dy))
        else: skip.append((c, bad, dx, dy))
    im.save(out)
    return done, skip

def run_all():
    import os
    os.makedirs('tools/sprite/dir8/out/sheets', exist_ok=True)
    for i in range(3):
        for suf in ('', '_walk'):
            src = f'assets/sprites/player/hero{i}{suf}.png'
            d, s = apply_sheet(src, f'tools/sprite/dir8/out/sheets/hero{i}{suf}.png')
            print(src, '얹은 프레임', len(d), '건너뜀', s)

if __name__ == '__main__':
    H = Image.open('assets/sprites/player/hero0.png').convert('RGBA')
    apply(H.crop((0, 216, 48, 288))).save('tools/sprite/dir8/out/still_7_back_bighead.png')
    run_all()

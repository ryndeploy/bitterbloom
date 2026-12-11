# 갈색 직원 정후면(뒷모습 4째 줄) 몸을 남색 직원 정후면 몸 도트로 바꾸고 갈색 직원 색으로 칠함 (2026-12-12 사용자 결정)
# 머리(셔츠 깃 위)는 갈색 직원 그대로. 원작 시트·걷기 시트의 뒷모습 프레임 전부. 색 바꾸기 규칙은 body_swap.py 와 같음
# 사용: python tools/sprite/dir8/back_swap.py
from PIL import Image
from body_swap import kind, s, quantile_map, LINE, APRON, PANTS

FW, FH, ROW = 48, 72, 3
COLLAR = 3   # 셔츠 시작부터 이 줄 수까지는 깃(앞치마 목끈) → 올리브 유지
LEG_ROW = 56   # 이 줄 아래는 다리(바지) 영역: 앞치마 색이 남아도 바지 갈색
STRING_Y, STRING_X = (45, 52), (15, 21)   # 허리 끈이 아래로 늘어진 자리 (navy 뒷모습 기준) → 올리브
WAIST_ROWS = (45, 46) # 허리 끈 줄 (navy 뒷모습 기준, 셔츠 아래 첫 두 줄) → 올리브 유지. 옆 자락(47행~)은 갈색
D = 'assets/sprites/staff/'

def cut_row(p, x0, y0):
    # 셔츠가 시작되는 줄 (셔츠색 칸이 6칸 이상인 첫 줄) = 머리·몸 경계
    for y in range(20, 50):
        if sum(1 for x in range(FW) if p[x0 + x, y0 + y][3] and kind(p[x0 + x, y0 + y]) == 'shirt') >= 6: return y
    return None

def colors(im, k):
    p = im.load(); y0 = ROW * FH
    return {p[x, y0 + y][:3] for y in range(FH) for x in range(im.width) if p[x, y0 + y][3] and kind(p[x, y0 + y]) == k}

def keep_apron(pn, y0, x0, c):
    # 앞치마 자락 모양: 허리(LEG_ROW 위)에서 이어진 앞치마 칸만 올리브로 남긴다. 떨어진 칸은 바지 갈색
    seen, st = set(), []
    for y in range(c + COLLAR + 1, LEG_ROW):
        for x in range(FW):
            q = pn[x0 + x, y0 + y]
            if q[3] and kind(q) == 'apron': seen.add((x, y)); st.append((x, y))
    while st:
        x, y = st.pop()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < FW and 0 <= ny < FH and (nx, ny) not in seen:
                q = pn[x0 + nx, y0 + ny]
                if q[3] and kind(q) == 'apron': seen.add((nx, ny)); st.append((nx, ny))
    return seen

def swap(brown_path, navy_path, shirt, skin):
    br = Image.open(brown_path).convert('RGBA'); nv = Image.open(navy_path).convert('RGBA')
    m = {}
    for k, dst in (('shirt', shirt), ('skin', skin), ('apron', APRON), ('pants', PANTS)):
        m.update(quantile_map(sorted(colors(nv, k), key=s, reverse=True), dst))
    pm = quantile_map(sorted(colors(nv, 'apron'), key=s, reverse=True), APRON)   # 앞치마 파랑 → 올리브 (사용자: 앞치마는 올리브)
    pl = quantile_map(sorted(colors(nv, 'apron'), key=s, reverse=True), PANTS)   # 다리 아래 같은 파랑 → 바지 갈색
    pb, pn = br.load(), nv.load(); y0 = ROW * FH
    for f in range(br.width // FW):
        x0 = f * FW
        c = cut_row(pn, x0, y0)
        if c is None: print('skip frame', f); continue
        keep = keep_apron(pn, y0, x0, c)
        for y in range(c, FH):
            for x in range(FW):
                q = pn[x0 + x, y0 + y]
                if not q[3]: pb[x0 + x, y0 + y] = (0, 0, 0, 0); continue
                k = kind(q)
                # 깃(셔츠 시작 3줄) 아래의 앞치마색(끈·옆 자락)은 바지 갈색으로: 사용자 요청 "바지에 초록 남은 것 없애기"
                # 허리 끈·리본 줄(WAIST_ROWS)은 올리브 유지 (사용자: "끈이랑 올리브 앞치마도 갈색됐잖아")
                if (y in WAIST_ROWS or (STRING_Y[0] <= y <= STRING_Y[1] and STRING_X[0] <= x <= STRING_X[1])) and k in ('apron', 'pants'):
                    pb[x0 + x, y0 + y] = min(APRON, key=lambda a: abs(s(a) - s(q))) + (255,); continue
                if k == 'apron' and y >= LEG_ROW and (x, y) not in keep: pb[x0 + x, y0 + y] = pl[q[:3]] + (255,); continue   # 자락에서 떨어진 칸 → 바지 갈색
                if k == 'apron' and y > c + COLLAR: pb[x0 + x, y0 + y] = pm[q[:3]] + (255,); continue
                pb[x0 + x, y0 + y] = (LINE if k == 'line' else m[q[:3]]) + (255,)
    br.save(brown_path); print(brown_path, 'ok')

if __name__ == '__main__':
    ref = Image.open(D + 'staff_brown.png').convert('RGBA')
    shirt = sorted(colors(ref, 'shirt'), key=s, reverse=True)
    skin = sorted(colors(ref, 'skin'), key=s, reverse=True)
    swap(D + 'staff_brown.png', D + 'staff_navy.png', shirt, skin)
    swap(D + 'staff_brown_walk.png', D + 'staff_navy_walk.png', shirt, skin)

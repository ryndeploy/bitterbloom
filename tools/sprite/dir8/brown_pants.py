# 갈색 직원 바지를 올리브 초록 → 갈색으로 (모든 방향, 2026-12-11 사용자 결정: 바지가 앞치마와 같은 색이라 뒤에서 앞치마처럼 보였음)
# 사용: python tools/sprite/dir8/brown_pants.py  → 원작 시트·걷기 시트·뒤 대각선 시안(_fix)을 그 자리에서 바꿈
# 앞치마와 바지는 같은 초록이라 "덩어리"로 구분: 프레임 안 초록 칸을 4방향으로 이은 덩어리 중
#   TOP 행 위에서 시작하는 덩어리 = 앞치마(허리끈 아래 치마폭 포함, 그대로), 앞치마 아래(무릎 밑)에서 시작하는 덩어리만 바지(갈색). 뒷모습(4째 줄)은 앞치마가 없으므로 초록 전부 바지.
from PIL import Image

FW, FH, TOP = 48, 72, 51
# 올리브 바지 명암 4단 → 갈색 4단 (같은 순서, 밝기 기준). 머리카락 갈색 (138,90,52) 보다 어둡게
OLIVE = [(100, 110, 82), (81, 95, 71), (72, 81, 66), (55, 64, 55)]
BROWN = [(112, 82, 58), (94, 68, 50), (78, 57, 44), (60, 45, 38)]

def green(c): return c[3] and c[1] >= c[0] and sum(c[:3]) >= 150

def to_brown(c):
    i = min(range(4), key=lambda k: abs(sum(OLIVE[k]) - sum(c[:3])))
    return BROWN[i] + (255,)

def frame(p, x0, y0, back):
    seen = set()
    for sy in range(FH):
        for sx in range(FW):
            if (sx, sy) in seen or not green(p[x0 + sx, y0 + sy]): continue
            comp, st = [], [(sx, sy)]; seen.add((sx, sy))
            while st:
                x, y = st.pop(); comp.append((x, y))
                for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= nx < FW and 0 <= ny < FH and (nx, ny) not in seen and green(p[x0 + nx, y0 + ny]):
                        seen.add((nx, ny)); st.append((nx, ny))
            if back or min(y for _, y in comp) > TOP:
                for x, y in comp: p[x0 + x, y0 + y] = to_brown(p[x0 + x, y0 + y])

def sheet(path):
    im = Image.open(path).convert('RGBA'); p = im.load()
    for d in range(im.height // FH):
        for f in range(im.width // FW): frame(p, f * FW, d * FH, back=(d == 3))
    im.save(path); print(path, 'ok')

def still(path):   # 뒤 대각선 정지 원화: 뒷모습이므로 초록 전부 바지
    im = Image.open(path).convert('RGBA'); frame(im.load(), 0, 0, back=True); im.save(path); print(path, 'ok')

if __name__ == '__main__':
    sheet('assets/sprites/staff/staff_brown.png')
    sheet('assets/sprites/staff/staff_brown_walk.png')
    for s in ('6_back_left', '8_back_right'): still(f'tools/sprite/dir8/out/staff_brown_fix_still_{s}.png')

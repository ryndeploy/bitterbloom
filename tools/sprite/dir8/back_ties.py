# 갈색 직원 뒷모습 손보기 (brown_pants.py 다음에 실행): 앞치마는 허리 끈과 가운데 리본만 남기고, 무릎을 가로지르는 줄(장화 윗선)을 없앰
# 사용: python tools/sprite/dir8/back_ties.py  → 원작·걷기 시트의 뒷모습(4째 줄)과 뒤 대각선 시안(_fix)을 그 자리에서 바꿈
from PIL import Image

FW, FH = 48, 72
BOW = 3          # 리본: 허리 끈 가운데에서 좌우 이 칸 수까지는 그대로
TIES = 6         # 허리 끈 아래 몇 줄까지 끈·리본 영역으로 볼지

def dark(c): return c[3] and sum(c[:3]) < 150
def brownish(c): return c[3] and sum(c[:3]) >= 150 and c[0] > c[2] and sum(c[:3]) < 330

def fill_from(p, x0, y0, x, y, step):
    # 같은 열을 따라 위(-1)나 아래(+1)로 가며 처음 만나는 바지 칸 색
    for d in range(1, 8):
        yy = y + step * d
        if 0 <= yy < FH and brownish(p[x0 + x, y0 + yy]): return p[x0 + x, y0 + yy]
    return (78, 57, 44, 255)

def frame(p, x0, y0):
    # 허리 끈: 38~50행 중 어두운 칸이 10칸 이상 이어진 첫 줄
    wb = None
    for y in range(38, 51):
        run = best = 0; s = e = 0
        for x in range(FW):
            if dark(p[x0 + x, y0 + y]):
                run += 1
                if run > best: best, e = run, x
            else: run = 0
        if best >= 10: wb, a, b = y, e - best + 1, e; break
    if wb is None: return
    cx = (a + b) / 2
    # 1) 끈 아래: 리본(가운데) 말고 어두운 칸은 바지 색으로 — 허리 끈 폭 안쪽만 (팔·몸 외곽선은 건드리지 않음)
    for y in range(wb + 1, wb + 1 + TIES):
        for x in range(a + 1, b):
            if abs(x - cx) > BOW and dark(p[x0 + x, y0 + y]): p[x0 + x, y0 + y] = fill_from(p, x0, y0, x, y, +1)
    # 2) 무릎 줄: 위는 바지, 아래는 장화인 '전부 어두운' 줄 → 다리 외곽선(줄의 양 끝)만 남기고 위 바지 색으로
    for y in range(wb + 8, min(FH - 4, wb + 20)):
        xs = [x for x in range(FW) if p[x0 + x, y0 + y][3]]
        if not xs or not all(dark(p[x0 + x, y0 + y]) for x in xs): continue
        if not any(brownish(p[x0 + x, y0 + y - 1]) for x in xs): continue
        runs, r = [], []
        for x in xs:
            if r and x != r[-1] + 1: runs.append(r); r = []
            r.append(x)
        runs.append(r)
        for r in runs:
            for x in r[1:-1]: p[x0 + x, y0 + y] = fill_from(p, x0, y0, x, y, -1)

def sheet(path):
    im = Image.open(path).convert('RGBA'); p = im.load()
    for f in range(im.width // FW): frame(p, f * FW, 3 * FH)
    im.save(path); print(path, 'ok')

if __name__ == '__main__':
    sheet('assets/sprites/staff/staff_brown.png')
    sheet('assets/sprites/staff/staff_brown_walk.png')
    for s in ('6_back_left', '8_back_right'):
        path = f'tools/sprite/dir8/out/staff_brown_fix_still_{s}.png'
        im = Image.open(path).convert('RGBA'); frame(im.load(), 0, 0); im.save(path); print(path, 'ok')

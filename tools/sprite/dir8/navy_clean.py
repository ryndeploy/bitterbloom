# 남색 직원 뒤 왼쪽 대각선 정지 그림 다듬기 (3번 시안 staff_navy_fix → staff_navy_clean)
# - 머리 위로 튀어나온 밝은 도트 다발 제거, 머리 오른쪽 끝 흰 점 제거
# - 목·어깨의 흰 점과 왼쪽 어깨 돌기를 정리해 은발(주인공) 뒤 대각선처럼 매끈한 어깨선으로
# 뒤 오른쪽 = 뒤 왼쪽 좌우 반전
import os
from PIL import Image
from shirt_shade import shade, left_arm

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
src = Image.open(os.path.join(OUT, 'staff_navy_fix_still_6_back_left.png')).convert('RGBA')
im = src.copy(); px = im.load()

O = px[20, 24]      # 외곽선(머리 아래 어두운 칸)
CLEAR = (0, 0, 0, 0)

def clear(*pts):
    for x, y in pts: px[x, y] = CLEAR

def line(*pts):
    for x, y in pts: px[x, y] = O

# 1) 머리 위 도트 다발(5~8줄) 제거 → 머리 윗선은 9줄의 외곽선으로
clear(*[(x, y) for y in range(4, 8) for x in range(15, 26) if px[x, y][3] and y < 7 or (y == 7 and x <= 21)])
for x in range(16, 22):
    if px[x, 8][3]: px[x, 8] = O
line((22, 7), (23, 7), (24, 7), (25, 7))   # 원래 7줄 22~25는 머리 윗선이라 그대로 외곽선 유지

# 2) 머리 오른쪽 끝에 매달린 흰 점
line((31, 25)); clear((32, 25), (31, 26))

# 3) 목 왼쪽 흰 점 · 목 오른쪽 살색 점 → 외곽선
line((19, 28), (30, 28))

# 4) 왼쪽 어깨 돌기(밝은 파란 점과 떨어진 외곽선) → 이어진 어깨선
clear((16, 31), (15, 32))
line((17, 31), (16, 32))

# 5) 얼굴형(귀·볼·턱·목덜미): 머리 아래가 남색으로 칠해져 있던 것을 은발 뒤 대각선의 얼굴형으로
#    은발 그림 22~28줄을 오른쪽으로 3칸 옮겨 가져오고, 색은 남색 직원 팔레트로 바꾼다
#    살색 → 남색 직원 살색(밝기가 가장 가까운 색) · 은발 머리카락·두건 → 남색 머리 · 어두운 칸 → 외곽선
hero = Image.open(os.path.join(OUT, 'still_6_back_left.png')).convert('RGBA'); hp = hero.load()
DX, Y0, Y1 = 3, 22, 29
lum = lambda c: 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]
def kind(c):
    r, g, b = c[:3]
    if b > r + 15: return 'band'
    if r > g + 12 and r > b + 25 and lum(c) > 70: return 'skin'
    if lum(c) > 105: return 'hair'
    return 'line'
def palette(img, box, k):
    p = img.load(); cs = {p[x, y][:3] for x in range(box[0], box[2]) for y in range(box[1], box[3]) if p[x, y][3] and kind(p[x, y]) == k}
    return sorted(cs, key=lum)
NSKIN = [c for c in palette(src, (14, 22, 24, 29), 'skin') if c != (200, 116, 58)]   # 남색 직원 볼·귀 살색 (턱 그늘에 너무 진한 주황은 뺌)
NHAIR = sorted({src.load()[x, y][:3] for x in range(14, 34) for y in range(12, 21) if src.load()[x, y][3] and lum(src.load()[x, y]) > 25}, key=lum)
HSKIN = palette(hero, (10, 20, 32, 30), 'skin'); HHAIR = palette(hero, (10, 20, 32, 30), 'hair')
def remap(c, frm, to):
    i = frm.index(c[:3]); j = round(i / max(1, len(frm) - 1) * (len(to) - 1)); return to[j] + (255,)
for y in range(Y0, Y1):
    for x in range(12, 36):
        h = hp[x - DX, y]; n = px[x, y]
        if not h[3]:
            continue
        k = kind(h)
        if k == 'band' and not n[3]: continue          # 두건 꼬리는 가져오지 않음
        if not n[3] and x > 30: continue
        if k == 'skin': px[x, y] = min(NSKIN, key=lambda c: abs(lum(c) - lum(h))) + (255,)   # 밝기가 가장 가까운 남색 직원 살색
        elif k == 'hair': px[x, y] = remap(h, HHAIR, NHAIR[len(NHAIR) // 2:])
        elif k == 'band': px[x, y] = NHAIR[len(NHAIR) // 3] + (255,)
        else: px[x, y] = O

# 6) 턱 위·턱 사이 머리카락: 은발 그림의 어두운 칸이 외곽선 검정으로 들어가 머리 아래가 검게 보이던 것을
#    남색 머리색으로 (테두리 칸은 외곽선 유지). 색은 같은 열 6줄 위 남색 머리 칸에서 가져와 결을 이어 준다
def edge(x, y):
    return any(not px[x + dx, y + dy][3] for dx, dy in ((1, 0), (-1, 0), (0, -1)))
for y in range(22, 28):
    for x in range(12, 36):
        c = px[x, y]
        if not c[3] or kind(c) == 'skin' or edge(x, y): continue
        s = px[x, y - 6]
        px[x, y] = s if s[3] and kind(s) != 'skin' and 25 < lum(s) < 75 else NHAIR[len(NHAIR) // 3] + (255,)

# 7) 귀와 귀에서 왼쪽 아래로 휘는 턱선(x≤21)만 살색으로 남기고, 그 오른쪽 머리 아래 줄(22~28)의 살색 칸은 모두 남색 머리로
#    (은발 그림의 갈색 칸은 대부분 은발 머리 그늘이라 살이 아니었음)
for y in range(22, 29):
    for x in range(12, 36):
        c = px[x, y]
        if not c[3] or kind(c) != 'skin' or x <= 21: continue
        if edge(x, y): px[x, y] = O; continue
        s = px[x, y - 6]
        px[x, y] = s if s[3] and kind(s) != 'skin' and 25 < lum(s) < 75 else NHAIR[len(NHAIR) // 3] + (255,)

# 8) 셔츠 명암 (정후면 셔츠 그늘 색)
left_arm(im, 'staff_navy', [(250, 200, 157), (231, 180, 136), (223, 152, 105), (213, 138, 91)])   # 왼팔: 소매를 팔꿈치에서 끊고 팔뚝·손 살색
shade(im, 'staff_navy')

im.save(os.path.join(OUT, 'staff_navy_clean_still_6_back_left.png'))
im.transpose(Image.FLIP_LEFT_RIGHT).save(os.path.join(OUT, 'staff_navy_clean_still_8_back_right.png'))
print('saved staff_navy_clean_still_6/8')

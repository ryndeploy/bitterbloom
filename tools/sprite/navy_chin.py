# 남색 직원 정면: 얼굴과 목이 같은 살색으로 이어지던 곳에 턱선 한 줄 넣기 (모든 정면 칸, 걷기 시트 포함)
# 턱 바로 아래 줄(살색 4칸 + 왼쪽 검은 칸 + 오른쪽 짙은 살색)을 찾아 그 줄만 칠한다. 이미 넣은 칸은 찾히지 않으므로 다시 돌려도 안전
# 사용(저장소 루트): python tools/sprite/navy_chin.py
from PIL import Image
SKIN, SHADE = (247, 194, 149), (218, 144, 94)
EDGE, LINE = (24, 18, 30, 255), (104, 56, 42, 255)      # 양 끝은 외곽선색, 가운데는 짙은 갈색

for f in ('staff_navy', 'staff_navy_walk'):
    path = f'assets/sprites/staff/{f}.png'; im = Image.open(path).convert('RGBA'); p = im.load(); n = []
    for i in range(im.width // 48):
        X = i * 48
        ys = [y for y in range(26, 46) if all(p[X + x, y][:3] == SKIN for x in range(21, 25))
              and sum(p[X + 20, y][:3]) < 40 and p[X + 25, y][:3] == SHADE]
        n.append(len(ys))
        for y in ys:
            for x in range(19, 27): p[X + x, y] = LINE if 21 <= x <= 24 else EDGE
    im.save(path); print(f, '칸마다 고친 줄 수', n)

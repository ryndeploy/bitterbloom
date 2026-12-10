from PIL import Image
from ul1 import paint, D
# 서 있는 뒷모습 좌표 기준: 팔은 팔꿈치에서 끊고(팔뚝은 몸 앞으로), 허리 아래는 의자에 붙은 엉덩이만. 다리는 안 보임
SIT = [
 (42, 30, "54#46."),
 (43, 11, ".6cddc44#eeeaehiheaee66.."),
 (44, 11, "..666c4cdcc5caaeaa5c446.."),
 (45, 13, ".6cddcdcc5cceaec5c446.."),
 (46, 13, "6cdddcdc5c5ce5j5c4486.."),
 (47, 13, "6cddcdcc5c58a5ec54486"),
 (48, 13, "6cdcdcc5c5484c5c54846"),
 (49, 13, "65cdcc5c544845c544846"),
 (50, 14, "645c554488844548486"),
 (51, 15, "66666666666666666"),
]
def sit_ul(stand, dy):
    o = stand.copy(); paint(o, SIT, D); p = o.load()
    for y in range(52, 72):
        for x in range(48): p[x, y] = (0, 0, 0, 0)
    for y in range(42, 52):          # 손 자리 지우기 (오른쪽 먼 손, 왼쪽 가까운 손)
        for x in range(0, 15):
            if y >= 44: p[x, y] = (0, 0, 0, 0)
        for x in range(36, 48): p[x, y] = (0, 0, 0, 0)
    s = Image.new('RGBA', (48, 72), (0, 0, 0, 0)); s.paste(o, (0, dy)); return s

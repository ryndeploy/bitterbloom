# 갈색 직원 뒤 왼쪽 대각선 정지 그림 다듬기 (6번 시안 staff_brown_body → staff_brown_clean)
# - 왼쪽 어깨 위로 튀어나온 외곽선·밝은 점 정리(남색과 같은 자리)
# - 셔츠 명암(shirt_shade.py)
# 뒤 오른쪽 = 뒤 왼쪽 좌우 반전
import os
from PIL import Image
from shirt_shade import shade, left_arm

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
im = Image.open(os.path.join(OUT, 'staff_brown_body_still_6_back_left.png')).convert('RGBA'); px = im.load()
O = px[20, 24]
for p in ((16, 31), (15, 32)): px[p] = (0, 0, 0, 0)
for p in ((17, 31), (16, 32)): px[p] = O
# 왼팔 소매를 팔꿈치에서 끊고 팔뚝·손 살색으로 (갈색 직원 살색은 원래 앞 대각선 팔뚝에서)
fl = Image.open(os.path.join(OUT, '..', '..', '..', '..', 'assets', 'sprites', 'staff', 'staff_brown.png')).convert('RGBA').crop((0, 72, 48, 144)).load()
sk = sorted({fl[x, y][:3] for x in range(30, 37) for y in range(46, 52) if fl[x, y][3] and fl[x, y][0] > fl[x, y][2] + 40}, key=lambda c: -sum(c))
SKIN = [sk[0], sk[len(sk) // 3], sk[2 * len(sk) // 3], sk[-1]]
left_arm(im, 'staff_brown', SKIN)
shade(im, 'staff_brown')
im.save(os.path.join(OUT, 'staff_brown_clean_still_6_back_left.png'))
im.transpose(Image.FLIP_LEFT_RIGHT).save(os.path.join(OUT, 'staff_brown_clean_still_8_back_right.png'))
print('saved staff_brown_clean_still_6/8')

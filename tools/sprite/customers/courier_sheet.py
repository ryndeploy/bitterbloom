# 배달꾼: 확정된 방향별 그림(customers/courier_*.png) → 게임 시트
#   assets/sprites/customer/cust_courier.png (31칸 × 4방향) · cust_courier_bdiag.png (뒤 왼쪽·뒤 오른쪽)
# 걷기는 이 시트로 만든다 (저장소 루트에서 차례로):
#   python tools/sprite/customers/courier_sheet.py
#   python tools/sprite/walk.py customer/cust_courier
#   python tools/sprite/dir8/bdiag_walk.py cust_courier --apply
#   python tools/sprite/embed.py
# 오른쪽 방향은 왼쪽의 좌우 반전. 쟁반은 남색 직원 '들기' 칸의 도트를 그대로 쓴다
# 정면 앉기는 식당 자리에서 쓰지 않아 앞 왼쪽 앉기 그림을 넣어 둔다
import sys
from PIL import Image
D = 'tools/sprite/customers/courier_'; OUT = 'assets/sprites/customer/cust_courier'
E = (24, 18, 30, 255); FW, FH = 48, 72
v = {n: Image.open(f'{D}{n}.png').convert('RGBA') for n in ('front', 'left', 'back', 'bdiag', 'sit', 'sitback')}
TRAY = {(233, 238, 244), (174, 182, 196), (200, 116, 58), (224, 154, 82), (242, 210, 138)}
flip = lambda im: im.transpose(Image.FLIP_LEFT_RIGHT)


def low(im, row):
    # 숨쉬기: row 줄을 빼서 그 위가 1px 내려온다 (발은 그대로)
    o = Image.new('RGBA', (FW, FH)); o.paste(im.crop((0, 0, FW, row)), (0, 1)); o.paste(im.crop((0, row + 1, FW, FH)), (0, row + 1)); return o


def tray(im, d, dx, dy, hands):
    # 쟁반(외곽선 포함)을 몸 앞에 놓고, 쟁반을 잡은 손은 다시 그 위에 그린다
    s = Image.open('assets/sprites/staff/staff_navy.png').convert('RGBA').crop((26 * FW, d * FH, 27 * FW, d * FH + FH)).load()
    t = {(x + dx, y + dy): s[x, y] for y in range(38, 50) for x in range(FW) if s[x, y][3] and s[x, y][:3] in TRAY}
    o = im.copy(); p = o.load(); q = im.load()
    for x, y in t:
        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + a, y + b) not in t: p[x + a, y + b] = E
    for k, c in t.items(): p[k] = c
    for x0, y0, x1, y1 in hands:
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if q[x, y][3]: p[x, y] = q[x, y]
    return o


def row(still, lowrow, carry, sit, sitrow):
    b = low(still, lowrow); cb = low(carry, lowrow)
    return [still, still, b, b] + [still] * 8 + [still, b, still] + [still] * 8 + [carry, cb] + [carry] * 4 + [sit, low(sit, sitrow)]


left = row(v['left'], 53, tray(v['left'], 1, 2, 2, [(29, 45, 36, 51)]), v['sit'], 45)
rows = [row(v['front'], 54, tray(v['front'], 0, 0, 3, [(9, 46, 14, 51), (32, 46, 37, 51)]), v['sit'], 45),
        left, [flip(f) for f in left], row(v['back'], 54, v['back'], v['sitback'], 59)]
sh = Image.new('RGBA', (FW * 31, FH * 4))
for d, r in enumerate(rows):
    assert len(r) == 31
    for i, f in enumerate(r): sh.paste(f, (i * FW, d * FH))
sh.save(OUT + '.png')
bd = Image.new('RGBA', (FW * 2, FH)); bd.paste(v['bdiag'], (0, 0)); bd.paste(flip(v['bdiag']), (FW, 0)); bd.save(OUT + '_bdiag.png')
print('ok')

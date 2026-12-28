# 식당 손님: 확정된 방향별 그림(customers/{이름}_*.png) → 게임 시트. 이름: courier 배달꾼 · smith 대장장이 · guard 야간 경비병
#   assets/sprites/customer/cust_{이름}.png (31칸 × 4방향) · cust_{이름}_bdiag.png (뒤 왼쪽·뒤 오른쪽)
# 걷기는 이 시트로 만든다 (저장소 루트에서 차례로):
#   python tools/sprite/customers/sheet.py 이름
#   python tools/sprite/walk.py customer/cust_이름
#   python tools/sprite/dir8/bdiag_walk.py cust_이름 --apply
#   (앉기) python tools/sprite/dir8/back_sit.py · front_sit.py
#   python tools/sprite/embed.py
# 오른쪽 방향은 왼쪽의 좌우 반전. 쟁반은 남색 직원 '들기' 칸의 도트를 그대로 쓴다
# 정면 앉기는 식당 자리에서 쓰지 않아 앞 왼쪽 앉기 그림을 넣어 둔다
import sys
from PIL import Image
NAME = sys.argv[1]; D = f'tools/sprite/customers/{NAME}_'; OUT = f'assets/sprites/customer/cust_{NAME}'
# breath: 숨쉬기 때 빼는 줄 (앞, 앞 왼쪽, 뒤, 앉기, 앉은 뒤) · tray: 쟁반을 옮기는 거리와 쟁반 위에 다시 그릴 손 (앞, 앞 왼쪽)
CFG = {'courier': dict(breath=(54, 53, 54, 45, 59), tray=((0, 3, [(9, 46, 14, 51), (32, 46, 37, 51)]), (2, 2, [(29, 45, 36, 51)]))),
       'smith': dict(breath=(55, 55, 55, 45, 57), tray=((0, 3, [(7, 45, 14, 52), (33, 45, 40, 52)]), (2, 2, [(29, 45, 37, 52)]))),
       'guard': dict(breath=(54, 54, 54, 45, 58), tray=((0, 3, [(9, 46, 14, 52), (33, 46, 38, 52)]), (2, 2, [(31, 47, 38, 53)])))}
B, T = CFG[NAME]['breath'], CFG[NAME]['tray']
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


left = row(v['left'], B[1], tray(v['left'], 1, *T[1]), v['sit'], B[3])
rows = [row(v['front'], B[0], tray(v['front'], 0, *T[0]), v['sit'], B[3]),
        left, [flip(f) for f in left], row(v['back'], B[2], v['back'], v['sitback'], B[4])]
sh = Image.new('RGBA', (FW * 31, FH * 4))
for d, r in enumerate(rows):
    assert len(r) == 31
    for i, f in enumerate(r): sh.paste(f, (i * FW, d * FH))
sh.save(OUT + '.png')
bd = Image.new('RGBA', (FW * 2, FH)); bd.paste(v['bdiag'], (0, 0)); bd.paste(flip(v['bdiag']), (FW, 0)); bd.save(OUT + '_bdiag.png')
print('ok')

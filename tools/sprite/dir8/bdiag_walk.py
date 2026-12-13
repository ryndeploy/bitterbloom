# 뒤 대각선 걷기 8칸 만들기: 승인된 뒤 왼쪽 정지 그림에서 다리만 움직인다 (머리·몸통·색은 원화 그대로)
#   python bdiag_walk.py staff_navy            → out/staff_navy_bdwalk_preview.png (확대 미리보기)
#   python bdiag_walk.py staff_navy --apply    → assets/sprites/<폴더>/<이름>_bdwalk.png (384×72, 뒤 왼쪽 8칸)
# 뒤 오른쪽은 게임에서 좌우 반전해 쓴다.
#
# 방법
# - 허리(hip) 아래를 다리 둘로 나눈다(split 열 왼쪽 = 앞쪽 다리 A, 오른쪽 = 뒤쪽 다리 B).
# - 칸마다 발 위치를 걷는 방향(화면 ↖)으로 앞뒤로 옮기고, 앞으로 나오는 발은 살짝 든다.
# - 허리에서 발까지 위치를 점점 옮겨(기울여) 다리가 끊기지 않게 한다. 칸을 거꾸로 따라가 읽어서 빈 칸이 생기지 않는다.
# - 두 발이 엇갈리는 칸(2·6번)에서 몸 전체를 1px 올린다.
import os, sys, math
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
FW, FH = 48, 72

# 캐릭터별: 정지 그림, 허리 줄, 다리 나누는 열, 게임 시트 폴더
CHARS = {
    'hero0':       dict(still='still_6_back_left.png', hip=53, split=24, dest='player'),
    'staff_navy':  dict(still='staff_navy_clean_still_6_back_left.png', hip=51, split=27, dest='staff'),
    'staff_brown': dict(still='staff_brown_body_still_6_back_left.png', hip=51, split=27, dest='staff'),
}
STRIDE, LIFT = 2.0, 1.5                  # 발이 앞뒤로 움직이는 거리(px) · 드는 높이
DIR = (-2 / math.sqrt(5), -1 / math.sqrt(5))   # 화면에서 뒤 왼쪽(↖)으로 걷는 방향
BOB = [0, 1, 1, 0, 0, 1, 1, 0]           # 몸 올림(px): 두 발이 엇갈리는 칸 주변


def frames(still, hip, split):
    src = still.load()
    feet = {}
    for leg in 'AB':
        ys = [y for y in range(hip, FH) for x in range(FW) if (x < split) == (leg == 'A') and src[x, y][3]]
        feet[leg] = max(ys)
    out = []
    for f in range(8):
        p = 2 * math.pi * f / 8
        im = Image.new('RGBA', (FW, FH), (0, 0, 0, 0)); dst = im.load()
        bob = BOB[f]
        # 발 위치(px): A 는 cos, B 는 반대. 앞으로 나오는 중인 발만 든다
        foot = {}
        for leg, sgn in (('A', 1), ('B', -1)):
            s = STRIDE * sgn * math.cos(p)
            swing = max(0.0, -sgn * math.sin(p))
            # 발바닥은 원래 땅 줄(FOOT 67)보다 아래로 내려가지 않게
            foot[leg] = (DIR[0] * s, min(DIR[1] * s - LIFT * swing, 67 - feet[leg]))
        # 먼 다리(B) 먼저, 가까운 다리(A)를 위에 그린다
        # 허리는 몸과 함께 bob 만큼 올라가고(-bob), 발은 foot 위치로: 그 사이는 줄마다 비율대로
        for leg in 'BA':
            fx, fy = foot[leg]
            top, bot = hip - bob, feet[leg] + fy
            for y in range(hip - 3, FH):
                t = min(1.0, max(0.0, (y - top) / max(1, bot - top)))
                ox, oy = round(fx * t), round(-bob * (1 - t) + fy * t)
                sy = y - oy
                if not (hip <= sy < FH): continue
                for x in range(FW):
                    sx = x - ox
                    if not (0 <= sx < FW) or (sx < split) != (leg == 'A'): continue
                    c = src[sx, sy]
                    if c[3]: dst[x, y] = c
        # 허리 위 몸통은 통째로 bob 만큼 올린다
        for y in range(hip):
            for x in range(FW):
                c = src[x, y]
                if c[3] and 0 <= y - bob: dst[x, y - bob] = c
        out.append(im)
    return out


def main():
    name = sys.argv[1]; cfg = CHARS[name]
    still = Image.open(os.path.join(OUT, cfg['still'])).convert('RGBA')
    fr = frames(still, cfg['hip'], cfg['split'])
    strip = Image.new('RGBA', (FW * 8, FH), (0, 0, 0, 0))
    for i, im in enumerate(fr): strip.alpha_composite(im, (i * FW, 0))
    strip.save(os.path.join(OUT, f'{name}_bdwalk.png'))
    S = 4
    pv = Image.new('RGBA', strip.size, (60, 60, 70, 255)); pv.alpha_composite(strip)
    pv.resize((pv.width * S, pv.height * S), Image.NEAREST).save(os.path.join(OUT, f'{name}_bdwalk_preview.png'))
    if '--apply' in sys.argv:
        dest = os.path.join(ROOT, 'assets', 'sprites', cfg['dest'], f'{name}_bdwalk.png')
        strip.save(dest); print('applied', dest)
    print('saved', name, 'feet bottom rows', [im.getbbox()[3] - 1 for im in fr])


if __name__ == '__main__':
    main()

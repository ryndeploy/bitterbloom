# 뒤-대각선 걷기: 윗몸(다시 찍은 그림)은 그대로 들썩이기만, 다리는 프레임마다 새로 그림
import math
from PIL import Image
OL = (24, 18, 30, 255)
PANTS = [(76,73,85,255), (59,56,68,255), (41,38,48,255), (21,23,37,255)]
BOOT = [(68,65,76,255), (51,49,61,255), (31,29,39,255), (19,21,33,255), (12,13,16,255)]
def lerp(a, b, t): return a + (b - a) * t
def draw_leg(px, hip, knee, ank, toe_dir, near):
    """hip→knee→ankle 굵기 있는 다리 + 장화 (뒤꿈치가 카메라 쪽)"""
    pts = {}
    y0, y1 = int(round(hip[1])), int(round(ank[1]))
    for y in range(y0, y1 + 1):
        if y <= knee[1]:
            t = (y - hip[1]) / max(1, knee[1] - hip[1]); cx = lerp(hip[0], knee[0], t); w = lerp(7, 6, t)
        else:
            t = (y - knee[1]) / max(1, ank[1] - knee[1]); cx = lerp(knee[0], ank[0], t); w = lerp(6, 5, t)
        a = int(round(cx - w / 2)); b = int(round(cx + w / 2)) - 1
        for x in range(a, b + 1):
            u = (x - a) / max(1, b - a)
            k = 0 if u < .3 else (1 if u < .7 else 2)
            if not near: k = min(3, k + 1)
            pts[(x, y)] = PANTS[k]
        # 무릎 뒤 주름
        if abs(y - knee[1]) < 0.6: pts[(a + 1, y)] = PANTS[2 if near else 3]
    # 장화: 발목 아래 4줄, 발끝은 바라보는 쪽, 뒤꿈치(카메라 쪽)가 밝음
    ax, ay = int(round(ank[0])), int(round(ank[1]))
    for j in range(1, 5):
        y = ay + j
        a = ax - 3 + (toe_dir if j >= 2 else 0) * (1 if toe_dir < 0 else 0)
        b = ax + 2 + (toe_dir if j >= 2 else 0) * (1 if toe_dir > 0 else 0)
        if toe_dir < 0: a -= (1 if j >= 3 else 0)
        else: b += (1 if j >= 3 else 0)
        for x in range(a, b + 1):
            u = (x - a) / max(1, b - a)
            heel = (u > .65) if toe_dir < 0 else (u < .35)
            k = 1 if heel else 2
            if j == 4: k = 4
            if j == 1: k = 2 if heel else 3
            if not near and k < 4: k = min(3, k + 1)
            pts[(x, y)] = BOOT[k]
    for (x, y), c in pts.items():
        if 0 <= x < 48 and 0 <= y < 72: px[x, y] = c
def outline(img):
    p = img.load(); q = img.copy().load()
    for y in range(72):
        for x in range(48):
            if q[x, y][3] == 0 and any(0 <= x+dx < 48 and 0 <= y+dy < 72 and q[x+dx, y+dy][3] and q[x+dx, y+dy] != OL for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))):
                p[x, y] = OL
def upper(base, cut=52):
    """윗몸 층: cut 행까지 + 그 아래 앞치마 자락(황갈색)"""
    o = Image.new('RGBA', (48, 72), (0, 0, 0, 0)); p = o.load(); b = base.load()
    for y in range(72):
        for x in range(48):
            c = b[x, y]
            if not c[3]: continue
            if y <= cut or (y <= 58 and c[0] - c[2] > 30 and c[0] > 110): p[x, y] = c
    return o
def frame(base, side, i, n=8, stride=3.0, lift=2.0, bob=1):
    L = side == 'L'; f = -1 if L else 1          # 앞으로 = 왼쪽 위(L) / 오른쪽 위(R)
    ph = 2 * math.pi * i / n
    c = math.cos(ph); s = math.sin(ph)
    # 가까운 다리(L: 왼다리, R: 오른다리)와 먼 다리
    if L: nh, fh, na, fa = (20, 52), (26, 51), (21, 62), (27, 60)
    else: nh, fh, na, fa = (28, 52), (22, 51), (27, 62), (21, 60)
    def ank(a, k, sw):
        lf = lift * max(0.0, sw)
        return (a[0] + f * stride * k, a[1] - 0.5 * stride * k - lf)
    n_ank = ank(na, c, s); f_ank = ank(fa, -c, -s)
    def knee(h, a, sw):
        bend = 1.2 * max(0.0, sw)
        return ((h[0] + a[0]) / 2 + f * bend, (h[1] + a[1]) / 2 - 0.3 * bend)
    dy = -bob if abs(c) < 0.5 else 0            # 두 발이 모일 때 몸이 1px 올라감
    o = Image.new('RGBA', (48, 72), (0, 0, 0, 0)); p = o.load()
    draw_leg(p, (fh[0], fh[1] + dy), knee((fh[0], fh[1] + dy), f_ank, -s), f_ank, f, False)
    draw_leg(p, (nh[0], nh[1] + dy), knee((nh[0], nh[1] + dy), n_ank, s), n_ank, f, True)
    up = upper(base)
    # 팔 흔들기: 가까운 손은 가까운 다리와 반대로 1px
    arm = int(round(-c))
    upl = up.load(); armpx = {}
    for y in range(42, 52):
        for x in (range(8, 20) if L else range(28, 40)):
            if upl[x, y][3] and upl[x, y][:3] in ((240,197,163),(247,197,158),(225,185,154),(197,149,110),(215,195,177),(192,166,146),(170,140,119)):
                armpx[(x, y)] = upl[x, y]
    for k in armpx: upl[k] = (0, 0, 0, 0)
    for (x, y), cc in armpx.items(): upl[x + f * arm, y - (1 if arm > 0 else 0)] = cc
    o.alpha_composite(up, (0, dy))
    outline(o)
    return o
if __name__ == '__main__':
    BG = (58, 62, 74, 255)
    bl = Image.open('base_bl.png').convert('RGBA'); br = Image.open('base_br.png').convert('RGBA')
    fl = [frame(bl, 'L', i) for i in range(8)]; fr = [frame(br, 'R', i) for i in range(8)]
    H = Image.open('/home/user/bitterbloom/assets/sprites/player/hero0.png').convert('RGBA')
    W = Image.open('/home/user/bitterbloom/assets/sprites/player/hero0_walk.png').convert('RGBA')
    sheet = Image.new('RGBA', (48 * 8, 72 * 2), BG)
    for i in range(8):
        sheet.paste(fl[i], (i * 48, 0), fl[i]); sheet.paste(fr[i], (i * 48, 72), fr[i])
    sheet.resize((48 * 8 * 3, 72 * 2 * 3), Image.NEAREST).save('/tmp/claude-0/s/789478777992/hero_backwalk_sheet.png')
    gif = []
    for i in range(8):
        g = Image.new('RGBA', (48 * 4, 72), BG)
        fs = [W.crop((i * 48, 72, i * 48 + 48, 144)), W.crop((i * 48, 144, i * 48 + 48, 216)), fl[i], fr[i]]
        for k, f in enumerate(fs): g.paste(f, (k * 48, 0), f)
        gif.append(g.resize((48 * 4 * 4, 72 * 4), Image.NEAREST).convert('P', palette=Image.ADAPTIVE))
    gif[0].save('/tmp/claude-0/s/789478777992/hero_backwalk.gif', save_all=True, append_images=gif[1:], duration=120, loop=0)

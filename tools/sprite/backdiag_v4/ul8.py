# 뒤-왼쪽 v7: 원작 픽셀 덩어리(뒷면 몸통·다리, 측면 팔, 뒷머리)를 3/4 뒷모습 구조로 다시 배치
from PIL import Image
from ul0 import build as head_build
OL = (24, 18, 30, 255); T = (0, 0, 0, 0)
def px(img): return img.load()
def layer(src, box, dx, dy, keep=None):
    """src의 box(x0,y0,x1,y1 포함) 픽셀을 (dx,dy)만큼 옮긴 층"""
    o = {}; p = src.load(); x0, y0, x1, y1 = box
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            c = p[x, y]
            if c[3] and (keep is None or keep(x, y, c)): o[(x + dx, y + dy)] = c
    return o
def build(H):
    dl = H.crop((0, 72, 48, 144)); dr = H.crop((0, 144, 48, 216)); up = H.crop((0, 216, 48, 288))
    # 몸통 핵심(뒷면): 양팔 사이, 오른쪽(먼 쪽) 2열 줄임
    core = {}
    upp = up.load()
    for y in range(29, 54):
        xs = [x for x in range(15, 32) if x not in (27, 28, 29, 30)]
        for i, x in enumerate(xs):
            c = upp[x, y]
            if c[3]: core[(16 + i, y)] = c
    # 가까운 팔: 측면 그림(dr)의 화면 왼쪽 팔 (소매 뒤쪽·손등)
    drp = dr.load()
    def near_keep(x, y, c):
        # 몸통 쪽 경계(검은 선) 왼쪽만
        row = [drp[xx, y][:3] for xx in range(13, 23)]
        cut = 22
        for xx in range(16, 23):
            if drp[xx, y][:3] in ((1,1,1), (4,3,3), (14,14,19), (6,5,4)) : cut = xx; break
        return x < cut
    near_arm = layer(dr, (12, 31, 21, 51), -2, 0, near_keep)
    # 먼 팔: 뒷면 그림의 오른팔 바깥쪽 3열만, 1px 위로
    far_arm = layer(up, (34, 33, 36, 48), -7, -1)
    # 다리: 가까운 왼다리 2px 아래, 먼 오른다리 2px 위
    near_leg = layer(up, (14, 54, 22, 65), -1, 2)
    near_leg.update({k: v for k, v in layer(up, (14, 54, 22, 55), -1, 0).items()})
    far_leg = layer(up, (24, 56, 33, 67), -4, -2)
    head = head_build(dl)
    out = {}
    for L in (far_leg, far_arm, core, near_leg, near_arm):
        for k, v in L.items(): out[k] = v
    hp = head.load()
    for y in range(0, 29):
        for x in range(48):
            if hp[x, y][3]: out[(x + 1, y)] = hp[x, y]
    o = Image.new('RGBA', (48, 72), T); p = o.load()
    for (x, y), c in out.items():
        if 0 <= x < 48 and 0 <= y < 72: p[x, y] = c
    # 바깥 윤곽 다시 두르기
    q = o.copy().load()
    for y in range(72):
        for x in range(48):
            if q[x, y][3] == 0:
                for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
                    xx, yy = x + dx, y + dy
                    if 0 <= xx < 48 and 0 <= yy < 72 and q[xx, yy][3] and q[xx, yy] != OL:
                        p[x, y] = OL; break
    return o
if __name__ == '__main__':
    H = Image.open('/home/user/bitterbloom/assets/sprites/player/hero0.png').convert('RGBA')
    u = build(H); u.save('ul8.png')
    out = Image.new('RGBA', (48 * 4, 72), (58, 62, 74, 255))
    for i, f in enumerate((u, u.transpose(Image.FLIP_LEFT_RIGHT), H.crop((0,72,48,144)), H.crop((0,144,48,216)))): out.paste(f, (i * 48, 0), f)
    out.resize((48 * 4 * 6, 72 * 6), Image.NEAREST).save('ul8v.png')

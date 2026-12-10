# 완전 후면 기반 뒤-왼쪽 v2 (기존 뒷면 그림만 사용)
from PIL import Image
T = (0, 0, 0, 0)
def grid(img):
    p = img.load(); return [[p[x, y] for x in range(48)] for y in range(72)]
def toimg(g):
    o = Image.new('RGBA', (48, 72)); p = o.load()
    for y in range(72):
        for x in range(48): p[x, y] = g[y][x]
    return o
def shift_row(r, dx):
    return (r[-dx:] + r[:-dx]) if dx > 0 else (r[-dx:] + [T] * (-dx))
def interior_shift(r, n):
    """윤곽선 양 끝은 그대로, 안쪽 무늬만 오른쪽으로 n칸 (왼쪽은 가장자리 색으로 채움 → 가까운 옆면)"""
    xs = [x for x, c in enumerate(r) if c[3]]
    if len(xs) < 6: return r
    l, rr = xs[0], xs[-1]
    o = r[:]
    for x in range(rr - 1, l + n, -1): o[x] = r[x - n]
    for x in range(l + 1, l + 1 + n): o[x] = r[l + 1]
    return o
def make(up):
    g = grid(up)
    for y in range(0, 29): g[y] = shift_row(g[y], -2)          # 머리: 바라보는 쪽(왼쪽)으로
    for y in range(18, 29): g[y] = interior_shift(g[y], 2)      # 매듭·뒤통수 중심은 카메라 쪽(오른쪽)으로
    for y in range(29, 54): g[y] = interior_shift(g[y], 1)      # 등 중심선·리본도 오른쪽으로 1
    old = [r[:] for r in g]
    for y in range(56, 68):                                     # 가까운 왼쪽 다리: 2px 아래(앞)로
        for x in range(13, 22): g[y][x] = old[y - 2][x]
    for y in range(54, 68):                                     # 먼 오른쪽 다리: 2px 위(뒤)로
        for x in range(24, 34): g[y][x] = old[y + 2][x] if y + 2 < 72 else T
    return g
if __name__ == '__main__':
    H = Image.open('/home/user/bitterbloom/assets/sprites/player/hero0.png').convert('RGBA')
    up = H.crop((0, 216, 48, 288)); dl = H.crop((0, 72, 48, 144))
    u = toimg(make(up)); u.save('fb2.png')
    out = Image.new('RGBA', (48 * 4, 72), (58, 62, 74, 255))
    for i, f in enumerate((u, u.transpose(Image.FLIP_LEFT_RIGHT), dl, up)): out.paste(f, (i * 48, 0), f)
    out.resize((48 * 4 * 6, 72 * 6), Image.NEAREST).save('fb2v.png')

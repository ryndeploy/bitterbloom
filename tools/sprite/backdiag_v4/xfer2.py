from PIL import Image
from ul0 import build as head0
from ul1 import body0, HEAD_DX
from xfer import best_off, recolor, SKIN, row
def head_layer(dlf, dl0, h0):
    """dl 프레임의 머리를 뒤통수로 (머리띠 꼬리 움직임은 원본 유지)"""
    o = dlf.copy(); p = o.load(); f = dlf.load(); d = dl0.load(); u = h0.load()
    hx, hy = best_off(dlf, dl0, 4, 22)
    for y in range(72):
        for x in range(48):
            sx, sy = x - hx, y - hy
            if 14 <= sy < 29 and 0 <= sx <= 29 and u[sx, sy] != d[sx, sy]:
                p[x, y] = u[sx, sy]
    return o, hy
def body_layer(drf, dr0, b0):
    o = drf.copy(); p = o.load(); f = drf.load(); d = dr0.load(); u = b0.load()
    bx, by = best_off(drf, dr0, 30, 50)
    for y in range(72):
        for x in range(48):
            sx, sy = x - bx, y - by
            inb = 0 <= sx < 48 and 0 <= sy < 72
            core = inb and 29 <= sy <= 44 and 19 <= sx <= 33 and f[x, y][3] and u[sx, sy][3]
            if core and sy >= 40 and f[x, y][:3] in SKIN: core = False
            if (inb and f[x, y] == d[sx, sy]) or core: p[x, y] = u[sx, sy]
            elif f[x, y][3]: p[x, y] = recolor(f[x, y][:3]) + (255,)
    return o, by
def make_ul(dlf, drf, dl0, dr0, h0, b0):
    hl, hy = head_layer(dlf, dl0, h0); bl, by = body_layer(drf, dr0, b0)
    top = 29 + by
    o = Image.new('RGBA', (48, 72), (0, 0, 0, 0)); p = o.load(); h = hl.load(); b = bl.load()
    for y in range(72):
        for x in range(48):
            if y >= top: p[x, y] = b[x, y]
            elif 0 <= x - HEAD_DX < 48: p[x, y] = h[x - HEAD_DX, y]
    return o
if __name__ == '__main__':
    H = Image.open('/home/user/bitterbloom/assets/sprites/player/hero0.png').convert('RGBA')
    W = Image.open('/home/user/bitterbloom/assets/sprites/player/hero0_walk.png').convert('RGBA')
    dl0 = H.crop((0, 72, 48, 144)); dr0 = H.crop((0, 144, 48, 216))
    print('dr==mirror(dl):', dl0.transpose(Image.FLIP_LEFT_RIGHT).tobytes() == dr0.tobytes())
    h0 = head0(dl0); b0 = body0(dr0)
    sets = [(H, [0, 1, 2, 3]), (W, range(8)), (H, [29, 30])]
    BG = (58, 62, 74, 255)
    out = Image.new('RGBA', (48 * 8, 72 * 2 * 3), BG)
    for i, (S, cols) in enumerate(sets):
        for j, c in enumerate(cols):
            dlf = row(S, 1, [c])[0]; drf = row(S, 2, [c])[0]
            u = make_ul(dlf, drf, dl0, dr0, h0, b0)
            out.paste(u, (j * 48, i * 144), u)
            ur = u.transpose(Image.FLIP_LEFT_RIGHT); out.paste(ur, (j * 48, i * 144 + 72), ur)
    out.resize((out.size[0] * 3, out.size[1] * 3), Image.NEAREST).save('xfer2.png')

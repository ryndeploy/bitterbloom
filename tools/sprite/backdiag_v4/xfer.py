from PIL import Image
import sys
sys.path.insert(0, '.')
from ul0 import build
SKIN = {(240,197,163),(225,185,154),(197,149,110),(161,117,79)}
GREY = [(21,23,37),(41,38,48),(62,57,64),(68,65,76),(76,73,85)]
def lum(c): return 0.3*c[0]+0.59*c[1]+0.11*c[2]
def recolor(c):
    if c in SKIN or c[0]-c[2] < 15: return c
    L = lum(c)               # 앞치마(황갈) → 바지/셔츠 회색
    i = min(4, max(0, int((L - 60) / 30)))
    return GREY[i]
def best_off(fr, ref, y0, y1, rng=3):
    a, b = fr.load(), ref.load(); best = (-1, 0, 0)
    for dy in range(-rng, rng+1):
        for dx in range(-rng, rng+1):
            s = 0
            for y in range(y0, y1):
                for x in range(4, 44):
                    xx, yy = x - dx, y - dy
                    if 0 <= xx < 48 and 0 <= yy < 72 and a[x, y][3] and a[x, y] == b[xx, yy]: s += 1
            if s > best[0]: best = (s, dx, dy)
    return best[1], best[2]
def make(fr, dl0, ul0):
    o = fr.copy(); p = o.load(); f = fr.load(); d = dl0.load(); u = ul0.load()
    hx, hy = best_off(fr, dl0, 4, 22)
    bx, by = best_off(fr, dl0, 30, 50)
    for y in range(72):
        for x in range(48):
            if y + 0 < 29 + hy:          # 머리 영역
                sx, sy = x - hx, y - hy
                if 14 <= sy < 29 and 0 <= sx < 48 and sx <= 29 and u[sx, sy] != d[sx, sy]:
                    p[x, y] = u[sx, sy]
                elif 14 <= sy < 29 and 0 <= sx < 48 and sx <= 29 and f[x, y][3] == 0 and d[sx, sy][3] == 0 and u[sx, sy][3]:
                    p[x, y] = u[sx, sy]
                continue
            sx, sy = x - bx, y - by
            inb = 0 <= sx < 48 and 0 <= sy < 72
            core = inb and 29 <= sy <= 44 and 13 <= sx <= 26 and f[x, y][3] and u[sx, sy][3]
            if core and sy >= 40 and f[x, y][:3] in SKIN: core = False   # 손은 남김
            if (inb and f[x, y] == d[sx, sy]) or core:
                p[x, y] = u[sx, sy]
            elif f[x, y][3]:
                c = recolor(f[x, y][:3]); p[x, y] = c + (255,)
    return o
def row(sheet, r, cols):
    return [sheet.crop((c*48, r*72, c*48+48, r*72+72)) for c in cols]
if __name__ == '__main__':
    H = Image.open('/home/user/bitterbloom/assets/sprites/player/hero0.png').convert('RGBA')
    W = Image.open('/home/user/bitterbloom/assets/sprites/player/hero0_walk.png').convert('RGBA')
    dl0 = H.crop((0, 72, 48, 144)); ul0 = build(dl0)
    sets = [row(H, 1, [0,1,2,3]), row(W, 1, range(0, 8)), row(H, 1, [29, 30])]
    n = max(len(s) for s in sets)
    out = Image.new('RGBA', (48*n, 72*2*len(sets)), (52,54,64,255))
    for i, s in enumerate(sets):
        for j, fr in enumerate(s):
            out.paste(fr, (j*48, i*144), fr)
            u = make(fr, dl0, ul0); out.paste(u, (j*48, i*144+72), u)
    out.resize((out.size[0]*3, out.size[1]*3), Image.NEAREST).save('xfer.png')

# 뒤-대각선 앉기 2프레임: 정지 자세(원화 윗줄) + 다리 흔들기(발만 1px 앞뒤)
from PIL import Image
OL = (24, 18, 30, 255)
def swing(base, side, dx):
    o = base.copy(); p = o.load(); b = base.load()
    L = side == 'bl'
    xs_all = [x for y in range(72) for x in range(48) if b[x, y][3]]
    ys_all = [y for y in range(72) for x in range(48) if b[x, y][3]]
    # 발: 맨 아래 5줄 중 바라보는 쪽 끝 9열 (엉덩이·손은 건드리지 않음)
    y0 = max(ys_all) - 4
    xa, xb = min(xs_all), max(xs_all)
    sel = [(x, y) for y in range(y0, 72) for x in range(48) if b[x, y][3] and ((x <= xa + 8) if L else (x >= xb - 8))]
    for k in sel: p[k] = (0, 0, 0, 0)
    for (x, y) in sel:
        nx = x + dx
        if 0 <= nx < 48: p[nx, y] = b[x, y]
    # 빈 윤곽 메우기
    q = o.copy().load()
    for y in range(72):
        for x in range(48):
            if q[x, y][3] == 0 and any(0 <= x+ddx < 48 and q[x+ddx, y][3] and q[x+ddx, y] != OL for ddx in (-1, 1)) and y >= y0:
                p[x, y] = OL
    return o
if __name__ == '__main__':
    out = {}
    for side, src in (('bl', 'blS.png'), ('br', 'brS.png')):
        a = Image.open(src).convert('RGBA')
        out[side] = [a, swing(a, side, -1 if side == 'bl' else 1)]
        for i, f in enumerate(out[side]): f.save(f'sit_{side}{i}.png')
    H = Image.open('/home/user/bitterbloom/assets/sprites/player/hero0.png').convert('RGBA')
    BG = (58, 62, 74, 255)
    fs = [H.crop((29*48, 72, 30*48, 144)), H.crop((29*48, 144, 30*48, 216))] + out['bl'] + out['br']
    big = Image.new('RGBA', (48*6, 72), BG)
    for i, f in enumerate(fs): big.paste(f, (i*48, 0), f)
    big = big.resize((48*6*5, 72*5), Image.NEAREST); small = big.resize((48*6*2, 72*2), Image.NEAREST)
    o = Image.new('RGBA', (big.width, big.height + small.height + 20), BG); o.paste(big, (0, 0)); o.paste(small, (0, big.height + 20))
    o.save('/tmp/claude-0/s/789478777992/hero_backsit.png')
    g = []
    for i in range(4):
        fr = Image.new('RGBA', (48*4, 72), BG)
        for k, f in enumerate([H.crop(((29 + i % 2)*48, 72, (30 + i % 2)*48, 144)), H.crop(((29 + i % 2)*48, 144, (30 + i % 2)*48, 216)), out['bl'][i % 2], out['br'][i % 2]]):
            fr.paste(f, (k*48, 0), f)
        g.append(fr.resize((48*4*4, 72*4), Image.NEAREST).convert('P', palette=Image.ADAPTIVE))
    g[0].save('/tmp/claude-0/s/789478777992/hero_backsit.gif', save_all=True, append_images=g[1:], duration=400, loop=0)

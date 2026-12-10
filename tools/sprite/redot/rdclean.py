# 다시 찍은 그림 정리: 바지의 갈색 얼룩 → 바지 회색, 외톨이 픽셀 제거, 외곽선 정리
from PIL import Image
from collections import Counter
OL = (24, 18, 30)
CLOTH = [(76,73,85),(70,69,84),(68,65,76),(62,57,64),(59,56,68),(51,49,61),(47,44,55),(41,38,48),(39,38,54),(32,31,43),(21,23,37),(14,14,19)]
def lum(c): return 0.3*c[0] + 0.59*c[1] + 0.11*c[2]
def clean(img, waist=46):
    o = img.copy(); p = o.load()
    for y in range(waist, 72):
        for x in range(48):
            c = p[x, y]
            if c[3] and c[:3] != OL and 10 < c[0] - c[2] < 32 and c[0] < 140:
                L = lum(c); p[x, y] = min(CLOTH, key=lambda q: abs(lum(q) - L)) + (255,)
    for _ in range(2):
        q = o.copy().load()
        for y in range(1, 71):
            for x in range(1, 47):
                c = q[x, y]
                if not c[3] or c[:3] == OL: continue
                nb = [q[x+1, y], q[x-1, y], q[x, y+1], q[x, y-1]]
                if all(n != c for n in nb):
                    cnt = Counter(n for n in nb if n[3] and n[:3] != OL)
                    if cnt:
                        v, k = cnt.most_common(1)[0]
                        if k >= 2: p[x, y] = v
    return o
if __name__ == '__main__':
    for k in ('bl', 'br'):
        clean(Image.open(f'rd_{k}.png').convert('RGBA')).save(f'rdc_{k}.png')
    H = Image.open('/home/user/bitterbloom/assets/sprites/player/hero0.png').convert('RGBA')
    fs = [H.crop((0,72,48,144)), H.crop((0,144,48,216)), Image.open('rdc_bl.png'), Image.open('rdc_br.png')]
    BG = (58,62,74,255)
    big = Image.new('RGBA', (48*4, 72), BG)
    for i, f in enumerate(fs): big.paste(f, (i*48, 0), f)
    big = big.resize((48*4*6, 72*6), Image.NEAREST); small = big.resize((48*4*2, 72*2), Image.NEAREST)
    out = Image.new('RGBA', (big.width, big.height + small.height + 20), BG); out.paste(big, (0, 0)); out.paste(small, (0, big.height + 20))
    out.save('/tmp/claude-0/s/789478777992/hero_4dir_redot.png')

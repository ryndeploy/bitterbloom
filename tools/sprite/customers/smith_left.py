# 대장장이 앞 왼쪽 모습: 시안의 머리는 한 줄도 빼지 않고 원래 칸 그대로, 키(64줄)는 몸에서만 줄인다. 얼굴 왼쪽 끝은 외곽선으로 잇는다
# 사용(저장소 루트): python tools/sprite/customers/smith_left.py 시안번호(0|1) 출력.png
import sys
import numpy as np
from PIL import Image
sys.path.insert(0, 'tools/sprite/customers')
from to_sprite import cells, drop, EDGE, FOOT, TALL

HEAD = {0: 28, 1: 29}            # 시안마다 머리(턱수염 끝까지) 줄 수
FACE = range(10, 23)             # 이마~볼: 왼쪽 끝 칸이 살색·갈색이면 외곽선으로 (흰자가 얼굴 끝까지 이어져 보이지 않게)


def main():
    i, dst = int(sys.argv[1]), sys.argv[2]; H = HEAD[i]
    a = cells(f'tools/sprite/customers/oai/cust_smith_design{i}.png')
    a = np.concatenate([a[:H], drop(a[H:], len(a) - TALL)])
    im = Image.fromarray(a.astype('uint8'), 'RGBA'); al = im.getchannel('A')
    q = im.convert('RGB').quantize(36, method=Image.Quantize.MEDIANCUT, kmeans=4, dither=Image.Dither.NONE).convert('RGBA'); q.putalpha(al)
    p = q.load()
    for y in range(q.height):
        for x in range(q.width):
            if not p[x, y][3]: p[x, y] = (0, 0, 0, 0)
            elif sum(p[x, y][:3]) < 105: p[x, y] = EDGE + (255,)
    for y in FACE: p[next(x for x in range(q.width) if p[x, y][3]), y] = EDGE + (255,)
    o = Image.new('RGBA', (48, 72)); o.paste(q, (24 - q.width // 2, FOOT + 1 - q.height)); o.save(dst); print(dst, o.getbbox())


if __name__ == '__main__': main()

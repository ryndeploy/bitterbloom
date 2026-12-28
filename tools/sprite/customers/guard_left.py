# 야간 경비병 앞 왼쪽 모습: 시안의 머리(투구~턱)는 한 줄도 빼지 않고 원래 칸 그대로, 키(64줄)는 몸에서만 줄인다
# 사용(저장소 루트): python tools/sprite/customers/guard_left.py 시안번호(0|1) 출력.png
import sys
import numpy as np
from PIL import Image
sys.path.insert(0, 'tools/sprite/customers')
from to_sprite import cells, drop, EDGE, FOOT, TALL

HEAD = {0: 29, 1: 29}            # 시안마다 머리(턱 끝까지) 줄 수
FACE = range(17, 28)             # 이마~볼: 왼쪽 끝 칸은 외곽선 (흰자가 얼굴 끝까지 이어져 보이지 않게)


def main():
    i, dst = int(sys.argv[1]), sys.argv[2]; H = HEAD[i]
    a = cells(f'tools/sprite/customers/oai/cust_guard_design{i}.png', True)
    a = np.concatenate([a[:H], drop(a[H:], len(a) - TALL)])
    im = Image.fromarray(a.astype('uint8'), 'RGBA'); al = im.getchannel('A')
    q = im.convert('RGB').quantize(48, method=Image.Quantize.MEDIANCUT, kmeans=4, dither=Image.Dither.NONE).convert('RGBA'); q.putalpha(al)
    p = q.load()
    for y in range(q.height):
        for x in range(q.width):
            if not p[x, y][3]: p[x, y] = (0, 0, 0, 0)
            elif sum(p[x, y][:3]) < 105: p[x, y] = EDGE + (255,)
    # 바깥에 닿은 밝은 회색 칸은 시안의 흰 배경이 섞인 것이라 지운다 (투구는 제외)
    air = lambda x, y: not (0 <= x < q.width and 0 <= y < q.height) or not p[x, y][3]
    for _ in range(2):
        gone = [(x, y) for y in range(H - 1, q.height) for x in range(q.width) if p[x, y][3] and min(p[x, y][:3]) > 95 and max(p[x, y][:3]) - min(p[x, y][:3]) < 26
                and any(air(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
        for x, y in gone: p[x, y] = (0, 0, 0, 0)
    for y in FACE: p[next(x for x in range(q.width) if p[x, y][3]), y] = EDGE + (255,)
    o = Image.new('RGBA', (48, 72)); o.paste(q, (24 - q.width // 2, FOOT + 1 - q.height)); o.save(dst); print(dst, o.getbbox())


if __name__ == '__main__': main()

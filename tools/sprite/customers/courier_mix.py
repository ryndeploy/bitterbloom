# 배달꾼 앞 왼쪽 모습 = 시안 1번(design0)의 머리 + 시안 2번(design1)의 몸  (사용자 지정: 얼굴형은 1번 도트 그대로)
# 머리는 한 줄도 빼지 않고 원래 칸 그대로, 키는 몸에서만 줄인다. 사용(저장소 루트): python tools/sprite/customers/courier_mix.py 출력.png
import sys
import numpy as np
from PIL import Image
sys.path.insert(0, 'tools/sprite/customers')
from to_sprite import cells, drop, EDGE, FOOT

D = 'tools/sprite/customers/oai/cust_courier_design'
CHIN = {24: (6, 22), 25: (7, 19), 26: (7, 17), 27: (9, 17), 28: (11, 15)}   # 머리 조각 아래쪽: 줄 → 살릴 칸 (목수건·셔츠 제외)
HEAD_DX = -1                                                                # 턱 가운데를 몸의 목수건 가운데에 맞춤
BODY = 27                                                                   # 몸은 시안 2번의 이 줄부터 (위 3줄은 목 뒤 목수건·멜빵만)


def flat(a, n):
    # 색 수 줄이기 (머리와 몸을 따로 해서 서로의 색이 섞이지 않게)
    im = Image.fromarray(a.astype('uint8'), 'RGBA'); m = a[..., 3] > 0; px = a[m][:, :3].astype('uint8')
    q = Image.fromarray(px[None], 'RGB').quantize(n, method=Image.Quantize.MEDIANCUT, kmeans=6, dither=Image.Dither.NONE).convert('RGB')
    a = a.copy(); a[m, :3] = np.asarray(q)[0]; return a


def main():
    h, b = flat(cells(D + '0.png')[:29], 26), flat(cells(D + '1.png')[24:], 30)
    b = np.concatenate([np.zeros((24, *b.shape[1:]), int), b])       # 줄 번호를 원래 그림과 같게
    e = (*EDGE, 255)
    h[18:24, 5] = e                                # 왼쪽 눈가: 반만 걸친 회색 칸 → 외곽선
    neck = b[24:BODY].copy(); neck[0, :18] = neck[1, :16] = 0; neck[2, :7] = 0
    body = drop(b[BODY:], 4)
    pad = 2; W = 34; top = 29 - 1                  # 턱선(28줄) 바로 아래부터 몸
    o = np.zeros((top + 1 + len(body), W, 4), int)
    def put(a, y, x):
        for (j, i) in zip(*np.where(a[..., 3] > 0)): o[y + j, x + i] = a[j, i]
    put(body, top + 1, pad); put(neck, top - 2, pad)
    for y in range(29):
        l, r = CHIN.get(y, (0, h.shape[1] - 1))
        for x in range(l, r + 1):
            if h[y, x, 3]: o[y, x + pad + HEAD_DX] = h[y, x]
    q = Image.fromarray(o.astype('uint8'), 'RGBA')
    c = Image.new('RGBA', (48, 72)); bb = q.getbbox(); q = q.crop(bb); c.paste(q, (24 - q.width // 2, FOOT + 1 - q.height)); p = c.load()
    for y in range(72):
        for x in range(48):
            if not p[x, y][3]: p[x, y] = (0, 0, 0, 0)
            elif sum(p[x, y][:3]) < 105: p[x, y] = e
    for x, y in ((27, 28), (29, 27), (15, 26), (15, 27), (15, 6), (32, 51)): p[x, y] = e   # 목 뒤 빈칸, 왼쪽 턱 옆·모자 왼쪽 끝·손 아래 외곽선
    p[16, 21] = p[15, 21]                                  # 왼눈 위 2×2 뭉침: 왼쪽 아래 갈색 칸 → 살색 (사용자 지정)
    c.save(sys.argv[1]); print(sys.argv[1], c.getbbox())


if __name__ == '__main__': main()

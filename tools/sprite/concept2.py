# 캐릭터 원화 2차 시안 (레퍼런스 픽셀 스타일: 어두운 1px 외곽선, 재질당 3~4단계 명암, 점 눈, 큰 손)
# 프레임 40x56, 발바닥 y=50. 3/4 시점(오른쪽 앞)
import sys
from PIL import Image

OUT = (20, 16, 28)

FACE = [
"dcbbctusssssssssst",
"dcbcsuusssksssksst",
"dcbcsuusssksssksst",
".dcbtussBssssssBs.",
".dcbdtusssssssmst.",
"..dcdttsssssssst..",
"......ttttttttt...",
]

HEAD = {
'A': [  # 덥수룩한 짧은 머리 + 정수리 뻗친 머리
"........dd........",
"......ddcd........",
"....dddccbddd.....",
"...dccbbbbbbccd...",
"..dcbbaaabbbbbcd..",
".dcbbaaabbbbbbbbd.",
".dcbbbbbbbbbbbbbcd",
"dcbbbbbbbcbbbbcbcd",
"dcbbbbbbcsbbbcsbcd",
"dcbbbcbctsbcbtsscd",
] + FACE,
'B': [  # 반다나 + 옆으로 넘긴 머리
"..................",
".....eeeeeeee.....",
"...eefffffffffe...",
"..effffffffffffg..",
".effffffffffffffg.",
"eeffffffffffffffgg",
"gggggggggggggggggh",
"hcbbbabbbbbcbbbbch",
"dcbbaabbcbsbbbcbcd",
"dcbbbbbcssssbcsscd",
] + FACE,
'C': [  # 앞머리 내린 둥근 머리
"..................",
"......ddddd.......",
"....ddcbbbbcdd....",
"...dcbbaaabbbcd...",
"..dcbaaaabbbbbcd..",
".dcbbaabbbbbbbbcd.",
".dcbbbbbbbbbbbbbcd",
"dcbbbbbbbbbbbbbbcd",
"dcbbbbbcbbbbcbbbcd",
"dcbbbbcbbcbbbcbbcd",
] + FACE,
}

BODY = [  # 24 x 26  (O = 안쪽 외곽선: 팔·몸통 경계, 옷깃)
"..........stu...........",
"......iiKwOsuOKjjl......",
"....iiiiKiwOOjLjjll.....",
"...iiiiiKKKKKKLLjjll....",
"...iiwiOiKKKKKLLLOjll...",
"...iiijOiKKKKKLLLOjll...",
"...iijjOiKKKKLLLLOjll...",
"...ijjjOjKKKLLLLMOjll...",
"...jjjlOjKKKKLLLMOlll...",
"...lllOONNNNNNNNNOOll...",
"...sssOOKKKKKLLLMMOOt...",
"..ssstuOKKMMMMMLMMOtuu..",
"..sttuuOKKLLLLMLMMOuuu..",
"..tutuuOKKKKKKKLMMOuOu..",
"...uuu.OKKKKLLLLMMO.....",
"........KKKKLLLLMM......",
"........NNNNNNNNNN......",
"........ppqq.qqrr.......",
"........ppqq.qqrr.......",
"........ppqq.qqrr.......",
"........ppqq..qrr.......",
".......ppqq...qrr.......",
".......pqqr...qrrr......",
"......xyyyz...xyyyz.....",
"......yyyyz...yyyyyz....",
".....zzzzz....zzzzzz....",
]

PALS = {
 # 공통: 피부
 '_skin': {'s': (255, 214, 182), 't': (232, 168, 136), 'u': (182, 112, 104), 'k': (32, 24, 44), 'B': (240, 112, 112), 'm': (170, 70, 80)},
 'A': {  # 남색 머리 · 흰 셔츠 · 남색 앞치마
   'a': (96, 108, 168), 'b': (56, 62, 112), 'c': (36, 38, 76), 'd': (24, 22, 48),
   'i': (250, 250, 246), 'w': (255, 255, 255), 'j': (198, 214, 222), 'l': (136, 150, 178),
   'K': (70, 110, 190), 'L': (48, 78, 150), 'M': (34, 52, 108), 'N': (24, 34, 74),
   'p': (98, 92, 118), 'q': (72, 64, 94), 'r': (50, 42, 68), 'x': (120, 76, 60), 'y': (78, 46, 42), 'z': (48, 28, 30),
 },
 'B': {  # 은발 · 파란 반다나 · 카키 앞치마 (기존 주인공을 새 스타일로)
   'a': (250, 252, 255), 'b': (204, 212, 230), 'c': (146, 154, 184), 'd': (92, 96, 132),
   'e': (126, 186, 255), 'f': (60, 124, 224), 'g': (38, 78, 168), 'h': (24, 44, 104),
   'i': (238, 236, 226), 'w': (255, 255, 255), 'j': (200, 200, 196), 'l': (140, 140, 156),
   'K': (210, 192, 128), 'L': (170, 148, 90), 'M': (124, 104, 66), 'N': (82, 66, 50),
   'p': (98, 92, 118), 'q': (72, 64, 94), 'r': (50, 42, 68), 'x': (120, 76, 60), 'y': (78, 46, 42), 'z': (48, 28, 30),
 },
 'C': {  # 갈색 머리 · 크림 셔츠 · 초록 앞치마
   'a': (196, 132, 92), 'b': (146, 86, 62), 'c': (102, 56, 50), 'd': (64, 34, 38),
   'i': (250, 242, 222), 'w': (255, 255, 255), 'j': (222, 206, 178), 'l': (160, 142, 132),
   'K': (96, 150, 108), 'L': (64, 112, 86), 'M': (42, 78, 68), 'N': (28, 52, 50),
   'p': (98, 92, 118), 'q': (72, 64, 94), 'r': (50, 42, 68), 'x': (120, 76, 60), 'y': (78, 46, 42), 'z': (48, 28, 30),
 },
}

def build(v, hx=11, hy=8, bx=8, by=24, W=40, H=56):
    cv = [['.'] * W for _ in range(H)]
    def blit(g, ox, oy):
        for y, r in enumerate(g):
            for x, c in enumerate(r):
                if c != '.': cv[oy + y][ox + x] = c
    blit(BODY, bx, by); blit(HEAD[v], hx, hy)
    out = [r[:] for r in cv]
    for y in range(H):
        for x in range(W):
            if cv[y][x] == '.':
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < W and 0 <= ny < H and cv[ny][nx] != '.': out[y][x] = 'O'; break
    pal = dict(PALS['_skin'])
    shadow = True; pal.update(PALS[v]); pal['O'] = OUT
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); px = im.load()
    for y in range(47, 53):
        for x in range(6, 34):
            if ((x - 19.5) / 13.5) ** 2 + ((y - 49.5) / 3.2) ** 2 <= 1: px[x, y] = (0, 0, 0, 70)
    for y in range(H):
        for x in range(W):
            c = out[y][x]
            if c != '.': px[x, y] = pal[c] + (255,)
    return im

if __name__ == '__main__':
    out = sys.argv[1]
    ims = [build(v) for v in 'ABC']
    W, H = 40 * 3, 56
    sheet = Image.new('RGBA', (W, H), (150, 150, 140, 255))
    for i, im in enumerate(ims): sheet.alpha_composite(im, (i * 40, 0))
    sheet.resize((W * 8, H * 8), Image.NEAREST).save(out)

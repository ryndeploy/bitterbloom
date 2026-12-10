# v4: 뒤-왼쪽 = 앞-오른쪽(dr) 몸 배치(가까운 팔·다리가 화면 왼쪽) + 왼쪽을 보는 뒤통수
from PIL import Image
from ul0 import build as build_head0
D = {'6': (24,18,30), '0': (1,1,1), '1': (197,149,110), '2': (240,197,163), '4': (41,38,48), '5': (68,65,76), '7': (225,185,154), '8': (21,23,37),
     '9': (161,117,79), 'a': (90,76,69), 'b': (4,3,3), 'c': (62,57,64), 'd': (76,73,85), 'e': (159,130,93), 'f': (8,9,10), 'g': (190,161,117),
     'h': (104,92,80), 'i': (122,108,94), 'j': (138,122,103), 'k': (14,14,19), 'l': (6,5,4), '#': (1,1,1)}
HEAD_DX = 4
BODY = [
 (29, 16, "68dd5c484484c5466"),
 (30, 14, "66cdddcdccdcc5c48d6"),
 (31, 14, "6cddd4cddcdccc5c4d6"),
 (32, 13, "6dd5dd4cddccdcc5c4c6"),
 (33, 13, "6dddddd8cddccdcc5c856"),
 (34, 13, "6dddd5ddcddcc5cc54#d6"),
 (35, 13, "6ddddc4dcdcc5cc5c4#4#6"),
 (36, 12, "64ddddc8dcdcc5ccc54#cd6"),
 (37, 12, "6ccddd48dccdc5cc5c4#446"),
 (38, 12, "65cddc#k4cdcc5cc5c4#88d6"),
 (39, 11, "685ddd4#4kcdcc5cc5c4k8dd6"),
 (40, 10, "6488cdd4#4kcdc5ccd5c45#c46"),
 (41, 10, "6cdd44c88bkc5ceg5gec4544k6"),
 (42, 10, "6ccddddc4l5c5egjajge54#816"),
 (43, 11, "6ccdddc4#eeeaehiheaee#126"),
 (44, 11, "6b8444##k4c5caaeaa5c4#126"),
 (45, 11, "611111#8c4c5c4eaec545#916"),
 (46, 11, "622229l8c5c5c4e5jc544l96"),
 (47, 11, "6122229#cc5c5ca5ec5c4#6"),
 (48, 11, "6122211bc5c5c5e4e5c546"),
 (49, 11, "6122711#cc5c5ca5ac5446"),
 (50, 12, "6611#8kccdc5c55454846"),
 (51, 14, "6#84ccdc5c554548446"),
 (52, 15, "64ccdc585c54548446"),
 (53, 15, "6cccdc585c54544846"),
 (54, 15, "6ccdcc5665c5454846"),
 (55, 14, "6cccdc56..6c5454846"),
 (56, 14, "6cccdc56..6c545846"),
 (57, 14, "6ccdc56...65c4846"),
 (58, 14, "6ccdc56....65c4846"),
 (59, 14, "68cdc56....685c4546"),
 (60, 13, "6c4cd56.....684c5486"),
 (61, 13, "64cdc5#6....66dc4586"),
 (62, 14, "64dc486......64d486"),
 (63, 14, "64dd486.......6666"),
 (64, 14, "65dd46"),
 (65, 14, "65dc486"),
]
def paint(img, rows, pal):
    p = img.load()
    for y, x0, s in rows:
        for i, ch in enumerate(s):
            x = x0 + i + 2
            p[x, y] = (0, 0, 0, 0) if ch == '.' else pal[ch] + (255,)
def body0(dr):
    o = dr.copy(); paint(o, BODY, D); return o
def compose(dlf, head_ul0, body_img, top):
    """dlf 머리(위쪽) + 뒷모습 몸. top: 이 행 아래는 몸"""
    o = Image.new('RGBA', (48, 72), (0, 0, 0, 0)); p = o.load(); b = body_img.load(); h = head_ul0.load()
    for y in range(72):
        for x in range(48):
            if y >= top: p[x, y] = b[x, y]
            else:
                sx = x - HEAD_DX
                if 0 <= sx < 48: p[x, y] = h[sx, y]
    return o
if __name__ == '__main__':
    H = Image.open('/home/user/bitterbloom/assets/sprites/player/hero0.png').convert('RGBA')
    dl = H.crop((0, 72, 48, 144)); dr = H.crop((0, 144, 48, 216))
    ul = compose(dl, build_head0(dl), body0(dr), 29)
    ul.save('ul1_raw.png')
    ur = ul.transpose(Image.FLIP_LEFT_RIGHT); up = H.crop((0, 216, 48, 288))
    out = Image.new('RGBA', (48 * 5, 72), (52, 54, 64, 255))
    for i, f in enumerate((ul, ur, dl, dr, up)): out.paste(f, (i * 48, 0), f)
    out.resize((48 * 5 * 5, 72 * 5), Image.NEAREST).save('ul1.png')

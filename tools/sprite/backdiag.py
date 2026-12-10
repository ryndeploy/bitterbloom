# 뒤-대각선(ul/ur) 프레임 생성기 v3
# 앞-왼쪽(dl) 프레임의 자세·실루엣을 그대로 두고, 머리·몸통 안쪽을 손으로 찍은 뒷모습으로 바꾼다.
#  - HEAD/BODY: 서기 0번 프레임 기준 픽셀 그림 (열은 dump 좌표, 실제 x = +2)
#  - make(): 다른 프레임은 머리/몸통 위치 차이를 찾아 같은 그림을 옮겨 붙이고, 바뀐 부분(다리·물건)은 앞치마색만 바지색으로
# ur 은 ul 의 좌우 반전.
from PIL import Image
A = {'#': (24,18,30), 'c': (1,1,1), '2': (248,238,225), '6': (219,205,191), '1': (211,199,187), '4': (178,160,133), '5': (159,147,139), '7': (138,122,103), '9': (122,108,94), 'a': (104,92,80),
     'j': (62,72,107), 'k': (46,52,79), 'h': (25,34,66), 'g': (21,23,37), 'i': (14,14,19), 'n': (240,197,163), 'q': (225,185,154), 'l': (197,149,110), 'm': (161,117,79), 'p': (41,38,48), 'B': (76,73,85), 'C': (62,57,64), 'N': (68,65,76), 'P': (41,38,48), 'E': (21,23,37)}
B = {'#': (24,18,30), '1': (240,197,163), '2': (161,117,79), '3': (1,1,1), '4': (225,185,154), '5': (41,38,48), '6': (21,23,37), '7': (197,149,110), '8': (4,3,3), '9': (68,65,76),
     'a': (90,76,69), 'b': (76,73,85), 'c': (62,57,64), 'd': (159,130,93), 'e': (8,9,10), 'f': (190,161,117), 'g': (104,92,80), 'h': (122,108,94), 'i': (138,122,103), 'j': (14,14,19), 'k': (6,5,4)}
# (행, 시작 열, 문자열) — 열은 dump 좌표(실제 x = +2)
HEAD = [
 (14, 6, "#4655215522266111115455599#"),
 (15, 6, "##jjjj26611552226611545ic#"),
 (16, 8, "#kkkjjjj5262111545599gh#"),
 (17, 8, "#kkkkkkkjjjjjjjkjjkhghh#"),
 (18, 8, "#hhhkkkkkkkkkkkjjkjhkhih###"),
 (19, 8, "#9qlhhhhkkkkkkkkjkhhhhchkjc#"),
 (20, 8, "##nqm799hhhhhhhghkhghchhghjc#"),
 (21, 10, "#qm9a9a9a9a9ajkkha9##jjc###"),
 (22, 11, "#l5495445954jhkh9#..#j#"),
 (23, 11, "#m44a4445a44khkha#...##"),
 (24, 11, "#m57a5579a57ahah#"),
 (25, 11, ".#aaa579aa79aaa#"),
 (26, 11, "..#mmla9lmlam#."),
 (27, 12, "..#mmllllmm###"),
 (28, 13, "#ENBBBNNBNCPE#"),
]
BODY = [
 (29, 11, "##65c9bbb99c56966#"),
 (30, 11, "#bb966555665 9cc9c##".replace(' ', '')),
 (31, 11, "#bbb9c9b9cc9c5bbbc#"),
 (32, 11, "#cbb99c9b9cc56bb9bb#"),
 (33, 10, "#96bb9cc9b9c56bbbbbb#"),
 (34, 10, "#b3bbb9cc95c95b9bbbb#"),
 (35, 9, "#353bb9ccc95cc95cbbbb#"),
 (36, 9, "#bc3b99cc5c5cc96cbbbb5#"),
 (37, 9, "#553b9cc5cc5c9c65bbbcc#"),
 (38, 8, "#b6639 9c5cc95cc5j3cbbc9#".replace(' ', '')),
 (39, 8, "#bb6j9cc5c9c5c5j535bbb96#"),
 (40, 8, "#5c3cc5cc5cc5c5j535bbc665#"),
 (41, 8, "#j55j5c5ccdf5fdj866c55bbc#"),
 (42, 8, "#7635c5c5dfiaifdk5cbbbbcc#"),
 (43, 8, "#173addddadghgda35cbbbcc#"),
 (44, 8, "#173d59c56aadaa6j3355568#"),
 (45, 8, "#723d5c9c56dad65663777 77#".replace(' ', '')),
 (46, 9, "#2kd5cc9c5d5i5c56k21111#"),
 (47, 10, "#3a5c9cc5a5d5c5321111 7#".replace(' ', '')),
 (48, 11, "#d65c9c5d5a5c58771117#"),
 (49, 11, "#d5c9c55a55cc53774117#"),
 (50, 11, "#a5c99c65c9c56j6377##"),
 (51, 11, "#d5c9cc56c9cc5j563#"),
 (52, 11, "#d5c9c55j5c9c5655#"),
 (53, 11, "#d5c9cc5j5c9cc56c#"),
 (54, 11, "#a65cc56j##jc5jc6#"),
 (55, 11, "#a5c9c56#..#c56j5c#"),
 (56, 12, "#a5c9c6#..#c5695c#"),
 (57, 13, "#a5c96#...#5c95c#"),
 (58, 12, "#5c9c56#...#5c99c#"),
 (59, 11, "#c995566#...#65996#"),
]
def build(dl):
    o = dl.copy(); p = o.load()
    for rows, pal in ((HEAD, A), (BODY, B)):
        for y, x0, s in rows:
            for i, ch in enumerate(s):
                x = x0 + i + 2
                if ch == '.': p[x, y] = (0, 0, 0, 0)
                else: p[x, y] = pal[ch] + (255,)
    # 오른쪽 다리 60~61행의 갈색(앞치마 그림자) → 바지색
    for y in (60, 61):
        for x in range(24, 32):
            c = p[x, y]
            if c[3] and c[:3] in ((90,76,69), (104,92,80)): p[x, y] = (68,65,76,255)
    return o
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
    import sys
    src = sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites/player/hero0.png'
    H = Image.open(src).convert('RGBA')
    dl0 = H.crop((0, 72, 48, 144)); ul0 = build(dl0)
    ul0.save(sys.argv[2] if len(sys.argv) > 2 else 'ul0_preview.png')

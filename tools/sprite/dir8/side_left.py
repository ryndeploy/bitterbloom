# 왼쪽 측면(정지): 원작 앞-왼쪽 그림의 픽셀을 크기 그대로 쓰고, 얼굴·몸통·다리를 옆모습으로 직접 찍음
from PIL import Image
LEG = {'#': (24,18,30), '1': (211,199,187), '2': (248,238,225), '3': (4,3,3), '4': (178,160,133), '5': (159,147,139), '6': (219,205,191),
       '7': (138,122,103), '8': (6,5,4), '9': (122,108,94), 'a': (104,92,80), 'b': (76,73,85), 'c': (1,1,1), 'd': (68,65,76), 'e': (62,57,64),
       'f': (8,9,10), 'g': (21,23,37), 'h': (25,34,66), 'i': (14,14,19), 'j': (62,72,107), 'k': (46,52,79), 'l': (197,149,110), 'm': (161,117,79),
       'n': (240,197,163), 'o': (30,22,28), 'p': (41,38,48), 'q': (225,185,154), 'r': (90,76,69), 's': (159,130,93), 't': (190,161,117)}
ROWS = {
 # 얼굴: 앞쪽(왼쪽) 끝에 눈 하나·코·턱, 가운데 귀, 뒤쪽은 반다나
 21: (12, "#nnoonnnlaakkhkghh#"),
 22: (12, "#nnccnnnlacchkhhgc#"),
 23: (12, "#nnc2nnnnclmchkhgc#"),
 24: (11, "#nnnnnnnnnncqmckhhg#"),
 25: (12, "#nnnnnnnqnccl hhg#".replace(' ', '')),
 26: (13, "#mnnnnnqqnllghh#"),
 27: (13, "#nnnnqqllnlmc##"),
 28: (14, "####mlnnlmc#"),
 # 몸통: 앞(왼쪽) 앞치마 가슴판 옆선, 가운데 가까운 팔, 뒤(오른쪽) 셔츠 등
 29: (14, "#gpclnlcbddp##"),
 30: (13, "#stpbbbbbddep#"),
 31: (13, "#tspbbbbddpedp#"),
 32: (13, "#tspbbbddepeep#"),
 33: (13, "#tspbbbddepedp#"),
 34: (13, "#ttpbbdddepedp#"),
 35: (13, "#tspbbbddepedp#"),
 36: (13, "#tspbbdddepeep#"),
 37: (13, "#tspbbbddeppdp#"),
 38: (13, "#tsppbbddepedp#"),
 39: (13, "#tspbbbddepedp#"),
 40: (13, "#tspbdbddepedp#"),
 41: (13, "#tspbbddeprsap###"),
 42: (13, "#tspbddeepststsa#"),
 43: (13, "#tspgggggpasasts#"),
 44: (13, "#ttslnnlmpersas#"),
 45: (13, "#ttslnnnmpepsr#"),
 46: (13, "#ttslnnlmpepas#"),
 47: (13, "#ttslmmcppepsr#"),
 48: (13, "#tts#cccppedpp#"),
 49: (13, "#tts7pddeddpep#"),
 50: (13, "#tts7pdbeddpep#"),
 51: (13, "#tts7pdbedepep#"),
 52: (13, "#tts7pdbeddpep#"),
 53: (13, "#tts7pdbedepp#"),
 54: (13, "#tts7pdbedepp#"),
 55: (13, "#tts7pdbedepp#"),
 56: (13, ".#ts7pdbedepp#"),
 57: (14, "#s7apdbedepp#"),
 58: (14, ".###pdbegepp#"),
 59: (17, "#pdbep#ep#"),
 60: (17, "#pdbep#gp#"),
 61: (17, "#pdbep#gp#"),
 62: (17, "#pdbep#pg#"),
 63: (16, "##gbbdp#pg#"),
 64: (14, "##pbbbbdpg#gp#"),
 65: (13, "#pbbbbbddpgg#g#"),
 66: (13, "#ggggggggggg###"),
 67: (13, "#############"),
}
def widen(rows):
    out = {}
    for y, (x0, st) in rows.items():
        if 30 <= y <= 58 and x0 <= 24 < x0 + len(st):
            i = 24 - x0
            st = st[:i] + st[i] + ('e' if st[i] in 'bd' else st[i]) + st[i:]
        out[y] = (x0, st)
    return out
ROWS = widen(ROWS)
def thin_bib(rows):
    """가슴판은 옆에서 얇은 선(1px)만, 치마 부분(44행~)은 2px"""
    out = {}
    for y, (x0, st) in rows.items():
        if 30 <= y <= 43 and x0 <= 15 < x0 + len(st):
            l = list(st); l[15 - x0] = 'p'; st = ''.join(l)
        out[y] = (x0, st)
    return out
ROWS = thin_bib(ROWS)
ROWS.update({
 59: (17, "#pdbep#epp#"),
 60: (17, "#pdbep#gpp#"),
 61: (17, "#pdbep#gpp#"),
 62: (17, "#pdbep#ppg#"),
 63: (16, "##gbbdp#bpg#"),
 64: (14, "##pbbbbdpg#bdp#"),
 65: (13, "#pbbbbbddpgg#dg#"),
 66: (13, "#ggggggggggg#gg#"),
 67: (13, "################"),
})
def build(H):
    dl = H.crop((0, 72, 48, 144)); p0 = dl.load()
    o = Image.new('RGBA', (48, 72), (0, 0, 0, 0)); p = o.load()
    for y in range(0, 21):                     # 머리 위쪽(머리카락·머리띠·꼬리)은 원작 그대로
        for x in range(48):
            if p0[x, y][3]: p[x, y] = p0[x, y]
    for y in (21, 22, 23):                     # 머리띠 꼬리(뒤쪽)는 원작 그대로
        for x in range(31, 40):
            if p0[x, y][3]: p[x, y] = p0[x, y]
    for y, (x0, s) in ROWS.items():
        for i, ch in enumerate(s):
            if ch != '.': p[x0 + i, y] = LEG[ch] + (255,)
    return o
if __name__ == '__main__':
    import sys
    H = Image.open('assets/sprites/player/hero0.png').convert('RGBA')
    build(H).save(sys.argv[1] if len(sys.argv) > 1 else '/tmp/side_left.png')

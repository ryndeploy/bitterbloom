# 떠돌이 학자 앞 왼쪽 모습 (시안 2번 = design1): 머리·얼굴은 to_sprite.py 로 바꾼 도트를 한 칸도 고치지 않고 그대로 쓰고,
# 목 아래(27줄~)만 아래 글자판으로 다시 찍는다 → 부푼 소매를 누르고, 어깨를 비스듬히 내리고, 허리띠·책의 섞인 점을 없앤다
# 사용(저장소 루트): python tools/sprite/customers/scholar_left.py 출력.png
import subprocess, sys
from PIL import Image

PAL = {
    '#': (24, 18, 30),
    'a': (108, 72, 106), 'b': (88, 60, 90), 'c': (70, 48, 74), 'd': (50, 36, 56),                        # 외투
    't': (198, 174, 132), 'u': (166, 144, 108), 'v': (124, 104, 78), '1': (252, 240, 222), '2': (222, 200, 166),   # 조끼·목 장식
    'k': (252, 196, 146), 'l': (238, 178, 130), 'm': (212, 142, 96),                                     # 손
    'q': (146, 94, 58), 'r': (108, 70, 44), 's': (78, 50, 34), 'z': (50, 34, 28), 'g': (236, 204, 136),  # 가죽·책장·버클
    'p': (92, 76, 60), 'o': (70, 57, 44), 'i': (52, 42, 36),                                             # 바지
    'w': (128, 100, 88), 'x': (94, 70, 64),                                                              # 소맷단
}
# 줄: 9~40칸. 빈칸 = 시안 그대로, '.' = 투명
BODY = {
    27: '.....#b',
    28: '....#cb#',
    29: '...#cbbd21221112dabbbdcb#',
    30: '...#bab#212u1122dabbbdcbaabc#...',
    31: '..#cbac#2112u222dabbddcbaabc#...',
    32: '..#bbdb#tu2112uvdabbbdcbaaabc#..',
    33: '..#bbdb#ttu12uuvdabbdcbcaaabc#..',
    34: '..#bbdb#tttvutuvdabbdcbdaabbc#..',
    35: '.#cbbdb#tttvttuvdabdccbdaabbbc#.',
    36: '.#cb#b#ttttsttuvdabdbbb#aabbbc#.',
    37: '.#cb#b#ttttvttuvdbdcbbb#aabbcc#.',
    38: '.#cb#b#ttttsttuvdddbbbc#abbccc#.',
    39: '#wwx#b#ttttvtuuvdcbbbbc#bbccbc#.',
    40: '#wwx#b#tttuvuuuvdcbbbcc#abcbbc#.',
    41: '#xxx#b#rrgqrrrssdcbbbcc#abbbcd#.',
    42: '.#kl#b#ssqzssszzdcsbbsc#abbbcd#.',
    43: '.#kl#b#ttuvtuuvvdzzzzzz#bbbbcd#.',
    44: '.#km#b#uuv#uuvv##gqrrrs#wwwwxx#.',
    45: '.#lm#b#oppooipoo#grrrrs#wwwwxx#.',
    46: '..##cb#oppoizpoo#gzzzzz#wwwxxx#.',
    47: '...#cb#oppoizpoo#grrrrs##kkkll#.',
    48: '...#cb#oppoizpoo#gsssss##kkkll#.',
    49: '..#cbb#oppoi#poo#zzzzzzc#kllm#..',
    50: '..#abb#oppoi#poo#abbbcccd####...',
    51: '..#abb#oppoi#poo#abbbbcccccc#...',
    52: '..#abb#oppoi#poo#abbbbcbbbcc#...',
    53: '..#abb#oppoi#poo#abbbcbbbbcc#...',
    54: '..#bbc#opooi#poo#abbbcbbbbbc#...',
    55: '...####ooooi#ooo#abbcbbbbbcc#...',
    56: '.......#oooi##oi#abbcbbbbcc#....',
    57: '........#rsssz###bccccbbccd#....',
    58: '........#rzssz##cccd#######.....',
    59: '.......#rrzssz#######sssz#......',
    60: '.....##qrrsszz#..#rrsssz#.......',
    61: '....#qqrrssz##...#rzrssz#.......',
    62: '....#rrsssz#.....#rrzssz#.......',
    63: '.....######.....#qrzrssz#.......',
    64: '...............#qqrrssz#........',
    65: '...............#qrrsssz#........',
    66: '...............#rssszz#.........',
    67: '................######..........',
}


def main():
    dst = sys.argv[1]
    subprocess.run([sys.executable, 'tools/sprite/customers/to_sprite.py', 'tools/sprite/customers/oai/cust_scholar_design1.png', dst], check=True)
    o = Image.open(dst).convert('RGBA'); p = o.load()
    for y, row in BODY.items():
        for i, c in enumerate(row):
            if c != ' ': p[9 + i, y] = PAL[c] + (255,) if c != '.' else (0, 0, 0, 0)
        if len(row) == 32:
            for x in (*range(0, 9), *range(41, 48)): p[x, y] = (0, 0, 0, 0)
    o.save(dst); print(dst, o.getbbox())


if __name__ == '__main__': main()

# 승인된 hero0 대각선 → hero1·hero2 (세 캐릭터는 모양이 같고 앞치마 색만 다름)
# 원작에서 세 캐릭터의 뒷모습 프레임은 칸 하나까지 같음(앞치마가 안 보이고 허리 리본은 공통 황갈색).
# 그래서 대각선도 hero0 그대로 쓰고, 대각선에서만 보이는 왼쪽 다리 옆 앞치마 가장자리(17열 50~55행)만
# 원작 앞 왼쪽 프레임의 앞치마 색 대응으로 바꿈. 뒤 오른쪽은 좌우 반전.
# 실행: python3 tools/sprite/dir8/recolor.py
from collections import defaultdict, Counter
from PIL import Image
APRON_EDGE = [(17, y) for y in range(49, 57)]

def apron_map(src, dst, row=1):
    a = Image.open(src).convert('RGBA').load(); b = Image.open(dst).convert('RGBA').load()
    m = defaultdict(Counter)
    for c in range(31):
        for y in range(28, 72):
            for x in range(48):
                X, Y = c * 48 + x, row * 72 + y
                if a[X, Y][3] and a[X, Y] != b[X, Y]: m[a[X, Y][:3]][b[X, Y][:3]] += 1
    return {k: v.most_common(1)[0][0] for k, v in m.items()}

def nearest_key(m, c):
    return min(m, key=lambda k: sum((u - v) ** 2 for u, v in zip(k, c)))

if __name__ == '__main__':
    O = 'tools/sprite/dir8/out/'
    for i in (1, 2):
        m = apron_map('assets/sprites/player/hero0.png', f'assets/sprites/player/hero{i}.png')
        im = Image.open(O + 'still_6_back_left.png').convert('RGBA'); p = im.load()
        for x, y in APRON_EDGE:
            c = p[x, y][:3]
            if p[x, y][3] and c[0] - c[2] > 25: p[x, y] = m.get(c, m[nearest_key(m, c)]) + (255,)
        im.save(O + f'hero{i}_still_6_back_left.png')
        im.transpose(Image.FLIP_LEFT_RIGHT).save(O + f'hero{i}_still_8_back_right.png')

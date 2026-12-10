# 후면 좌·우 대각선 정지 원화: OpenAI 그림(oai/back_left_gen.png)을 48×72 원작 격자로 옮긴 뒤 정리
# 후면 우 대각선은 원작 규칙(앞 우 대각선 = 앞 좌 대각선 좌우 반전)과 같게 좌우 반전으로 만듦
# 실행: python3 tools/sprite/dir8/back_oai.py  (저장소 최상위에서)
import sys
from collections import Counter
from PIL import Image
sys.path.insert(0, 'tools/sprite/dir8')
from oai_redot import redot, drop_specks, fix_outline, to_foot

def lum(c): return sum(c[:3])
def greyish(c): return abs(c[0]-c[1]) < 20 and c[2] >= c[0] - 8  # 푸른 회색만 (앞치마 끈의 황갈색 제외)

def clean_specks(o, y_from=23):
    # 머리 아래에서, 주변과 같은 색이 하나도 없고 주변보다 훨씬 밝은 회색 점을 주변 색으로 바꿈
    p = o.load(); w, h = o.size; fix = []
    for y in range(y_from, h):
        for x in range(w):
            c = p[x, y]
            if not c[3] or not greyish(c): continue
            nb = [p[x+dx, y+dy] for dx in (-1, 0, 1) for dy in (-1, 0, 1) if (dx or dy) and 0 <= x+dx < w and 0 <= y+dy < h and p[x+dx, y+dy][3]]
            if not nb or any(n == c for n in nb): continue
            n4 = sorted(lum(p[x+dx, y+dy]) for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)) if 0 <= x+dx < w and 0 <= y+dy < h and p[x+dx, y+dy][3])
            if n4 and lum(c) - n4[len(n4)//2] > 150:
                fix.append((x, y, Counter(nb).most_common(1)[0][0]))
    for x, y, c in fix: p[x, y] = c
    return o, len(fix)

DARKER = {(179, 160, 132): (146, 128, 103), (146, 128, 103): (122, 108, 94)}
def soften_apron_edge(o, x=16, rows=range(48, 56)):
    # 왼쪽 다리 옆 앞치마 가장자리가 막대기처럼 튀지 않게 한 단계 어둡게
    p = o.load()
    for y in rows:
        c = p[x, y][:3]
        if p[x, y][3] and c in DARKER: p[x, y] = DARKER[c] + (255,)
    return o

if __name__ == '__main__':
    o = redot('tools/sprite/dir8/oai/back_left_gen.png')
    o = drop_specks(o)
    o, n = clean_specks(o)
    o = soften_apron_edge(o)
    # 턱선 바깥의 회청색 두 칸(대각선으로 붙어 있어 위 규칙에 안 걸림) → 외곽선
    q = o.load(); q[16, 24] = (24, 18, 30, 255); q[17, 25] = (14, 15, 23, 255)
    o = to_foot(fix_outline(o))
    o.save('tools/sprite/dir8/out/still_6_back_left.png')
    o.transpose(Image.FLIP_LEFT_RIGHT).save('tools/sprite/dir8/out/still_8_back_right.png')
    print('정리한 점', n)

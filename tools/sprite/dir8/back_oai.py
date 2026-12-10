# 후면 좌·우 대각선 정지 원화: OpenAI 그림(oai/back_left_gen.png)을 48×72 원작 격자로 옮긴 뒤 정리
# 후면 우 대각선은 원작 규칙(앞 우 대각선 = 앞 좌 대각선 좌우 반전)과 같게 좌우 반전으로 만듦
# 실행: python3 tools/sprite/dir8/back_oai.py  (저장소 최상위에서. 기본=머리 볼륨 수정판, v1=첫 승인본, resample=이전 방식)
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

N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))
def tidy_edge(o, hair_until=19, rounds=3):
    # 테두리 정리: 몸·팔·발에서 1칸만 붙어 튀어나온 점은 지우고, 3면이 막힌 홈은 외곽선으로 메움
    # 머리카락 끝(hair_until 행 위)의 뾰족한 돌기는 원작에도 있는 모양이라 남김
    p = o.load(); w, h = o.size; n = 0
    op = lambda x, y: 0 <= x < w and 0 <= y < h and p[x, y][3] > 0
    for _ in range(rounds):
        cut = [(x, y) for y in range(hair_until, h) for x in range(w) if op(x, y) and sum(op(x+dx, y+dy) for dx, dy in N4) <= 1]
        fill = [(x, y) for y in range(h) for x in range(w) if not op(x, y) and sum(op(x+dx, y+dy) for dx, dy in N4) >= 3]
        if not cut and not fill: break
        for x, y in cut: p[x, y] = (0, 0, 0, 0)
        for x, y in fill: p[x, y] = (24, 18, 30, 255)
        n += len(cut) + len(fill)
    return o, n

def smooth_silhouette(o, y_from=19, rounds=2):
    # 몸 실루엣을 3×3 다수결로 다듬어 계단식으로 튀어나온 점선을 없앰
    # 새로 채워지는 칸은 외곽선 색, 빠지는 칸은 투명. 머리카락(y_from 위)은 그대로 둠
    p = o.load(); w, h = o.size; n = 0
    for _ in range(rounds):
        op = [[p[x, y][3] > 0 for x in range(w)] for y in range(h)]
        ch = []
        for y in range(y_from, h - 1):
            for x in range(1, w - 1):
                k = sum(op[y+dy][x+dx] for dx in (-1, 0, 1) for dy in (-1, 0, 1))
                if op[y][x] and k <= 3: ch.append((x, y, (0, 0, 0, 0)))
                elif not op[y][x] and k >= 6: ch.append((x, y, (24, 18, 30, 255)))
        for x, y, c in ch: p[x, y] = c
        n += len(ch)
        if not ch: break
    return o, n

def close_inward(o, y_from=19):
    # 테두리에 드러난 밝은 회색(셔츠·바지) 칸은 바깥에 외곽선을 덧대지 않고 그 칸을 외곽선으로 바꿈
    # (바깥에 덧대면 지운 돌기가 다시 생김)
    p = o.load(); w, h = o.size
    op = lambda x, y: 0 <= x < w and 0 <= y < h and p[x, y][3] > 0
    ch = [(x, y) for y in range(y_from, h) for x in range(w)
          if op(x, y) and sum(p[x, y][:3]) > 120 and greyish(p[x, y]) and any(not op(x+dx, y+dy) for dx, dy in N4)]
    for x, y in ch: p[x, y] = (24, 18, 30, 255)
    return o

def build_bighead():
    # 머리 볼륨 수정판(사용자 요청: 앞 왼쪽과 같은 머리 크기·둥근 뒤통수): oai/hero_bh_gen2.png
    import oai_redot
    from check import palette
    from oai_native import native, drop_lines
    oai_redot.PAL = sorted(palette('assets/sprites/player/hero0.png'))
    o = native('tools/sprite/dir8/oai/hero_bh_gen2.png'); p = o.load()
    ys = [y for y in range(72) if any(p[x, y][3] for x in range(48))]
    xs = [x for x in range(48) if any(p[x, y][3] for y in range(72))]
    nr = len(ys) - 64; nc = round(len(xs) * nr / len(ys))     # 원작 뒷모습 키 64줄(4~67행)
    o, dr, dc = drop_lines(o, n_rows=nr, n_cols=nc, keep_rows=set(ys[:4] + ys[-6:]), keep_cols=set(xs[:5] + xs[-5:]),
                           gap=max(3, len(ys) // (nr + 1) - 2))
    o = to_foot(fix_outline(o)); p = o.load()
    # 외톨이 점: 매듭 꼬리 옆 흰 점, 은발 속 갈색 점 → 주변에서 가장 많은 색
    for x, y in ((34, 23), (13, 8)):
        nb = [p[x+a, y+b] for a in (-1, 0, 1) for b in (-1, 0, 1) if (a or b) and p[x+a, y+b][3]]
        p[x, y] = Counter(nb).most_common(1)[0][0]
    print('뺀 줄', dr, '뺀 열', dc)
    return o

def build_native():
    # 현재 방식(사용자 선택): OpenAI 그림을 그 그림의 픽셀 칸 그대로 읽고(축소 재샘플링 없음),
    # 원작 키·머리 폭에 맞추려고 옆 줄과 거의 같은 줄 4개·열 2개만 통째로 뺀 뒤, 끊긴 외곽선 계단만 이음
    from oai_native import native, drop_lines
    o = native('tools/sprite/dir8/oai/back_left_gen.png'); p = o.load()
    ys = [y for y in range(72) if any(p[x, y][3] for x in range(48))]
    xs = [x for x in range(48) if any(p[x, y][3] for y in range(72))]
    o, dr, dc = drop_lines(o, keep_rows=set(ys[:4] + ys[-6:]), keep_cols=set(xs[:5] + xs[-5:]), gap=5)
    print('뺀 줄', dr, '뺀 열', dc)
    return to_foot(fix_outline(o))

def build_resample():
    # 이전 방식(보관용): 63줄 배율로 다시 샘플링 후 테두리 정리
    o = redot('tools/sprite/dir8/oai/back_left_gen.png')
    o = drop_specks(o)
    o, n = clean_specks(o)
    o = soften_apron_edge(o)
    q = o.load(); q[16, 24] = (24, 18, 30, 255); q[17, 25] = (14, 15, 23, 255)
    o = fix_outline(o)
    o, t = tidy_edge(o)
    o, t2 = smooth_silhouette(o)
    o = close_inward(o)
    o, t3 = tidy_edge(o)
    return to_foot(fix_outline(close_inward(o)))

if __name__ == '__main__':
    o = build_resample() if 'resample' in sys.argv else build_native() if 'v1' in sys.argv else build_bighead()
    o.save('tools/sprite/dir8/out/still_6_back_left.png')
    o.transpose(Image.FLIP_LEFT_RIGHT).save('tools/sprite/dir8/out/still_8_back_right.png')

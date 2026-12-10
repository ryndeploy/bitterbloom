# 주인공 뒤 왼쪽·오른쪽 대각선 정지 원화 (승인본): OpenAI 그림(oai/hero_bh_gen2.png)을 원본 칸 그대로 48×72로 옮김
# 원작 뒷모습 키(64줄)에 맞춰 옆 줄과 거의 같은 줄·열만 빼고, 외톨이 점 2칸 정리. 뒤 오른쪽은 좌우 반전.
# 실행: python3 tools/sprite/dir8/back_oai.py  (저장소 최상위에서)
import sys
from collections import Counter
from PIL import Image
sys.path.insert(0, 'tools/sprite/dir8')
from oai_redot import fix_outline, to_foot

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

if __name__ == '__main__':
    o = build_bighead()
    o.save('tools/sprite/dir8/out/still_6_back_left.png')
    o.transpose(Image.FLIP_LEFT_RIGHT).save('tools/sprite/dir8/out/still_8_back_right.png')

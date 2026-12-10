# 오른쪽 측면(정지): 왼쪽 측면과 같은 몸 구조를 오른쪽 방향으로 다시 배치.
# 머리 위쪽은 원작 앞-오른쪽 그림(원작에서 앞-왼쪽의 좌우 반전), 몸 명암은 왼쪽 위 빛 기준으로 다시 칠함.
from PIL import Image
import side_left as SL
LIGHT = {'b': 0, 'd': 1, 'e': 2, 'p': 3}          # 소매 명암 순서 (밝음 → 어두움)
RAMP = ['b', 'd', 'e', 'p']
def build(H):
    dr = H.crop((0, 144, 48, 216)); p0 = dr.load()
    o = Image.new('RGBA', (48, 72), (0, 0, 0, 0)); p = o.load()
    for y in range(0, 21):
        for x in range(48):
            if p0[x, y][3]: p[x, y] = p0[x, y]
    for y in (21, 22, 23):
        for x in range(8, 17):
            if p0[x, y][3]: p[x, y] = p0[x, y]
    for y, (x0, s) in SL.ROWS.items():
        xs = [47 - (x0 + i) for i in range(len(s))]
        chars = list(s)
        # 가까운 팔(오른팔) 소매: 왼쪽 위 빛이 닿도록 명암 순서를 뒤집음
        if 30 <= y <= 42:
            idx = [i for i in range(len(s)) if 17 <= x0 + i <= 22 and s[i] in LIGHT]
            vals = [chars[i] for i in idx]
            for i, v in zip(idx, reversed(vals)): chars[i] = v
        for x, ch in zip(xs, chars):
            if ch != '.': p[x, y] = SL.LEG[ch] + (255,)
    return o
if __name__ == '__main__':
    import sys
    H = Image.open('assets/sprites/player/hero0.png').convert('RGBA')
    build(H).save(sys.argv[1])

# 갈색 직원 뒤 대각선: 머리는 갈색 직원 시안 그대로, 목 아래 몸은 남색 직원 시안 도트를 가져와 갈색 직원 색으로 바꿔 입힘
# (2026-12-12 사용자 제안: 남색 직원 몸 도트가 더 깔끔함)
# 사용: python tools/sprite/dir8/body_swap.py  → out/staff_brown_body_still_6_back_left.png, _still_8_back_right.png
from PIL import Image

OUT = 'tools/sprite/dir8/out/'
CUT = 29          # 이 행부터 아래(셔츠 깃 아래)는 남색 직원 몸
LINE = (24, 18, 30)
# 갈색 직원 쪽 색 (원작 팔레트, 밝음 → 어두움)
APRON = [(100, 110, 82), (81, 96, 70), (70, 82, 63), (53, 62, 54), (34, 41, 39)]
PANTS = [(112, 82, 58), (94, 68, 50), (78, 57, 44), (60, 45, 38), (45, 34, 30)]

def s(c): return sum(c[:3])

def kind(c):
    r, g, b = c[:3]
    if s(c) < 75: return 'line'
    if s(c) > 450 and abs(r - b) < 50: return 'shirt'
    if r > b + 40 and s(c) > 300: return 'skin'
    if b > r + 30 and b > g + 15: return 'apron'
    return 'pants'

def palette_of(im, y0, y1, k):
    p = im.load()
    return sorted({p[x, y][:3] for y in range(y0, y1) for x in range(48) if p[x, y][3] and kind(p[x, y]) == k}, key=s, reverse=True)

def quantile_map(src, dst):
    # 밝기 순위를 그대로 옮김: 원래 가장 밝은 색 → 새 팔레트 가장 밝은 색
    src = sorted(src, key=s, reverse=True)
    return {c: dst[min(len(dst) - 1, round(i * (len(dst) - 1) / max(1, len(src) - 1)))] for i, c in enumerate(src)}

def build():
    navy = Image.open(OUT + 'staff_navy_fix_still_6_back_left.png').convert('RGBA')
    brown = Image.open(OUT + 'staff_brown_fix_still_6_back_left.png').convert('RGBA')
    ref = Image.open('assets/sprites/staff/staff_brown.png').convert('RGBA').crop((0, 216, 48, 288))   # 원작 정후면
    shirt = palette_of(ref, 30, 46, 'shirt'); skin = palette_of(brown, CUT, 52, 'skin') or palette_of(ref, 30, 52, 'skin')
    m = {}
    for k, dst in (('shirt', shirt), ('skin', skin), ('apron', APRON), ('pants', PANTS)):
        m.update(quantile_map(palette_of(navy, CUT, 72, k), dst))
    out = brown.copy(); po, pn = out.load(), navy.load()
    for y in range(CUT, 72):
        for x in range(48):
            c = pn[x, y]
            if not c[3]: po[x, y] = (0, 0, 0, 0); continue
            po[x, y] = (LINE if kind(c) == 'line' else m[c[:3]]) + (255,)
    out.save(OUT + 'staff_brown_body_still_6_back_left.png')
    out.transpose(Image.FLIP_LEFT_RIGHT).save(OUT + 'staff_brown_body_still_8_back_right.png')
    print('ok', 'shirt', len(shirt), 'skin', len(skin))

if __name__ == '__main__':
    build()

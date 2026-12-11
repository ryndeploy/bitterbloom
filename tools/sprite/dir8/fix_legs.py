# 직원 뒤 대각선 시안의 다리 손보기 (OpenAI 없이 픽셀만): 다리 사이 흰 줄 · 앞치마색 섞인 바지 · 바지를 가로지르는 검은 줄
# 사용: python tools/sprite/dir8/fix_legs.py  → out/{이름}_fix_still_6_back_left.png, _still_8_back_right.png (원래 시안은 그대로 둠)
from PIL import Image

OUT = 'tools/sprite/dir8/out/'
# 원작 정후면 바지 팔레트 (밝음 → 어두움)
BROWN_PANTS = [(97, 110, 82), (75, 81, 71), (55, 64, 55)]

FIX = {
    # 바지를 가로지르는 검은 줄 (x, y): 바로 아래 바지 칸 색으로 메운다
    'staff_brown': dict(pants=BROWN_PANTS, leg_top=51,
                        bands=[(x, 56) for x in range(19, 24)] + [(x, 53) for x in range(26, 31)] + [(26, 54)]),
    'staff_navy': dict(pants=None, leg_top=51, bands=[], dots=[(27, 59)]),   # 다리 사이 살구색 점
}

def bright(c): return sum(c[:3])

def fix(name, cfg):
    im = Image.open(f'{OUT}{name}_still_6_back_left.png').convert('RGBA'); p = im.load()
    # 1) 다리 사이 흰 칸(셔츠 흰색으로 잘못 읽힌 틈) → 투명 (두 다리 사이로 배경이 보이게)
    for y in range(cfg['leg_top'], 72):
        for x in range(48):
            if p[x, y][3] and bright(p[x, y]) > 600: p[x, y] = (0, 0, 0, 0)
    for x, y in cfg.get('dots', []): p[x, y] = (0, 0, 0, 0)   # 다리 사이에 남은 낱개 점
    # 2) 바지를 가로지르는 검은 줄 → 바로 아래(없으면 위) 바지 칸 색
    for x, y in cfg['bands']:
        for dy in (1, 2, -1, -2):
            c = p[x, y + dy]
            if c[3] and bright(c) >= 150: p[x, y] = c; break
    # 3) 앞치마 초록이 섞인 바지 → 원작 정후면 바지 팔레트 (밝기가 가장 가까운 색). 초록빛(g ≥ r) 칸만, 외곽선·신발은 그대로
    if cfg['pants']:
        for y in range(cfg['leg_top'], 72):
            for x in range(48):
                c = p[x, y]
                if c[3] and bright(c) >= 150 and c[1] >= c[0]:
                    p[x, y] = min(cfg['pants'], key=lambda q: abs(bright(q) - bright(c))) + (255,)
    im.save(f'{OUT}{name}_fix_still_6_back_left.png')
    im.transpose(Image.FLIP_LEFT_RIGHT).save(f'{OUT}{name}_fix_still_8_back_right.png')
    print(name, 'ok')

if __name__ == '__main__':
    for n, c in FIX.items(): fix(n, c)

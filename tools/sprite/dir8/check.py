# 원작 기준 자동 검사: 팔레트·반투명·외곽선·발바닥·머리 폭·키
import sys
from PIL import Image
SRC = 'assets/sprites/player/hero0.png'
OL = (24, 18, 30)
def palette(path=SRC):
    H = Image.open(path).convert('RGBA'); p = H.load(); cols = set()
    for y in range(H.size[1]):
        for x in range(H.size[0]):
            if p[x, y][3]: cols.add(p[x, y][:3])
    return cols
def check(img, pal, foot=67, head_w=24, top=(4, 6)):
    p = img.load(); w, h = img.size; issues = []
    semi = [(x, y) for y in range(h) for x in range(w) if 0 < p[x, y][3] < 255]
    if semi: issues.append(f'반투명 {len(semi)}칸')
    off = {p[x, y][:3] for y in range(h) for x in range(w) if p[x, y][3] and p[x, y][:3] not in pal}
    if off: issues.append(f'팔레트 밖 색 {len(off)}개')
    ys = [y for y in range(h) for x in range(w) if p[x, y][3]]
    if max(ys) != foot: issues.append(f'발바닥 {max(ys)}행 (기준 {foot})')
    if not (top[0] <= min(ys) <= top[1]): issues.append(f'머리 꼭대기 {min(ys)}행')
    # 바깥 테두리: 투명과 맞닿은 칸이 외곽선(또는 아주 어두운 색)인지
    bad = 0
    for y in range(h):
        for x in range(w):
            if p[x, y][3] and any(not (0 <= x+dx < w and 0 <= y+dy < h) or p[x+dx, y+dy][3] == 0 for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))):
                if sum(p[x, y][:3]) > 120: bad += 1
    if bad: issues.append(f'외곽선이 빠진 테두리 {bad}칸')
    # 외곽선 두께: 외곽선 색이 바깥쪽으로 2칸 이상 겹친 곳
    thick = 0
    for y in range(h):
        for x in range(w - 1):
            if p[x, y][3] and p[x, y][:3] == OL and p[x + 1, y][3] and p[x + 1, y][:3] == OL and (x == 0 or p[x - 1, y][3] == 0): thick += 1
    hair = [x for y in range(h) for x in range(w) if p[x, y][3] and sum(p[x, y][:3]) > 560]
    hw = max(hair) - min(hair) + 1 if hair else 0
    return dict(ok=not issues, issues=issues, foot=max(ys), top=min(ys), hair_w=hw, thick_outline=thick)
if __name__ == '__main__':
    pal = palette()
    for f in sys.argv[1:]:
        print(f, check(Image.open(f).convert('RGBA'), pal))

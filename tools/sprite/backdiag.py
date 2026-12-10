"""뒤 대각선(3/4 뒷모습) 프레임 생성기.

원래 시트의 뒷모습(up) 프레임을 3/4 로 돌려 '왼쪽 위를 보는' 프레임(ul)을 만든다. 오른쪽 위(ur)는 좌우 반전.
  - 가로 비틀기: 등 중앙(척추·리본·머리띠 매듭)이 오른쪽으로 비켜 보이게, 몸 왼쪽은 넓게 · 오른쪽은 좁게
  - 고개를 왼쪽으로 1px, 먼 쪽(오른쪽) 귀는 지우고, 먼 쪽 다리는 1px 위로
  - 매듭 오른쪽 아래로 머리띠 꼬리 두 가닥, 뒤통수 아래 외톨이 밝은 점 정리, 외곽선 다시 두르기
"""
import math
from PIL import Image

OUT = (1, 1, 1)

def is_outline(p):
    return p[3] > 0 and sum(p[:3]) < 40

def warp_row(src, y, cx, W, delta, out, yoff=0):
    """한 행을 가로로 비틀어 등 중앙(cx)이 오른쪽으로 delta*W 만큼 비켜 보이게 (왼쪽은 넓게, 오른쪽은 좁게)"""
    w = src.width
    gam = math.log(0.5) / math.log((1 + delta) / 2)
    sp = src.load(); op = out.load()
    for x in range(w):
        d = (x + 0.5 - cx) / W
        if d < -1: s = d - delta * 0.0 - (0)   # 왼쪽 바깥: 그대로 (왼쪽 끝이 -1 → -1)
        elif d > 1: s = d
        else: s = ((d + 1) / 2) ** gam * 2 - 1
        sx = int(math.floor(cx + s * W))
        if 0 <= sx < w:
            q = sp[sx, y]
            if q[3] > 0 and 0 <= y + yoff < src.height: op[x, y + yoff] = q

def reoutline(img):
    """외곽선 픽셀을 지우고 1px 외곽선을 다시 두른다 (비틀며 생긴 겹 외곽선 정리)"""
    w, h = img.size
    p = img.load()
    body = {(x, y) for y in range(h) for x in range(w) if p[x, y][3] > 0 and not is_outline(p[x, y])}
    inner_dark = {(x, y) for y in range(h) for x in range(w) if is_outline(p[x, y]) and
                  sum(((x + a, y + b) in body) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))) >= 3}
    keep = body | inner_dark
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0)); o = out.load()
    for (x, y) in keep: o[x, y] = p[x, y]
    for y in range(h):
        for x in range(w):
            if (x, y) in keep: continue
            if any((x + a, y + b) in keep for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): o[x, y] = OUT + (255,)
    return out



NAVY = lambda p: p[3] > 0 and p[2] > p[0] + 12 and p[2] > 45 and sum(p[:3]) > 60
SKIN = lambda p: p[3] > 0 and p[0] > 140 and p[0] - p[2] > 30 and p[0] < 245

def rows_ext(fr):
    w, h = fr.size; p = fr.load(); ext = {}
    for y in range(h):
        xs = [x for x in range(w) if p[x, y][3] > 0]
        if xs: ext[y] = (xs[0], xs[-1])
    return ext

def neck_row(ext):
    top = min(ext)
    cand = [y for y in ext if top + 18 <= y <= top + 30]
    return min(cand, key=lambda y: (ext[y][1] - ext[y][0], -y))

def turn_back(fr, dh=0.35, db=0.22, head_shift=-1, far_leg_up=1, tails=True):
    w, h = fr.size
    src = fr.copy(); sp = src.load()
    ext = rows_ext(src); top = min(ext); nk = neck_row(ext)
    hc = sorted((ext[y][0] + ext[y][1]) / 2 for y in range(top + 4, nk))[(nk - top - 4) // 2]
    bys = [y for y in ext if y > nk + 2]
    bc = sorted((ext[y][0] + ext[y][1]) / 2 for y in bys)[len(bys) // 2]
    # 오른쪽 귀(먼 쪽) 지우기: 머리 아래쪽 오른편 피부 → 왼쪽 이웃 색
    for y in range(top + 14, nk + 1):
        for x in range(int(hc) + 3, w):
            if SKIN(sp[x, y]):
                nb = next((sp[xx, y] for xx in range(x - 1, 0, -1) if sp[xx, y][3] > 0 and not SKIN(sp[xx, y])), (1, 1, 1, 255))
                sp[x, y] = nb
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    hw = max((ext[y][1] - ext[y][0]) for y in range(top, nk)) / 2 + 0.5
    bw = max((ext[y][1] - ext[y][0]) for y in bys) / 2 + 0.5
    tmp = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    for y in range(h):
        if y < top: continue
        if y <= nk: warp_row(src, y, hc, hw, dh, tmp)
        else: warp_row(src, y, bc, bw, db, tmp)
    tp = tmp.load(); op = out.load()
    # 고개를 왼쪽으로 살짝 (머리 행만 이동)
    for y in range(h):
        for x in range(w):
            q = tp[x, y]
            if q[3] == 0: continue
            if y <= nk - 2: tx = x + head_shift
            else: tx = x
            if 0 <= tx < w: op[tx, y] = q
    # 먼 쪽(오른쪽) 다리를 1px 위로: 가랑이 아래 행에서 다리 사이 틈 오른쪽
    if far_leg_up:
        ext2 = rows_ext(out)
        legs = []
        for y in sorted(ext2):
            if y < nk + 14: continue
            gaps = [x for x in range(ext2[y][0], ext2[y][1]) if op[x, y][3] == 0]
            if gaps: legs.append((y, gaps[len(gaps) // 2]))
        if legs:
            split = sorted(g for _, g in legs)[len(legs) // 2]
            y0 = legs[0][0] - 3
            for y in range(y0, h):
                for x in range(split, w):
                    q = op[x, y]
                    if y - far_leg_up >= 0 and q[3] > 0: op[x, y - far_leg_up] = q
                    if y + far_leg_up >= h or op[x, y + far_leg_up][3] == 0 or True: pass
            # 맨 아래 남은 줄 정리: 오른쪽 다리 원래 바닥 행 지우기
            bottom = max(y for y in ext2 if any(op[x, y][3] > 0 for x in range(split, w)))
            for x in range(split, w): op[x, bottom] = (0, 0, 0, 0)
    # 머리띠 꼬리: 매듭 오른쪽 아래로 두 가닥
    if tails:
        nav = [(x, y) for y in range(top + 12, nk) for x in range(w) if NAVY(op[x, y])]
        if nav:
            kx = max(x for x, _ in nav); ky = round(sum(y for x, y in nav if x >= kx - 3) / max(1, len([1 for x, y in nav if x >= kx - 3])))
            col1, col2 = (46, 52, 79, 255), (25, 34, 66, 255)
            for (x, y, c) in ((kx + 1, ky - 1, col1), (kx + 2, ky, col1), (kx + 1, ky, col2), (kx + 2, ky + 1, col2), (kx + 3, ky + 1, col1), (kx + 1, ky + 1, col2), (kx + 2, ky + 2, col2)):
                if 0 <= x < w: op[x, y] = c
    # 뒤통수 아래쪽(머리띠 높이 아래)의 외톨이 밝은 점 지우기 — 눈처럼 보이지 않게
    nav_rows = [y for y in range(top, nk + 1) if any(NAVY(op[x, y]) for x in range(w))]
    if nav_rows:
        for y in range(nav_rows[0], nk + 1):
            for x in range(1, w - 1):
                q = op[x, y]
                if q[3] == 0 or sum(q[:3]) < 420: continue
                dark = sum(1 for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)) if op[x + a, y + b][3] > 0 and (NAVY(op[x + a, y + b]) or sum(op[x + a, y + b][:3]) < 200))
                if dark >= 2:
                    op[x, y] = next((op[x + a, y] for a in (-1, 1) if op[x + a, y][3] > 0 and NAVY(op[x + a, y])), (46, 52, 79, 255))
    return reoutline(out)

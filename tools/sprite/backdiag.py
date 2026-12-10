"""뒤 대각선(3/4 뒷모습) 프레임 생성기.

쿼터뷰에서 왼쪽 위를 보는 캐릭터(ul)의 실루엣은 오른쪽 아래를 보는 모습(dr)을 좌우 반전한 것과 같고,
그건 곧 지금 시트의 '왼쪽'(dl, 앞 대각선) 프레임 실루엣과 같다. 그래서 dl 프레임을 그대로 가져와
  1) 얼굴(피부 + 눈·입)을 뒷머리로 덮고, 머리띠를 뒤통수까지 이어 매듭을 단다
  2) 앞치마 앞판을 셔츠·바지 색으로 바꾸고, 어깨끈 · 허리끈 리본 · 바지 가운데 솔기를 그린다
오른쪽 위(ur)는 ul 을 좌우 반전해서 만든다.
"""
from PIL import Image


def H(x, y, s=0):
    n = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    n = (n ^ (n >> 13)) * 1274126177 & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65535.0


# 캐릭터별 색 분류 (정확한 RGB)
HERO = dict(
    skin={(240, 197, 163), (225, 185, 154), (197, 149, 110), (161, 117, 79)},
    hair={(248, 238, 225), (211, 199, 187), (219, 205, 191), (178, 160, 133), (159, 147, 139), (138, 122, 103), (122, 108, 94), (104, 92, 80)},
    nape=[(211, 199, 187), (178, 160, 133), (159, 147, 139), (138, 122, 103), (122, 108, 94), (104, 92, 80)],
    band={(25, 34, 66), (46, 52, 79), (62, 72, 107)},
    band_ramp=[(62, 72, 107), (46, 52, 79), (25, 34, 66), (21, 23, 37)],
    apron_map={(190, 161, 117): (76, 73, 85), (159, 130, 93): (68, 65, 76), (138, 122, 103): (62, 57, 64), (122, 108, 94): (41, 38, 48),
               (104, 92, 80): (41, 38, 48), (90, 76, 69): (30, 28, 38)},
    tie=[(190, 161, 117), (159, 130, 93), (104, 92, 80)],
    seam=(30, 28, 38),
    neck=[(197, 149, 110), (161, 117, 79)],
)


def rgb(p): return p[:3]


def comps(mask):
    seen, out = set(), []
    for p0 in sorted(mask, key=lambda p: (p[1], p[0])):
        if p0 in seen: continue
        st, c = [p0], []
        seen.add(p0)
        while st:
            a, b = st.pop(); c.append((a, b))
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (a + dx, b + dy)
                if q in mask and q not in seen: seen.add(q); st.append(q)
        out.append(c)
    return out


def back_diag(fr, P=HERO, bshift=0, up=None, knot=0, sit=False):
    """dl 프레임(48×72 RGBA) → ul 프레임"""
    w, h = fr.size
    px = fr.load()
    out = fr.copy(); o = out.load()
    col = lambda x, y: rgb(px[x, y]) if 0 <= x < w and 0 <= y < h and px[x, y][3] > 0 else None
    skin = {(x, y) for y in range(h) for x in range(w) if col(x, y) in P['skin']}
    cs = [c for c in comps(skin) if len(c) > 12]
    if not cs: return out
    face = min(cs, key=lambda c: sum(p[1] for p in c) / len(c))      # 가장 위의 피부 덩어리 = 얼굴(+목)
    fy0, fy1 = min(p[1] for p in face), max(p[1] for p in face)
    rows = {}
    for x, y in face: rows.setdefault(y, []).append(x)
    fmask = set(face)                                                # 얼굴 안쪽의 눈·눈썹·입 픽셀도 얼굴로
    for y, xs in rows.items():
        for x in range(min(xs), max(xs) + 1):
            c = col(x, y)
            if c is not None and c not in P['hair'] and c not in P['band']: fmask.add((x, y))
    fx0, fx1 = min(p[0] for p in fmask), max(p[0] for p in fmask)
    neck_top = fy1 - 1
    # 뒷머리: 그늘진 회갈색 — 세로 결 + 아래로 갈수록 어둡게
    nape = P['nape']
    for x, y in fmask:
        if y >= neck_top:
            o[x, y] = P['neck'][0 if y == neck_top else 1] + (255,); continue
        t = (y - fy0) / max(1, neck_top - fy0)
        k = int(t * (len(nape) - 1) + 0.3)
        if H(x, 0, 11) > 0.62: k += 1
        if H(x, y // 3, 5) > 0.85: k -= 1
        o[x, y] = nape[max(0, min(k, len(nape) - 1))] + (255,)
    # 머리띠: 옆머리 띠 높이에서 뒤통수를 가로질러, 오른쪽 매듭까지
    hb = [(x, y) for y in range(max(0, fy0 - 12), fy1) for x in range(w) if col(x, y) in P['band'] and x < (fx0 + fx1) // 2]
    if hb:
        b0 = round(sum(p[1] for p in hb) / len(hb)) + bshift
        for x in range(w):
            d = 1 if x > (fx0 + fx1) // 2 + 2 else 0
            for i in range(4):
                y = b0 + d + i
                c = col(x, y)
                if (x, y) in fmask or c in P['hair'] or c in P['band']: o[x, y] = P['band_ramp'][i] + (255,)
        R4 = dict(zip('TURQ', P['band_ramp']))
        for j, r in enumerate(["UR", "TUR", "URQ", ".Q"]):          # 매듭
            for i, ch in enumerate(r):
                x, y = fx1 - 1 + i, b0 + j
                if ch != '.' and col(x, y) is not None: o[x, y] = R4[ch] + (255,)
    if up is not None: transplant_head(o, px, up, fy1, fx0, fx1, P, knot, w, h)
    # 몸통: 앞치마 → 셔츠·바지
    for y in range(fy1 + 1, h):
        for x in range(w):
            c = col(x, y)
            if c in P['apron_map']: o[x, y] = P['apron_map'][c] + (255,)
    cx, top = (fx0 + fx1) // 2 + 1, fy1 + 1
    tie0, tie1, tied = P['tie']
    for i in range(4):                                               # 어깨끈: X 자
        for x, y in ((cx - 4 + i, top + 1 + i), (cx + 4 - i, top + 1 + i)):
            if col(x, y) is not None and rgb(o[x, y]) not in P['skin']: o[x, y] = (tie1 if i else tie0) + (255,)
    wy = top + (12 if sit else 16)                                   # 허리끈 + 리본 (앉으면 허리가 낮아 무릎 위를 가로지르지 않게 리본만)
    xs = [x for x in range(w) if px[x, wy][3] > 0]
    if xs and not sit:
        for x in range(xs[0] + 1, xs[-1]):
            if rgb(o[x, wy]) not in P['skin'] and sum(o[x, wy][:3]) > 20: o[x, wy] = tie1 + (255,)
    if xs:
        cmap = {'d': tie0, 'c': tie1, 'K': tied, 'b': tied}
        for j, r in enumerate(["d.d.d", "ccKcc", ".c.c.", ".c.c.", ".b.b."]):
            for i, ch in enumerate(r):
                x, y = cx - 2 + i, wy - 1 + j
                if ch != '.' and col(x, y) is not None: o[x, y] = cmap[ch] + (255,)
    for y in range(h - 1, wy, -1):                                   # 바지 가운데 솔기
        xs = [x for x in range(w) if px[x, y][3] > 0]
        if not xs: continue
        gaps = [x for x in range(xs[0], xs[-1]) if px[x, y][3] == 0]
        if gaps:
            gx = gaps[len(gaps) // 2]
            for yy in range(y - 1, wy + 5, -1):
                if col(gx, yy) is not None and rgb(o[gx, yy]) not in P['skin']: o[gx, yy] = P['seam'] + (255,)
                else: break
            break
    return out


def transplant_head(o, px, up, fy1, fx0, fx1, P, knot, w, h):
    """머리 통째 교체: 뒷모습(up) 머리를 dl 머리 자리에 옮기고, 머리띠 매듭·꼬리를 knot 만큼 오른쪽으로 민다 (3/4 뒷모습)"""
    u = up.load()
    alive = lambda q: q[3] > 0
    hy0 = min((y for y in range(h) for x in range(w) if alive(px[x, y])), default=0)
    uy0 = min((y for y in range(h) for x in range(w) if alive(u[x, y])), default=0)
    hb = fy1 - 2                                                     # 머리 마지막 행 (그 아래는 목·몸)
    # dl 머리 가로 중심 (꼬리 제외: 얼굴 범위 기준) / 뒷모습 머리 가로 중심
    dcx = (fx0 + fx1) / 2 + 2
    ux = [x for y in range(uy0, uy0 + (hb - hy0)) for x in range(w) if alive(u[x, y])]
    ucx = (min(ux) + max(ux)) / 2 if ux else w / 2
    dx = round(dcx - ucx)
    band = P['band'] | {(21, 23, 37), (22, 29, 55), (47, 53, 81), (66, 73, 101), (19, 21, 33)}
    for y in range(hy0, hb + 1):                                     # dl 머리 지우기
        for x in range(w): o[x, y] = (0, 0, 0, 0)
    for y in range(hy0, hb + 1):
        sy = y - hy0 + uy0
        row = [u[x, sy] for x in range(w)]
        for x in range(w):
            q = row[x]
            if not alive(q): continue
            tx = x + dx
            if 0 <= tx < w: o[tx, y] = q
        # 매듭(머리띠 남색 덩어리, 머리 아래쪽)을 오른쪽으로: 원래 자리는 옆 머리색으로
        if sy >= uy0 + 12:
            nav = [x for x in range(w) if alive(row[x]) and row[x][:3] in band]
            for x in sorted(nav, reverse=True):
                tx = x + dx
                hair = next((row[xx] for xx in range(x - 1, -1, -1) if alive(row[xx]) and row[xx][:3] not in band and sum(row[xx][:3]) > 150), None)
                if hair and 0 <= tx < w: o[tx, y] = hair
            for x in sorted(nav, reverse=True):
                tx = x + dx + knot
                if 0 <= tx < w: o[tx, y] = row[x]
    # 외곽선 다시 두르기 (머리 행)
    for y in range(hy0 - 1, hb + 1):
        for x in range(w):
            if alive(o[x, y]): continue
            if any(0 <= x + a < w and 0 <= y + b < h and alive(o[x + a, y + b]) and sum(o[x + a, y + b][:3]) > 40 for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))) and y <= hb:
                o[x, y] = (1, 1, 1, 255)

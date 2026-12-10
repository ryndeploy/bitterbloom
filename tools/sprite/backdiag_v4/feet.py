from PIL import Image
def flip_feet(img, y0=57, foot=5):
    """다리(아랫부분 덩어리)마다 발 부분만 다리 중심 기준 좌우 반전 → 발끝이 뒤쪽을 향함"""
    o = img.copy(); p = o.load(); w, h = o.size
    seen = set(); comps = []
    for y in range(y0, h):
        for x in range(w):
            if p[x, y][3] and (x, y) not in seen:
                st = [(x, y)]; seen.add((x, y)); c = []
                while st:
                    a, b = st.pop(); c.append((a, b))
                    for dx in (-1, 0, 1):
                        for dy in (-1, 0, 1):
                            q = (a + dx, b + dy)
                            if 0 <= q[0] < w and y0 <= q[1] < h and q not in seen and p[q][3]:
                                seen.add(q); st.append(q)
                comps.append(c)
    src = img.load()
    for c in comps:
        if len(c) < 12: continue
        yb = max(y for _, y in c)
        ref = [x for x, y in c if y == yb - foot]
        if not ref: continue
        cl2 = min(ref) + max(ref)              # 다리 중심 ×2
        fp = [(x, y) for x, y in c if y > yb - foot]
        for x, y in fp: p[x, y] = (0, 0, 0, 0)
        for x, y in fp:
            nx = cl2 - x
            if 0 <= nx < w: p[nx, y] = src[x, y]
    return o

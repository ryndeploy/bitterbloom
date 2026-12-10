import sys, statistics
sys.path.insert(0, '/tmp/claude-0/s/789478777992/scratchpad/bd2')
from PIL import Image
from redot3 import *
out = '/tmp/claude-0/s/789478777992/scratchpad/bd2/'
img = Image.open('/tmp/claude-0/s/789478777992/scratchpad/ref89/89.webp').convert('RGB'); bg = img.getpixel((5, 5))
cols = {'c5': ((851, 27, 948, 278), [(866, 376, 936, 526), (867, 538, 937, 679), (867, 692, 937, 837), (867, 850, 937, 995)]),
        'c7': ((1208, 27, 1304, 278), [(1228, 376, 1299, 526), (1229, 537, 1299, 678), (1229, 691, 1299, 837), (1228, 850, 1299, 994)])}
for k, (sbox, wboxes) in cols.items():
    g = geom(img, sbox, bg); S = scales(g)
    side = None
    st = to_foot(clean(best(g, S, 24))); side = 'bl' if knot_side(st) == 'R' else 'br'
    st.save(out + f'b3_{side}.png'); print(k, '->', side, {a: round(b, 2) for a, b in S.items()}, 'neckref', g['neck'] - g['top'])
    # 걷기: 서기 배율 × (걷기 그림 크기 / 서기 그림 크기)
    gs = [geom(img, b, bg) for b in wboxes]
    kf = statistics.median([x['hairw'] for x in gs]) / g['hairw']
    S2 = {a: v * kf for a, v in S.items()}
    for i, gw in enumerate(gs):
        nref = gw['top'] + (g['neck'] - g['top']) * kf
        fr = to_foot(clean(best(gw, S2, 24, neck_ref=int(round(nref)))))
        fr.save(out + f'w3_{side}{i}.png')
    print('  walk k', round(kf, 3))

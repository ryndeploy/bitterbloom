import sys, statistics
sys.path.insert(0, '/tmp/claude-0/s/789478777992/scratchpad/bd2')
from PIL import Image
from redot3 import *
out = '/tmp/claude-0/s/789478777992/scratchpad/bd2/'
img = Image.open('/tmp/claude-0/s/789478777992/scratchpad/ref89/89.webp').convert('RGB'); bg = img.getpixel((5, 5))
cols = {'bl': [(866, 376, 936, 526), (867, 538, 937, 679), (867, 692, 937, 837), (867, 850, 937, 995)],
        'br': [(1228, 376, 1299, 526), (1229, 537, 1299, 678), (1229, 691, 1299, 837), (1228, 850, 1299, 994)]}
for side, wboxes in cols.items():
    gs = [geom(img, b, bg) for b in wboxes]
    Ss = [scales(g) for g in gs]
    for g, S in zip(gs, Ss): print(side, 'neck', g['neck'] - g['top'], 'h', g['bot'] - g['top'], {a: round(v, 2) for a, v in S.items()})
    # 프레임마다 머리·목 위치는 같은 값으로 (흔들림 방지), 배율은 4장 중앙값
    S = {a: statistics.median(s[a] for s in Ss) for a in Ss[0]}
    nk = statistics.median(g['neck'] - g['top'] for g in gs)
    for i, g in enumerate(gs):
        fr = to_foot(clean(best(g, S, 24, neck_ref=int(round(g['top'] + nk)))))
        fr.save(out + f'w3_{side}{i}.png')

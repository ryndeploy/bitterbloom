import sys
sys.path.insert(0, '/tmp/claude-0/s/789478777992/scratchpad/bd2')
from PIL import Image
from redot3 import *
out = '/tmp/claude-0/s/789478777992/scratchpad/bd2/'
i89 = Image.open('/tmp/claude-0/s/789478777992/scratchpad/ref89/89.webp').convert('RGB')
i88 = Image.open('/tmp/claude-0/s/789478777992/scratchpad/ref88/88.webp').convert('RGB'); bg = i88.getpixel((5, 5))
stand = {'bl': (851, 27, 948, 278), 'br': (1208, 27, 1304, 278)}
sitb = {'bl': (892, 70, 1068, 371), 'br': (1252, 70, 1429, 371)}
for side in ('bl', 'br'):
    S0 = scales(geom(i89, stand[side], i89.getpixel((5, 5))))
    g = geom(i88, sitb[side], bg)
    sh = g['hairw'] / HEAD_W
    S = dict(sh=sh, shv=sh * S0['shv'] / S0['sh'], sbx=sh * S0['sbx'] / S0['sh'], sbv=sh * S0['sbv'] / S0['sh'])
    # 앉은 몸 폭: 어깨~가슴(목 아래 4~12칸) 폭이 원작 앉기와 같게(25px)
    nref = int(round(g['top'] + 24 * S['shv']))
    ws = [g['rows'][y][1] - g['rows'][y][0] + 1 for y in range(nref + int(4 * S['sbv']), nref + int(12 * S['sbv'])) if y in g['rows']]
    S['sbx'] = max(ws) / 25
    # 목 위치: 머리 꼭대기에서 (목-머리)/shv 칸 아래, 앉은 머리 꼭대기는 원작 앉기와 같은 6행
    neck_row = 30   # 원작 앉기: 머리 꼭대기 6행, 목 30행 (서기보다 2행 아래)
    o = clean(best(g, S, 24, top_row=6, neck_row=neck_row, neck_ref=int(round(g['top'] + 24 * S['shv']))), waist=40)
    q = o.load(); ys = [y for y in range(72) for x in range(48) if q[x, y][3]]
    o.save(out + f's3_{side}.png'); print(side, {a: round(v, 2) for a, v in S.items()}, 'neck_row', neck_row, 'rows', min(ys), max(ys))

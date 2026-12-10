# 머리 크기 비교: 머리 꼭대기부터 26줄의 줄별 폭, 밝은 머리카락 칸 수, 몸통(어깨 아래) 폭, 다리 길이
from PIL import Image
def head_stats(im, light=480):
    p = im.load()
    op = [(x, y) for y in range(72) for x in range(48) if p[x, y][3]]
    top = min(y for _, y in op); foot = max(y for _, y in op)
    ws = []
    for y in range(top, top + 26):
        xs = [x for x in range(48) if p[x, y][3]]; ws.append(max(xs) - min(xs) + 1 if xs else 0)
    hair = [(x, y) for x, y in op if sum(p[x, y][:3]) > light and y < top + 30]
    torso = []
    for y in range(top + 30, top + 38):
        xs = [x for x in range(48) if p[x, y][3]]; torso.append(max(xs) - min(xs) + 1 if xs else 0)
    return dict(top=top, foot=foot, head_max=max(ws[:22]), head_rows=ws, hair=len(hair),
                hair_w=(max(x for x, _ in hair) - min(x for x, _ in hair) + 1) if hair else 0, torso=max(torso))

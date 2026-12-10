from PIL import Image
from feet import flip_feet
from xfer2 import make_ul, head0, body0
from xfer import row
from sit import sit_ul
H = Image.open('/home/user/bitterbloom/assets/sprites/player/hero0.png').convert('RGBA')
W = Image.open('/home/user/bitterbloom/assets/sprites/player/hero0_walk.png').convert('RGBA')
dl0 = H.crop((0, 72, 48, 144)); dr0 = H.crop((0, 144, 48, 216)); h0 = head0(dl0); b0 = body0(dr0)
stand = make_ul(dl0, dr0, dl0, dr0, h0, b0)
st = flip_feet(stand)
walk = [flip_feet(make_ul(row(W,1,[c])[0], row(W,2,[c])[0], dl0, dr0, h0, b0)) for c in range(8)]
walk = [walk[0]] + walk[1:][::-1]          # 거꾸로 재생 → 발이 뒤로 밀림
sits = [sit_ul(stand, 2), sit_ul(stand, 3)]
BG = (58, 62, 74, 255)
ul = [st] + walk[0:8:2] + [sits[0]]
ur = [f.transpose(Image.FLIP_LEFT_RIGHT) for f in ul]
dl = row(H,1,[0]) + row(W,1,[0,2,4,6]) + row(H,1,[29])
dr = row(H,2,[0]) + row(W,2,[0,2,4,6]) + row(H,2,[29])
out = Image.new('RGBA', (48*6, 72*4), BG)
for r, fs in enumerate((ul, ur, dl, dr)):
    for c, f in enumerate(fs): out.paste(f, (c*48, r*72), f)
out.resize((out.size[0]*4, out.size[1]*4), Image.NEAREST).save('/tmp/claude-0/s/789478777992/hero_diag_proto4.png')
frames = []
for i in range(8):
    g = Image.new('RGBA', (48*4, 72), BG)
    fs = [walk[i], walk[i].transpose(Image.FLIP_LEFT_RIGHT), row(W,1,[i])[0], row(W,2,[i])[0]]
    for c, f in enumerate(fs): g.paste(f, (c*48, 0), f)
    frames.append(g.resize((48*4*3, 72*3), Image.NEAREST).convert('P', palette=Image.ADAPTIVE))
frames[0].save('/tmp/claude-0/s/789478777992/hero_diag_walk4.gif', save_all=True, append_images=frames[1:], duration=110, loop=0)
z = Image.new('RGBA', (48*2, 72), BG)
for i, f in enumerate(sits): z.paste(f, (i*48, 0), f)
z.resize((96*6, 72*6), Image.NEAREST).save('sitz.png')

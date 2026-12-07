import sys
from PIL import Image
from pal import PAL
def grid_to_img(rows, bg=None):
    w=max(len(r) for r in rows); h=len(rows)
    im=Image.new('RGBA',(w,h),(0,0,0,0)); px=im.load()
    for y,r in enumerate(rows):
        for x,c in enumerate(r):
            if c in ('.',' '): continue
            px[x,y]=PAL[c]+(255,)
    return im
def check(rows,name=''):
    w=len(rows[0])
    for i,r in enumerate(rows):
        if len(r)!=w: print(f'{name} row {i} len {len(r)} != {w}: {r}')
def zoom(im,z,bg=(120,140,120)):
    b=Image.new('RGBA',im.size,bg+(255,)); b.alpha_composite(im)
    return b.resize((im.width*z,im.height*z),Image.NEAREST)

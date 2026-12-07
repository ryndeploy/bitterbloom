import sys
from PIL import Image
import numpy as np
G='/tmp/claude-0/s/789478777992/scratchpad/gpt/'
HY=57; SPLIT=24
# per frame: (left leg dx,dy), (right leg dx,dy), body bob
FRONT=[((0,1),(0,-2),0),((0,0),(0,-1),-1),((0,-2),(0,1),0),((0,-1),(0,0),-1)]
SIDE =[((-1,0),(1,-1),0),((0,-1),(0,0),-1),((1,-1),(-1,0),0),((0,0),(0,-1),-1)]
def legs(a,lo,hi,hy):
    L=np.zeros_like(a); L[hy:,lo:hi]=a[hy:,lo:hi]; return L
def shift(L,dx,dy):
    out=np.zeros_like(L); h,w=L.shape[:2]
    ys,xs=np.where(L[...,3]>0)
    ny,nx=ys+dy,xs+dx; ok=(ny>=0)&(ny<h)&(nx>=0)&(nx<w)
    out[ny[ok],nx[ok]]=L[ys[ok],xs[ok]]
    if dy>0:  # stretch: fill gap at top of leg with top row
        top=ys.min()
        for k in range(dy):
            r=L[top]; m=r[...,3]>0
            cols=np.where(m)[0]; cols=cols+dx; c2=(cols>=0)&(cols<w)
            out[top+k,cols[c2]]=r[m][c2]
    return out
def over(dst,src):
    m=src[...,3]>0; dst[m]=src[m]
def frames(a,seq,back_first='R',hy=HY,split=SPLIT):
    res=[]
    body=a.copy(); body[hy:]=0
    Lg=legs(a,0,split,hy-2 if hy==HY else hy); Rg=legs(a,split,48,hy-2 if hy==HY else hy)
    for (ld,rd,bob) in seq:
        f=np.zeros_like(a)
        l=shift(Lg,*ld); r=shift(Rg,*rd)
        if back_first=='R': over(f,r); over(f,l)
        else: over(f,l); over(f,r)
        over(f,shift(body,0,bob))
        # fill 1px gap between body and legs when bobbing up: legs top rows already under body
        for _ in range(2):
            al=f[...,3]>0
            for y in range(48,67):
                for x in range(48):
                    if not al[y,x] and al[y-1,x] and al[y+1,x]:
                        f[y,x]=f[y+1,x]
        res.append(f)
    return res
out={}
for n in ['silver','navy','brown']:
    for v,seq in [('front',FRONT),('back',FRONT),('side',SIDE)]:
        a=np.array(Image.open(G+f'idle_{n}_{v}.png').convert('RGBA'))
        fr=frames(a,seq,'L',61,23) if v=='side' else frames(a,seq,'R')
        out[(n,v)]=fr
        for i,f in enumerate(fr): Image.fromarray(f).save(G+f'walk_{n}_{v}_{i}.png')
# preview
S=5
W=Image.new('RGBA',(48*S*12,72*S*3),(160,160,170,255))
for r,n in enumerate(['silver','navy','brown']):
    c=0
    for v in ['front','side','back']:
        for f in out[(n,v)]:
            W.alpha_composite(Image.fromarray(f).resize((48*S,72*S),Image.NEAREST),(c*48*S,r*72*S)); c+=1
W.save(G+'walk_sheet.png')
# gif silver
for v in ['front','side','back']:
    fr=[Image.fromarray(f) for f in out[('silver',v)]]
    big=[]
    for f in fr:
        b=Image.new('RGBA',(48*6,72*6),(160,160,170,255)); b.alpha_composite(f.resize((288,432),Image.NEAREST)); big.append(b.convert('P'))
    big[0].save(G+f'walk_silver_{v}.gif',save_all=True,append_images=big[1:],duration=150,loop=0)

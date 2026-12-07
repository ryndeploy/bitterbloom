# GPT 턴어라운드 → 48x72 프레임(키 64, 발 y=67) 3방향
from PIL import Image
import numpy as np, sys
from collections import deque, Counter
G='/tmp/claude-0/s/789478777992/scratchpad/gpt/'
FW,FH,FOOT,H=48,72,67,64
def bgmask(im):
    h,w,_=im.shape; bg=np.median(np.concatenate([im[:4].reshape(-1,3),im[-4:].reshape(-1,3)]),0)
    sat=im.max(2)-im.min(2); lum=im.mean(2)
    like=(np.abs(im-bg).sum(2)<40)|((sat<16)&(lum>110)&(lum<bg.mean()+15))
    m=np.zeros((h,w),bool); q=deque()
    for x in range(w):
        for y in (0,h-1):
            if like[y,x]: m[y,x]=1;q.append((y,x))
    for y in range(h):
        for x in (0,w-1):
            if like[y,x] and not m[y,x]: m[y,x]=1;q.append((y,x))
    while q:
        y,x=q.popleft()
        for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
            a,b=y+dy,x+dx
            if 0<=a<h and 0<=b<w and like[a,b] and not m[a,b]: m[a,b]=1;q.append((a,b))
    return ~m
def figs(fg):
    cols=fg.sum(0)>3; xs=np.where(cols)[0]; runs=[];s=p=xs[0]
    for x in xs[1:]:
        if x-p>15: runs.append((s,p)); s=x
        p=x
    runs.append((s,p)); return [r for r in runs if r[1]-r[0]>100]
def down(crop,m,sc,ncol):
    h,w=m.shape; oh=int(round(h/sc)); ow=int(np.ceil(w/sc))
    # palette from figure pixels
    px=crop[m]; pim=Image.fromarray(px.reshape(1,-1,3).astype(np.uint8))
    pal=pim.quantize(colors=ncol,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
    palc=np.array(pal.getpalette()[:ncol*3]).reshape(-1,3)
    qi=np.array(Image.fromarray(crop.astype(np.uint8)).quantize(palette=pal,dither=Image.Dither.NONE))
    lum=palc.mean(1); dark=set(np.where(lum<45)[0])
    out=np.zeros((oh,ow,4),np.uint8)
    for yy in range(oh):
        for xx in range(ow):
            y0,y1=int(yy*sc),int((yy+1)*sc); x0,x1=int(xx*sc),min(w,int((xx+1)*sc))
            if x0>=w: continue
            mm=m[y0:y1,x0:x1]
            if mm.size==0 or mm.mean()<0.5: continue
            # 중앙 60% 영역 위주
            cy0,cy1=y0+int(sc*.2),y0+int(sc*.8)+1; cx0,cx1=x0+int(sc*.2),x0+int(sc*.8)+1
            v=qi[cy0:cy1,cx0:cx1][m[cy0:cy1,cx0:cx1]]
            if len(v)==0: v=qi[y0:y1,x0:x1][mm]
            if len(v)==0: continue
            c=Counter(v.tolist()); top=c.most_common(1)[0][0]
            dk=sum(c[k] for k in dark if k in c)
            if dk>=0.35*len(v) and top not in dark: top=max((k for k in c if k in dark),key=lambda k:c[k])
            out[yy,xx,:3]=palc[top]; out[yy,xx,3]=255
    return out
def clean(a):
    al=a[...,3]>0; h,w=al.shape; OL=np.array([24,18,30])
    # 가장자리 = 외곽선색
    for y in range(h):
        for x in range(w):
            if not al[y,x]: continue
            edge=any(not(0<=y+dy<h and 0<=x+dx<w) or not al[y+dy,x+dx] for dy,dx in((1,0),(-1,0),(0,1),(0,-1)))
            if edge: a[y,x,:3]=OL
    return a
def run(name,ncol=28):
    im=np.array(Image.open(G+f'turn_{name}.png').convert('RGB')).astype(int)
    fg=bgmask(im); fr=figs(fg); print(name,fr)
    res=[]
    # 공통 스케일: 세 그림 중 가장 큰 키 기준
    boxes=[]
    for a,b in fr:
        ys=np.where(fg[:,a:b+1].any(1))[0]; boxes.append((a,b,ys[0],ys[-1]))
    sc=max(y1-y0+1 for a,b,y0,y1 in boxes)/H
    for a,b,y0,y1 in boxes:
        crop=im[y0:y1+1,a:b+1]; m=fg[y0:y1+1,a:b+1]
        o=clean(down(crop,m,sc,ncol))
        f=np.zeros((FH,FW,4),np.uint8); oh,ow=o.shape[:2]; ox=(FW-ow)//2; oy=FOOT+1-oh
        f[oy:oy+oh,ox:ox+ow]=o[:, :min(ow,FW-ox)]
        res.append(f)
    return res
if __name__=='__main__':
    allf={}
    for n in ['silver','navy','brown']:
        fs=run(n); allf[n]=fs
        for v,f in zip(['front','side','back'],fs): Image.fromarray(f).save(G+f'idle_{n}_{v}.png')
    sheet=Image.new('RGBA',(FW*9*6+8*12,FH*6),(170,170,175,255))
    i=0
    for n in ['silver','navy','brown']:
        for f in allf[n]:
            im=Image.fromarray(f).resize((FW*6,FH*6),Image.NEAREST); sheet.alpha_composite(im,(i*(FW*6+12),0)); i+=1
    sheet.save(G+'idle_sheet.png')

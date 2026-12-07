# 48x72 스프라이트 시트 생성: 행=down,left,right,up / 열=ANIMS 순서
import colorsys, numpy as np
from PIL import Image
G='/tmp/claude-0/s/789478777992/scratchpad/gpt/'
OUT='/tmp/claude-0/s/789478777992/scratchpad/sheets/'
import os; os.makedirs(OUT,exist_ok=True)
ANIMS=[('idle',4),('walk',4),('run',4),('interact',3),('cook',4),('chop',4),('carry',2),('carrywalk',4),('sit',2)]
HY={'front':57,'back':57,'side':61}
O=(24,18,30,255)
def ld(p): return np.array(Image.open(p).convert('RGBA'))
def fill(f):
    for _ in range(2):
        al=f[...,3]>0
        for y in range(8,67):
            for x in range(1,47):
                if not al[y,x] and al[y-1,x] and al[y+1,x]: f[y,x]=f[y+1,x]
    return f
def over(d,s):
    m=s[...,3]>0; d[m]=s[m]; return d
def shift(a,dx,dy):
    o=np.zeros_like(a); h,w=a.shape[:2]
    ys,xs=np.where(a[...,3]>0); ny,nx=ys+dy,xs+dx; k=(ny>=0)&(ny<h)&(nx>=0)&(nx<w)
    o[ny[k],nx[k]]=a[ys[k],xs[k]]; return o
def rows(a,y0,y1):
    o=np.zeros_like(a); o[y0:y1]=a[y0:y1]; return o
def breath(a):  # 머리·어깨 1px 내려앉음
    f=rows(a,34,72); over(f,shift(rows(a,0,34),0,1)); return fill(f)
def bob(a,v,dy):  # 상체만 dy
    hy=HY[v]; f=rows(a,hy,72); over(f,shift(rows(a,0,hy),0,dy)); return fill(f)
def crouch(a,v,s):  # 상체를 s만큼 내려 다리 위를 덮음 (앉기)
    hy=HY[v]; f=rows(a,hy,72); return over(f,shift(rows(a,0,hy),0,s))
def px(f,x,y,c):
    if 0<=x<48 and 0<=y<72: f[y,x]=c
def rect(f,x,y,w,h,c):
    for yy in range(y,y+h):
        for xx in range(x,x+w): px(f,xx,yy,c)
def outline(f):
    al=f[...,3]>0; o=f.copy()
    for y in range(72):
        for x in range(48):
            if not al[y,x] and ((y>0 and al[y-1,x]) or (y<71 and al[y+1,x]) or (x>0 and al[y,x-1]) or (x<47 and al[y,x+1])): o[y,x]=O
    return o
def tray(x0,y,w):
    t=np.zeros((72,48,4),np.uint8)
    rect(t,x0,y,w,2,(233,238,244,255)); rect(t,x0+1,y+2,w-2,1,(174,182,196,255))
    cx=x0+w//2; rect(t,cx-3,y-2,7,2,(200,116,58,255)); rect(t,cx-2,y-3,4,1,(224,154,82,255)); px(t,cx-1,y-2,(242,210,138,255))
    return outline(t)
def knife(x,y,d):
    t=np.zeros((72,48,4),np.uint8)
    rect(t,x,y,1,3,(90,58,36,255))
    for k in range(5): px(t,x+d*(1+k),y,(223,229,238,255) if k<4 else (154,163,180,255))
    for k in range(4): px(t,x+d*(1+k),y+1,(154,163,180,255))
    return outline(t)
def ladle(x,y):
    t=np.zeros((72,48,4),np.uint8)
    for k in range(6): px(t,x,y+k,(138,90,52,255))
    rect(t,x-1,y+6,3,2,(174,182,196,255)); px(t,x-1,y+6,(223,229,238,255))
    return outline(t)
HAND={'front':(34,48),'side':(31,49),'back':(34,48)}  # 오른손(화면 기준) 대략 위치
def anim_frames(v,base,walk):
    F={}
    F['idle']=[base,base,breath(base),breath(base)]
    F['walk']=walk
    F['run']=[bob(w,v,(-1 if i%2 else 0)) if False else w for i,w in enumerate(walk)]
    F['interact']=[base,bob(base,v,1),base]
    hx,hy=HAND[v]
    ck=[];ch=[]
    for i,(ox,oy) in enumerate([(0,0),(1,-1),(0,-2),(-1,-1)]):
        f=bob(base,v,1 if i%2 else 0).copy()
        if v!='back': over(f,ladle(hx+ox-1,hy-4+oy))
        ck.append(f)
    for i,oy in enumerate([0,-3,-1,1]):
        f=bob(base,v,1 if i==3 else 0).copy()
        if v!='back': over(f,knife(hx-2,hy-1+oy,-1 if v=='front' else -1))
        ch.append(f)
    F['cook']=ck; F['chop']=ch
    def withtray(a):
        if v=='front': return over(a.copy(),tray(12,44,24))
        if v=='side': return over(a.copy(),tray(9,45,20))
        t=tray(11,42,26); return over(t,a.copy())
    F['carry']=[withtray(base),withtray(breath(base))]
    F['carrywalk']=[withtray(w) for w in walk]
    F['sit']=[crouch(base,v,6),crouch(breath(base),v,6)]
    return F
def apron_recolor(img,ramp):
    if ramp is None: return img
    a=img.copy(); h,w=a.shape[:2]
    for y in range(h):
        for x in range(w):
            r,g,b,al=a[y,x]
            if al==0 or (y%72)<31: continue
            H,L,S=colorsys.rgb_to_hls(r/255,g/255,b/255)
            if 29.5<=H*360<=40 and S>=0.12 and 0.18<=L<=0.64:
                tr,tg,tb=colorsys.hls_to_rgb(ramp[0]/360,L*ramp[2],ramp[1])
                a[y,x]=(int(tr*255),int(tg*255),int(tb*255),255)
    return a
def build(name,ramp=None,out=None):
    views={}
    for v in ['front','side','back']:
        base=ld(G+f'idle_{name}_{v}.png'); walk=[ld(G+f'walk_{name}_{v}_{i}.png') for i in range(4)]
        views[v]=anim_frames(v,base,walk)
    total=sum(n for _,n in ANIMS)
    sheet=np.zeros((72*4,48*total,4),np.uint8)
    for d,(v,mir) in enumerate([('front',0),('side',0),('side',1),('back',0)]):
        c=0
        for a,n in ANIMS:
            for i in range(n):
                f=views[v][a][i]
                if mir: f=f[:,::-1]
                sheet[d*72:(d+1)*72,c*48:(c+1)*48]=f; c+=1
    sheet=apron_recolor(sheet,ramp)
    Image.fromarray(sheet).save(OUT+(out or name)+'.png',optimize=True)
    return total
t=build('silver',None,'hero0')
build('silver',(222,0.35,1.0),'hero1')   # 남색 앞치마
build('silver',(355,0.42,0.95),'hero2')  # 검붉은 앞치마
build('navy'); build('brown')
print('frames',t)

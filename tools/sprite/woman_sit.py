# 마렌(npc_woman) 앉은 모습: 선 그림의 상체를 그대로 내리고, 치마(무릎·늘어진 천)와 신발 위치만 새로 만든다
# 선 그림(0번 칸)에서 만들어 앉기 칸(29·30번)에만 쓴다. 사용(저장소 루트): python tools/sprite/woman_sit.py
from PIL import Image
PATH='assets/sprites/npc/npc_woman.png'
SRC=Image.open(PATH).convert('RGBA')
O=(24,18,30,255); HI=(90,94,116,255); A=(87,92,114,255); V=(70,76,95,255); C=(59,65,83,255); N=(53,58,74,255)
def idle(d): return SRC.crop((0,d*72,48,d*72+72)).load()
lum=lambda c:.3*c[0]+.59*c[1]+.11*c[2]
def upper(d,last,waist):
    # 치마색이 아닌 것(머리·숄·손·가방) + 거기 붙은 외곽선 + 허리 바로 아래 치마 몇 줄
    p=idle(d); m={}
    warm=lambda x,y:0<=x<48 and p[x,y][3] and lum(p[x,y])>=34 and p[x,y][2]-p[x,y][0]<8
    for y in range(last+1):
        for x in range(48):
            c=p[x,y]
            if not c[3]: continue
            if y<=waist or warm(x,y) or (lum(c)<34 and any(warm(x+a,y+b) for a,b in((1,0),(-1,0),(0,1),(0,-1)))): m[x,y]=c
    return m
def shoes(d,x0,x1,y0,dx,dy=0): 
    p=idle(d); return {(x+dx,y+dy):p[x,y] for y in range(y0,68) for x in range(x0,x1+1) if p[x,y][3] and p[x,y][2]-p[x,y][0]<8}
def skirt(sp,col):
    m={}
    for y,(a,b) in sp.items():
        for x in range(a,b+1):
            edge=x in(a,b) or any(not(y+k in sp and sp[y+k][0]<=x<=sp[y+k][1]) for k in(-1,1))
            m[x,y]=O if edge else col(x,y)
    return m
def left(b):
    sp={48:(13,28),49:(11,33),50:(9,35),51:(8,36),52:(7,36),53:(7,36),54:(7,36),55:(7,35),56:(8,34),57:(8,32),58:(8,29),59:(8,27),60:(9,27),61:(9,26),62:(15,26),63:(16,25)}
    crease={(17,53),(18,52),(19,52),(20,51),(21,51),(22,50),(23,50)}
    def col(x,y):
        if (x,y) in crease: return N
        near=x>16; k=55 if near else 52                       # 무릎 높이: 먼 다리 52, 가까운 다리 55
        if x>27: return V if y<54 else C
        if y<k: return A
        if y==k: return HI if (9<=x<=14 or 18<=x<=25) else V
        if x in(16,17) and y>53: return N                     # 두 다리 사이
        if y==k+1: return V
        i=x-(18 if near else 9)
        return (V,A,V,C,N,V,C,C,C,C)[i] if near else (V,V,C,V,C,C,C)[max(0,i)]
    return [shoes(1,13,20,63,-6,-1),shoes(1,24,31,63,-7),{k:(V if k[1]==48 and 14<k[0]<26 else c) for k,c in skirt(sp,col).items()}],upper(1,54,43),4+b
def front(b):
    sp={49:(14,32),50:(12,34),51:(11,35),52:(11,35),53:(11,35),54:(11,35),55:(11,35),56:(12,34),57:(12,34),58:(12,34),59:(13,33),60:(13,33),61:(13,33),62:(14,32),63:(15,31)}
    def col(x,y):
        r=abs(x-23); kx=min(abs(x-17),abs(x-29))
        if r==0 and y>50: return N
        if y<54: return V if r==1 or r>10 else A
        if y==54: return HI if kx<4 else V
        if y==55: return A if kx<4 else C
        if r<=2: return N if y<59 else C
        if y==56: return V
        return (A if y<60 else V,V,V,C,C,C)[min(kx,5)] if kx!=2 or y<58 else N
    return [shoes(0,14,21,64,0),shoes(0,25,31,64,0),skirt(sp,col)],upper(0,51,44),5+b
def back(b):
    sp={54:(14,32),55:(12,34),56:(11,35),57:(10,36),58:(10,36),59:(10,36),60:(10,36),61:(11,35),62:(12,34),63:(13,33),64:(15,31)}
    p=idle(3)
    def col(x,y):                                            # 원본 뒷치마 주름을 그대로, 세로로만 눌러서
        c=p[max(13,min(34,x)),(53,54,55,55,56,57,58,59,60,61,62)[y-54]]
        return V if lum(c)<34 or c[0]>c[2] else c
    return [shoes(3,16,22,64,0),shoes(3,26,32,64,0),skirt(sp,col)],upper(3,53,50),6+b
def frame(fn,b):
    lay,up,dy=fn(b); im=Image.new('RGBA',(48,72)); o=im.load()
    for l in lay:
        for(x,y),c in l.items():
            if 0<=x<48 and y<68:o[x,y]=c
    for(x,y),c in up.items():
        if y+dy<68:o[x,y+dy]=c
    return im
def build():
    r={}
    for b in(0,1):
        r[0,b]=frame(front,b); r[1,b]=frame(left,b); r[2,b]=r[1,b].transpose(Image.FLIP_LEFT_RIGHT); r[3,b]=frame(back,b)
    return r
if __name__=='__main__':
    for (d,b),im in build().items(): SRC.paste(im,((29+b)*48,d*72))
    SRC.save(PATH); print('앉기 8칸 저장')

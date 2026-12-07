from render import *
from head_fr import head, outline, pts, hline
BW,BH=24,34
def newb(): return [['.']*BW for _ in range(BH)]
def rect(g,c,x0,x1,y0,y1):
    for y in range(y0,y1+1): hline(g,c,x0,x1,y)
def body_idle():
    g=newb()
    # neck
    rect(g,'u',10,13,0,1)
    # torso
    for y in range(1,15):
        l,r=(6,17) if y<=4 else ((7,16) if y<=12 else (6,17))
        for x in range(l,r+1): g[y][x]='i' if x<r-3 else ('j' if x<r else 'l')
    # shirt collar
    hline(g,'j',9,14,1); pts(g,'t',[(11,1),(12,1)])
    # apron straps + bib
    for y in range(1,5):
        for x in (8,9): g[y][x]='K'
        for x in (14,15): g[y][x]='L'
    for y in range(4,15):
        for x in range(8,16): g[y][x]='K' if x<11 else ('L' if x<14 else 'M')
    hline(g,'L',8,15,4)
    # skirt part
    for y in range(15,19):
        for x in range(7,17): g[y][x]='K' if x<10 else ('L' if x<14 else 'M')
    hline(g,'N',7,16,19); hline(g,'M',7,9,18)
    # apron pocket
    rect(g,'L',9,13,9,11); hline(g,'M',9,13,11); pts(g,'K',[(9,9),(10,9),(11,9)])
    pts(g,'N',[(9,12),(13,12)])
    # apron edges
    for y in range(5,19): g[y][7 if y>=15 else 8]='M'
    # arms (near) screen-left
    for y in range(3,8):
        for x in range(3,7): g[y][x]='i' if x<5 else 'j'
    hline(g,'l',3,6,8)
    for y in range(9,13):
        for x in range(3,6): g[y][x]='s' if x<5 else 't'
    rect(g,'t',3,5,13,14); pts(g,'u',[(5,13),(5,14),(4,14)]); 
    # far arm
    for y in range(3,8):
        for x in range(18,21): g[y][x]='j' if x<20 else 'l'
    hline(g,'l',18,20,8)
    for y in range(9,13):
        for x in range(18,21): g[y][x]='t' if x<20 else 'u'
    rect(g,'u',18,20,13,14)
    # legs
    for y in range(19,29):
        for x in range(8,12): g[y][x]='p' if x<10 else 'q'
        for x in range(13,17): g[y][x]='q' if x<15 else 'r'
    hline(g,'r',8,11,28); hline(g,'r',13,16,28)
    pts(g,'q',[(11,19),(11,20),(12,19),(12,20)])
    # shoes (toes right)
    for y,(a,b_) in {29:(7,13),30:(7,14),31:(7,14)}.items():
        for x in range(a,b_+1): g[y][x]='x' if y==29 else 'y'
    for y,(a,b_) in {29:(12,17),30:(12,18),31:(12,19)}.items():
        for x in range(a,b_+1): g[y][x]='x' if y==29 else 'y'
    hline(g,'z',7,14,32); hline(g,'z',12,19,32)
    pts(g,'x',[(8,30),(9,30),(10,30),(13,30),(14,30),(15,30)])
    pts(g,'z',[(13,29),(12,29)])
    return g
def compose(hd,bd,hx=9,hy=3,bx=12,by=28,W=48,H=64):
    cv=[['.']*W for _ in range(H)]
    def blit(g,ox,oy):
        for y,r in enumerate(g):
            for x,c in enumerate(r):
                if c!='.' and 0<=ox+x<W and 0<=oy+y<H: cv[oy+y][ox+x]=c
    blit(bd,bx,by); blit(hd,hx,hy)
    return cv
if __name__=='__main__':
    hd=head(); bd=body_idle()
    cv=compose(hd,bd); cv=outline(cv)
    rows=[''.join(r) for r in cv]
    im=grid_to_img(rows); zoom(im,10).save('/tmp/fr0.png')

from render import *
W,H=30,28
def new(): return [['.']*W for _ in range(H)]
def outline(g,c='O'):
    h=len(g);w=len(g[0]);out=[r[:] for r in g]
    for y in range(h):
        for x in range(w):
            if g[y][x]=='.':
                for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
                    nx,ny=x+dx,y+dy
                    if 0<=nx<w and 0<=ny<h and g[ny][nx]!='.': out[y][x]=c;break
    return out
def pts(g,c,lst):
    for x,y in lst: g[y][x]=c
def hline(g,c,x0,x1,y):
    for x in range(x0,x1+1): g[y][x]=c
EXT={1:(10,17),2:(8,19),3:(6,21),4:(5,22),5:(4,24),6:(3,25),7:(3,26),8:(2,26),
     9:(2,26),10:(2,26),11:(2,26),12:(2,26),13:(2,26),14:(2,26),15:(2,27),16:(3,27),17:(3,27),
     18:(4,27),19:(5,27),20:(6,26),21:(8,26),22:(10,25),23:(12,24),24:(14,22),25:(16,20)}
FACE={14:(9,26),15:(8,26),16:(8,27),17:(8,27),18:(8,27),19:(8,27),20:(9,27),21:(10,26),22:(11,25),23:(12,24),24:(14,22),25:(16,20)}
HAIR={1:'aaaabbbb',2:'aaaaabbbbbbc',3:'aaaaaabbbbbbbbcc',4:'aaaaabbbbbbbbbbbcc',
      5:'aaabbbbbbbbbbbbbbbbbcc'[:21],6:'aa'+'b'*19+'cc',7:'a'+'b'*20+'ccc',8:'b'*21+'cccc'}
def top(x): return 8+(x>=12)+(x>=20)
def head():
    g=new()
    for y,s in HAIR.items():
        l=EXT[y][0]
        assert len(s)==EXT[y][1]-l+1,(y,len(s))
        for i,c in enumerate(s): g[y][l+i]=c
    # parting lines sweeping back
    pts(g,'c',[(20,3),(19,4),(18,5),(17,6),(16,7),(15,8)])
    pts(g,'c',[(13,2),(12,3),(11,4),(10,5),(9,6),(8,7)])
    pts(g,'d',[(15,8),(8,7)])
    # back hair under band
    for y in range(9,23):
        l=EXT[y][0]
        for x in range(l,26):
            if x>=FACE.get(y,(99,0))[0]: break
            g[y][x]='c'
    for y in range(12,23):
        l=EXT[y][0]
        g[y][l]='d'; 
        if y>=17: g[y][l+1]='d'
    pts(g,'d',[(6,21),(7,21),(8,21),(9,22),(10,22)])
    # face
    for y,(l,r) in FACE.items():
        for x in range(l,r+1): g[y][x]='s'
        g[y][r]='u'
        if y>=17: g[y][r-1]='t'
        if y>=21:
            for x in range(l,r): g[y][x]='t'
        if y>=23:
            for x in range(l,r+1): g[y][x]='u'
    # forehead shade under band
    hline(g,'t',9,26,14)
    # ear
    pts(g,'t',[(7,18),(8,18),(7,19),(8,19),(7,20),(8,20)]); pts(g,'u',[(8,19),(8,20),(7,21)])
    pts(g,'c',[(8,15),(8,16),(8,17),(9,15)])  # sidelock
    # bandana
    for x in range(2,27):
        y0=top(x); cols=['e','f','f','g']
        for k,c in enumerate(cols): g[y0+k][x]=c
    for x in range(3,13): g[top(x)][x]='e'
    for x in range(20,27): g[top(x)+3][x]='h'
    # tails at left
    for y,xs in {11:(1,3),12:(1,3),13:(1,3),14:(1,3),15:(1,2),16:(1,2),17:(1,1)}.items():
        hline(g,'f',xs[0],xs[1],y)
    pts(g,'e',[(1,11),(2,11),(1,12)]); pts(g,'g',[(3,12),(3,13),(3,14),(2,15),(2,16),(1,17),(1,16)])
    # bangs locks (3 swept locks, tips point down-left)
    for s_,ws in ((12,(4,3,2,1)),(17,(4,3,2,1)),(22,(4,3,2))):
        yb=top(s_)+3
        for k,w in enumerate(ws):
            for i in range(w):
                x=s_+i-(k//2); g[yb+1+k][x]='b'
            g[yb+1+k][s_+w-1-(k//2)]='c'
        g[yb+1][s_]='a'; g[yb+1][s_+1]='a'
    # eyes
    pts(g,'k',[(13,17),(14,17),(13,18),(14,18),(13,19),(14,19)]); pts(g,'w',[(13,17)])
    pts(g,'k',[(22,17),(23,17),(22,18),(23,18),(22,19),(23,19)]); pts(g,'w',[(22,17)])
    # blush
    pts(g,'B',[(11,20),(12,20),(11,21)]); pts(g,'B',[(24,20),(25,20)])
    # nose, mouth
    pts(g,'u',[(19,20),(20,20)]); pts(g,'v',[(20,21)])
    pts(g,'m',[(18,22),(19,22),(20,22)]); pts(g,'v',[(17,22),(21,22)])
    return g
if __name__=='__main__':
    g=head(); g=outline(g)
    rows=[''.join(r) for r in g]
    im=grid_to_img(rows); zoom(im,16).save('/tmp/h0.png')

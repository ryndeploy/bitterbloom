# assets/ 의 시트·초상화 PNG → src/gfx/sprite_sheets.js (data URI, file:// 에서도 동작)
# 사용: python3 tools/sprite/embed.py  (저장소 루트에서)
import base64, os
R=os.path.join(os.path.dirname(__file__),'..','..')
SHEETS=[('hero0','player/hero0'),('hero1','player/hero1'),('hero2','player/hero2'),
        ('staff_navy','staff/staff_navy'),('staff_brown','staff/staff_brown'),
        ('hero0_walk','player/hero0_walk'),('hero1_walk','player/hero1_walk'),('hero2_walk','player/hero2_walk'),
        ('npc_merchant','npc/npc_merchant'),('npc_woman','npc/npc_woman'),('npc_elder','npc/npc_elder'),
        ('staff_navy_walk','staff/staff_navy_walk'),('staff_brown_walk','staff/staff_brown_walk'),
        ('npc_merchant_walk','npc/npc_merchant_walk'),('npc_woman_walk','npc/npc_woman_walk'),('npc_elder_walk','npc/npc_elder_walk'),
        ('cust_courier','customer/cust_courier'),('cust_courier_walk','customer/cust_courier_walk'),
        ('cust_smith','customer/cust_smith'),('cust_smith_walk','customer/cust_smith_walk'),
        ('cust_guard','customer/cust_guard'),('cust_guard_walk','customer/cust_guard_walk')]
# 뒤 대각선 정지 원화(96×72: 뒤 왼쪽 · 뒤 오른쪽) — 승인된 캐릭터만 파일이 있음
for k,p in list(SHEETS):
    if not k.endswith('_walk') and os.path.exists(os.path.join(R,'assets/sprites/'+p+'_bdiag.png')):
        SHEETS.append((k+'_bdiag',p+'_bdiag'))
        # 뒤 대각선 걷기 8칸(384×72: 뒤 왼쪽, 뒤 오른쪽은 게임에서 좌우 반전) — 있을 때만
        if os.path.exists(os.path.join(R,'assets/sprites/'+p+'_bdwalk.png')): SHEETS.append((k+'_bdwalk',p+'_bdwalk'))
# 의자에 걸터앉기: 뒤 대각선(_bdsit 48×72) · 앞 대각선(_fsit 96×72: 가만히·숨쉬기). 왼쪽만 있고 오른쪽은 게임에서 좌우 반전 — 있을 때만
for k,p in list(SHEETS):
    if '_walk' in k or k.endswith(('_bdiag','_bdwalk')): continue
    for x in ('_bdsit','_fsit'):
        if os.path.exists(os.path.join(R,'assets/sprites/'+p+x+'.png')): SHEETS.append((k+x,p+x))
PORTRAITS=['hero','merchant','woman','elder']
def uri(p): return 'data:image/png;base64,'+base64.b64encode(open(os.path.join(R,p),'rb').read()).decode()
L=['// 자동 생성 (tools/sprite/embed.py) — 48×72 캐릭터 시트·80×80 초상화를 data URI 로 담아 file:// 에서도 불러온다','BB.SPRITE_SHEETS = {']
L+=[f"  {k}: '{uri('assets/sprites/'+p+'.png')}'," for k,p in SHEETS]
L+=['};','BB.PORTRAITS = {']
L+=[f"  {k}: '{uri('assets/portraits/p80_'+k+'.png')}'," for k in PORTRAITS]
L+=['};','']
open(os.path.join(R,'src/gfx/sprite_sheets.js'),'w',encoding='utf-8').write('\n'.join(L))
print('ok')

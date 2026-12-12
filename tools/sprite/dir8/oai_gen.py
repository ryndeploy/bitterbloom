# OpenAI 이미지 편집으로 캐릭터별 뒤 왼쪽 대각선 그림 생성 (키는 환경에 저장된 네트워크 비밀로 자동 주입)
# 사용: python3 tools/sprite/dir8/oai_gen.py 이름  → tools/sprite/dir8/oai/{이름}_ref.png, {이름}_gen{0,1}.png
import sys, json, base64, subprocess
from PIL import Image
CHARS = {
    'staff_brown': ('assets/sprites/staff/staff_brown.png',
        'a young restaurant staff member with messy brown hair, cream shirt with rolled sleeves, green apron (from behind only its waist ties/bow and a thin side edge show), dark olive trousers and boots'),
    'staff_navy': ('assets/sprites/staff/staff_navy.png',
        'a young restaurant staff member with messy dark navy hair, white shirt, blue apron (from behind only its waist ties/bow and a thin side edge show), dark navy trousers and dark shoes'),
    'npc_elder': ('assets/sprites/npc/npc_elder.png',
        'an old man with a brown bowler hat, white hair and beard, cream shirt, green vest, brown trousers, brown shoes, holding a wooden walking cane in his right hand (the cane is on the camera side and visible beside his right leg)'),
    'npc_merchant': ('assets/sprites/npc/npc_merchant.png',
        'a stocky merchant with a red bandana tied at the back of his head (knot and tails visible), dark brown hair, cream shirt with rolled sleeves, olive green vest, brown belt and trousers, brown boots, carrying a woven basket of red fruit in his right hand (visible on the camera side)'),
    'npc_woman': ('assets/sprites/npc/npc_woman.png',
        'a young woman with long wavy brown hair hanging down her back, mustard yellow shawl over her shoulders, white blouse, long navy blue skirt, brown shoes, a small cream cloth bag on a strap over her shoulder'),
}
PROMPT = """This image shows one pixel-art character sprite in three views, left to right: FRONT, FRONT-LEFT three-quarter view, and BACK view. Each sprite pixel is drawn as a 6x6 block. The character is {desc}.

Draw the SAME character, alone, centered on a plain flat white background, in a NEW direction: BACK-LEFT three-quarter rear view. The character has turned away from the camera and faces toward the upper-left of the screen (diagonally away). We see mostly the back plus a little of the left side.
{head}
Requirements for the turn:
- The whole body is rotated, not only the head: shoulders, chest, pelvis and both legs all face the upper-left diagonal. The torso and hips are seen at a 3/4 angle from behind, so the right shoulder (nearer the camera) appears wider and the left side of the body recedes.
- Head shows the back of the head and hair, with only a sliver of the left cheek/ear edge. No face visible.
- Feet seen from behind (heels toward camera), toes pointing up-left.
- Standing still, arms relaxed at sides.
- Keep every costume detail and prop of the given sprites, seen from this new angle.

Style requirements: identical pixel-art style, identical palette, identical 1-pixel dark outline, identical head size and body proportions and identical height as the given sprites. Hard edges, no anti-aliasing, no blur, no gradients. No text, no labels, no shadow."""

# 머리 크기 강조 (2026-12-11): 첫 시안들이 머리를 앞 왼쪽보다 작게 그려서 추가. 주인공 승인 프롬프트와 같은 방식
HEAD = """
MOST IMPORTANT - HEAD SIZE:
- The head (including hair{hat}) must be exactly as BIG as in the FRONT-LEFT view: same head width and same head height. Do NOT make the head smaller from behind.
- The back of the head is round and full, as wide as the FRONT-LEFT head; the hair keeps the same volume and silhouette as in the front views.
- Only a small bit of neck shows under the hair. Body is NOT enlarged: keep the body width and height exactly as the given sprites.
"""
HAT = {'npc_elder': ' and the bowler hat', 'npc_merchant': ' and the bandana'}

def prompt(name, desc, big_head):
    return PROMPT.format(desc=desc, head=HEAD.format(hat=HAT.get(name, '')) if big_head else '')

def ref(src, out):
    im = Image.open(src).convert('RGBA')
    canvas = Image.new('RGBA', (1024, 1024), (255, 255, 255, 255))
    for i, r in enumerate((0, 1, 3)):
        f = im.crop((0, r * 72, 48, r * 72 + 72)).resize((288, 432), Image.NEAREST)
        canvas.alpha_composite(f, (40 + i * 330, 280))
    canvas.convert('RGB').save(out)

def api_key():
    # 1) 환경 변수 2) Windows 사용자 환경 변수(setx·SetEnvironmentVariable 로 저장, 열린 셸엔 아직 없을 수 있음) 3) 클라우드용 자리표시
    import os
    k = os.environ.get('OPENAI_API_KEY')
    if not k and os.name == 'nt':
        import winreg
        try:
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, 'Environment') as h: k = winreg.QueryValueEx(h, 'OPENAI_API_KEY')[0]
        except OSError: k = None
    return (k or 'sk-dummy').strip()

if __name__ == '__main__':
    # 사용: oai_gen.py 이름 [접미어]  · 접미어(예: head)를 주면 머리 크기 강조 프롬프트로 {이름}_{접미어}{0,1}.png 에 저장 (기존 gen 파일은 건드리지 않음)
    name = sys.argv[1]; tag = sys.argv[2] if len(sys.argv) > 2 else 'gen'; src, desc = CHARS[name]; D = 'tools/sprite/dir8/oai/'
    ref(src, D + name + '_ref.png')
    p = prompt(name, desc, tag != 'gen')
    open(D + name + ('_prompt.txt' if tag == 'gen' else f'_{tag}_prompt.txt'), 'w', encoding='utf-8').write(p)
    # 키는 명령줄에 넣지 않고 curl 설정(표준 입력)으로 넘긴다. 클라우드 환경은 네트워크 비밀이 sk-dummy 를 바꿔 끼움
    r = subprocess.run(['curl', '-s', '-K', '-', 'https://api.openai.com/v1/images/edits',
                        '-F', 'model=gpt-image-2', '-F', f'image[]=@{D}{name}_ref.png', '--form-string', 'prompt=' + p,
                        '-F', 'size=1024x1024', '-F', 'quality=high', '-F', 'n=2'],
                       input=f'header = "Authorization: Bearer {api_key()}"\n', capture_output=True, text=True, encoding='utf-8')
    d = json.loads(r.stdout)
    if 'data' not in d: print(name, d); sys.exit(1)
    for i, x in enumerate(d['data']):
        open(f'{D}{name}_{tag}{i}.png', 'wb').write(base64.b64decode(x['b64_json']))
    print(name, 'ok', len(d['data']))

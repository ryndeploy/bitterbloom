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

Requirements for the turn:
- The whole body is rotated, not only the head: shoulders, chest, pelvis and both legs all face the upper-left diagonal. The torso and hips are seen at a 3/4 angle from behind, so the right shoulder (nearer the camera) appears wider and the left side of the body recedes.
- Head shows the back of the head and hair, with only a sliver of the left cheek/ear edge. No face visible.
- Feet seen from behind (heels toward camera), toes pointing up-left.
- Standing still, arms relaxed at sides.
- Keep every costume detail and prop of the given sprites, seen from this new angle.

Style requirements: identical pixel-art style, identical palette, identical 1-pixel dark outline, identical head size and body proportions and identical height as the given sprites. Hard edges, no anti-aliasing, no blur, no gradients. No text, no labels, no shadow."""

def ref(src, out):
    im = Image.open(src).convert('RGBA')
    canvas = Image.new('RGBA', (1024, 1024), (255, 255, 255, 255))
    for i, r in enumerate((0, 1, 3)):
        f = im.crop((0, r * 72, 48, r * 72 + 72)).resize((288, 432), Image.NEAREST)
        canvas.alpha_composite(f, (40 + i * 330, 280))
    canvas.convert('RGB').save(out)

if __name__ == '__main__':
    name = sys.argv[1]; src, desc = CHARS[name]; D = 'tools/sprite/dir8/oai/'
    ref(src, D + name + '_ref.png')
    open(D + name + '_prompt.txt', 'w').write(PROMPT.format(desc=desc))
    r = subprocess.run(['curl', '-s', 'https://api.openai.com/v1/images/edits', '-H', 'Authorization: Bearer sk-dummy',
                        '-F', 'model=gpt-image-2', '-F', f'image[]=@{D}{name}_ref.png', '--form-string', 'prompt=' + PROMPT.format(desc=desc),
                        '-F', 'size=1024x1024', '-F', 'quality=high', '-F', 'n=2'], capture_output=True, text=True)
    d = json.loads(r.stdout)
    if 'data' not in d: print(name, d); sys.exit(1)
    for i, x in enumerate(d['data']):
        open(f'{D}{name}_gen{i}.png', 'wb').write(base64.b64decode(x['b64_json']))
    print(name, 'ok', len(d['data']))

# 식당 손님 2단계: 확정한 앞 왼쪽 도트를 기준으로 나머지 방향을 한 장씩 만든다 (한 장 = 유료 이미지 1장)
# 사용(저장소 루트): python tools/sprite/customers/directions.py 이름 방향   방향: front | back | bdiag | sit | sitback
#  → customers/oai/{이름}_{방향}.png. 이미 있으면 멈춘다(--again 이면 {방향}_2 … 로 새로 저장), --dry 는 기준 그림과 문구만
# bdiag·sitback 은 back 결과를 함께 보내 뒷모습 옷 모양을 맞춘다
import base64, json, os, subprocess, sys
from PIL import Image
sys.path.insert(0, 'tools/sprite/dir8')
from oai_gen import api_key

D = 'tools/sprite/customers/oai/'
CHARS = {'cust_courier': dict(src='tools/sprite/customers/courier_left.png',
    desc='a young courier with a soft brown newsboy cap, short chestnut hair sticking out under it, cream shirt with rolled-up sleeves, '
         'dark teal dungarees with two shoulder straps, a rust-red neckerchief and brown ankle boots, empty hands',
    back='From behind: the back of the cap and a fringe of chestnut hair under it, the knotted neckerchief band around the neck, '
         'the two dungaree straps crossing in an X on the cream shirt and running down to the high back of the teal dungarees',
    same='cap shape and size, hair colour', copy='the back of the cap, hair, neckerchief, shirt and straps'),
  'cust_smith': dict(src='tools/sprite/customers/smith_left.png',
    desc='a sturdy blacksmith with short swept-back black hair and no hat, thick black eyebrows, a short black beard along the jaw, warm tanned skin, '
         'a brick-red shirt with sleeves rolled above the elbow, a dark brown leather apron with a bib and a brown belt with a small brass buckle, '
         'charcoal trousers and heavy dark grey boots, empty hands',
    back='From behind: short swept-back black hair down to the nape, a strip of tanned neck, both ears, the brick-red shirt across broad shoulders, '
         'two dark brown apron straps meeting in the middle of the upper back, the brown belt tied around the waist with a small knot, '
         'the side edges of the leather apron just visible at the hips, charcoal trousers and dark grey boots. No buckle, no apron bib on the back',
    same='hair shape and volume, hair colour, beard', copy='the back of the hair, the neck, shirt, apron straps and belt'),
  'cust_guard': dict(src='tools/sprite/customers/guard_left.png',
    desc='a sleepy, kind night watchman with a round grey steel kettle helmet with a narrow brim, short ash-brown hair showing under it, a neat brown moustache, '
         'a mustard-yellow scarf, a slate-blue quilted coat with vertical stitching reaching mid-thigh, a brown leather belt with a grey buckle, '
         'one small brass key hanging from the belt at his left hip, dark grey trousers and tall brown boots, empty hands',
    back='From behind: the back of the round steel helmet with its brim, short ash-brown hair and both ears under it, the mustard-yellow scarf wrapped around the neck, '
         'the slate-blue quilted coat with vertical stitching, the plain brown belt around the waist, dark grey trousers and tall brown boots. No buckle, no key, no weapon on the back',
    same='helmet shape and size, hair colour, moustache', copy='the back of the helmet, hair, scarf, coat and belt')}
NAVY = 'assets/sprites/staff/staff_navy'
POSE = {   # 자세 기준: 남색 직원의 같은 방향 칸 (파일, 왼쪽 칸 x, 줄 y)
    'front': (NAVY + '.png', 0, 0), 'back': (NAVY + '.png', 0, 216), 'bdiag': (NAVY + '_bdiag.png', 0, 0),
    'sit': (NAVY + '.png', 29 * 48, 72), 'sitback': (NAVY + '.png', 29 * 48, 216)}
VIEW = {
    'front': 'straight FRONT view, standing still, facing the viewer, arms relaxed at the sides, both eyes visible and symmetrical',
    'back': 'straight BACK view, standing still, facing directly away from the viewer, arms relaxed at the sides. No face visible. {back}',
    'bdiag': 'BACK-LEFT three-quarter rear view, standing still: the whole body (head, shoulders, hips and both legs) is turned away toward the upper-left of the screen. '
             'Mostly the back is visible, plus a thin sliver of the left cheek edge; no eyes, no face. Heels toward the viewer. {back}',
    'sit': 'FRONT-LEFT three-quarter view like image 1, but SITTING: thighs forward toward the lower-left, knees bent, lower legs hanging down, both boots visible, hands resting on the thighs. '
           'Do not draw any chair or stool',
    'sitback': 'straight BACK view, SITTING: seen from directly behind, body lower than when standing, hips wide on an invisible seat, only the lower legs and boots visible below. '
               'No face visible. Do not draw any chair or stool. {back}'}
PROMPT = """Image 1 is the finished pixel-art sprite of one game character: {desc}. Each sprite pixel is drawn as a 10x10 block.
Image 2 shows a DIFFERENT character of the same game. Use image 2 ONLY for the direction and the pose, never for face, hair, clothes or colours.{third}

Draw the SAME character as image 1, alone, in this new view: {view}.

- It must be recognisably the same person: identical {same}, clothes, colours and boots as image 1.
- Identical head size and body width as image 1, and the same scale: each sprite pixel stays one 10x10 block{tall}.
- Same pixel-art style: flat colours taken from image 1, closed 1-pixel dark outline around the whole figure, a dark chin line between face and neck, light from the upper left.
- Centred, full body with margin on every side, plain flat white background.
- Hard square pixels, no anti-aliasing, no blur, no gradients, no text, no labels, no shadow on the ground."""


def big(im, out):
    c = Image.new('RGBA', (1024, 1024), (255, 255, 255, 255)); c.alpha_composite(im.resize((480, 720), Image.NEAREST), (272, 150)); c.convert('RGB').save(out)


def main():
    name, view = sys.argv[1:3]; ch = CHARS[name]; out = f'{D}{name}_{view}.png'; n = 2
    if os.path.exists(out):
        if '--again' not in sys.argv: sys.exit('이미 있음: ' + out)
        while os.path.exists(f'{D}{name}_{view}_{n}.png'): n += 1
        out = f'{D}{name}_{view}_{n}.png'
    r1, r2 = f'{D}{name}_ref.png', f'{D}pose_{view}.png'; f, x, y = POSE[view]
    big(Image.open(ch['src']).convert('RGBA'), r1); big(Image.open(f).convert('RGBA').crop((x, y, x + 48, y + 72)), r2)
    refs = [r1, r2]; third = ''
    if view in ('bdiag', 'sitback'):
        refs.append(f'{D}{name}_back.png'); third = '\nImage 3 is the same character as image 1 seen from behind: copy ' + ch['copy'] + ' from it.'
    p = PROMPT.format(desc=ch['desc'], same=ch['same'], third=third, view=VIEW[view].format(back=ch['back']), tall='' if 'sit' in view else ', about 66 blocks tall')
    open(out[:-4] + '_prompt.txt', 'w', encoding='utf-8').write(p)
    if '--dry' in sys.argv: print('요청 안 함(미리보기)'); return
    key = api_key()
    if not (key.isascii() and key.startswith('sk-')): sys.exit('OPENAI_API_KEY 가 진짜 키가 아님. 요청하지 않고 멈춤')
    args = [a for q in refs for a in ('-F', 'image[]=@' + q)]
    r = subprocess.run(['curl', '-s', '-K', '-', 'https://api.openai.com/v1/images/edits', '-F', 'model=gpt-image-2', *args, '--form-string', 'prompt=' + p,
                        '-F', 'size=1024x1024', '-F', 'quality=high', '-F', 'n=1'],
                       input=f'header = "Authorization: Bearer {key}"\n', capture_output=True, text=True, encoding='utf-8')
    d = json.loads(r.stdout or '{}')
    if 'data' not in d: e = d.get('error', {}); sys.exit(f"{view} 실패: {e.get('type')} / {e.get('code')}")
    open(out, 'wb').write(base64.b64decode(d['data'][0]['b64_json'])); print('저장', out, '출력 토큰', d.get('usage', {}).get('output_tokens'))


if __name__ == '__main__': main()

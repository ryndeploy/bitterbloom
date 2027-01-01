# 식당 손님 새 인물 1단계: 기존 인물 앞 왼쪽 도트를 화풍 기준으로 보내 새 손님의 앞 왼쪽 모습 시안을 만든다
# 사용(저장소 루트): python tools/sprite/customers/design.py 이름   → customers/oai/{이름}_design{0,1}.png (이미지 2장 = 유료)
# 이미 시안이 있으면 멈춘다 (실수로 다시 결제하지 않게). 새로 뽑으려면 --again
import base64, json, os, subprocess, sys
from PIL import Image
sys.path.insert(0, 'tools/sprite/dir8')
from oai_gen import api_key

D = 'tools/sprite/customers/oai/'
REFS = ['staff/staff_navy', 'staff/staff_brown', 'npc/npc_elder']   # 화풍·머리 비율·모자 크기 기준
CHARS = {
    'cust_courier': 'a cheerful young man who delivers parcels around a small old European-style town: a soft brown newsboy cap '
        'with short chestnut hair sticking out under it, cream shirt with rolled-up sleeves, dark teal dungarees with two shoulder straps, '
        'a rust-red neckerchief, sturdy brown ankle boots. Empty hands, no bag, no tools',
    'cust_smith': 'a friendly, sturdy blacksmith in his late thirties who has come to eat after work, in a small old European-style town: '
        'short swept-back black hair with no hat, thick eyebrows, a short neatly trimmed black beard along the jaw, warm tanned skin, '
        'broad shoulders and strong forearms, a brick-red shirt with sleeves rolled above the elbow, a long dark brown leather work apron '
        'with a bib and a wide belt with a small brass buckle, charcoal trousers, heavy black boots. Empty hands, no gloves, no hammer, no tools',
    'cust_guard': 'a kind but sleepy night watchman in his mid-forties who drops in for a warm meal between patrols, in a small old European-style town: '
        'a simple round steel kettle helmet with a narrow brim sitting above the eyebrows (both eyes fully visible), short ash-brown hair showing at the sides, '
        'a neat brown moustache and clean-shaven chin, fair skin, a slate-blue quilted padded coat reaching mid-thigh with simple vertical stitching, '
        'a mustard-yellow scarf around the neck, a plain brown leather belt with a small ring of keys at the hip, dark grey trousers, tall dark brown boots. '
        'No cape, empty hands, no lantern, no weapon, no shield, no tools',
    'cust_scholar': 'a gentle, curious wandering scholar in his late twenties who travels from town to town and stops for a warm supper, in a small old European-style town: '
        'flaxen blond hair, parted on one side with soft bangs that leave both eyes fully visible, the long back hair tied in a low ponytail at the nape with a dark ribbon, no hat, '
        'clean-shaven, fair skin, thin light-brown eyebrows that do not merge with the eyes, slender build, '
        'a long plum-purple travelling coat reaching the knees with plain lapels and slightly worn cuffs, worn open over an oatmeal waistcoat and a cream shirt with a small soft cravat, '
        'one small closed leather-bound book hanging from a thin belt at the hip, dark umber trousers, worn brown lace-up boots. '
        'No glasses, no cape, no backpack, no bag, empty hands, no staff, no papers',
}
PROMPT = """The reference image shows three pixel-art characters from one game, all in the FRONT-LEFT three-quarter view. Each sprite pixel is drawn as a 6x6 block. Use them ONLY as the style and proportion reference.

Draw ONE NEW character who belongs in the same game: {desc}.

- Same view as the references: FRONT-LEFT three-quarter view, whole body turned toward the lower-left of the screen, standing still, arms relaxed at the sides.
- He must be clearly a different person from the three references: do not copy their faces, hair, clothes or props.
- Same proportions as the references: big head (about 2.7 heads tall in total), same eye size and simple face, same body width, about 31 pixels wide and 64 pixels tall in sprite pixels.
- The face must read as separate from the neck: a clear darker line under the chin or beard. The dark outline runs unbroken down the side of the face, so the white of the eye never touches the outside edge.
- Same pixel-art style: about 30 flat colours in total, 1-pixel dark outline, light from the upper left, 3 to 4 tones per material, hard square pixels.
- Alone, centred, full body visible with margin on every side, on a plain flat white background.
- No anti-aliasing, no blur, no gradients, no text, no labels, no shadow on the ground."""


def main():
    name = sys.argv[1]; out = [f'{D}{name}_design{i}.png' for i in (0, 1)]
    if any(map(os.path.exists, out)) and '--again' not in sys.argv: sys.exit('이미 시안이 있음: ' + ', '.join(out))
    ref = Image.new('RGBA', (1024, 1024), (255, 255, 255, 255))
    for i, r in enumerate(REFS):
        f = Image.open(f'assets/sprites/{r}.png').convert('RGBA').crop((0, 72, 48, 144)).resize((288, 432), Image.NEAREST)
        ref.alpha_composite(f, (40 + i * 330, 280))
    ref.convert('RGB').save(D + 'style_ref.png')
    p = PROMPT.format(desc=CHARS[name]); open(f'{D}{name}_design_prompt.txt', 'w', encoding='utf-8').write(p)
    if '--dry' in sys.argv: print('요청 안 함(미리보기)'); return
    key = api_key()
    if not (key.isascii() and key.startswith('sk-')): sys.exit('OPENAI_API_KEY 가 진짜 키가 아님 (안내 문구가 들어 있음). 요청하지 않고 멈춤')
    # 키는 명령줄이나 화면에 드러나지 않게 curl 설정(표준 입력)으로 넘긴다
    r = subprocess.run(['curl', '-s', '-K', '-', 'https://api.openai.com/v1/images/edits', '-F', 'model=gpt-image-2',
                        '-F', f'image[]=@{D}style_ref.png', '--form-string', 'prompt=' + p,
                        '-F', 'size=1024x1024', '-F', 'quality=high', '-F', 'n=2'],
                       input=f'header = "Authorization: Bearer {key}"\n', capture_output=True, text=True, encoding='utf-8')
    d = json.loads(r.stdout or '{}')
    if 'data' not in d:
        e = d.get('error', {}); sys.exit(f"실패: {e.get('type')} / {e.get('code')}")   # 오류 문구에 키 일부가 섞일 수 있어 종류만 출력
    for f, x in zip(out, d['data']): open(f, 'wb').write(base64.b64decode(x['b64_json']))
    print('저장', out, '사용량', d.get('usage'))


if __name__ == '__main__': main()

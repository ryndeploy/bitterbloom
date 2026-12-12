# 직원·주민 뒤 왼쪽/오른쪽 대각선: OpenAI 그림 → 원본 칸 그대로 읽기 → 원작 뒷모습 키에 맞춰 같은 줄만 빼기 → 좌우 반전
# 사용: python3 tools/sprite/dir8/build_others.py 이름 생성번호(0|1) [출력접두어]
import sys
from PIL import Image
sys.path.insert(0, 'tools/sprite/dir8')
from oai_native import native, drop_lines
from oai_redot import fix_outline, to_foot
from oai_gen import CHARS

def bbox(o):
    p = o.load()
    ys = [y for y in range(72) if any(p[x, y][3] for x in range(48))]
    xs = [x for x in range(48) if any(p[x, y][3] for y in range(72))]
    return ys, xs

def build(name, k):
    src = CHARS[name][0]
    import oai_redot
    from check import palette
    oai_redot.PAL = sorted(palette(src))   # 그 캐릭터 원작 팔레트로 색을 맞춤
    back = Image.open(src).convert('RGBA').crop((0, 216, 48, 288))
    ty, tx = bbox(back); th = len(ty)
    # k: 숫자면 {name}_gen{k}.png, 글자 포함(예: head0)이면 {name}_{k}.png
    o = native(f'tools/sprite/dir8/oai/{name}_gen{k}.png' if str(k).isdigit() else f'tools/sprite/dir8/oai/{name}_{k}.png'); ys, xs = bbox(o)
    nr = len(ys) - th
    if nr < 0: raise SystemExit(f'{name}_gen{k}: 원작보다 {-nr}줄 작음 (키우기는 안 함)')
    nc = round(len(xs) * nr / len(ys))
    o, dr, dc = drop_lines(o, n_rows=nr, n_cols=nc, keep_rows=set(ys[:4] + ys[-6:]), keep_cols=set(xs[:5] + xs[-5:]),
                           gap=max(3, len(ys) // (nr + 1) - 2) if nr else 8)
    o = to_foot(fix_outline(o))
    print(name, k, '원작 키', th, '생성 키', len(ys), '뺀 줄', dr, '뺀 열', dc)
    return o

if __name__ == '__main__':
    name, k = sys.argv[1], sys.argv[2]; pre = sys.argv[3] if len(sys.argv) > 3 else 'tools/sprite/dir8/out/' + name + '_'
    o = build(name, k)
    o.save(pre + 'still_6_back_left.png')
    o.transpose(Image.FLIP_LEFT_RIGHT).save(pre + 'still_8_back_right.png')

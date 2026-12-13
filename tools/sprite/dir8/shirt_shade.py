# 뒤 대각선 정지 그림의 셔츠 명암: 한 가지 색으로 납작하던 셔츠에 원래 정후면 셔츠의 그늘 색으로 명암을 넣는다
# 빛은 화면 왼쪽 위에서 온다고 보고(앞 대각선 원화와 같음)
# - 셔츠 덩어리(몸통·소매)마다 오른쪽 가장자리 쪽은 어둡게, 아래 가장자리(앞치마·소매 끝 바로 위)도 어둡게
# - 가장자리에서 3칸 안쪽까지는 한 단계 밝은 그늘
# - 덩어리마다 세로로 아래쪽 45%는 넓은 그늘 (정후면 셔츠처럼 등 아래쪽이 어둡게)
from PIL import Image

lum = lambda c: 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]

# 직원별 셔츠 그늘 색 (원래 정후면 셔츠에서 가져옴): [밝은 그늘, 중간 그늘, 어두운 그늘]
SHADES = {
    'staff_navy':  [(236, 226, 218), (215, 195, 181), (187, 154, 134)],
    'staff_brown': [(247, 230, 201), (232, 199, 163), (213, 173, 135)],
}


def shade(im, who, y0=28, y1=50):
    px = im.load(); W, H = im.size
    sh = SHADES[who]
    # 셔츠 = 밝고 채도가 낮은 칸 (밝은 살색은 제외)
    shirt = lambda x, y: 0 <= x < W and 0 <= y < H and px[x, y][3] and lum(px[x, y]) > 195 and max(px[x, y][:3]) - min(px[x, y][:3]) < 50
    orig = {(x, y) for y in range(y0, y1) for x in range(W) if shirt(x, y)}
    def run(x, y, dx, dy):
        n = 0
        while (x + dx * (n + 1), y + dy * (n + 1)) in orig: n += 1
        return n
    for x, y in sorted(orig):
        r, d, u = run(x, y, 1, 0), run(x, y, 0, 1), run(x, y, 0, -1)
        lvl = 0
        if r == 0: lvl = 2
        elif r <= 3: lvl = 1
        if u + d >= 4 and u / (u + d) > 0.55: lvl = max(lvl, 1)
        if d == 0: lvl = max(lvl, 2)
        elif d <= 1: lvl = max(lvl, 1)
        if r == 0 and d <= 1: lvl = 3          # 오른쪽 아래 모서리
        if lvl: px[x, y] = sh[lvl - 1] + (255,)
    return im


# 왼팔(화면 왼쪽): 소매를 팔꿈치(44줄)에서 접힌 선으로 끊고, 그 아래(45~50줄)는 팔뚝·손 살색으로
# 원래 정후면·앞 대각선처럼 걷은 소매 아래로 팔이 보이게. 외곽선(어두운 칸)은 그대로 두고 안쪽만 칠한다
# skin: [밝은 살, 중간 살, 어두운 살, 그늘 살]
def left_arm(im, who, skin, x0=14, x1=20, cuff=44, y1=50):
    px = im.load(); sh = SHADES[who]
    inner = lambda x, y: px[x, y][3] and lum(px[x, y]) > 40
    # 줄마다 팔의 왼쪽 외곽선 다음 칸부터 다음 외곽선(어두운 칸) 앞까지만 = 팔 안쪽. 외곽선 너머(앞치마)는 건드리지 않음
    def span(y):
        x = x0
        while x <= x1 and not inner(x, y): x += 1
        xs = []
        while x <= x1 and inner(x, y): xs.append(x); x += 1
        return xs
    for x in span(cuff): px[x, cuff] = sh[2] + (255,)
    for y in range(cuff + 1, y1 + 1):
        xs = span(y)
        for i, x in enumerate(xs):
            if y == cuff + 1: c = skin[3]                       # 소매 바로 아래 그늘
            elif i == 0: c = skin[0]
            elif i == len(xs) - 1: c = skin[3] if y == y1 else skin[2]
            else: c = skin[2] if y == y1 else skin[1]
            px[x, y] = c + (255,)
    return im


def save_bdiag(im, path):
    """뒤 대각선 시트(96×72) 저장: 왼쪽 칸 = 뒤 왼쪽, 오른쪽 칸 = 좌우 반전한 뒤 오른쪽"""
    sheet = Image.new('RGBA', (96, 72), (0, 0, 0, 0))
    sheet.alpha_composite(im, (0, 0)); sheet.alpha_composite(im.transpose(Image.FLIP_LEFT_RIGHT), (48, 0))
    sheet.save(path); print('saved', path)

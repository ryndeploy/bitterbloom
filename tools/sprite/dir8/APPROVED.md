# 8방향 원화 승인 기록

## 2026-12-10 승인: 후면 대각선 정지 원화 (주인공 hero0)
- out/still_6_back_left.png, out/still_8_back_right.png
- 만드는 법 (승인된 방식, 다른 캐릭터에도 같은 방식 적용):
  1. OpenAI 이미지 편집(gpt-image-2)에 원작 앞·앞 왼쪽·뒤 스프라이트를 정수배로 키워 넣고 뒤 왼쪽 대각선(몸 전체 회전)을 그리게 함
  2. oai_native.py: 그림 자체의 픽셀 칸 그대로 읽어 원작 팔레트로 (재샘플링 없음)
  3. drop_lines: 원작 키(머리 꼭대기~발 63줄)·머리 폭(24px)에 맞추려고 옆 줄과 거의 같은 줄·열만 통째로 뺌, 끊긴 외곽선만 이음
  4. 뒤 오른쪽 = 뒤 왼쪽 좌우 반전
- 측면(still_4, still_5)은 이번 범위에서 제외
- 게임 적용은 아직 안 함 (걷기 4프레임 → 앉기 → 게임 적용 순서로 각 단계 승인 후 진행)

## 2026-12-10 승인: 주인공 뒤 왼쪽·뒤 오른쪽 머리 볼륨 수정본
- out/still_6_back_left.png, out/still_8_back_right.png (oai/hero_bh_gen2 → back_oai.py 기본 build_bighead)
- hero1·hero2 대각선은 hero0과 같음 (원작 뒷모습도 세 캐릭터가 같음)
- 정후면(뒤)은 원작 그대로 유지 (사용자 결정). back_head.py 와 out/sheets/ 의 수정 시트는 쓰지 않음
- 게임 적용: assets/sprites/player/hero{0,1,2}_bdiag.png (96×72), 걷기는 정지 원화 1px 흔들기(임시, 4프레임 걷기 전까지)

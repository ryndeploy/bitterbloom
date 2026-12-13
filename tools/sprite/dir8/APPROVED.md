# 8방향 원화 승인 기록

## 현재 승인본: 주인공 뒤 왼쪽·뒤 오른쪽 (2026-12-10, 머리 볼륨 수정본)
- out/still_6_back_left.png, out/still_8_back_right.png ← back_oai.py (oai/hero_bh_gen2.png)
- 만드는 법 (다른 캐릭터에도 같은 방식):
  1. OpenAI 이미지 편집(gpt-image-2)에 원작 앞·앞 왼쪽·뒤 스프라이트를 정수배로 키워 넣고(oai/ref_in.png) 뒤 왼쪽 대각선(몸 전체 회전)을 그리게 함
     머리 크기는 앞 왼쪽과 같게, 둥근 뒤통수·목덜미까지 은발 볼륨 (oai/hero_bigheadback_prompt.txt)
  2. oai_native.py: 그림 자체의 픽셀 칸 그대로 읽어 원작 팔레트로 (재샘플링 없음)
  3. drop_lines: 원작 뒷모습 키에 맞추려고 옆 줄과 거의 같은 줄·열만 통째로 뺌, 끊긴 외곽선만 이음
  4. 뒤 오른쪽 = 뒤 왼쪽 좌우 반전
- hero1·hero2 대각선은 hero0과 같음 (원작 뒷모습도 세 캐릭터가 같음) ← recolor.py
- 검수: headcmp.py 로 머리 줄별 폭·은발 칸 수·몸통 폭을 앞 왼쪽과 비교 + 같은 배율로 나란히 놓고 육안 확인

## 결정 사항
- 정면·정후면·앞 대각선은 원작 도트 그대로 (정후면 머리 수정안은 기각)
- 측면(옆모습)은 만들지 않음
- 게임 적용: assets/sprites/player/hero{0,1,2}_bdiag.png (96×72)
  - 쿼터뷰 이동: W ↖ 뒤 왼쪽 · D ↗ 뒤 오른쪽 · S ↘ 앞 오른쪽 · A ↙ 앞 왼쪽, 두 키는 화면 상하좌우
  - 뒤 대각선 걷기는 정지 원화 1px 흔들기 (임시). 4프레임 걷기·다리 움직임은 보류

## 승인: 노인·여성 뒤 왼쪽·뒤 오른쪽 (2026-12-12)
- assets/sprites/npc/npc_{elder,woman}_bdiag.png ← out/{이름}_head1b_still_6·8 (oai/{이름}_head1.png)
- oai_gen.py 이름 head: 머리 크기 강조 프롬프트(HEAD). 2장 중 캐릭터를 너무 작게 그린 head0 은 버림
- 도트 읽기: 머리 26줄·모든 열은 지키고 몸에서만 줄을 빼서 원작 키에 맞춤 (열을 빼면 머리가 같이 줄어듦)
- 머리 너비: 노인 28(앞 왼쪽 31, 모자 챙), 여성 25(앞 왼쪽 27)

## 승인: 갈색 직원 바지 갈색 · 정후면 몸 교체 (2026-12-12)
- 바지를 모든 방향 갈색으로 (brown_pants.py). 정후면 몸은 남색 직원 정후면 도트를 갈색 직원 색으로 (back_swap.py):
  앞치마 자락·끈은 올리브, 바지는 갈색, 자락에서 떨어진 칸은 바지색
- 남색 직원 정후면 끈을 파랗게 칠한 안은 기각 → 원래대로

## 승인: 남색 직원 뒤 대각선 정지 그림 (2026-12-13, 3번 시안 다듬은 것)
- assets/sprites/staff/staff_navy_bdiag.png ← out/staff_navy_clean_still_6·8 ← navy_clean.py (out/staff_navy_fix_still_6)
- 다듬은 것: 머리 위 밝은 도트 다발·머리 오른쪽 끝 흰 점·목 흰 점·왼쪽 어깨 돌기 제거
- 얼굴형: 머리 아래가 남색으로 칠해져 턱이 안 보이던 것을 은발 뒤 대각선 22~28줄(귀·볼·턱)을 오른쪽 3칸 옮겨 남색 직원 색으로 바꿔 넣음
- 사용할 시안: 은발 1번(still_6) · 남색 3번(staff_navy_fix → clean) · 갈색 6번(staff_brown_body)

## 진행 중 (미승인)
- 뒤 대각선 걷기 8칸(bdiag_walk.py): 정지 그림의 허리 아래 다리만 칸마다 앞뒤로 옮기고 앞으로 나오는 발을 1~2px 듦, 엇갈리는 칸에서 몸 1px 올림
  - 남색 시안 게임 적용: assets/sprites/staff/staff_navy_bdwalk.png (승인 대기). 승인되면 은발(hero0~2)·갈색에 같은 방식
  - 갈색 정지 그림(staff_brown_body)은 아직 게임 미적용
- 상인: 몸통 폭 과다·위가 잘림 → 다시 생성 필요

# 떠돌이 학자 앞 왼쪽 모습 = 시안 2번(design1)을 게임 크기로 바꾼 그대로 (몸을 줄여 다시 찍은 판은 쓰지 않기로 함)
# 사용(저장소 루트): python tools/sprite/customers/scholar_left.py 출력.png
import subprocess, sys

subprocess.run([sys.executable, 'tools/sprite/customers/to_sprite.py', 'tools/sprite/customers/oai/cust_scholar_design1.png', sys.argv[1]], check=True)

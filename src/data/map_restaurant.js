// 식당 맵 — 타일 문자: # 벽, W 창문(방 쪽), S 선반 벽, D 문, , 돌바닥(주방), . 나무바닥(홀)
// 좌표계: x(u) 오른쪽 아래, y(v) 왼쪽 아래 방향 (쿼터뷰)
BB.Maps = BB.Maps || {};
BB.Maps.restaurant = {
  id: 'restaurant',
  name: '비터블룸 식당',
  rows: [
    '#WS##W##S#W##D##',
    '#,,,,,,.........',
    '#,,,,,,.........',
    'W,,,,,,.........',
    '#,,,,,,.........',
    'S,,,,,,.........',
    '#...............',
    '#...............',
    'W...............',
    '#...............',
    '#...............',
    'S...............',
    '#...............',
  ],
  // 가구/시설: type, x, y, (옵션)
  objects: [
    // 주방 시설
    { type: 'crate', x: 1, y: 1 },
    { type: 'pantry', x: 2, y: 1, id: 'pantry' },
    { type: 'cutting', x: 3, y: 1, id: 'cut1' },
    { type: 'pot', x: 4, y: 1, id: 'pot1' },
    { type: 'barrel', x: 5, y: 1 },
    { type: 'counter', x: 6, y: 1 },
    { type: 'oven', x: 1, y: 2, id: 'oven1' },
    { type: 'grill', x: 1, y: 3, id: 'grill1' },
    { type: 'cutting', x: 1, y: 4, id: 'cut2' },
    { type: 'trash', x: 1, y: 5, id: 'trash' },
    // 주방/홀 구분 카운터
    { type: 'counter', x: 1, y: 6 }, { type: 'counter', x: 2, y: 6 }, { type: 'counter', x: 3, y: 6 }, { type: 'counter', x: 4, y: 6 },
    { type: 'counter', x: 7, y: 1 }, { type: 'counter', x: 7, y: 2 }, { type: 'counter', x: 7, y: 3 },
    // 홀 테이블 + 의자
    { type: 'table', x: 10, y: 3 }, { type: 'stool', x: 9, y: 3, seat: 'r' }, { type: 'stool', x: 11, y: 3, seat: 'l' },
    { type: 'table', x: 13, y: 4 }, { type: 'stool', x: 12, y: 4, seat: 'r' }, { type: 'stool', x: 14, y: 4, seat: 'l' },
    { type: 'table', x: 10, y: 8 }, { type: 'stool', x: 9, y: 8, seat: 'r' }, { type: 'stool', x: 11, y: 8, seat: 'l' },
    { type: 'table', x: 13, y: 9 }, { type: 'stool', x: 13, y: 8, seat: 'd' }, { type: 'stool', x: 13, y: 10, seat: 'u' },
    { type: 'table', x: 5, y: 10 }, { type: 'stool', x: 4, y: 10, seat: 'r' }, { type: 'stool', x: 6, y: 10, seat: 'l' },
    // 장식
    { type: 'sign', x: 14, y: 1, id: 'sign' },
    { type: 'bookshelf', x: 9, y: 1 }, { type: 'barrel', x: 11, y: 1 }, { type: 'crate', x: 15, y: 2 },
    { type: 'plant', x: 15, y: 6 }, { type: 'barrel', x: 15, y: 12 }, { type: 'plant', x: 1, y: 8 },
    { type: 'crate', x: 1, y: 12 }, { type: 'plant', x: 8, y: 12 }, { type: 'barrel', x: 1, y: 11 },
  ],
  rugs: [{ x: 8, y: 5, w: 7, h: 2 }, { x: 3, y: 8, w: 4, h: 2 }],
  lanterns: [{ x: 0, y: 4 }, { x: 0, y: 10 }, { x: 7, y: 0 }, { x: 12, y: 0 }],
  door: { x: 13, y: 0, spawn: { x: 13, y: 1 } },
  playerStart: { x: 4.5, y: 3.5 },
};

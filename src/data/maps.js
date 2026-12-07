// 오브젝트 정의 + 맵 데이터 (식당 · 집 · 골목)
// 오브젝트: tex 텍스처, block(1 막힘 / 2 손님 의자), w/h 점유 칸, lights 조명, flames 불꽃 스프라이트
// 조명 dx,dy 는 점유 영역 중심(바닥) 기준 화면 오프셋
BB.ObjDefs = {
  fridge:    { tex: 'fridge' }, shelf: { tex: 'shelf' }, toolrack: { tex: 'toolrack' },
  sink:      { tex: 'sink' }, worktable: { tex: 'worktable' }, cutting: { tex: 'cutting' },
  stove:     { tex: 'stove' }, oven: { tex: 'oven', lights: [{ dx: -6, dy: -18, r: 28, kind: 'fire', on: 'oven' }] },
  trash:     { tex: 'trash' }, barrel: { tex: 'barrel' }, crate: { tex: 'crate' },
  register:  { tex: 'register', lights: [{ dx: 0, dy: -30, r: 28, kind: 'candle' }] },
  buffet:    { tex: 'buffet' },
  table:     { tex: 'table', lights: [{ dx: 0, dy: -29, r: 40, kind: 'candle', flame: [0, -29] }] },
  stool:     { tex: 'stool', block: 2, lift: 3 },
  // 식당 v2
  kdoorh:    { tex: 'kdoorh0', door: true, frames: 'kdoorh' },
  rtable:    { tex: 'rtable', table: 24, lights: [{ dx: 0, dy: -29, r: 40, kind: 'candle', flame: [0, -29] }] },
  ltable:    { tex: 'ltable', table: 23, lights: [{ dx: 0, dy: -28, r: 40, kind: 'candle', flame: [0, -28] }] },
  chair:     { tex: 'chair', bySeat: true, lift: 7, under: true }, schair: { tex: 'schair', bySeat: true, lift: 7, under: true },
  barstool:  { tex: 'barstool', lift: 17, under: true },
  counter:   { tex: 'counter', table: 34 }, counterh: { tex: 'counterh', table: 34 }, counter_c: { tex: 'counter_c', table: 34 },
  dishcab:   { tex: 'dishcab' }, potrack: { tex: 'potrack' }, jarshelf: { tex: 'jarshelf' }, clock: { tex: 'clock' },
  sideboard: { tex: 'sideboard' }, bigplant: { tex: 'bigplant' }, sacks: { tex: 'sacks' }, vegcrate: { tex: 'vegcrate' },
  bookshelf: { tex: 'bookshelf' }, plant: { tex: 'plant' }, bloomvase: { tex: 'bloomvase' }, statue: { tex: 'statue' },
  candelabra:{ tex: 'candelabra', lights: [{ dx: 0, dy: -56, r: 56, kind: 'candle', flames: [[-10, -51], [0, -55], [10, -51]] }] },
  sign:      { tex: 'sign_closed' },
  kdoor:     { tex: 'kdoor0', door: true },
  // 집
  bed:       { tex: 'bed', w: 1, h: 2 }, wardrobe: { tex: 'wardrobe' }, desk: { tex: 'desk', lights: [{ dx: 8, dy: -38, r: 28, kind: 'candle', flame: [7, -38] }] },
  chest:     { tex: 'chest' }, armchair: { tex: 'armchair' },
  fireplace: { tex: 'fireplace', lights: [{ dx: 6, dy: -8, r: 80, kind: 'fire', fire: [7, -2] }] },
  // 야외
  tree:      { tex: 'tree0' }, tree1: { tex: 'tree1' }, lamppost: { tex: 'lamppost', lights: [{ dx: 0, dy: -70, r: 80, kind: 'lantern' }] },
  bush:      { tex: 'bush' }, fence: { tex: 'fence' }, well: { tex: 'well' },
  stall:     { tex: 'stall', w: 2, h: 1 },
};

BB.Maps = {
  // 문자: # 돌벽 · P 벽지벽(홀) · I 칸막이벽 · K 주방 문 · D 출입문(벽지벽) · d 출입문(돌벽)
  //       v 돌벽 창문 · w 벽지벽 창문 · s 돌벽 선반 · f 벽지벽 액자
  //       , 주방 타일 · . 나무 바닥 · F 외벽 · l 불 켜진 창 외벽 · R 식당 문 · H 집 문 · c 자갈길 · g 풀밭
  // 식당: i 안쪽 벽(두께 있음) · K 주방/창고 문 칸
  restaurant: {
    name: '비터블룸 식당', interior: true, restaurant: true, playerSeats: true,
    rows: [
      '###s##v###sPPPPfPwPPDPPwPf',
      '#,,,,,,,,i................',
      '#,,,,,,,,i................',
      '#,,,,,,,,i................',
      'v,,,,,,,,K................',
      '#,,,,,,,,i................',
      '#,,,,,,,,i................',
      '#,,,,,,,,i................',
      '#iiiKiiiii................',
      '#,,,,,,,,i................',
      '#,,,,,,,,i................',
      '#,,,,,,,,i.........ii..iii',
      'd,,,,,,,,i................',
      '#,,,,,,,,i................',
      '#,,,,,,,,i................',
      '#,,,,,,,,i................',
      '#,,,,,,,,i................',
    ],
    staffZones: [{ x0: 1, y0: 1, x1: 8, y1: 7 }, { x0: 1, y0: 9, x1: 8, y1: 16 }, { x0: 10, y0: 1, x1: 12, y1: 2 }, { x0: 10, y0: 1, x1: 11, y1: 9 }],
    objects: [
      // 주방
      { type: 'fridge', x: 1, y: 1, id: 'fridge' }, { type: 'shelf', x: 2, y: 1, id: 'shelf' }, { type: 'toolrack', x: 3, y: 1, id: 'toolrack' },
      { type: 'sink', x: 4, y: 1, id: 'sink' }, { type: 'worktable', x: 5, y: 1, id: 'work1' }, { type: 'potrack', x: 6, y: 1 },
      { type: 'worktable', x: 7, y: 1, id: 'work4' }, { type: 'jarshelf', x: 8, y: 1 },
      { type: 'stove', x: 1, y: 2, id: 'stove' }, { type: 'oven', x: 1, y: 3, id: 'oven' }, { type: 'worktable', x: 1, y: 4, id: 'work2' },
      { type: 'cutting', x: 1, y: 5, id: 'cut1' }, { type: 'trash', x: 1, y: 7, id: 'trash' },
      { type: 'cutting', x: 4, y: 4, id: 'cut2' }, { type: 'worktable', x: 5, y: 4, id: 'work3' }, { type: 'worktable', x: 4, y: 5 }, { type: 'vegcrate', x: 6, y: 5 },
      { type: 'kdoor', x: 9, y: 4, id: 'kdoor' }, { type: 'kdoorh', x: 4, y: 8, id: 'sdoor' },
      // 창고 + 직원 휴게 테이블
      { type: 'crate', x: 1, y: 9 }, { type: 'sacks', x: 2, y: 9 }, { type: 'jarshelf', x: 3, y: 9 }, { type: 'shelf', x: 5, y: 9, id: 'shelf2' },
      { type: 'barrel', x: 7, y: 9 }, { type: 'vegcrate', x: 8, y: 9 }, { type: 'barrel', x: 1, y: 10 }, { type: 'crate', x: 1, y: 15 },
      { type: 'barrel', x: 1, y: 16 }, { type: 'sacks', x: 2, y: 16 }, { type: 'plant', x: 8, y: 16 },
      { type: 'rtable', x: 5, y: 13, id: 'breaktable' },
      { type: 'schair', x: 4, y: 13, seat: 'r', staff: true }, { type: 'schair', x: 6, y: 13, seat: 'l', staff: true }, { type: 'schair', x: 5, y: 12, seat: 'd', staff: true },
      // 바 카운터
      { type: 'dishcab', x: 10, y: 1 }, { type: 'dishcab', x: 11, y: 1 },
      // (12,2)는 카운터 안쪽 ↔ 홀 통로 (주방에서 요리를 들고 나가는 길)
      { type: 'register', x: 12, y: 3, id: 'register' }, { type: 'counter', x: 12, y: 4 },
      { type: 'buffet', x: 12, y: 5, id: 'buffet' }, { type: 'buffet', x: 12, y: 6, id: 'buffet' },
      { type: 'counter', x: 12, y: 7 }, { type: 'counter', x: 12, y: 8 }, { type: 'counter', x: 12, y: 9 }, { type: 'counter_c', x: 12, y: 10 },
      { type: 'counterh', x: 11, y: 10 }, { type: 'counterh', x: 10, y: 10 },
      { type: 'barstool', x: 13, y: 7, seat: 'l' }, { type: 'barstool', x: 13, y: 8, seat: 'l' }, { type: 'barstool', x: 13, y: 9, seat: 'l' },
      { type: 'barstool', x: 10, y: 11, seat: 'u' }, { type: 'barstool', x: 11, y: 11, seat: 'u' },
      // 홀
      { type: 'sign', x: 19, y: 1, id: 'sign' }, { type: 'clock', x: 14, y: 1 }, { type: 'plant', x: 25, y: 1 }, { type: 'bigplant', x: 13, y: 16 },
      { type: 'candelabra', x: 18, y: 1 }, { type: 'candelabra', x: 25, y: 12 }, { type: 'sideboard', x: 25, y: 16 },
      { type: 'rtable', x: 16, y: 4 }, { type: 'chair', x: 15, y: 4, seat: 'r' }, { type: 'chair', x: 17, y: 4, seat: 'l' }, { type: 'chair', x: 16, y: 3, seat: 'd' }, { type: 'chair', x: 16, y: 5, seat: 'u' },
      { type: 'rtable', x: 23, y: 5 }, { type: 'chair', x: 22, y: 5, seat: 'r' }, { type: 'chair', x: 24, y: 5, seat: 'l' }, { type: 'chair', x: 23, y: 6, seat: 'u' },
      { type: 'rtable', x: 16, y: 9 }, { type: 'chair', x: 15, y: 9, seat: 'r' }, { type: 'chair', x: 17, y: 9, seat: 'l' }, { type: 'chair', x: 16, y: 8, seat: 'd' }, { type: 'chair', x: 16, y: 10, seat: 'u' },
      { type: 'rtable', x: 21, y: 8 }, { type: 'chair', x: 20, y: 8, seat: 'r' }, { type: 'chair', x: 22, y: 8, seat: 'l' },
      // 별실
      { type: 'ltable', x: 22, y: 14 }, { type: 'chair', x: 21, y: 14, seat: 'r' }, { type: 'chair', x: 23, y: 14, seat: 'l' }, { type: 'chair', x: 22, y: 13, seat: 'd' }, { type: 'chair', x: 22, y: 15, seat: 'u' },
      // 업그레이드로 추가되는 테이블
      { type: 'rtable', x: 15, y: 14, req: ['tables', 1] }, { type: 'chair', x: 14, y: 14, seat: 'r', req: ['tables', 1] }, { type: 'chair', x: 16, y: 14, seat: 'l', req: ['tables', 1] }, { type: 'chair', x: 15, y: 13, seat: 'd', req: ['tables', 1] },
      { type: 'rtable', x: 19, y: 14, req: ['tables', 2] }, { type: 'chair', x: 18, y: 14, seat: 'r', req: ['tables', 2] }, { type: 'chair', x: 19, y: 15, seat: 'u', req: ['tables', 2] },
    ],
    rugs: [{ x: 15, y: 3, w: 3, h: 3 }, { x: 15, y: 8, w: 3, h: 3 }, { x: 20, y: 1, w: 1, h: 5 }, { x: 21, y: 13, w: 3, h: 3 }],
    lanterns: [{ x: 1, y: 0 }, { x: 8, y: 0 }, { x: 13, y: 0 }, { x: 21, y: 0 }, { x: 0, y: 2 }, { x: 0, y: 6 }, { x: 0, y: 10 }, { x: 0, y: 14 }],
    doors: [
      { x: 20, y: 0, to: 'alley', at: { x: 4, y: 1 }, label: '골목으로 나가기' },
      { x: 0, y: 12, to: 'alley', at: { x: 4, y: 1 }, label: '뒷문 · 골목으로' },
    ],
    spawn: { x: 20, y: 1 }, pay: { x: 13, y: 3 }, buffetSpots: [{ x: 13, y: 5 }, { x: 13, y: 6 }],
    start: { x: 3.5, y: 3.5 },
  },
  home: {
    name: '나의 집', interior: true,
    rows: [
      '##v##s##dv#',
      '#..........',
      '#..........',
      '#..........',
      'v..........',
      '#..........',
      '#..........',
      '#..........',
      '#..........',
    ],
    objects: [
      { type: 'bed', x: 1, y: 1, id: 'bed' }, { type: 'wardrobe', x: 3, y: 1, id: 'wardrobe' }, { type: 'desk', x: 5, y: 1, id: 'desk' },
      { type: 'chest', x: 6, y: 1, id: 'chest' }, { type: 'fireplace', x: 1, y: 5 }, { type: 'armchair', x: 3, y: 5, id: 'arm1' },
      { type: 'worktable', x: 1, y: 8 }, { type: 'barrel', x: 2, y: 8 }, { type: 'plant', x: 10, y: 1 },
    ],
    rugs: [{ x: 2, y: 4, w: 4, h: 3 }],
    lanterns: [{ x: 0, y: 2 }, { x: 4, y: 0 }, { x: 0, y: 7 }],
    doors: [{ x: 8, y: 0, to: 'alley', at: { x: 14, y: 1 }, label: '골목으로 나가기' }],
    start: { x: 8.5, y: 1.5 },
  },
  alley: {
    name: '쓴꽃 골목', outdoor: true,
    rows: [
      'FFlFRFlFFFFlFFHFlF',
      'cccccccccccccccccc',
      'cccccccccccccccccc',
      'cccccccccccccccccc',
      'ggcccccccccccccggg',
      'gggggggcccgggggggg',
      'gggggggcccgggggggg',
      'gggggggcccgggggggg',
      'gggggggcccgggggggg',
      'gggggggcccgggggggg',
    ],
    objects: [
      { type: 'stall', x: 8, y: 2, id: 'market' },
      { type: 'lamppost', x: 3, y: 2 }, { type: 'lamppost', x: 13, y: 2 }, { type: 'lamppost', x: 6, y: 7 },
      { type: 'tree', x: 1, y: 6 }, { type: 'tree1', x: 4, y: 8 }, { type: 'tree', x: 12, y: 7 }, { type: 'tree1', x: 16, y: 6 }, { type: 'tree', x: 15, y: 9 },
      { type: 'bush', x: 2, y: 5 }, { type: 'bush', x: 11, y: 5 }, { type: 'bush', x: 17, y: 4 }, { type: 'well', x: 4, y: 5 },
      { type: 'barrel', x: 1, y: 1 }, { type: 'crate', x: 7, y: 1 }, { type: 'plant', x: 16, y: 1 }, { type: 'fence', x: 0, y: 3 }, { type: 'fence', x: 0, y: 2 },
    ],
    doors: [
      { x: 4, y: 0, to: 'restaurant', at: { x: 20, y: 1 }, label: '비터블룸 식당' },
      { x: 14, y: 0, to: 'home', at: { x: 8, y: 1 }, label: '나의 집' },
      { x: 8, y: 9, to: null, label: '마을로 가는 길', edge: true },
    ],
    vendor: { x: 9, y: 1 },
    start: { x: 4.5, y: 1.5 },
  },
};

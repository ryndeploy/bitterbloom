// 오브젝트 정의 + 맵 데이터 (식당 · 집 · 골목 · 뒷골목). 출입구 형식은 src/world/links.js 참고
// 오브젝트: tex 텍스처, block(1 막힘 / 2 손님 의자), w/h 점유 칸, lights 조명, flames 불꽃 스프라이트
// 조명 dx,dy 는 점유 영역 중심(바닥) 기준 화면 오프셋
BB.ObjDefs = {
  fridge:    { tex: 'fridge' }, shelf: { tex: 'shelf' }, toolrack: { tex: 'toolrack' },
  sink:      { tex: 'sink' }, worktable: { tex: 'worktable' }, cutting: { tex: 'cutting' },
  stove:     { tex: 'stove' }, oven: { tex: 'oven', lights: [{ dx: -6, dy: -18, r: 28, kind: 'fire', on: 'oven' }] },
  trash:     { tex: 'trash' }, barrel: { tex: 'barrel' }, crate: { tex: 'crate' },
  register:  { tex: 'register', lights: [{ dx: 0, dy: -30, r: 28, kind: 'candle' }] },
  buffet:    { tex: 'buffet' },
  table:     { tex: 'table' },
  stool:     { tex: 'stool', block: 2, lift: 3 },
  // 식당 v2
  kdoorh:    { tex: 'kdoorh0', door: true, frames: 'kdoorh' },
  rtable:    { tex: 'rtable', table: 24 },
  // 원목 테이블: rot = R 키로 돌렸을 때 바뀌는 종류, base = 상점·보관함에서 쓰는 이름
  sqtable:   { tex: 'sqtable', table: 24 },
  duotable:  { tex: 'duotable_u', table: 23, rot: 'duotable_v', base: 'duotable' }, duotable_v: { tex: 'duotable_v', table: 23, rot: 'duotable', base: 'duotable' },
  longtable: { tex: 'longtable_u', w: 2, h: 1, table: 24, rot: 'longtable_v', base: 'longtable' }, longtable_v: { tex: 'longtable_v', w: 1, h: 2, table: 24, rot: 'longtable', base: 'longtable' },
  bigtable:  { tex: 'bigtable', w: 2, h: 2, table: 25 },
  ltable:    { tex: 'ltable', table: 23 },
  chair:     { tex: 'chair', bySeat: true, lift: 7, under: true }, schair: { tex: 'schair', bySeat: true, lift: 7, under: true },
  barstool:  { tex: 'barstool', lift: 17, under: true },
  counter:   { tex: 'counter', table: 34 }, counterh: { tex: 'counterh', table: 34 }, counter_c: { tex: 'counter_c', table: 34 },
  dishcab:   { tex: 'dishcab' }, potrack: { tex: 'potrack' }, jarshelf: { tex: 'jarshelf' }, clock: { tex: 'clock' },
  sideboard: { tex: 'sideboard' }, bigplant: { tex: 'bigplant' }, sacks: { tex: 'sacks' }, vegcrate: { tex: 'vegcrate' },
  wcsink:    { tex: 'wcsink' }, wcstall: { tex: 'wcstall' }, towelrack: { tex: 'towelrack' },
  wcsinkm:   { tex: 'wcsinkm' }, urinal: { tex: 'urinal' }, vanity: { tex: 'vanity', lights: [{ dx: 4, dy: -40, r: 56, kind: 'candle' }] },
  // 화장실 문: 손님도 지나간다(custDoor). wc = 어느 화장실 문인지
  rdoor_m:   { tex: 'rdoorm0', door: true, frames: 'rdoorm', custDoor: true, wc: 'm' }, rdoor_w: { tex: 'rdoorw0', door: true, frames: 'rdoorw', custDoor: true, wc: 'w' },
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

BB.decorBase = (t) => (BB.ObjDefs[t] && BB.ObjDefs[t].base) || t;
BB.TABLE_TYPES = ['table', 'rtable', 'ltable', 'sqtable', 'duotable', 'duotable_v', 'longtable', 'longtable_v', 'bigtable'];

BB.Maps = {
  // 문자: # 돌벽 · P 벽지벽(홀) · I 칸막이벽 · K 주방 문 · D 출입문(벽지벽) · d 출입문(돌벽)
  //       v 돌벽 창문 · w 벽지벽 창문 · s 돌벽 선반 · f 벽지벽 액자
  //       , 주방 타일 · . 나무 바닥 · F 외벽 · l 불 켜진 창 외벽 · R 식당 문 · H 집 문 · c 자갈길 · g 풀밭
  // 식당: i 안쪽 벽(두께 있음) · K 주방/창고 문 칸
  restaurant: {
    name: '비터블룸 식당', interior: true, restaurant: true, playerSeats: true, hallFloor: 'floor_slate',
    rows: [
      '###s##v###sPPPPfPwPPDPPwPfPUMMUUUUUU',
      '#,,,,,,,,i................ibbbbbbbbb',
      '#,,,,,,,,i................ibbbbbbbbb',
      '#,,,,,,,,i................ibbbbbbbbb',
      'v,,,,,,,,K................Jbbbbbbbbb',
      '#,,,,,,,,i................ibbbbbbbbb',
      '#,,,,,,,,i................ibbbbbbbbb',
      '#,,,,,,,,i................ibbbbbbbbb',
      '#iiiKiiiii................iiiiiiiiii',
      '#,,,,,,,,i................ibbbbbbbbb',
      '#,,,,,,,,i................Jbbbbbbbbb',
      '#,,,,,,,,i.............iiiibbbbbbbbb',
      'd,,,,,,,,i................ibbbbbbbbb',
      '#,,,,,,,,i................ibbbbbbbbb',
      '#,,,,,,,,i................ibbbbbbbbb',
      '#,,,,,,,,i................ibbbbbbbbb',
      '#,,,,,,,,i................ibbbbbbbbb',
    ],
    staffZones: [{ x0: 1, y0: 1, x1: 8, y1: 7 }, { x0: 1, y0: 9, x1: 8, y1: 16 }, { x0: 10, y0: 1, x1: 12, y1: 2 }, { x0: 10, y0: 1, x1: 11, y1: 9 }],
    objects: [
      // 주방
      // 윗벽: 선반 · (빈칸) · 냉장고 · (빈칸) · 싱크대 · 작업대 · 도구 보관대 · 작업대 — 냉장고 양옆을 비워 독립 가구로 보이게
      { type: 'shelf', x: 1, y: 1, id: 'shelf' }, { type: 'fridge', x: 3, y: 1, id: 'fridge' },
      { type: 'sink', x: 5, y: 1, id: 'sink' }, { type: 'worktable', x: 6, y: 1, id: 'work1' }, { type: 'toolrack', x: 7, y: 1, id: 'toolrack' },
      { type: 'worktable', x: 8, y: 1, id: 'work4' },
      { type: 'stove', x: 1, y: 2, id: 'stove' }, { type: 'oven', x: 1, y: 3, id: 'oven' }, { type: 'worktable', x: 1, y: 4, id: 'work2' },
      { type: 'cutting', x: 1, y: 5, id: 'cut1' }, { type: 'trash', x: 1, y: 7, id: 'trash' },
      { type: 'cutting', x: 4, y: 4, id: 'cut2' }, { type: 'worktable', x: 5, y: 4, id: 'work3' }, { type: 'worktable', x: 4, y: 5 }, { type: 'vegcrate', x: 4, y: 1 },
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
      { type: 'sideboard', x: 25, y: 16 },
      // 사각 4인
      { type: 'sqtable', x: 16, y: 4 }, { type: 'chair', x: 15, y: 4, seat: 'r' }, { type: 'chair', x: 17, y: 4, seat: 'l' }, { type: 'chair', x: 16, y: 3, seat: 'd' }, { type: 'chair', x: 16, y: 5, seat: 'u' },
      // 2인 마주보기
      { type: 'duotable', x: 23, y: 5 }, { type: 'chair', x: 22, y: 5, seat: 'r' }, { type: 'chair', x: 24, y: 5, seat: 'l' },
      { type: 'duotable', x: 21, y: 8 }, { type: 'chair', x: 20, y: 8, seat: 'r' }, { type: 'chair', x: 22, y: 8, seat: 'l' },
      // 긴 테이블 6인
      { type: 'longtable', x: 16, y: 9 }, { type: 'chair', x: 16, y: 8, seat: 'd' }, { type: 'chair', x: 17, y: 8, seat: 'd' }, { type: 'chair', x: 16, y: 10, seat: 'u' }, { type: 'chair', x: 17, y: 10, seat: 'u' },
      { type: 'chair', x: 15, y: 9, seat: 'r' }, { type: 'chair', x: 18, y: 9, seat: 'l' },
      // 별실
      { type: 'ltable', x: 22, y: 14 }, { type: 'chair', x: 21, y: 14, seat: 'r' }, { type: 'chair', x: 23, y: 14, seat: 'l' }, { type: 'chair', x: 22, y: 13, seat: 'd' }, { type: 'chair', x: 22, y: 15, seat: 'u' },
      // 화장실 (홀 오른쪽 칸막이 너머): 남자 x27~35 y1~7 · 여자 x27~35 y9~16
      { type: 'rdoor_m', x: 26, y: 4 }, { type: 'rdoor_w', x: 26, y: 10 },
      { type: 'towelrack', x: 27, y: 1 }, { type: 'wcsink', x: 28, y: 1 }, { type: 'wcsink', x: 29, y: 1 },
      { type: 'urinal', x: 31, y: 1 }, { type: 'urinal', x: 32, y: 1 }, { type: 'wcstall', x: 34, y: 1 }, { type: 'wcstall', x: 35, y: 1 }, { type: 'plant', x: 35, y: 7 },
      { type: 'towelrack', x: 27, y: 9 }, { type: 'wcsinkm', x: 28, y: 9 }, { type: 'wcsinkm', x: 29, y: 9 },
      { type: 'wcstall', x: 31, y: 9 }, { type: 'wcstall', x: 32, y: 9 }, { type: 'wcstall', x: 33, y: 9 }, { type: 'wcstall', x: 34, y: 9 },
      { type: 'vanity', x: 35, y: 13 }, { type: 'plant', x: 35, y: 16 },
      // 업그레이드로 추가되는 테이블: 대형 8인 · 2인 (세로)
      { type: 'bigtable', x: 15, y: 13, req: ['tables', 1] },
      ...[[15, 12, 'd'], [16, 12, 'd'], [15, 15, 'u'], [16, 15, 'u'], [14, 13, 'r'], [14, 14, 'r'], [17, 13, 'l'], [17, 14, 'l']].map(([x, y, seat]) => ({ type: 'chair', x, y, seat, req: ['tables', 1] })),
      { type: 'duotable_v', x: 19, y: 14, req: ['tables', 2] }, { type: 'chair', x: 19, y: 13, seat: 'd', req: ['tables', 2] }, { type: 'chair', x: 19, y: 15, seat: 'u', req: ['tables', 2] },
    ],
    rugs: [{ x: 15, y: 3, w: 3, h: 3 }, { x: 15, y: 8, w: 4, h: 3 }, { x: 20, y: 1, w: 1, h: 5 }, { x: 21, y: 13, w: 3, h: 3 }],
    lanterns: [{ x: 1, y: 0 }, { x: 8, y: 0 }, { x: 13, y: 0 }, { x: 21, y: 0 }, { x: 0, y: 2 }, { x: 0, y: 6 }, { x: 0, y: 10 }, { x: 0, y: 14 }, { x: 33, y: 0 }],
    // 정문(위쪽 벽) ↔ 쓴꽃 골목 · 후문(왼쪽 벽, 별실 옆) ↔ 식당 뒷골목
    doors: [
      { id: 'rest_front', x: 20, y: 0, to: 'alley', toDoor: 'alley_rest', label: '정문 · 쓴꽃 골목으로' },
      { id: 'rest_back', x: 0, y: 12, to: 'backalley', toDoor: 'back_rest', label: '후문 · 뒷골목으로' },
    ],
    // 화장실: 문 · 방 범위 · 손님이 쓰는 자리(칸 앞은 들어가서 잠시 사라짐) · 세면대 앞 · 더러움/고장 표시 위치
    restrooms: {
      m: { door: { x: 26, y: 4 }, x0: 27, y0: 1, x1: 35, y1: 7, spots: [{ x: 31, y: 2, kind: 'urinal' }, { x: 32, y: 2, kind: 'urinal' }, { x: 34, y: 2, kind: 'stall' }, { x: 35, y: 2, kind: 'stall' }],
        sinks: [{ x: 28, y: 2 }, { x: 29, y: 2 }], mess: [{ x: 30, y: 3 }, { x: 33, y: 4 }], broken: { x: 34, y: 2 } },
      w: { door: { x: 26, y: 10 }, x0: 27, y0: 9, x1: 35, y1: 16, spots: [31, 32, 33, 34].map((x) => ({ x, y: 10, kind: 'stall' })),
        sinks: [{ x: 28, y: 10 }, { x: 29, y: 10 }], mess: [{ x: 30, y: 12 }, { x: 33, y: 13 }], broken: { x: 32, y: 10 } },
    },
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
    doors: [{ id: 'home_door', x: 8, y: 0, to: 'alley', toDoor: 'alley_home', label: '현관 · 쓴꽃 골목으로' }],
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
    // 식당 정문 · 나의 집 현관 · 왼쪽 끝 길(뒷골목) · 아래쪽 길(마을 광장)
    doors: [
      { id: 'alley_rest', x: 4, y: 0, to: 'restaurant', toDoor: 'rest_front', label: '비터블룸 식당 · 정문' },
      { id: 'alley_home', x: 14, y: 0, to: 'home', toDoor: 'home_door', label: '나의 집' },
      { id: 'alley_west', x: -1, y: 4, to: 'backalley', toDoor: 'back_east', label: '식당 뒷골목으로' },
      { id: 'alley_town', x: 8, y: 10, to: 'plaza', toDoor: 'plaza_alley', label: '마을 광장으로' },
    ],
    vendor: { x: 9, y: 1 },
    start: { x: 4.5, y: 1.5 },
  },
  // 식당 뒷골목: 식당 건물의 뒷면(후문) · 쓰레기통 · 상자 · 빨래 없는 좁은 길. 오른쪽 끝은 쓴꽃 골목 왼쪽 길로 이어진다
  backalley: {
    name: '식당 뒷골목', outdoor: true,
    rows: [
      'FFlFFRFFlFFFFF',
      'Fccccccccccccc',
      'Fccccccccccccc',
      'lccccccccccccc',
      'Fcccccggcccccc',
      'Fccggggggggccc',
      'Fggggggggggggg',
      'lggggggggggggg',
    ],
    objects: [
      { type: 'trash', x: 1, y: 1 }, { type: 'barrel', x: 2, y: 1 }, { type: 'crate', x: 3, y: 1 }, { type: 'sacks', x: 7, y: 1 },
      { type: 'barrel', x: 8, y: 1 }, { type: 'crate', x: 1, y: 2 }, { type: 'lamppost', x: 10, y: 1 },
      { type: 'tree1', x: 2, y: 6 }, { type: 'bush', x: 6, y: 6 }, { type: 'bush', x: 12, y: 5 }, { type: 'tree', x: 10, y: 7 },
      { type: 'fence', x: 13, y: 6 }, { type: 'fence', x: 13, y: 7 },
    ],
    lanterns: [{ x: 4, y: 0 }, { x: 7, y: 0 }, { x: 0, y: 4 }],
    doors: [
      { id: 'back_rest', x: 5, y: 0, to: 'restaurant', toDoor: 'rest_back', label: '비터블룸 식당 · 후문' },
      { id: 'back_east', x: 14, y: 2, to: 'alley', toDoor: 'alley_west', label: '쓴꽃 골목으로' },
    ],
    start: { x: 5.5, y: 1.5 },
  },
  // 마을 광장: 쓴꽃 골목 아래. 우물 · 주민 집(오스릭·마렌) · 여관 · 잡화점 · 대장간(아직 닫힘). 오른쪽·아래 길은 다음 단계 구역
  plaza: {
    name: '마을 광장', outdoor: true,
    rows: [
      'FlFHFlFcccFlFFHFlFHF',
      'Fccccccccccccccccccc',
      'lccccccccccccccccccc',
      'Hcccggggcccccggggccc',
      'lccggggcccccccggggcc',
      'Fccgggcccccccccgggcc',
      'Fccggccccccccccccggc',
      'lccggccccccccccccggc',
      'Hccggccccccccccccggc',
      'lccgggcccccccccgggcc',
      'Fcccgggcccccccgggccc',
      'Fggggggggcccgggggggg',
      'lggggggggcccgggggggg',
      'Fggggggggcccgggggggg',
    ],
    objects: [
      { type: 'well', x: 9, y: 7 }, { type: 'stall', x: 12, y: 5 },
      { type: 'lamppost', x: 6, y: 2 }, { type: 'lamppost', x: 13, y: 2 }, { type: 'lamppost', x: 6, y: 10 }, { type: 'lamppost', x: 14, y: 10 },
      { type: 'tree', x: 4, y: 4 }, { type: 'tree1', x: 16, y: 4 }, { type: 'tree1', x: 3, y: 8 }, { type: 'tree', x: 17, y: 8 },
      { type: 'tree', x: 2, y: 12 }, { type: 'tree1', x: 6, y: 12 }, { type: 'tree', x: 15, y: 12 }, { type: 'tree1', x: 18, y: 13 },
      { type: 'bush', x: 6, y: 3 }, { type: 'bush', x: 14, y: 3 }, { type: 'bush', x: 4, y: 9 }, { type: 'bush', x: 16, y: 9 }, { type: 'bush', x: 8, y: 12 },
      { type: 'barrel', x: 1, y: 2 }, { type: 'crate', x: 1, y: 6 }, { type: 'sacks', x: 1, y: 10 }, { type: 'plant', x: 5, y: 1 }, { type: 'plant', x: 16, y: 1 },
      { type: 'barrel', x: 19, y: 1 }, { type: 'crate', x: 17, y: 1 }, { type: 'fence', x: 19, y: 11 }, { type: 'fence', x: 19, y: 12 },
    ],
    lanterns: [{ x: 2, y: 0 }, { x: 12, y: 0 }, { x: 0, y: 5 }, { x: 0, y: 11 }],
    // 쓴꽃 골목 길 · 주민 집 문(들어갈 수 없음, 주민만 드나듦) · 닫힌 가게 · 다음 단계 구역으로 가는 길
    doors: [
      { id: 'plaza_alley', x: 8, y: -1, to: 'alley', toDoor: 'alley_town', label: '쓴꽃 골목으로' },
      { id: 'plaza_osric', x: 3, y: 0, to: null, label: '오스릭의 오두막', locked: '오스릭의 오두막 — 문이 닫혀 있습니다.' },
      { id: 'plaza_maren', x: 14, y: 0, to: null, label: '마렌의 셋방', locked: '마렌의 셋방 — 문이 닫혀 있습니다.' },
      { id: 'plaza_smith', x: 18, y: 0, to: null, label: '대장간', locked: '대장간 — 아직 문을 열지 않았습니다. (다음 단계에서 열립니다)' },
      { id: 'plaza_inn', x: 0, y: 3, to: null, label: '마을 여관', locked: '마을 여관 — 아직 들어갈 수 없습니다. (다음 단계에서 열립니다)' },
      { id: 'plaza_shop', x: 0, y: 8, to: null, label: '잡화점', locked: '잡화점 — 아직 문을 열지 않았습니다. (다음 단계에서 열립니다)' },
      { id: 'plaza_street', x: 20, y: 2, to: null, label: '상점 거리로 가는 길', locked: '상점 거리 — 아직 길이 닫혀 있습니다. (다음 단계에서 열립니다)' },
      { id: 'plaza_harbor', x: 20, y: 7, to: null, label: '항구로 가는 길', locked: '항구 — 아직 길이 닫혀 있습니다. (다음 단계에서 열립니다)' },
      { id: 'plaza_forest', x: 9, y: 14, to: null, label: '숲길', locked: '숲길 — 아직 길이 닫혀 있습니다. (다음 단계에서 열립니다)' },
    ],
    start: { x: 8.5, y: 1.5 },
  },
};

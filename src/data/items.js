// 아이템 · 레시피 · 업그레이드 · 인테리어 데이터
BB.Items = {
  // 원재료 (price: 시장 기본 단가, store: 보관 위치)
  meat:     { name: '들짐승 고기', kind: 'raw', price: 6, prep: 'meat_cut', store: 'fridge' },
  fish:     { name: '검은강 생선', kind: 'raw', price: 5, prep: 'fish_cut', store: 'fridge' },
  mushroom: { name: '그늘 버섯',   kind: 'raw', price: 3, prep: 'mushroom_cut', store: 'shelf' },
  root:     { name: '쓴뿌리',      kind: 'raw', price: 2, prep: 'root_cut', store: 'shelf' },
  herb:     { name: '쓴꽃잎',      kind: 'raw', price: 2, store: 'shelf' },
  flour:    { name: '호밀가루',    kind: 'raw', price: 3, store: 'shelf' },
  // 손질 재료
  meat_cut:     { name: '손질한 고기', kind: 'prep' },
  fish_cut:     { name: '생선 살',     kind: 'prep' },
  mushroom_cut: { name: '다진 버섯',   kind: 'prep' },
  root_cut:     { name: '깍둑 쓴뿌리', kind: 'prep' },
  // 요리 (접시에 담겨 나온다)
  stew_mush:  { name: '그늘버섯 스튜',   kind: 'dish' },
  soup_root:  { name: '쓴뿌리 수프',     kind: 'dish' },
  grill_meat: { name: '쓴꽃 고기구이',   kind: 'dish' },
  grill_fish: { name: '검은강 숯불생선', kind: 'dish' },
  pie_fish:   { name: '생선 호밀파이',   kind: 'dish' },
  bread_meat: { name: '버섯 고기빵',     kind: 'dish' },
  burnt:      { name: '탄 음식',         kind: 'trash' },
  dirty_plate:{ name: '더러운 접시',     kind: 'plate' },
};

// 가방 툴팁 · 정보 칸: 설명 / 얻는 곳 / 쓰는 곳
BB.ItemInfo = {
  meat:      ['들판에서 잡은 짐승의 붉은 살코기. 그대로는 질기다.', '골목 시장 노점 → 냉장고', '도마에서 손질 → 손질한 고기'],
  fish:      ['검은강에서 올라온 비늘 짙은 생선.', '골목 시장 노점 → 냉장고', '도마에서 손질 → 생선 살'],
  mushroom:  ['그늘진 숲 바닥에서 자란 보랏빛 갓 버섯.', '골목 시장 노점 → 식재료 선반', '도마에서 손질 → 다진 버섯'],
  root:      ['쌉싸름한 맛이 도는 굵은 뿌리채소.', '골목 시장 노점 → 식재료 선반', '도마에서 손질 → 깍둑 쓴뿌리'],
  herb:      ['쓴꽃의 붉은 꽃잎. 향이 강해 요리를 살린다.', '골목 시장 노점 → 식재료 선반', '수프 · 구이 재료 / 작업대에서 요리 장식(품질 +1)'],
  flour:     ['곱게 빻은 호밀가루 자루.', '골목 시장 노점 → 식재료 선반', '오븐 요리(파이 · 빵) 재료'],
  meat_cut:  ['힘줄을 걷어 낸 고기 조각.', '도마에서 들짐승 고기 손질', '가스레인지 팬 · 오븐 요리 재료'],
  fish_cut:  ['가시를 발라낸 생선 살.', '도마에서 검은강 생선 손질', '가스레인지 팬 · 오븐 요리 재료'],
  mushroom_cut: ['잘게 다진 그늘 버섯.', '도마에서 그늘 버섯 손질', '냄비 스튜 · 오븐 빵 재료'],
  root_cut:  ['깍둑썰기 한 쓴뿌리.', '도마에서 쓴뿌리 손질', '냄비 스튜 · 수프 재료'],
  stew_mush: ['버섯과 쓴뿌리를 뭉근히 끓인 스튜.', '가스레인지 냄비: 다진 버섯 + 깍둑 쓴뿌리', '손님 서빙 · 뷔페 진열 · 의자에 앉아 먹기'],
  soup_root: ['쓴꽃잎을 띄운 맑은 뿌리 수프.', '가스레인지 냄비: 깍둑 쓴뿌리 + 쓴꽃잎', '손님 서빙 · 뷔페 진열 · 의자에 앉아 먹기'],
  grill_meat:['쓴꽃 향을 입혀 구운 고기.', '가스레인지 팬: 손질한 고기 + 쓴꽃잎', '손님 서빙 · 뷔페 진열 · 의자에 앉아 먹기'],
  grill_fish:['숯불 향이 배인 생선 구이.', '가스레인지 팬: 생선 살 + 쓴꽃잎', '손님 서빙 · 뷔페 진열 · 의자에 앉아 먹기'],
  pie_fish:  ['생선 살을 채운 호밀 파이.', '오븐: 생선 살 + 호밀가루', '손님 서빙 · 뷔페 진열 · 의자에 앉아 먹기'],
  bread_meat:['고기와 버섯을 넣어 구운 빵.', '오븐: 손질한 고기 + 다진 버섯 + 호밀가루', '손님 서빙 · 뷔페 진열 · 의자에 앉아 먹기'],
  burnt:     ['새까맣게 타 버린 음식. 먹을 수 없다.', '조리 시간을 넘기면 생긴다', '주방 쓰레기통에 버리기'],
  dirty_plate:['손님이 비운 접시.', '손님이 떠난 테이블에서 치우기', '주방 싱크대에서 설거지'],
  knife_basic:['날이 조금 무딘 기본 식칼. 손질 성공 구간 20%.', '처음부터 가지고 있음', '도마 손질(조리 도구 보관대에서 바꿔 들기)'],
  knife_sharp:['검은강철로 벼린 날카로운 칼. 손질 성공 구간 28%.', '계산대 시설 업그레이드', '도마 손질(조리 도구 보관대에서 바꿔 들기)'],
};

// tool: pot(가스레인지 냄비) | pan(가스레인지 팬) | oven(오븐)
BB.Recipes = {
  stew_mush:  { tool: 'pot',  ing: ['mushroom_cut', 'root_cut'],          time: 10, price: 26 },
  soup_root:  { tool: 'pot',  ing: ['root_cut', 'herb'],                  time: 8,  price: 20 },
  grill_meat: { tool: 'pan',  ing: ['meat_cut', 'herb'],                  time: 9,  price: 32 },
  grill_fish: { tool: 'pan',  ing: ['fish_cut', 'herb'],                  time: 8,  price: 28 },
  pie_fish:   { tool: 'oven', ing: ['fish_cut', 'flour'],                 time: 12, price: 36 },
  bread_meat: { tool: 'oven', ing: ['meat_cut', 'mushroom_cut', 'flour'], time: 14, price: 44 },
};
BB.ToolNames = { pot: '가스레인지 · 냄비', pan: '가스레인지 · 팬', oven: '오븐' };
BB.QualityName = ['탄', '보통', '좋음', '완벽'];
BB.COOK_WINDOW = { perfect: 4, good: 8, ok: 13 };   // 완성 후 경과 초
BB.Knives = { basic: { name: '무딘 식칼', zone: 0.2 }, sharp: { name: '검은강철 칼', zone: 0.28 } };

// 시설 업그레이드 (단계별 비용)
BB.Upgrades = {
  stove:  { name: '가스레인지 화력', desc: '냄비·팬 조리 시간 15% 단축', cost: [60, 140] },
  oven:   { name: '오븐 개량',       desc: '오븐 조리 시간 15% 단축', cost: [70, 160] },
  fridge: { name: '저장고 확장',     desc: '냉장고·선반 보관량 +10', cost: [40, 90] },
  tables: { name: '테이블 추가',     desc: '1단계 대형 8인 테이블 · 2단계 2인 테이블', cost: [80, 150] },
  buffet: { name: '뷔페 진열대 확장', desc: '진열 칸 +2', cost: [50] },
  bag:    { name: '큰 가방',         desc: '가방 칸 +2', cost: [45, 110] },
  knife:  { name: '검은강철 칼',     desc: '손질 성공 구간이 넓어짐', cost: [55] },
  sign:   { name: '간판 정비',       desc: '손님이 더 자주 찾아옴', cost: [65, 130] },
};

// 인테리어/가구 (maps: 배치 가능한 맵, amb: 분위기 점수)
BB.Decor = {
  sqtable:    { name: '원목 사각 테이블', price: 40, amb: 1, maps: ['restaurant'], seats: '2~4인', desc: '네 변에 의자를 둘 수 있는 기본 테이블' },
  duotable:   { name: '2인 마주보기 테이블', price: 32, amb: 1, maps: ['restaurant'], seats: '2인', rot: true, desc: '두 사람이 마주 앉는 작은 테이블. 2인 손님이 먼저 찾습니다' },
  longtable:  { name: '원목 긴 테이블', price: 65, amb: 2, maps: ['restaurant'], seats: '4~6인', rot: true, desc: '2칸짜리 긴 테이블' },
  bigtable:   { name: '대형 연회 테이블', price: 95, amb: 3, maps: ['restaurant'], seats: '4~8인', desc: '2×2칸 대형 테이블' },
  rtable:     { name: '둥근 테이블', price: 38, amb: 2, maps: ['restaurant'], seats: '2~4인', desc: '가운데 기둥 하나로 선 둥근 테이블' },
  chair:      { name: '벨벳 의자', price: 12, amb: 0, maps: ['restaurant'], rot: true, sit: true, desc: '테이블 옆에 두면 손님 자리가 됩니다' },
  plant:      { name: '쓴꽃 화분',     price: 18, amb: 2, maps: ['restaurant', 'home'] },
  barrel:     { name: '오크 통',       price: 15, amb: 1, maps: ['restaurant', 'home'] },
  crate:      { name: '나무 상자',     price: 8,  amb: 0, maps: ['restaurant', 'home'] },
  bookshelf:  { name: '책장',          price: 40, amb: 3, maps: ['restaurant', 'home'] },
  candelabra: { name: '촛대 스탠드',   price: 35, amb: 3, maps: ['restaurant', 'home'], light: true },
  bloomvase:  { name: '쓴꽃 꽃병',     price: 30, amb: 3, maps: ['restaurant', 'home'] },
  statue:     { name: '가고일 석상',   price: 70, amb: 5, maps: ['restaurant'] },
  armchair:   { name: '벨벳 안락의자', price: 45, amb: 2, maps: ['home'], sit: true },
};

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
  tables: { name: '테이블 추가',     desc: '홀에 테이블 한 조 추가', cost: [80, 150] },
  buffet: { name: '뷔페 진열대 확장', desc: '진열 칸 +2', cost: [50] },
  bag:    { name: '큰 가방',         desc: '가방 칸 +2', cost: [45, 110] },
  knife:  { name: '검은강철 칼',     desc: '손질 성공 구간이 넓어짐', cost: [55] },
  sign:   { name: '간판 정비',       desc: '손님이 더 자주 찾아옴', cost: [65, 130] },
};

// 인테리어/가구 (maps: 배치 가능한 맵, amb: 분위기 점수)
BB.Decor = {
  plant:      { name: '쓴꽃 화분',     price: 18, amb: 2, maps: ['restaurant', 'home'] },
  barrel:     { name: '오크 통',       price: 15, amb: 1, maps: ['restaurant', 'home'] },
  crate:      { name: '나무 상자',     price: 8,  amb: 0, maps: ['restaurant', 'home'] },
  bookshelf:  { name: '책장',          price: 40, amb: 3, maps: ['restaurant', 'home'] },
  candelabra: { name: '촛대 스탠드',   price: 35, amb: 3, maps: ['restaurant', 'home'], light: true },
  bloomvase:  { name: '쓴꽃 꽃병',     price: 30, amb: 3, maps: ['restaurant', 'home'] },
  statue:     { name: '가고일 석상',   price: 70, amb: 5, maps: ['restaurant'] },
  armchair:   { name: '벨벳 안락의자', price: 45, amb: 2, maps: ['home'], sit: true },
};

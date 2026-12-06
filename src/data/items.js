// 아이템 · 레시피 데이터
BB.Items = {
  // 원재료 (price: 식재료 창고 보충 단가)
  meat:     { name: '들짐승 고기', kind: 'raw', price: 6, prep: 'meat_cut' },
  fish:     { name: '검은강 생선', kind: 'raw', price: 5, prep: 'fish_cut' },
  mushroom: { name: '그늘 버섯',   kind: 'raw', price: 3, prep: 'mushroom_cut' },
  root:     { name: '쓴뿌리',      kind: 'raw', price: 2, prep: 'root_cut' },
  herb:     { name: '쓴꽃잎',      kind: 'raw', price: 2 },   // 손질 불필요
  flour:    { name: '호밀가루',    kind: 'raw', price: 3 },   // 손질 불필요
  // 손질 재료
  meat_cut:     { name: '손질한 고기', kind: 'prep' },
  fish_cut:     { name: '생선 살',     kind: 'prep' },
  mushroom_cut: { name: '다진 버섯',   kind: 'prep' },
  root_cut:     { name: '깍둑 쓴뿌리', kind: 'prep' },
  // 요리
  stew_mush:  { name: '그늘버섯 스튜',   kind: 'dish' },
  soup_root:  { name: '쓴뿌리 수프',     kind: 'dish' },
  grill_meat: { name: '쓴꽃 고기구이',   kind: 'dish' },
  grill_fish: { name: '검은강 숯불생선', kind: 'dish' },
  pie_fish:   { name: '생선 호밀파이',   kind: 'dish' },
  bread_meat: { name: '버섯 고기빵',     kind: 'dish' },
  burnt:      { name: '탄 음식',         kind: 'trash' },
};

// tool: 조리 시설, time: 완성까지 초, price: 기본 판매가
BB.Recipes = {
  stew_mush:  { tool: 'pot',   ing: ['mushroom_cut', 'root_cut'],           time: 10, price: 26 },
  soup_root:  { tool: 'pot',   ing: ['root_cut', 'herb'],                   time: 8,  price: 20 },
  grill_meat: { tool: 'grill', ing: ['meat_cut', 'herb'],                   time: 9,  price: 32 },
  grill_fish: { tool: 'grill', ing: ['fish_cut', 'herb'],                   time: 8,  price: 28 },
  pie_fish:   { tool: 'oven',  ing: ['fish_cut', 'flour'],                  time: 12, price: 36 },
  bread_meat: { tool: 'oven',  ing: ['meat_cut', 'mushroom_cut', 'flour'],  time: 14, price: 44 },
};
BB.ToolNames = { pot: '무쇠솥', grill: '숯불 그릴', oven: '돌화덕' };
BB.QualityName = ['탄', '보통', '좋음', '완벽'];
// 조리 타이밍 판정 구간(완성 후 경과 초)
BB.COOK_WINDOW = { perfect: 4, good: 8, ok: 13 };

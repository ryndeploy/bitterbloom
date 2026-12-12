// 직원 데이터: 업무 · 근무조 · 지원자 이름 · 급여 규칙. 그림은 sprite 이름만 (새 도트가 나오면 BB.STAFF_SPRITES 만 바꿈)
BB.StaffDefs = {
  max: 2,                                        // 처음 고용 가능 인원
  roles: {
    serve: { name: '서빙', stat: 'serve', desc: '뷔페에 놓인 요리를 기다리는 손님 자리로 가져다줍니다.' },
    wash:  { name: '설거지', stat: 'clean', desc: '테이블의 빈 접시를 걷어 싱크대에서 씻습니다.' },
    cook:  { name: '요리', stat: 'cook', desc: '창고 재료로 요리해 뷔페에 올립니다. 깨끗한 접시가 필요합니다.' },
  },
  // 근무조: [시작분, 끝분] (현실 시각). 모두 6시간
  shifts: {
    day:   { name: '낮조', range: [10 * 60, 16 * 60] },
    eve:   { name: '저녁조', range: [17 * 60, 23 * 60] },
    night: { name: '심야조', range: [20 * 60, 2 * 60] },
  },
  stats: { cook: '요리', serve: '서빙', clean: '청소', stamina: '체력' },
  names: ['한나', '도윈', '엘사', '브람', '세라', '토빈', '리사', '카엘', '미라', '오른', '베스', '유진', '노엘', '하린', '젠', '로시'],
  // 급여 규칙: 시급(냥) = 3 + 능력치 합 보정 → 6시간 일급 약 18~30냥
  hourly(stats) { const s = stats.cook + stats.serve + stats.clean + stats.stamina; return Math.min(5, 3 + Math.floor((s - 4) / 6)); },
  // 주휴수당: 한 주(월~일) 실제 근무 15시간 이상이면 (주 근무시간 ÷ 40, 최대 1) × 8시간 × 시급
  weeklyMinHours: 15,
  weeklyAllowance(hours, hourly) { return hours >= 15 ? Math.round(Math.min(hours, 40) / 40 * 8 * hourly) : 0; },
  xpPerLevel: 20,                                // 업무 경험치 20마다 그 업무 능력치 +1 (최대 10)
};

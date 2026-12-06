// 공통 시간 시스템: 게임 시각 · 시간대 · 날짜 변경 · 피로도 · 수면 · 영업/상점 시간
(function () {
  const S = BB.State;
  const DAY_START = 6 * 60;            // 06:00 에 날짜가 바뀐다
  const HOURS = {
    restaurant: [17 * 60, 3 * 60],     // 식당 영업 17:00 ~ 03:00
    market: [8 * 60, 20 * 60],         // 시장 노점 08:00 ~ 20:00
  };
  const EVENTS = [
    { id: 'sale', name: '시장 할인 행사', desc: '시장 재료가 30% 싸다' },
    { id: 'rush', name: '손님 많은 밤', desc: '손님이 더 자주 찾아온다' },
    { id: 'rare', name: '희귀 재료 입고', desc: '고기·생선 재고가 넉넉하다' },
    { id: 'rain', name: '비 내리는 밤', desc: '손님이 더 오래 기다려 준다' },
    { id: 'quiet', name: '조용한 하루', desc: '특별한 일은 없다' },
  ];

  const T = (BB.Time = {
    RATE: 1,                           // 실제 1초 = 게임 1분
    HOURS, EVENTS,
    phase(m = S.data.minute) {
      if (m >= 360 && m < 660) return '오전';
      if (m >= 660 && m < 1020) return '낮';
      if (m >= 1020 && m < 1260) return '저녁';
      if (m >= 1260 || m < 120) return '밤';
      return '새벽';
    },
    clock(m = S.data.minute) { m = Math.floor(m) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); },
    within(range, m = S.data.minute) { const [a, b] = range; return a < b ? m >= a && m < b : m >= a || m < b; },
    isOpenHours(what) { return T.within(HOURS[what]); },
    hoursLabel(what) { return `${T.clock(HOURS[what][0])}~${T.clock(HOURS[what][1])}`; },
    // 바깥 어둠 정도 (0 밝음 ~ 1 깜깜)
    outdoorDark(m = S.data.minute) {
      const k = [[0, 0.9], [300, 0.85], [390, 0.45], [480, 0.15], [960, 0.15], [1080, 0.45], [1200, 0.8], [1440, 0.9]];
      for (let i = 1; i < k.length; i++) if (m <= k[i][0]) { const [a, va] = k[i - 1], [b, vb] = k[i]; return va + ((m - a) / (b - a)) * (vb - va); }
      return 0.9;
    },

    // 시간 진행 (실제 dt 초)
    update(dt) {
      const d = S.data;
      d.playTime += dt;
      T.advance(dt * T.RATE, true);
      if (d.fatigue >= 100 && !T.collapsing) T.collapse();
    },
    // 게임 시간을 mins 분만큼 진행. 날짜 경계(06:00)와 영업 종료(03:00)를 처리한다
    advance(mins, awake) {
      const d = S.data, from = d.minute, to = from + mins;
      if (awake) d.fatigue = Math.min(100, d.fatigue + (mins / 60) * 2.5);
      const crossed = (mark) => { for (let k = mark; k <= to; k += 1440) if (k > from) return true; return false; };
      const closeCross = crossed(HOURS.restaurant[1]), dayCross = crossed(DAY_START) || crossed(DAY_START + 1440);
      d.minute = to % 1440;
      if (closeCross && d.open) { d.open = false; BB.Bus.emit('open'); BB.Bus.emit('toast', '영업시간이 끝나 가게 문을 닫았습니다.'); S.autosave('영업 종료'); }
      if (dayCross) T.newDay(awake);
      BB.Bus.emit('time');
    },
    newDay(awake) {
      const d = S.data, t = d.ledger.today;
      const inc = Object.values(t.income).reduce((a, b) => a + b, 0), exp = Object.values(t.expense).reduce((a, b) => a + b, 0);
      const summary = { day: d.day, income: { ...t.income }, expense: { ...t.expense }, net: inc - exp, served: d.stats.served };
      d.ledger.history.push(summary);
      if (d.ledger.history.length > 60) d.ledger.history.shift();
      d.ledger.today = { income: {}, expense: {} };
      d.day += 1;
      if (awake) { S.addFatigue(20); BB.Bus.emit('toast', '밤을 새웠습니다. 몹시 피곤합니다.'); }
      d.dailyEvent = EVENTS[Math.floor(Math.random() * EVENTS.length)];
      T.restockMarket();
      S.autosave('날짜 변경');
      BB.Bus.emit('newday', summary);
    },
    restockMarket() {
      const d = S.data, ev = d.dailyEvent && d.dailyEvent.id;
      const stock = {};
      for (const k in BB.Items) if (BB.Items[k].kind === 'raw') stock[k] = 5 + Math.floor(Math.random() * 6) + (ev === 'rare' && BB.Items[k].store === 'fridge' ? 6 : 0);
      d.market = { day: d.day, stock };
    },
    priceMul() { return S.data.dailyEvent && S.data.dailyEvent.id === 'sale' ? 0.7 : 1; },

    // 수면: target 시각까지 자고 피로를 회복한다
    sleep(target) {
      const d = S.data;
      let mins = (target - d.minute + 1440) % 1440; if (mins === 0) mins = 1440;
      T.advance(mins, false);
      d.fatigue = Math.max(0, d.fatigue - (mins / 60) * 14);
      BB.Bus.emit('fatigue'); BB.Bus.emit('slept', mins);
      S.autosave('수면');
    },
    collapse() {
      T.collapsing = true;
      const d = S.data, fee = Math.min(d.money, Math.round(d.money * 0.1));
      BB.Bus.emit('toast', '피로가 한계에 달해 쓰러졌습니다...');
      BB.Bus.emit('collapse', () => {
        T.sleep(9 * 60);
        d.fatigue = 40;
        if (fee) S.addMoney(-fee, '쓰러진 뒤 치료비', '치료비');
        BB.Bus.emit('toast', `집에서 눈을 떴습니다. 치료비 ${fee}냥을 냈습니다.`);
        T.collapsing = false;
      });
    },
  });
})();

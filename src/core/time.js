// 공통 시간 시스템: 게임 시각 · 시간대 · 날짜 변경 · 피로도 · 수면 · 영업/상점 시간
(function () {
  const S = BB.State;
  const DAY_START = 6 * 60;            // 06:00 에 날짜가 바뀐다
  const HOURS = {
    restaurant: [10 * 60, 2 * 60],     // 식당 영업 10:00 ~ 다음날 02:00 (현실 시각)
    market: [7 * 60, 22 * 60],         // 시장 노점 07:00 ~ 22:00
  };
  const EVENTS = [
    { id: 'sale', name: '시장 할인 행사', desc: '시장 재료가 30% 싸다' },
    { id: 'rush', name: '손님 많은 밤', desc: '손님이 더 자주 찾아온다' },
    { id: 'rare', name: '희귀 재료 입고', desc: '고기·생선 재고가 넉넉하다' },
    { id: 'quiet', name: '조용한 하루', desc: '특별한 일은 없다' },
  ];

  const pad = (n) => String(n).padStart(2, '0');

  const T = (BB.Time = {
    HOURS, EVENTS,
    offset: 0,                         // 테스트용 시각 보정(분). 저장하지 않음
    // 현실 시계: 기기의 현재 시각이 곧 게임 시각
    now() { return new Date(Date.now() + T.offset * 60000); },
    realMinute() { const n = T.now(); return n.getHours() * 60 + n.getMinutes() + n.getSeconds() / 60; },
    // 06:00 을 하루의 시작으로 보는 날짜 키 (새벽 2시는 아직 전날)
    dayKey() { const n = new Date(T.now().getTime() - DAY_START * 60000); return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`; },
    dateLabel() { const n = T.now(); return `${n.getMonth() + 1}월 ${n.getDate()}일 ${'일월화수목금토'[n.getDay()]}요일`; },
    phase(m = S.data.minute) {
      if (m >= 360 && m < 660) return '오전';
      if (m >= 660 && m < 1020) return '낮';
      if (m >= 1020 && m < 1260) return '저녁';
      if (m >= 1260 || m < 120) return '밤';
      return '새벽';
    },
    clock(m = S.data.minute, fmt) {
      m = Math.floor(m) % 1440; const h = Math.floor(m / 60), mm = pad(m % 60);
      if ((fmt || (S.settings && S.settings.timeDisplay)) === '12h') return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${mm}`;
      return pad(h) + ':' + mm;
    },
    within(range, m = S.data.minute) { const [a, b] = range; return a < b ? m >= a && m < b : m >= a || m < b; },
    isOpenHours(what) { return T.within(HOURS[what]); },
    hoursLabel(what) { return `${T.clock(HOURS[what][0], '24h')}~${T.clock(HOURS[what][1], '24h')}`; },
    // 바깥 어둠 정도 (0 밝음 ~ 1 깜깜)
    outdoorDark(m = S.data.minute) {
      const k = [[0, 0.9], [300, 0.85], [390, 0.45], [480, 0.15], [960, 0.15], [1080, 0.45], [1200, 0.8], [1440, 0.9]];
      for (let i = 1; i < k.length; i++) if (m <= k[i][0]) { const [a, va] = k[i - 1], [b, vb] = k[i]; return va + ((m - a) / (b - a)) * (vb - va); }
      return 0.9;
    },

    // 시각 맞추기: 불러온 직후·매 프레임. 날짜가 바뀌었으면 정산(여러 날 지났으면 그만큼 날짜를 넘김)
    sync() {
      const d = S.data, key = T.dayKey();
      d.minute = T.realMinute();
      if (!d.dayKey) d.dayKey = key;
      if (d.dayKey !== key) {
        const days = Math.max(1, Math.round((Date.parse(key) - Date.parse(d.dayKey)) / 86400000));
        d.dayKey = key; T.newDay(days);
      }
      if (d.open && !T.isOpenHours('restaurant')) { d.open = false; BB.Bus.emit('open'); BB.Bus.emit('toast', '영업시간이 끝나 가게 문을 닫았습니다.'); S.autosave('영업 종료'); }
    },
    // 플레이 중 (실제 dt 초): 깨어 있으면 피로가 아주 천천히 쌓인다 (활동할 때 더 쌓임)
    update(dt) {
      const d = S.data;
      d.playTime += dt;
      d.fatigue = Math.min(100, d.fatigue + dt * (4 / 3600));
      T.sync();
      BB.Bus.emit('time');
      if (d.fatigue >= 100 && !T.collapsing) T.collapse();
    },
    newDay(days = 1) {
      const d = S.data, t = d.ledger.today;
      const inc = Object.values(t.income).reduce((a, b) => a + b, 0), exp = Object.values(t.expense).reduce((a, b) => a + b, 0);
      const summary = { day: d.day, income: { ...t.income }, expense: { ...t.expense }, net: inc - exp, served: d.stats.served, tx: (t.tx || []).slice() };
      d.ledger.history.push(summary);
      if (d.ledger.history.length > 60) d.ledger.history.shift();
      d.ledger.history.forEach((h, i, a) => { if (i < a.length - 14) delete h.tx; });   // 거래별 기록은 최근 14일만 (그 전은 분류별 합계)
      d.ledger.today = { income: {}, expense: {}, tx: [] };
      d.day += days;
      d.dailyEvent = EVENTS[Math.floor(Math.random() * EVENTS.length)];
      if (BB.Weather) BB.Weather.ensure();                 // 오늘 날씨 (어제 예보 → 오전 날씨)
      T.restockMarket();
      if (BB.Restroom) BB.Restroom.daily();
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

    // 휴식: 현실 시계라 시간을 건너뛰지 않는다. 피로만 회복
    sleep(amount) {
      const d = S.data;
      d.fatigue = Math.max(0, d.fatigue - amount);
      d.stats.slept = (d.stats.slept || 0) + 1;
      BB.Bus.emit('fatigue'); BB.Bus.emit('slept', amount);
      S.autosave('휴식');
    },
    collapse() {
      T.collapsing = true;
      const d = S.data, fee = Math.min(d.wallet, 15);
      BB.Bus.emit('toast', '피로가 한계에 달해 쓰러졌습니다...');
      BB.Bus.emit('collapse', () => {
        d.fatigue = 40; BB.Bus.emit('fatigue');
        if (fee) S.addWallet(-fee, '쓰러진 뒤 치료비');
        BB.Bus.emit('toast', `집에서 눈을 떴습니다. 지갑에서 치료비 ${fee}냥을 냈습니다.`);
        T.collapsing = false;
      });
    },
  });
})();

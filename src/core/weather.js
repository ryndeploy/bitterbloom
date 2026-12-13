// 날씨 시스템: 계절(현실 달) · 하루 세 구간(06·12·18시) 날씨 · 내일 예보 · 효과 수치 · 픽셀 아이콘
// 저장: S.data.weather = { key: 날짜 키, slots: [오전, 오후, 밤], tomorrow }
(function () {
  const S = BB.State;
  const DEFS = {
    clear:  { name: '맑음', dark: 0,    patience: 1,   interval: 0.9,  wet: false },
    cloudy: { name: '흐림', dark: 0.1,  patience: 1,   interval: 1,    wet: false },
    rain:   { name: '비',   dark: 0.18, patience: 1.3, interval: 1.1,  wet: true },
    storm:  { name: '폭우', dark: 0.3,  patience: 1.4, interval: 1.6,  wet: true, home: true },   // 주민은 집에 있음
    fog:    { name: '안개', dark: 0.12, patience: 1,   interval: 1.05, wet: false },
    snow:   { name: '눈',   dark: 0.08, patience: 1.2, interval: 1.15, wet: true, warm: true },  // 따뜻한 국물 주문 증가
  };
  const SEASONS = {   // 계절별 날씨 가중치
    봄:   { clear: 40, cloudy: 25, rain: 20, storm: 5, fog: 10 },
    여름: { clear: 45, cloudy: 15, rain: 20, storm: 15, fog: 5 },
    가을: { clear: 30, cloudy: 30, rain: 20, storm: 5, fog: 15 },
    겨울: { clear: 25, cloudy: 30, rain: 5, fog: 15, snow: 25 },
  };
  const roll = (w) => { let r = Math.random() * Object.values(w).reduce((a, b) => a + b, 0); for (const k in w) if ((r -= w[k]) < 0) return k; return 'clear'; };

  const W = (BB.Weather = {
    DEFS,
    season(date = BB.Time.now()) { const m = date.getMonth() + 1; return m >= 3 && m <= 5 ? '봄' : m >= 6 && m <= 8 ? '여름' : m >= 9 && m <= 11 ? '가을' : '겨울'; },
    // 한 구간 뒤 날씨: 60% 그대로, 아니면 계절 가중치로 새로
    next(prev, season) { const t = prev && Math.random() < 0.6 ? prev : roll(SEASONS[season]); return SEASONS[season][t] ? t : roll(SEASONS[season]); },
    day(first, season) { const a = first || W.next(null, season), b = W.next(a, season), c = W.next(b, season); return [a, b, c]; },
    // 오늘 날씨가 없거나 날짜가 바뀌었으면 정한다 (어제 예보가 오늘 오전 날씨)
    ensure() {
      const d = S.data, key = BB.Time.dayKey(), w = d.weather;
      if (w && w.key === key && w.slots) return w;
      const s = W.season();
      const slots = W.day(w && w.tomorrow, s);
      return (d.weather = { key, slots, tomorrow: W.next(slots[2], s) });
    },
    slot(m = S.data.minute) { return m >= 360 && m < 720 ? 0 : m >= 720 && m < 1080 ? 1 : 2; },
    now() { return W.ensure().slots[W.slot()]; },
    def(t = W.now()) { return DEFS[t] || DEFS.clear; },
    wet() { return W.def().wet; },
    tomorrow() { return W.ensure().tomorrow; },
    // 테스트·이벤트용: 지금 구간 날씨를 바꾼다
    set(t) { const w = W.ensure(); w.slots[W.slot()] = t; BB.Bus.emit('weather', t); },
    label() { return `${W.def().name} · 내일 ${DEFS[W.tomorrow()].name} 예보`; },

    // ── 픽셀 아이콘 (10×10, 데이터 URL) ──
    icon(t = W.now()) {
      W._ic = W._ic || {};
      if (W._ic[t]) return W._ic[t];
      const P = {
        clear:  ['....y.....', '.y..y..y..', '..yyyyy...', '..yyyyy...', 'yyyyyyyyy.', '..yyyyy...', '..yyyyy...', '.y..y..y..', '....y.....', '..........'],
        cloudy: ['..........', '...ooo....', '..owwwo...', '.owwwwwoo.', 'owwwwwwwwo', 'owwwwwwwwo', '.oooooooo.', '..........', '..........', '..........'],
        rain:   ['...ooo....', '..owwwo...', '.owwwwwoo.', 'owwwwwwwwo', '.oooooooo.', '..b..b..b.', '.b..b..b..', '..........', '..b..b..b.', '.b..b..b..'],
        storm:  ['...ooo....', '..oggggo..', '.oggggggo.', 'oggggggggo', '.ooooyooo.', '.b..yy..b.', 'b..yy..b..', '...y......', '.b..b..b..', 'b..b..b...'],
        fog:    ['..........', 'wwwwww....', '..........', '...wwwwwww', '..........', 'wwwwwwww..', '..........', '..wwwwwwww', '..........', 'wwwwww....'],
        snow:   ['...ooo....', '..owwwo...', '.owwwwwoo.', 'owwwwwwwwo', '.oooooooo.', '..w...w...', '.www.www..', '..w...w...', '....w...w.', '...www.www'],
      }[t] || [];
      const pal = { y: '#e8c050', o: '#0b0d16', w: '#c8ccd4', g: '#7a7e8a', b: '#6a9ad0' };
      const c = document.createElement('canvas'); c.width = 10; c.height = 10; const x = c.getContext('2d');
      P.forEach((r, y) => { for (let i = 0; i < r.length; i++) if (pal[r[i]]) { x.fillStyle = pal[r[i]]; x.fillRect(i, y, 1, 1); } });
      return (W._ic[t] = c.toDataURL());
    },
  });
  // 06·12·18시 구간이 바뀌면 알림
  let lastSlot = null, lastType = null;
  BB.Bus.on('time', () => {
    if (!S.data || !BB.scene) return;
    const t = W.now(), s = W.slot();
    if (lastType && (s !== lastSlot) && t !== lastType) BB.Bus.emit('toast', `날씨가 바뀌었습니다: ${DEFS[t].name}`);
    if (t !== lastType) BB.Bus.emit('weather', t);
    lastSlot = s; lastType = t;
  });
})();

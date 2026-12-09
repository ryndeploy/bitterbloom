// 식당 화장실 (남 · 여): 더러움 · 고장 상태, 주인공 출입 규칙, 청소 · 수리
// 상태는 S.mapState('restaurant').wc 에 저장 { m: { dirt, broken }, w: { dirt, broken } }
(function () {
  const S = BB.State;
  const R = (BB.Restroom = {
    DIRT_MAX: 6,                 // 손님이 이만큼 쓰면 '청소 필요'
    BREAK_CHANCE: 0.12,          // 하루에 한 번 고장 날 확률 (화장실마다)
    name: (k) => (k === 'm' ? '남자 화장실' : '여자 화장실'),
    st() {
      const m = S.mapState('restaurant');
      m.wc = m.wc || {};
      for (const k of ['m', 'w']) m.wc[k] = m.wc[k] || { dirt: 0, broken: false };
      return m.wc;
    },
    status(k) { const s = R.st()[k]; return s.broken ? 'broken' : s.dirt >= R.DIRT_MAX ? 'dirty' : 'ok'; },
    label(k) { return { ok: '깨끗함', dirty: '청소 필요', broken: '고장' }[R.status(k)]; },
    available(k) { return R.status(k) === 'ok'; },
    // 영업하지 않는 시간: 가게를 열지 않았거나 영업시간 밖
    closedTime() { return !S.data.open || !BB.Time.isOpenHours('restaurant'); },
    // 주인공(남자)은 여자 화장실에 평소엔 못 들어간다. 영업 안 할 때 · 청소 필요 · 고장일 때만 들어갈 수 있다
    playerMay(k) { return k === 'm' || R.closedTime() || !R.available(k); },
    whyBlocked() { return '여자 화장실입니다. 영업이 끝났거나 청소·수리가 필요할 때만 들어갈 수 있습니다.'; },
    use(k) {
      const before = R.status(k); R.st()[k].dirt++;
      if (before === 'ok' && R.status(k) === 'dirty') BB.Bus.emit('toast', `${R.name(k)} 청소가 필요합니다.`);
      BB.Bus.emit('restroom');
    },
    clean(k) { R.st()[k].dirt = 0; BB.Bus.emit('restroom'); },
    repair(k) { R.st()[k].broken = false; BB.Bus.emit('restroom'); },
    daily() {
      for (const k of ['m', 'w']) if (Math.random() < R.BREAK_CHANCE) { R.st()[k].broken = true; }
      BB.Bus.emit('restroom');
    },
    summary() { return `남 ${R.label('m')} · 여 ${R.label('w')}`; },
  });
})();

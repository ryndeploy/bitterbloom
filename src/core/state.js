// 게임 상태(단일 출처) + 저장/불러오기 + 이벤트 버스
(function () {
  const fresh = () => ({
    version: 1,
    day: 1,
    money: 80,
    reputation: 50,             // 0~100
    open: false,
    player: { map: 'restaurant', x: 4.5, y: 3.5, dir: 'down' },
    inventory: [],              // [{id, q}]  q: 손질/요리 품질
    invMax: 8,
    pantry: { meat: 4, fish: 4, mushroom: 6, root: 6, herb: 6, flour: 4 },
    stations: {},               // stationId -> {recipe, t, ingQ}
    stats: { served: 0, earned: 0, spent: 0, left: 0 },
    log: [],                    // 자금 이동 기록 [{day, amt, why}]
  });

  function merge(base, saved) {
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return saved === undefined ? base : saved;
    const out = Array.isArray(base) ? [] : { ...base };
    for (const k in saved) out[k] = base && typeof base[k] === 'object' && base[k] && !Array.isArray(base[k]) ? merge(base[k], saved[k]) : saved[k];
    return out;
  }

  const listeners = {};
  BB.Bus = {
    on(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    off(ev, fn) { listeners[ev] = (listeners[ev] || []).filter((f) => f !== fn); },
    emit(ev, data) { (listeners[ev] || []).slice().forEach((f) => f(data)); },
  };

  const S = (BB.State = {
    data: fresh(),
    fresh,
    load() {
      try {
        const raw = localStorage.getItem(BB.SAVE_KEY);
        if (!raw) return false;
        const d = JSON.parse(raw);
        if (!d || d.version !== 1) return false;
        S.data = merge(fresh(), d);
        return true;
      } catch (e) { return false; }
    },
    save() {
      try { localStorage.setItem(BB.SAVE_KEY, JSON.stringify(S.data)); BB.Bus.emit('saved'); return true; } catch (e) { return false; }
    },
    reset() {
      try { localStorage.removeItem(BB.SAVE_KEY); } catch (e) { /* 저장소 없음 */ }
      S.data = fresh();
    },
    // 인벤토리
    invFull() { return S.data.inventory.length >= S.data.invMax; },
    addItem(id, q = 2) {
      if (S.invFull()) { BB.Bus.emit('toast', '가방이 가득 찼습니다.'); return false; }
      S.data.inventory.push({ id, q }); BB.Bus.emit('inv'); return true;
    },
    removeAt(i) { const it = S.data.inventory.splice(i, 1)[0]; BB.Bus.emit('inv'); return it; },
    findItem(id) { return S.data.inventory.findIndex((it) => it.id === id); },
    // 자금 (자금 이동 내역 기록)
    addMoney(amt, why) {
      S.data.money += amt;
      if (amt > 0) S.data.stats.earned += amt; else S.data.stats.spent -= amt;
      S.data.log.push({ day: S.data.day, amt, why });
      if (S.data.log.length > 200) S.data.log.shift();
      BB.Bus.emit('money', amt);
    },
    addRep(d) { S.data.reputation = Math.max(0, Math.min(100, S.data.reputation + d)); BB.Bus.emit('rep', d); },
  });
})();

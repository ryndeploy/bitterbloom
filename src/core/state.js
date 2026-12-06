// 게임 상태(단일 출처) · 저장 슬롯 · 설정 · 이벤트 버스
(function () {
  const VERSION = 2;
  const SLOT_IDS = ['auto', '1', '2', '3'];
  const KEY = (id) => 'bitterbloom.slot.' + id;
  const SETTINGS_KEY = 'bitterbloom.settings';
  const LEGACY_KEY = 'bitterbloom.save.v1';

  const fresh = () => ({
    version: VERSION,
    day: 1, minute: 16 * 60, playTime: 0,       // 게임 날짜·시각(분), 플레이 시간(초)
    money: 80, reputation: 50, open: false, fatigue: 10,
    player: { map: 'restaurant', x: 3.5, y: 3.5, dir: 'down', outfit: 0 },
    lastPos: {},                                  // 맵별 마지막 위치
    inventory: [], invMax: 8,
    storage: { fridge: { meat: 4, fish: 4 }, shelf: { mushroom: 6, root: 6, herb: 6, flour: 4 } },
    kitchen: { plates: 6, dirty: [], knife: 'basic', buffet: [] },
    stations: {},                                 // 조리 중인 시설
    upgrades: { stove: 0, oven: 0, fridge: 0, tables: 0, buffet: 0, bag: 0, knife: 0, sign: 0 },
    decor: { restaurant: [], home: [] },          // 배치한 인테리어 [{type,x,y}]
    decorStock: {},                               // 보관 중인 인테리어
    homeChest: [],
    ledger: { today: { income: {}, expense: {} }, history: [] },
    market: { day: 0, stock: {} },
    dailyEvent: null,
    stats: { served: 0, earned: 0, spent: 0, left: 0 },
    log: [],
    // 이후 단계에서 채우는 데이터 (저장 형식은 미리 확보)
    npcs: {}, quests: {}, staff: [],
  });

  function merge(base, saved) {
    if (saved === undefined) return base;
    if (!saved || typeof saved !== 'object' || Array.isArray(saved) || !base || typeof base !== 'object' || Array.isArray(base)) return saved;
    const out = { ...base };
    for (const k in saved) out[k] = merge(base[k], saved[k]);
    return out;
  }
  // 이전 버전 저장 데이터 변환
  function migrate(d) {
    if (!d || typeof d !== 'object') return null;
    if (d.version === 1) {
      const pantry = d.pantry || {};
      d.storage = { fridge: { meat: pantry.meat || 0, fish: pantry.fish || 0 }, shelf: { mushroom: pantry.mushroom || 0, root: pantry.root || 0, herb: pantry.herb || 0, flour: pantry.flour || 0 } };
      delete d.pantry; d.stations = {}; d.player = { map: 'restaurant', x: 3.5, y: 3.5, dir: 'down', outfit: 0 };
      d.version = 2;
    }
    return d.version === VERSION ? d : null;
  }
  function valid(d) {
    return d && typeof d === 'object' && typeof d.money === 'number' && typeof d.day === 'number' && Array.isArray(d.inventory) && d.player && typeof d.player.map === 'string';
  }

  const listeners = {};
  BB.Bus = {
    on(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); return () => { listeners[ev] = listeners[ev].filter((f) => f !== fn); }; },
    emit(ev, data) { (listeners[ev] || []).slice().forEach((f) => f(data)); },
  };
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* 저장소 사용 불가 */ } },
  };

  const S = (BB.State = {
    data: fresh(), fresh, VERSION, SLOT_IDS, slot: null, dirty: false,
    settings: { dark: 1, ui: 0.85, shake: true, autosave: 60 },

    loadSettings() { try { const s = JSON.parse(ls.get(SETTINGS_KEY)); if (s) Object.assign(S.settings, s); } catch (e) { /* 기본값 */ } },
    saveSettings() { ls.set(SETTINGS_KEY, JSON.stringify(S.settings)); BB.Bus.emit('settings'); },

    // ── 저장 슬롯 ──
    // 슬롯 정보: {id, empty} | {id, corrupt} | {id, meta}
    slotInfo(id) {
      const raw = ls.get(KEY(id));
      if (!raw) return { id, empty: true };
      try { const o = JSON.parse(raw); if (!o.meta || !valid(migrate(o.data))) return { id, corrupt: true }; return { id, meta: o.meta }; }
      catch (e) { return { id, corrupt: true }; }
    },
    slots() { return SLOT_IDS.map(S.slotInfo); },
    latest() { return S.slots().filter((s) => s.meta).sort((a, b) => b.meta.savedAt - a.meta.savedAt)[0] || null; },
    meta() {
      const d = S.data;
      return { version: VERSION, day: d.day, minute: Math.floor(d.minute), playTime: Math.floor(d.playTime), savedAt: Date.now(), map: d.player.map, money: d.money };
    },
    saveTo(id) {
      const ok = ls.set(KEY(id), JSON.stringify({ meta: S.meta(), data: S.data }));
      if (ok) { if (id !== 'auto') S.slot = id; BB.Bus.emit('saved', id); }
      return ok;
    },
    autosave(reason) { const ok = S.saveTo('auto'); if (ok) BB.Bus.emit('autosaved', reason); return ok; },
    loadFrom(id) {
      try {
        const o = JSON.parse(ls.get(KEY(id)));
        const d = migrate(o && o.data);
        if (!valid(d)) return false;
        S.data = merge(fresh(), d); S.slot = id === 'auto' ? S.slot : id;
        return true;
      } catch (e) { return false; }
    },
    deleteSlot(id) { ls.del(KEY(id)); },
    // 예전(1단계) 저장 데이터를 자동 저장 슬롯으로 옮긴다
    migrateLegacy() {
      const raw = ls.get(LEGACY_KEY);
      if (!raw || ls.get(KEY('auto'))) return;
      try { const d = migrate(JSON.parse(raw)); if (valid(d)) { S.data = merge(fresh(), d); S.saveTo('auto'); } } catch (e) { /* 손상: 무시 */ }
      S.data = fresh();
    },
    newGame() { S.data = fresh(); S.slot = null; },

    // ── 인벤토리 ──
    invFull() { return S.data.inventory.length >= S.data.invMax; },
    addItem(id, q = 2) {
      if (S.invFull()) { BB.Bus.emit('toast', '가방이 가득 찼습니다.'); return false; }
      S.data.inventory.push({ id, q }); BB.Bus.emit('inv'); return true;
    },
    removeAt(i) { const it = S.data.inventory.splice(i, 1)[0]; BB.Bus.emit('inv'); return it; },
    findItem(id) { return S.data.inventory.findIndex((it) => it.id === id); },
    carrying() { return S.data.inventory.some((it) => BB.Items[it.id].kind === 'dish' || it.id === 'dirty_plate'); },

    // ── 자금 · 장부 ──
    addMoney(amt, why, cat) {
      const d = S.data;
      d.money += amt;
      if (amt > 0) d.stats.earned += amt; else d.stats.spent -= amt;
      const book = amt > 0 ? d.ledger.today.income : d.ledger.today.expense;
      const c = cat || why; book[c] = (book[c] || 0) + Math.abs(amt);
      d.log.push({ day: d.day, amt, why });
      if (d.log.length > 200) d.log.shift();
      BB.Bus.emit('money', amt);
    },
    addRep(v) { S.data.reputation = Math.max(0, Math.min(100, S.data.reputation + v)); BB.Bus.emit('rep', v); },
    addFatigue(v) { S.data.fatigue = Math.max(0, Math.min(100, S.data.fatigue + v)); BB.Bus.emit('fatigue'); },
  });
})();

// 게임 상태(단일 출처) · 저장 슬롯 · 설정 · 이벤트 버스
(function () {
  const VERSION = 5;
  const MANUAL = ['1', '2', '3', '4', '5'];
  const SLOT_IDS = ['auto', ...MANUAL];
  const KEY = (id) => 'bitterbloom.slot.' + id;
  const SETTINGS_KEY = 'bitterbloom.settings';
  const LEGACY_KEY = 'bitterbloom.save.v1';

  const fresh = () => ({
    version: VERSION,
    day: 1, minute: 16 * 60, dayKey: null, playTime: 0,   // 날짜(일째)·현실 시각(분)·날짜 키, 플레이 시간(초)
    money: 80, wallet: 30, reputation: 50, open: false, fatigue: 10,   // money = 가게 자금, wallet = 개인 지갑
    player: { map: 'restaurant', x: 3.5, y: 3.5, dir: 'down', outfit: 0 },
    lastPos: {},                                  // 맵별 마지막 위치
    doors: {},                                    // 출입구 상태 {id: {locked}} (열쇠·진행으로 바뀐 것만)
    lights: false,                                // 식당 전등이 켜져 있는가 (정문 옆 스위치 · 영업을 시작하면 저절로 켜짐)
    maps: {},                                     // 맵별 변경 사항 {mapId: {...}} (채집물·상자·이벤트 등, 맵을 오가도 유지)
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
    weather: null,                                // 날씨 {key, slots:[오전,오후,밤], tomorrow} (src/core/weather.js)
    stats: { served: 0, earned: 0, spent: 0, left: 0, opened: 0, bought: 0, slept: 0, placed: 0, talked: 0 },
    log: [],
    // NPC 상태(호감·대화 횟수) · 퀘스트 진행 · 직원(근무표 포함)
    npcs: { vendor: { met: false, talks: 0, affinity: 0 } },
    quests: {},                                   // {id: {done, doneDay}}
    staff: [],                                    // 직원 [{id,name,sprite,stats,hourly,role,shift,days,fatigue,xp,log,paid,weekKey,owed,morale}] (src/systems/staff.js)
    staffPool: null,                              // 이번 주 지원자 {week, list}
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
    if (d.version === 2) {                        // 개인 지갑 분리 · NPC/퀘스트/통계 확장
      d.wallet = 0; d.npcs = d.npcs && Object.keys(d.npcs).length ? d.npcs : { vendor: { met: false, talks: 0, affinity: 0 } };
      d.quests = d.quests || {}; d.staff = Array.isArray(d.staff) ? d.staff : [];
      d.version = 3;
    }
    if (d.version === 3) {                        // 식당 맵 교체: 식당 안에 있던 플레이어는 새 입구로
      if (d.player && d.player.map === 'restaurant') { d.player.x = 20.5; d.player.y = 1.5; d.player.dir = 'down'; }
      if (d.lastPos) delete d.lastPos.restaurant;
      d.version = 4;
    }
    if (d.version === 4) {                        // 멀티맵: 출입구 상태 · 맵별 변경 사항 칸 추가 (위치는 그대로)
      d.doors = d.doors || {}; d.maps = d.maps || {};
      if (d.player && !BB.Maps[d.player.map]) { d.player.map = 'restaurant'; d.player.x = 20.5; d.player.y = 1.5; d.player.dir = 'down'; }
      d.version = 5;
    }
    if (d.lights === undefined) d.lights = !!d.open;   // 전등이 생기기 전 세이브: 영업 중이었으면 켜 둔다
    return d.version === VERSION ? d : null;
  }
  // 날씨 분리 전 세이브: 오늘의 일 '비 내리는 밤' → 오늘 날씨 비, 오늘의 일은 조용한 하루
  function weatherFix(d) {
    if (d && d.dailyEvent && d.dailyEvent.id === 'rain') { d.weather = { key: d.dayKey, slots: ['rain', 'rain', 'rain'], tomorrow: 'cloudy' }; d.dailyEvent = { id: 'quiet', name: '조용한 하루', desc: '특별한 일은 없다' }; }
    return d;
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
    data: fresh(), fresh, VERSION, SLOT_IDS, MANUAL, slot: null, dirty: false,
    savedPlay: 0,                                 // 마지막 저장/불러오기 시점의 플레이 시간(초)
    settings: null,
    DEFAULT_SETTINGS: {
      // 그래픽
      screenMode: 'borderless', resolution: '1600x900', camZoom: 100, uiSize: 1, dark: 1, envAnim: true,
      // 사운드
      master: 0.8, bgm: 0.6, sfx: 0.8, amb: 0.6, weather: 0.5, muteAll: false, muteBgm: false,
      // 조작 (null = 기본값)
      keys: null, keysVer: 0,
      // 게임플레이
      textSpeed: 'normal', tooltips: true, prompts: true, saveNotice: true, timeDisplay: '24h', reduceFx: false, autosave: 60,
    },

    loadSettings() {
      S.settings = JSON.parse(JSON.stringify(S.DEFAULT_SETTINGS));
      try { const s = JSON.parse(ls.get(SETTINGS_KEY)); if (s && typeof s === 'object') { for (const k in S.settings) if (k in s) S.settings[k] = s[k]; if (!('camZoom' in s) && s.screenMode === 'window') S.settings.screenMode = 'borderless'; } } catch (e) { /* 기본값 */ }   // 예전 '창 모드'(브라우저 창 가득) → 전체 창모드
    },
    saveSettings() { ls.set(SETTINGS_KEY, JSON.stringify(S.settings)); BB.Bus.emit('settings'); },
    set(k, v) { S.settings[k] = v; S.saveSettings(); },
    mapState(id) { const m = (S.data.maps = S.data.maps || {}); return (m[id] = m[id] || {}); },   // 맵별 변경 사항 보관함
    unsaved() { return Math.max(0, S.data.playTime - S.savedPlay); },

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
      return { version: VERSION, day: d.day, minute: Math.floor(d.minute), playTime: Math.floor(d.playTime), savedAt: Date.now(), map: d.player.map, place: BB.Maps[d.player.map] ? BB.Maps[d.player.map].name : d.player.map, money: d.money, wallet: d.wallet };
    },
    saveTo(id) {
      const ok = ls.set(KEY(id), JSON.stringify({ meta: S.meta(), data: S.data }));
      if (ok) { if (id !== 'auto') S.slot = id; S.savedPlay = S.data.playTime; BB.Bus.emit('saved', id); }
      return ok;
    },
    autosave(reason) { const ok = S.saveTo('auto'); if (ok) BB.Bus.emit('autosaved', reason); return ok; },
    loadFrom(id) {
      try {
        const o = JSON.parse(ls.get(KEY(id)));
        const d = weatherFix(migrate(o && o.data));
        if (!valid(d)) return false;
        S.data = merge(fresh(), d); S.slot = id === 'auto' ? S.slot : id; S.savedPlay = S.data.playTime;
        return true;
      } catch (e) { return false; }
    },
    deleteSlot(id) { ls.del(KEY(id)); },
    copySlot(from, to) { const raw = ls.get(KEY(from)); return !!raw && ls.set(KEY(to), raw); },
    // 예전(1단계) 저장 데이터를 자동 저장 슬롯으로 옮긴다
    migrateLegacy() {
      const raw = ls.get(LEGACY_KEY);
      if (!raw || ls.get(KEY('auto'))) return;
      try { const d = migrate(JSON.parse(raw)); if (valid(d)) { S.data = merge(fresh(), d); S.saveTo('auto'); } } catch (e) { /* 손상: 무시 */ }
      S.data = fresh();
    },
    newGame() { S.data = fresh(); S.slot = null; S.savedPlay = 0; },

    // ── 인벤토리 ──
    // 가방 데이터는 물건 하나씩의 목록({id, q, s})이고, s 는 그 물건이 든 칸 번호다.
    // 원재료·손질 재료는 같은 종류 · 같은 품질이면 한 칸에 STACK 개까지 겹친다. 요리·접시는 한 칸에 하나.
    STACK: 5,
    stackable(id) { const k = BB.Items[id] && BB.Items[id].kind; return k === 'raw' || k === 'prep'; },
    // 칸 번호가 없거나 겹치기 규칙에 어긋난 물건(예전 저장 데이터)을 빈 칸에 다시 배치한다
    normInv() {
      const d = S.data, cnt = {}, own = {};
      for (const it of d.inventory) {
        let ok = Number.isInteger(it.s) && it.s >= 0 && it.s < d.invMax;
        if (ok && own[it.s] && (own[it.s] !== it.id + ':' + it.q || !S.stackable(it.id) || cnt[it.s] >= S.STACK)) ok = false;
        if (!ok) { it.s = -1; continue; }
        own[it.s] = it.id + ':' + it.q; cnt[it.s] = (cnt[it.s] || 0) + 1;
      }
      for (const it of d.inventory) if (it.s === -1) { const t = S.slotFor(it.id, it.q, own, cnt); it.s = t; if (t >= 0) { own[t] = it.id + ':' + it.q; cnt[t] = (cnt[t] || 0) + 1; } }
      d.inventory = d.inventory.filter((it) => it.s >= 0);   // 칸이 모자라면(칸 수가 줄어든 경우) 넘친 것은 버린다
    },
    slotFor(id, q, own, cnt) {
      if (!own) { own = {}; cnt = {}; for (const it of S.data.inventory) { own[it.s] = it.id + ':' + it.q; cnt[it.s] = (cnt[it.s] || 0) + 1; } }
      if (S.stackable(id)) for (let i = 0; i < S.data.invMax; i++) if (own[i] === id + ':' + q && cnt[i] < S.STACK) return i;
      for (let i = 0; i < S.data.invMax; i++) if (!own[i]) return i;
      return -1;
    },
    // 칸 목록: [{ s, id, q, n, idx:[가방 목록 번호] } | null] × invMax
    invSlots() {
      S.normInv();
      const out = Array(S.data.invMax).fill(null);
      S.data.inventory.forEach((it, i) => { const o = out[it.s] || (out[it.s] = { s: it.s, id: it.id, q: it.q, n: 0, idx: [] }); o.n++; o.idx.push(i); });
      return out;
    },
    usedSlots() { return S.invSlots().filter(Boolean).length; },
    invFull() { return S.slotFor('__new', 0) < 0; },                 // 빈 칸이 하나도 없음
    canAdd(id, q = 2) { return S.slotFor(id, q) >= 0; },
    addItem(id, q = 2) {
      S.normInv();
      const s = S.slotFor(id, q);
      if (s < 0) { BB.Bus.emit('toast', '가방이 가득 찼습니다.'); return false; }
      S.data.inventory.push({ id, q, s }); BB.Bus.emit('inv'); BB.Bus.emit('sfx', 'pickup'); return true;
    },
    removeAt(i) { const it = S.data.inventory.splice(i, 1)[0]; BB.Bus.emit('inv'); return it && { id: it.id, q: it.q }; },
    findItem(id) { return S.data.inventory.findIndex((it) => it.id === id); },
    // 같은 물건(종류+품질)마다 대표 하나만: 메뉴에 "버섯 손질"이 다섯 번 뜨지 않게
    uniqueItems() { const seen = new Set(), out = []; S.data.inventory.forEach((it, i) => { const k = it.id + ':' + it.q; if (!seen.has(k)) { seen.add(k); out.push({ it, i, n: S.data.inventory.filter((x) => x.id === it.id && x.q === it.q).length }); } }); return out; },
    // 칸 옮기기: 빈 칸이면 이동, 같은 물건이면 합치기(넘치는 것은 그대로), 다르면 서로 바꾸기
    moveSlot(from, to) {
      if (from === to) return;
      const sl = S.invSlots(), A = sl[from], B = sl[to]; if (!A) return;
      const inv = S.data.inventory;
      if (B && B.id === A.id && B.q === A.q && S.stackable(A.id)) { let room = S.STACK - B.n; for (const i of A.idx) if (room-- > 0) inv[i].s = to; }
      else { for (const i of A.idx) inv[i].s = to; if (B) for (const i of B.idx) inv[i].s = from; }
      BB.Bus.emit('inv');
    },
    // 나누기: 절반을 빈 칸으로
    splitSlot(s) {
      const A = S.invSlots()[s]; if (!A || A.n < 2) return false;
      const t = S.slotFor('__new', 0); if (t < 0) { BB.Bus.emit('toast', '나눌 빈 칸이 없습니다.'); return false; }
      A.idx.slice(0, Math.floor(A.n / 2)).forEach((i) => (S.data.inventory[i].s = t)); BB.Bus.emit('inv'); return t;
    },
    // 칸에서 n개 버리기
    dropFromSlot(s, n = 1) {
      const A = S.invSlots()[s]; if (!A) return;
      const kill = new Set(A.idx.slice(0, n)); S.data.inventory = S.data.inventory.filter((_, i) => !kill.has(i)); BB.Bus.emit('inv');
    },
    sortInv(key) {
      const I = BB.Items, ord = { raw: 0, prep: 1, dish: 2, plate: 3, trash: 4 }, sl = S.invSlots().filter(Boolean);
      sl.sort((x, y) => key === 'name' ? I[x.id].name.localeCompare(I[y.id].name, 'ko') : key === 'q' ? y.q - x.q : (ord[I[x.id].kind] - ord[I[y.id].kind]) || I[x.id].name.localeCompare(I[y.id].name, 'ko'));
      sl.forEach((o, k) => o.idx.forEach((i) => (S.data.inventory[i].s = k))); BB.Bus.emit('inv');
    },
    carrying() { return S.data.inventory.some((it) => BB.Items[it.id].kind === 'dish' || it.id === 'dirty_plate'); },

    // ── 자금 · 장부 ──
    addMoney(amt, why, cat) {
      const d = S.data;
      d.money += amt;
      if (amt > 0) d.stats.earned += amt; else d.stats.spent -= amt;
      const book = amt > 0 ? d.ledger.today.income : d.ledger.today.expense;
      const c = cat || why; book[c] = (book[c] || 0) + Math.abs(amt);
      S.logTx({ m: Math.floor(d.minute), why, cat: c, amt });
      d.log.push({ day: d.day, amt, why });
      if (d.log.length > 200) d.log.shift();
      BB.Bus.emit('money', amt);
    },
    // 장부 거래 기록 (오늘): 시각(분) · 내용 · 분류 · 금액(+수입/−지출) · w=개인 지갑
    logTx(x) { const t = S.data.ledger.today; (t.tx = t.tx || []).push(x); if (t.tx.length > 300) t.tx.shift(); },
    // 개인 지갑 (집 가구·치료비·개인 지출)
    addWallet(amt, why) {
      const d = S.data; d.wallet += amt;
      S.logTx({ m: Math.floor(d.minute), why, cat: '개인 지갑', amt, w: 1 });
      d.log.push({ day: d.day, amt, why, wallet: true }); if (d.log.length > 200) d.log.shift();
      BB.Bus.emit('money', amt);
    },
    // 가게 ↔ 지갑 이체 (가게 장부에는 '개인 인출/입금'으로 기록)
    transfer(amt) {
      const d = S.data;
      if (amt > 0 ? d.money < amt : d.wallet < -amt) return false;
      S.addMoney(-amt, amt > 0 ? '개인 인출' : '개인 입금', amt > 0 ? '개인 인출' : '개인 입금');
      if (amt > 0) d.stats.spent -= amt; else d.stats.earned += amt;   // 이체는 손익 통계에서 제외
      d.wallet += amt; BB.Bus.emit('money', 0);
      return true;
    },
    addRep(v) { S.data.reputation = Math.max(0, Math.min(100, S.data.reputation + v)); BB.Bus.emit('rep', v); },
    addFatigue(v) { S.data.fatigue = Math.max(0, Math.min(100, S.data.fatigue + v)); BB.Bus.emit('fatigue'); },
  });
  S.loadSettings();
})();

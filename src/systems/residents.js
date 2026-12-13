// 주민 시스템: 일정(BB.Residents)대로 지금 있어야 할 곳을 계산하고, 플레이어가 있는 맵의 주민만 화면에 만든다
// - 일정이 같은 맵 안에서 바뀌면 걸어서 옮긴다
// - 다른 맵으로 가면 그쪽 출입구까지 걸어간 뒤 사라지고, 들어오는 주민은 출입구에서 나타나 걸어간다 (출입구 ID 로 연결)
// - 맵에 없는 동안은 위치를 계산만 한다. 저장하는 것은 관계(만남·대화 횟수·호감도)뿐: S.data.npcs[주민 ID]
(function () {
  const S = BB.State;
  // 맵 M 에서 다른 곳(맵 또는 'town')으로 이어지는 출입구 ID. 'town' = 골목 아래 마을 길
  const EXIT = {
    alley: (to) => (to === 'backalley' ? 'alley_west' : to === 'restaurant' ? 'alley_rest' : 'alley_town'),
    backalley: () => 'back_east',
  };
  const HOME = [{ at: 0, map: 'town', act: '궂은 날씨라 집에 있음' }];
  const VISIT = { at: 0, map: 'restaurant', act: '식당에서 식사' };
  const R = (BB.ResidentSys = {
    // ── 식당 단골 방문 ──
    // 오늘 올지: 06:00 기준 날짜마다 한 번 정한다 (기본 40% + 호감 1당 0.5%)
    today(id) {
      const n = R.rel(id), dk = BB.Time.dayKey();
      if (n.visitKey !== dk) { n.visitKey = dk; n.visitDone = false; n.willVisit = Math.random() < 0.4 + Math.min(100, n.affinity) * 0.005; }
      return n;
    },
    // 지금 식당에 들어올 주민 (영업 중 · 방문 시간대 · 오늘 올 차례 · 아직 안 옴 · 지금 식당에 없음)
    dueVisitors() {
      return Object.keys(BB.Residents).filter((id) => {
        const v = BB.Residents[id].visit; if (!v) return false;
        const n = R.today(id);
        return n.willVisit && !n.visitDone && !BB.Weather.def().home && !n.visiting && BB.Time.within([v.from, v.to]);
      });
    },
    regular(id) { return (R.rel(id).visits || 0) >= 5; },
    // 손님으로 온 주민의 식사가 끝났을 때 (ok: 계산까지 마침 / false: 화나서 떠남)
    visitEnd(id, ok, order, q) {
      const n = R.rel(id), def = BB.Residents[id];
      n.visiting = false; n.visitDone = true;
      if (!ok) { n.affinity = Math.max(0, n.affinity - 5); BB.Bus.emit('toast', `${def.name}이(가) 기다리다 화가 나서 돌아갔습니다. (호감 -5)`); return; }
      n.visits = (n.visits || 0) + 1; n.met = true;
      const fav = order === def.visit.fav && q >= 2, gain = fav ? 5 : 3;
      n.affinity = Math.min(100, n.affinity + gain);
      BB.Bus.emit('toast', `${def.name}이(가) 만족해했습니다. (호감 +${gain}${fav ? ' · 좋아하는 요리' : ''}${n.visits === 5 ? ' · 이제 단골입니다!' : ''})`);
    },
    rel(id) { const n = S.data.npcs; return n[id] || (n[id] = { met: false, talks: 0, affinity: 0 }); },
    // 폭우: 집에 있음 · 비·눈: 궂은 날 일정 · 그 밖: 평소 일정
    schedule(def) { const w = BB.Weather.def(); return w.home ? HOME : (w.wet && def.rain) || def.schedule; },
    // 지금 시각의 일정 항목 (마지막으로 시작한 것, 자정을 넘기면 앞에서부터). 식당에 와 있는 동안은 식당
    entry(def, m = S.data.minute) {
      const id = Object.keys(BB.Residents).find((k) => BB.Residents[k] === def);
      if (id && R.rel(id).visiting) return VISIT;
      const sc = R.schedule(def); let cur = sc[sc.length - 1];
      for (const e of sc) if (e.at <= m) cur = e;
      return cur;
    },
    // 지금 이 주민이 있는 곳 (화면 밖 계산용)
    where(id) { const e = R.entry(BB.Residents[id]); return { map: e.map, act: e.act }; },
  });

  BB.ResidentCrowd = class {
    constructor(scene) {
      this.scene = scene; this.mapId = scene.mapId; this.list = {};
      if (!EXIT[this.mapId]) return;                 // 실내 맵에는 아직 주민이 오지 않는다
      for (const id in BB.Residents) {
        const e = R.entry(BB.Residents[id]);
        if (e.map === this.mapId) this.spawn(id, e, false);
        else this.list[id] = { id, entry: e, w: null };
      }
    }
    doorCell(toward) {
      const fn = EXIT[this.mapId]; if (!fn) return null;
      return BB.MapLinks.arrival(this.mapId, fn(toward), (x, y) => this.scene.grid.get(x, y) !== 0);
    }
    // 목표 칸이 막혀 있으면 가장 가까운 빈 칸
    free(x, y) { return this.scene.grid.get(x, y) === 0 ? { x, y } : this.scene.nearestFree(x, y); }
    spawn(id, e, fromDoor) {
      const def = BB.Residents[id], sc = this.scene;
      const key = sc.textures.exists(def.sprite) ? def.sprite : 'cust7';   // 그림이 없으면 임시 손님 그림
      const goal = this.free(e.x, e.y);
      const start = fromDoor ? this.doorCell(this.prevMap(id)) : null;
      const at = start ? { x: start.x - 0.5, y: start.y - 0.5 } : goal;
      const w = new BB.Walker(sc, key, at.x + 0.5, at.y + 0.5);
      w.speed = id === 'osric' ? 1.1 : 1.6;
      const r = (this.list[id] = { id, entry: e, w, talking: false, leaving: false });
      if (start && goal) this.walk(r, goal, () => { w.dir = e.face || 'down'; });
      else w.dir = e.face || 'down';
      sc.interactables.push({ npc: true, resident: id, r: 1.5, spr: w.spr,
        get cx() { return w.u; }, get cy() { return w.v; }, get x() { return Math.floor(w.u); }, get y() { return Math.floor(w.v); },
        label: () => (r.w && !r.leaving ? `${def.name}|대화하기` : null), use: () => this.talk(r) });
    }
    // 바로 전 일정의 맵 (들어올 출입구를 고르는 데 씀)
    prevMap(id) {
      const sc = R.schedule(BB.Residents[id]), e = R.entry(BB.Residents[id]), i = sc.indexOf(e);
      return sc[(i - 1 + sc.length) % sc.length].map;
    }
    walk(r, goal, cb) {
      const w = r.w, g = this.scene.grid, p = g.path(Math.floor(w.u), Math.floor(w.v), goal.x, goal.y);
      if (!p) { w.u = goal.x + 0.5; w.v = goal.y + 0.5; w.sync(); cb && cb(false); return; }   // 길이 막히면 그 자리로 옮김
      w.walkTo(p.length ? p : [{ x: goal.x, y: goal.y }], cb);
    }
    leave(r, toward) {
      const cell = this.doorCell(toward); r.leaving = true;
      const gone = () => { r.w.destroy(); r.w = null; r.leaving = false; this.scene.interactables = this.scene.interactables.filter((it) => it.resident !== r.id); };
      if (!cell) return gone();
      this.walk(r, { x: Math.floor(cell.x), y: Math.floor(cell.y) }, gone);
    }
    talk(r) {
      const def = BB.Residents[r.id], n = R.rel(r.id), d = S.data, t = def.talk, ph = BB.Time.phase();
      const rain = BB.Weather.wet();
      let lines;
      if (!n.met) lines = t.first;
      else if (rain && t.rain && n.talks % 2 === 0) lines = [t.rain[n.talks / 2 % t.rain.length]];
      else if (n.affinity >= 30 && t.close && n.talks % 3 === 0) lines = [t.close[n.talks / 3 % t.close.length]];
      else if (n.visits && t.visit && n.talks % 3 === 1) lines = [t.visit[(n.talks - 1) / 3 % t.visit.length]];
      else if (!n.visits && t.hint && n.talks % 3 === 1) lines = [t.hint];
      else { const pl = t.phase[ph] || t.phase['낮']; lines = [pl[n.talks % pl.length]]; }
      const first = n.lastDay !== d.day;
      n.met = true; n.talks++; if (first) { n.affinity = Math.min(100, n.affinity + 2); n.lastDay = d.day; }   // 하루 첫 대화만 호감 +2
      d.stats.residentTalks = (d.stats.residentTalks || 0) + 1; BB.Bus.emit('stats');
      const w = r.w, path = w.path, cb = w.onArrive; w.path = []; r.talking = true;   // 대화하는 동안 멈추고 플레이어를 봄
      w.faceTo(this.scene.player.u, this.scene.player.v);
      BB.Audio && BB.Audio.sfx('npc');
      BB.UI.say({ name: def.name, role: `${def.role}${R.regular(r.id) ? ' · 단골' : ''} · 호감 ${n.affinity}`, portrait: def.sprite, lines,
        then: () => { r.talking = false; if (r.w) { r.w.path = path; r.w.onArrive = cb; } } });
    }
    update(dt) {
      for (const id in this.list) {
        const r = this.list[id], e = R.entry(BB.Residents[id]);
        if (e !== r.entry && !r.talking) {
          r.entry = e;
          if (r.w) {
            if (e.map === this.mapId) { const g = this.free(e.x, e.y); if (g) this.walk(r, g, () => { if (r.w) r.w.dir = e.face || 'down'; }); }
            else this.leave(r, e.map);
          } else if (e.map === this.mapId) this.spawn(id, e, true);
        }
        if (r.w) r.w.step(r.talking ? 0 : dt);
      }
    }
  };
})();

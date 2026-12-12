// 직원 시스템
// BB.StaffSys: 모집(주마다 지원자 3명) · 고용 · 해고 · 근무 기록 · 피로 · 숙련 · 급여(매일 06:00 일급, 주 단위 주휴수당)
//              식당 밖에 있는 동안의 일(설거지·요리)도 간단히 계산한다
// BB.StaffCrew: 식당 장면 안에서 직원이 후문으로 출퇴근하고 서빙·설거지·요리를 실제로 걸어 다니며 한다
// 저장: S.data.staff [{id,name,sprite,stats,hourly,role,shift,days,fatigue,xp,log{날짜키:근무분},paid{},weekKey,owed,morale}] · S.data.staffPool
(function () {
  const S = BB.State, D = BB.StaffDefs;
  const T = () => BB.Time;
  const iname = (id) => BB.Items[id].name;
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const keyDate = (k) => new Date(k + 'T00:00:00Z');
  const weekday = (k) => keyDate(k).getUTCDay();                       // 0 일 ~ 6 토
  const weekOf = (k) => { const d = keyDate(k); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };   // 그 주 월요일
  const rawOf = (ing) => Object.keys(BB.Items).find((k) => BB.Items[k].prep === ing) || ing;

  const Sys = (BB.StaffSys = {
    weekday, weekOf,
    list() { return (S.data.staff || []).filter((s) => s && s.stats); },
    get(id) { return Sys.list().find((s) => s.id === id); },
    max() { return D.max; },

    // ── 모집 ──
    pool() {
      const d = S.data, wk = weekOf(T().dayKey());
      if (!d.staffPool || d.staffPool.week !== wk) d.staffPool = { week: wk, list: [0, 1, 2].map(() => Sys.candidate()) };
      return d.staffPool.list;
    },
    candidate() {
      const used = new Set([...Sys.list(), ...((S.data.staffPool && S.data.staffPool.list) || [])].map((s) => s.name));
      const free = D.names.filter((n) => !used.has(n)), name = free.length ? free[rnd(0, free.length - 1)] : D.names[rnd(0, D.names.length - 1)];
      const stats = { cook: rnd(1, 3), serve: rnd(1, 3), clean: rnd(1, 3), stamina: rnd(1, 4) };
      const strong = ['cook', 'serve', 'clean'][rnd(0, 2)]; stats[strong] = rnd(3, 5);   // 잘하는 일 하나
      const sp = BB.STAFF_SPRITES || ['staff_navy'];
      return { id: 'st' + Date.now().toString(36) + rnd(100, 999), name, sprite: sp[rnd(0, sp.length - 1)], stats, hourly: D.hourly(stats) };
    },
    bestRole(stats) { return ['serve', 'wash', 'cook'].sort((a, b) => stats[D.roles[b].stat] - stats[D.roles[a].stat])[0]; },
    hire(cid) {
      const d = S.data, pool = Sys.pool(), i = pool.findIndex((c) => c.id === cid);
      if (i < 0 || Sys.list().length >= Sys.max()) return false;
      const c = pool.splice(i, 1)[0];
      d.staff = Sys.list();
      d.staff.push({ ...c, role: Sys.bestRole(c.stats), shift: 'eve', days: [1, 2, 3, 4, 5], hiredDay: d.day, fatigue: 0,
        xp: { cook: 0, serve: 0, clean: 0 }, log: {}, paid: {}, weekKey: weekOf(T().dayKey()), owed: 0, morale: 80 });
      BB.Bus.emit('toast', `${c.name}을(를) 고용했습니다. 시급 ${c.hourly}냥 · 근무 일정은 직원 관리에서 바꿀 수 있습니다.`);
      BB.Bus.emit('sfx', 'quest'); BB.Bus.emit('staff'); S.autosave('직원 고용');
      return true;
    },
    // 해고: 아직 받지 못한 근무분(오늘 포함)을 정산하고 내보낸다
    fire(id) {
      const s = Sys.get(id); if (!s) return;
      Sys.payDays(s, true);
      S.data.staff = Sys.list().filter((x) => x !== s);
      BB.Bus.emit('toast', `${s.name}을(를) 내보냈습니다.`); BB.Bus.emit('staff'); S.autosave('직원 해고');
    },

    // ── 근무 ──
    shiftOk(s, m = S.data.minute) { return T().within(D.shifts[s.shift].range, m); },
    // 지금 근무 시간인지 (날짜 키는 06:00 기준이라 심야조 새벽 근무도 전날 요일로 본다)
    scheduled(s, m = S.data.minute) { return Sys.shiftOk(s, m) && s.days.includes(weekday(T().dayKey())); },
    speed(s) { return Math.max(0.5, 1 - s.fatigue / 250); },
    weekHours(s, wk = weekOf(T().dayKey())) { return Object.entries(s.log).filter(([k]) => weekOf(k) === wk).reduce((a, [, m]) => a + m, 0) / 60; },
    planHours(s) { return s.days.length * 6; },
    // 게임이 돌아가는 동안 실제 초 단위로 (world 장면 update 에서). inRest: 플레이어가 식당 안에 있음
    tick(dt, inRest) {
      const dk = T().dayKey();
      for (const s of Sys.list()) {
        if (Sys.scheduled(s)) {
          s.log[dk] = (s.log[dk] || 0) + dt / 60;                                    // 근무 분 (쉬는 시간 포함, 유급)
          if (s.fatigue >= 100) s.resting = true;
          if (s.resting) { s.fatigue = Math.max(0, s.fatigue - dt * 100 / 1800); if (s.fatigue <= 60) s.resting = false; }
          else s.fatigue = Math.min(100, s.fatigue + dt * (95 - s.stats.stamina * 8) / (6 * 3600));   // 6시간 근무에 약 55~87
          if (!inRest && !s.resting) Sys.offscreen(s, dt);
        } else { s.resting = false; s.fatigue = Math.max(0, s.fatigue - dt * 100 / (8 * 3600)); }   // 퇴근하면 8시간에 걸쳐 회복
      }
    },
    // 플레이어가 식당 밖에 있을 때: 설거지·요리만 시간에 따라 처리 (손님은 식당 안에서만 온다)
    offscreen(s, dt) {
      s.simT = (s.simT || 0) + dt * Sys.speed(s);
      const k = S.data.kitchen;
      if (s.role === 'wash' && k.dirty.length && s.simT >= 40 / (0.6 + 0.15 * s.stats.clean)) { s.simT = 0; k.dirty.shift(); k.plates++; Sys.gainXp(s, 'clean'); }
      if (s.role === 'cook' && s.simT >= 60 / (0.6 + 0.15 * s.stats.cook)) {
        s.simT = 0; const rid = Sys.pickRecipe([]);
        if (rid && Sys.canPlace()) { Sys.consume(rid); k.buffet.push({ id: rid, q: Sys.quality(s) }); Sys.gainXp(s, 'cook'); }
      }
    },
    gainXp(s, stat) {
      s.xp[stat] = (s.xp[stat] || 0) + 1;
      if (s.xp[stat] >= D.xpPerLevel && s.stats[stat] < 10) { s.xp[stat] = 0; s.stats[stat]++; BB.Bus.emit('toast', `${s.name}의 ${D.stats[stat]} 실력이 늘었습니다! (${s.stats[stat]})`); }
    },

    // ── 요리 담당이 쓰는 함수 ──
    canPlace() { const k = S.data.kitchen; return k.plates > 0 && k.buffet.length < 3 + S.data.upgrades.buffet * 2; },
    makeable(rid) {
      const need = {};
      for (const ing of BB.Recipes[rid].ing) { const r = rawOf(ing); need[r] = (need[r] || 0) + 1; }
      return Object.entries(need).every(([r, n]) => ((S.data.storage[BB.Items[r].store] || {})[r] || 0) >= n);
    },
    // 손님이 기다리는 요리 중 뷔페에 없는 것 → 없으면 만들 수 있는 아무 요리
    pickRecipe(orders) {
      const b = S.data.kitchen.buffet.map((it) => it.id);
      const want = orders.filter((o) => !b.includes(o) && Sys.makeable(o));
      if (want.length) return want[0];
      const ok = Object.keys(BB.Recipes).filter(Sys.makeable);
      return ok.length ? ok[rnd(0, ok.length - 1)] : null;
    },
    consume(rid) {
      for (const ing of BB.Recipes[rid].ing) { const r = rawOf(ing), st = S.data.storage[BB.Items[r].store]; st[r]--; if (st[r] <= 0) delete st[r]; }
      S.data.kitchen.plates--;
    },
    quality(s) { const x = Math.random(), c = s.stats.cook; return x < 0.05 + c * 0.05 ? 3 : x < 0.35 + c * 0.06 ? 2 : 1; },

    // ── 급여 ──
    // 지난 날짜의 근무분을 일급으로 지급 (all: 오늘 것까지 — 해고할 때)
    payDays(s, all) {
      const today = T().dayKey();
      for (const [k, m] of Object.entries(s.log).sort()) {
        if (s.paid[k] || (!all && k >= today) || m < 1) continue;
        const h = Math.round(m / 6) / 10, amt = Math.round(m / 60 * s.hourly);
        s.paid[k] = true;
        if (amt > 0) Sys.pay(s, amt, `${s.name} 일급 (${k.slice(5)} · ${h}시간)`);
      }
    },
    // 주가 바뀌었으면 지난주 주휴수당
    payWeek(s) {
      const wk = weekOf(T().dayKey());
      if (s.weekKey === wk) return;
      const h = Sys.weekHours(s, s.weekKey), amt = D.weeklyAllowance(h, s.hourly);
      if (amt > 0) Sys.pay(s, amt, `${s.name} 주휴수당 (주 ${Math.round(h * 10) / 10}시간)`);
      s.weekKey = wk;
    },
    pay(s, amt, why) {
      const d = S.data, want = amt + (s.owed || 0);
      const give = Math.max(0, Math.min(want, d.money));
      if (give > 0) S.addMoney(-give, why + (s.owed ? ` · 밀린 급여 포함` : ''), '직원 급여');
      s.owed = want - give;
    },
    // 급여일 한 번에 한 번만: 밀리면 사기 -20, 다 받으면 +3. 사기가 0 이 되면 그만둔다
    mood(s, paidAny) {
      if (s.owed > 0) { s.morale -= 20; BB.Bus.emit('toast', `가게 자금이 모자라 ${s.name}의 급여 ${s.owed}냥이 밀렸습니다. (사기 ${Math.max(0, s.morale)})`); }
      else if (paidAny) s.morale = Math.min(100, s.morale + 3);
    },
    payday() {
      for (const s of Sys.list()) {
        const m0 = S.data.money, o0 = s.owed || 0;
        Sys.payDays(s, false); Sys.payWeek(s);
        Sys.mood(s, S.data.money !== m0 || (s.owed || 0) !== o0);
        for (const k of Object.keys(s.log)) if (keyDate(k) < new Date(Date.now() - 21 * 864e5)) { delete s.log[k]; delete s.paid[k]; }
        if (s.morale <= 0) { S.data.staff = Sys.list().filter((x) => x !== s); BB.Bus.emit('toast', `급여가 계속 밀려 ${s.name}이(가) 그만두었습니다.`); BB.Bus.emit('staff'); }
      }
    },
  });
  BB.Bus.on('newday', () => Sys.payday());

  // ── 식당 안의 직원 ──
  BB.StaffCrew = class {
    constructor(scene) {
      this.scene = scene; this.list = {}; this.claims = new Set(); this.on = !!scene.map.restaurant && !!BB.MapLinks.door(scene.mapId, 'rest_back');
      this.first = true;
    }
    g() { return this.scene.grid; }
    // 물건 옆 빈 칸 (주방 쪽 우선)
    adj(x, y, staffSide) {
      const g = this.g(), c = [[x + 1, y], [x, y + 1], [x - 1, y], [x, y - 1]].filter(([a, b]) => g.get(a, b) === 0);
      const st = c.filter(([a, b]) => g.staffOnly[b * g.w + a]);
      const p = (staffSide && st.length ? st : c)[0];
      return p ? { x: p[0], y: p[1] } : this.scene.nearestFree(x, y);
    }
    obj(id) { const o = this.scene.kitchen.objs[id]; return o && o.o; }
    doorCell() { const a = BB.MapLinks.arrival(this.scene.mapId, 'rest_back', (x, y) => this.g().get(x, y) !== 0); return a ? { x: Math.floor(a.x), y: Math.floor(a.y) } : null; }
    buffetCell() { const t = (this.scene.buffetTiles || [])[0]; return t ? this.adj(t.x, t.y, true) : null; }
    idleCell(r) {
      const seats = (this.scene.map.objects || []).filter((o) => o.staff);
      const o = seats[Object.keys(this.list).indexOf(r.s.id) % Math.max(1, seats.length)];
      return o ? this.adj(o.x, o.y, true) : this.doorCell();
    }
    near(cx, cy) { return Object.values(this.list).some((r) => r.w && Math.hypot(r.w.u - cx, r.w.v - cy) < 1.5); }
    spawn(s) {
      const sc = this.scene, start = (this.first && this.idleCell({ s })) || this.doorCell(); if (!start) return;
      const key = sc.textures.exists(s.sprite) ? s.sprite : 'cust7';
      const w = new BB.Walker(sc, key, start.x + 0.5, start.y + 0.5);
      const r = (this.list[s.id] = { s, w, task: null, acting: 0, leaving: false, wait: 0 });
      sc.interactables.push({ npc: true, staffId: s.id, r: 1.5, spr: w.spr, get cx() { return w.u; }, get cy() { return w.v; }, get x() { return Math.floor(w.u); }, get y() { return Math.floor(w.v); },
        label: () => (r.w ? `${s.name} · ${D.roles[s.role].name} 담당|직원 정보` : null), use: () => BB.Win.open(BB.Views.staff(s.id)) });
      if (!this.first) BB.Bus.emit('toast', `${s.name} 출근 (${D.shifts[s.shift].name})`);
    }
    remove(r) {
      this.drop(r); r.w.destroy(); delete this.list[r.s.id];
      this.scene.interactables = this.scene.interactables.filter((it) => it.staffId !== r.s.id);
    }
    // 하던 일을 놓는다: 들고 있던 요리는 뷔페로, 잡아 둔 접시·손님은 풀어 준다
    drop(r) {
      const t = r.task; r.task = null; r.acting = 0; if (r.w) r.w.carry = false;
      if (!t) return;
      if (t.claim) this.claims.delete(t.claim);
      if (t.cust && t.cust.staffTarget === r) t.cust.staffTarget = null;
      if (t.item) { S.data.kitchen.buffet.push(t.item); this.scene.kitchen.refreshVisuals(); }
      if (t.plate) S.data.kitchen.plates++;              // 접시를 들고 가다 그만두면 씻은 걸로 친다
      if (t.rid && !t.item && !t.placed) { S.data.kitchen.buffet.push({ id: t.rid, q: 1 }); this.scene.kitchen.refreshVisuals(); }   // 조리 중 퇴근: 서둘러 마무리 (보통)
    }
    go(r, cell, cb) {
      if (!cell) return cb(false);
      const p = this.g().path(Math.floor(r.w.u), Math.floor(r.w.v), cell.x, cell.y);
      if (!p) return cb(false);
      if (!p.length) return cb(true);
      r.w.walkTo(p, cb);
    }
    act(r, anim, sec, cb) { r.w.play(anim); r.acting = sec; r.actCb = cb; }
    update(dt) {
      if (!this.on) return;
      for (const s of Sys.list()) {
        const r = this.list[s.id], on = Sys.scheduled(s);
        if (on && !r) this.spawn(s);
        else if (!on && r && !r.leaving) {
          this.drop(r); r.leaving = true; r.w.carry = false;
          BB.Bus.emit('toast', `${s.name} 퇴근`);
          this.go(r, this.doorCell(), () => this.remove(r));
        }
      }
      for (const id in this.list) if (!Sys.get(id)) this.remove(this.list[id]);   // 해고됨
      this.first = false;
      for (const id in this.list) {
        const r = this.list[id], sp = Sys.speed(r.s);
        if (r.acting > 0) { r.w.sync(); if ((r.acting -= dt * sp) <= 0) { r.acting = 0; const cb = r.actCb; r.actCb = null; cb && cb(); } continue; }
        r.w.speed = 1.8 * sp; r.w.step(dt);
        if (r.leaving || r.task || r.w.path.length) continue;
        if ((r.wait -= dt) > 0) continue;
        r.wait = 1;
        if (r.s.resting) { this.toIdle(r); continue; }
        ({ serve: () => this.serve(r), wash: () => this.wash(r), cook: () => this.cook(r) })[r.s.role]() || this.toIdle(r);
      }
    }
    toIdle(r) { const c = this.idleCell(r); if (c && (Math.floor(r.w.u) !== c.x || Math.floor(r.w.v) !== c.y)) this.go(r, c, () => {}); }

    // 서빙: 기다리는 손님의 주문이 뷔페에 있으면 집어서 자리로 가져다준다
    serve(r) {
      const cs = this.scene.customers; if (!cs) return false;
      const b = S.data.kitchen.buffet;
      const c = cs.waiting().find((x) => !x.staffTarget && b.some((it) => it.id === x.order)); if (!c) return false;
      c.staffTarget = r; const t = (r.task = { cust: c });
      this.go(r, this.buffetCell(), (ok) => {
        if (r.task !== t) return;
        const it = ok && c.state === 'wait' ? this.scene.kitchen.takeFromBuffet(c.order) : null;
        if (!it) return this.drop(r);
        t.item = it;
        this.act(r, 'interact', 0.4, () => {
          if (r.task !== t) return;
          r.w.carry = true;
          this.go(r, this.adj(c.seat.x, c.seat.y), () => {
            if (r.task !== t) return;
            r.w.carry = false;
            if (c.state !== 'wait' || c.dead) return this.drop(r);     // 그새 떠났으면 뷔페로 돌려 놓음
            c.q = t.item.q; t.item = null; c.staffTarget = null; c.startEating();
            r.w.faceTo(c.w.u, c.w.v); BB.Bus.emit('sfx', 'pay');
            Sys.gainXp(r.s, 'serve'); r.task = null;
          });
        });
      });
      return true;
    }
    // 설거지: 테이블의 빈 접시 → 싱크대
    wash(r) {
      const key = S.data.kitchen.dirty.find((k) => !this.claims.has(k)), sink = this.obj('sink'); if (!key || !sink) return false;
      const [tx, ty] = key.split(',').map(Number), t = (r.task = { claim: key }); this.claims.add(key);
      this.go(r, this.adj(tx, ty), (ok) => {
        if (r.task !== t) return;
        const d = S.data.kitchen.dirty, i = d.indexOf(key);
        if (!ok || i < 0) return this.drop(r);                      // 주인공이 먼저 치웠음
        d.splice(i, 1); this.claims.delete(key); t.claim = null; t.plate = true; this.scene.kitchen.refreshVisuals();
        r.w.carry = true;
        this.go(r, this.adj(sink.x, sink.y, true), () => {
          if (r.task !== t) return;
          r.w.carry = false; r.w.faceTo(sink.x + 0.5, sink.y + 0.5); BB.Bus.emit('sfx', 'wash');
          this.act(r, 'interact', 2.5 / (0.6 + 0.15 * r.s.stats.clean), () => {
            if (r.task !== t) return;
            t.plate = false; S.data.kitchen.plates++; Sys.gainXp(r.s, 'clean'); r.task = null;
          });
        });
      });
      return true;
    }
    // 요리: 창고 재료로 조리 → 뷔페에 올림
    cook(r) {
      if (!Sys.canPlace()) return false;
      const orders = this.scene.customers ? this.scene.customers.waiting().map((c) => c.order) : [];
      const rid = Sys.pickRecipe(orders); if (!rid) return false;
      const st = this.obj(BB.Recipes[rid].tool === 'oven' ? 'oven' : 'stove'); if (!st) return false;
      Sys.consume(rid);
      const t = (r.task = { rid });
      this.go(r, this.adj(st.x, st.y, true), () => {
        if (r.task !== t) return;
        r.w.faceTo(st.x + 0.5, st.y + 0.5);
        const sec = this.scene.kitchen.cookTime(rid) * (1.6 - 0.08 * r.s.stats.cook);
        this.act(r, 'cook', sec, () => {
          if (r.task !== t) return;
          t.item = { id: rid, q: Sys.quality(r.s) }; r.w.carry = true;
          this.go(r, this.buffetCell(), () => {
            if (r.task !== t) return;
            r.w.carry = false; S.data.kitchen.buffet.push(t.item); t.item = null; t.placed = true; this.scene.kitchen.refreshVisuals();
            BB.Bus.emit('toast', `${r.s.name}이(가) ${iname(rid)}을(를) 뷔페에 올렸습니다.`);
            Sys.gainXp(r.s, 'cook'); r.task = null;
          });
        });
      });
      return true;
    }
  };
})();

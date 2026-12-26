// 손님 시스템: 입장 → 자리 → 주문 → (뷔페에서 직접 가져오기 | 테이블 서빙) → 식사 → 빈 접시 남김 → 계산대 결제 → 퇴장
// 손님은 주방(직원 전용 구역)과 주방 문을 절대 지나가지 않는다.
(function () {
  const S = BB.State;
  const iname = (id) => BB.Items[id].name;

  class Customer {
    // resident: 손님으로 온 주민 ID (그림·좋아하는 요리·호감도는 BB.Residents / BB.ResidentSys)
    constructor(sys, seat, look, resident) {
      this.sys = sys; this.scene = sys.scene; this.seat = seat; seat.occupant = this; this.resident = resident || null;
      const rdef = resident && BB.Residents[resident];
      this.gender = rdef ? rdef.visit.gender : BB.customerGender(look);
      const sp = sys.spawn, key = rdef && this.scene.textures.exists(rdef.sprite) ? rdef.sprite : 'cust' + look;
      this.w = new BB.Walker(this.scene, key, sp.x + 0.5, sp.y + 0.5);
      this.w.speed = 1.9 + Math.random() * 0.4;
      this.w.spr.setAlpha(0); this.scene.tweens.add({ targets: this.w.spr, alpha: 1, duration: 400 });
      this.state = 'in'; this.timer = 0; this.order = null; this.patience = 1; this.maxPat = 1; this.checkT = 0;
      this.bubble = this.scene.add.container(0, 0).setDepth(9100).setVisible(false);
      this.icon = this.scene.add.image(0, -15, 'icon_stew_mush');
      this.bar = this.scene.add.graphics();
      this.bubble.add([this.scene.add.image(0, 0, 'icon_bubble').setOrigin(0.5, 1), this.icon, this.bar]);
      if (!this.goTo(seat.x, seat.y, () => this.sit())) this.leave(false);
    }
    goTo(x, y, cb) {
      const path = this.scene.grid.path(Math.floor(this.w.u), Math.floor(this.w.v), x, y, { customer: true });
      if (!path) return false;
      this.w.walkTo(path, cb); if (!path.length) cb && cb(true);
      return true;
    }
    standUp() { this.w.sitting = false; this.w.lift = 0; this.w.depthBias = 0; }
    sit() {
      this.w.sitting = true; this.w.lift = this.seat.lift || 3; this.w.depthBias = 0.6;
      this.w.faceTo(this.seat.table.x + 0.5, this.seat.table.y + 0.5); this.w.sync();
      if (this.state === 'in') { this.state = 'think'; this.timer = 1.4; }
      else if (this.state === 'back') this.startEating();
    }
    update(dt) {
      this.w.step(dt);
      if (this.state === 'think' && (this.timer -= dt) <= 0) {
        const ids = Object.keys(BB.Recipes);
        const warm = ['soup_root', 'stew_mush'];   // 눈 오는 날엔 따뜻한 국물을 더 찾는다
        this.order = this.resident && Math.random() < 0.7 ? BB.Residents[this.resident].visit.fav
          : BB.Weather.def().warm && Math.random() < 0.45 ? warm[Math.floor(Math.random() * warm.length)] : ids[Math.floor(Math.random() * ids.length)];   // 주민은 70% 좋아하는 요리
        this.maxPat = this.patience = this.sys.patience();
        this.icon.setTexture('icon_' + this.order);
        this.state = 'wait'; this.bubble.setVisible(true);
        BB.Bus.emit('order', this); BB.Bus.emit('sfx', 'order');
      } else if (this.state === 'wait') {
        this.patience -= dt;
        // 주문한 요리가 뷔페에 있으면 직접 가지러 간다 (직원이 가져오는 중이면 기다림)
        if ((this.checkT -= dt) <= 0) { this.checkT = 1; if (!this.staffTarget && S.data.kitchen.buffet.some((it) => it.id === this.order)) this.fetch(); }
        if (this.state === 'wait' && this.patience <= 0) {
          BB.Bus.emit('toast', '기다리다 지친 손님이 떠났습니다. (평판 -3)');
          S.addRep(-3); S.data.stats.left++;
          this.leave(true);
        }
      } else if (this.state === 'eat') {
        if (this.wcAt > 0 && this.timer < this.wcAt) { this.wcAt = 0; this.goRestroom(); }
        else if ((this.timer -= dt) <= 0) this.finishMeal();
      }
      if (this.bubble.visible) {
        const p = this.w.screenPos();
        this.bubble.setPosition(Math.round(p.x), Math.round(p.y - 2));
        const f = Math.max(0, this.patience / this.maxPat);
        this.bar.clear().fillStyle(0x0b0d16, 1).fillRect(-10, -5, 20, 3)
          .fillStyle(f > 0.5 ? 0x7a9040 : f > 0.25 ? 0xe8b44a : 0xb5463a, 1).fillRect(-10, -5, Math.round(20 * f), 3);
      }
    }
    // 뷔페 진열대까지 걸어가서 요리를 집어 온다
    fetch() {
      const spot = this.sys.nearestBuffetSpot(this.w.u, this.w.v); if (!spot) return;
      this.state = 'fetch'; this.bubble.setVisible(false); this.standUp();
      const ok = this.goTo(spot.x, spot.y, () => {
        const tile = this.sys.buffetTileNear(spot); if (tile) this.w.faceTo(tile.x + 0.5, tile.y + 0.5);
        const it = this.scene.kitchen.takeFromBuffet(this.order);
        if (!it) { this.state = 'back'; this.goTo(this.seat.x, this.seat.y, () => { this.w.sitting = true; this.w.lift = this.seat.lift || 3; this.w.depthBias = 0.6; this.w.faceTo(this.seat.table.x + 0.5, this.seat.table.y + 0.5); this.w.sync(); this.state = 'wait'; this.bubble.setVisible(true); }); return; }
        this.q = it.q; this.w.play('interact');
        this.scene.time.delayedCall(450, () => {
          if (this.dead) return;
          this.w.carry = true; this.state = 'back';
          if (!this.goTo(this.seat.x, this.seat.y, () => { this.w.carry = false; this.sit(); })) { this.w.carry = false; this.startEating(); }
        });
      });
      if (!ok) { this.state = 'wait'; this.bubble.setVisible(true); }
    }
    who() { return this.resident ? BB.Residents[this.resident].name + (BB.ResidentSys.regular(this.resident) ? ' (단골)' : '') : '손님'; }
    label() { return `${this.who()} (${iname(this.order)} 주문)|서빙하기`; }
    serve() {
      const inv = S.data.inventory;
      let best = -1;
      inv.forEach((it, i) => { if (it.id === this.order && (best < 0 || it.q > inv[best].q)) best = i; });
      if (best < 0) return BB.Bus.emit('toast', `주문한 '${iname(this.order)}'이(가) 가방에 없습니다.`);
      this.q = S.removeAt(best).q;
      this.scene.player.act('interact', 0.35);
      this.startEating();
      BB.Bus.emit('toast', '서빙 완료!');
    }
    startEating() {
      this.state = 'eat'; this.timer = 6; this.bubble.setVisible(false);
      this.wcAt = this.scene.map.restrooms && Math.random() < 0.25 ? 2 + Math.random() * 2.5 : 0;
      // 접시는 앉은 사람 쪽 상판 가장자리에
      const t = this.seat.table, s = this.seat, du = t.x - s.x, dv = t.y - s.y, pu = t.x + 0.5 - du * 0.2, pv = t.y + 0.5 - dv * 0.2;
      const c = BB.Iso.toScreen(pu, pv), top = (this.scene.tableTop && this.scene.tableTop[t.x + ',' + t.y]) || 24;
      this.plate = this.scene.add.image(Math.round(c.x), Math.round(c.y - top), 'icon_' + this.order).setDepth(BB.Iso.depth(t.x + 0.5, t.y + 0.5) + 6);
    }
    // 식사 도중 가끔 화장실에 다녀온다 (접시는 그대로, 돌아와서 마저 먹음)
    // 자기 성별 화장실의 빈 자리(소변기 · 칸 앞)로 → 칸이면 잠시 사라짐 → 세면대에서 손 씻기 → 자리로
    goRestroom() {
      const k = this.gender, R = BB.Restroom, room = (this.scene.map.restrooms || {})[k];
      if (!room) return;
      if (!R.available(k)) {                       // 청소 필요 · 고장: 가지 못하고 불편해한다
        const now = this.scene.time.now;
        if (now - (this.sys.wcWarnT || -1e9) > 30000) { this.sys.wcWarnT = now; S.addRep(-1); BB.Bus.emit('toast', `${R.name(k)}을(를) 쓸 수 없어 손님이 불편해합니다. (평판 -1)`); }
        return;
      }
      const taken = this.sys.list.filter((c) => c !== this && c.wcSpot).map((c) => c.wcSpot);
      const free = room.spots.filter((s) => !taken.includes(s));
      if (!free.length) return;
      const spot = free[Math.floor(Math.random() * free.length)], sink = room.sinks[Math.floor(Math.random() * room.sinks.length)];
      this.wcSpot = spot; this.state = 'wc'; this.standUp();
      const fade = (a, cb) => { this.scene.tweens.add({ targets: this.w.spr, alpha: a, duration: 280 }); this.scene.tweens.add({ targets: this.w.shadow, alpha: a * 0.42, duration: 280, onComplete: cb }); };
      const done = () => {                          // 자리로 돌아가 마저 먹기
        this.wcSpot = null; R.use(k);
        if (this.dead || this.state !== 'wc') return;
        const sit = () => { if (this.dead || this.state !== 'wc') return; this.w.sitting = true; this.w.lift = this.seat.lift || 3; this.w.depthBias = 0.6; this.w.faceTo(this.seat.table.x + 0.5, this.seat.table.y + 0.5); this.w.sync(); this.state = 'eat'; };
        if (!this.goTo(this.seat.x, this.seat.y, sit)) sit();
      };
      const wash = () => {
        if (this.dead) return;
        if (!this.goTo(sink.x, sink.y, () => { if (this.dead) return; this.w.faceTo(sink.x + 0.5, sink.y - 0.5); this.w.play('interact'); BB.Bus.emit('sfx', 'wash'); this.scene.time.delayedCall(1000, done); })) done();
      };
      const ok = this.goTo(spot.x, spot.y, () => {
        if (this.dead) return;
        this.w.faceTo(spot.x + 0.5, spot.y - 0.5);
        const wait = 3500 + Math.random() * 2500;
        if (spot.kind === 'stall') fade(0, () => this.scene.time.delayedCall(wait, () => !this.dead && fade(1, wash)));
        else this.scene.time.delayedCall(wait * 0.7, wash);
      });
      if (!ok) { this.wcSpot = null; this.state = 'eat'; this.sit(); this.state = 'eat'; }
    }
    // 식사를 마치면 빈 접시를 테이블에 남기고 계산대로 간다
    finishMeal() {
      this.plate && this.plate.destroy(); this.plate = null;
      S.data.kitchen.dirty.push(this.seat.table.x + ',' + this.seat.table.y);
      this.scene.kitchen.refreshVisuals();
      this.state = 'pay'; this.standUp();
      if (this.seat.occupant === this) this.seat.occupant = null;
      const pay = this.sys.paySpot;
      if (!this.goTo(pay.x, pay.y, () => this.pay())) this.pay();
    }
    pay() {
      const reg = this.sys.register; if (reg) this.w.faceTo(reg.x + 0.5, reg.y + 0.5);
      this.w.play('interact');
      const r = BB.Recipes[this.order], mult = [0, 0.7, 1, 1.3][this.q];
      const price = Math.round(r.price * mult), regular = this.resident && BB.ResidentSys.regular(this.resident);
      const tip = Math.round(r.price * (regular ? 0.5 : 0.3) * Math.max(0, this.patience / this.maxPat));   // 단골은 팁을 더 준다
      S.addMoney(price + tip, iname(this.order) + ' 판매', '요리 판매');
      S.addRep([0, -1, 1, 2][this.q] + (regular ? 1 : 0)); S.data.stats.served++;
      if (this.resident) { BB.ResidentSys.visitEnd(this.resident, true, this.order, this.q); this.resident = null; } BB.Bus.emit('sfx', 'pay'); BB.Bus.emit('stats');
      const p = this.w.screenPos();
      BB.UI.float(`+${price + tip}냥${tip ? ` (팁 ${tip})` : ''}`, p.x, p.y, 'gold');
      this.scene.time.delayedCall(500, () => this.leave(false));
    }
    leave(angry) {
      this.state = 'leave'; this.bubble.setVisible(false); this.w.carry = false;
      if (this.resident) { if (angry) BB.ResidentSys.visitEnd(this.resident, false); else Object.assign(BB.ResidentSys.rel(this.resident), { visiting: false, visitDone: true }); this.resident = null; }
      if (angry) { const p = this.w.screenPos(); BB.UI.float('화남!', p.x, p.y, 'bad'); }
      if (this.seat.occupant === this) this.seat.occupant = null;
      this.wcSpot = null; this.w.spr.setAlpha(1);
      this.plate && this.plate.destroy();
      this.standUp();
      const sp = this.sys.spawn;
      if (!this.goTo(sp.x, sp.y, () => this.despawn())) this.despawn();
    }
    despawn() {
      if (this.dead) return; this.dead = true;
      this.scene.tweens.add({ targets: [this.w.spr, this.w.shadow], alpha: 0, duration: 350, onComplete: () => { this.w.destroy(); this.bubble.destroy(); } });
    }
  }

  BB.Customers = class {
    constructor(scene, map) {
      this.scene = scene; this.spawn = map.spawn; this.paySpot = map.pay; this.buffetSpots = map.buffetSpots || [];
      this.register = map.objects.find((o) => o.id === 'register');
      this.seats = []; this.list = []; this.timer = 3;
      // 식당을 떠났다 오면 손님은 남지 않는다: 식사 중이던 주민은 그날 방문을 마친 것으로
      for (const id in BB.Residents || {}) { const n = BB.ResidentSys.rel(id); if (n.visiting) { n.visiting = false; n.visitDone = true; } }
      this.resT = 2;
    }
    // 방문 시간이 된 주민을 손님으로 들인다 (빈 테이블 우선)
    spawnResident(id) {
      const seats = this.usable(), busy = new Set(seats.filter((s) => s.occupant).map((s) => this.group(s)));
      const free = seats.filter((s) => !s.occupant); if (!free.length) return null;
      const quiet = free.filter((s) => !busy.has(this.group(s))), pool = quiet.length ? quiet : free;
      const c = new Customer(this, pool[Math.floor(Math.random() * pool.length)], 0, id);
      this.list.push(c); BB.ResidentSys.rel(id).visiting = true;
      BB.Bus.emit('toast', `${c.who()}이(가) 식당에 왔습니다.`);
      return c;
    }
    addSeat(x, y, dir, table) { this.seats.push({ x, y, dir, table, occupant: null }); }
    nearestBuffetSpot(u, v) {
      let best = null, bd = 1e9;
      for (const s of this.buffetSpots) { const d = Math.hypot(s.x + 0.5 - u, s.y + 0.5 - v); if (d < bd) { bd = d; best = s; } }
      return best;
    }
    buffetTileNear(spot) { return (this.scene.buffetTiles || []).find((t) => Math.abs(t.x - spot.x) + Math.abs(t.y - spot.y) === 1); }
    // 인테리어 분위기 점수
    ambience() { return (S.data.decor[this.scene.mapId] || []).reduce((a, d) => a + ((BB.Decor[BB.decorBase(d.type)] || {}).amb || 0), 0); }
    patience() {
      return (80 + S.data.reputation * 0.2 + Math.min(30, this.ambience() * 1.5)) * BB.Weather.def().patience;   // 궂은 날엔 더 오래 기다려 준다
    }
    interval() {
      const ev = S.data.dailyEvent && S.data.dailyEvent.id;
      return (24 - S.data.reputation * 0.12) * (ev === 'rush' ? 0.65 : 1) * BB.Weather.def().interval * (1 - 0.12 * S.data.upgrades.sign) * (0.7 + Math.random() * 0.6);
    }
    update(dt) {
      if (S.data.open && BB.Time.isOpenHours('restaurant')) {
        this.timer -= dt;
        if (this.timer <= 0) { this.timer = this.interval(); this.spawnOne(); }
        if (BB.ResidentSys && (this.resT -= dt) <= 0) { this.resT = 5; const id = BB.ResidentSys.dueVisitors()[0]; if (id) this.spawnResident(id); }
      }
      for (const c of this.list) c.update(dt);
      this.list = this.list.filter((c) => !c.dead);
    }
    // 좌석 = 테이블 칸을 바라보는 의자. 테이블이 없는 의자는 손님이 쓰지 않는다
    tableKey(s) { return s.table.x + ',' + s.table.y; }
    group(s) { const tb = this.scene.tableOf || {}; return tb[this.tableKey(s)]; }
    usable() { return this.seats.filter((s) => this.group(s) !== undefined); }
    // 서로 마주 보는 빈 의자 한 쌍 (같은 테이블, 반대 방향, 같은 줄)
    facingPairs(free) {
      const opp = { r: 'l', l: 'r', d: 'u', u: 'd' }, out = [];
      for (const a of free) for (const b of free) {
        if (a === b || opp[a.dir] !== b.dir || a.dir === 'l' || a.dir === 'u' || this.group(a) !== this.group(b)) continue;
        if ((a.dir === 'r' && a.y === b.y) || (a.dir === 'd' && a.x === b.x)) out.push([a, b]);
      }
      return out;
    }
    spawnOne() {
      const seats = this.usable(), busy = new Set(seats.filter((s) => s.occupant).map((s) => this.group(s)));
      const free = seats.filter((s) => !s.occupant);
      if (!free.length) return null;
      const quiet = free.filter((s) => !busy.has(this.group(s)));   // 모르는 손님끼리 합석하지 않도록 빈 테이블 먼저
      const pool = quiet.length ? quiet : free, pick = (a) => a[Math.floor(Math.random() * a.length)];
      const look = () => Math.floor(Math.random() * BB.CUSTOMER_LOOKS);
      const pairs = this.facingPairs(quiet), size = (s) => seats.filter((x) => this.group(x) === this.group(s)).length;
      if (pairs.length && Math.random() < 0.45) {                     // 2인 일행: 마주 보는 두 자리에 (2인 테이블 우선)
        const duo = pairs.filter((p) => size(p[0]) === 2), [a, b] = pick(duo.length ? duo : pairs);
        const c1 = new Customer(this, a, look()); this.list.push(c1);
        b.occupant = 'reserved';
        this.scene.time.delayedCall(650, () => { if (b.occupant === 'reserved') { b.occupant = null; this.list.push(new Customer(this, b, look())); } });
        return c1;
      }
      const single = pool.filter((s) => size(s) > 2);   // 혼자 온 손님은 2인 테이블을 일행에게 남겨 둔다
      const c = new Customer(this, pick(single.length ? single : pool), look());
      this.list.push(c);
      return c;
    }
    waiting() { return this.list.filter((c) => c.state === 'wait'); }
    active() { return this.list.filter((c) => !c.dead && c.state !== 'leave'); }
  };
})();

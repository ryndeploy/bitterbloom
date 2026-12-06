// 손님 시스템: 입장 → 빈 자리 탐색 → 주문 → 대기 → 서빙 → 식사 → 결제 → 퇴장
(function () {
  const S = BB.State;
  const FACE = { r: 'right', l: 'left', d: 'down', u: 'up' };

  class Customer {
    constructor(sys, seat, look) {
      this.sys = sys; this.scene = sys.scene; this.seat = seat; seat.occupant = this;
      const door = sys.door;
      this.w = new BB.Walker(this.scene, 'cust' + look, door.x + 0.5, door.y + 0.5);
      this.w.spr.setAlpha(0); this.scene.tweens.add({ targets: this.w.spr, alpha: 1, duration: 400 });
      this.state = 'in'; this.timer = 0; this.order = null; this.patience = 0; this.maxPat = 1;
      const path = this.scene.grid.path(door.x, door.y, seat.x, seat.y);
      if (!path) { this.leave(false); return; }
      this.w.walkTo(path, () => this.sit());
      this.bubble = this.scene.add.container(0, 0).setDepth(9100).setVisible(false);
      this.bubble.add(this.scene.add.image(0, 0, 'icon_bubble').setOrigin(0.5, 1));
      this.icon = this.scene.add.image(0, -15, 'icon_stew_mush').setOrigin(0.5);
      this.bar = this.scene.add.graphics();
      this.bubble.add([this.icon, this.bar]);
    }
    sit() {
      this.state = 'think'; this.timer = 1.4; this.w.lift = 5; this.w.depthBias = 0.6; this.w.face(FACE[this.seat.face]); this.w.sync();
    }
    update(dt) {
      this.w.step(dt);
      if (this.state === 'think' && (this.timer -= dt) <= 0) {
        const ids = Object.keys(BB.Recipes);
        this.order = ids[Math.floor(Math.random() * ids.length)];
        this.maxPat = this.patience = 80 + S.data.reputation * 0.2;
        this.icon.setTexture('icon_' + this.order);
        this.state = 'wait'; this.bubble.setVisible(true);
        BB.Bus.emit('order', this);
      } else if (this.state === 'wait') {
        this.patience -= dt;
        if (this.patience <= 0) {
          BB.Bus.emit('toast', '기다리다 지친 손님이 떠났습니다. (평판 -3)');
          S.addRep(-3); S.data.stats.left++;
          this.leave(true);
        }
      } else if (this.state === 'eat' && (this.timer -= dt) <= 0) this.pay();
      // 말풍선
      if (this.bubble?.visible) {
        const p = this.w.screenPos();
        this.bubble.setPosition(Math.round(p.x), Math.round(p.y - 2));
        const f = Math.max(0, this.patience / this.maxPat);
        this.bar.clear().fillStyle(0x0b0d16, 1).fillRect(-10, -5, 20, 3)
          .fillStyle(f > 0.5 ? 0x7a9040 : f > 0.25 ? 0xe8b44a : 0xb5463a, 1).fillRect(-10, -5, Math.round(20 * f), 3);
      }
    }
    label() { return `손님 · ${BB.Items[this.order].name} 서빙`; }
    serve() {
      const inv = S.data.inventory;
      let best = -1;
      inv.forEach((it, i) => { if (it.id === this.order && (best < 0 || it.q > inv[best].q)) best = i; });
      if (best < 0) return BB.Bus.emit('toast', `주문한 '${BB.Items[this.order].name}'이(가) 가방에 없습니다.`);
      this.q = S.removeAt(best).q;
      this.state = 'eat'; this.timer = 6; this.bubble.setVisible(false);
      const t = this.seat.table, c = BB.Iso.toScreen(t.x + 0.5, t.y + 0.5);
      this.plate = this.scene.add.image(Math.round(c.x + (this.seat.face === 'l' || this.seat.face === 'u' ? 7 : -7)), Math.round(c.y - 24), 'icon_' + this.order).setDepth(BB.Iso.depth(t.x + 1, t.y + 1) + 0.2);
      BB.Bus.emit('toast', '서빙 완료!');
    }
    pay() {
      const r = BB.Recipes[this.order], mult = [0, 0.7, 1, 1.3][this.q];
      const price = Math.round(r.price * mult), tip = Math.round(r.price * 0.3 * Math.max(0, this.patience / this.maxPat));
      S.addMoney(price + tip, BB.Items[this.order].name + ' 판매');
      S.addRep([0, -1, 1, 2][this.q]); S.data.stats.served++;
      const p = this.w.screenPos();
      BB.UI.float(`+${price + tip}냥${tip ? ` (팁 ${tip})` : ''}`, p.x, p.y, 'gold');
      this.plate && this.plate.destroy();
      S.save();
      this.leave(false);
    }
    leave(angry) {
      this.state = 'leave'; this.bubble && this.bubble.setVisible(false);
      if (angry) { const p = this.w.screenPos(); BB.UI.float('화남!', p.x, p.y, 'bad'); }
      if (this.seat.occupant === this) this.seat.occupant = null;
      this.w.lift = 0; this.w.depthBias = 0;
      const d = this.sys.door;
      const path = this.scene.grid.path(Math.floor(this.w.u), Math.floor(this.w.v), d.x, d.y) || [];
      this.w.walkTo(path, () => this.despawn());
      if (!path.length) this.despawn();
    }
    despawn() {
      if (this.dead) return; this.dead = true;
      this.scene.tweens.add({ targets: [this.w.spr, this.w.shadow], alpha: 0, duration: 350, onComplete: () => { this.w.destroy(); this.bubble && this.bubble.destroy(); } });
    }
  }

  BB.Customers = class {
    constructor(scene, door) { this.scene = scene; this.door = door; this.seats = []; this.list = []; this.timer = 4; }
    addSeat(x, y, face, table) { this.seats.push({ x, y, face, table, occupant: null }); }
    interval() { return (24 - S.data.reputation * 0.12) * (0.7 + Math.random() * 0.6); }
    update(dt) {
      if (S.data.open) {
        this.timer -= dt;
        if (this.timer <= 0) { this.timer = this.interval(); this.spawn(); }
      }
      for (const c of this.list) c.update(dt);
      this.list = this.list.filter((c) => !c.dead);
    }
    spawn() {
      const free = this.seats.filter((s) => !s.occupant);
      if (!free.length) return null;
      const seat = free[Math.floor(Math.random() * free.length)];
      const c = new Customer(this, seat, Math.floor(Math.random() * BB.CUSTOMER_LOOKS));
      this.list.push(c);
      return c;
    }
    waiting() { return this.list.filter((c) => c.state === 'wait'); }
  };
})();

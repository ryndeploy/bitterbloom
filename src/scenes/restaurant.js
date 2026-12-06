// 식당 장면: 타일맵 · 가구 · 깊이 정렬 · 충돌 · 조명 · 상호작용 · 요리/손님 시스템 연결
(function () {
  const S = BB.State;
  const WALLS = { '#': 1, W: 1, S: 1, D: 1 };

  BB.RestaurantScene = class extends Phaser.Scene {
    constructor() { super('restaurant'); }

    create() {
      const map = (this.map = BB.Maps.restaurant);
      const W = map.rows[0].length, H = map.rows.length;
      this.grid = new BB.Grid(W, H);
      BB.Iso.ox = H * 32 + 48; BB.Iso.oy = 96;
      const worldW = (W + H) * 32 + 96, worldH = (W + H) * 16 + 96 + 64;
      this.cameras.main.setBackgroundColor('#07080f').setBounds(0, 0, worldW, worldH).setRoundPixels(true);

      this.lights2 = [];
      this.interactables = [];
      this.buildFloor(map, W, H);
      this.buildWalls(map, W, H);
      this.cooking = new BB.Cooking(this);
      this.customers = new BB.Customers(this, map.door.spawn);
      this.buildObjects(map);

      const ps = S.data.player;
      const start = ps.map === 'restaurant' && !this.grid.collides(ps.x, ps.y, 0.24) ? ps : map.playerStart;
      this.player = new BB.Player(this, start.x, start.y, ps.dir || 'down');
      this.cameras.main.startFollow(this.player.spr, true, 0.12, 0.12, 0, 20);

      // 출입문 (2단계 이후 마을로 연결 예정)
      this.interactables.push({ x: map.door.x, y: map.door.y, r: 1.3, label: () => '출입문 · 밖으로', use: () => BB.Bus.emit('toast', '마을 지도는 다음 단계에서 열립니다.') });

      this.buildLighting();
      this.keys = this.input.keyboard.addKeys('W,A,S,D,E,UP,DOWN,LEFT,RIGHT,SPACE,ESC');
      this.input.keyboard.on('keydown-E', () => this.onAction());
      this.input.keyboard.on('keydown-SPACE', () => { if (this.cooking.prep) this.cooking.chop(); });
      this.input.keyboard.on('keydown-ESC', () => { if (this.cooking.prep) this.cooking.cancelPrep(); else if (!BB.UI.blocking()) BB.UI.pauseMenu(); });
      this.saveT = 0;
      BB.UI.attach(this);
      BB.Bus.emit('ready', this);
    }

    // ── 맵 생성 ──
    buildFloor(map, W, H) {
      const rugAt = {};
      for (const r of map.rugs) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
        rugAt[x + ',' + y] = (x === r.x ? 1 : 0) | (x === r.x + r.w - 1 ? 2 : 0) | (y === r.y ? 4 : 0) | (y === r.y + r.h - 1 ? 8 : 0);
      }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const ch = map.rows[y][x];
        if (WALLS[ch]) continue;
        const p = BB.Iso.toScreen(x + 0.5, y + 0.5), v = (x * 7 + y * 13) % 4;
        this.add.image(p.x, p.y, (ch === ',' ? 'floor_stone' : 'floor_wood') + v).setDepth(-10000 + x + y);
        if (rugAt[x + ',' + y] !== undefined) this.add.image(p.x, p.y, 'rug' + rugAt[x + ',' + y]).setDepth(-9000 + x + y);
        if (x === W - 1) this.addImg('edge_r', x, y, -9500);
        if (y === H - 1) this.addImg('edge_l', x, y, -9500);
      }
    }
    buildWalls(map, W, H) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const ch = map.rows[y][x];
        if (!WALLS[ch]) continue;
        this.grid.set(x, y, 1);
        // 방을 향한 면: 위쪽 줄(y=0)은 왼쪽 면(L), 왼쪽 열(x=0)은 오른쪽 면(R)
        const face = y === 0 && x > 0 ? 'L' : 'R';
        let key = 'wall' + ((x * 3 + y * 5) % 4);
        if (ch === 'W') key = 'wall_win' + face;
        if (ch === 'S') key = 'wall_shelf' + face;
        if (ch === 'D') key = 'wall_doorL';
        this.addImg(key, x, y, BB.Iso.depth(x + 0.5, y + 0.5) - 20);
        if (ch === 'W') this.lights2.push({ ...this.wallFacePos(x, y, face, 30), r: 64, cold: true, f: 0 });
      }
      for (const l of map.lanterns) {
        const face = l.y === 0 ? 'L' : 'R', p = this.wallFacePos(l.x, l.y, face, 38);
        this.add.image(p.x, p.y, 'lantern').setOrigin(0.5, 0.2).setDepth(BB.Iso.depth(l.x + 1, l.y + 1));
        this.lights2.push({ x: p.x, y: p.y + 8, r: 96, f: 0.06 });
      }
    }
    wallFacePos(x, y, face, up) {
      const p = face === 'L' ? BB.Iso.toScreen(x + 0.5, y + 1) : BB.Iso.toScreen(x + 1, y + 0.5);
      return { x: Math.round(p.x), y: Math.round(p.y - up) };
    }
    addImg(key, x, y, depth) {
      const p = BB.Iso.toScreen(x + 0.5, y + 0.5), o = BB.TexOrigin[key] || [0.5, 0.5];
      return this.add.image(Math.round(p.x), Math.round(p.y), key).setOrigin(o[0], o[1]).setDepth(depth);
    }
    buildObjects(map) {
      const tables = {};
      for (const o of map.objects) {
        let key = o.type;
        if (o.type === 'sign') key = S.data.open ? 'sign_open' : 'sign_closed';
        const img = this.addImg(key, o.x, o.y, BB.Iso.depth(o.x + 0.5, o.y + 0.5) + 5);
        this.grid.set(o.x, o.y, o.seat ? 2 : 1);
        const c = BB.Iso.toScreen(o.x + 0.5, o.y + 0.5);
        if (o.type === 'table') { tables[o.x + ',' + o.y] = o; this.lights2.push({ x: c.x - 1, y: c.y - 30, r: 40, f: 0.12 }); }
        if (o.type === 'pot') this.lights2.push({ x: c.x - 12, y: c.y + 2, r: 40, f: 0.2 });
        if (o.type === 'oven') this.lights2.push({ x: c.x - 6, y: c.y - 10, r: 64, f: 0.18 });
        if (o.type === 'grill') this.lights2.push({ x: c.x, y: c.y - 22, r: 40, f: 0.2 });
        if (o.type === 'sign') this.signImg = img;
        this.registerInteract(o);
      }
      for (const o of map.objects) if (o.seat) {
        const t = { r: [1, 0], l: [-1, 0], d: [0, 1], u: [0, -1] }[o.seat];
        this.customers.addSeat(o.x, o.y, o.seat, tables[o.x + t[0] + ',' + (o.y + t[1])]);
      }
    }
    registerInteract(o) {
      const add = (label, use) => this.interactables.push({ x: o.x, y: o.y, r: 1.25, label, use });
      if (o.type === 'pantry') add(() => '식재료 창고', () => this.cooking.pantryMenu());
      if (o.type === 'cutting') add(() => '손질대 · 재료 손질', () => this.cooking.prepMenu());
      if (o.type === 'trash') add(() => '쓰레기통', () => this.cooking.trashMenu());
      if (['pot', 'oven', 'grill'].includes(o.type)) {
        this.cooking.addStation(o.id, o.type, o.x, o.y);
        add(() => this.cooking.label(o.id), () => this.cooking.use(o.id));
      }
      if (o.type === 'sign') add(() => (S.data.open ? '영업 표지판 · 영업 종료하기' : '영업 표지판 · 영업 시작하기'), () => this.toggleOpen());
    }
    toggleOpen() {
      S.data.open = !S.data.open;
      this.signImg.setTexture(S.data.open ? 'sign_open' : 'sign_closed');
      if (S.data.open) this.customers.timer = 2;
      BB.Bus.emit('toast', S.data.open ? '영업을 시작했습니다. 손님이 찾아옵니다.' : '영업을 종료했습니다. 새 손님을 받지 않습니다.');
      BB.Bus.emit('open'); S.save();
    }

    // ── 조명: 어둠 오버레이에서 빛을 지우고, 따뜻한 빛을 더한다 ──
    buildLighting() {
      this.dark = this.add.renderTexture(0, 0, BB.VIEW_W, BB.VIEW_H).setOrigin(0).setScrollFactor(0).setDepth(20000);
      this.masks = {};
      for (const r of [40, 64, 96]) this.masks[r] = this.make.image({ key: 'lightmask' + r, add: false }).setOrigin(0.5);
      for (const l of this.lights2) {
        l.glow = this.add.image(l.x, l.y, (l.cold ? 'coldglow' : 'glow') + l.r).setBlendMode(Phaser.BlendModes.ADD).setDepth(19000);
        l.phase = Math.random() * 10;
      }
      // 떠다니는 먼지
      this.motes = [];
      for (let i = 0; i < 26; i++) {
        const l = this.lights2[i % this.lights2.length];
        const m = this.add.image(l.x + (Math.random() - 0.5) * 60, l.y + (Math.random() - 0.5) * 40, 'px').setScale(0.5).setTint(0xffe08a).setDepth(19500).setAlpha(0);
        m.base = { x: l.x, y: l.y }; m.ph = Math.random() * 6; this.motes.push(m);
      }
      this.particles = [];
    }
    drawLighting(time) {
      const cam = this.cameras.main, t = time / 1000;
      this.dark.clear().fill(0x080b1a, 0.6);
      for (const l of this.lights2) {
        const fl = l.f ? 1 + Math.sin(t * 9 + l.phase) * l.f * 0.5 + Math.sin(t * 23 + l.phase * 2) * l.f * 0.3 : 1;
        const m = this.masks[l.r];
        m.setPosition(Math.round(l.x - cam.scrollX), Math.round(l.y - cam.scrollY)).setScale(fl);
        this.dark.erase(m);
        l.glow.setScale(fl).setAlpha(l.cold ? 0.8 : 0.9 + (fl - 1));
      }
      for (const m of this.motes) {
        m.ph += 0.004;
        m.setPosition(m.base.x + Math.sin(m.ph * 3) * 26, m.base.y - ((m.ph * 30) % 50) + 15).setAlpha(0.25 + Math.sin(m.ph * 7) * 0.2);
      }
    }
    puff(x, y, dark) {
      const p = this.add.image(x, y, 'px').setTint(dark ? 0x2a2c35 : 0x767a84).setDepth(9050).setScale(1.5).setAlpha(0.8);
      this.tweens.add({ targets: p, y: y - 22, alpha: 0, scale: 3, duration: 1200, onComplete: () => p.destroy() });
    }

    // ── 상호작용 ──
    nearest() {
      const p = this.player;
      let best = null, bd = 1e9;
      const consider = (x, y, r, obj) => {
        const d = Math.hypot(p.u - x, p.v - y);
        if (d <= r && d < bd) { bd = d; best = obj; }
      };
      for (const it of this.interactables) consider(it.x + 0.5, it.y + 0.5, it.r, it);
      for (const c of this.customers.waiting()) consider(c.w.u, c.w.v, 1.45, { cust: c, label: () => c.label(), use: () => c.serve(), x: c.w.u - 0.5, y: c.w.v - 0.5 });
      return best;
    }
    onAction() {
      if (this.cooking.prep) return this.cooking.chop();
      if (BB.UI.blocking() || BB.UI.justClosed()) return;
      const t = this.nearest();
      if (t) t.use();
    }

    update(time, delta) {
      const dt = Math.min(0.05, delta / 1000);
      this.player.locked = BB.UI.blocking() || !!this.cooking.prep;
      this.player.update(dt, this.keys);
      this.cooking.update(dt);
      this.customers.update(dt);
      this.drawLighting(time);
      const t = this.player.locked ? null : this.nearest();
      if (t) {
        const c = t.cust ? t.cust.w.screenPos() : BB.Iso.toScreen(t.x + 0.5, t.y + 0.5);
        BB.UI.prompt(t.label(), c.x, t.cust ? c.y - 26 : c.y - 52);
      } else BB.UI.prompt(null);
      BB.UI.tick();
      // 플레이어 위치 주기 저장
      const ps = S.data.player; ps.x = +this.player.u.toFixed(2); ps.y = +this.player.v.toFixed(2); ps.dir = this.player.dir; ps.map = 'restaurant';
      if ((this.saveT += dt) > 5) { this.saveT = 0; S.save(); }
    }
  };
})();

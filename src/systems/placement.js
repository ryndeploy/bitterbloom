// 인테리어 배치: 마우스(또는 플레이어 앞 칸)로 칸을 고르고, 통로를 막지 않는 곳에만 놓는다
(function () {
  const S = BB.State;

  BB.Placer = class {
    constructor(scene) { this.scene = scene; this.type = null; this.ghost = null; this.tile = null; this.mouse = false; }
    get active() { return !!this.type; }
    begin(type, opt) {
      this.type = type; this.mouse = false; this.buy = opt && opt.buy;   // buy: 미리 놓아 보기 — 놓는 순간 구매
      const def = BB.ObjDefs[type];
      this.ghost = this.scene.add.image(0, 0, def.tex).setAlpha(0.65).setDepth(9500);
      const o = BB.TexOrigin[def.tex]; if (o) this.ghost.setOrigin(o[0], o[1]);
      BB.Bus.emit('toast', this.buy ? `${BB.Decor[type].name} 미리 놓아 보기: 놓으면 ${opt.price}냥에 구매 · Esc 취소` : `${BB.Decor[type].name} 배치: 칸을 고르고 클릭 또는 E · Esc 취소`);
    }
    cancel() { if (this.ghost) this.ghost.destroy(); this.ghost = null; this.type = null; this.buy = null; }
    // 통로 검사: 놓은 칸 하나만 줄어들고 나머지 도달 가능한 칸은 그대로여야 한다
    reach(g, from) {
      const seen = new Set(), q = [[from.x, from.y]], k = (x, y) => y * g.w + x;
      seen.add(k(from.x, from.y));
      while (q.length) {
        const [x, y] = q.pop();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy, c = g.get(nx, ny);
          if ((c === 0 || c === 3) && !seen.has(k(nx, ny))) { seen.add(k(nx, ny)); q.push([nx, ny]); }
        }
      }
      return seen;
    }
    // 상호작용 대상마다 주변(대각선 포함) 도달 가능한 칸이 있는지
    usable(g, set) {
      return this.scene.interactables.map((it) => it.door || [-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => set.has((it.y + dy) * g.w + it.x + dx))));
    }
    valid(x, y) {
      const sc = this.scene, g = sc.grid, map = sc.map;
      if (g.get(x, y) !== 0 || g.staffOnly[y * g.w + x]) return false;
      const reserved = [map.spawn, map.pay, ...(map.buffetSpots || []), map.start, ...(map.doors || []).map((d) => { const [du, dv] = BB.MapLinks.inward(map, d); return { x: d.x + du, y: d.y + dv }; })].filter(Boolean);
      if (reserved.some((r) => Math.floor(r.x) === x && Math.floor(r.y) === y)) return false;
      const pu = Math.floor(sc.player.u), pv = Math.floor(sc.player.v);
      if (pu === x && pv === y) return false;
      const from = { x: pu, y: pv }, before = this.reach(g, from), ub = this.usable(g, before);
      g.set(x, y, 1);
      const after = this.reach(g, from), ua = this.usable(g, after);
      g.set(x, y, 0);
      if (after.size !== before.size - 1) return false;
      return ub.every((v, i) => !v || ua[i]);
    }
    update() {
      if (!this.type) return;
      const sc = this.scene, ptr = sc.input.activePointer;
      if (ptr.velocity && (Math.abs(ptr.velocity.x) + Math.abs(ptr.velocity.y) > 0.1)) this.mouse = true;
      let t;
      if (this.mouse) { const w = ptr.positionToCamera(sc.cameras.main), r = BB.Iso.toTile(w.x, w.y); t = { x: Math.floor(r.u), y: Math.floor(r.v) }; }
      else { const p = sc.player, f = { down: [0.7, 0.7], up: [-0.7, -0.7], left: [-0.7, 0.7], right: [0.7, -0.7] }[p.dir]; t = { x: Math.floor(p.u + f[0]), y: Math.floor(p.v + f[1]) }; }
      this.tile = t;
      const c = BB.Iso.toScreen(t.x + 0.5, t.y + 0.5), ok = this.valid(t.x, t.y);
      this.ghost.setPosition(Math.round(c.x), Math.round(c.y)).setTint(ok ? 0xa8ffb0 : 0xff7a6a).setDepth(BB.Iso.depth(t.x + 0.5, t.y + 0.5) + 6);
      this.ok = ok;
    }
    confirm() {
      if (!this.type || !this.tile) return;
      if (!this.ok) return BB.Bus.emit('toast', '여기에는 놓을 수 없습니다. (통로·문·시설 앞을 막음)');
      const map = this.scene.mapId, type = this.type;
      if (this.buy && !this.buy()) return BB.Bus.emit('toast', '돈이 부족해 구매할 수 없습니다.');
      S.data.decor[map].push({ type, x: this.tile.x, y: this.tile.y });
      S.data.decorStock[type]--; S.data.stats.placed = (S.data.stats.placed || 0) + 1; BB.Bus.emit('stats');
      this.cancel();
      BB.Bus.emit('toast', `${BB.Decor[type].name}을(를) 배치했습니다.`);
      this.scene.rebuildSoon = true;
    }
    remove(i) {
      const map = this.scene.mapId, p = S.data.decor[map].splice(i, 1)[0];
      if (!p) return;
      S.data.decorStock[p.type] = (S.data.decorStock[p.type] || 0) + 1;
      BB.Bus.emit('toast', `${BB.Decor[p.type].name}을(를) 보관함에 넣었습니다.`);
      this.scene.rebuildSoon = true;
    }
  };
})();

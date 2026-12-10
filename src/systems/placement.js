// 인테리어 배치: 마우스(또는 플레이어 앞 칸)로 칸을 고르고, 통로를 막지 않는 곳에만 놓는다
(function () {
  const S = BB.State;

  BB.Placer = class {
    constructor(scene) { this.scene = scene; this.type = null; this.ghost = null; this.tile = null; this.mouse = false; }
    get active() { return !!this.type; }
    // opt.buy: 미리 놓아 보기 — 놓는 순간 구매 / opt.move: 이미 놓인 가구를 옮기는 중 (취소하면 제자리로)
    begin(type, opt) {
      if (this.type) this.cancel();
      this.type = type; this.mouse = false; this.buy = opt && opt.buy; this.move = opt && opt.move;
      this.seat = (opt && opt.seat) || 'r'; this.autoSeat = !(opt && opt.seat);
      this.ghost = this.scene.add.image(0, 0, this.texKey()).setAlpha(0.65).setDepth(9500);
      this.refreshGhost();
      const name = BB.Decor[BB.decorBase(type)].name, rot = this.canRotate() ? ' · R 회전' : '';
      BB.Bus.emit('toast', this.buy ? `${name} 미리 놓아 보기: 놓으면 ${opt.price}냥에 구매${rot} · Esc 취소` : `${name} ${this.move ? '옮기기' : '배치'}: 칸을 고르고 클릭 또는 E${rot} · Esc 취소`);
    }
    def() { return BB.ObjDefs[this.type]; }
    size() { const d = this.def(); return [d.w || 1, d.h || 1]; }
    texKey() { const d = this.def(); return d.bySeat ? d.tex + '_' + this.seat : d.tex; }
    canRotate() { const d = this.def(); return !!(d.bySeat || d.rot); }
    refreshGhost() {
      if (!this.ghost) return;
      const k = this.texKey(), o = BB.TexOrigin[k] || [0.5, 0.5];
      this.ghost.setTexture(k).setOrigin(o[0], o[1]);
    }
    // R: 의자는 바라보는 방향을, 테이블은 가로·세로를 바꾼다
    rotate() {
      if (!this.type) return;
      const d = this.def();
      if (d.bySeat) { this.seat = { r: 'd', d: 'l', l: 'u', u: 'r' }[this.seat]; this.autoSeat = false; }
      else if (d.rot) this.type = d.rot;
      else return BB.Bus.emit('toast', '이 물건은 돌릴 수 없습니다.');
      this.refreshGhost(); BB.Bus.emit('sfx', 'click');
    }
    cells(x, y) { const [w, h] = this.size(), out = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.push([x + i, y + j]); return out; }
    cancel() {
      if (this.ghost) this.ghost.destroy();
      if (this.move) { const b = BB.decorBase(this.move.type); S.data.decorStock[b]--; S.data.decor[this.scene.mapId].push(this.move); this.scene.rebuildSoon = true; }   // 옮기기 취소: 원래 자리로
      this.ghost = null; this.type = null; this.buy = null; this.move = null;
    }
    // 놓인 가구 들어 올리기 → 바로 옮기기 모드
    pickUp(i) {
      const list = S.data.decor[this.scene.mapId], p = list && list[i];
      if (!p) return;
      list.splice(i, 1); this.scene.rebuildSoon = true;
      const b = BB.decorBase(p.type); S.data.decorStock[b] = (S.data.decorStock[b] || 0) + 1;   // 옮기는 동안은 보관함에 있는 셈 (도중에 장면이 바뀌어도 잃지 않게)
      this.begin(p.type, { move: p, seat: p.seat });
    }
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
      const sc = this.scene, g = sc.grid, map = sc.map, cells = this.cells(x, y);
      if (cells.some(([cx, cy]) => g.get(cx, cy) !== 0 || g.staffOnly[cy * g.w + cx])) return false;
      const reserved = [map.spawn, map.pay, ...(map.buffetSpots || []), map.start, ...(map.doors || []).map((d) => { const [du, dv] = BB.MapLinks.inward(map, d); return { x: d.x + du, y: d.y + dv }; })].filter(Boolean);
      const pu = Math.floor(sc.player.u), pv = Math.floor(sc.player.v);
      if (cells.some(([cx, cy]) => (cx === pu && cy === pv) || reserved.some((r) => Math.floor(r.x) === cx && Math.floor(r.y) === cy))) return false;
      const from = { x: pu, y: pv }, before = this.reach(g, from), ub = this.usable(g, before);
      cells.forEach(([cx, cy]) => g.set(cx, cy, 1));
      const after = this.reach(g, from), ua = this.usable(g, after);
      cells.forEach(([cx, cy]) => g.set(cx, cy, 0));
      if (after.size !== before.size - cells.length) return false;
      return ub.every((v, i) => !v || ua[i]);
    }
    // 의자: 돌리지 않았다면 옆 테이블 쪽을 자동으로 바라본다
    autoFace(x, y) {
      if (!this.def().bySeat || !this.autoSeat) return;
      const tt = this.scene.tableTop || {}, D = { r: [1, 0], l: [-1, 0], d: [0, 1], u: [0, -1] };
      const dir = Object.keys(D).find((k) => tt[(x + D[k][0]) + ',' + (y + D[k][1])] !== undefined);
      if (dir && dir !== this.seat) { this.seat = dir; this.refreshGhost(); }
    }
    update() {
      if (!this.type) return;
      const sc = this.scene, ptr = sc.input.activePointer;
      if (ptr.velocity && (Math.abs(ptr.velocity.x) + Math.abs(ptr.velocity.y) > 0.1)) this.mouse = true;
      let t;
      const [w, h] = this.size();
      if (this.mouse) { const wp = ptr.positionToCamera(sc.cameras.main), r = BB.Iso.toTile(wp.x, wp.y); t = { x: Math.floor(r.u - (w - 1) / 2), y: Math.floor(r.v - (h - 1) / 2) }; }
      else { const p = sc.player, f = { down: [0.7, 0.7], up: [-0.7, -0.7], left: [-0.7, 0.7], right: [0.7, -0.7], upleft: [-0.9, 0], upright: [0, -0.9] }[p.dir] || [0.7, 0.7]; t = { x: Math.floor(p.u + f[0]), y: Math.floor(p.v + f[1]) }; }
      this.tile = t;
      this.autoFace(t.x, t.y);
      const c = BB.Iso.toScreen(t.x + w / 2, t.y + h / 2), ok = this.valid(t.x, t.y);
      this.ghost.setPosition(Math.round(c.x), Math.round(c.y)).setTint(ok ? 0xa8ffb0 : 0xff7a6a).setDepth(BB.Iso.depth(t.x + w / 2, t.y + h / 2) + 6);
      this.ok = ok;
    }
    confirm() {
      if (!this.type || !this.tile) return;
      if (!this.ok) return BB.Bus.emit('toast', '여기에는 놓을 수 없습니다. (통로·문·시설 앞을 막음)');
      const map = this.scene.mapId, type = this.type, base = BB.decorBase(type), moved = !!this.move;
      if (this.buy && !this.buy()) return BB.Bus.emit('toast', '돈이 부족해 구매할 수 없습니다.');
      const e = { type, x: this.tile.x, y: this.tile.y }; if (this.def().bySeat) e.seat = this.seat;
      S.data.decor[map].push(e);
      S.data.decorStock[base]--;
      if (!moved) { S.data.stats.placed = (S.data.stats.placed || 0) + 1; BB.Bus.emit('stats'); }
      this.move = null; this.cancel();
      BB.Bus.emit('toast', `${BB.Decor[base].name}을(를) ${moved ? '옮겼습니다' : '배치했습니다'}.`);
      this.scene.rebuildSoon = true;
    }
    remove(i) {
      const map = this.scene.mapId, p = S.data.decor[map].splice(i, 1)[0];
      if (!p) return;
      const base = BB.decorBase(p.type);
      S.data.decorStock[base] = (S.data.decorStock[base] || 0) + 1;
      BB.Bus.emit('toast', `${BB.Decor[base].name}을(를) 보관함에 넣었습니다.`);
      this.scene.rebuildSoon = true;
    }
  };
})();

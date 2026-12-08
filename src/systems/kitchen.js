// 주방 시스템: 냉장고·선반 · 도마(손질) · 가스레인지·오븐(조리 시간·품질) · 조리대(장식) · 싱크대(설거지)
//              · 도구 보관대 · 쓰레기통 · 뷔페 진열대 · 테이블의 빈 접시
(function () {
  const S = BB.State;
  const iname = (id) => BB.Items[id].name;
  const STATIONS = { stove_pot: 'pot', stove_pan: 'pan', oven: 'oven' };

  BB.Kitchen = class {
    constructor(scene) { this.scene = scene; this.prep = null; this.objs = {}; this.overlays = {}; }
    get player() { return this.scene.player; }
    register(id, img, o) { this.objs[id] = { img, o }; }

    // ── 조리 상태 (게임 시간과 무관하게 실제 초로 진행, 맵을 떠나도 계속) ──
    cookTime(rid) {
      const r = BB.Recipes[rid], up = S.data.upgrades;
      const lvl = r.tool === 'oven' ? up.oven : up.stove;
      return Math.round(r.time * (1 - 0.15 * lvl) * 10) / 10;
    }
    phase(sid) {
      const d = S.data.stations[sid];
      if (!d) return { p: 'idle' };
      const T = this.cookTime(d.recipe), over = d.t - T, W = BB.COOK_WINDOW;
      if (over < 0) return { p: 'cooking', left: Math.ceil(-over), T };
      const tq = over < W.perfect ? 3 : over < W.good ? 2 : over < W.ok ? 1 : 0;
      return { p: tq ? 'ready' : 'burnt', tq, T };
    }
    phaseText(sid) {
      const ph = this.phase(sid);
      if (ph.p === 'idle') return '비어 있음';
      if (ph.p === 'cooking') return `${iname(S.data.stations[sid].recipe)} 조리 중 (${ph.left}초)`;
      if (ph.p === 'burnt') return '타버림!';
      return `${iname(S.data.stations[sid].recipe)} 완성 · ${BB.QualityName[ph.tq]}`;
    }
    static tick(dt) { for (const k in S.data.stations) S.data.stations[k].t += dt; }

    missing(ing) {
      const inv = S.data.inventory.map((it) => it.id), out = [];
      for (const id of ing) { const i = inv.indexOf(id); if (i < 0) out.push(id); else inv.splice(i, 1); }
      return out;
    }
    have(ing) {
      const inv = S.data.inventory.map((it) => it.id);
      return ing.every((id) => { const i = inv.indexOf(id); if (i < 0) return false; inv.splice(i, 1); return true; });
    }
    stationMenu(sids, title) {
      const items = [];
      for (const sid of sids) {
        const tool = STATIONS[sid], ph = this.phase(sid);
        if (ph.p === 'idle') {
          for (const [rid, r] of Object.entries(BB.Recipes)) if (r.tool === tool) items.push({
            icon: rid, label: `${BB.ToolNames[tool]} · ${iname(rid)}`,
            sub: r.ing.map(iname).join(' + ') + ` · ${this.cookTime(rid)}초 · ${r.price}냥` + (this.have(r.ing) ? '' : ` · 부족: ${this.missing(r.ing).map(iname).join(', ')}`),
            disabled: !this.have(r.ing), onPick: () => this.start(sid, rid),
          });
        } else items.push({ icon: ph.p === 'burnt' ? 'burnt' : S.data.stations[sid].recipe, label: `${BB.ToolNames[tool]} · ${ph.p === 'cooking' ? '조리 중' : '꺼내기'}`, sub: this.phaseText(sid), disabled: ph.p === 'cooking', onPick: () => this.take(sid) });
      }
      BB.UI.modal({ title, desc: `손질한 재료가 가방에 있어야 합니다. 완성 직후 꺼낼수록 품질이 높습니다. 깨끗한 접시 ${S.data.kitchen.plates}개`, items });
    }
    start(sid, rid) {
      const r = BB.Recipes[rid];
      if (!this.have(r.ing)) return;
      let qs = 0;
      for (const ing of r.ing) { const i = S.findItem(ing); qs += S.data.inventory[i].q; S.removeAt(i); }
      S.data.stations[sid] = { recipe: rid, t: 0, ingQ: qs / r.ing.length };
      S.addFatigue(0.6);
      this.player.act('cook', 1.1);
      BB.Bus.emit('toast', `${iname(rid)} 조리를 시작했습니다.`); BB.Bus.emit('sfx', r.tool === 'oven' ? 'oven' : 'cook');
      this.refreshVisuals();
    }
    take(sid) {
      const ph = this.phase(sid), d = S.data.stations[sid];
      if (ph.p === 'cooking') return BB.Bus.emit('toast', `아직 조리 중입니다. (${ph.left}초)`);
      if (S.invFull()) return BB.Bus.emit('toast', '가방이 가득 찼습니다.');
      if (ph.p === 'burnt') { S.addItem('burnt', 0); BB.Bus.emit('toast', '음식이 타버렸습니다...'); BB.Bus.emit('sfx', 'burn'); }
      else {
        if (S.data.kitchen.plates <= 0) return BB.Bus.emit('toast', '깨끗한 접시가 없습니다. 싱크대에서 설거지하세요.');
        S.data.kitchen.plates--;
        const q = Math.max(1, ph.tq - (d.ingQ < 1.5 ? 1 : 0));
        S.addItem(d.recipe, q);
        BB.Bus.emit('toast', `${iname(d.recipe)} 완성! 품질: ${BB.QualityName[q]}`); BB.Bus.emit('sfx', 'done');
      }
      delete S.data.stations[sid];
      this.player.act('interact', 0.35);
      this.refreshVisuals();
    }

    // ── 보관: 냉장고 / 선반 ──
    capacity() { return 30 + S.data.upgrades.fridge * 10; }
    storageMenu(which) {
      const box = S.data.storage[which], title = which === 'fridge' ? '냉장고' : '식재료 선반';
      const total = Object.values(box).reduce((a, b) => a + b, 0);
      const items = Object.keys(BB.Items).filter((k) => BB.Items[k].store === which).map((k) => ({
        icon: k, label: `${iname(k)} 꺼내기`, sub: `보관 ${box[k] || 0}개`, disabled: !(box[k] > 0) || !S.canAdd(k, 2), keep: true,
        onPick: () => { if (S.addItem(k, 2)) { box[k]--; this.player.act('interact', 0.3); } },
      }));
      S.uniqueItems().forEach(({ it, n }) => { if (BB.Items[it.id].store === which) items.push({ icon: it.id, label: `${iname(it.id)} 다시 넣기`, sub: `가방에 ${n}개`, keep: true, disabled: total >= this.capacity(), onPick: () => { const i = S.findItem(it.id); if (i >= 0) { S.removeAt(i); box[it.id] = (box[it.id] || 0) + 1; } } }); });
      if (which === 'fridge') this.setTex('fridge', 'fridge_open');
      BB.UI.modal({ title, desc: `보관 ${total}/${this.capacity()} · 재료는 골목 시장 노점에서 사면 이곳으로 배달됩니다.`, items, onClose: () => this.setTex('fridge', 'fridge'), reopen: () => this.storageMenu(which) });
    }
    setTex(id, tex) { const o = this.objs[id]; if (o) o.img.setTexture(tex); }

    // ── 도마: 손질 미니게임 ──
    prepMenu() {
      const items = [];
      S.uniqueItems().forEach(({ it, i, n }) => { const def = BB.Items[it.id]; if (def.prep) items.push({ icon: it.id, label: iname(it.id) + ' 손질', sub: `→ ${iname(def.prep)} · 가방에 ${n}개`, onPick: () => this.startPrep(i) }); });
      if (!items.length) return BB.Bus.emit('toast', '손질할 원재료가 가방에 없습니다. 냉장고나 선반에서 꺼내세요.');
      BB.UI.modal({ title: '도마', desc: `표시가 초록 구간에 있을 때 E(또는 스페이스)로 칼질합니다. 사용 중인 칼: ${BB.Knives[S.data.kitchen.knife].name}`, items });
    }
    startPrep(i) {
      const it = S.data.inventory[i], tired = S.data.fatigue >= 75, pid = BB.Items[it.id].prep;
      // 손질한 재료가 들어갈 자리: 같은 손질 재료 칸, 빈 칸, 또는 원재료가 하나뿐이라 비게 될 칸
      const alone = S.data.inventory.filter((x) => x.s === it.s).length === 1;
      if (!alone && !S.canAdd(pid, 1) && !S.canAdd(pid, 2)) return BB.Bus.emit('toast', '손질한 재료를 담을 빈 칸이 없습니다. 가방을 정리하세요.');
      this.prep = { id: it.id, pos: 0, dirn: 1, speed: 1.1, chops: 0, clean: 0, need: 5, width: BB.Knives[S.data.kitchen.knife].zone * (tired ? 0.75 : 1), zone: null, flash: 0 };
      this.prep.zone = this.newZone();
      this.player.play('chop'); this.player.spr.anims.pause();
      BB.UI.prep(this.prep);
    }
    newZone() { const w = this.prep.width, c = w / 2 + 0.05 + Math.random() * (0.9 - w); return [c - w / 2, c + w / 2]; }
    chop() {
      const p = this.prep; if (!p) return;
      const hit = p.pos >= p.zone[0] && p.pos <= p.zone[1];
      p.chops++; if (hit) p.clean++; BB.Bus.emit('sfx', 'chop');
      p.flash = hit ? 1 : -1; p.zone = this.newZone(); p.speed += 0.1;
      this.player.spr.anims.resume(); this.player.act('chop', 0.36, () => { if (this.prep) { this.player.play('chop'); this.player.spr.anims.pause(); } });
      if (S.settings.shake && !S.settings.reduceFx) this.scene.cameras.main.shake(60, hit ? 0.0015 : 0.003);
      S.addFatigue(0.3);
      if (p.chops >= p.need) {
        const q = p.clean >= 4 ? 2 : 1;
        const raw = S.removeAt(S.findItem(p.id));
        if (!S.addItem(BB.Items[p.id].prep, q)) { S.addItem(raw.id, raw.q); this.prep = null; BB.UI.prep(null); return; }
        BB.Bus.emit('toast', `${iname(BB.Items[p.id].prep)} 완료 — ${q === 2 ? '깔끔한 손질' : '거친 손질'} (${p.clean}/${p.need})`);
        this.prep = null; BB.UI.prep(null);
      }
    }
    cancelPrep() { if (this.prep) { this.prep = null; BB.UI.prep(null); this.player.spr.anims.resume(); } }

    // ── 조리대: 쓴꽃잎 장식으로 품질 +1 ──
    workMenu() {
      const herb = S.findItem('herb') >= 0, items = [];
      S.data.inventory.forEach((it, i) => { if (BB.Items[it.id].kind === 'dish' && it.q < 3) items.push({ icon: it.id, label: `${iname(it.id)}에 쓴꽃잎 장식`, sub: `${BB.QualityName[it.q]} → ${BB.QualityName[it.q + 1]} · 쓴꽃잎 1개 사용`, disabled: !herb, onPick: () => this.garnish(i) }); });
      if (!items.length) return BB.Bus.emit('toast', '조리대: 장식할 요리(완벽 미만)가 가방에 없습니다.');
      BB.UI.modal({ title: '작업용 조리대', desc: '완성된 요리에 쓴꽃잎을 올려 마무리합니다.', items });
    }
    garnish(i) {
      const dish = S.data.inventory[i], h = S.findItem('herb');
      if (!dish || h < 0) return;
      dish.q = Math.min(3, dish.q + 1); S.removeAt(h);
      this.player.act('cook', 0.8, () => BB.Bus.emit('toast', `${iname(dish.id)} 품질이 ${BB.QualityName[dish.q]}(으)로 올랐습니다.`));
    }

    // ── 싱크대: 설거지 ──
    sinkUse() {
      const i = S.findItem('dirty_plate');
      if (i < 0) return BB.Bus.emit('toast', `씻을 접시가 없습니다. (깨끗한 접시 ${S.data.kitchen.plates}개) 손님이 떠난 테이블에서 접시를 가져오세요.`);
      this.setTex('sink', 'sink_on');
      const drip = this.overlays.drip; if (drip) drip.setVisible(true);
      this.player.act('cook', 1.2, () => {
        S.removeAt(S.findItem('dirty_plate')); S.data.kitchen.plates++; S.addFatigue(0.3);
        this.setTex('sink', 'sink'); if (drip) drip.setVisible(false);
        BB.Bus.emit('toast', `설거지 완료. 깨끗한 접시 ${S.data.kitchen.plates}개`);
        if (S.findItem('dirty_plate') >= 0) this.sinkUse();
      });
    }

    // ── 조리 도구 보관대 ──
    rackMenu() {
      const items = Object.entries(BB.Knives).map(([k, kn]) => ({
        label: kn.name + (S.data.kitchen.knife === k ? ' (사용 중)' : ''), sub: `손질 성공 구간 ${Math.round(kn.zone * 100)}%`,
        disabled: k === 'sharp' && !S.data.upgrades.knife,
        onPick: () => { S.data.kitchen.knife = k; this.player.act('interact', 0.4); BB.Bus.emit('toast', kn.name + '을(를) 집었습니다.'); },
      }));
      BB.UI.modal({ title: '조리 도구 보관대', desc: '검은강철 칼은 계산대의 시설 업그레이드에서 구입합니다.', items });
    }
    trashMenu() {
      const items = S.uniqueItems().map(({ it, i, n }) => ({ icon: it.id, label: iname(it.id) + ' 1개 버리기', sub: `가방에 ${n}개 · 되돌릴 수 없습니다`, onPick: () => S.removeAt(i) }));
      if (!items.length) return BB.Bus.emit('toast', '가방이 비어 있습니다.');
      BB.UI.modal({ title: '쓰레기통', items });
    }

    // ── 뷔페 진열대 ──
    buffetMax() { return 3 + S.data.upgrades.buffet * 2; }
    buffetMenu() {
      const b = S.data.kitchen.buffet, items = [];
      S.data.inventory.forEach((it, i) => { if (BB.Items[it.id].kind === 'dish') items.push({ icon: it.id, label: `${iname(it.id)} 진열`, sub: BB.QualityName[it.q], disabled: b.length >= this.buffetMax(), onPick: () => { b.push(S.removeAt(i)); this.player.act('interact', 0.35); this.refreshVisuals(); } }); });
      b.forEach((it, i) => items.push({ icon: it.id, label: `${iname(it.id)} 회수`, sub: '진열대에서 가져오기', onPick: () => { if (S.addItem(it.id, it.q)) { b.splice(i, 1); this.refreshVisuals(); } } }));
      if (!items.length) return BB.Bus.emit('toast', `뷔페 진열대가 비어 있습니다. 요리를 들고 오세요. (0/${this.buffetMax()})`);
      BB.UI.modal({ title: '뷔페 진열대', desc: `진열 ${b.length}/${this.buffetMax()} · 주문한 요리가 진열돼 있으면 손님이 직접 가져갑니다.`, items });
    }
    takeFromBuffet(rid) { const b = S.data.kitchen.buffet, i = b.findIndex((it) => it.id === rid); if (i < 0) return null; const it = b.splice(i, 1)[0]; this.refreshVisuals(); return it; }

    // ── 테이블의 빈 접시 ──
    tableHasPlate(key) { return S.data.kitchen.dirty.includes(key); }
    collectPlate(key) {
      if (!S.addItem('dirty_plate', 0)) return;
      const d = S.data.kitchen.dirty, i = d.indexOf(key); if (i >= 0) d.splice(i, 1);
      this.player.act('interact', 0.35); this.refreshVisuals();
    }

    // ── 화면 갱신: 조리 도구·불꽃·진열 요리·빈 접시 ──
    refreshVisuals() {
      const sc = this.scene, st = S.data.stations, ov = this.overlays;
      const stove = this.objs.stove;
      if (stove) {
        const c = BB.Iso.toScreen(stove.o.x + 0.5, stove.o.y + 0.5), base = stove.img.depth + 0.1;
        const burner = (sid, du, tex) => {
          const k = 'ov_' + sid, on = !!st[sid], x = Math.round(c.x + du[0]), y = Math.round(c.y + du[1]);
          if (!ov[k]) { ov[k] = sc.add.image(x, y - 3, tex).setOrigin(0.5, 0.75).setDepth(base + 0.02); ov[k + 'f'] = sc.add.sprite(x, y + 1, 'flame_g').setOrigin(0.5, 0.6).setDepth(base + 0.01).play('flame_g'); }
          ov[k].setVisible(on); ov[k + 'f'].setVisible(on);
        };
        burner('stove_pot', [-6, -25], 'pot_ov'); burner('stove_pan', [7, -19], 'pan_ov');
      }
      const oven = this.objs.oven; if (oven) { oven.img.setTexture(st.oven ? 'oven_on' : 'oven'); sc.setLight('oven', !!st.oven); }
      // 뷔페 진열
      (ov.buffet || []).forEach((i) => i.destroy()); ov.buffet = [];
      const spots = sc.buffetTiles || [];
      S.data.kitchen.buffet.forEach((it, i) => {
        const t = spots[i % spots.length]; if (!t) return;
        const c = BB.Iso.toScreen(t.x + 0.5, t.y + 0.5), k = Math.floor(i / spots.length);
        ov.buffet.push(sc.add.image(Math.round(c.x - 8 + k * 9), Math.round(c.y - 24 + k * 4), 'icon_' + it.id).setDepth(BB.Iso.depth(t.x + 0.5, t.y + 0.5) + 6));
      });
      // 테이블 빈 접시
      (ov.dirty || []).forEach((i) => i.destroy()); ov.dirty = [];
      for (const key of S.data.kitchen.dirty) {
        const [x, y] = key.split(',').map(Number), c = BB.Iso.toScreen(x + 0.5, y + 0.5);
        ov.dirty.push(sc.add.image(Math.round(c.x + 6), Math.round(c.y - ((sc.tableTop && sc.tableTop[key]) || 24)), 'icon_dirty_plate').setDepth(BB.Iso.depth(x + 0.5, y + 0.5) + 6));
      }
    }

    update(dt) {
      if (this.prep) {
        const p = this.prep;
        p.pos += p.dirn * p.speed * dt;
        if (p.pos > 1) { p.pos = 1; p.dirn = -1; } if (p.pos < 0) { p.pos = 0; p.dirn = 1; }
        p.flash *= 0.9;
        BB.UI.prep(p);
      }
      // 조리 진행 막대
      const g = this.bar || (this.bar = this.scene.add.graphics().setDepth(9000));
      g.clear();
      const bars = { stove_pot: ['stove', -12], stove_pan: ['stove', 4], oven: ['oven', -4] };
      for (const sid in bars) {
        const d = S.data.stations[sid], o = this.objs[bars[sid][0]]; if (!d || !o) continue;
        const ph = this.phase(sid), c = BB.Iso.toScreen(o.o.x + 0.5, o.o.y + 0.5);
        const x = Math.round(c.x + bars[sid][1] - 4), y = Math.round(c.y - (sid === 'oven' ? 70 : 52));
        g.fillStyle(0x0b0d16, 1).fillRect(x - 1, y - 1, 18, 5);
        if (ph.p === 'cooking') g.fillStyle(0xe8b44a, 1).fillRect(x, y, Math.round(16 * Math.min(1, d.t / ph.T)), 3);
        else {
          const blink = Math.floor(d.t * 2) % 2;
          g.fillStyle(ph.p === 'burnt' ? 0x3d404b : ph.tq === 3 ? (blink ? 0x7a9040 : 0xa8d060) : ph.tq === 2 ? 0xc0802a : 0xb5463a, 1).fillRect(x, y, 16, 3);
          if (ph.p === 'burnt' || ph.tq === 1) { this.smokeT = (this.smokeT || 0) - dt; if (this.smokeT <= 0) { this.smokeT = 0.35; this.scene.puff(x + 8, y - 4, ph.p === 'burnt'); } }
        }
      }
    }
  };
})();

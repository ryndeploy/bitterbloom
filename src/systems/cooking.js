// 요리 시스템: 식재료 창고, 손질(미니게임), 조리 시설(시간·품질 판정), 쓰레기통
(function () {
  const S = BB.State;
  const iname = (id) => BB.Items[id].name;

  BB.Cooking = class {
    constructor(scene) { this.scene = scene; this.stations = {}; this.prep = null; }

    addStation(id, tool, x, y) {
      const bar = this.scene.add.graphics().setDepth(9000);
      this.stations[id] = { id, tool, x, y, bar, smokeT: 0 };
    }
    data(id) { return S.data.stations[id]; }

    // ── 조리 상태 ──
    phase(id) {
      const d = this.data(id);
      if (!d) return { p: 'idle' };
      const r = BB.Recipes[d.recipe], over = d.t - r.time, W = BB.COOK_WINDOW;
      if (over < 0) return { p: 'cooking', left: Math.ceil(-over), r };
      const tq = over < W.perfect ? 3 : over < W.good ? 2 : over < W.ok ? 1 : 0;
      return { p: tq ? 'ready' : 'burnt', tq, r };
    }
    label(id) {
      const st = this.stations[id], ph = this.phase(id), tn = BB.ToolNames[st.tool];
      if (ph.p === 'idle') return tn + ' · 요리하기';
      if (ph.p === 'cooking') return `${tn} · 조리 중 ${ph.left}초`;
      if (ph.p === 'burnt') return tn + ' · 탄 음식 꺼내기';
      return `${tn} · 꺼내기 (${['', '보통', '좋음', '완벽'][ph.tq]})`;
    }
    use(id) {
      const ph = this.phase(id);
      if (ph.p === 'idle') return this.recipeMenu(id);
      if (ph.p === 'cooking') return BB.Bus.emit('toast', `아직 조리 중입니다. (${ph.left}초)`);
      this.take(id);
    }
    have(ing) {
      const inv = S.data.inventory.map((it) => it.id);
      return ing.every((id) => { const i = inv.indexOf(id); if (i < 0) return false; inv.splice(i, 1); return true; });
    }
    recipeMenu(id) {
      const tool = this.stations[id].tool;
      const items = Object.entries(BB.Recipes).filter(([, r]) => r.tool === tool).map(([rid, r]) => ({
        icon: rid, label: iname(rid),
        sub: r.ing.map(iname).join(' + ') + ` · ${r.time}초 · ${r.price}냥`,
        disabled: !this.have(r.ing),
        onPick: () => this.start(id, rid),
      }));
      BB.UI.modal({ title: BB.ToolNames[tool], desc: '손질한 재료가 가방에 있어야 합니다. 완성 직후 꺼낼수록 품질이 높습니다.', items });
    }
    start(id, rid) {
      const r = BB.Recipes[rid];
      if (!this.have(r.ing)) return;
      let qs = 0;
      for (const ing of r.ing) { const i = S.findItem(ing); qs += S.data.inventory[i].q; S.removeAt(i); }
      S.data.stations[id] = { recipe: rid, t: 0, ingQ: qs / r.ing.length };
      BB.Bus.emit('toast', `${iname(rid)} 조리를 시작했습니다.`);
      BB.Bus.emit('cook', { id, rid });
      S.save();
    }
    take(id) {
      const ph = this.phase(id), d = this.data(id);
      if (S.invFull()) return BB.Bus.emit('toast', '가방이 가득 찼습니다.');
      if (ph.p === 'burnt') { S.addItem('burnt', 0); BB.Bus.emit('toast', '음식이 타버렸습니다...'); }
      else {
        const q = Math.max(1, ph.tq - (d.ingQ < 1.5 ? 1 : 0));
        S.addItem(d.recipe, q);
        BB.Bus.emit('toast', `${iname(d.recipe)} 완성! 품질: ${BB.QualityName[q]}`);
      }
      delete S.data.stations[id];
      S.save();
    }

    // ── 식재료 창고 ──
    pantryMenu() {
      const raws = Object.keys(BB.Items).filter((k) => BB.Items[k].kind === 'raw');
      const items = [];
      for (const k of raws) {
        const n = S.data.pantry[k] || 0;
        items.push({ icon: k, label: `${iname(k)} 꺼내기`, sub: `재고 ${n}개`, disabled: n <= 0, keep: true, onPick: () => { if (S.addItem(k, 2)) { S.data.pantry[k]--; S.save(); } } });
      }
      for (const k of raws) {
        const cost = BB.Items[k].price * 3;
        items.push({ icon: k, label: `${iname(k)} 3개 보충`, sub: `${cost}냥`, disabled: S.data.money < cost, keep: true, onPick: () => {
          if (S.data.money < cost) return;
          S.addMoney(-cost, iname(k) + ' 구매'); S.data.pantry[k] = (S.data.pantry[k] || 0) + 3; S.save();
        } });
      }
      BB.UI.modal({ title: '식재료 창고', desc: () => `보유 자금 ${S.data.money}냥 · 가방 ${S.data.inventory.length}/${S.data.invMax}`, items });
    }

    // ── 손질 ──
    prepMenu() {
      const items = [];
      S.data.inventory.forEach((it, i) => {
        const def = BB.Items[it.id];
        if (def.prep) items.push({ icon: it.id, label: iname(it.id) + ' 손질', sub: '→ ' + iname(def.prep), onPick: () => this.startPrep(i) });
      });
      if (!items.length) return BB.Bus.emit('toast', '손질할 원재료가 가방에 없습니다. 창고에서 꺼내세요.');
      BB.UI.modal({ title: '손질대', desc: '표시가 초록 구간에 있을 때 E(또는 스페이스)를 눌러 칼질합니다.', items });
    }
    startPrep(i) {
      const it = S.data.inventory[i];
      this.prep = { idx: i, id: it.id, pos: 0, dirn: 1, speed: 1.25, chops: 0, clean: 0, need: 5, zone: this.newZone(), flash: 0 };
      this.scene.player.locked = true;
      BB.UI.prep(this.prep);
    }
    newZone() { const w = 0.2; const c = 0.15 + Math.random() * 0.7; return [c - w / 2, c + w / 2]; }
    chop() {
      const p = this.prep; if (!p) return;
      const hit = p.pos >= p.zone[0] && p.pos <= p.zone[1];
      p.chops++; if (hit) p.clean++;
      p.flash = hit ? 1 : -1;
      p.zone = this.newZone(); p.speed += 0.12;
      this.scene.cameras.main.shake(60, hit ? 0.002 : 0.004);
      if (p.chops >= p.need) {
        const q = p.clean >= 4 ? 2 : 1;
        S.removeAt(S.data.inventory.findIndex((x) => x.id === p.id));
        S.addItem(BB.Items[p.id].prep, q);
        BB.Bus.emit('toast', `${iname(BB.Items[p.id].prep)} 완료 — ${q === 2 ? '깔끔한 손질' : '거친 손질'} (${p.clean}/${p.need})`);
        this.prep = null; this.scene.player.locked = false; BB.UI.prep(null); S.save();
      }
    }
    cancelPrep() { if (this.prep) { this.prep = null; this.scene.player.locked = false; BB.UI.prep(null); } }

    // ── 쓰레기통 ──
    trashMenu() {
      const items = S.data.inventory.map((it, i) => ({ icon: it.id, label: iname(it.id) + ' 버리기', sub: it.id === 'burnt' ? '' : '되돌릴 수 없습니다', onPick: () => S.removeAt(i) }));
      if (!items.length) return BB.Bus.emit('toast', '가방이 비어 있습니다.');
      BB.UI.modal({ title: '쓰레기통', items });
    }

    update(dt) {
      if (this.prep) {
        const p = this.prep;
        p.pos += p.dirn * p.speed * dt;
        if (p.pos > 1) { p.pos = 1; p.dirn = -1; } if (p.pos < 0) { p.pos = 0; p.dirn = 1; }
        p.flash *= 0.9;
        BB.UI.prep(p);
      }
      for (const id in this.stations) {
        const st = this.stations[id], d = this.data(id);
        st.bar.clear();
        if (!d) continue;
        d.t += dt;
        const ph = this.phase(id), c = BB.Iso.toScreen(st.x + 0.5, st.y + 0.5);
        const x = Math.round(c.x - 12), y = Math.round(c.y - 58);
        st.bar.fillStyle(0x0b0d16, 1).fillRect(x - 1, y - 1, 26, 6);
        if (ph.p === 'cooking') st.bar.fillStyle(0xe8b44a, 1).fillRect(x, y, Math.round(24 * (d.t / ph.r.time)), 4);
        else {
          const blink = Math.floor(d.t * 4) % 2;
          const col = ph.p === 'burnt' ? 0x3d404b : ph.tq === 3 ? (blink ? 0x7a9040 : 0xa8d060) : ph.tq === 2 ? 0xc0802a : 0xb5463a;
          st.bar.fillStyle(col, 1).fillRect(x, y, 24, 4);
          if (ph.p === 'burnt' || ph.tq === 1) {
            st.smokeT -= dt;
            if (st.smokeT <= 0) { st.smokeT = 0.25; this.scene.puff(c.x + (Math.random() * 16 - 8), c.y - 30, ph.p === 'burnt'); }
          }
        }
      }
    }
  };
})();

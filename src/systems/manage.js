// 경영 · 생활 메뉴: 계산대(장부·업그레이드·인테리어) · 일일 정산 · 집(침대·옷장·책상·상자) · 시장 노점
(function () {
  const S = BB.State, T = () => BB.Time;
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const lines = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}냥`).join(' · ') || '없음';

  BB.Manage = class {
    constructor(scene) { this.scene = scene; }
    get player() { return this.scene.player; }

    // ── 계산대 ──
    registerMenu() {
      const d = S.data, t = d.ledger.today;
      BB.UI.modal({
        title: '계산대', desc: `오늘 수입 ${sum(t.income)}냥 · 지출 ${sum(t.expense)}냥 · 평판 ${Math.round(d.reputation)} · 분위기 ${this.scene.customers ? this.scene.customers.ambience() : 0}`,
        items: [
          { label: '장부 보기', sub: '오늘과 지난 날의 수입·지출', onPick: () => this.ledgerMenu() },
          { label: '시설 업그레이드', sub: '주방 화력 · 저장고 · 테이블 · 간판 등', onPick: () => this.upgradeMenu() },
          { label: '인테리어 상점', sub: '가구와 장식 구입 (보관함으로)', onPick: () => this.decorShop(this.scene.mapId) },
          { label: '홀 꾸미기', sub: '보관 중인 장식을 배치하거나 치우기', onPick: () => this.placeMenu(this.scene.mapId) },
          { label: '가게 돈 ↔ 개인 지갑', sub: () => `가게 ${S.data.money}냥 · 지갑 ${S.data.wallet}냥`, onPick: () => this.transferMenu() },
        ],
      });
    }
    transferMenu() {
      const d = S.data, items = [];
      for (const n of [10, 50]) items.push({ label: `지갑으로 ${n}냥 가져가기`, sub: '가게 장부에 개인 인출로 기록', disabled: d.money < n, keep: true, onPick: () => { S.transfer(n); BB.Audio && BB.Audio.sfx('pay'); } });
      for (const n of [10, 50]) items.push({ label: `가게에 ${n}냥 넣기`, sub: '개인 지갑에서 가게 자금으로', disabled: d.wallet < n, keep: true, onPick: () => { S.transfer(-n); BB.Audio && BB.Audio.sfx('pay'); } });
      BB.UI.modal({ title: '가게 돈 ↔ 개인 지갑', desc: () => `가게 자금 ${S.data.money}냥 · 개인 지갑 ${S.data.wallet}냥. 가게 자금은 재료·시설·홀 인테리어에, 지갑은 집 가구·치료비에 씁니다.`, items, reopen: () => this.transferMenu() });
    }
    ledgerMenu() {
      const d = S.data, t = d.ledger.today, items = [];
      items.push({ label: `${d.day}일째 (오늘)`, sub: `수입: ${lines(t.income)} / 지출: ${lines(t.expense)}`, disabled: false, onPick: () => this.ledgerMenu() , keep: true });
      d.ledger.history.slice().reverse().slice(0, 10).forEach((h) => items.push({ label: `${h.day}일째 · 순이익 ${h.net >= 0 ? '+' : ''}${h.net}냥 · 손님 ${h.served}명`, sub: `수입: ${lines(h.income)} / 지출: ${lines(h.expense)}`, keep: true, onPick: () => {} }));
      BB.UI.modal({ title: '장부', desc: `누적 수입 ${d.stats.earned}냥 · 누적 지출 ${d.stats.spent}냥 · 서빙 ${d.stats.served} · 떠난 손님 ${d.stats.left}`, items });
    }
    upgradeMenu() {
      const d = S.data;
      const items = Object.entries(BB.Upgrades).map(([k, u]) => {
        const lvl = d.upgrades[k], max = u.cost.length, cost = u.cost[lvl];
        return { label: `${u.name} ${'■'.repeat(lvl)}${'□'.repeat(max - lvl)}`, sub: lvl >= max ? `${u.desc} · 최대 단계` : `${u.desc} · ${cost}냥`, disabled: lvl >= max || d.money < cost, keep: true, onPick: () => this.buyUpgrade(k) };
      });
      BB.UI.modal({ title: '시설 업그레이드', desc: () => `보유 ${S.data.money}냥`, items, reopen: () => this.upgradeMenu() });
    }
    buyUpgrade(k) {
      const d = S.data, u = BB.Upgrades[k], cost = u.cost[d.upgrades[k]];
      if (cost == null || d.money < cost) return;
      S.addMoney(-cost, u.name, '시설 투자'); d.upgrades[k]++;
      if (k === 'bag') d.invMax = 8 + 2 * d.upgrades.bag;
      BB.Bus.emit('toast', `${u.name} 완료!`); BB.Bus.emit('inv');
      if (k === 'tables' && this.scene.map.restaurant) this.scene.rebuildSoon = true;
    }
    decorShop(map) {
      const kind = BB.Maps[map] && BB.Maps[map].restaurant ? 'restaurant' : map;   // 식당 맵들은 같은 장식 목록
      const home = map === 'home', purse = () => (home ? S.data.wallet : S.data.money);
      const items = Object.entries(BB.Decor).filter(([, v]) => v.maps.includes(kind)).map(([k, v]) => ({
        icon: null, label: `${v.name} · ${v.price}냥`, sub: `분위기 +${v.amb}${v.light ? ' · 조명' : ''}${v.sit ? ' · 앉을 수 있음' : ''} · 보관 ${S.data.decorStock[k] || 0}개`,
        disabled: purse() < v.price, keep: true,
        onPick: () => {
          if (home) S.addWallet(-v.price, v.name + ' 구입'); else S.addMoney(-v.price, v.name + ' 구입', '인테리어');
          S.data.decorStock[k] = (S.data.decorStock[k] || 0) + 1; BB.Audio && BB.Audio.sfx('pay');
          BB.Bus.emit('toast', `${v.name}을(를) 샀습니다. 꾸미기 메뉴에서 배치하세요.`);
        },
      }));
      BB.UI.modal({ title: home ? '가구 카탈로그' : '인테리어 상점', desc: () => (home ? `개인 지갑 ${S.data.wallet}냥 (집 가구는 지갑에서 냅니다)` : `가게 자금 ${S.data.money}냥`), items, reopen: () => this.decorShop(map) });
    }
    placeMenu(map) {
      if (this.scene.mapId !== map) return BB.Bus.emit('toast', '그 장소에 있을 때만 꾸밀 수 있습니다.');
      const items = [], kind = BB.Maps[map] && BB.Maps[map].restaurant ? 'restaurant' : map;
      S.data.decor[map] = S.data.decor[map] || [];
      for (const [k, n] of Object.entries(S.data.decorStock)) if (n > 0 && BB.Decor[k] && BB.Decor[k].maps.includes(kind)) items.push({ label: `${BB.Decor[k].name} 배치 (${n}개)`, sub: '마우스로 칸 선택 · 클릭/E 배치 · Esc 취소', onPick: () => this.scene.placer.begin(k) });
      S.data.decor[map].forEach((p, i) => items.push({ label: `${BB.Decor[p.type].name} 치우기`, sub: `(${p.x}, ${p.y}) → 보관함`, onPick: () => this.scene.placer.remove(i) }));
      if (!items.length) return BB.Bus.emit('toast', '배치할 장식이 없습니다. 먼저 구입하세요.');
      BB.UI.modal({ title: map === 'home' ? '집 꾸미기' : '홀 꾸미기', desc: '통로를 막는 곳에는 놓을 수 없습니다.', items });
    }

    // ── 일일 정산 ──
    settlement(s) {
      BB.UI.modal({
        title: `${s.day}일째 정산`, desc: `${S.data.day}일째 아침이 밝았습니다. 오늘의 일: ${S.data.dailyEvent ? S.data.dailyEvent.name + ' — ' + S.data.dailyEvent.desc : '없음'}`,
        items: [
          { label: `수입 ${sum(s.income)}냥`, sub: lines(s.income), onPick: () => {} },
          { label: `지출 ${sum(s.expense)}냥`, sub: lines(s.expense), onPick: () => {} },
          { label: `순이익 ${s.net >= 0 ? '+' : ''}${s.net}냥`, sub: `누적 서빙 ${s.served}명 · 시장 재고가 새로 들어왔습니다`, onPick: () => {} },
        ],
      });
    }

    // ── 집 ──
    bedMenu() {
      BB.UI.modal({
        title: '침대', desc: `지금 ${T().clock()} (${T().phase()}) · 피로 ${Math.round(S.data.fatigue)}/100. 시간은 현실 시계를 따르므로 자도 시간이 건너뛰지 않습니다. 쉬면 피로가 회복되고 자동 저장됩니다.`,
        items: [
          { label: '푹 자기', sub: '피로를 모두 회복', onPick: () => this.sleep(100, 2200) },
          { label: '잠깐 눈 붙이기', sub: '피로 -35', onPick: () => this.sleep(35, 1000) },
        ],
      });
    }
    sleep(amount, ms) {
      const sc = this.scene;
      sc.busy = true; BB.Audio && BB.Audio.sfx('sleep');
      sc.cameras.main.fade(500, 0, 0, 0, true);
      sc.time.delayedCall(500 + ms, () => {
        T().sleep(amount);
        sc.cameras.main.fadeIn(600, 0, 0, 0); sc.busy = false;
        BB.Bus.emit('toast', `개운하게 일어났습니다. 피로 ${Math.round(S.data.fatigue)}`);
      });
    }
    wardrobeMenu() {
      const items = BB.HeroOutfits.map((o, i) => ({ label: o.name + (S.data.player.outfit === i ? ' (입는 중)' : ''), disabled: S.data.player.outfit === i, onPick: () => {
        S.data.player.outfit = i; this.scene.rebuildPlayerLook(); this.player.act('interact', 0.4); BB.Bus.emit('toast', o.name + '(으)로 갈아입었습니다.');
      } }));
      BB.UI.modal({ title: '옷장', desc: '작업복을 고릅니다.', items });
    }
    deskMenu() {
      BB.UI.modal({ title: '책상', desc: '촛불 아래 장부와 가구 카탈로그가 놓여 있습니다.', items: [
        { label: '장부 기록 보기', sub: '날짜별 수입과 지출', onPick: () => this.ledgerMenu() },
        { label: '가구 카탈로그', sub: '집에 들일 가구를 주문', onPick: () => this.decorShop('home') },
        { label: '집 꾸미기', sub: '가구 배치 · 치우기', onPick: () => this.placeMenu('home') },
      ] });
    }
    chestMenu() {
      const box = S.data.homeChest, cap = 20, items = [];
      S.uniqueItems().forEach(({ it, n }) => items.push({ icon: it.id, label: `${BB.Items[it.id].name} 넣기`, sub: `가방에 ${n}개`, disabled: box.length >= cap, keep: true, onPick: () => { const i = S.data.inventory.findIndex((x) => x.id === it.id && x.q === it.q); if (i >= 0) box.push(S.removeAt(i)); } }));
      box.forEach((it, i) => items.push({ icon: it.id, label: `${BB.Items[it.id].name} 꺼내기`, keep: true, disabled: !S.canAdd(it.id, it.q), onPick: () => { if (S.addItem(it.id, it.q)) box.splice(i, 1); } }));
      if (!items.length) return BB.Bus.emit('toast', '상자도 가방도 비어 있습니다.');
      this.player.act('interact', 0.3);
      BB.UI.modal({ title: '보관 상자', desc: `보관 ${box.length}/${cap}`, items, reopen: () => this.chestMenu() });
    }

    // ── 노점상 로웬과 대화 ──
    vendorTalk() {
      const d = S.data, n = d.npcs.vendor || (d.npcs.vendor = { met: false, talks: 0, affinity: 0 }), T0 = T(), ev = d.dailyEvent && d.dailyEvent.id;
      const open = T0.isOpenHours('market');
      let lines;
      if (!n.met) lines = ['어이, 새 얼굴이네. 비터블룸 식당 불을 다시 켠 사람이 당신이야?', '나는 로웬. 이 골목에서 재료를 판 지 꽤 됐지.', `장은 ${T0.hoursLabel('market')}에 열어. 산 물건은 식당 냉장고랑 선반으로 바로 보내 줄게.`];
      else if (!open) lines = ['오늘 장사는 끝났어. 내일 아침에 다시 와.', `노점은 ${T0.hoursLabel('market')}에 열어.`];
      else if (ev === 'sale') lines = ['오늘은 떨이야! 전부 3할 싸게 주지.'];
      else if (ev === 'rare') lines = ['강 건너 사냥꾼들이 고기랑 생선을 잔뜩 넘겼어. 오늘 아니면 못 사.'];
      else if (ev === 'rain') lines = ['비 오는 날엔 다들 따뜻한 국물을 찾지. 쓴뿌리 수프 어때?'];
      else lines = [['쓴꽃잎은 쓰지만 고기 비린내를 싹 잡아 줘.', '그늘 버섯은 습한 날에 더 향이 좋아.', '당신 가게 굴뚝에서 연기 나는 걸 보니 골목이 살아난 것 같아.', `요즘 평판이 ${d.reputation >= 60 ? '좋던데? 손님들이 당신 얘길 하더라.' : '아직은 그저 그래. 꾸준히 하면 돼.'}`][n.talks % 4]];
      const first = n.lastDay !== d.day;
      n.met = true; n.talks++; if (first) { n.affinity = Math.min(100, n.affinity + 2); n.lastDay = d.day; }
      d.stats.talked = (d.stats.talked || 0) + 1; BB.Bus.emit('stats');
      BB.Audio && BB.Audio.sfx('npc');
      BB.UI.say({ name: '로웬', role: '골목 노점상', portrait: 'vendor', lines, then: () => open && this.marketMenu() });
    }

    // ── 시장 노점 ──
    marketMenu() {
      if (!T().isOpenHours('market')) return BB.Bus.emit('toast', `노점은 문을 닫았습니다. (영업 ${T().hoursLabel('market')})`);
      const d = S.data, mul = T().priceMul(), stock = d.market.stock, items = [];
      const room = (store) => BB.Kitchen.prototype.capacity.call(null) - sum(d.storage[store]);
      for (const k of Object.keys(stock)) {
        const it = BB.Items[k], price = Math.max(1, Math.round(it.price * mul));
        for (const n of [1, 5]) items.push({ icon: k, label: `${it.name} ×${n} · ${price * n}냥`, sub: `재고 ${stock[k]} · ${it.store === 'fridge' ? '냉장고' : '선반'}로 배달 (빈 칸 ${room(it.store)})`,
          disabled: stock[k] < n || d.money < price * n || room(it.store) < n, keep: true,
          onPick: () => { S.addMoney(-price * n, `${it.name} ×${n}`, '식재료'); stock[k] -= n; d.storage[it.store][k] = (d.storage[it.store][k] || 0) + n; d.stats.bought = (d.stats.bought || 0) + 1; BB.Audio && BB.Audio.sfx('pay'); BB.Bus.emit('stats'); } });
      }
      BB.UI.modal({ title: '쓴꽃 골목 노점', desc: () => `가게 자금 ${S.data.money}냥${mul < 1 ? ' · 오늘 30% 할인!' : ''} · 산 재료는 식당 냉장고·선반으로 배달됩니다. 재고는 매일 아침 바뀝니다.`, items, reopen: () => this.marketMenu() });
    }
  };
})();

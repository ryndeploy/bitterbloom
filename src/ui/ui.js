// HTML UI 레이어: HUD · 인벤토리 · 상호작용 안내 · 메뉴 · 손질 미니게임 · 알림
(function () {
  const S = BB.State;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (id) => `<img class="ico" src="${BB.IconURL[id] || ''}" alt="">`;
  const stars = (q) => '★'.repeat(q) + '☆'.repeat(3 - q);

  let scene = null, modalState = null, closedAt = 0, paused = false;

  const UI = (BB.UI = {
    attach(sc) { scene = sc; UI.hud(); UI.inv(); UI.layout(); },
    blocking() { return !!modalState || paused || !!$('title').dataset.on; },
    justClosed() { return performance.now() - closedAt < 180; },

    // 캔버스 위치에 UI 레이어를 맞춘다
    layout() {
      const cv = document.querySelector('#game canvas'); if (!cv) return;
      const r = cv.getBoundingClientRect(), ui = $('ui');
      Object.assign(ui.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      ui.style.setProperty('--z', (r.width / BB.VIEW_W).toFixed(3));
    },
    toUi(wx, wy) {
      const cam = scene.cameras.main, z = $('ui').getBoundingClientRect().width / BB.VIEW_W;
      return { x: (wx - cam.scrollX) * z, y: (wy - cam.scrollY) * z };
    },

    hud() {
      const d = S.data;
      $('hud').innerHTML = `
        <div class="row"><b>${d.day}일째</b><span class="chip ${d.open ? 'on' : ''}">${d.open ? '영업 중' : '준비 중'}</span></div>
        <div class="row">${icon('coin')}<b id="money">${d.money}</b>냥</div>
        <div class="row rep"><span>평판</span><i><em style="width:${d.reputation}%"></em></i><small>${Math.round(d.reputation)}</small></div>
        <div class="row dim">서빙 ${d.stats.served} · 떠남 ${d.stats.left}</div>`;
    },
    inv() {
      const d = S.data; let h = '';
      for (let i = 0; i < d.invMax; i++) {
        const it = d.inventory[i];
        h += `<div class="slot" title="${it ? esc(BB.Items[it.id].name) : ''}">${it ? icon(it.id) + (BB.Items[it.id].kind === 'dish' ? `<s class="q">${stars(it.q)}</s>` : BB.Items[it.id].kind === 'prep' ? `<s class="q">${it.q === 2 ? '깔끔' : '거침'}</s>` : '') : ''}</div>`;
      }
      $('inv').innerHTML = h;
      const last = d.inventory[d.inventory.length - 1];
      $('invname').textContent = d.inventory.length ? `가방 ${d.inventory.length}/${d.invMax}` : '가방이 비어 있음';
      if (last) $('invname').textContent += ` · 최근: ${BB.Items[last.id].name}`;
    },
    prompt(label, wx, wy) {
      const el = $('prompt');
      if (!label) { el.hidden = true; return; }
      const p = UI.toUi(wx, wy);
      el.hidden = false; el.innerHTML = `<kbd>E</kbd>${esc(label)}`;
      el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -100%)`;
    },
    toast(msg) {
      const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg;
      $('toasts').prepend(el);
      while ($('toasts').children.length > 3) $('toasts').lastChild.remove();
      setTimeout(() => el.classList.add('out'), 2600); setTimeout(() => el.remove(), 3100);
    },
    float(text, wx, wy, cls) {
      const p = UI.toUi(wx, wy), el = document.createElement('div');
      el.className = 'float ' + (cls || ''); el.textContent = text;
      el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
      $('ui').appendChild(el); setTimeout(() => el.remove(), 1500);
    },

    // 목록형 메뉴. item: {icon,label,sub,disabled,onPick,keep}
    modal(cfg) { modalState = cfg; UI.renderModal(); },
    renderModal() {
      const m = modalState, el = $('modal');
      if (!m) { el.hidden = true; return; }
      const desc = typeof m.desc === 'function' ? m.desc() : m.desc;
      const items = typeof m.items === 'function' ? m.items() : m.items;
      el.hidden = false;
      el.innerHTML = `<div class="panel"><header><h2>${esc(m.title)}</h2><button class="x" data-close>닫기 Esc</button></header>
        ${desc ? `<p class="desc">${esc(desc)}</p>` : ''}
        <div class="list">${items.map((it, i) => `<button class="opt" data-i="${i}" ${it.disabled ? 'disabled' : ''}>
          <span class="num">${i < 9 ? i + 1 : ''}</span>${it.icon ? icon(it.icon) : ''}<span class="t"><b>${esc(it.label)}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span></button>`).join('')}</div></div>`;
      m._items = items;
    },
    pick(i) {
      const m = modalState; if (!m) return;
      const it = m._items[i]; if (!it || it.disabled) return;
      if (!it.keep) UI.closeModal();
      it.onPick();
      if (it.keep && modalState) {
        // 재고/자금 변화에 따라 비활성 상태를 다시 계산하도록 메뉴를 새로 연다
        const reopen = scene && m.title === '식재료 창고';
        if (reopen) scene.cooking.pantryMenu(); else UI.renderModal();
      }
    },
    closeModal() { modalState = null; closedAt = performance.now(); UI.renderModal(); },

    prep(p) {
      const el = $('prep');
      if (!p) { el.hidden = true; return; }
      el.hidden = false;
      el.innerHTML = `<h3>${icon(p.id)} ${esc(BB.Items[p.id].name)} 손질</h3>
        <div class="track ${p.flash > 0.3 ? 'hit' : p.flash < -0.3 ? 'miss' : ''}"><span class="zone" style="left:${p.zone[0] * 100}%;width:${(p.zone[1] - p.zone[0]) * 100}%"></span><span class="mark" style="left:${p.pos * 100}%"></span></div>
        <div class="chops">${Array.from({ length: p.need }, (_, i) => `<i class="${i < p.chops ? 'done' : ''}"></i>`).join('')}<span>깔끔 ${p.clean}/${p.chops}</span></div>
        <p><kbd>E</kbd>/<kbd>Space</kbd> 칼질 · <kbd>Esc</kbd> 그만두기</p>`;
    },

    pauseMenu() {
      paused = true;
      $('pause').hidden = false;
      $('pause').innerHTML = `<div class="panel"><header><h2>일시정지</h2></header>
        <div class="list">
          <button class="opt" data-act="resume"><span class="t"><b>계속하기</b></span></button>
          <button class="opt" data-act="save"><span class="t"><b>저장하기</b><small>자동 저장도 5초마다 진행됩니다</small></span></button>
          <button class="opt" data-act="new"><span class="t"><b>새 게임</b><small>현재 진행이 지워집니다</small></span></button>
        </div>
        <p class="desc">WASD 이동 · E 상호작용 · Esc 메뉴<br>창고에서 재료를 꺼내 손질대에서 손질하고, 솥·그릴·화덕에서 요리합니다. 표지판으로 영업을 시작하면 손님이 옵니다.</p></div>`;
    },
    closePause() { paused = false; $('pause').hidden = true; closedAt = performance.now(); },

    tick() {
      if (modalState && typeof modalState.desc === 'function') {
        const d = $('modal').querySelector('.desc'); if (d) d.textContent = modalState.desc();
      }
    },
  });

  // 이벤트 연결
  BB.Bus.on('toast', UI.toast);
  BB.Bus.on('inv', () => UI.inv());
  for (const ev of ['money', 'rep', 'open', 'order']) BB.Bus.on(ev, () => UI.hud());
  BB.Bus.on('money', (amt) => { const el = $('money'); if (el) { el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); } });

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-i],[data-close],[data-act]'); if (!t) return;
    if (t.dataset.close !== undefined) return UI.closeModal();
    if (t.dataset.i !== undefined) return UI.pick(+t.dataset.i);
    const a = t.dataset.act;
    if (a === 'resume') UI.closePause();
    if (a === 'save') { S.save(); UI.toast('저장했습니다.'); UI.closePause(); }
    if (a === 'new') {
      if (t.dataset.confirm) { S.reset(); location.reload(); }
      else { t.dataset.confirm = 1; t.querySelector('b').textContent = '정말 새로 시작할까요? 한 번 더 누르세요'; }
    }
  });
  document.addEventListener('keydown', (e) => {
    if (modalState) {
      if (e.key === 'Escape' || e.key === 'e' || e.key === 'E') { UI.closeModal(); e.stopImmediatePropagation(); }
      else if (/^[1-9]$/.test(e.key)) UI.pick(+e.key - 1);
    } else if (paused && e.key === 'Escape') { UI.closePause(); e.stopImmediatePropagation(); }
  }, true);
  window.addEventListener('resize', () => setTimeout(UI.layout, 30));
})();

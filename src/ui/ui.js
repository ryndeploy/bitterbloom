// HTML UI 레이어: HUD · 가방 · 상호작용 안내 · 목록 메뉴 · 손질 미니게임 · 알림 · Esc 메뉴(저장/불러오기/설정) · 타이틀
(function () {
  const S = BB.State;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (id) => (BB.IconURL && BB.IconURL[id] ? `<img class="ico" src="${BB.IconURL[id]}" alt="">` : '');
  const stars = (q) => '★'.repeat(q) + '☆'.repeat(3 - q);
  const two = (n) => String(n).padStart(2, '0');
  const fmtDate = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`; };
  const fmtPlay = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h}시간 ${m}분` : `${m}분`; };
  const MAPNAME = (id) => (BB.Maps[id] ? BB.Maps[id].name : id);

  let scene = null, modalState = null, closedAt = 0, menuView = null, lastHud = '';

  const UI = (BB.UI = {
    attach(sc) { scene = sc; UI.applySettings(); UI.hud(true); UI.inv(); UI.layout(); },
    titleOn() { return !!$('title').dataset.on; },
    paused() { return !!menuView || UI.titleOn(); },
    blocking() { return !!modalState || UI.paused(); },
    justClosed() { return performance.now() - closedAt < 180; },

    applySettings() {
      const ui = $('ui'), s = S.settings.ui;
      ui.classList.toggle('small', s < 0.95); ui.classList.toggle('large', s > 1.05);
    },
    // 캔버스 위치에 UI 레이어를 맞춘다
    layout() {
      const cv = document.querySelector('#game canvas'); if (!cv) return;
      const r = cv.getBoundingClientRect(), ui = $('ui');
      Object.assign(ui.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    },
    toUi(wx, wy) {
      const cam = scene.cameras.main, z = $('ui').getBoundingClientRect().width / BB.VIEW_W;
      return { x: (wx - cam.scrollX) * z, y: (wy - cam.scrollY) * z };
    },

    hud(force) {
      const d = S.data, T = BB.Time;
      const openTxt = d.open ? '영업 중' : T.isOpenHours('restaurant') ? '준비 중' : '영업 전';
      const fat = Math.round(d.fatigue), ev = d.dailyEvent;
      const h = `<div class="row"><b>${d.day}일째</b><span class="clock">${T.clock()}</span><span class="ph">${T.phase()}</span><span class="chip ${d.open ? 'on' : ''}">${openTxt}</span></div>
        <div class="row">${icon('coin')}<b id="money">${d.money}</b><span class="lbl">평판</span><i class="bar"><em style="width:${d.reputation}%"></em></i><span class="lbl">피로</span><i class="bar fat ${fat >= 75 ? 'hi' : ''}"><em style="width:${fat}%"></em></i></div>
        <div class="row dim">${esc(scene ? MAPNAME(scene.mapId) : '')}${ev ? ' · ' + esc(ev.name) : ''}</div>`;
      if (h !== lastHud || force) { $('hud').innerHTML = h; lastHud = h; }
    },
    inv() {
      const d = S.data; let h = '';
      for (let i = 0; i < d.invMax; i++) {
        const it = d.inventory[i], def = it && BB.Items[it.id];
        h += `<div class="slot" title="${it ? esc(def.name) : ''}">${it ? icon(it.id) + (def.kind === 'dish' ? `<s class="q">${stars(it.q)}</s>` : def.kind === 'prep' ? `<s class="q">${it.q === 2 ? '깔끔' : '거침'}</s>` : '') : ''}</div>`;
      }
      $('inv').innerHTML = h;
      const last = d.inventory[d.inventory.length - 1];
      $('invname').textContent = (d.inventory.length ? `가방 ${d.inventory.length}/${d.invMax}` : '가방이 비어 있음') + (last ? ` · ${BB.Items[last.id].name}` : '');
    },
    prompt(label, wx, wy) {
      const el = $('prompt');
      if (!label) { el.hidden = true; return; }
      const p = UI.toUi(wx, wy);
      el.hidden = false;
      const html = `<kbd>E</kbd>${esc(label)}`; if (el._h !== html) { el.innerHTML = html; el._h = html; }
      el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -100%)`;
    },
    toast(msg) {
      const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg;
      $('toasts').prepend(el);
      while ($('toasts').children.length > 3) $('toasts').lastChild.remove();
      setTimeout(() => el.classList.add('out'), 2600); setTimeout(() => el.remove(), 3100);
    },
    float(text, wx, wy, cls) {
      if (!scene) return;
      const p = UI.toUi(wx, wy), el = document.createElement('div');
      el.className = 'float ' + (cls || ''); el.textContent = text;
      el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
      $('ui').appendChild(el); setTimeout(() => el.remove(), 1500);
    },
    saveMark(reason) {
      const el = $('savemark'); el.textContent = `저장됨${reason ? ' · ' + reason : ''}`; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    },

    // 목록형 메뉴. cfg: {title, desc(문자/함수), items[{icon,label,sub,disabled,onPick,keep}], reopen, onClose}
    modal(cfg) { modalState = cfg; UI.renderModal(); },
    renderModal() {
      const m = modalState, el = $('modal');
      if (!m) { el.hidden = true; return; }
      const desc = typeof m.desc === 'function' ? m.desc() : m.desc;
      el.hidden = false;
      el.innerHTML = `<div class="panel"><header><h2>${esc(m.title)}</h2><button class="x" data-close>닫기 Esc</button></header>
        ${desc ? `<p class="desc">${esc(desc)}</p>` : ''}
        <div class="list">${m.items.map((it, i) => `<button class="opt" data-i="${i}" ${it.disabled ? 'disabled' : ''}>
          <span class="num">${i < 9 ? i + 1 : ''}</span>${it.icon ? icon(it.icon) : ''}<span class="t"><b>${esc(it.label)}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span></button>`).join('')}</div></div>`;
    },
    pick(i) {
      const m = modalState; if (!m) return;
      const it = m.items[i]; if (!it || it.disabled) return;
      if (!it.keep) UI.closeModal();
      it.onPick();
      if (it.keep && modalState === m) { if (m.reopen) m.reopen(); else UI.renderModal(); }
    },
    closeModal() { const m = modalState; modalState = null; closedAt = performance.now(); UI.renderModal(); m && m.onClose && m.onClose(); },
    modalOpen() { return !!modalState; },

    prep(p) {
      const el = $('prep');
      if (!p) { el.hidden = true; return; }
      el.hidden = false;
      el.innerHTML = `<h3>${icon(p.id)} ${esc(BB.Items[p.id].name)} 손질</h3>
        <div class="track ${p.flash > 0.3 ? 'hit' : p.flash < -0.3 ? 'miss' : ''}"><span class="zone" style="left:${p.zone[0] * 100}%;width:${(p.zone[1] - p.zone[0]) * 100}%"></span><span class="mark" style="left:${p.pos * 100}%"></span></div>
        <div class="chops">${Array.from({ length: p.need }, (_, i) => `<i class="${i < p.chops ? 'done' : ''}"></i>`).join('')}<span>깔끔 ${p.clean}/${p.chops}</span></div>
        <p><kbd>E</kbd>/<kbd>Space</kbd> 칼질 · <kbd>Esc</kbd> 그만두기</p>`;
    },

    // ── Esc 메뉴 ──
    menu(view = 'main') { menuView = view; UI.renderMenu(); },
    closeMenu() { menuView = null; $('menu').hidden = true; closedAt = performance.now(); },
    renderMenu() {
      const el = $('menu'); el.hidden = !menuView;
      if (!menuView) return;
      const btn = (act, title, sub, extra = '') => `<button class="opt" data-act="${act}" ${extra}><span class="t"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span></button>`;
      let body = '', title = '일시정지', back = '';
      if (menuView === 'main') {
        body = btn('resume', '계속하기', '') + btn('view:save', '저장하기', '수동 슬롯 3개') + btn('view:load', '불러오기', '수동 슬롯 · 자동 저장') + btn('view:settings', '설정', '어둠 · UI 크기 · 흔들림 · 자동 저장') + btn('title', '타이틀로', '자동 저장 후 타이틀 화면으로');
        body += `<p class="desc">WASD 이동 · Shift 달리기 · E 상호작용 · Esc 메뉴</p>`;
      } else if (menuView === 'save' || menuView === 'load') {
        title = menuView === 'save' ? '저장하기' : '불러오기'; back = btn('view:main', '← 돌아가기', '');
        const ids = menuView === 'save' ? ['1', '2', '3'] : S.SLOT_IDS;
        body = ids.map((id) => UI.slotButton(id, menuView)).join('') + back;
      } else if (menuView === 'settings') {
        title = '설정'; const s = S.settings;
        const darkName = { 0.6: '약하게', 0.8: '조금 약하게', 1: '보통', 1.2: '진하게' }[s.dark] || s.dark;
        const uiName = s.ui < 0.95 ? '작게' : s.ui > 1.05 ? '크게' : '보통';
        body = btn('set:dark', `어둠 강도: ${darkName}`, '밤 화면의 어두운 정도') + btn('set:ui', `UI 크기: ${uiName}`, '글자와 창의 크기')
          + btn('set:shake', `화면 흔들림: ${s.shake ? '켬' : '끔'}`, '칼질할 때 살짝 흔들림') + btn('set:autosave', `자동 저장 간격: ${s.autosave ? s.autosave + '초' : '끔 (날짜 변경·영업 종료·수면 때는 저장)'}`, '')
          + btn('view:main', '← 돌아가기', '');
      }
      el.innerHTML = `<div class="panel"><header><h2>${esc(title)}</h2><button class="x" data-act="resume">닫기 Esc</button></header><div class="list">${body}</div></div>`;
    },
    slotButton(id, mode) {
      const info = S.slotInfo(id), name = id === 'auto' ? '자동 저장' : `슬롯 ${id}`;
      let sub, disabled = '';
      if (info.empty) { sub = '비어 있음'; if (mode === 'load') disabled = 'disabled'; }
      else if (info.corrupt) { sub = '손상된 저장 데이터 — 불러올 수 없음 (덮어쓰기는 가능)'; if (mode === 'load') disabled = 'disabled'; }
      else { const m = info.meta; sub = `${m.day}일째 ${BB.Time.clock(m.minute)} · ${MAPNAME(m.map)} · ${m.money}냥 · 플레이 ${fmtPlay(m.playTime)} · 저장 ${fmtDate(m.savedAt)}`; }
      return `<button class="opt slot-opt" data-act="${mode}:${id}" ${disabled} ${!info.empty && mode === 'save' ? 'data-full="1"' : ''}><span class="t"><b>${name}</b><small>${esc(sub)}</small></span></button>`;
    },
    menuAct(act, el) {
      const [a, b] = act.split(':');
      if (a === 'resume') return UI.closeMenu();
      if (a === 'view') return UI.menu(b);
      if (a === 'save') {
        if (el.dataset.full && !el.dataset.confirm) { el.dataset.confirm = 1; el.querySelector('b').textContent = `슬롯 ${b} 덮어쓸까요? 한 번 더 누르면 저장`; return; }
        if (S.saveTo(b)) { UI.toast(`슬롯 ${b}에 저장했습니다.`); UI.menu('save'); } else UI.toast('저장하지 못했습니다. (브라우저 저장소를 쓸 수 없음)');
        return;
      }
      if (a === 'load') {
        if (!S.loadFrom(b)) return UI.toast('불러오지 못했습니다. 저장 데이터가 손상되었습니다.');
        UI.closeMenu(); UI.closeModal(); BB.startWorld(); UI.toast(`${b === 'auto' ? '자동 저장' : '슬롯 ' + b}을(를) 불러왔습니다.`);
        return;
      }
      if (a === 'set') {
        const s = S.settings, cyc = (arr, v) => arr[(arr.indexOf(v) + 1) % arr.length];
        if (b === 'dark') s.dark = cyc([0.6, 0.8, 1, 1.2], s.dark);
        if (b === 'ui') s.ui = cyc([0.85, 1, 1.2], s.ui);
        if (b === 'shake') s.shake = !s.shake;
        if (b === 'autosave') s.autosave = cyc([30, 60, 120, 0], s.autosave);
        S.saveSettings(); UI.applySettings(); UI.menu('settings');
        return;
      }
      if (a === 'title') { UI.closeMenu(); BB.toTitle(); }
    },

    // ── 타이틀 ──
    showTitle() {
      const t = $('title'); t.hidden = false; t.dataset.on = '1';
      const latest = S.latest();
      $('btn-continue').hidden = !latest;
      if (latest) $('btn-continue').querySelector('small').textContent = `${latest.id === 'auto' ? '자동 저장' : '슬롯 ' + latest.id} · ${latest.meta.day}일째 · ${fmtDate(latest.meta.savedAt)}`;
      $('title-load').hidden = true;
    },
    hideTitle() { const t = $('title'); t.hidden = true; delete t.dataset.on; },
    titleLoad() {
      const box = $('title-load'); box.hidden = false;
      box.innerHTML = `<div class="list">${S.SLOT_IDS.map((id) => UI.slotButton(id, 'tload')).join('')}<button class="opt" data-act="tback"><span class="t"><b>← 돌아가기</b></span></button></div>`;
    },

    tick() {
      if (modalState && typeof modalState.desc === 'function') { const d = $('modal').querySelector('.desc'); if (d) d.textContent = modalState.desc(); }
    },
  });

  // 이벤트 연결
  BB.Bus.on('toast', UI.toast);
  BB.Bus.on('inv', () => UI.inv());
  BB.Bus.on('autosaved', (r) => UI.saveMark('자동 · ' + r));
  BB.Bus.on('saved', (id) => { if (id !== 'auto') UI.saveMark('슬롯 ' + id); });
  BB.Bus.on('money', () => { UI.hud(); const el = $('money'); if (el) { el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); } });

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-i],[data-close],[data-act]'); if (!t || t.disabled) return;
    if (t.dataset.close !== undefined) return UI.closeModal();
    if (t.dataset.i !== undefined) return UI.pick(+t.dataset.i);
    const a = t.dataset.act;
    if (a.startsWith('tload:')) { if (S.loadFrom(a.slice(6))) BB.startWorld(); else UI.toast('불러오지 못했습니다.'); return; }
    if (a === 'tback') return UI.showTitle();
    UI.menuAct(a, t);
  });
  document.addEventListener('keydown', (e) => {
    if (UI.titleOn()) return;
    if (modalState) {
      if (e.key === 'Escape' || e.key === 'e' || e.key === 'E') { UI.closeModal(); e.stopImmediatePropagation(); }
      else if (/^[1-9]$/.test(e.key)) UI.pick(+e.key - 1);
    } else if (menuView && e.key === 'Escape') {
      if (menuView === 'main') UI.closeMenu(); else UI.menu('main');
      e.stopImmediatePropagation();
    }
  }, true);
  window.addEventListener('resize', () => setTimeout(UI.layout, 30));
})();

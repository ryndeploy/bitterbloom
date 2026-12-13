// HTML UI 레이어 (핵심): HUD · 가방 줄 · 상호작용 안내 · 알림 · 목록 메뉴 · 손질 미니게임 · 크기/배치
// 화면(타이틀 · 일시정지 · 설정 · 가방 · 퀘스트 · 지도 · 대화 · 확인창)은 screens.js
(function () {
  const S = BB.State;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (id) => (BB.IconURL && BB.IconURL[id] ? `<img class="ico" src="${BB.IconURL[id]}" alt="">` : '');
  const stars = (q) => '★'.repeat(q) + '☆'.repeat(3 - q);
  const two = (n) => String(n).padStart(2, '0');
  // 아이템 등급: 테두리 색 + 이름 (g0 낮음 · g1 일반 · g2 좋음 · g3 최상)
  const grade = (id, q) => {
    const k = BB.Items[id] ? BB.Items[id].kind : 'tool';
    if (k === 'dish') return [['탄', 'g0'], ['보통', 'g1'], ['좋음', 'g2'], ['완벽', 'g3']][q] || ['보통', 'g1'];
    if (k === 'prep') return q >= 2 ? ['깔끔한 손질', 'g2'] : ['거친 손질', 'g1'];
    if (k === 'raw') return ['신선', 'g1'];
    if (k === 'tool') return id === 'knife_sharp' ? ['고급', 'g3'] : ['일반', 'g1'];
    return ['잡동사니', 'g0'];
  };
  const val = (v) => (typeof v === 'function' ? v() : v);

  let scene = null, modalState = null, closedAt = 0, lastHud = '';

  const UI = (BB.UI = {
    $, esc, icon, stars, two, grade,
    fmtDate(ms) { const d = new Date(ms); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`; },
    fmtPlay(s) { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h}시간 ${m}분` : `${m}분`; },
    mapName(id) { return BB.Maps[id] ? BB.Maps[id].name : id; },

    attach(sc) { scene = sc; UI.applySettings(); UI.hud(true); UI.inv(); UI.layout(); },
    titleOn() { return !!$('title').dataset.on; },
    paused() { return UI.overlay() || UI.titleOn(); },
    blocking() { return UI.modalOpen() || UI.paused(); },   // 목록 창 · 경영 화면 창 · 일시정지 화면이 열려 있으면 이동·상호작용 막힘
    justClosed() { return performance.now() - closedAt < 180; },
    markClosed() { closedAt = performance.now(); },

    applySettings() {
      $('gear').dataset.tip = `설정 · ${BB.Input.label('menu')}`;
      UI.layout(); UI.hud(true);
    },
    // 캔버스 위치·크기에 UI 레이어를 맞춘다. 글자 크기 = 캔버스 배율 × UI 크기 설정
    layout() {
      const cv = document.querySelector('#game canvas'); if (!cv) return;
      const ui = $('ui'), R = (BB.Display && BB.Display.rect) || cv.getBoundingClientRect();
      // UI 는 월드와 다른 레이어: 카메라 줌과 상관없이 출력 영역 크기(세로 540 = 1배) × UI 크기 설정으로 정한다
      // 기본 글자 = 세로 540 기준 6px (작은 창에서도 11px 아래로 내려가지 않음) × UI 크기 설정 (작게·보통·크게가 항상 다르게 보이도록 최소값 뒤에 곱한다)
      // 화면 높이 900 이상(컴퓨터): 지금처럼 세로 540 기준 6px, 최소 11px
      // 900 미만(폰·작은 창): 컴퓨터 900 화면과 같은 비율로 그대로 줄인다 (최소 11px 고정 때문에 폰에서 UI가 화면을 꽉 채우던 문제)
      const scr = R.height / 540, fs = R.height >= 900 ? Math.round(Math.max(11, 6 * scr)) : R.height * 11 / 900, zoom = fs / 6;   // UI 크기는 '보통' 고정
      Object.assign(ui.style, { left: R.left + 'px', top: R.top + 'px', width: R.width + 'px', height: R.height + 'px' });
      const r = { width: R.width, zoom };
      ui.style.fontSize = fs + 'px';
      ui.classList.toggle('small', fs < 12); ui.classList.toggle('tiny', false);   // 폰에서도 컴퓨터와 같은 배치 (좁은 화면 전용 배치 끔)
      // 16×16 아이콘은 실제 픽셀 기준 정수배로만 표시 (흐림·들쭉날쭉한 점 방지)
      const dpr = window.devicePixelRatio || 1, ico = (em) => (16 * Math.max(1, Math.round((fs * em * dpr) / 16))) / dpr + 'px';
      const z = zoom;
      if (BB.Skin) { if (!BB.Skin.urls.btn) BB.Skin.build(); BB.Skin.apply(ui, zoom); const lg = $('t-logo-img'); if (lg && !lg.src) { const L = BB.Skin.logo(); lg.src = L.url; lg.dataset.w = L.w; } if (lg && lg.dataset.w) {
        const lp = Math.max(1, Math.round(2.4 * scr * dpr)) / dpr;   // 로고 1칸 = 실제 화면 픽셀 정수배 (점 크기 고르게)
        lg.style.width = lg.dataset.w * lp + 'px'; ui.style.setProperty('--lgp', lp + 'px');
      } }
      const gi = $('gear').firstChild; if (gi && !gi.src && BB.Skin) gi.src = BB.Skin.gear();
      ui.style.setProperty('--ico', ico(1.6)); ui.style.setProperty('--ico-s', ico(1.2));
    },
    toUi(wx, wy) {
      const cam = scene.cameras.main, z = (BB.Display && BB.Display.zoom) || 1;
      return { x: (wx - cam.scrollX) * z, y: (wy - cam.scrollY) * z };
    },

    hud(force) {
      const d = S.data, T = BB.Time, s = S.settings;
      const openTxt = d.open ? '영업 중' : T.isOpenHours('restaurant') ? '영업 준비' : '영업 전';
      const fat = Math.round(d.fatigue), ev = d.dailyEvent;
      const clock = s.timeDisplay === 'off' ? '' : `<span class="clock">${T.clock()}</span><span class="ph">${T.phase()}</span>`;
      const h = `<div class="row"><b>${d.day}일째</b><span class="dim">${T.dateLabel()}</span>${clock}<span class="chip ${d.open ? 'on' : ''}">${openTxt}</span></div>
        <div class="row">${icon('coin')}<b id="money" title="${s.tooltips ? '가게 자금' : ''}">${d.money}</b><span class="lbl">지갑</span><b class="wallet" title="${s.tooltips ? '개인 지갑' : ''}">${d.wallet}</b><span class="lbl">평판</span><i class="bar"><em style="width:${d.reputation}%"></em></i><span class="lbl">피로</span><i class="bar fat ${fat >= 75 ? 'hi' : ''}"><em style="width:${fat}%"></em></i></div>
        <div class="row dim"><img class="wxi" src="${BB.Weather.icon()}" alt="" title="${s.tooltips ? esc(BB.Weather.label()) : ''}"><span>${esc(BB.Weather.def().name)}</span><span>${esc(scene ? UI.mapName(scene.mapId) : '')}${ev ? ' · ' + esc(ev.name) : ''}</span></div>`;
      if (h !== lastHud || force) { $('hud').innerHTML = h; lastHud = h; }
    },
    inv() {
      // 하단 퀵슬롯: 가방과 같은 칸 데이터를 그대로 보여 준다 (아이콘 · 수량 · 등급 테두리). 클릭하면 가방에서 그 칸 선택, 끌어서 칸 이동
      const d = S.data, sl = S.invSlots(); let h = '';
      sl.forEach((o, i) => {
        const g = o && grade(o.id, o.q);
        h += `<div class="slot ${o ? g[1] : 'empty'}" data-slot="${i}" ${o ? 'draggable="false"' : ''}>${o ? icon(o.id) + (o.n > 1 ? `<s class="cnt">${o.n}</s>` : '') : ''}</div>`;
      });
      $('inv').innerHTML = h;
      const used = sl.filter(Boolean).length;
      $('invname').textContent = used ? `가방 ${used}/${d.invMax}칸 · 물건 ${d.inventory.length}개` : '가방이 비어 있음';
      if (BB.UI.invRefresh) BB.UI.invRefresh();
    },
    // 상호작용 안내: 한 줄 "이름 (상태)  클릭: 행동". label = '이름|행동'. 범위 안이면 상호작용 키도 함께 (조작법 설명은 설정 → 조작 가이드)
    prompt(label, wx, wy, near = true) {
      const el = $('prompt');
      if (!label) { el.hidden = true; return; }
      const p = UI.toUi(wx, wy);
      el.hidden = false;
      const [name, act] = String(label).split('|');
      const how = act ? `<span class="pact">${near ? `<kbd>${esc(BB.Input.label('interact'))}</kbd>/` : ''}클릭: ${esc(act)}</span>` : '';
      const html = `<span class="pname">${esc(name)}</span>${how}`;
      if (el._h !== html) { el.innerHTML = html; el._h = html; }
      el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -100%)`;
    },
    toast(msg) {
      const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg;
      $('toasts').prepend(el);
      while ($('toasts').children.length > 4) $('toasts').lastChild.remove();
      setTimeout(() => el.classList.add('out'), 2800); setTimeout(() => el.remove(), 3300);
    },
    float(text, wx, wy, cls) {
      if (!scene) return;
      const p = UI.toUi(wx, wy), el = document.createElement('div');
      el.className = 'float ' + (cls || ''); el.textContent = text;
      el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
      $('ui').appendChild(el); setTimeout(() => el.remove(), 1500);
    },
    saveMark(reason, auto) {
      if (auto && !S.settings.saveNotice) return;
      const el = $('savemark'); el.textContent = `저장됨${reason ? ' · ' + reason : ''}`; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    },

    // 목록형 메뉴. cfg: {title, desc(문자/함수), items[{icon,label,sub,disabled,onPick,keep}], reopen, onClose}
    modal(cfg) { modalState = cfg; UI.renderModal(); },
    renderModal() {
      const m = modalState, el = $('modal');
      if (!m) { el.hidden = true; return; }
      const desc = val(m.desc);
      el.hidden = false;
      el.innerHTML = `<div class="panel"><header><h2>${esc(m.title)}</h2><button class="x" data-close>닫기 ${esc(BB.Input.label('menu'))}</button></header>
        ${desc ? `<p class="desc">${esc(desc)}</p>` : ''}
        <div class="list">${m.items.map((it, i) => `<button class="opt" data-i="${i}" ${val(it.disabled) ? 'disabled' : ''}>
          <span class="num">${i < 9 ? i + 1 : ''}</span>${it.icon ? icon(it.icon) : ''}<span class="t"><b>${esc(val(it.label))}</b>${it.sub ? `<small>${esc(val(it.sub))}</small>` : ''}</span></button>`).join('')}</div></div>`;
    },
    pick(i) {
      const m = modalState; if (!m) return;
      const it = m.items[i]; if (!it || val(it.disabled)) return;
      BB.Bus.emit('sfx', 'click');
      if (!it.keep) UI.closeModal();
      it.onPick();
      if (it.keep && modalState === m) { if (m.reopen) m.reopen(); else UI.renderModal(); }
    },
    closeModal() { const m = modalState; modalState = null; closedAt = performance.now(); UI.renderModal(); m && m.onClose && m.onClose(); },
    modalOpen() { return !!modalState || !!(BB.Win && BB.Win.isOpen()); },   // 목록 창 또는 경영 화면 창
    legacyOpen() { return !!modalState; },

    prep(p) {
      const el = $('prep');
      if (!p) { el.hidden = true; return; }
      el.hidden = false;
      el.innerHTML = `<h3>${icon(p.id)} ${esc(BB.Items[p.id].name)} 손질</h3>
        <div class="track ${p.flash > 0.3 ? 'hit' : p.flash < -0.3 ? 'miss' : ''}"><span class="zone" style="left:${p.zone[0] * 100}%;width:${(p.zone[1] - p.zone[0]) * 100}%"></span><span class="mark" style="left:${p.pos * 100}%"></span></div>
        <div class="chops">${Array.from({ length: p.need }, (_, i) => `<i class="${i < p.chops ? 'done' : ''}"></i>`).join('')}<span>깔끔 ${p.clean}/${p.chops}</span></div>
        <p><kbd>${esc(BB.Input.label('interact'))}</kbd>/<kbd>Space</kbd>/클릭 칼질 · <kbd>${esc(BB.Input.label('menu'))}</kbd> 그만두기</p>`;
    },
    tick() {
      if (modalState && typeof modalState.desc === 'function') { const d = $('modal').querySelector('.desc'); if (d) d.textContent = modalState.desc(); }
    },
  });

  BB.Bus.on('toast', UI.toast);
  BB.Bus.on('inv', () => UI.inv());
  BB.Bus.on('autosaved', (r) => UI.saveMark('자동 · ' + r, true));
  BB.Bus.on('saved', (id) => { if (id !== 'auto') { UI.saveMark('슬롯 ' + id); BB.Bus.emit('sfx', 'save'); } });
  BB.Bus.on('money', () => { UI.hud(); const el = $('money'); if (el) { el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); } });
  window.addEventListener('resize', () => setTimeout(UI.layout, 30));
})();

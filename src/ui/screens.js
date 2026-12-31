// 화면: 타이틀 · 일시정지 · 저장/불러오기 · 설정(그래픽/사운드/조작/게임플레이) · 크레딧 · 가방 · 퀘스트 · 마을 지도 · 대화 · 확인창
// 키 입력 라우터: 맨 위에 열린 화면부터 차례로 입력을 처리한다
(function () {
  const S = BB.State, UI = BB.UI, $ = UI.$, esc = UI.esc, icon = UI.icon;
  const VERSION = '0.4.0';
  let invSel = null, menuFromGear = false, menuView = null, panelView = null, setTab = 'graphics', subView = null, dlg = null, confirmCfg = null, invCat = 'all';

  // ── 설정 항목 ──
  const ONOFF = [[true, '켬'], [false, '끔']];
  const OPTS = {
    screenMode: [['window', '창모드'], ['borderless', '전체 창모드'], ['fullscreen', '전체 화면']],
    resolution: [['1280x720', '1280×720'], ['1366x768', '1366×768'], ['1600x900', '1600×900'], ['1920x1080', '1920×1080']],
    dark: [[0.6, '약하게'], [0.8, '조금 약하게'], [1, '보통'], [1.2, '진하게']],
    envAnim: ONOFF, tooltips: ONOFF, prompts: ONOFF, saveNotice: ONOFF,
    muteAll: [[false, '끔'], [true, '켬']], muteBgm: [[false, '끔'], [true, '켬']], reduceFx: [[false, '끔'], [true, '켬']],
    textSpeed: [['slow', '느리게'], ['normal', '보통'], ['fast', '빠르게'], ['instant', '즉시']],
    timeDisplay: [['24h', '24시간'], ['12h', '12시간'], ['off', '숨김']],
    autosave: [[30, '30초'], [60, '60초'], [120, '120초'], [0, '끔']],
  };
  const TABS = [['graphics', '화면'], ['sound', '사운드'], ['controls', '조작'], ['gameplay', '게임플레이'], ['guide', '조작 가이드']];
  const seg = (key, label, note) => `<div class="srow"><span class="lab">${esc(label)}${note ? `<small>${esc(note)}</small>` : ''}</span><div class="seg">${OPTS[key].map(([v, n], i) =>
    `<button data-set="${key}" data-v="${i}" class="${S.settings[key] === v ? 'on' : ''}">${esc(n)}</button>`).join('')}</div></div>`;
  const range = (key, label) => `<div class="srow"><span class="lab">${esc(label)}</span><div class="rng"><input type="range" min="0" max="100" step="5" data-range="${key}" value="${Math.round(S.settings[key] * 100)}"><output>${Math.round(S.settings[key] * 100)}</output></div></div>`;

  function guideHTML() {
    const I = BB.Input, k = (a) => `<kbd>${esc(I.label(a))}</kbd>`;
    return `<div class="guide">
      <h4>이동</h4>
      <dl class="gkeys"><dt>${k('up')}</dt><dd>↖ 뒤 왼쪽으로 걷기</dd><dt>${k('right')}</dt><dd>↗ 뒤 오른쪽으로 걷기</dd>
        <dt>${k('down')}</dt><dd>↘ 앞 오른쪽으로 걷기</dd><dt>${k('left')}</dt><dd>↙ 앞 왼쪽으로 걷기</dd>
        <dt>두 키 함께</dt><dd>화면 위·아래·왼쪽·오른쪽 (예: ${k('up')}+${k('right')} = 위) · 방향키도 같음</dd><dt>${k('run')} + 이동</dt><dd>달리기 (피로가 쌓임)</dd>
        <dt>바닥 클릭</dt><dd>그 자리까지 걸어가기</dd></dl>
      <h4>상호작용</h4>
      <dl class="gkeys"><dt>${k('interact')}</dt><dd>가까운 대상과 상호작용 (대상 위에 이름과 행동이 표시됨)</dd><dt>대상 클릭</dt><dd>걸어가서 바로 상호작용</dd>
        <dt>Space · 클릭</dt><dd>도마 손질 중 칼질</dd></dl>
      <h4>창과 메뉴</h4>
      <dl class="gkeys"><dt>${k('inventory')}</dt><dd>가방</dd><dt>${k('map')}</dt><dd>마을 지도</dd><dt>${k('quest')}</dt><dd>퀘스트 일지</dd><dt>${k('people')}</dt><dd>주민 수첩</dd>
        <dt>${k('menu')}</dt><dd>일시정지 메뉴 · 가장 최근에 연 창부터 닫기</dd><dt>숫자 1~9</dt><dd>목록·계산대에서 항목 고르기</dd></dl>
      <h4>가방 · 창고</h4>
      <dl class="gkeys"><dt>칸 클릭</dt><dd>고르기 (한 번 더 누르면 사용)</dd><dt>우클릭</dt><dd>정보 · 사용 · 나누기 · 버리기 메뉴</dd>
        <dt>끌어다 놓기</dt><dd>칸 옮기기 · 가방 ↔ 창고 이동</dd><dt>Shift + 클릭</dt><dd>창고에서 한 칸 통째로 넣기 · 꺼내기</dd></dl>
      <h4>가구 배치</h4>
      <dl class="gkeys"><dt>클릭 · ${k('interact')}</dt><dd>그 칸에 놓기 (초록색일 때)</dd><dt><kbd>R</kbd></dt><dd>돌리기 (의자 방향 · 테이블 가로/세로)</dd><dt>우클릭 · ${k('menu')}</dt><dd>배치 취소</dd></dl>
      <h4>화면</h4>
      <dl class="gkeys"><dt>마우스 휠 · <kbd>+</kbd><kbd>-</kbd></dt><dd>카메라 줌 (주인공 기준)</dd><dt><kbd>Alt</kbd>+<kbd>Enter</kbd></dt><dd>전체 화면 전환</dd></dl>
      <p class="note">키는 설정 → 조작 탭에서 바꿀 수 있습니다.</p>
      <h4>식당 운영</h4>
      <p>1. 영업시간 안에 문 앞 표지판을 돌려 영업을 시작합니다. 식당 불도 함께 켜지고, 정문 오른쪽 벽의 스위치로 직접 켜고 끌 수도 있습니다.<br>2. 냉장고·선반에서 재료를 꺼내 도마에서 손질하고 조리대에서 요리합니다.<br>3. 손님의 주문에 맞는 요리를 가져다 줍니다. 손님이 나간 자리는 접시를 치웁니다.<br>4. 영업이 끝나면 정산 화면에서 매출과 지출을 확인합니다.</p>
      <h4>생활과 관리</h4>
      <p>피로가 쌓이면 집에서 쉬세요. 시장에서 재료와 가구를 사고, 인테리어를 배치하고, 직원을 관리할 수 있습니다. 퀘스트를 완료하면 보상을 받습니다.</p>
      <h4>저장</h4>
      <p>일시정지 메뉴에서 수동 슬롯 5개에 저장할 수 있습니다. 자동 저장은 별도 칸에 보관되어 수동 기록을 덮어쓰지 않습니다. 저장 데이터는 브라우저에 보관됩니다.</p>
    </div>`;
  }
  function settingsHTML() {
    const s = S.settings, z = BB.Display ? BB.Display.zoom : 1;
    let body = '';
    if (setTab === 'graphics') {
      const D = BB.Display, cz = s.camZoom || 100;
      body = seg('screenMode', '화면 모드', D && !D.canFull ? '이 브라우저는 전체 화면을 지원하지 않음' : '창모드: 아래 해상도 크기의 창 · 전체 창모드: 브라우저 창 가득')
        + seg('resolution', '해상도', '창모드의 창 크기')
        + `<div class="srow"><span class="lab">카메라 줌<small>게임 안에서 마우스 휠 · + / - 키로도 바로 조절</small></span><div class="rng"><input type="range" min="${D ? D.ZMIN : 80}" max="${D ? D.ZMAX : 150}" step="5" data-zoom="1" value="${cz}"><output>${cz}%</output></div></div>`
        + `<div class="srow"><span class="lab">전체 화면 전환<small>Alt+Enter</small></span><div class="seg"><button data-act="fstoggle">${document.fullscreenElement ? '전체 화면 끄기' : '전체 화면 켜기'}</button></div></div>`
        + `<p class="note">출력: ${D ? `${Math.round(D.rect.width)}×${Math.round(D.rect.height)} · ${Number.isInteger(D.px) ? `${D.px}배 (정수 배율)` : `${D.px.toFixed(2)}배`} · Nearest` : ''}</p>`
        + seg('dark', '조명 (밤의 어둠)') + seg('envAnim', '환경 애니메이션', '비 · 안개 · 구름 · 먼지');
    } else if (setTab === 'sound') {
      const A = BB.Audio, cur = A && (A.nextId || (A.track && A.track.id));
      body = range('master', '전체 음량') + range('bgm', '배경음악') + range('sfx', '효과음') + range('amb', '환경음') + range('weather', '날씨 소리 (비)')
        + seg('muteAll', '전체 음소거') + seg('muteBgm', '배경음악 음소거')
        + `<p class="note">${A && A.unlocked ? '오디오 켜짐' : '오디오는 첫 키 입력이나 클릭 뒤에 켜집니다'}</p>`
        + `<div class="srow col"><span class="lab">배경음악 미리 듣기</span><div class="seg wrap">${Object.entries(A ? A.TRACKS : {}).map(([k, t]) => `<button data-preview="${k}" class="${cur === k ? 'on' : ''}">${esc(t.name)}</button>`).join('')}</div></div>`
        + `<div class="srow col"><span class="lab">효과음 확인</span><div class="seg wrap">${[['step', '발소리'], ['door', '문'], ['chop', '칼질'], ['cook', '조리'], ['oven', '오븐'], ['done', '요리 완성'], ['order', '주문'], ['pay', '계산'], ['pickup', '줍기'], ['npc', 'NPC']].map(([k, n]) => `<button data-sfx="${k}">${n}</button>`).join('')}</div></div>`;
    } else if (setTab === 'controls') {
      const I = BB.Input, k = I.keys();
      body = `<p class="note">키 칸을 누른 뒤 원하는 키를 누르세요. 이미 쓰는 키면 교체할지 물어봅니다. Esc 를 누르면 취소합니다. 바꾼 키는 바로 적용되고 자동 저장됩니다.</p>`
        + I.ACTIONS.map(([a, n]) => `<div class="srow"><span class="lab">${esc(n)}</span><div class="seg">${[0, 1].map((i) => `<button data-bind="${a}:${i}" ${a === 'menu' && i === 0 ? 'title="Esc 는 항상 메뉴 키로도 동작합니다"' : ''}>${esc(I.keyName(k[a][i]))}</button>`).join('')}</div></div>`).join('')
        + `<div class="srow"><span class="lab">마우스</span><span class="note">물건·손님·NPC 클릭: 걸어가서 상호작용 · 바닥 클릭: 이동 · 오른쪽 클릭: 배치 취소</span></div>`
        + `<button class="btn wide" data-act="resetkeys"><b>기본 조작키 복원</b></button>`;
    } else if (setTab === 'guide') {
      body = guideHTML();
    } else {
      body = seg('textSpeed', '대사 속도') + seg('tooltips', '툴팁 · 조작 안내') + seg('prompts', '상호작용 이름표', '꺼도 대상 위 화살표는 보임')
        + seg('saveNotice', '자동 저장 알림') + seg('timeDisplay', '시간 표시') + seg('reduceFx', '효과 줄이기', '흔들림·불빛 깜빡임·빗방울 줄임') + seg('autosave', '자동 저장 간격', '날짜 변경 · 영업 종료 · 휴식 · 퀘스트 완료 때는 항상 저장');
    }
    return `<nav class="tabs">${TABS.map(([k, n]) => `<button data-tab="${k}" class="${setTab === k ? 'on' : ''}">${n}</button>`).join('')}</nav><div class="sbody">${body}</div>`;
  }


  // ── 가방(인벤토리) ──
  const INV_CAT = { all: '전체', food: '식재료', dish: '요리', tool: '도구', other: '기타' };
  const catOf = (id) => { const k = BB.Items[id] ? BB.Items[id].kind : 'tool'; return k === 'raw' || k === 'prep' ? 'food' : k === 'dish' ? 'dish' : k === 'tool' ? 'tool' : 'other'; };
  const ownedTools = () => ['knife_basic'].concat(S.data.upgrades.knife > 0 ? ['knife_sharp'] : []);
  const toolName = (id) => (id === 'knife_sharp' ? BB.Knives.sharp.name : BB.Knives.basic.name);
  const iName = (id) => (BB.Items[id] ? BB.Items[id].name : toolName(id));
  // 툴팁 · 정보 칸 공통 내용
  function itemCard(id, q, n, big) {
    const g = UI.grade(id, q), inf = BB.ItemInfo[id] || ['', '', ''];
    return `<div class="iinfo ${big ? 'big' : ''}"><div class="ihead"><span class="iframe ${g[1]}">${icon(id)}</span><span><b>${esc(iName(id))}</b><small class="${g[1]}">${esc(g[0])}${n > 1 ? ` · ${n}개` : ''}</small></span></div>`
      + `<p>${esc(inf[0])}</p><dl><dt>얻는 곳</dt><dd>${esc(inf[1])}</dd><dt>쓰는 곳</dt><dd>${esc(inf[2])}</dd></dl></div>`;
  }
  function invHTML() {
    const d = S.data, sl = S.invSlots(), cnt = (c) => (c === 'tool' ? ownedTools().length : sl.filter((o) => o && (c === 'all' || catOf(o.id) === c)).length);
    if (invSel !== null && !sl[invSel]) invSel = null;
    let h = `<nav class="tabs small">${Object.entries(INV_CAT).map(([k, n]) => `<button data-cat="${k}" class="${invCat === k ? 'on' : ''}">${n} ${cnt(k)}</button>`).join('')}</nav><div class="invwrap">`;
    if (invCat === 'tool') {
      const cur = d.kitchen.knife === 'sharp' ? 'knife_sharp' : 'knife_basic';
      h += `<div class="igrid2">${ownedTools().map((id) => `<div class="islot ${UI.grade(id, 0)[1]} ${invSel === id ? 'sel' : ''}" data-tool="${id}">${icon(id)}${id === cur ? '<s class="eq">사용 중</s>' : ''}</div>`).join('')}</div>`;
      const pick = typeof invSel === 'string' ? invSel : cur;
      h += `<div class="ipane">${itemCard(pick, 0, 1, true)}<p class="note">${pick === cur ? '지금 도마에서 쓰는 칼입니다.' : '주방의 조리 도구 보관대에서 바꿔 들 수 있습니다.'}</p></div>`;
    } else {
      h += `<div class="igrid2">${sl.map((o, i) => {
        if (!o) return `<div class="islot empty" data-slot="${i}"></div>`;
        const hide = invCat !== 'all' && catOf(o.id) !== invCat, g = UI.grade(o.id, o.q);
        return `<div class="islot ${g[1]} ${hide ? 'off' : ''} ${invSel === i ? 'sel' : ''}" data-slot="${i}">${icon(o.id)}${o.n > 1 ? `<s class="cnt">${o.n}</s>` : ''}</div>`;
      }).join('')}</div>`;
      const o = typeof invSel === 'number' ? sl[invSel] : null;
      h += `<div class="ipane">${o ? itemCard(o.id, o.q, o.n, true) + `<div class="iacts">`
          + `<button data-iact="use">사용</button><button data-iact="split" ${o.n > 1 ? '' : 'disabled'}>나누기</button>`
          + `<button data-iact="drop">1개 버리기</button><button data-iact="dropall" ${o.n > 1 ? '' : 'disabled'}>모두 버리기</button></div>`
        : `<p class="dim empty-pane">칸을 누르면 물건 정보가 여기에 나옵니다. 고른 칸을 한 번 더 누르면 사용합니다.<br>우클릭: 메뉴 · 끌어다 놓으면 칸을 옮길 수 있고, 같은 재료는 한 칸에 ${S.STACK}개까지 겹칩니다.</p>`}</div>`;
    }
    const st = (o) => Object.entries(o).filter(([, n]) => n > 0).map(([k, n]) => `${BB.Items[k].name} ${n}`).join(' · ') || '비어 있음';
    h += `</div><div class="srow"><span class="lab">정렬</span><div class="seg">${[['kind', '종류순'], ['name', '이름순'], ['q', '등급순']].map(([k, n]) => `<button data-sort="${k}">${n}</button>`).join('')}</div></div>`
      + `<p class="desc">가방 ${sl.filter(Boolean).length}/${d.invMax}칸 · 가게 자금 ${d.money}냥 · 개인 지갑 ${d.wallet}냥<br>냉장고: ${esc(st(d.storage.fridge))}<br>선반: ${esc(st(d.storage.shelf))}</p>`;
    return h;
  }
  UI.itemCard = itemCard;
  function invAct(a) {
    const o = S.invSlots()[invSel]; if (!o) return;
    const sc = BB.scene, nm = BB.Items[o.id].name;
    if (a === 'use') {
      if (BB.Items[o.id].kind === 'dish') {
        if (sc && sc.player && sc.player.seat) { const x = S.removeAt(o.idx[0]); UI.closePanel(); sc.startMeal(x); return; }
        return UI.toast(`${nm}: 의자에 앉은 뒤 사용하면 먹을 수 있습니다.`);
      }
      return UI.toast(`${nm} — ${(BB.ItemInfo[o.id] || [])[2] || '여기서는 쓸 수 없습니다.'}`);
    }
    if (a === 'split') { const t = S.splitSlot(invSel); if (t !== false) invSel = t; return UI.renderPanel(); }
    if (a === 'drop') { const s0 = invSel; return UI.confirm({ title: '버릴까요?', text: `${nm} 1개를 버립니다. 되돌릴 수 없습니다.`, buttons: [{ label: '버리기', danger: true, fn: () => { S.dropFromSlot(s0, 1); BB.Bus.emit('toast', `${nm} 1개를 버렸습니다.`); UI.renderPanel(); } }, { label: '취소', fn: () => {} }] }); }
    if (a === 'dropall') return UI.confirm({ title: '모두 버릴까요?', text: `${nm} ${o.n}개를 버립니다. 되돌릴 수 없습니다.`, buttons: [{ label: '버리기', danger: true, fn: () => { S.dropFromSlot(invSel, o.n); UI.renderPanel(); } }, { label: '취소', fn: () => {} }] });
  }
  // 칸 선택(클릭) · 끌어서 옮기기(가방 창과 하단 퀵슬롯 공통) · 툴팁
  let drag = null;
  const tipEl = () => $('itip');
  function showTip(el, e) {
    const t = tipEl(); if (!t) return;
    if (!el || drag || !S.settings.tooltips || document.getElementById('ctxm')) { t.hidden = true; return; }
    let html = '';
    if (el.dataset.tool) html = itemCard(el.dataset.tool, 0, 1);
    else { const o = S.invSlots()[+el.dataset.slot]; if (o) html = itemCard(o.id, o.q, o.n); }
    if (!html) { t.hidden = true; return; }
    if (t._h !== html) { t.innerHTML = html; t._h = html; }
    t.hidden = false;
    const ui = $('ui').getBoundingClientRect(), r = t.getBoundingClientRect();
    let x = e.clientX - ui.left + 14, y = e.clientY - ui.top + 14;
    if (x + r.width > ui.width) x = e.clientX - ui.left - r.width - 10;
    if (y + r.height > ui.height) y = e.clientY - ui.top - r.height - 10;
    t.style.left = x + 'px'; t.style.top = y + 'px';
  }
  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest && e.target.closest('[data-slot],[data-tool]');
    if (drag) {
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) { drag.moved = true; drag.ghost = document.createElement('div'); drag.ghost.className = 'dragghost'; drag.ghost.innerHTML = drag.html; $('ui').appendChild(drag.ghost); }
      if (drag.ghost) { const ui = $('ui').getBoundingClientRect(); drag.ghost.style.left = e.clientX - ui.left + 'px'; drag.ghost.style.top = e.clientY - ui.top + 'px'; }
      document.querySelectorAll('.dropto').forEach((x) => x.classList.remove('dropto'));
      if (drag.moved && el && el.dataset.slot !== undefined) el.classList.add('dropto');
    }
    showTip(el, e);
  });
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest && e.target.closest('[data-slot]');
    if (!el || e.button !== 0) return;
    const o = S.invSlots()[+el.dataset.slot];
    if (o) { drag = { from: +el.dataset.slot, x: e.clientX, y: e.clientY, moved: false, html: icon(o.id) + (o.n > 1 ? `<s class="cnt">${o.n}</s>` : '') }; e.preventDefault(); }
  });
  document.addEventListener('pointerup', (e) => {
    const el = e.target.closest && e.target.closest('[data-slot],[data-tool]');
    const d = drag; drag = null;
    document.querySelectorAll('.dropto').forEach((x) => x.classList.remove('dropto'));
    if (d && d.ghost) d.ghost.remove();
    if (d && d.moved) {
      if (el && el.dataset.slot !== undefined) { const to = +el.dataset.slot; S.moveSlot(d.from, to); if (invSel === d.from) invSel = to; BB.Bus.emit('sfx', 'click'); if (panelView === 'inventory') UI.renderPanel(); }
      return;
    }
    if (!el) return;
    BB.Bus.emit('sfx', 'click');
    if (el.dataset.tool) { invSel = el.dataset.tool; return UI.renderPanel(); }
    const i = +el.dataset.slot;
    if (el.closest('#inv')) {   // 하단 퀵슬롯: 가방을 열고 그 칸을 선택
      const sc = BB.scene;
      if (UI.titleOn() || UI.modalOpen() || (sc && (sc.busy || (sc.kitchen && sc.kitchen.prep) || (sc.placer && sc.placer.active)))) return;
      invSel = S.invSlots()[i] ? i : null; if (invCat === 'tool') invCat = 'all';
      return UI.panel('inventory');
    }
    if (invSel === i && S.invSlots()[i] && el.closest('#panel')) return invAct('use');   // 이미 고른 칸을 한 번 더 누르면 사용
    invSel = S.invSlots()[i] ? i : null; UI.renderPanel();
  });
  // 가방 우클릭 메뉴: 정보 · 사용 · 나누기 · 버리기
  document.addEventListener('contextmenu', (e) => {
    const el = e.target.closest && e.target.closest('#panel [data-slot]'); if (!el || !BB.ctxMenu) return;
    e.preventDefault();
    const i = +el.dataset.slot, o = S.invSlots()[i]; if (!o) return;
    invSel = i; UI.renderPanel();
    BB.ctxMenu(e, [{ label: `${BB.Items[o.id].name} · 정보`, fn: () => { invSel = i; UI.renderPanel(); } }, { label: '사용', fn: () => { invSel = i; invAct('use'); } },
      { label: '나누기', disabled: o.n < 2, fn: () => { invSel = i; invAct('split'); } }, { label: '1개 버리기', danger: true, fn: () => { invSel = i; UI.confirm({ title: '버릴까요?', text: `${BB.Items[o.id].name} 1개를 버립니다. 되돌릴 수 없습니다.`, buttons: [{ label: '버리기', danger: true, fn: () => { S.dropFromSlot(i, 1); UI.renderPanel(); } }, { label: '취소', fn: () => {} }] }); } },
      { label: '모두 버리기', danger: true, disabled: o.n < 2, fn: () => { invSel = i; invAct('dropall'); } }]);
  });
  UI.invRefresh = () => { if (panelView === 'inventory' && !drag) UI.renderPanel(); };

  // ── 저장 슬롯 ──
  let selSlot = null;
  function slotRow(id, mode) {
    const info = S.slotInfo(id), name = id === 'auto' ? '자동' : id;
    const sel = mode === 'load' && selSlot === id ? ' sel' : '';
    let body, dis = '';
    if (info.empty) { body = '<span class="si"><b class="empty">EMPTY</b></span><span class="sr"></span>'; if (mode === 'load') dis = 'disabled'; }
    else if (info.corrupt) { body = '<span class="si"><b>손상된 저장 데이터</b><small>다른 슬롯은 안전합니다</small></span><span class="sr"></span>'; if (mode === 'load') dis = 'disabled'; }
    else {
      const m = info.meta;
      body = `<span class="si"><b>${m.day}일째 ${BB.Time.clock(m.minute)}</b><small>${esc(m.place || UI.mapName(m.map))} · 가게 ${m.money}냥</small></span><span class="sr"><small>플레이 ${UI.fmtPlay(m.playTime)} · ${UI.fmtDate(m.savedAt)}</small></span>`;
    }
    if (mode === 'save' && id === 'auto') dis = 'disabled';
    return `<button class="sv${sel}${info.empty ? ' blank' : ''}" data-act="${mode === 'save' ? 'save' : 'pick'}:${id}" ${dis}><span class="sn${id === 'auto' ? ' au' : ''}">${name}</span>${body}</button>`;
  }
  function slotScreen(mode) {
    const ids = mode === 'save' ? S.MANUAL : S.SLOT_IDS, back = UI.titleOn() ? 'tback' : 'view:main';
    const note = mode === 'save' ? '이미 기록이 있는 슬롯에 저장하면 덮어씁니다. 자동 저장은 수동 슬롯과 별도로 보관됩니다.'
      : '불러오면 지금 진행 중인 게임은 사라질 수 있습니다. 저장하지 않은 진행은 되돌릴 수 없습니다.';
    const foot = mode === 'save' ? `<button class="btn" data-act="${back}">돌아가기</button>`
      : `<button class="btn" data-act="doload" ${selSlot ? '' : 'disabled'}>불러오기</button><button class="btn" data-act="${back}">취소</button>`;
    return `<div class="svs">${ids.map((id) => slotRow(id, mode)).join('')}</div><p class="note">${note}</p><div class="foot">${foot}</div>`;
  }
  const opt = (act, title, sub, extra = '') => `<button class="btn" data-act="${act}" ${extra}><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;

  Object.assign(UI, {
    overlay() { return !!(menuView || panelView || dlg || (confirmCfg && !UI.titleOn())); },
    menuView: () => menuView,
    // 일시정지: 메뉴·화면이 열려 있으면 맵 장면 전체(시간·손님·NPC·직원)를 멈춘다
    syncPause() {
      const g = BB.game; if (!g) return;
      const sm = g.scene, want = UI.overlay();
      if (want && sm.isActive('world')) { sm.pause('world'); BB.Input.clear(); }
      else if (!want && sm.isPaused('world')) sm.resume('world');
    },

    // ── 확인창 ──
    confirm(cfg) { confirmCfg = cfg; UI.renderConfirm(); UI.syncPause(); },
    closeConfirm() { confirmCfg = null; UI.renderConfirm(); UI.markClosed(); UI.syncPause(); },
    renderConfirm() {
      const el = $('confirm'), c = confirmCfg;
      el.hidden = !c; if (!c) return;
      el.innerHTML = `<div class="panel confirm"><h2>${esc(c.title)}</h2><p class="desc">${esc(c.text)}</p><div class="cbtns">${c.buttons.map((b, i) => `<button class="opt ${b.danger ? 'danger' : ''}" data-cb="${i}"><span class="t"><b>${esc(b.label)}</b>${b.sub ? `<small>${esc(b.sub)}</small>` : ''}</span></button>`).join('')}</div></div>`;
      const f = el.querySelector('[data-cb]'); f && f.focus();
    },

    // ── 일시정지 메뉴 ──
    menu(view = 'main') { if (view === 'main') menuFromGear = false; if (view !== menuView) selSlot = null; menuView = view; UI.renderMenu(); UI.syncPause(); },
    openSettings() {
      if (UI.titleOn() || UI.overlay() || UI.modalOpen() || confirmCfg) return;
      const sc = BB.scene; if (sc && (sc.busy || (sc.kitchen && sc.kitchen.prep) || (sc.placer && sc.placer.active))) return;
      UI.menu('main');   // 톱니바퀴 = 일시정지 메뉴 (설정은 그 안의 '설정')
    },
    closeMenu() { menuFromGear = false; menuView = null; $('menu').hidden = true; UI.markClosed(); UI.syncPause(); if (BB.scene) BB.scene.updateAudio && BB.scene.updateAudio(); },
    renderMenu() {
      const el = $('menu'); el.hidden = !menuView;
      if (!menuView) return;
      let body = '', title = '일시정지', cls = '';
      if (menuView === 'main') {
        const un = S.unsaved();
        body = opt('resume', '계속하기') + opt('view:save', '저장하기') + opt('view:load', '불러오기')
          + opt('view:settings', '설정') + opt('title', '타이틀로', un > 3 ? `저장 안 된 진행 ${UI.fmtPlay(un)}` : '');
        body += `<p class="desc">일시정지 중 — 시간 · 손님 · NPC 가 모두 멈춰 있습니다. ${BB.Time.dateLabel()} ${BB.Time.clock()}</p>`;
      } else if (menuView === 'save' || menuView === 'load') {
        title = menuView === 'save' ? '저장하기' : '불러오기';
        cls = 'slots'; body = slotScreen(menuView);
      } else if (menuView === 'settings') { title = '설정'; cls = 'settings'; body = settingsHTML() + (menuFromGear ? '' : `<div class="foot"><button class="btn" data-act="view:main">일시정지 메뉴로</button></div>`); }
      el.innerHTML = `<div class="panel ${cls}"><header><h2>${esc(title)}</h2><button class="x" data-act="resume">닫기 ${esc(BB.Input.label('menu'))}</button></header><div class="${menuView === 'save' || menuView === 'load' ? 'body' : menuView === 'settings' ? 'list sets' : 'list'}">${body}</div></div>`;
      if (selSlot) { const f = el.querySelector('[data-act="doload"]'); f && f.focus(); }
    },
    rerender() {   // 다시 그려도 설정 목록의 스크롤 위치는 그대로 둔다
      const keep = [...document.querySelectorAll('.sets')].map((e) => e.scrollTop), sb = [...document.querySelectorAll('.sbody')].map((e) => e.scrollTop);
      if (menuView) UI.renderMenu();
      if (subView && UI.titleOn()) UI.titleSub(subView);
      document.querySelectorAll('.sets').forEach((e, i) => { if (keep[i]) e.scrollTop = keep[i]; });
      document.querySelectorAll('.sbody').forEach((e, i) => { if (sb[i]) e.scrollTop = sb[i]; });
    },

    // ── 타이틀 ──
    showTitle() {
      const t = $('title'); t.hidden = false; t.dataset.on = '1'; $('ui').classList.add('titling');
      BB.Display && BB.Display.fit();                              // 타이틀은 항상 100% 화면
      menuView = null; panelView = null; dlg = null; $('menu').hidden = true; $('panel').hidden = true; $('dialogue').hidden = true;
      UI.applySettings();
      t.querySelector('[data-t="continue"]').disabled = !S.latest();
      UI.titleSub(null);
      const f = t.querySelector('#t-menu .btn:not(:disabled)'); f && f.focus({ preventScroll: true });
      BB.Audio && BB.Audio.play('title');
      BB.Audio && BB.Audio.setAmb({ rain: 1, wind: 0.5, night: 0.3 });
    },
    hideTitle() { const t = $('title'); t.hidden = true; delete t.dataset.on; $('ui').classList.remove('titling'); UI.closeConfirm(); UI.applySettings(); BB.Display && BB.Display.fit(); },
    titleSub(view) {
      if (view !== subView) selSlot = null;
      subView = view;
      const box = $('t-sub'); box.hidden = !view; box.classList.toggle('settings', view === 'settings'); box.dataset.view = view || '';
      $('title').classList.toggle('sub', !!view);
      if (!view) return;
      let h = '';
      if (view === 'load') h = `<header><h2>불러오기</h2></header><div class="body">${slotScreen('load')}</div>`;
      else if (view === 'settings') h = `<header><h2>설정</h2></header><div class="list sets">${settingsHTML()}</div>`;
      else if (view === 'credits') h = `<header><h2>크레딧</h2></header><div class="credits">
        <p><b>BITTERBLOOM</b> — 쓴꽃 골목의 작은 심야 식당 · 버전 ${VERSION}</p>
        <h4>제작</h4><p>기획 · 디렉션: 플레이어 겸 제작자<br>코드 · 픽셀 아트 · 사운드: Claude 와 함께 제작</p>
        <h4>사용한 것</h4><p>Phaser 3.80.1 — MIT License (phaser.io)<br>갈무리(Galmuri) 글꼴 — SIL Open Font License 1.1 (quiple)</p>
        <h4>에셋 출처</h4><p>모든 그래픽(타일 · 가구 · 캐릭터 · 아이콘 · 빛)은 코드로 직접 찍은 픽셀 아트이며,<br>배경음악 · 효과음 · 환경음은 Web Audio 로 실시간 합성합니다. 외부 이미지·음원 파일은 없습니다.</p>
        <h4>저장</h4><p>브라우저 LocalStorage 에 저장됩니다. 브라우저 데이터를 지우면 저장도 사라집니다.</p></div>`;
      box.innerHTML = h + (view === 'load' ? '' : `<div class="foot"><button class="btn" data-act="tback">돌아가기</button></div>`);
      if (selSlot) { const f = box.querySelector('[data-act="doload"]'); f && f.focus(); }
    },
    titleAct(t) {
      if (t === 'continue') { const l = S.latest(); if (l && S.loadFrom(l.id)) BB.startWorld(); else UI.toast('저장 데이터를 불러오지 못했습니다.'); }
      else if (t === 'new') {
        const any = S.slots().some((x) => x.meta);
        if (!any) return BB.newGame();
        const auto = S.slotInfo('auto'), empty = S.MANUAL.find((id) => S.slotInfo(id).empty);
        const buttons = [];
        if (auto.meta && empty) buttons.push({ label: `자동 저장을 슬롯 ${empty}에 보관하고 시작`, sub: '지금 자동 저장 기록을 안전하게 옮겨 둡니다', fn: () => { S.copySlot('auto', empty); BB.newGame(); } });
        buttons.push({ label: '새 게임 시작', sub: auto.meta ? '자동 저장 칸은 새 게임 진행으로 덮어써질 수 있습니다' : '', fn: () => BB.newGame() }, { label: '취소', fn: () => {} });
        UI.confirm({ title: '새 게임을 시작할까요?', text: '수동 저장 슬롯 1~5 는 그대로 남습니다. 저장 데이터는 지워지지 않습니다.', buttons });
      } else UI.titleSub(t);
    },

    // ── 가방 · 퀘스트 · 지도 ──
    panel(view) { panelView = view; UI.renderPanel(); UI.syncPause(); },
    closePanel() { panelView = null; $('panel').hidden = true; UI.markClosed(); UI.syncPause(); },
    renderPanel() {
      const el = $('panel'); el.hidden = !panelView; if (!panelView) return;
      const head = (t, e, key) => `<header><h2>${t}</h2><button class="x" data-act="pclose">닫기 ${esc(BB.Input.label(key))}</button></header>`;
      let h = '';
      if (panelView === 'inventory') {
        h = head('가방', 'INVENTORY', 'inventory') + invHTML();
      } else if (panelView === 'quest') {
        const L = BB.Quests.list(), act = L.filter((q) => !q.st.done), done = L.filter((q) => q.st.done);
        const card = (q) => `<div class="qcard ${q.st.done ? 'done' : ''}"><b>${esc(q.def.name)}</b>${q.st.done ? `<em>완료 · ${q.st.doneDay}일째</em>` : `<em>${q.p}/${q.def.need}</em>`}
          <p>${esc(q.def.desc)}</p>${q.st.done ? '' : `<i class="bar"><em style="width:${(q.p / q.def.need) * 100}%"></em></i>`}<small>보상: ${esc(BB.Quests.rewardText(q.def.reward))}</small></div>`;
        // 주민 부탁: 들은 부탁(진행 중)과 끝낸 부탁
        const R = BB.ResidentSys, asks = [], asksDone = [];
        for (const id in BB.Residents) {
          const def = BB.Residents[id], n = R.rel(id), a = R.ask(id);
          (def.asks || []).slice(0, n.asks || 0).forEach((x, i) => asksDone.push(`<div class="qcard done"><b>${esc(def.name)}의 부탁 ${i + 1}</b><em>완료 · ${(n.asksDone || [])[i] || '?'}일째</em><p>${esc(R.askText(x))}</p><small>사례: ${esc(R.rewardText(x.reward))}</small></div>`));
          if (a && n.askHeard) { const h2 = Math.min(R.have(a), a.n); asks.push(`<div class="qcard"><b>${esc(def.name)}의 부탁 ${(n.asks || 0) + 1}</b><em>${h2}/${a.n}</em><p>${esc(R.askText(a))}을(를) 가방에 넣고 ${esc(def.name)}에게 말을 거세요.</p><i class="bar"><em style="width:${(h2 / a.n) * 100}%"></em></i><small>사례: ${esc(R.rewardText(a.reward))}</small></div>`); }
        }
        h = head('퀘스트 일지', 'QUEST', 'quest') + `<h4>진행 중 (${act.length})</h4>${act.map(card).join('') || '<p class="dim">진행 중인 퀘스트가 없습니다.</p>'}`
          + `<h4>주민 부탁 (${asks.length})</h4>${asks.join('') || `<p class="dim">들은 부탁이 없습니다. 주민과 친해지면 부탁을 합니다. (주민 수첩 ${esc(BB.Input.label('people'))})</p>`}`
          + `<h4>완료 (${done.length + asksDone.length})</h4>${done.map(card).join('') + asksDone.join('') || '<p class="dim">아직 없습니다.</p>'}`;
      } else if (panelView === 'map') {
        const T = BB.Time, here = BB.scene ? BB.scene.mapId : S.data.player.map, d = S.data;
        const node = (id, x, y, name, info, locked) => `<div class="mnode ${here === id ? 'here' : ''} ${locked ? 'locked' : ''}" style="left:${x}%;top:${y}%"><b>${esc(name)}</b><small>${esc(info)}</small>${here === id ? '<i>현재 위치</i>' : ''}</div>`;
        h = head('마을 지도', 'TOWN MAP', 'map') + `<div class="tmap"><svg viewBox="0 0 100 60" preserveAspectRatio="none"><path d="M19 6 L50 20.4 L81 6 M17 20.4 L50 20.4 L50 34.8 L83 34.8 M50 34.8 L17 49.2 M50 34.8 L83 49.2" /></svg>`
          + node('home', 4, 2, '나의 집', '침대 · 옷장 · 책상 · 상자')
          + node('restaurant', 66, 2, '비터블룸 식당', `${d.open ? '영업 중' : T.isOpenHours('restaurant') ? '영업 가능' : '영업 전'} · ${T.hoursLabel('restaurant')}`)
          + node('alley', 35, 26, '쓴꽃 골목', `노점 ${T.isOpenHours('market') ? '열림' : '닫힘'} · ${T.hoursLabel('market')}`)
          + node('backalley', 2, 26, '식당 뒷골목', '식당 후문 · 쓴꽃 골목 왼쪽 길')
          + node('plaza', 35, 50, '마을 광장', '우물 · 주민 집 · 여관 · 잡화점')
          + node('street', 68, 50, '상점 거리', '아직 길이 닫혀 있음', true) + node('harbor', 68, 74, '항구', '아직 길이 닫혀 있음', true) + node('forest', 2, 74, '숲길', '아직 갈 수 없음', true) + '</div>'
          + `<p class="desc">${T.dateLabel()} ${T.clock()} (${T.phase()}) · 오늘의 일: ${d.dailyEvent ? esc(d.dailyEvent.name) : '없음'} · 날씨: ${esc(BB.Weather.label())}</p>`;
      }
      el.innerHTML = `<div class="panel wide ${panelView === 'inventory' ? 'invp' : ''}">${h}</div>`;
    },

    // ── 대화창 ──
    // {name, role, portrait, lines[], then}
    say(cfg) {
      dlg = { ...cfg, i: 0, shown: 0 };
      UI.syncPause(); UI.renderDialogue(); UI.typeLine();
    },
    renderDialogue() {
      const el = $('dialogue'); el.hidden = !dlg; if (!dlg) return;
      const purl = BB.PortraitURL && BB.PortraitURL[dlg.portrait];
      el.innerHTML = `<div class="dbox ${purl ? 'has-p' : ''}">${purl ? `<div class="portrait"><img src="${purl}" alt=""></div>` : ''}<div class="dtext"><div class="dname"><b>${esc(dlg.name)}</b>${dlg.role ? `<small>${esc(dlg.role)}</small>` : ''}</div><p id="dline"></p><span class="dnext">▼ ${esc(BB.Input.label('interact'))} · 클릭</span></div></div>`;
    },
    typeLine() {
      clearInterval(dlg.timer);
      const line = dlg.lines[dlg.i], sp = { slow: 45, normal: 24, fast: 10, instant: 0 }[S.settings.textSpeed] ?? 24;
      dlg.shown = 0; const p = $('dline');
      if (!sp) { dlg.shown = line.length; p.textContent = line; return; }
      dlg.timer = setInterval(() => {
        dlg.shown++; p.textContent = line.slice(0, dlg.shown);
        if (dlg.shown % 3 === 1) BB.Bus.emit('sfx', 'type');
        if (dlg.shown >= line.length) clearInterval(dlg.timer);
      }, sp);
    },
    advance() {
      if (!dlg) return;
      const line = dlg.lines[dlg.i];
      if (dlg.shown < line.length) { clearInterval(dlg.timer); dlg.shown = line.length; $('dline').textContent = line; return; }
      dlg.i++;
      if (dlg.i < dlg.lines.length) return UI.typeLine();
      const then = dlg.then; dlg = null; $('dialogue').hidden = true; UI.markClosed(); UI.syncPause();
      then && then();
    },
  });

  // ── 동작 ──
  function setOption(key, i) {
    const v = OPTS[key][i][0];
    if (key === 'screenMode') return BB.Display.setMode(v);
    S.set(key, v);
    UI.applySettings(); UI.inv();
  }
  function rebind(a, slot, btn) {
    btn.textContent = '키를 누르세요…'; btn.classList.add('wait');
    const I = BB.Input, nm = (x) => (I.ACTIONS.find((r) => r[0] === x) || [0, x])[1];
    I.capture((code) => {
      if (!code) { UI.toast('키 변경을 취소했습니다.'); return UI.rerender(); }
      const c = I.conflict(a, slot, code);
      if (!c) { I.assign(a, slot, code); UI.toast(`${nm(a)}: ${I.keyName(code)}`); return UI.rerender(); }
      UI.rerender();
      UI.confirm({ title: '이미 사용 중인 키입니다', text: `${I.keyName(code)} 키는 '${nm(c.a)}'에 지정되어 있습니다. 두 동작의 키를 서로 바꿀까요?`,
        buttons: [{ label: '키 교체', sub: `${nm(a)} ↔ ${nm(c.a)}`, fn: () => { const r = I.assign(a, slot, code, true); UI.toast(r === 'ok' ? `${nm(a)}: ${I.keyName(code)}` : `교체할 수 없습니다. '${nm(c.a)}'에는 키가 하나 이상 있어야 합니다.`); UI.applySettings(); UI.rerender(); } },
          { label: '기존 키 유지', fn: () => UI.toast('기존 키를 유지했습니다.') }] });
    });
  }
  function toTitleAsk() {
    const un = S.unsaved();
    if (un <= 3) return UI.confirm({ title: '타이틀로 돌아갈까요?', text: '진행 상황은 모두 저장되어 있습니다.', buttons: [{ label: '타이틀로', fn: () => BB.toTitle(false) }, { label: '취소', fn: () => {} }] });
    UI.confirm({ title: '저장하지 않은 진행이 있습니다', text: `마지막 저장 이후 ${UI.fmtPlay(un)} 진행했습니다. 저장 슬롯은 지워지지 않습니다.`,
      buttons: [{ label: '자동 저장 후 타이틀로', fn: () => BB.toTitle(true) }, { label: '저장하지 않고 타이틀로', danger: true, fn: () => BB.toTitle(false) }, { label: '취소', fn: () => {} }] });
  }
  function menuAct(act) {
    const [a, b] = act.split(':');
    if (a === 'resume') return UI.closeMenu();
    if (a === 'view') return UI.menu(b);
    if (a === 'pclose') return UI.closePanel();
    if (a === 'tback') return UI.titleSub(null);
    if (a === 'fstoggle') return BB.Display.toggleFullscreen();
    if (a === 'resetkeys') { BB.Input.reset(); UI.applySettings(); UI.toast('기본 조작키로 복원했습니다.'); return UI.rerender(); }
    if (a === 'title') return toTitleAsk();
    if (a === 'save') {
      const go = () => { if (S.saveTo(b)) { UI.toast(`슬롯 ${b}에 저장했습니다.`); UI.menu('save'); } else UI.toast('저장하지 못했습니다. (브라우저 저장소를 쓸 수 없음)'); };
      const info = S.slotInfo(b);
      if (!info.empty) return UI.confirm({ title: `슬롯 ${b}에 덮어쓸까요?`, text: info.meta ? `${info.meta.day}일째 · ${UI.fmtDate(info.meta.savedAt)} 기록이 지금 진행으로 바뀝니다.` : '손상된 기록을 새 기록으로 바꿉니다.', buttons: [{ label: '덮어쓰기', danger: true, fn: go }, { label: '취소', fn: () => {} }] });
      return go();
    }
    if (a === 'pick') { selSlot = b; return titleLike() ? UI.titleSub('load') : UI.renderMenu(); }
    if (a === 'doload') {
      const id = selSlot; if (!id) return;
      const go = () => { if (!S.loadFrom(id)) return UI.toast('불러오지 못했습니다. 저장 데이터가 손상되었습니다. 다른 슬롯은 안전합니다.'); menuView = null; $('menu').hidden = true; UI.closeModal(); BB.startWorld(); UI.toast(`${id === 'auto' ? '자동 저장' : '슬롯 ' + id}을(를) 불러왔습니다.`); };
      if (!titleLike()) return UI.confirm({ title: '불러올까요?', text: S.unsaved() > 3 ? `저장하지 않은 진행 ${UI.fmtPlay(S.unsaved())}이(가) 사라집니다. 지금 진행 중인 게임은 불러온 기록으로 바뀝니다.` : '지금 진행 중인 게임은 불러온 기록으로 바뀝니다.', buttons: [{ label: '불러오기', danger: true, fn: go }, { label: '취소', fn: () => {} }] });
      return go();
    }
  }
  const titleLike = () => UI.titleOn();

  document.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t || t.disabled) return;
    const ds = t.dataset;
    BB.Bus.emit('sfx', 'click');
    if (t.id === 'gear') return UI.openSettings();
    if (ds.cb !== undefined) { const b = confirmCfg.buttons[+ds.cb]; UI.closeConfirm(); return b.fn(); }
    if (ds.close !== undefined) return UI.closeModal();
    if (ds.i !== undefined) return UI.pick(+ds.i);
    if (ds.t) return UI.titleAct(ds.t);
    if (ds.tab) { setTab = ds.tab; UI.rerender(); document.querySelectorAll('.sets, .sbody').forEach((e) => (e.scrollTop = 0)); return; }
    if (ds.set) { setOption(ds.set, +ds.v); return UI.rerender(); }
    if (ds.bind) { const [a, s] = ds.bind.split(':'); return rebind(a, +s, t); }
    if (ds.preview) { BB.Audio.unlock(); BB.Audio.play(ds.preview); document.querySelectorAll('[data-preview]').forEach((b) => b.classList.toggle('on', b.dataset.preview === ds.preview)); return; }   // 창을 다시 그리지 않고 표시만 바꾼다 (스크롤·창이 흔들리지 않게)
    if (ds.sfx) { BB.Audio.unlock(); return BB.Audio.sfx(ds.sfx, { surface: 'wood' }); }
    if (ds.cat) { invCat = ds.cat; invSel = null; return UI.renderPanel(); }
    if (ds.sort) { S.sortInv(ds.sort); invSel = null; return UI.renderPanel(); }
    if (ds.iact) return invAct(ds.iact);
    if (ds.act) return menuAct(ds.act);
  });
  document.addEventListener('input', (e) => {
    if (e.target.dataset && e.target.dataset.zoom) {           // 카메라 줌: 움직이는 즉시 적용
      BB.Display.setZoom(+e.target.value); e.target.nextElementSibling.textContent = S.settings.camZoom + '%'; return;
    }
    const k = e.target.dataset && e.target.dataset.range; if (!k) return;
    S.settings[k] = +e.target.value / 100; e.target.nextElementSibling.textContent = e.target.value;
    S.saveSettings();
  });
  document.addEventListener('pointerdown', (e) => { if (dlg && e.target.closest('#dialogue')) UI.advance(); });

  // ── 키 라우터 ──
  function focusMove(root, dir) {
    const els = [...root.querySelectorAll('button:not(:disabled)')].filter((b) => b.offsetParent);
    if (!els.length) return;
    let i = els.indexOf(document.activeElement);
    i = i < 0 ? (dir > 0 ? 0 : els.length - 1) : (i + dir + els.length) % els.length;
    els[i].focus();
  }
  function activate(root, e) {
    const a = document.activeElement;
    if (a && a.tagName === 'BUTTON' && root.contains(a)) { e.preventDefault(); a.click(); return true; }
    return false;
  }
  BB.Input.on((a, e) => {
    if (e.target && e.target.tagName === 'INPUT' && /Arrow/.test(e.code)) return true;
    const nav = (root) => { if (a === 'up') focusMove(root, -1); else if (a === 'down') focusMove(root, 1); };
    if (confirmCfg) {
      if (a === 'menu') { const last = confirmCfg.buttons[confirmCfg.buttons.length - 1]; UI.closeConfirm(); last.fn(); }
      else if (a === 'interact') activate($('confirm'), e);
      else nav($('confirm'));
      return true;
    }
    if (dlg) { if (a === 'interact' || a === 'space' || a === 'menu') { e.preventDefault(); UI.advance(); } return true; }
    if (UI.titleOn()) {
      const root = subView ? $('t-sub') : $('t-menu');
      if (a === 'menu' && subView) UI.titleSub(null);
      else if (a === 'interact') activate(root, e);
      else nav(root);
      return true;
    }
    if (UI.legacyOpen()) {
      if (a === 'menu' || (a === 'interact' && e.code !== 'Enter')) { UI.closeModal(); return true; }
      if (a === 'interact') { activate($('modal'), e); return true; }
      if (a.startsWith('digit')) { UI.pick(+a.slice(5) - 1); return true; }
      nav($('modal')); return true;
    }
    if (BB.Win && BB.Win.isOpen()) {            // 경영 화면 창: Esc = 가장 최근 창부터 닫기
      if (document.getElementById('ctxm')) { if (a === 'menu') BB.ctxClose(); return true; }   // 우클릭 메뉴가 먼저 닫힘
      if (e.target && e.target.tagName === 'INPUT' && a !== 'menu') return true;
      if (a === 'menu') { BB.Win.back(); return true; }
      if (a === 'interact') { if (e.code === 'Enter') activate($('win'), e); else BB.Win.back(); return true; }
      if (a.startsWith('digit')) { const v = BB.Win.top(); if (v.key) { v.key(+a.slice(5) - 1); BB.Win.refresh(); } return true; }
      nav($('win')); return true;
    }
    if (menuView) {
      if (a === 'menu') { if (menuView === 'main' || menuFromGear) UI.closeMenu(); else UI.menu('main'); }
      else if (a === 'interact') activate($('menu'), e);
      else nav($('menu'));
      return true;
    }
    if (panelView) { if (document.getElementById('ctxm')) { if (a === 'menu') BB.ctxClose(); return true; } if (a === 'menu' || a === panelView) UI.closePanel(); return true; }
    const sc = BB.scene;
    if (!sc || !BB.game.scene.isActive('world')) return false;
    if (a === 'menu') { if (sc.placer.active) sc.placer.cancel(); else if (sc.kitchen.prep) sc.kitchen.cancelPrep(); else UI.menu(); return true; }
    if (a === 'rotate') { if (sc.placer.active) { sc.placer.rotate(); return true; } return false; }
    if (a === 'interact') { e.preventDefault(); sc.onAction(); return true; }
    if (a === 'space') { if (sc.kitchen.prep) sc.kitchen.chop(); return true; }
    if (a === 'people') { if (!sc.busy && !sc.kitchen.prep && !sc.placer.active) BB.Win.open(BB.Views.residents()); return true; }
    if (a === 'inventory' || a === 'quest' || a === 'map') { if (!sc.busy && !sc.kitchen.prep && !sc.placer.active) { BB.Bus.emit('sfx', 'click'); UI.panel(a); } return true; }
    return false;
  });
  BB.Bus.on('fullscreen', () => UI.rerender());
})();

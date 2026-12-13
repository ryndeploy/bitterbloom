// 경영 화면 창 시스템 (BB.Win) + 화면들: 계산대 대시보드 · 장부 · 시설 업그레이드 · 인테리어 상점 · 홀/집 꾸미기 · 자금 이동 · 조리 도구 보관대 · 창고
// 창은 스택으로 쌓인다: Esc / '이전' = 가장 최근 창만 닫기, '닫기' = 모두 닫기. 창이 열려 있으면 캐릭터 이동·상호작용이 막힌다(UI.blocking).
// 모든 숫자는 실제 게임 데이터(S.data)에서 읽고, 버튼은 기존 게임 함수(구매·장착·보관)를 그대로 부른다.
(function () {
  const S = BB.State, UI = BB.UI, $ = UI.$, esc = UI.esc, icon = UI.icon, two = UI.two;
  const hm = (m) => `${two(Math.floor(m / 60) % 24)}:${two(Math.floor(m % 60))}`;
  const nyang = (n) => `${n}냥`;
  const sc = () => BB.scene;

  // ── 이미지: 게임 텍스처(가구·시설) → 데이터 URL · 작은 픽셀 아이콘 ──
  const texCache = {};
  const texURL = (BB.texURL = (key) => {
    if (texCache[key]) return texCache[key];
    const b = BB.bootScene; if (!b || !b.textures.exists(key)) return '';
    const src = b.textures.get(key).getSourceImage(), c = document.createElement('canvas');
    c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0);
    return (texCache[key] = c.toDataURL());
  });
  function pix(rows, pal) {
    const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; const x = c.getContext('2d');
    rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) if (pal[r[i]]) { x.fillStyle = pal[r[i]]; x.fillRect(i, y, 1, 1); } });
    return c.toDataURL();
  }
  const O = '#0b0d16';
  const ICON = {};
  function buildIcons() {
    if (ICON.ledger) return;
    ICON.ledger = pix(['..oooooooo..', '.oRRRRRRRRo.', '.oRyyyyyyRo.', '.oRRRRRRRRo.', '.oRppppppRo.', '.oRpLLLLpRo.', '.oRppppppRo.', '.oRpLLLLpRo.', '.oRppppppRo.', '.oRRRRRRRRo.', '..oooooooo..'],
      { o: O, R: '#7a3a2a', y: '#d8b060', p: '#e8dcc0', L: '#9a8a70' });
    ICON.lock = pix(['..oooo..', '.o....o.', '.o....o.', 'oooooooo', 'oyyyyyyo', 'oyyooyyo', 'oyyyyyyo', 'oooooooo'], { o: O, y: '#c8a25a' });
    ICON.bag = pix(['....oooo....', '...o....o...', '..oooooooo..', '.oBBBBBBBBo.', 'oBBbBBBBbBBo', 'oBBBBBBBBBBo', 'oBBByyyyBBBo', 'oBBBByyBBBBo', 'oBBBBBBBBBBo', 'oBbBBBBBBbBo', '.oBBBBBBBBo.', '..oooooooo..'],
      { o: O, B: '#8a5a32', b: '#5a3a20', y: '#d8b060' });
    ICON.swap = pix(['....o.......', '...oyo......', '..oyyyooooo.', '.oyyyyyyyyo.', '..oyyyooooo.', '...oyo......', '....o..o....', '.......oyo..', '.ooooooyyyo.', '.oyyyyyyyyyo', '.ooooooyyyo.', '.......oyo..'], { o: O, y: '#d8b060' });
  }

  // ── 창 스택 ──
  const W = (BB.Win = {
    stack: [],
    el() {
      let e = $('win');
      if (!e) {
        e = document.createElement('div'); e.id = 'win'; e.hidden = true;
        $('ui').insertBefore(e, $('modal'));
        e.addEventListener('click', onClick); e.addEventListener('contextmenu', onCtx);
        e.addEventListener('input', (ev) => { const v = W.top(); if (v && v.onInput) v.onInput(ev.target); });
      }
      return e;
    },
    isOpen() { return W.stack.length > 0; },
    top() { return W.stack[W.stack.length - 1]; },
    open(v) {
      buildIcons();
      if (UI.legacyOpen && UI.legacyOpen()) UI.closeModal();
      W.stack.push(v); v.onOpen && v.onOpen(); W.render(); BB.Bus.emit('sfx', 'click');
    },
    back() { const v = W.stack.pop(); v && v.onClose && v.onClose(); UI.markClosed(); W.render(); },
    closeAll() { while (W.stack.length) W.back(); },
    refresh() { if (W.isOpen()) W.render(); },
    render() {
      const e = W.el(), v = W.top(); ctxClose();
      if (!v) { e.hidden = true; e.innerHTML = ''; return; }
      const focusId = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.fk : null;
      const sub = typeof v.sub === 'function' ? v.sub() : v.sub;
      e.hidden = false;
      e.innerHTML = `<div class="panel bw ${v.cls || ''}"><header class="bwh">${W.stack.length > 1 ? `<button class="bwback" data-wback title="이전 화면 (Esc)">◀ 이전</button>` : ''}`
        + `${v.img ? `<img class="bwhi" src="${v.img}" alt="">` : ''}<span class="bwt"><h2>${esc(v.title)}</h2>${sub ? `<small>${esc(sub)}</small>` : ''}</span>`
        + `<button class="x" data-wclose>닫기 ${esc(BB.Input.label('menu'))}</button></header><div class="bwb">${v.render()}</div></div>`;
      if (focusId) { const f = e.querySelector(`[data-fk="${focusId}"]`); f && f.focus({ preventScroll: true }); }
      v.after && v.after(e);
    },
  });
  function onClick(ev) {
    if (ev.target.closest('[data-wback]')) return W.back();
    if (ev.target.closest('[data-wclose]')) return W.closeAll();
    if (ev.target === W.el()) return W.back();                 // 창 바깥(어두운 곳) 클릭 = 이전
    const el = ev.target.closest('[data-w]'); if (!el || el.disabled) return;
    const v = W.top(); if (!v || !v.act) return;
    BB.Bus.emit('sfx', 'click');
    v.act(el.dataset.w, el.dataset.a, el, ev);
    if (W.top() === v) W.render();
  }
  function onCtx(ev) {
    const v = W.top(); if (!v || !v.ctx) return;
    const el = ev.target.closest('[data-ctx]'); if (!el) return;
    ev.preventDefault(); v.ctx(el, ev);
  }
  // 작은 우클릭 메뉴: items [{label, fn, disabled, danger}]
  function ctxOpen(ev, items) {
    ctxClose(); if ($('itip')) $('itip').hidden = true;
    const m = document.createElement('div'); m.id = 'ctxm'; m.className = 'box';
    m.innerHTML = items.map((it, i) => `<button data-ci="${i}" ${it.disabled ? 'disabled' : ''} class="${it.danger ? 'danger' : ''}">${esc(it.label)}</button>`).join('');
    $('ui').appendChild(m);
    const ui = $('ui').getBoundingClientRect(), r = m.getBoundingClientRect();
    let x = ev.clientX - ui.left, y = ev.clientY - ui.top;
    if (x + r.width > ui.width) x -= r.width; if (y + r.height > ui.height) y -= r.height;
    m.style.left = x + 'px'; m.style.top = y + 'px';
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-ci]'); if (!b || b.disabled) return; ctxClose(); items[+b.dataset.ci].fn(); });
  }
  function ctxClose() { const m = $('ctxm'); if (m) m.remove(); }
  BB.ctxMenu = ctxOpen; BB.ctxClose = ctxClose;
  document.addEventListener('pointerdown', (e) => { if ($('ctxm') && !e.target.closest('#ctxm')) ctxClose(); }, true);

  // 공통 조각
  const stat = (label, value, cls = '') => `<div class="bstat ${cls}"><small>${esc(label)}</small><b>${esc(value)}</b></div>`;
  const badge = (st) => {
    const M = { use: ['사용 중', 'st-use'], own: ['보유 중', 'st-own'], none: ['미보유', 'st-none'], lock: ['잠김', 'st-lock'], buy: ['구매 가능', 'st-buy'], max: ['최대 단계', 'st-use'], poor: ['자금 부족', 'st-none'] }[st];
    return M ? `<span class="bbadge ${M[1]}">${st === 'lock' ? `<img src="${ICON.lock}" alt="">` : ''}${M[0]}</span>` : '';
  };
  const btn = (w, label, opt = {}) => `<button class="btn bwbtn ${opt.cls || ''}" data-w="${w}" ${opt.a != null ? `data-a="${esc(opt.a)}"` : ''} ${opt.disabled ? 'disabled' : ''} ${opt.tip ? `title="${esc(opt.tip)}"` : ''} data-fk="${w}:${opt.a ?? ''}"><b>${esc(label)}</b>${opt.sub ? `<small>${esc(opt.sub)}</small>` : ''}</button>`;
  const img = (src, cls = '') => (src ? `<img class="bimg ${cls}" src="${src}" alt="">` : '');

  // ── 장부 데이터 ──
  const LCAT = { food: '음식 판매', ingredient: '식재료 구매', wage: '직원 급여', facility: '시설 업그레이드', interior: '인테리어 구매', etc: '기타' };
  const TRANSFER = ['개인 인출', '개인 입금'];
  BB.LedgerCat = (cat) => ({ '요리 판매': 'food', 식재료: 'ingredient', 급여: 'wage', '직원 급여': 'wage', '시설 투자': 'facility', 인테리어: 'interior' }[cat] || 'etc');
  const sumObj = (o, skip = []) => Object.entries(o || {}).filter(([k]) => !skip.includes(k)).reduce((a, [, v]) => a + v, 0);
  function dayBook(sel) {   // sel: 'today' | history 번호
    const d = S.data;
    if (sel === 'today') return { day: d.day, income: d.ledger.today.income, expense: d.ledger.today.expense, tx: d.ledger.today.tx || [], today: true };
    const h = d.ledger.history[sel]; return h ? { day: h.day, income: h.income, expense: h.expense, tx: h.tx || null } : null;
  }

  // ── 계산대 대시보드 ──
  const V = (BB.Views = {});
  V.register = () => ({
    title: '계산대', cls: 'w-reg', img: texURL('register'),
    sub: () => `${BB.Time.dateLabel()} ${BB.Time.clock()} · ${BB.Weather.label()} · 평판 ${Math.round(S.data.reputation)} · 분위기 ${sc() && sc().customers ? sc().customers.ambience() : 0}`,
    render() {
      const d = S.data, t = d.ledger.today, inc = sumObj(t.income, TRANSFER), exp = sumObj(t.expense, TRANSFER);
      const tiles = [
        ['ledger', ICON.ledger, '장부 보기', '날짜별 매출·지출과 거래 내역'],
        ['upgrade', texURL('stove'), '시설 업그레이드', '주방 화력 · 저장고 · 테이블 · 간판'],
        ['decor', texURL('bloomvase'), '인테리어 상점', '가구와 장식 구입'],
        ['storage', texURL('fridge'), '창고 관리', '냉장고 · 식재료 선반'],
        ['place', texURL('candelabra'), '홀 꾸미기', '보관 중인 장식 배치 · 치우기'],
        ['money', ICON.swap, '자금 이동', '가게 자금 ↔ 개인 지갑'],
        ['staff', faceURL('staff_navy'), '직원 관리', `고용 ${BB.StaffSys.list().length}/${BB.StaffSys.max()}명 · 모집 · 업무 · 급여`],
        ['residents', faceURL('npc_elder'), '주민 수첩', `만난 주민 ${Object.keys(BB.Residents).filter((id) => BB.ResidentSys.rel(id).met).length}명 · 호감 · 부탁`],
      ];
      return `<div class="bsum">${stat('오늘 매출', nyang(inc), 'inc')}${stat('오늘 지출', nyang(exp), 'exp')}${stat('순이익', `${inc - exp >= 0 ? '+' : ''}${inc - exp}냥`, inc - exp >= 0 ? 'inc' : 'exp')}${stat('가게 자금', nyang(d.money))}${stat('개인 지갑', nyang(d.wallet))}</div>`
        + (BB.Restroom ? `<p class="bnote wcst">화장실 — ${BB.Restroom.summary()}${['m', 'w'].some((k) => !BB.Restroom.available(k)) ? ' · 직접 들어가 청소·수리하세요' : ''}</p>` : '')
        + `<div class="btiles">${tiles.map(([k, src, n, s], i) => `<button class="btile" data-w="go" data-a="${k}" data-fk="go:${k}"><span class="num">${i + 1}</span>${img(src, 'tile')}<span><b>${esc(n)}</b><small>${esc(s)}</small></span></button>`).join('')}</div>`;
    },
    act(w, a) {
      if (w !== 'go') return;
      const map = sc() ? sc().mapId : 'restaurant';
      ({ ledger: () => W.open(V.ledger()), upgrade: () => W.open(V.upgrade()), decor: () => W.open(V.decor(map)), storage: () => W.open(V.storagePick()),
        place: () => W.open(V.place(map)), money: () => W.open(V.money()), staff: () => W.open(V.staff()), residents: () => W.open(V.residents()) })[a]();
    },
    key(n) { const k = ['ledger', 'upgrade', 'decor', 'storage', 'place', 'money', 'staff', 'residents'][n]; if (k) this.act('go', k); },
  });

  // ── 장부 ──
  V.ledger = () => {
    let sel = 'today', cat = 'all', older = false;
    return {
      title: '장부', cls: 'w-ledger', img: ICON.ledger,
      sub: () => `누적 매출 ${S.data.stats.earned}냥 · 누적 지출 ${S.data.stats.spent}냥 · 서빙 ${S.data.stats.served}명`,
      render() {
        const d = S.data, hist = d.ledger.history, last = hist.length - 1;
        const b = dayBook(sel) || dayBook('today');
        const inc = sumObj(b.income, TRANSFER), exp = sumObj(b.expense, TRANSFER);
        const dayTabs = `<nav class="tabs small"><button data-w="day" data-a="today" class="${sel === 'today' ? 'on' : ''}">오늘 (${d.day}일째)</button>`
          + (last >= 0 ? `<button data-w="day" data-a="${last}" class="${sel === last ? 'on' : ''}">어제 (${hist[last].day}일째)</button>` : '')
          + (last >= 1 ? `<button data-w="older" class="${older || (sel !== 'today' && sel < last) ? 'on' : ''}">이전 날짜 ▾</button>` : '') + `</nav>`
          + (older && last >= 1 ? `<div class="bdays">${hist.slice(0, last).map((h, i) => ({ h, i })).reverse().slice(0, 20).map(({ h, i }) => `<button data-w="day" data-a="${i}" class="${sel === i ? 'on' : ''}">${h.day}일째 <small class="${h.net >= 0 ? 'inc' : 'exp'}">${h.net >= 0 ? '+' : ''}${h.net}</small></button>`).join('')}</div>` : '');
        const sum = `<div class="bsum">${stat(b.today ? '오늘 총매출' : `${b.day}일째 매출`, nyang(inc), 'inc')}${stat('총지출', nyang(exp), 'exp')}${stat('순이익', `${inc - exp >= 0 ? '+' : ''}${inc - exp}냥`, inc - exp >= 0 ? 'inc' : 'exp')}${stat('사업 자금', nyang(d.money))}${stat('개인 소지금', nyang(d.wallet))}</div>`;
        const cats = `<nav class="tabs small">${[['all', '전체 내역'], ...Object.entries(LCAT)].map(([k, n]) => `<button data-w="cat" data-a="${k}" class="${cat === k ? 'on' : ''}">${n}</button>`).join('')}</nav>`;
        let rows;
        if (b.tx) {
          const list = b.tx.filter((x) => cat === 'all' || (x.w ? 'etc' : BB.LedgerCat(x.cat)) === cat).slice().reverse();
          rows = list.length ? list.map((x) => `<div class="btx ${x.amt >= 0 ? 'inc' : 'exp'}"><span class="tm">${hm(x.m)}</span><span class="why">${esc(x.why)}${x.w ? ' <em>지갑</em>' : ''}</span><span class="ty">${esc(x.w ? '개인 지갑' : LCAT[BB.LedgerCat(x.cat)])}</span><span class="am">${x.amt >= 0 ? '+' : '−'}${Math.abs(x.amt)}냥</span></div>`).join('')
            : `<p class="bempty">${cat === 'all' ? '아직 거래가 없습니다.' : `${LCAT[cat]} 거래가 없습니다.`}${cat === 'wage' ? ' (직원 급여는 직원을 고용하면 기록됩니다)' : ''}</p>`;
        } else {
          // 거래별 기록을 쌓기 전의 날: 분류별 합계만 있다
          const lines = [...Object.entries(b.income).map(([k, v]) => [k, v]), ...Object.entries(b.expense).map(([k, v]) => [k, -v])].filter(([k]) => cat === 'all' || BB.LedgerCat(k) === cat);
          rows = `<p class="bnote">이 날은 거래별 기록을 시작하기 전이라 분류별 합계만 남아 있습니다.</p>`
            + (lines.length ? lines.map(([k, v]) => `<div class="btx ${v >= 0 ? 'inc' : 'exp'}"><span class="tm">—</span><span class="why">${esc(k)} 합계</span><span class="ty">${esc(LCAT[BB.LedgerCat(k)])}</span><span class="am">${v >= 0 ? '+' : '−'}${Math.abs(v)}냥</span></div>`).join('') : '<p class="bempty">기록이 없습니다.</p>');
        }
        return dayTabs + sum + cats + `<div class="bbook"><div class="btx head"><span class="tm">시간</span><span class="why">내용</span><span class="ty">종류</span><span class="am">금액</span></div>${rows}</div>`;
      },
      act(w, a) {
        if (w === 'day') { sel = a === 'today' ? 'today' : +a; if (sel === 'today' || sel === S.data.ledger.history.length - 1) older = false; }
        if (w === 'older') older = !older;
        if (w === 'cat') cat = a;
      },
    };
  };

  // ── 시설 업그레이드 ──
  const UPFX = {
    stove: (l) => `냄비·팬 조리 시간 ${l ? `-${15 * l}%` : '기본'}`, oven: (l) => `오븐 조리 시간 ${l ? `-${15 * l}%` : '기본'}`,
    fridge: (l) => `냉장고·선반 보관량 각 ${30 + 10 * l}개`, tables: (l) => (['기본 테이블만', '대형 8인 테이블 추가', '대형 8인 + 2인 테이블 추가'][l] || `홀 테이블 ${l}조 추가`),
    buffet: (l) => `뷔페 진열 ${3 + 2 * l}칸`, bag: (l) => `가방 ${8 + 2 * l}칸`,
    knife: (l) => (l ? '검은강철 칼 보유 (손질 성공 구간 28%)' : '무딘 식칼만 (손질 성공 구간 20%)'), sign: (l) => `손님 방문 간격 ${l ? `-${12 * l}%` : '기본'}`,
  };
  const UPIMG = { stove: () => texURL('stove'), oven: () => texURL('oven'), fridge: () => texURL('fridge'), tables: () => texURL('bigtable'), buffet: () => texURL('buffet'), bag: () => ICON.bag, knife: () => BB.IconURL.knife_sharp, sign: () => texURL('sign_open') };
  const upState = (k) => { const d = S.data, u = BB.Upgrades[k], l = d.upgrades[k], cost = u.cost[l]; return { u, l, max: u.cost.length, cost, st: cost == null ? 'max' : d.money >= cost ? 'buy' : 'poor' }; };
  V.upgrade = () => {
    let sel = Object.keys(BB.Upgrades)[0];
    return {
      title: '시설 업그레이드', cls: 'w-up', img: texURL('stove'), sub: () => `가게 자금 ${S.data.money}냥 · 업그레이드 비용은 가게 자금에서 냅니다`,
      render() {
        const list = Object.keys(BB.Upgrades).map((k) => { const s = upState(k); return `<button class="brow ${sel === k ? 'sel' : ''}" data-w="sel" data-a="${k}" data-fk="sel:${k}">${img(UPIMG[k](), 'row')}<span><b>${esc(s.u.name)}</b><small>Lv ${s.l} / ${s.max}</small></span>${badge(s.st)}</button>`; }).join('');
        const s = upState(sel), d = S.data, lack = s.cost != null && d.money < s.cost ? s.cost - d.money : 0;
        const det = `<div class="bdet">${img(UPIMG[sel](), 'big')}<h3>${esc(s.u.name)}</h3><p class="bdesc">${esc(s.u.desc)}</p>`
          + `<dl class="bkv"><dt>현재 레벨</dt><dd>Lv ${s.l} / ${s.max}</dd><dt>다음 레벨</dt><dd>${s.cost == null ? '— (최대 단계)' : `Lv ${s.l + 1}`}</dd>`
          + `<dt>현재 효과</dt><dd>${esc(UPFX[sel](s.l))}</dd>${s.cost == null ? '' : `<dt>업그레이드 후</dt><dd class="up">${esc(UPFX[sel](s.l + 1))}</dd>`}`
          + `<dt>비용</dt><dd>${s.cost == null ? '—' : nyang(s.cost)}</dd><dt>필요한 재료</dt><dd>없음</dd><dt>가게 자금</dt><dd>${nyang(d.money)}</dd></dl>`
          + (lack ? `<p class="bwarn">자금이 ${lack}냥 부족합니다.</p>` : '') + `</div>`;
        return `<div class="bcols2"><div class="blist">${list}</div>${det}</div><div class="bfoot">${btn('buy', s.cost == null ? '최대 단계' : `업그레이드 · ${s.cost}냥`, { disabled: s.cost == null || lack > 0, cls: 'primary', tip: lack ? `자금 ${lack}냥 부족` : '' })}${btn('back', '돌아가기')}</div>`;
      },
      act(w, a) {
        if (w === 'sel') sel = a;
        if (w === 'back') return W.back();
        if (w === 'buy') {
          const s = upState(sel); if (s.cost == null || S.data.money < s.cost) return;
          UI.confirm({ title: `${s.u.name} 업그레이드`, text: `${s.cost}냥을 내고 Lv ${s.l + 1}로 올립니다.\n${UPFX[sel](s.l)} → ${UPFX[sel](s.l + 1)}`,
            buttons: [{ label: '업그레이드', fn: () => { sc().manage.buyUpgrade(sel); W.refresh(); } }, { label: '취소', fn: () => {} }] });
        }
      },
    };
  };

  // ── 인테리어 상점 ──
  const DCATS = [['table', '테이블'], ['chair', '의자'], ['counter', '조리대'], ['storage', '수납장'], ['light', '조명'], ['decor', '장식품'], ['wall', '벽 장식'], ['floor', '바닥재']];
  const DCAT = { sqtable: 'table', duotable: 'table', longtable: 'table', bigtable: 'table', rtable: 'table', chair: 'chair', plant: 'decor', barrel: 'storage', crate: 'storage', bookshelf: 'storage', candelabra: 'light', bloomvase: 'decor', statue: 'decor', armchair: 'chair' };
  const decorTex = (k) => { const d = BB.ObjDefs[k] || {}; return texURL(d.bySeat ? d.tex + '_r' : d.tex || k); };
  V.decor = (map) => {
    const kind = BB.Maps[map] && BB.Maps[map].restaurant ? 'restaurant' : map === 'home' ? 'home' : 'restaurant';
    const home = kind === 'home', purse = () => (home ? S.data.wallet : S.data.money);
    const all = () => Object.keys(BB.Decor).filter((k) => BB.Decor[k].maps.includes(kind));
    let cat = 'all', sel = all()[0];
    const canPlaceHere = () => sc() && (BB.Maps[sc().mapId].restaurant ? 'restaurant' : sc().mapId) === kind;
    const buy = (k) => { const v = BB.Decor[k]; if (purse() < v.price) return false; if (home) S.addWallet(-v.price, v.name + ' 구입'); else S.addMoney(-v.price, v.name + ' 구입', '인테리어'); S.data.decorStock[k] = (S.data.decorStock[k] || 0) + 1; BB.Audio && BB.Audio.sfx('pay'); return true; };
    return {
      title: home ? '가구 카탈로그' : '인테리어 상점', cls: 'w-decor', img: texURL('bloomvase'),
      sub: () => (home ? `개인 지갑 ${S.data.wallet}냥 · 집 가구는 개인 지갑에서 냅니다` : `가게 자금 ${S.data.money}냥`),
      render() {
        const items = all(), cnt = (c) => items.filter((k) => DCAT[k] === c).length;
        const tabs = `<nav class="tabs small"><button data-w="cat" data-a="all" class="${cat === 'all' ? 'on' : ''}">전체 ${items.length}</button>${DCATS.map(([k, n]) => `<button data-w="cat" data-a="${k}" class="${cat === k ? 'on' : ''}" ${cnt(k) ? '' : 'disabled title="아직 판매하는 물건이 없습니다"'}>${n} ${cnt(k)}</button>`).join('')}</nav>`;
        const shown = items.filter((k) => cat === 'all' || DCAT[k] === cat);
        if (!shown.includes(sel)) sel = shown[0];
        const grid = `<div class="bgrid">${shown.map((k) => { const v = BB.Decor[k]; return `<button class="bcard ${sel === k ? 'sel' : ''} ${purse() < v.price ? 'poor' : ''}" data-w="sel" data-a="${k}" data-fk="sel:${k}">${img(decorTex(k), 'card')}<b>${esc(v.name)}</b><small>${v.price}냥${S.data.decorStock[k] ? ` · 보관 ${S.data.decorStock[k]}` : ''}</small></button>`; }).join('')}</div>`;
        let det = '<div class="bdet"><p class="bempty">물건을 고르세요.</p></div>', foot = '';
        if (sel) {
          const v = BB.Decor[sel], lack = Math.max(0, v.price - purse()), stock = S.data.decorStock[sel] || 0, here = canPlaceHere();
          det = `<div class="bdet">${img(decorTex(sel), 'big')}<h3>${esc(v.name)}</h3><dl class="bkv"><dt>가격</dt><dd>${v.price}냥 (${home ? '개인 지갑' : '가게 자금'})</dd><dt>분류</dt><dd>${esc((DCATS.find((c) => c[0] === DCAT[sel]) || [0, '기타'])[1])}</dd>`
            + (v.seats ? `<dt>좌석</dt><dd>${v.seats} (의자 별도)</dd>` : '') + `<dt>분위기</dt><dd>+${v.amb}</dd><dt>특징</dt><dd>${[v.light ? '조명' : '', v.sit ? '앉을 수 있음' : '', v.rot ? '회전 (R)' : ''].filter(Boolean).join(' · ') || '—'}</dd>`
            + `<dt>놓을 수 있는 곳</dt><dd>${v.maps.map((m) => (m === 'home' ? '나의 집' : '식당')).join(' · ')}</dd><dt>보관 중</dt><dd>${stock}개</dd></dl>` + (v.desc ? `<p class="bnote">${esc(v.desc)}</p>` : '')
            + (lack ? `<p class="bwarn">${home ? '지갑' : '자금'}이 ${lack}냥 부족합니다.</p>` : '') + (here ? '' : `<p class="bnote">미리 놓아 보기·배치는 ${home ? '집' : '식당'} 안에서 할 수 있습니다.</p>`) + `</div>`;
          foot = `<div class="bfoot">${btn('buy', `구매 · ${v.price}냥`, { disabled: lack > 0, cls: 'primary', tip: lack ? `${lack}냥 부족` : '' })}${btn('preview', '놓아 보기', { disabled: !here || lack > 0, sub: '놓으면 구매' })}${btn('place', '배치하기', { disabled: !here || !stock, sub: `보관 ${stock}개` })}${btn('back', '돌아가기')}</div>`;
        }
        return tabs + `<div class="bcols2 decor">${grid}${det}</div>` + foot;
      },
      act(w, a) {
        if (w === 'cat') cat = a;
        if (w === 'sel') sel = a;
        if (w === 'back') return W.back();
        if (w === 'buy' && sel && buy(sel)) BB.Bus.emit('toast', `${BB.Decor[sel].name}을(를) 샀습니다. 보관 중 ${S.data.decorStock[sel]}개`);
        if ((w === 'place' || w === 'preview') && sel && canPlaceHere()) {
          const k = sel; W.closeAll();
          const s = sc(); S.data.decor[s.mapId] = S.data.decor[s.mapId] || [];
          if (w === 'place') s.placer.begin(k); else s.placer.begin(k, { buy: () => buy(k), price: BB.Decor[k].price });
        }
      },
    };
  };
  // 홀 · 집 꾸미기: 보관 중인 장식 배치 · 놓인 장식 치우기
  V.place = (map) => ({
    title: map === 'home' ? '집 꾸미기' : '홀 꾸미기', cls: 'w-place', img: texURL('candelabra'), sub: '통로·문·시설 앞은 막을 수 없습니다 · 배치 중 R: 회전',
    render() {
      const kind = BB.Maps[map] && BB.Maps[map].restaurant ? 'restaurant' : map, here = sc() && sc().mapId === map;
      const stock = Object.entries(S.data.decorStock).filter(([k, n]) => n > 0 && BB.Decor[k] && BB.Decor[k].maps.includes(kind));
      const placed = (S.data.decor[map] || []);
      return (here ? '' : `<p class="bwarn">그 장소 안에 있을 때만 꾸밀 수 있습니다.</p>`)
        + `<h4 class="bh">보관 중 (${stock.reduce((a, [, n]) => a + n, 0)})</h4><div class="bgrid">${stock.map(([k, n]) => `<button class="bcard" data-w="put" data-a="${k}" ${here ? '' : 'disabled'}>${img(decorTex(k), 'card')}<b>${esc(BB.Decor[k].name)}</b><small>${n}개 · 클릭해 배치</small></button>`).join('') || '<p class="bempty">보관 중인 장식이 없습니다. 인테리어 상점에서 구입하세요.</p>'}</div>`
        + `<h4 class="bh">놓여 있는 장식 (${placed.length})</h4><div class="bgrid">${placed.map((p, i) => `<div class="bcard pl">${img(decorTex(p.type), 'card')}<b>${esc(BB.Decor[BB.decorBase(p.type)].name)}</b><small>(${p.x}, ${p.y})</small><span class="bcact"><button data-w="move" data-a="${i}" ${here ? '' : 'disabled'}>옮기기</button><button data-w="take" data-a="${i}" ${here ? '' : 'disabled'}>치우기</button></span></div>`).join('') || '<p class="bempty">놓인 장식이 없습니다.</p>'}</div>`;
    },
    act(w, a) {
      const s = sc(); if (!s || s.mapId !== map) return;
      S.data.decor[map] = S.data.decor[map] || [];
      if (w === 'put') { W.closeAll(); s.placer.begin(a); }
      if (w === 'take') s.placer.remove(+a);
      if (w === 'move') { W.closeAll(); s.placer.pickUp(+a); }
    },
  });
  // 가게 자금 ↔ 개인 지갑
  V.money = () => ({
    title: '자금 이동', cls: 'w-money', img: ICON.swap, sub: '가게 자금은 재료·시설·인테리어에, 개인 지갑은 집 가구·개인 지출에 씁니다',
    render() {
      const d = S.data;
      return `<div class="bsum two">${stat('가게 자금', nyang(d.money))}${stat('개인 지갑', nyang(d.wallet))}</div>`
        + `<div class="bmoney"><div><h4 class="bh">지갑으로 가져가기</h4>${[10, 50].map((n) => btn('out', `${n}냥`, { a: n, disabled: d.money < n, sub: '장부에 개인 인출로 기록' })).join('')}</div>`
        + `<div><h4 class="bh">가게에 넣기</h4>${[10, 50].map((n) => btn('in', `${n}냥`, { a: n, disabled: d.wallet < n, sub: '개인 지갑에서 가게로' })).join('')}</div></div>`;
    },
    act(w, a) { const n = +a; if (w === 'out' && S.data.money >= n) S.transfer(n); if (w === 'in' && S.data.wallet >= n) S.transfer(-n); },
  });

  // ── 조리 도구 보관대 ──
  const TOOLS = [{ id: 'knife_basic', key: 'basic' }, { id: 'knife_sharp', key: 'sharp', up: 'knife' }];
  const toolState = (t) => {
    const d = S.data, owned = !t.up || d.upgrades[t.up] > 0;
    if (d.kitchen.knife === t.key && owned) return 'use';
    if (owned) return 'own';
    const cost = BB.Upgrades[t.up].cost[d.upgrades[t.up]];
    return cost == null ? 'lock' : d.money >= cost ? 'buy' : 'none';
  };
  V.rack = () => {
    let sel = TOOLS.find((t) => t.key === S.data.kitchen.knife) || TOOLS[0];
    return {
      title: '조리 도구 보관대', cls: 'w-rack', img: texURL('toolrack'), sub: '도마에서 쓰는 칼을 고릅니다 · 칼이 좋을수록 손질 성공 구간이 넓어집니다',
      render() {
        const d = S.data, kn = BB.Knives;
        const list = TOOLS.map((t) => `<button class="brow ${sel === t ? 'sel' : ''}" data-w="sel" data-a="${t.key}" data-fk="sel:${t.key}"><span class="iframe ${UI.grade(t.id, 0)[1]}">${icon(t.id)}</span><span><b>${esc(kn[t.key].name)}</b><small>${esc(UI.grade(t.id, 0)[0])}</small></span>${badge(toolState(t))}</button>`).join('');
        const st = toolState(sel), inf = BB.ItemInfo[sel.id] || ['', '', ''], base = kn.basic.zone, z = kn[sel.key].zone;
        const cost = sel.up ? BB.Upgrades[sel.up].cost[d.upgrades[sel.up]] : null, lack = cost != null && st !== 'own' && st !== 'use' ? Math.max(0, cost - d.money) : 0;
        const det = `<div class="bdet"><span class="bigico ${UI.grade(sel.id, 0)[1]}">${icon(sel.id)}</span><h3>${esc(kn[sel.key].name)} ${badge(st)}</h3><p class="bdesc">${esc(inf[0])}</p>`
          + `<dl class="bkv"><dt>등급</dt><dd>${esc(UI.grade(sel.id, 0)[0])}</dd><dt>손질 성공 구간</dt><dd>${Math.round(z * 100)}%</dd><dt>조리 성공률 보정</dt><dd>${z > base ? `+${Math.round((z - base) * 100)}%p (무딘 식칼 대비)` : '기본'}</dd>`
          + `<dt>얻는 방법</dt><dd>${esc(inf[1])}</dd><dt>장착 상태</dt><dd>${st === 'use' ? '지금 손에 든 칼' : st === 'own' ? '보관대에 있음' : '아직 없음'}</dd></dl>`
          + (st === 'none' ? `<p class="bwarn">구매하려면 가게 자금이 ${lack}냥 더 필요합니다.</p>` : '') + `</div>`;
        const cur = TOOLS.find((t) => t.key === d.kitchen.knife) || TOOLS[0];
        const side = `<div class="bslots"><h4 class="bh">장착 슬롯</h4><div class="bslot on"><small>칼 (도마 손질)</small><span class="iframe ${UI.grade(cur.id, 0)[1]}">${icon(cur.id)}</span><b>${esc(kn[cur.key].name)}</b></div>`
          + `<p class="bnote">냄비·팬·오븐은 주방 시설이라 계산대의 시설 업그레이드에서 강화합니다.</p></div>`;
        return `<div class="bcols3"><div class="blist">${list}</div>${det}${side}</div><div class="bfoot">`
          + btn('equip', st === 'use' ? '사용 중' : '장착 · 교체', { disabled: !(st === 'own'), cls: 'primary' })
          + btn('buy', cost != null && st !== 'own' && st !== 'use' ? `구매 · ${cost}냥` : '구매', { disabled: !(st === 'buy'), tip: st === 'none' ? `${lack}냥 부족` : '' })
          + btn('close', '닫기') + `</div>`;
      },
      act(w, a) {
        if (w === 'sel') sel = TOOLS.find((t) => t.key === a) || sel;
        if (w === 'close') return W.closeAll();
        if (w === 'equip' && toolState(sel) === 'own') { S.data.kitchen.knife = sel.key; sc() && sc().player.act('interact', 0.4); BB.Bus.emit('toast', BB.Knives[sel.key].name + '을(를) 집었습니다.'); }
        if (w === 'buy' && toolState(sel) === 'buy') {
          const cost = BB.Upgrades[sel.up].cost[S.data.upgrades[sel.up]];
          UI.confirm({ title: `${BB.Knives[sel.key].name} 구매`, text: `가게 자금 ${cost}냥으로 구매합니다. (시설 업그레이드와 같은 항목)`, buttons: [{ label: '구매', fn: () => { sc().manage.buyUpgrade(sel.up); W.refresh(); } }, { label: '취소', fn: () => {} }] });
        }
      },
    };
  };

  // ── 창고: 왼쪽 가방 ↔ 오른쪽 창고 (클릭·Shift+클릭·끌어다 놓기) ──
  const STORE = {
    fridge: { name: '냉장고', tex: 'fridge', hint: '고기 · 생선' }, shelf: { name: '식재료 선반', tex: 'shelf', hint: '버섯 · 뿌리 · 꽃잎 · 가루' },
    chest: { name: '보관 상자', tex: 'chest', hint: '무엇이든 (20칸)' },
  };
  const iname = (id) => BB.Items[id].name;
  const ICAT = [['all', '전체'], ['raw', '식재료'], ['prep', '손질 재료'], ['dish', '요리'], ['etc', '기타']];
  const icat = (id) => { const k = BB.Items[id].kind; return k === 'raw' || k === 'prep' || k === 'dish' ? k : 'etc'; };
  V.storagePick = () => ({
    title: '창고 관리', cls: 'w-pick', img: texURL('fridge'), sub: '식당 창고를 고릅니다',
    render() {
      const d = S.data, cap = 30 + d.upgrades.fridge * 10, n = (w) => Object.values(d.storage[w]).reduce((a, b) => a + b, 0);
      return `<div class="btiles">${['fridge', 'shelf'].map((w, i) => `<button class="btile" data-w="go" data-a="${w}"><span class="num">${i + 1}</span>${img(texURL(STORE[w].tex), 'tile')}<span><b>${STORE[w].name}</b><small>${n(w)}/${cap} · ${STORE[w].hint}</small></span></button>`).join('')}</div>`;
    },
    act(w, a) { if (w === 'go') W.open(V.storage(a)); },
    key(n) { const w = ['fridge', 'shelf'][n]; if (w) this.act('go', w); },
  });
  V.storage = (which) => {
    let filt = 'all', q = '';
    const isChest = which === 'chest', meta = STORE[which];
    const cap = () => (isChest ? 20 : 30 + S.data.upgrades.fridge * 10);
    const used = () => (isChest ? S.data.homeChest.length : Object.values(S.data.storage[which]).reduce((a, b) => a + b, 0));
    const allowed = (id) => isChest ? true : BB.Items[id].store === which;
    const why = (id) => `${meta.name}에는 ${meta.hint}만 넣을 수 있습니다.`;
    // 창고 칸: [{key, id, q, n}]
    const cells = () => {
      if (!isChest) return Object.keys(BB.Items).filter((k) => BB.Items[k].store === which).map((k) => ({ key: k, id: k, q: 2, n: S.data.storage[which][k] || 0 }));
      const g = {}; S.data.homeChest.forEach((it) => { const k = it.id + ':' + it.q; (g[k] = g[k] || { key: k, id: it.id, q: it.q, n: 0 }).n++; });
      return Object.values(g);
    };
    const putOne = (slotI) => {
      const o = S.invSlots()[slotI]; if (!o) return false;
      if (!allowed(o.id)) { BB.Bus.emit('toast', why(o.id)); return false; }
      if (used() >= cap()) { BB.Bus.emit('toast', `${meta.name}이(가) 가득 찼습니다. (${cap()}칸)`); return false; }
      const it = S.removeAt(o.idx[0]);
      if (isChest) S.data.homeChest.push({ id: it.id, q: it.q }); else S.data.storage[which][it.id] = (S.data.storage[which][it.id] || 0) + 1;
      return true;
    };
    const takeOne = (key) => {
      const c = cells().find((x) => x.key === key); if (!c || c.n <= 0) return false;
      if (!S.canAdd(c.id, c.q)) { BB.Bus.emit('toast', '가방에 빈 칸이 없습니다.'); return false; }
      S.addItem(c.id, c.q);
      if (isChest) { const i = S.data.homeChest.findIndex((it) => it.id + ':' + it.q === key); S.data.homeChest.splice(i, 1); } else S.data.storage[which][c.id]--;
      return true;
    };
    const putSlot = (i) => { const o = S.invSlots()[i]; let n = o ? o.n : 0, k = 0; while (n-- > 0 && putOne(i)) k++; return k; };
    const takeStack = (key) => { let k = 0; while (k < S.STACK && takeOne(key)) k++; return k; };
    const view = {
      title: meta.name, cls: 'w-store', img: texURL(meta.tex),
      sub: () => `보관 ${used()}/${cap()} · 클릭: 1개 · Shift+클릭: 한 칸 통째로 · 끌어다 놓기 가능 · 우클릭: 메뉴`,
      onOpen() { if (which === 'fridge') sc() && sc().kitchen.setTex('fridge', 'fridge_open'); },
      onClose() { if (which === 'fridge') sc() && sc().kitchen.setTex('fridge', 'fridge'); },
      render() {
        const sl = S.invSlots(), d = S.data;
        const inv = `<div class="bpane" data-drop="inv"><h4 class="bh">가방 ${sl.filter(Boolean).length}/${d.invMax}</h4><div class="bslots-g">${sl.map((o, i) => o
          ? `<div class="islot ${UI.grade(o.id, o.q)[1]} ${allowed(o.id) ? '' : 'off'}" data-wi="${i}" data-ctx="inv" data-tipid="${o.id}" data-tipq="${o.q}" data-tipn="${o.n}">${icon(o.id)}${o.n > 1 ? `<s class="cnt">${o.n}</s>` : ''}</div>`
          : `<div class="islot empty" data-wi="${i}"></div>`).join('')}</div>`
          + `<div class="brow-btns">${btn('sortinv', '가방 정리', { sub: '같은 것 합치기' })}${btn('putall', '빠른 보관', { sub: '넣을 수 있는 것 모두' })}</div></div>`;
        const cs = cells().filter((c) => (filt === 'all' || icat(c.id) === filt) && (!q || iname(c.id).includes(q)));
        const box = `<div class="bpane" data-drop="box"><h4 class="bh">${meta.name} ${used()}/${cap()}</h4>`
          + `<div class="bfilters">${isChest ? `<nav class="tabs small">${ICAT.map(([k, n]) => `<button data-w="filt" data-a="${k}" class="${filt === k ? 'on' : ''}">${n}</button>`).join('')}</nav>` : ''}<input class="bsearch" type="search" placeholder="이름 검색" value="${esc(q)}" data-search="1"></div>`
          + `<div class="bslots-g box">${cs.map((c) => `<div class="islot ${UI.grade(c.id, c.q)[1]} ${c.n ? '' : 'zero'}" data-wk="${esc(c.key)}" data-ctx="box" data-tipid="${c.id}" data-tipq="${c.q}" data-tipn="${c.n}">${icon(c.id)}<s class="cnt">${c.n}</s></div>`).join('') || '<p class="bempty">비어 있습니다.</p>'}</div>`
          + `<div class="brow-btns">${btn('sortbox', isChest ? '정렬' : '정렬됨', { disabled: !isChest, sub: '종류·이름순' })}${btn('takeall', '빠른 회수', { sub: '가방이 찰 때까지' })}</div></div>`;
        return `<div class="bcols2 store">${inv}${box}</div>`;
      },
      after(e) { bindDrag(e, view); },
      onInput(t) { if (t.dataset.search) { q = t.value.trim(); W.render(); const s = W.el().querySelector('[data-search]'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); } } },
      act(w, a) {
        if (w === 'filt') filt = a;
        if (w === 'sortinv') S.sortInv('kind');
        if (w === 'sortbox' && isChest) S.data.homeChest.sort((x, y) => (icat(x.id) + iname(x.id) + (9 - x.q)).localeCompare(icat(y.id) + iname(y.id) + (9 - y.q)));
        if (w === 'putall') { let k = 0; S.invSlots().forEach((o, i) => { if (o && allowed(o.id)) k += putSlot(i); }); BB.Bus.emit('toast', k ? `${k}개를 ${meta.name}에 넣었습니다.` : '넣을 수 있는 물건이 없습니다.'); }
        if (w === 'takeall') { let k = 0; for (const c of cells()) while (takeOne(c.key)) k++; BB.Bus.emit('toast', k ? `${k}개를 꺼냈습니다.` : '꺼낼 수 있는 물건이 없습니다.'); }
      },
      clickInv(i, shift) { if (shift ? putSlot(i) : putOne(i)) BB.Bus.emit('sfx', 'pickup'); W.render(); },
      clickBox(key, shift) { if (shift ? takeStack(key) : takeOne(key)) { BB.Bus.emit('sfx', 'pickup'); sc() && sc().player.act('interact', 0.25); } W.render(); },
      dropInvTo(i, area, toSlot) { if (area === 'box') putSlot(i); else if (area === 'inv' && toSlot != null && toSlot !== i) S.moveSlot(i, toSlot); W.render(); },
      dropBoxTo(key, area) { if (area === 'inv') takeStack(key); W.render(); },
      ctx(el, ev) {
        if (el.dataset.wi != null) {
          const i = +el.dataset.wi, o = S.invSlots()[i]; if (!o) return;
          ctxOpen(ev, [{ label: `${iname(o.id)} · 정보`, fn: () => UI.toast(`${iname(o.id)} — ${(BB.ItemInfo[o.id] || [''])[0]}`) },
            { label: '1개 넣기', fn: () => view.clickInv(i, false), disabled: !allowed(o.id) }, { label: '한 칸 모두 넣기', fn: () => view.clickInv(i, true), disabled: !allowed(o.id) },
            { label: '나누기', fn: () => { S.splitSlot(i); W.render(); }, disabled: o.n < 2 },
            { label: '1개 버리기', danger: true, fn: () => UI.confirm({ title: '버릴까요?', text: `${iname(o.id)} 1개를 버립니다. 되돌릴 수 없습니다.`, buttons: [{ label: '버리기', danger: true, fn: () => { S.dropFromSlot(i, 1); W.render(); } }, { label: '취소', fn: () => {} }] }) }]);
        } else {
          const key = el.dataset.wk, c = cells().find((x) => x.key === key); if (!c) return;
          ctxOpen(ev, [{ label: `${iname(c.id)} · 정보`, fn: () => UI.toast(`${iname(c.id)} — ${(BB.ItemInfo[c.id] || [''])[0]}`) },
            { label: '1개 꺼내기', fn: () => view.clickBox(key, false), disabled: !c.n }, { label: `${S.STACK}개까지 꺼내기`, fn: () => view.clickBox(key, true), disabled: !c.n }]);
        }
      },
    };
    return view;
  };
  // 창고 끌어다 놓기: 칸을 누르고 움직이면 아이콘이 마우스를 따라오고, 놓을 수 있는 곳은 밝게 · 놓을 수 없는 곳은 붉게
  function bindDrag(root, view) {
    root.querySelectorAll('[data-wi],[data-wk]').forEach((el) => {
      el.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        const fromInv = el.dataset.wi != null, i = fromInv ? +el.dataset.wi : null, key = fromInv ? null : el.dataset.wk;
        const o = fromInv ? S.invSlots()[i] : null; if (fromInv && !o) return;
        if (!fromInv && el.classList.contains('zero')) return;
        e.preventDefault();
        const st = { x: e.clientX, y: e.clientY, moved: false, ghost: null };
        const canDrop = (area) => (fromInv ? area === 'inv' || (area === 'box' && el.className.indexOf(' off') < 0) : area === 'inv');
        const move = (ev) => {
          if (!st.moved && Math.hypot(ev.clientX - st.x, ev.clientY - st.y) > 4) {
            st.moved = true; st.ghost = document.createElement('div'); st.ghost.className = 'dragghost'; st.ghost.innerHTML = el.innerHTML; $('ui').appendChild(st.ghost);
            root.querySelectorAll('[data-drop]').forEach((p) => p.classList.add(canDrop(p.dataset.drop) ? 'canDrop' : 'noDrop'));
            $('itip') && ($('itip').hidden = true);
          }
          if (st.ghost) { const ui = $('ui').getBoundingClientRect(); st.ghost.style.left = ev.clientX - ui.left + 'px'; st.ghost.style.top = ev.clientY - ui.top + 'px'; }
        };
        const up = (ev) => {
          document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up);
          if (st.ghost) st.ghost.remove();
          root.querySelectorAll('[data-drop]').forEach((p) => p.classList.remove('canDrop', 'noDrop'));
          const tgt = document.elementFromPoint(ev.clientX, ev.clientY), pane = tgt && tgt.closest && tgt.closest('[data-drop]');
          if (!st.moved) { BB.Bus.emit('sfx', 'click'); return fromInv ? view.clickInv(i, ev.shiftKey) : view.clickBox(key, ev.shiftKey); }
          if (!pane || !canDrop(pane.dataset.drop)) { if (pane) BB.Bus.emit('toast', fromInv ? '여기에는 넣을 수 없습니다.' : '창고 안에서는 옮길 수 없습니다.'); return W.render(); }   // 실패: 제자리
          const slotEl = tgt.closest('[data-wi]');
          if (fromInv) view.dropInvTo(i, pane.dataset.drop, slotEl ? +slotEl.dataset.wi : null); else view.dropBoxTo(key, pane.dataset.drop);
          BB.Bus.emit('sfx', 'pickup');
        };
        document.addEventListener('pointermove', move); document.addEventListener('pointerup', up);
      });
    });
  }
  // 창 안 아이템 툴팁
  document.addEventListener('pointermove', (e) => {
    const t = $('itip'); if (!t || !W.isOpen()) return;
    const el = e.target.closest && e.target.closest('#win [data-tipid]');
    if (!el || !S.settings.tooltips || $('ctxm')) { if (t._win) { t.hidden = true; t._win = false; } return; }
    const html = UI.itemCard ? UI.itemCard(el.dataset.tipid, +el.dataset.tipq, +el.dataset.tipn) : '';
    if (t._h !== html) { t.innerHTML = html; t._h = html; }
    t.hidden = false; t._win = true;
    const ui = $('ui').getBoundingClientRect(), r = t.getBoundingClientRect();
    let x = e.clientX - ui.left + 14, y = e.clientY - ui.top + 14;
    if (x + r.width > ui.width) x = e.clientX - ui.left - r.width - 10; if (y + r.height > ui.height) y = e.clientY - ui.top - r.height - 10;
    t.style.left = x + 'px'; t.style.top = y + 'px';
  });

  // ── 직원 관리: 직원 목록(정보·능력치·업무·근무조·요일·급여·해고) · 모집 ──
  const faceCache = {};
  const faceURL = (key) => {   // 직원 시트 첫 칸(정면) 그림
    if (faceCache[key]) return faceCache[key];
    const b = BB.bootScene || sc(); if (!b || !b.textures.exists(key)) return '';
    const f = b.textures.getFrame(key, 0) || b.textures.getFrame(key), src = f.source.image, c = document.createElement('canvas');
    c.width = 48; c.height = 72; c.getContext('2d').drawImage(src, f.cutX, f.cutY, 48, 72, 0, 0, 48, 72);
    return (faceCache[key] = c.toDataURL());
  };
  V.staff = (focus) => {
    const SD = BB.StaffDefs, SS = BB.StaffSys, DAYS = '일월화수목금토';
    let tab = SS.list().length ? 'list' : 'hire', sel = focus || null;
    const bar = (v, max = 10) => `<span class="sbar"><i style="width:${Math.round(100 * Math.min(v, max) / max)}%"></i></span>`;
    const statRows = (st) => Object.entries(SD.stats).map(([k, n]) => `<div class="srow2"><small>${n}</small>${bar(st[k])}<b>${st[k]}</b></div>`).join('');
    return {
      title: '직원 관리', cls: 'w-staff',
      sub: () => `고용 ${SS.list().length}/${SS.max()}명 · 급여는 매일 06:00 일급(시급 × 근무시간), 주 ${SD.weeklyMinHours}시간 이상이면 월요일 06:00 주휴수당`,
      render() {
        const list = SS.list(), tabs = `<nav class="tabs small"><button data-w="tab" data-a="list" class="${tab === 'list' ? 'on' : ''}">직원 (${list.length})</button><button data-w="tab" data-a="hire" class="${tab === 'hire' ? 'on' : ''}">모집</button></nav>`;
        if (tab === 'hire') {
          const full = list.length >= SS.max();
          return tabs + `<p class="bnote">이번 주 지원자입니다. 매주 월요일에 새 지원자가 옵니다.${full ? ' 지금은 자리가 다 찼습니다.' : ''}</p><div class="scards">`
            + SS.pool().map((c) => `<div class="scard"><img class="sface" src="${faceURL(c.sprite)}" alt=""><div class="sinfo"><b>${esc(c.name)}</b><small>시급 ${c.hourly}냥 · 6시간 일급 ${c.hourly * 6}냥 · 잘하는 일: ${SD.roles[SS.bestRole(c.stats)].name}</small>${statRows(c.stats)}</div>${btn('hire', '고용하기', { a: c.id, disabled: full, cls: 'primary' })}</div>`).join('')
            + (SS.pool().length ? '' : '<p class="bempty">이번 주 지원자를 모두 만났습니다.</p>') + '</div>';
        }
        if (!list.length) return tabs + '<p class="bempty">아직 직원이 없습니다. 모집 탭에서 고용하세요.</p>';
        const s = SS.get(sel) || list[0]; sel = s.id;
        const wk = SS.weekHours(s), now = SS.scheduled(s), r10 = (x) => Math.round(x * 10) / 10;
        const state = now ? (s.resting ? '근무 중 · 휴식' : '근무 중') : '퇴근';
        const pick = `<nav class="tabs small">${list.map((x) => `<button data-w="sel" data-a="${x.id}" class="${x === s ? 'on' : ''}">${esc(x.name)}</button>`).join('')}</nav>`;
        const allowance = SD.weeklyAllowance(Math.max(wk, 0), s.hourly), planA = SD.weeklyAllowance(SS.planHours(s), s.hourly);
        return tabs + pick + `<div class="sdetail"><img class="sface big" src="${faceURL(s.sprite)}" alt=""><div class="sinfo">`
          + `<b>${esc(s.name)}</b><small>${state} · 피로 ${Math.round(s.fatigue)} · 사기 ${Math.max(0, Math.round(s.morale))}${s.owed ? ` · 밀린 급여 ${s.owed}냥` : ''}</small>`
          + statRows(s.stats) + `<small>경험: 요리 ${s.xp.cook}/${SD.xpPerLevel} · 서빙 ${s.xp.serve}/${SD.xpPerLevel} · 청소 ${s.xp.clean}/${SD.xpPerLevel}</small></div></div>`
          + `<div class="bsum">${stat('시급', s.hourly + '냥')}${stat('오늘 근무', r10((s.log[BB.Time.dayKey()] || 0) / 60) + '시간')}${stat('이번 주', r10(wk) + '시간')}${stat('주휴수당(지금까지)', allowance + '냥')}${stat('주휴(일정대로면)', planA + '냥')}</div>`
          + `<div class="srow3"><small>업무</small>${Object.entries(SD.roles).map(([k, v]) => btn('role', v.name, { a: k, cls: s.role === k ? 'on' : '', sub: `${SD.stats[v.stat]} ${s.stats[v.stat]}` })).join('')}</div>`
          + `<p class="bnote">${esc(SD.roles[s.role].desc)}</p>`
          + `<div class="srow3"><small>근무조</small>${Object.entries(SD.shifts).map(([k, v]) => btn('shift', v.name, { a: k, cls: s.shift === k ? 'on' : '', sub: `${hm(v.range[0])}~${hm(v.range[1])}` })).join('')}</div>`
          + `<div class="srow3 days"><small>근무 요일</small>${[1, 2, 3, 4, 5, 6, 0].map((d) => btn('day', DAYS[d], { a: d, cls: s.days.includes(d) ? 'on' : '' })).join('')}</div>`
          + `<p class="bnote">주 ${SS.planHours(s)}시간 일정${SS.planHours(s) < SD.weeklyMinHours ? ` — ${SD.weeklyMinHours}시간 미만이라 주휴수당이 없습니다` : ''}. 가게에 오지 않은(게임을 켜지 않은) 시간은 근무로 치지 않습니다.</p>`
          + `<div class="bfoot">${btn('fire', '해고하기', { cls: 'danger', sub: '밀린 근무분은 바로 정산' })}</div>`;
      },
      act(w, a) {
        const s = SS.get(sel);
        if (w === 'tab') tab = a;
        if (w === 'sel') sel = a;
        if (w === 'hire' && SS.hire(a)) { tab = 'list'; sel = SS.list()[SS.list().length - 1].id; }
        if (!s) return;
        if (w === 'role') s.role = a;
        if (w === 'shift') s.shift = a;
        if (w === 'day') { const d = +a, i = s.days.indexOf(d); if (i >= 0) { if (s.days.length > 1) s.days.splice(i, 1); } else s.days.push(d); }
        if (w === 'fire') UI.confirm({ title: `${s.name}을(를) 해고할까요?`, text: `밀린 근무분 급여를 정산하고 내보냅니다. 되돌릴 수 없습니다.`, buttons: [{ label: '해고', danger: true, fn: () => { SS.fire(s.id); sel = null; W.refresh(); } }, { label: '취소', fn: () => {} }] });
      },
    };
  };
  // ── 주민 수첩: 만난 주민의 호감 · 방문 · 지금 있는 곳 · 좋아하는 요리 · 부탁 ──
  V.residents = () => {
    const R = BB.ResidentSys, hearts = (v) => `<span class="sbar"><i style="width:${Math.min(100, v)}%"></i></span>`;
    const place = (m) => (m === 'town' ? '골목 아래 마을' : UI.mapName(m));
    return {
      title: '주민 수첩', cls: 'w-staff w-res',
      sub: () => `만난 주민 ${Object.keys(BB.Residents).filter((id) => R.rel(id).met).length}/${Object.keys(BB.Residents).length}명 · 하루 첫 대화 호감 +2 · 방문 5번이면 단골`,
      render() {
        return `<div class="scards">${Object.keys(BB.Residents).map((id) => {
          const def = BB.Residents[id], n = R.rel(id);
          if (!n.met) return `<div class="scard"><img class="sface dim" src="${faceURL(def.sprite)}" alt=""><div class="sinfo"><b>???</b><small>아직 만나지 않은 주민입니다. 골목을 오가다 말을 걸어 보세요.</small></div></div>`;
          const w = R.where(id), a = R.ask(id), nx = R.nextAsk(id), fav = n.knowFav || n.visits ? BB.Items[def.visit.fav].name : '???';
          const ask = a ? `<b>${esc(R.askText(a))}</b> · 가방 ${Math.min(R.have(a), a.n)}/${a.n}${n.askHeard ? '' : ' · 말을 걸어 부탁 듣기'}`
            : nx ? `호감 ${nx.aff}이 되면 새 부탁` : '모든 부탁을 들어주었습니다';
          return `<div class="scard"><img class="sface" src="${faceURL(def.sprite)}" alt=""><div class="sinfo">
            <b>${esc(def.name)} <small>${esc(def.role)}${R.regular(id) ? ' · 단골' : ''}</small></b>
            <div class="srow2"><small>호감</small>${hearts(n.affinity)}<b>${n.affinity}</b></div>
            <small>${esc(def.info)}</small>
            <small>사는 곳: ${esc(def.home)} · 지금: ${esc(place(w.map))} (${esc(w.act)})</small>
            <small>식당 방문 ${n.visits || 0}번 · 좋아하는 요리: ${esc(fav)} · 대화 ${n.talks}번</small>
            <small>부탁 (${n.asks || 0}/${(def.asks || []).length}): ${ask}</small></div></div>`;
        }).join('')}</div>`;
      },
      act() {},
    };
  };
  BB.Bus.on('quest', () => W.refresh());
  BB.Bus.on('staff', () => W.refresh());
  BB.Bus.on('money', () => W.refresh());
})();

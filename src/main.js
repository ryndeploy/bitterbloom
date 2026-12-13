// 부트: 텍스처 생성 → 타이틀 장면. 가상 해상도(16:9)를 정수배 우선으로 출력해 픽셀을 선명하게 유지
(function () {
  const S = BB.State;
  S.migrateLegacy();

  class Boot extends Phaser.Scene {
    constructor() { super('boot'); }
    preload() { BB.preloadSheets(this); }
    create() {
      BB.buildTiles(this);
      BB.buildFurniture(this);
      BB.buildFx(this);
      BB.buildIcons(this);
      BB.buildHero(this, 'player', 0);
      BB.buildStaff(this);
      for (let i = 0; i < BB.CUSTOMER_LOOKS; i++) BB.buildCharacter(this, 'cust' + i, BB.CharacterLooks.customer(i), BB.CUSTOMER_ANIMS);
      if (BB.buildNPCs) BB.buildNPCs(this);
      if (BB.buildNPCSheets) BB.buildNPCSheets(this);
      BB.bootScene = this;
      BB.MapLinks.validate();                    // 출입구 연결 검사 (오류는 콘솔에 표시)
      this.scene.launch('title');
      BB.UI.showTitle();
      BB.Bus.emit('booted');
    }
  }

  const game = (BB.game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: BB.VIEW_W,
    height: BB.VIEW_H,
    pixelArt: true,          // NEAREST 필터 · 보간 없음
    antialias: false,
    antialiasGL: false,
    roundPixels: true,
    backgroundColor: '#07080f',
    scale: { mode: Phaser.Scale.NONE },
    scene: [Boot, BB.WorldScene, BB.TitleScene].concat(BB.NpcTestScene ? [BB.NpcTestScene] : []),
  }));

  // ── 화면 출력: 가상 해상도(16:9 고정) → 출력 영역 ──
  // 게임 월드는 항상 같은 크기의 가상 화면(BB.VIEW_W×VIEW_H)에 그린다. 창 크기·모드·모니터가 달라도 보이는 범위와 비율은 같다.
  // 카메라 줌은 가상 해상도 자체를 바꾼다 (100% = 960×540 → 1080p 에서 정확히 2배). 출력은 어떤 줌·해상도에서도
  // Nearest 그대로 (보간·흐림 없음). 정수배에 가까우면 정수배로 맞춰 점 크기까지 완전히 고르게 한다.
  const RES = { '1280x720': [1280, 720], '1366x768': [1366, 768], '1600x900': [1600, 900], '1920x1080': [1920, 1080] };
  const D = (BB.Display = {
    zoom: 1, px: 1,
    canFull: !!(document.documentElement.requestFullscreen),
    // 줌(%) → 가상 해상도
    virtual(z, fine) {
      if (fine) { const w = Math.round(BB.BASE_VIRTUAL_W * 100 / (z || 100)); return [w, Math.round(w * 9 / 16)]; }   // 줌 전환 중: 1px 단위 (부드럽게)
      const w = Math.round(BB.BASE_VIRTUAL_W * 100 / (z || 100) / 16) * 16; return [w, w * 9 / 16];                   // 멈춘 뒤: 16의 배수 → 정확한 16:9
    },
    ZMIN: 80, ZMAX: 150,
    // 지금 쓰는 줌: 타이틀은 항상 100% (카메라 줌은 게임 안에서만)
    viewZoom() { return BB.UI && BB.UI.titleOn && BB.UI.titleOn() ? 100 : D.zCur != null ? D.zCur : (S.settings.camZoom || 100); },
    zCur: null, zTarget: 100, zRaf: 0,
    // 줌 바꾸기 (설정 슬라이더 · 마우스 휠 · +/- 키): 목표 배율만 정하고 화면은 약 0.25초 동안 부드럽게 다가간다. 값은 자동 저장
    // 게임 화면 크기를 매 프레임 1px 단위로 바꾸고(Nearest 그대로), 월드 장면은 그때마다 카메라를 주인공에 다시 맞춘다
    setZoom(z, tip) {
      z = Math.max(D.ZMIN, Math.min(D.ZMAX, Math.round(z / 5) * 5));
      const from = D.viewZoom(), title = BB.UI && BB.UI.titleOn && BB.UI.titleOn();
      if (z !== S.settings.camZoom) { if (!title && D.zCur == null) D.zCur = from; S.set('camZoom', z); }
      if (tip) D.zoomTip(z);
      if (title || (z === from && !D.zRaf)) { D.zCur = null; return; }
      D.zTarget = z;
      if (D.zCur == null) D.zCur = from;
      // 게임 루프의 그리기 직전(prestep)에 크기를 바꾼다 → 크기 변경으로 지워진 화면이 그대로 보이는 검은 깜빡임 없음
      if (!D.zRaf) { let last = null; const step = (t) => {
        const dt = last == null ? 1 / 60 : Math.max(0, Math.min(0.12, (t - last) / 1000)); last = t;   // 음수 방지
        D.zCur += (D.zTarget - D.zCur) * (1 - Math.exp(-dt / 0.07));
        if (Math.abs(D.zTarget - D.zCur) < 0.12) { D.zCur = null; D.zRaf = 0; game.events.off('prestep', step); D.fit(); return; }   // 도착: 정확한 16:9 · 정수배 맞춤
        D.fit(true);
      }; D.zRaf = 1; game.events.on('prestep', step); }
    },
    zoomTip(z) {
      let el = document.getElementById('zoomtip');
      if (!el) { el = document.createElement('div'); el.id = 'zoomtip'; document.getElementById('ui').appendChild(el); }
      el.textContent = `줌 ${z}%`; el.classList.add('on');
      clearTimeout(D.tipT); D.tipT = setTimeout(() => el.classList.remove('on'), 900);
    },
    fit(anim) {
      const s = S.settings || {}, dpr = window.devicePixelRatio || 1;
      const [VW, VH] = D.virtual(D.viewZoom(), anim);
      // 출력에 쓸 수 있는 영역(CSS px): 창모드면 고른 해상도, 아니면 창 전체
      let aw = window.innerWidth, ah = window.innerHeight;
      if (s.screenMode === 'window' && !document.fullscreenElement) {
        const r = RES[s.resolution] || RES['1600x900'];
        const margin = 24;                                       // 창모드: 페이지 안의 게임 창 (브라우저가 작으면 비율 유지하며 줄임)
        aw = Math.min(r[0], Math.max(160, aw - margin)); ah = Math.min(r[1], Math.max(90, ah - margin));
      }
      // 16:9 영역(실제 모니터 픽셀)
      let P = Math.floor(Math.min(aw * dpr, ah * dpr * 16 / 9) / 16) * 16;     // 16의 배수 → 세로가 정확히 9/16 (비율 오차 0)
      let sc = P / VW;
      // 정수배에 아주 가까우면 정수배로 맞춰 완전한 Nearest 출력 (몇 픽셀 줄어드는 대신 선명)
      const n = Math.round(sc);
      if (!anim && n >= 1 && Math.abs(sc - n) < 0.04 && VW * n <= aw * dpr + 0.5) { sc = n; P = VW * n; }
      const Q = Math.round(P * 9 / 16);
      D.px = sc;
      D.zoom = P / dpr / VW;                                     // CSS px / 게임 px
      const cw = P / dpr, ch = Q / dpr;
      D.rect = { left: Math.round((window.innerWidth - cw) / 2 * dpr) / dpr, top: Math.round((window.innerHeight - ch) / 2 * dpr) / dpr, width: cw, height: ch };
      if (VW !== BB.VIEW_W || VH !== BB.VIEW_H) {
        BB.VIEW_W = VW; BB.VIEW_H = VH;
        game.scale.resize(VW, VH);
        BB.Bus.emit('viewresize', { w: VW, h: VH });
      }
      game.scale.setZoom(D.zoom);
      const R = D.rect, pos = { position: 'absolute', left: R.left + 'px', top: R.top + 'px', width: R.width + 'px', height: R.height + 'px', margin: '0' };
      const cv = game.canvas;
      if (cv) Object.assign(cv.style, pos);
      document.body.dataset.mode = document.fullscreenElement ? 'fullscreen' : s.screenMode || 'borderless';
      if (anim) return;                                          // 줌 전환 중에는 UI 배치를 다시 하지 않음 (출력 영역은 그대로)
      if (BB.UI) BB.UI.layout();
      setTimeout(() => BB.UI && BB.UI.layout(), 20);
    },
    // 화면 모드: window(창모드) · borderless(전체 창모드) · fullscreen(전체 화면)
    setMode(m) {
      if (m === 'fullscreen') {
        if (!D.canFull) return BB.UI.toast('이 브라우저에서는 전체 화면을 쓸 수 없습니다.');
        if (S.settings.screenMode !== 'fullscreen') D.prevMode = S.settings.screenMode;
        S.set('screenMode', 'fullscreen');
        if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {
          S.set('screenMode', D.prevMode || 'borderless'); D.fit(); BB.UI.rerender();
          BB.UI.toast('전체 화면으로 바꾸지 못했습니다. 이 화면(미리보기 창 등)에서 막혀 있을 수 있습니다.');
        });
      } else {
        S.set('screenMode', m);
        if (document.fullscreenElement) document.exitFullscreen();
      }
      D.fit(); BB.UI.rerender();
    },
    toggleFullscreen() { D.setMode(document.fullscreenElement ? (D.prevMode && D.prevMode !== 'fullscreen' ? D.prevMode : 'borderless') : 'fullscreen'); },
    setFullscreen(on) { D.setMode(on ? 'fullscreen' : 'borderless'); },
  });
  document.addEventListener('fullscreenchange', () => {
    // Esc 등으로 전체 화면을 빠져나오면 이전 모드로
    if (!document.fullscreenElement && S.settings.screenMode === 'fullscreen') S.set('screenMode', D.prevMode && D.prevMode !== 'fullscreen' ? D.prevMode : 'borderless');
    setTimeout(D.fit, 60); BB.Bus.emit('fullscreen'); BB.UI && BB.UI.rerender && BB.UI.rerender();
  });
  // Alt+Enter: 전체 화면 전환
  document.addEventListener('keydown', (e) => { if (e.altKey && e.key === 'Enter') { e.preventDefault(); D.toggleFullscreen(); } }, true);
  window.addEventListener('resize', D.fit);
  // 게임 안 줌: 마우스 휠 · + / - 키 (타이틀·메뉴·창이 열려 있을 때는 동작하지 않음)
  const zoomable = () => BB.scene && BB.UI && !BB.UI.titleOn() && !BB.UI.paused() && !(BB.UI.modalOpen && BB.UI.modalOpen());
  game.events.once('ready', () => game.canvas.addEventListener('wheel', (e) => {
    if (!zoomable()) return;
    e.preventDefault();
    D.setZoom((S.settings.camZoom || 100) + (e.deltaY < 0 ? 5 : -5), true);
  }, { passive: false }));
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !zoomable()) return;
    const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    const d = ['Equal', 'NumpadAdd'].includes(e.code) ? 5 : ['Minus', 'NumpadSubtract'].includes(e.code) ? -5 : 0;
    if (!d) return;
    e.preventDefault(); D.setZoom((S.settings.camZoom || 100) + d, true);
  });
  BB.Bus.on('settings', () => { const s = S.settings; const key = [D.viewZoom(), s.resolution, s.screenMode, s.uiSize].join(); if (key !== D.lastKey) { D.lastKey = key; D.fit(); } });
  // 브라우저 확대/축소·모니터 이동으로 devicePixelRatio 가 바뀌면 다시 맞춘다
  (function watchDpr() { const m = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`); m.addEventListener('change', () => { D.fit(); watchDpr(); }, { once: true }); })();
  game.events.once('ready', D.fit);
  // 전체 화면 설정이 저장돼 있으면 첫 입력 때 다시 전체 화면으로 (브라우저 정책상 입력이 필요)
  let fsTried = false;
  BB.Bus.on('input', () => { if (!fsTried && S.settings.screenMode === 'fullscreen' && !document.fullscreenElement) { fsTried = true; document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); } });

  // 상태(S.data)를 기준으로 맵 장면을 (다시) 시작한다
  BB.startWorld = function () {
    const boot = BB.bootScene;
    BB.buildHero(boot, 'player', S.data.player.outfit || 0);
    BB.Time.sync();
    if (!S.data.market.day) BB.Time.restockMarket();
    BB.UI.hideTitle();
    const sm = game.scene;
    if (sm.isActive('title')) sm.stop('title');
    if (sm.isActive('world') || sm.isPaused('world')) { sm.resume('world'); sm.getScene('world').scene.restart(); }
    else sm.start('world');
    BB.UI.layout(); BB.UI.inv();
    setTimeout(() => BB.Quests.check(true), 300);
  };
  BB.newGame = function () {
    S.newGame();
    BB.Time.sync();
    S.data.dailyEvent = BB.Time.EVENTS.find((e) => e.id === 'quiet');
    BB.Weather.ensure();
    BB.Time.restockMarket();
    BB.startWorld();
    const open = BB.Time.isOpenHours('restaurant');
    BB.UI.toast(`${BB.Time.clock()} · ${open ? '지금 바로 영업할 수 있습니다. 문 앞 표지판을 돌리세요.' : `식당 영업은 ${BB.Time.hoursLabel('restaurant')} 입니다.`}`);
  };
  // 타이틀로: save=true 면 자동 저장. 저장 슬롯은 지우지 않는다
  BB.toTitle = function (save) {
    const sm = game.scene;
    if (sm.isActive('world') || sm.isPaused('world')) { if (save) S.autosave('타이틀'); sm.stop('world'); }
    BB.scene = null;
    BB.UI.closeModal(); BB.UI.prompt(null);
    sm.start('title');
    BB.UI.showTitle();
  };
})();

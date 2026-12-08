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
    render: { preserveDrawingBuffer: true },   // 보조 출력 캔버스로 복사하기 위해
    scene: [Boot, BB.WorldScene, BB.TitleScene].concat(BB.NpcTestScene ? [BB.NpcTestScene] : []),
  }));

  // ── 화면 출력: 가상 해상도(16:9 고정) → 출력 영역 ──
  // 게임 월드는 항상 같은 크기의 가상 화면(BB.VIEW_W×VIEW_H)에 그린다. 창 크기·모드·모니터가 달라도 보이는 범위와 비율은 같다.
  // 카메라 줌은 가상 해상도 자체를 바꾼다 (100% = 1024×576). 출력은 정수배면 Nearest 그대로,
  // 정수배가 아니면 바로 위 정수배로 Nearest 확대한 뒤 부드럽게 살짝 줄인다(sharp-bilinear): 점 크기가 고르고 흐림은 최소.
  const RES = { '1280x720': [1280, 720], '1366x768': [1366, 768], '1600x900': [1600, 900], '1920x1080': [1920, 1080] };
  const out = document.createElement('canvas'); out.id = 'out'; out.setAttribute('aria-hidden', 'true');
  const octx = out.getContext('2d', { alpha: false });
  const D = (BB.Display = {
    zoom: 1, px: 1, k: 1, sharp: false,
    canFull: !!(document.documentElement.requestFullscreen),
    // 줌(%) → 가상 해상도
    virtual(z) { const w = Math.round(BB.BASE_VIRTUAL_W * 100 / (z || 100) / 16) * 16; return [w, w * 9 / 16]; },   // 16의 배수 → 정확한 16:9
    fit() {
      const s = S.settings || {}, dpr = window.devicePixelRatio || 1;
      const [VW, VH] = D.virtual(s.camZoom);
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
      if (n >= 1 && Math.abs(sc - n) < 0.04 && VW * n <= aw * dpr + 0.5) { sc = n; P = VW * n; }
      const Q = Math.round(P * 9 / 16);
      D.px = sc; D.sharp = Math.abs(sc - Math.round(sc)) > 1e-6;
      D.k = Math.max(1, Math.ceil(sc - 1e-6));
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
      // 정수배: 게임 캔버스를 그대로 Nearest 로 보여준다. 정수배가 아니면 보조 캔버스(k배 Nearest → 부드럽게 축소)를 보여주고
      // 게임 캔버스는 투명하게 위에 겹쳐 마우스 입력만 받는다.
      if (cv) Object.assign(cv.style, pos, { opacity: D.sharp ? '0' : '1' });
      Object.assign(out.style, pos, { display: D.sharp ? 'block' : 'none' });
      if (D.sharp && (out.width !== VW * D.k || out.height !== VH * D.k)) { out.width = VW * D.k; out.height = VH * D.k; }
      document.body.dataset.mode = document.fullscreenElement ? 'fullscreen' : s.screenMode || 'borderless';
      if (BB.UI) BB.UI.layout();
      setTimeout(() => BB.UI && BB.UI.layout(), 20);
    },
    present() {
      if (!D.sharp || !game.canvas) return;
      octx.imageSmoothingEnabled = false;
      octx.drawImage(game.canvas, 0, 0, out.width, out.height);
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
  document.getElementById('game').appendChild(out);
  game.events.on('postrender', D.present);
  document.addEventListener('fullscreenchange', () => {
    // Esc 등으로 전체 화면을 빠져나오면 이전 모드로
    if (!document.fullscreenElement && S.settings.screenMode === 'fullscreen') S.set('screenMode', D.prevMode && D.prevMode !== 'fullscreen' ? D.prevMode : 'borderless');
    setTimeout(D.fit, 60); BB.Bus.emit('fullscreen'); BB.UI && BB.UI.rerender && BB.UI.rerender();
  });
  // Alt+Enter: 전체 화면 전환
  document.addEventListener('keydown', (e) => { if (e.altKey && e.key === 'Enter') { e.preventDefault(); D.toggleFullscreen(); } }, true);
  window.addEventListener('resize', D.fit);
  BB.Bus.on('settings', () => { const s = S.settings; const key = [s.camZoom, s.resolution, s.screenMode, s.uiSize].join(); if (key !== D.lastKey) { D.lastKey = key; D.fit(); } });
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
    S.data.dailyEvent = BB.Time.EVENTS[4];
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

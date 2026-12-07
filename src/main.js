// 부트: 텍스처 생성 → 타이틀 장면. 창 전체를 정수배(Nearest Neighbor)로 채워 픽셀을 선명하게 유지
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
    scene: [Boot, BB.WorldScene, BB.TitleScene].concat(BB.NpcTestScene ? [BB.NpcTestScene] : []),
  }));

  // ── 화면: 창 모드/전체 화면 · 크기(자동 정수배/화면 맞춤/1×/2×/3×) · 창 크기 변화 ──
  const D = (BB.Display = {
    zoom: 1,
    canFull: !!(document.documentElement.requestFullscreen),
    // 화면 배율: "실제 모니터 픽셀" 기준 정수배만 쓴다 (디스플레이 배율 125%·150% 에서도 픽셀 크기가 일정).
    // 1280×720 → 2배, 1920×1080 → 3배, 2560×1440 → 4배. 남는 공간은 늘리지 않고 여백으로 둔다.
    px: 1,
    // 가로 화면(16:9~21:9)을 창에 가득: 배율 n(정수)을 정하고 논리 해상도를 그 영역에 맞춘다 (늘리지 않고 시야를 넓힌다).
    fit() {
      if (S.settings.screenSize === 'fill') S.settings.screenSize = 'auto';
      const s = S.settings.screenSize, dpr = window.devicePixelRatio || 1;
      const VW = Math.max(1, Math.floor(window.innerWidth * dpr)), VH = Math.max(1, Math.floor(window.innerHeight * dpr));
      // PC 가로 화면: 항상 16:9. 창이 더 세로로 길면 위아래, 더 넓으면 좌우에 어두운 띠
      const W = Math.min(VW, Math.floor(VH * 16 / 9)), H = Math.min(VH, Math.floor(W * 9 / 16));
      // 기준(640×360)에 가장 가까운 정수배. 다만 시야가 너무 좁아지지 않게 가로 500 · 세로 280 이상은 유지
      const near = Math.round(Math.min(W / BB.BASE_W, H / BB.BASE_H) - 0.05);   // 2.5배 같은 중간값은 아래로
      const max = Math.max(1, Math.min(near, Math.floor(H / 280), Math.floor(W / 500)));
      const n = s === 'auto' ? max : Math.max(1, Math.min(+s || max, Math.floor(Math.min(W / 320, H / 180))));
      D.px = n; D.zoom = n / dpr;
      const w = Math.floor(W / n), h = Math.floor(H / n);
      const l = Math.floor((VW - w * n) / 2), t = Math.floor((VH - h * n) / 2);
      D.rect = { left: l / dpr, top: t / dpr, width: (w * n) / dpr, height: (h * n) / dpr };
      const cv = game.canvas;
      if (w !== BB.VIEW_W || h !== BB.VIEW_H) {
        BB.VIEW_W = w; BB.VIEW_H = h;
        game.scale.resize(w, h);
        BB.Bus.emit('viewresize', { w, h });
      }
      game.scale.setZoom(D.zoom);
      const R = D.rect;
      if (cv) Object.assign(cv.style, { position: 'absolute', left: R.left + 'px', top: R.top + 'px', width: R.width + 'px', height: R.height + 'px', margin: '0' });
      if (BB.UI) BB.UI.layout();
      setTimeout(() => BB.UI && BB.UI.layout(), 20);
    },
    setFullscreen(on) {
      if (on && !document.fullscreenElement) {
        if (!D.canFull) return BB.UI.toast('이 브라우저에서는 전체 화면을 쓸 수 없습니다.');
        document.documentElement.requestFullscreen().catch(() => BB.UI.toast('전체 화면으로 바꾸지 못했습니다. 화면을 한 번 클릭한 뒤 다시 시도하세요.'));
      } else if (!on && document.fullscreenElement) document.exitFullscreen();
      else { S.set('screenMode', on ? 'fullscreen' : 'window'); BB.UI.rerender(); }
    },
  });
  document.addEventListener('fullscreenchange', () => {
    S.set('screenMode', document.fullscreenElement ? 'fullscreen' : 'window');
    setTimeout(D.fit, 60); BB.Bus.emit('fullscreen');
  });
  window.addEventListener('resize', D.fit);
  // 브라우저 확대/축소·모니터 이동으로 devicePixelRatio 가 바뀌면 다시 맞춘다
  (function watchDpr() { const m = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`); m.addEventListener('change', () => { D.fit(); watchDpr(); }, { once: true }); })();
  game.events.once('ready', D.fit);
  // 전체 화면 설정이 저장돼 있으면 첫 입력 때 다시 전체 화면으로 (브라우저 정책상 입력이 필요)
  let fsTried = false;
  BB.Bus.on('input', () => { if (!fsTried && S.settings.screenMode === 'fullscreen' && !document.fullscreenElement) { fsTried = true; D.setFullscreen(true); } });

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

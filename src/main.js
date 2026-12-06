// 부트: 텍스처 생성 → 타이틀 장면. 640×360 논리 해상도를 정수배(Nearest Neighbor)로 키워 픽셀을 선명하게 유지
(function () {
  const S = BB.State;
  S.migrateLegacy();

  class Boot extends Phaser.Scene {
    constructor() { super('boot'); }
    create() {
      BB.buildTiles(this);
      BB.buildFurniture(this);
      BB.buildFx(this);
      BB.buildIcons(this);
      BB.buildHero(this, 'player', 0);
      for (let i = 0; i < BB.CUSTOMER_LOOKS; i++) BB.buildCharacter(this, 'cust' + i, BB.CharacterLooks.customer(i), BB.CUSTOMER_ANIMS);
      if (BB.buildNPCs) BB.buildNPCs(this);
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
    scene: [Boot, BB.WorldScene, BB.TitleScene],
  }));

  // ── 화면: 창 모드/전체 화면 · 크기(자동 정수배/화면 맞춤/1×/2×/3×) · 창 크기 변화 ──
  const D = (BB.Display = {
    zoom: 1,
    canFull: !!(document.documentElement.requestFullscreen),
    // 화면 배율: "실제 모니터 픽셀" 기준 정수배만 쓴다 (디스플레이 배율 125%·150% 에서도 픽셀 크기가 일정).
    // 1280×720 → 2배, 1920×1080 → 3배, 2560×1440 → 4배. 남는 공간은 늘리지 않고 여백으로 둔다.
    px: 1,
    fit() {
      if (S.settings.screenSize === 'fill') S.settings.screenSize = 'auto';
      const s = S.settings.screenSize, dpr = window.devicePixelRatio || 1;
      const W = Math.floor(window.innerWidth * dpr), H = Math.floor(window.innerHeight * dpr);
      const max = Math.max(1, Math.floor(Math.min(W / BB.VIEW_W, H / BB.VIEW_H)));
      const n = s === 'auto' ? max : Math.min(+s || max, max);   // 창보다 큰 배율은 고르지 않음
      D.px = n; D.zoom = n / dpr;
      game.scale.setZoom(D.zoom);
      // 캔버스 위치도 실제 픽셀 경계에 맞춘다 (가운데 정렬 시 0.5픽셀 어긋남 방지)
      const cv = game.canvas;
      if (cv) {
        const l = Math.floor((W - BB.VIEW_W * n) / 2) / dpr, t = Math.floor((H - BB.VIEW_H * n) / 2) / dpr;
        Object.assign(cv.style, { position: 'absolute', left: l + 'px', top: t + 'px', width: (BB.VIEW_W * n) / dpr + 'px', height: (BB.VIEW_H * n) / dpr + 'px', margin: '0' });
      }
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

// 부트: 텍스처 생성 → 타이틀 → 공용 맵 장면. 정수배 확대(Nearest Neighbor)로 픽셀을 선명하게 유지
(function () {
  const S = BB.State;
  S.loadSettings();
  S.migrateLegacy();

  class Boot extends Phaser.Scene {
    constructor() { super('boot'); }
    create() {
      BB.buildTiles(this);
      BB.buildFurniture(this);
      BB.buildFx(this);
      BB.buildIcons(this);
      BB.buildCharacter(this, 'player', BB.CharacterLooks.player(0));
      for (let i = 0; i < BB.CUSTOMER_LOOKS; i++) BB.buildCharacter(this, 'cust' + i, BB.CharacterLooks.customer(i), BB.CUSTOMER_ANIMS);
      BB.bootScene = this;
      BB.UI.showTitle();
      BB.Bus.emit('booted');
    }
  }

  const game = (BB.game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: BB.VIEW_W,
    height: BB.VIEW_H,
    pixelArt: true,
    roundPixels: true,
    backgroundColor: '#07080f',
    scale: { mode: Phaser.Scale.NONE },
    scene: [Boot, BB.WorldScene],
  }));

  function fit() {
    const w = window.innerWidth, h = window.innerHeight;
    const z = Math.min(w / BB.VIEW_W, h / BB.VIEW_H);
    game.scale.setZoom(z >= 2 ? Math.floor(z) : Math.max(1, Math.floor(z * 4) / 4) || z);
    setTimeout(() => BB.UI && BB.UI.layout(), 20);
  }
  window.addEventListener('resize', fit);
  game.events.once('ready', fit);

  // 상태(S.data)를 기준으로 맵 장면을 (다시) 시작한다
  BB.startWorld = function () {
    const boot = BB.bootScene;
    BB.buildCharacter(boot, 'player', BB.CharacterLooks.player(S.data.player.outfit || 0));
    if (!S.data.market.day) BB.Time.restockMarket();
    BB.UI.hideTitle();
    const sm = game.scene;
    if (sm.isActive('world') || sm.isPaused('world')) sm.getScene('world').scene.restart();
    else sm.start('world');
    BB.UI.layout(); BB.UI.inv();
  };
  BB.toTitle = function () {
    if (game.scene.isActive('world')) { S.autosave('타이틀'); game.scene.stop('world'); }
    BB.UI.closeModal(); BB.UI.prompt(null);
    BB.UI.showTitle();
  };

  // 타이틀 버튼
  document.getElementById('btn-continue').onclick = () => {
    const l = S.latest();
    if (l && S.loadFrom(l.id)) BB.startWorld(); else BB.UI.toast('저장 데이터를 불러오지 못했습니다.');
  };
  document.getElementById('btn-new').onclick = () => {
    S.newGame();
    S.data.dailyEvent = BB.Time.EVENTS[4];
    BB.Time.restockMarket();
    BB.startWorld();
    BB.UI.toast('16:00 · 식당 준비 시간입니다. 17:00 부터 영업할 수 있습니다.');
  };
  document.getElementById('btn-load').onclick = () => BB.UI.titleLoad();
})();

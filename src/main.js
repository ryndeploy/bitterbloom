// 부트: 텍스처 생성 → 식당 장면 시작. 정수배 확대(Nearest Neighbor)로 픽셀을 선명하게 유지
(function () {
  class Boot extends Phaser.Scene {
    constructor() { super('boot'); }
    create() {
      BB.buildTiles(this);
      BB.buildIcons(this);
      BB.buildCharacter(this, 'player', BB.CharacterLooks.player);
      for (let i = 0; i < BB.CUSTOMER_LOOKS; i++) BB.buildCharacter(this, 'cust' + i, BB.CharacterLooks.customer(i));
      this.scene.start('restaurant');
    }
  }

  const hasSave = BB.State.load();

  const game = (BB.game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: BB.VIEW_W,
    height: BB.VIEW_H,
    pixelArt: true,
    roundPixels: true,
    backgroundColor: '#07080f',
    scale: { mode: Phaser.Scale.NONE },
    scene: [Boot, BB.RestaurantScene],
  }));

  function fit() {
    const w = window.innerWidth, h = window.innerHeight;
    const z = Math.min(w / BB.VIEW_W, h / BB.VIEW_H);
    game.scale.setZoom(z >= 2 ? Math.floor(z) : Math.max(1, Math.floor(z * 4) / 4) || z);
    setTimeout(() => BB.UI && BB.UI.layout(), 20);
  }
  window.addEventListener('resize', fit);
  game.events.once('ready', fit);

  // 타이틀 화면
  const title = document.getElementById('title');
  title.dataset.on = '1';
  document.getElementById('btn-continue').hidden = !hasSave;
  document.getElementById('btn-start').textContent = hasSave ? '새 게임' : '시작하기';
  const begin = (fresh) => {
    if (fresh && hasSave) { BB.State.reset(); location.reload(); return; }
    delete title.dataset.on; title.hidden = true;
    BB.UI.layout();
  };
  document.getElementById('btn-start').onclick = () => begin(true);
  document.getElementById('btn-continue').onclick = () => begin(false);
})();

// NPC 스프라이트 테스트 장면 (?npctest=1 일 때만 등록). 저장·맵·시스템은 건드리지 않는다.
// 행: 주인공 · 상인 · 젊은 여성 · 노인 / 열: 초상화, 걷기(아래·왼·오른·위), 대기(아래·왼·오른·위)
// 마지막 줄: 네 명이 사각형 경로를 걸어 방향 전환을 확인
(function () {
  if (!/[?&]npctest=1\b/.test(location.search)) return;
  const CHARS = [
    { key: 'player', portrait: 'hero', name: '주인공' },
    { key: 'npc_merchant', portrait: 'merchant', name: '상인' },
    { key: 'npc_woman', portrait: 'woman', name: '젊은 여성' },
    { key: 'npc_elder', portrait: 'elder', name: '노인' },
  ];

  BB.NpcTestScene = class extends Phaser.Scene {
    constructor() { super('npctest'); }
    create() {
      this.cameras.main.setBackgroundColor('#5a5f6e').setRoundPixels(true);
      const txt = (x, y, s) => this.add.text(x, y, s, { fontFamily: 'sans-serif', fontSize: '10px', color: '#f0ead8' }).setResolution(4);
      const X0 = 8, Y0 = 50, PW = 56, CW = 40, RH = 64;
      txt(X0, Y0 - 14, 'NPC TEST  ·  초상화 | 걷기 ↓ ← → ↑ | 대기 ↓ ← → ↑');
      CHARS.forEach((c, r) => {
        const y = Y0 + r * RH;
        if (this.textures.exists('portrait_' + c.portrait)) this.add.image(X0, y + 4, 'portrait_' + c.portrait).setOrigin(0).setDisplaySize(48, 48);
        txt(X0, y + 53, c.name);
        ['walk', 'idle'].forEach((a, ai) => BB.DIRS.forEach((d, di) => {
          const x = X0 + PW + (ai * 4 + di) * CW + CW / 2;
          const s = this.add.sprite(x, y + RH - 4, c.key).setOrigin(0.5, BB.CharFrame[c.key].oy);
          s.play(`${c.key}_${a}_${d}`);
        }));
      });
      // 사각형 경로 걷기
      const L = X0 + PW + 8 * CW + 30;
      this.box = { x0: L, x1: L + 110, y0: Y0 + 60, y1: Y0 + 4 * RH - 10 };
      const per = 2 * (110 + this.box.y1 - this.box.y0) / 24;   // 한 바퀴 시간(초)
      this.walkers = CHARS.map((c, i) => ({ s: this.add.sprite(L, Y0, c.key).setOrigin(0.5, BB.CharFrame[c.key].oy), c, t: (i * per) / 4 }));
      this.cameras.main.setScroll(0, 0);
      BB.npcTestScene = this;
    }
    update(_, dtMs) {
      const { x0, x1, y0, y1 } = this.box, w = x1 - x0, h = y1 - y0, per = 2 * (w + h), sp = 24;
      for (const k of this.walkers) {
        k.t += dtMs / 1000;
        let p = (k.t * sp) % per, x, y, d;
        if (p < w) { x = x0 + p; y = y0; d = 'right'; }
        else if ((p -= w) < h) { x = x1; y = y0 + p; d = 'down'; }
        else if ((p -= h) < w) { x = x1 - p; y = y1; d = 'left'; }
        else { p -= w; x = x0; y = y1 - p; d = 'up'; }
        k.s.setPosition(Math.round(x), Math.round(y)).setDepth(y);
        const a = `${k.c.key}_walk_${d}`;
        if (k.s.anims.currentAnim?.key !== a) k.s.play(a);
      }
    }
  };

  // 부트가 끝나면 타이틀 대신 테스트 장면으로
  BB.Bus.on('booted', () => {
    const g = BB.game;
    g.scene.stop('title');
    BB.UI.hideTitle();
    g.scene.start('npctest');
  });
})();

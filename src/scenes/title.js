// 타이틀 장면: 비 내리는 중세 골목 · 불 켜진 식당 · 청록 그림자 · 남색 밤하늘 · 천천히 흐르는 안개 · 빗방울 · 창문 속 움직임
// 게임과 같은 타일/벽/가구 텍스처로 쿼터뷰 거리를 쌓는다 (단일 AI 이미지 배경을 쓰지 않음)
(function () {
  const MAP = {
    name: '타이틀 골목', outdoor: true,
    rows: [
      'FFlFFlFRFlFFlFFlFF',
      'lccccccccccccccccc',
      'Fccccccccccccccccc',
      'Fccccccccccccccccc',
      'lccccccccccccccggg',
      'Fcccccccccccgggggg',
      'Fccccccgcccggggggg',
      'lcccccggcccggggggg',
      'Fccccgggcccggggggg',
      'Fcccggggcccggggggg',
      'lccgggggcccggggggg',
      'Fccgggggcccggggggg',
    ],
    objects: [
      { type: 'sign_open', x: 8, y: 1 }, { type: 'lamppost', x: 5, y: 2 }, { type: 'lamppost', x: 12, y: 3 }, { type: 'lamppost', x: 3, y: 8 }, { type: 'lamppost', x: 11, y: 9 },
      { type: 'barrel', x: 1, y: 1 }, { type: 'barrel', x: 2, y: 1 }, { type: 'crate', x: 3, y: 1 }, { type: 'barrel', x: 1, y: 2 }, { type: 'plant', x: 6, y: 1 }, { type: 'plant', x: 10, y: 1 },
      { type: 'stall', x: 14, y: 1 }, { type: 'crate', x: 16, y: 1 }, { type: 'well', x: 4, y: 5 },
      { type: 'tree', x: 15, y: 7 }, { type: 'tree1', x: 13, y: 10 }, { type: 'tree1', x: 5, y: 10 }, { type: 'bush', x: 12, y: 5 }, { type: 'bush', x: 16, y: 4 }, { type: 'bush', x: 6, y: 8 }, { type: 'fence', x: 1, y: 10 }, { type: 'fence', x: 1, y: 9 },
    ],
    lanterns: [{ x: 6, y: 0 }, { x: 9, y: 0 }, { x: 0, y: 5 }, { x: 0, y: 9 }, { x: 15, y: 0 }],
    puddles: [[6.2, 3.4], [10.5, 4.6], [3.6, 3.2], [8.6, 7.4], [13.3, 2.6]],
    // 골목 주민 (게임과 같은 주민 도트 · 8프레임 걷기): 상인은 노점 앞을 오가고, 젊은 여성은 우산을 쓰고 골목을 지나고, 노인은 우물 옆을 천천히 걷는다
    // 왕복 경로는 처음 자리로 돌아와 끝나므로 끊김 없이 되풀이된다 · pause = 끝에서 잠깐 서 있는 시간(초)
    walkers: [
      { key: 'npc_merchant', path: [[13.5, 2.5], [16.5, 2.5], [16.5, 3.5], [13.5, 3.5], [13.5, 2.5]], speed: 0.9, pause: 2.5 },
      { key: 'npc_woman', path: [[9.5, 11.5], [9.5, 2.5], [1.5, 2.5]], speed: 1.2, umbrella: 1, pause: 1.5 },
      { key: 'npc_elder', path: [[2.5, 4.5], [2.5, 7.5], [3.5, 7.5], [2.5, 4.5]], speed: 0.55, pause: 3 },
    ],
  };
  const LIGHTS = { lamppost: [{ dx: 0, dy: -70, r: 80, kind: 'lantern' }] };

  BB.TitleScene = class extends Phaser.Scene {
    constructor() { super('title'); }
    create() {
      BB.Audio && BB.Audio.play('title');   // 타이틀 곡 예약: 소리가 풀리는 즉시(첫 입력 등) 재생
      const H = MAP.rows.length, Wd = MAP.rows[0].length;
      this.map = MAP; this.grid = new BB.Grid(Wd, H);
      this.lights = []; this.fades = []; this.handles = { base: [] };
      BB.Iso.ox = H * 32 + 56; BB.Iso.oy = 120;
      this.buildSky();
      this.buildFloor(MAP, Wd, H);
      this.buildWalls(MAP, Wd, H);
      for (const o of MAP.objects) {
        const tex = o.type === 'tree1' ? 'tree1' : o.type === 'tree' ? 'tree0' : o.type;
        const img = this.addImg(tex, o.x + 0.5, o.y + 0.5, BB.Iso.depth(o.x + 0.5, o.y + 0.5) + 5);
        const c = BB.Iso.toScreen(o.x + 0.5, o.y + 0.5);
        for (const l of LIGHTS[o.type] || []) this.addLight({ x: Math.round(c.x + l.dx), y: Math.round(c.y + l.dy), r: l.r, kind: l.kind });
        if (o.type === 'sign_open') this.sign = img;
      }
      // 식당 문 앞의 따뜻한 빛 웅덩이
      const door = BB.Iso.toScreen(7.5, 1.2);
      this.addLight({ x: Math.round(door.x), y: Math.round(door.y - 6), r: 80, kind: 'window' });
      for (const l of this.lights) if (l.kind === 'window') { l.pass = 0; l.passT = 2 + Math.random() * 6; }
      this.cam = this.cameras.main;
      this.cam.setBackgroundColor('#0a0f1c').setRoundPixels(true);
      const focus = BB.Iso.toScreen(7.5, 4.5);
      this.cam.centerOn(Math.round(focus.x - 10), Math.round(focus.y - 70));
      this.buildLife();
      // 어둠 · 빛
      this.dark = this.add.renderTexture(0, 0, BB.VIEW_W, BB.VIEW_H).setOrigin(0).setScrollFactor(0).setDepth(20000);
      this.masks = {}; for (const r of [28, 40, 56, 80]) this.masks[r] = this.make.image({ key: 'lightmask' + r, add: false }).setOrigin(0.5);
      this.buildRain();
      this.buildFog();
      const off = BB.Bus.on('viewresize', () => this.onView()); this.events.once('shutdown', off);
      this.onView();
      this.cam.fadeIn(900, 0, 0, 0);
      BB.titleScene = this;
    }

    // 창 크기가 바뀌면: 어둠·구름·안개·스카이라인을 새 폭에 맞추고 카메라를 다시 가운데로
    onView() {
      const w = BB.VIEW_W, h = BB.VIEW_H;
      if (this.dark && this.dark.scene) this.dark.resize(w, h);
      this.clouds.setSize(w, 60); this.skyline.setSize(w, 120);
      for (const f of this.fog) f.setSize(w, 64);
      const focus = BB.Iso.toScreen(7.5, 4.5);
      this.cam.centerOn(Math.round(focus.x - 10), Math.round(focus.y - 70));
    }

    // 남색 밤하늘(계단식 그라디언트) · 흐르는 구름 띠 · 먼 지붕 실루엣
    buildSky() {
      const P = BB.px, w = 1920, h = 200;   // 하늘 텍스처는 가장 넓은 화면까지 덮도록 넉넉하게
      if (!this.textures.exists('t_sky')) {
        const g = P.make(w, h), bands = ['#070b18', '#0a1020', '#0d1528', '#101a30', '#132036', '#16263b', '#1a2c40', '#1d3243'];
        for (let y = 0; y < h; y++) { const k = Math.min(bands.length - 1, Math.floor((y / h) * bands.length + (P.hash(0, y, 3) - 0.5) * 0.6)); P.rect(g, 0, y, w, 1, bands[Math.max(0, k)]); }
        for (let i = 0; i < 70; i++) P.set(g, Math.floor(P.hash(i, 1, 9) * w), Math.floor(P.hash(i, 2, 9) * 70), i % 5 ? '#3a4868' : '#8a98b8');
        P.commit(g); P.register(this, 't_sky', g, 'title');
        const cl = P.make(w, 60);
        for (let i = 0; i < 24; i++) { const cx = P.hash(i, 3, 4) * w, cy = 12 + P.hash(i, 4, 4) * 34; P.ellipse(cl, cx, cy, 40 + P.hash(i, 5, 4) * 60, 7 + P.hash(i, 6, 4) * 6, i % 2 ? '#1a2234' : '#151c2c'); }
        P.commit(cl); P.register(this, 't_cloud', cl, 'title');
        const sk = P.make(w, 120), dark = '#0b111c', mid = '#0e1622';
        let x = 0, s = 1;
        while (x < w) {
          const bw = 26 + Math.floor(P.hash(s, 1, 2) * 30), bh = 34 + Math.floor(P.hash(s, 2, 2) * 46), base = 120;
          P.rect(sk, x, base - bh, bw, bh, s % 2 ? dark : mid);
          for (let k = 0; k < bw / 2; k++) P.rect(sk, x + k, base - bh - k * 0.8, bw - k * 2, 1, s % 2 ? dark : mid);   // 박공 지붕
          if (P.hash(s, 3, 2) > 0.5) P.rect(sk, x + bw - 8, base - bh - 14, 4, 14, dark);                          // 굴뚝
          for (let j = 0; j < 3; j++) if (P.hash(s, j, 7) > 0.6) P.rect(sk, x + 5 + j * 7, base - bh + 10 + (j % 2) * 9, 2, 3, P.hash(s, j, 8) > 0.5 ? '#c48a3a' : '#8a6a3a');
          x += bw + 2; s++;
        }
        P.rect(sk, 300, 18, 8, 102, dark); P.poly(sk, [[296, 20], [304, -2], [312, 20]], dark);                      // 먼 종탑
        P.commit(sk); P.register(this, 't_skyline', sk, 'title');
      }
      this.skyImg = this.add.image(0, 0, 't_sky').setOrigin(0).setScrollFactor(0).setDepth(-30000);
      this.clouds = this.add.tileSprite(0, 8, BB.VIEW_W, 60, 't_cloud').setOrigin(0).setScrollFactor(0).setDepth(-29000).setAlpha(0.9);
      this.skyline = this.add.tileSprite(0, 46, BB.VIEW_W, 120, 't_skyline').setOrigin(0).setScrollFactor(0).setDepth(-28000);
    }
    // 거리의 삶: 우산 쓴 행인 · 처마 밑 고양이 · 굴뚝 연기 · 물웅덩이 반사
    buildLife() {
      const P = BB.px;
      if (!this.textures.exists('t_umbHold')) {
        // 우산: 주민 도트(48×72)와 같은 칸·같은 기준점으로 그려 항상 머리를 따라간다. 왼쪽을 보는 그림이고 오른쪽은 좌우 반전
        // 1) 우산대·손·소매 (캐릭터 뒤에 그려 머리를 가로지르지 않게)
        const HX = 9, HY = 37, CX = 22, INK = '#0b0d16';   // 손 위치 · 우산 가운데(칸 안의 x)
        const hold = P.make(48, 72), top = (g, f) => { const t = P.make(48, 72); f(t); P.outline(t, INK); for (let y = 0; y < 72; y++) for (let x = 0; x < 48; x++) { const k = (y * 48 + x) * 4; if (t.d[k + 3]) for (let n = 0; n < 4; n++) g.d[k + n] = t.d[k + n]; } };
        top(hold, (t) => { for (let k = 0; k < 9; k++) for (let n = 0; n < 4; n++) P.set(t, HX + 2 + k, HY + 1 - Math.floor(k / 3) + n, n === 0 ? '#d6a434' : n === 3 ? '#7a541c' : '#b07e24'); });
        top(hold, (t) => P.line(t, CX - 1, 0, HX, HY + 4, '#6a4a30'));
        top(hold, (t) => { P.rect(t, HX - 1, HY, 3, 2, '#f0c8aa'); P.rect(t, HX - 1, HY + 2, 3, 1, '#c49274'); });
        P.commit(hold); P.register(this, 't_umbHold', hold, 'title');
        // 2) 우산 천 (캐릭터 앞): 둥근 지붕을 게임 화면과 같은 30도로 내려다본 모양. 천 여덟 조각이 저마다 다른 밝기(빛은 왼쪽 위)
        const R = 22, HT = 13, POW = 2.2, A = Math.PI / 4, SIN = 0.5, COS = 0.866, L = [-0.549, 0.249, 0.798];
        const Z = (q) => HT * (1 - Math.pow(q / R, POW));
        [['#3a1518', '#531e20', '#6e2a29', '#8a3a32', '#a65546'], ['#1e3432', '#294744', '#355a55', '#437068', '#5a8a7e'], ['#241e33', '#322a45', '#433858', '#56486c', '#6f6087']].forEach((T, i) => {
          const g = P.make(50, 34), hit = {}, OX = 25, OY = 19;
          for (let y = -OY; y < 34 - OY; y++) for (let x = -R - 1; x <= R + 1; x++) {
            for (let k = 0; k <= 120; k++) {   // 앞쪽부터 뒤로 가며 이 점에 보이는 천을 찾는다
              const v = R - (k * R) / 60, q = Math.hypot(x, v), a = Math.atan2(v, x), f = (a / A + 8) % 1;
              if (q > R * (1 - 0.07 * Math.sin(Math.PI * f))) continue;   // 살 끝은 뾰족하고 천 가운데는 살짝 들어간다
              const sy = v * SIN - Z(q) * COS; if (sy > y + 0.5) continue;
              if (sy < y - 1.2) break;
              const c = (Math.floor(a / A) + 0.5) * A, sl = (HT * POW) / R * Math.pow(Math.max(q, 3) / R, POW - 1), b = (Math.cos(c) * sl * L[0] + Math.sin(c) * sl * L[1] + L[2]) / Math.hypot(sl, 1);
              hit[x + ',' + y] = { t: b < 0.35 ? 0 : b < 0.58 ? 1 : b < 0.78 ? 2 : b < 0.93 ? 3 : 4, rib: Math.min(f, 1 - f) * A * q < 0.55 && q > 2 }; break;
            }
          }
          for (const key in hit) { const [x, y] = key.split(',').map(Number), n = hit[key]; P.set(g, OX + x, OY + y, T[Math.max(0, n.t - (n.rib || !hit[x + ',' + (y + 1)] ? 1 : 0))]); }   // 살과 끝단은 한 단계 어둡게
          P.rect(g, OX, OY - 15, 1, 4, '#6a4a30'); P.outline(g, INK); P.commit(g); P.register(this, 't_umb' + i, g, 'title');
        });
        for (let f = 0; f < 2; f++) {
          const c = P.make(12, 10), k = '#151722';
          P.ellipse(c, 5, 7, 4, 2.5, k); P.ellipse(c, 3, 4, 2.4, 2.2, k); P.set(c, 1, 1, k); P.set(c, 1, 2, k); P.set(c, 4, 1, k); P.set(c, 4, 2, k);
          P.set(c, 2, 4, '#e8d050'); P.set(c, 4, 4, '#e8d050');
          if (f === 0) { P.line(c, 9, 8, 11, 4, k); P.set(c, 11, 3, k); } else { P.line(c, 9, 8, 11, 7, k); P.set(c, 11, 6, k); }
          P.commit(c); P.register(this, 't_cat' + f, c, 'title');
        }
        const pd = P.make(30, 12); P.ellipse(pd, 15, 6, 14, 5, '#7fa8c080'); P.ellipse(pd, 15, 6, 10, 3, '#a8c8d860'); P.commit(pd); P.register(this, 't_puddle', pd, 'title');
      }
      this.puddles = MAP.puddles.map(([u, v], i) => { const p = BB.Iso.toScreen(u, v); const im = this.add.image(Math.round(p.x), Math.round(p.y), 't_puddle').setDepth(-8000).setAlpha(0.45); im.ph = i; return im; });
      this.walkers = MAP.walkers.map((w) => {
        const a = new BB.Walker(this, w.key, w.path[0][0], w.path[0][1]);
        a.speed = w.speed; a.def = w; a.leg = 0; a.wait = 0;
        if (w.umbrella != null) {
          const oy = a.spr.originY * 72;
          a.umbHold = this.add.image(0, 0, 't_umbHold').setOrigin(0.5, oy / 72); a.umb = this.add.image(0, 0, 't_umb' + w.umbrella).setOrigin(0.5, (oy + 16) / 34);   // 우산 앞쪽 끝단이 머리 윗부분을 덮는다(14번 줄까지). 옆얼굴은 보이게
          a.faceTo(w.path[1][0], w.path[1][1]);   // 환경 움직임을 꺼서 서 있기만 할 때도 가려는 쪽을 본다
        }
        a.walkTo(w.path.slice(1).map(([x, y]) => ({ x: x - 0.5, y: y - 0.5 })), () => {});
        return a;
      });
      const cp = BB.Iso.toScreen(2.5, 1.6);
      this.cat = this.add.image(Math.round(cp.x + 10), Math.round(cp.y + 2), 't_cat0').setOrigin(0.5, 1).setDepth(BB.Iso.depth(2.5, 1.6) + 6);
      this.catT = 0;
      const roof = BB.Iso.toScreen(4.6, 0.2);
      this.smokeAt = { x: Math.round(roof.x), y: Math.round(roof.y - 104) }; this.smokeT = 0;
    }
    updateLife(dt, t, anim) {
      for (const w of this.walkers) {
        if (anim) {
          if (!w.path.length && (w.wait += dt) >= (w.def.pause || 0)) {   // 끝에서 잠깐 쉬었다가 다시 출발
            w.wait = 0; const p = w.def.path; w.u = p[0][0]; w.v = p[0][1]; w.walkTo(p.slice(1).map(([x, y]) => ({ x: x - 0.5, y: y - 0.5 })), () => {});
          }
          w.step(dt);
        } else { w.play('idle'); w.sync(); }
        if (w.umb) { const fx = /right/.test(w.dir); w.umb.setPosition(w.spr.x + (fx ? 1 : -2), w.spr.y).setDepth(w.spr.depth + 0.1); w.umbHold.setPosition(w.spr.x, w.spr.y).setDepth(w.spr.depth - 0.1).setFlipX(fx); }
      }
      if (anim && (this.catT -= dt) <= 0) { this.catT = 0.6 + Math.random() * 2.2; this.cat.setTexture(this.cat.texture.key === 't_cat0' ? 't_cat1' : 't_cat0'); }
      for (const pd of this.puddles) pd.setAlpha(0.38 + (anim ? Math.sin(t * 1.7 + pd.ph * 2) * 0.08 : 0));
      if (anim && !BB.State.settings.reduceFx && (this.smokeT -= dt) <= 0) {
        this.smokeT = 0.5;
        const p = this.add.image(this.smokeAt.x + Math.random() * 4 - 2, this.smokeAt.y, 'px').setTint(0x3a4252).setAlpha(0.5).setScale(2).setDepth(-500);
        this.tweens.add({ targets: p, y: p.y - 46, x: p.x - 14, alpha: 0, scale: 5, duration: 3600, onComplete: () => p.destroy() });
      }
    }
    buildRain() {
      const P = BB.px;
      if (!this.textures.exists('t_rain')) {
        const r = P.make(3, 8); for (let i = 0; i < 7; i++) P.set(r, 2 - Math.floor(i / 3), i, i < 2 ? '#5f7f9a90' : '#9fc0d8b0'); P.commit(r); P.register(this, 't_rain', r, 'title');
        const sp = P.make(7, 3); P.set(sp, 3, 0, '#9fc0d8'); P.set(sp, 1, 1, '#7fa0b8'); P.set(sp, 5, 1, '#7fa0b8'); P.set(sp, 0, 2, '#5f7f9a'); P.set(sp, 6, 2, '#5f7f9a'); P.commit(sp); P.register(this, 't_splash', sp, 'title');
      }
      this.drops = []; this.splashes = [];
      for (let i = 0; i < 160; i++) {
        const d = this.add.image(Math.random() * BB.VIEW_W, Math.random() * BB.VIEW_H, 't_rain').setScrollFactor(0).setDepth(19800).setOrigin(0.5, 1);
        d.v = 300 + Math.random() * 120; d.layer = Math.random(); d.setAlpha(0.35 + d.layer * 0.5);
        this.drops.push(d);
      }
      for (let i = 0; i < 18; i++) this.splashes.push(this.add.image(0, 0, 't_splash').setDepth(19700).setAlpha(0).setScrollFactor(0));
    }
    buildFog() {
      const P = BB.px;
      if (!this.textures.exists('t_fog')) {
        const f = P.make(256, 64);
        for (let i = 0; i < 7; i++) P.radial(f, 24 + i * 34, 32 + (i % 3 - 1) * 8, 26 + (i % 2) * 8, '#9fc6c4', [0.22, 0.17, 0.12, 0.07, 0.03]);
        P.commit(f); P.register(this, 't_fog', f, 'title');
      }
      this.fog = [
        this.add.tileSprite(0, 210, BB.VIEW_W, 64, 't_fog').setOrigin(0).setScrollFactor(0).setDepth(19600).setAlpha(0.55),
        this.add.tileSprite(0, 268, BB.VIEW_W, 64, 't_fog').setOrigin(0).setScrollFactor(0).setDepth(19650).setAlpha(0.45).setFlipX(true),
        this.add.tileSprite(0, 150, BB.VIEW_W, 64, 't_fog').setOrigin(0).setScrollFactor(0).setDepth(-27000).setAlpha(0.35),
      ];
    }

    update(time, delta) {
      const dt = Math.min(0.05, delta / 1000), t = time / 1000, s = BB.State.settings;
      const anim = s.envAnim, reduce = s.reduceFx;
      // 구름 · 안개는 천천히 흐른다
      if (anim) {
        this.clouds.tilePositionX += dt * 3;
        this.fog[0].tilePositionX += dt * 6; this.fog[1].tilePositionX -= dt * 4; this.fog[2].tilePositionX += dt * 2;
      }
      // 비: 화면 공간에서 떨어지고 바닥(화면 아래 절반)에서 튄다
      const n = !anim ? 0 : reduce ? 50 : this.drops.length;
      this.drops.forEach((d, i) => {
        d.setVisible(i < n); if (i >= n) return;
        d.y += d.v * dt * (0.7 + d.layer * 0.5); d.x -= d.v * dt * 0.18;
        const floor = 170 + d.layer * 190;
        if (d.y > floor) {
          if (Math.random() < 0.35) { const sp = this.splashes.find((p) => p.alpha <= 0); if (sp) sp.setPosition(Math.round(d.x), Math.round(floor)).setAlpha(0.8); }
          d.y = -10 - Math.random() * 60; d.x = Math.random() * (BB.VIEW_W + 60);
        }
      });
      for (const sp of this.splashes) if (sp.alpha > 0) sp.setAlpha(Math.max(0, sp.alpha - dt * 4));
      // 빛: 창문 안을 누군가 지나가면 잠깐 어두워진다
      const a = 0.74 * s.dark;
      this.updateLife(dt, t, anim);
      this.dark.clear().fill(0x080b1a, Math.min(0.9, a));
      const cam = this.cam;
      for (const l of this.lights) {
        let k = this.flicker(l, t);
        if (l.kind === 'window' && anim) {
          l.passT -= dt;
          if (l.passT <= 0) { l.pass = 1.6; l.passT = 5 + Math.random() * 9; }
          if (l.pass > 0) { l.pass -= dt; k *= 1 - Math.sin(Math.max(0, l.pass) / 1.6 * Math.PI) * 0.38; }
          k *= 0.96 + Math.sin(t * 2.1 + l.ph) * 0.03;
        }
        if (reduce) k = 1;
        const m = this.masks[l.r];
        const kk = l.kind === 'window' ? k * 0.55 : k;
        m.setPosition(Math.round(l.x - cam.scrollX), Math.round(l.y - cam.scrollY)).setAlpha(kk);
        this.dark.erase(m);
        l.glow.setAlpha(kk * 0.7);
      }
    }
  };
  // 쿼터뷰 바닥·벽·빛 생성 코드는 게임 맵 장면과 같은 것을 쓴다
  for (const k of ['buildFloor', 'isWall', 'faceOf', 'buildWalls', 'wallFacePos', 'addImg', 'addLight', 'flicker']) BB.TitleScene.prototype[k] = BB.WorldScene.prototype[k];
})();

// 타이틀 장면: 비 내리는 중세 골목 · 불 켜진 식당 · 청록 그림자 · 뒤로 이어지는 지붕들 · 천천히 흐르는 안개 · 빗방울 · 창문 속 움직임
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
      { type: 'sign_open', x: 9, y: 1 }, { type: 'lamppost', x: 5, y: 2 }, { type: 'lamppost', x: 12, y: 3 }, { type: 'lamppost', x: 3, y: 8 }, { type: 'lamppost', x: 11, y: 9 },
      { type: 'barrel', x: 1, y: 1 }, { type: 'barrel', x: 2, y: 1 }, { type: 'crate', x: 3, y: 1 }, { type: 'barrel', x: 1, y: 2 }, { type: 'plant', x: 6, y: 1 }, { type: 'plant', x: 10, y: 1 },
      { type: 'stall', x: 14, y: 1 }, { type: 'crate', x: 16, y: 1 }, { type: 'well', x: 4, y: 5 },
      { type: 'tree', x: 15, y: 7 }, { type: 'tree1', x: 13, y: 10 }, { type: 'tree1', x: 5, y: 10 }, { type: 'bush', x: 12, y: 5 }, { type: 'bush', x: 16, y: 4 }, { type: 'bush', x: 6, y: 8 }, { type: 'fence', x: 1, y: 10 }, { type: 'fence', x: 1, y: 9 },
      { type: 'lamppost', x: 3, y: 13 }, { type: 'tree', x: 5, y: 13 }, { type: 'bush', x: 12, y: 13 }, { type: 'lamppost', x: 19, y: 3 },   // 마당 바깥
    ],
    lanterns: [{ x: 6, y: 0 }, { x: 8, y: 0 }, { x: 0, y: 5 }, { x: 0, y: 9 }, { x: 16, y: 0 }],
    puddles: [[6.2, 3.4], [10.5, 4.6], [3.6, 3.2], [8.6, 7.4], [13.3, 2.6]],
    // 골목 주민 (게임과 같은 주민 도트 · 8프레임 걷기): 상인은 노점 앞을 오가고, 젊은 여성은 우산을 쓰고 골목을 지나고, 노인은 우물 옆을 천천히 걷는다
    // 왕복 경로는 처음 자리로 돌아와 끝나므로 끊김 없이 되풀이된다 · pause = 끝에서 잠깐 서 있는 시간(초)
    walkers: [
      { key: 'npc_merchant', path: [[13.5, 2.5], [16.5, 2.5], [16.5, 3.5], [13.5, 3.5], [13.5, 2.5]], speed: 0.9, pause: 2.5 },
      { key: 'npc_woman', path: [[9.5, 11.5], [9.5, 2.5], [1.5, 2.5]], speed: 1.2, umbrella: 1, pause: 1.5 },
      { key: 'npc_elder', path: [[2.5, 4.5], [2.5, 7.5], [3.5, 7.5], [2.5, 4.5]], speed: 0.55, pause: 3 },
    ],
  };
  // 마당 뒤의 건물들 (골목과 같은 쿼터뷰). r: 바닥 [u0, v0, u1, v1] · e: 처마 높이 · k: 지붕 높이 · a: 용마루 방향 · c: 지붕색 · g: 한 건물 묶음(식당)
  // n: 마당에 붙은 건물(벽 타일 위에 겹침). 지붕은 32×반폭보다 가팔라서 뒤로 넘어가는 면이 보이지 않고, 건물끼리 붙어 있어 지붕 사이에 빈 곳이 없다
  const TOWN = [
    { r: [4, -23, 11, 1], e: 84, k: 114, a: 'v', c: 0, g: 1, n: 1 },     // 식당 본관: 문 위에 큰 박공, 뒤로 길게
    { r: [1, -5, 18, 1], e: 84, k: 98, a: 'u', c: 0, g: 1, n: 1 },       // 식당 앞채
    { r: [-4, -23, 1, 12], e: 84, k: 82, a: 'v', c: 0, n: 1 },           // 왼쪽 옆집
    { r: [1, -11, 18, -5], e: 84, k: 98, a: 'u', c: 0, g: 1, n: 1 }, { r: [1, -17, 18, -11], e: 84, k: 98, a: 'u', c: 0, g: 1, n: 1 }, { r: [1, -23, 18, -17], e: 84, k: 98, a: 'u', c: 0, g: 1, n: 1 },   // 식당 뒤채 셋
    { r: [18, -5, 23.5, 1], e: 90, k: 90, a: 'v', c: 1, n: 1 }, { r: [23.5, -5, 30, 1], e: 84, k: 98, a: 'u', c: 2, n: 1 }, { r: [30, -5, 36, 1], e: 88, k: 98, a: 'v', c: 3, n: 1 },   // 오른쪽으로 이어지는 거리
    { r: [-4, 12, 1, 19], e: 90, k: 82, a: 'v', c: 1, n: 1 }, { r: [-4, 19, 1, 31], e: 84, k: 82, a: 'v', c: 2, n: 1 },                                                              // 왼쪽 앞으로 이어지는 거리
    { r: [18, -11, 26, -5], e: 100, k: 98, a: 'u', c: 2 }, { r: [26, -11, 36, -5], e: 84, k: 98, a: 'u', c: 1 }, { r: [18, -17, 28, -11], e: 88, k: 98, a: 'u', c: 3 }, { r: [28, -17, 36, -11], e: 100, k: 98, a: 'u', c: 2 }, { r: [18, -23, 36, -17], e: 96, k: 98, a: 'u', c: 1 },
    { r: [-9, -23, -4, -4], e: 100, k: 82, a: 'v', c: 3 }, { r: [-9, -4, -4, 5], e: 88, k: 82, a: 'v', c: 1 }, { r: [-9, 5, -4, 14], e: 100, k: 82, a: 'v', c: 2 }, { r: [-9, 14, -4, 31], e: 86, k: 82, a: 'v', c: 3 },
    { r: [-14, -23, -9, 0], e: 90, k: 82, a: 'v', c: 2 }, { r: [-14, 0, -9, 9], e: 104, k: 82, a: 'v', c: 3 }, { r: [-14, 9, -9, 31], e: 90, k: 82, a: 'v', c: 1 }, { r: [-20, -23, -14, 31], e: 92, k: 98, a: 'v', c: 2 },
  ];
  // 굴뚝. 바닥 [u0, v0, u1, v1] · 꼭대기 높이 (앞의 7개는 마당에 붙은 건물 위)
  const CHIMNEYS = [[12, -2.375, 12.75, -1.625, 222], [15.75, -2.25, 16.25, -1.75, 204], [-1.75, 4, -1.25, 4.5, 188], [-1.75, 9, -1.25, 9.5, 188], [3, -8.25, 3.5, -7.75, 204], [14, -8.25, 14.5, -7.75, 204], [20.5, -3, 21, -2.5, 202], [-6.75, 0, -6.25, 0.5, 192], [-6.75, 8, -6.25, 8.5, 204], [21, -8.25, 21.5, -7.75, 220]];
  // 마당 바깥 바닥: 앞마당 잔디가 조금 더 이어지다가 돌길이 화면 끝까지 간다
  const outGrass = (x, y) => (y < 12 ? (x === 18 && y >= 4) || (x === 19 && y >= 6) : (y === 12 && ((x > 2 && x < 7) || (x > 10 && x < 20))) || (y === 13 && ((x > 3 && x < 6) || (x > 11 && x < 19))));
  const ROOFS = [['#16203a', '#1e2c4e', '#283a62', '#34497a'], ['#2a1a1e', '#3c252a', '#4c3036', '#5e3c42'], ['#1a2a2e', '#243a3e', '#2e4a4e', '#3a5c5e'], ['#241e30', '#322a42', '#403654', '#504468']];
  const LIGHTS = { lamppost: [{ dx: 0, dy: -70, r: 80, kind: 'lantern' }] };

  BB.TitleScene = class extends Phaser.Scene {
    constructor() { super('title'); }
    create() {
      BB.Audio && BB.Audio.play('title');   // 타이틀 곡 예약: 소리가 풀리는 즉시(첫 입력 등) 재생
      const H = MAP.rows.length, Wd = MAP.rows[0].length;
      this.map = MAP; this.grid = new BB.Grid(Wd, H);
      this.lights = []; this.fades = []; this.handles = { base: [] };
      BB.Iso.ox = H * 32 + 56; BB.Iso.oy = 120;
      this.buildTown();
      this.buildFloor(MAP, Wd, H);
      for (const o of this.children.list.filter((q) => q.texture && /^edge_/.test(q.texture.key))) o.destroy();   // 마당 끝은 낭떠러지가 아니라 바깥 길로 이어진다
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

    // 창 크기가 바뀌면: 어둠·안개를 새 폭에 맞추고 카메라를 다시 가운데로
    onView() {
      const w = BB.VIEW_W, h = BB.VIEW_H;
      if (this.dark && this.dark.scene) this.dark.resize(w, h);
      for (const f of this.fog) f.setSize(w, 64);
      const focus = BB.Iso.toScreen(7.5, 4.5);
      this.cam.centerOn(Math.round(focus.x - 10), Math.round(focus.y - 70));
    }

    // 마당을 둘러싼 동네: 골목과 같은 각도로 내려다본 지붕·벽·뒷골목 (하늘과 지평선은 이 각도에서 보이지 않는다)
    // 바닥 칸마다 건물 높이를 적어 두고, 화면의 점마다 앞에서 뒤로 따라가며 처음 만나는 지붕·벽·땅의 색을 찍는다
    // 세 장: t_town(뒤 동네와 땅) · t_eaves(마당에 붙은 건물의 지붕, 벽 타일 위에 겹침) · t_townlit(불 켜진 창, 어둠 위에 겹침)
    buildTown() {
      const P = BB.px, W = 1216, H = 692, f = BB.Iso.toScreen(7.5, 4.5), X0 = Math.round(f.x - 10) - W / 2, Y0 = Math.round(f.y - 70) - H / 2;   // 카메라 줌 80%(1200×675)까지 덮는 크기
      if (!this.textures.exists('t_town')) {
        const N = 16, U0 = -20, V0 = -24, GW = 56 * N, GH = 56 * N, top = new Float32Array(GW * GH), id = new Int8Array(GW * GH).fill(-1);
        const roofH = (b, u, v) => { const x = b.a === 'u' ? v : u, lo = b.a === 'u' ? b.r[1] : b.r[0], hi = b.a === 'u' ? b.r[3] : b.r[2]; return b.e + b.k * (1 - Math.abs(2 * x - lo - hi) / (hi - lo)); };
        const fill = (r, i, fn) => { for (let y = Math.round((r[1] - V0) * N); y < (r[3] - V0) * N; y++) for (let x = Math.round((r[0] - U0) * N); x < (r[2] - U0) * N; x++) { const k = y * GW + x, h = fn((x + 0.5) / N + U0, (y + 0.5) / N + V0); if (h > top[k]) { top[k] = h; id[k] = i; } } };
        TOWN.forEach((b, i) => fill(b.r, i, (u, v) => roofH(b, u, v)));
        CHIMNEYS.forEach((c, i) => fill(c, 100 + i, () => c[4]));
        const cell = (u, v) => Math.floor((v - V0) * N) * GW + Math.floor((u - U0) * N);
        const hAt = (u, v) => { const i = id[cell(u, v)]; return i < 0 ? 0 : i >= 100 ? CHIMNEYS[i - 100][4] : roofH(TOWN[i], u, v); };
        const back = P.make(W, H), eaves = P.make(W, H), lit = P.make(W, H), ids = new Int8Array(W * H).fill(-2), MAX = Math.ceil(232 / 32 * N);
        const FL = {}; for (const t of ['cobble', 'grass']) for (let q = 0; q < 4; q++) FL[t + q] = this.textures.get('floor_' + t + q).getSourceImage().getContext('2d').getImageData(0, 0, 64, 32).data;   // 마당과 같은 바닥 타일
        const near = (i) => (i >= 100 ? i < 107 : i >= 0 && TOWN[i].n), group = (i) => (i >= 0 && i < 100 && TOWN[i].g ? 90 : i), FOG = P.rgba('#0d1524');
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const X = (x + X0 - BB.Iso.ox) / 32, S = (y + Y0 - BB.Iso.oy) / 16, gu = (S + X) / 2, gv = (S - X) / 2;      // 이 점에 놓인 땅의 칸
          if (gu >= 1 && gu < 18 && gv >= 1 && gv < 12) continue;                                                       // 마당은 바닥 타일이 그린다
          let k = cell(gu, gv) + MAX * (GW + 1), n = MAX;
          while (n > 0 && top[k] < (n * 32) / N) { n--; k -= GW + 1; }
          const s = this.townPixel(x, y, gu, gv, n / N, 1 / N, hAt, (u, v) => id[cell(u, v)]);
          if (!s) continue;
          ids[y * W + x] = s.id;
          if (s.id === -1) {                                                                                            // 땅: 마당 바닥 타일을 같은 자리 그대로 이어 찍는다
            const tx = Math.floor(gu), ty = Math.floor(gv), q = FL[(outGrass(tx, ty) ? 'grass' : 'cobble') + ((((tx * 7 + ty * 13) % 4) + 4) % 4)], c = BB.Iso.toScreen(tx + 0.5, ty + 0.5);
            const px = Math.max(0, Math.min(63, x + X0 - c.x + 32)), py = Math.max(0, Math.min(31, y + Y0 - c.y + 16)), o = (y * W + x) * 4;
            let j = (py * 64 + px) * 4; if (!q[j + 3]) j = (py * 64 + (px < 32 ? px + 1 : px - 1)) * 4;
            for (let n = 0; n < 3; n++) back.d[o + n] = q[j + n];
            back.d[o + 3] = 255; continue;
          }
          const own = near(s.id), c = P.rgba(s.c), far = own ? Math.max(0, Math.min(1, (-s.v - 5) / 14)) * 0.6 : 0.18 + Math.max(0, Math.min(1, (-(s.u + s.v) - 1) / 18)) * 0.6;      // 멀수록 밤안개 색
          const g = own ? eaves : back, o = (y * W + x) * 4;
          for (let q = 0; q < 3; q++) g.d[o + q] = c[q] + (FOG[q] - c[q]) * far;
          g.d[o + 3] = 255;
          if (s.lit) { for (let q = 0; q < 3; q++) lit.d[o + q] = c[q]; lit.d[o + 3] = 255 * (1 - far); }
        }
        const ink = P.rgba('#0a0d16'), valley = P.rgba(ROOFS[0][0]);                                                    // 건물 사이 외곽선 (식당 지붕끼리는 골 그늘)
        for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) {
          const k = y * W + x, a = ids[k]; let c = null;
          for (const b of [ids[k - 1], ids[k - W]]) if (a !== b && (a >= 0 || b >= 0)) c = group(a) === group(b) ? c || valley : ink;
          if (!c) continue;
          for (const g of [back, eaves]) if (g.d[k * 4 + 3]) for (let q = 0; q < 3; q++) g.d[k * 4 + q] = c[q];
          lit.d[k * 4 + 3] = 0;
        }
        P.register(this, 't_town', back, 'title'); P.register(this, 't_eaves', eaves, 'title'); P.register(this, 't_townlit', lit, 'title');
      }
      this.add.image(X0, Y0, 't_town').setOrigin(0).setDepth(-20000);
      this.add.image(X0, Y0, 't_eaves').setOrigin(0).setDepth(900);
      this.townLit = this.add.image(X0, Y0, 't_townlit').setOrigin(0).setDepth(20001).setAlpha(0.6);
    }
    // 동네 그림의 점 하나: 땅의 칸(gu, gv)에서 카메라 쪽으로 t 만큼 올라온 곳(높이 t×32)이 처음 닿은 표면
    townPixel(x, y, gu, gv, t, step, hAt, idAt) {
      const P = BB.px, C = BB.C;
      if (t <= 0) return { id: -1 };
      let lo = t, hi = t + step;
      for (let i = 0; i < 5; i++) { const m = (lo + hi) / 2; if (hAt(gu + m, gv + m) >= m * 32) lo = m; else hi = m; }
      const u = gu + lo, v = gv + lo, h = lo * 32, i = idAt(u, v), n = P.hash(Math.floor(x / 3), y, 7), side = hAt(u, gv + hi) >= h;     // n: 벽 타일과 같은 가로 3픽셀 결 · side: +u 쪽(그늘진) 면
      if (i < 0) return null;
      if (i >= 100) {
        const c = CHIMNEYS[i - 100], brick = Math.floor(h / 4) + Math.floor((side ? v : u) * 8);
        return { id: i, u, v, c: c[4] - h < 2 ? '#1a1618' : c[4] - h < 6 ? (side ? '#4a322a' : '#7a5446') : side ? (brick % 2 ? '#3a2622' : '#463029') : brick % 2 ? '#5a3c32' : '#664638' };
      }
      const b = TOWN[i], r = b.r, H = hAt(u, v);
      if (H - h > 1.6 || h < b.e - 1) {                                                                                 // 벽
        if (h < 84 && (side ? i === 2 : i < 2)) return null;                              // 마당 쪽 벽은 벽 타일이 그린다
        const w = side ? v - r[1] : u - r[0], len = side ? r[3] - r[1] : r[2] - r[0], wi = Math.floor(w), fw = w - wi;
        if (i === 0 && !side && h >= 84) return this.gablePixel(u, v, w - len / 2, h, H, n);
        if (h > b.e && H - h < 5) return { id: i, u, v, c: H - h < 1.5 ? C.w0 : C.w3 };                                   // 박공 끝 나무 마감
        const pane = wi % 2 === 1 && fw > 0.3 && fw < 0.72 && ((h > b.e * 0.58 && h < b.e * 0.58 + 22) || (h > 12 && h < 34)), on = P.hash(wi, i * 7 + (side ? 1 : 0) + (h > 40 ? 50 : 0), 3) > 0.6;
        if (pane) { const bar = fw < 0.36 || fw > 0.66 || Math.abs(fw - 0.51) < 0.03; return { id: i, u, v, c: bar ? C.w1 : on ? (n > 0.8 ? C.y3 : side ? C.y1 : C.y2) : n > 0.8 ? C.t2 : C.t0, lit: on && !bar }; }
        const beam = Math.min(fw, 1 - fw, len - w) < 0.06 || Math.abs(h - b.e * 0.45) < 1.5 || Math.abs(h - b.e + 1.5) < 1.5 || (h > b.e && Math.abs(w - len / 2) < 0.06);             // 기둥은 한 칸마다, 들보 높이도 벽 타일과 같게
        return { id: i, u, v, c: beam ? (side ? C.w0 : C.w1) : h < 10 ? (side ? C.s0 : n > 0.6 ? C.s2 : C.s1) : BB.plaster(n, side) };
      }
      // 지붕: 슬레이트 기와 줄. 앞을 보는 면이 밝다
      const R = ROOFS[b.c], al = b.a === 'u' ? u : v, ac = b.a === 'u' ? v : u, a0 = b.a === 'u' ? r[1] : r[0], a1 = b.a === 'u' ? r[3] : r[2], m = (a0 + a1) / 2;
      const d = ac > m ? a1 - ac : ac - a0, row = Math.floor(d * 7), k = al * 5 + (row % 2) * 0.5, tile = P.hash(Math.floor(k), row, i + 3);
      if (i === 0 && ac > m && d > 1.7 && d < 2.6) {                                                                     // 본관 천창: 긴 홀을 따라 줄지어 불이 켜져 있다
        const q = ((-al + 40) % 3) / 3, s = (d - 1.7) / 0.9;
        if (q > 0.36 && q < 0.64) { const bar = q < 0.39 || q > 0.61 || s < 0.1 || s > 0.9 || Math.abs(q - 0.5) < 0.012; return { id: i, u, v, c: bar ? C.w1 : s > 0.5 ? C.y2 : C.y1, lit: !bar }; }
      }
      let q = ac > m ? (b.a === 'u' ? 2 : 1) : 0;
      if (tile > 0.82) q = Math.min(3, q + 1); else if (tile < 0.14) q = Math.max(0, q - 1);
      if (d * 7 - row < 0.2 || k - Math.floor(k) < 0.09) q = Math.max(0, q - 1);
      if (Math.abs(ac - m) < 0.1) q = 3;                                                                                // 용마루
      const e0 = b.a === 'u' ? r[0] : r[1], e1 = b.a === 'u' ? r[2] : r[3];
      if (al - e0 < 0.1 || e1 - al < 0.1) q = i === 0 ? 3 : 0;                                                          // 박공 끝
      return { id: i, u, v, c: R[q] };
    }
    // 식당 문 위의 큰 박공: 회벽 + 목조 + 다락의 불 켜진 창 세 개. x: 가운데에서 떨어진 거리(칸)
    gablePixel(u, v, x, h, H, n) {
      const C = BB.C, o = { id: 0, u, v }, y = h - 84, ax = Math.abs(x);
      if (H - h < 5) return { ...o, c: H - h < 1.5 ? C.w0 : C.w3 };                                                     // 지붕 끝 나무 마감
      for (const [cx, hw, y0, y1] of [[0, 20, 14, 46], [-2, 9, 12, 32], [2, 9, 12, 32]]) {                              // 가운데 칸 · 반폭(픽셀) · 아래 · 위
        const d = Math.abs(x - cx) * 32, arch = y1 - (hw > 9 ? 9 : 5) * (d / hw) ** 2;
        if (d > hw + 2 || y < y0 - 3 || y > arch) continue;
        if (y < y0) return { ...o, c: y > y0 - 1 ? C.w4 : C.w2 };                                                       // 창턱 (아래 창문과 같은 색)
        if (d > hw) continue;
        if (d > hw - 2 || y > arch - 2 || y < y0 + 1 || d < 1 || (hw > 9 && Math.abs(d - 10) < 0.6) || Math.abs(y - (y0 + y1) / 2 + 2) < 0.9) return { ...o, c: C.w1 };
        return { ...o, c: n > 0.8 ? C.y3 : y > (y0 + y1) / 2 - 2 ? C.y2 : C.y1, lit: true };
      }
      if (ax < 0.24 && y > 66 && y < 84) { const e = ax > 0.17 || y < 68 || y > 82 || Math.abs(y - 75) < 0.9 || ax < 0.03; return { ...o, c: e ? C.w1 : y > 75 ? C.y2 : C.y1, lit: !e }; }   // 꼭대기 작은 창
      const post = [1.5, 2.5].some((q) => Math.abs(ax - q) < 0.06) && y < 54;                                      // 아래 벽 기둥(칸 경계) 바로 위에 세운다
      if (y < 2 || Math.abs(y - 54) < 1.5 || post || (y > 54 && ax < 0.06)) return { ...o, c: C.w1 };
      return { ...o, c: BB.plaster(n, false) };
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
      const roof = BB.Iso.toScreen(12.37, -2);   // 본관 굴뚝 꼭대기
      this.smokeAt = { x: Math.round(roof.x), y: Math.round(roof.y - 223) }; this.smokeT = 0;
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
        const p = this.add.image(this.smokeAt.x + Math.random() * 4 - 2, this.smokeAt.y, 'px').setTint(0x3a4252).setAlpha(0.5).setScale(2).setDepth(950);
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
      ];
    }

    update(time, delta) {
      const dt = Math.min(0.05, delta / 1000), t = time / 1000, s = BB.State.settings;
      const anim = s.envAnim, reduce = s.reduceFx;
      // 안개는 천천히 흐른다
      if (anim) {
        this.fog[0].tilePositionX += dt * 6; this.fog[1].tilePositionX -= dt * 4;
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

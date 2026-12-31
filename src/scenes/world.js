// 공용 맵 장면: 식당 · 집 · 골목을 같은 코드로 만든다
// 타일 · 벽 · 가구 · 깊이 정렬 · 충돌 · 주방 문 · 조명/불꽃 · 상호작용 · 맵 이동 · 시간 · 자동 저장
(function () {
  const S = BB.State;
  const WALL = {
    '#': ['stone'], v: ['stone', 'window'], s: ['stone', 'shelf'], d: ['stone', 'door'],
    P: ['paper'], w: ['paper', 'window'], f: ['paper', 'frame'], D: ['paper', 'door'],
    T: ['paper', 'wcdoor'], U: ['tile'], M: ['tile', 'mirror'], Y: ['tile', 'door'],
    I: ['part'], i: ['iw'], F: ['facade'], l: ['facade', 'litwindow'], R: ['facade', 'door'], H: ['facade', 'door'],
  };
  const FLOOR = { ',': 'floor_kitchen', K: 'floor_kitchen', '.': 'floor_wood', c: 'floor_cobble', g: 'floor_grass', b: 'floor_bath', J: 'floor_bath' };
  const SEAT_DIR = { r: [1, 0], l: [-1, 0], d: [0, 1], u: [0, -1] };
  // 의자 방향 → 앉은 모습: 식탁이 앞쪽(r·d)이면 앞 대각선, 뒤쪽(l·u)이면 뒤 대각선 (손님 faceTo 와 같은 규칙)
  const FACE = { r: 'right', l: 'upleft', d: 'left', u: 'upright' };
  const FADE_TEX = ['tree0', 'tree1', 'stall', 'statue', 'bookshelf', 'kdoor0', 'kdoor1', 'kdoor2', 'wardrobe', 'fridge', 'fridge_open',
    'kdoorh0', 'kdoorh1', 'kdoorh2', 'dishcab', 'clock', 'bigplant', 'potrack'];

  BB.WALLCHARS = WALL; BB.FLOORCHARS = FLOOR;
  BB.WorldScene = class extends Phaser.Scene {
    constructor() { super('world'); }

    create() {
      const id = BB.Maps[S.data.player.map] ? S.data.player.map : 'restaurant';
      const map = (this.map = BB.Maps[id]); this.mapId = id;
      const W = map.rows[0].length, H = map.rows.length;
      this.grid = new BB.Grid(W, H);
      BB.Iso.ox = H * 32 + 56; BB.Iso.oy = 80;
      const worldW = (W + H) * 32 + 112, worldH = (W + H) * 16 + 80 + 72;
      this.cameras.main.setBackgroundColor(map.outdoor ? '#0a0f14' : '#07080f').setBounds(0, 0, worldW, worldH).setRoundPixels(true);

      this.lights = []; this.interactables = []; this.fades = []; this.handles = { base: [], decor: [] }; this.reqAdded = new Set();
      this.buffetTiles = []; this.kdoors = []; this.lanternImgs = []; this.tableTop = {}; this.tableOf = {}; this.meal = null; this.signImg = null; this.vendor = null; this.busy = false; this.rebuildSoon = false; this.autoT = 0; this.hudT = 0;
      this.kitchen = new BB.Kitchen(this);
      this.manage = new BB.Manage(this);
      this.placer = new BB.Placer(this);
      this.customers = map.restaurant ? new BB.Customers(this, map) : null;

      this.buildFloor(map, W, H);
      this.buildWalls(map, W, H);
      for (const k of [map.kitchen, ...(map.staffZones || [])]) if (k) for (let y = k.y0; y <= k.y1; y++) for (let x = k.x0; x <= k.x1; x++) this.grid.staffOnly[y * W + x] = 1;
      for (const o of map.objects) if (!o.req) this.addObject(o, this.handles.base);
      this.syncReq();
      this.buildDecor();
      for (const d of map.doors || []) if (d.interact !== false) this.interactables.push({ x: d.x, y: d.y, cx: d.x + 0.5, cy: d.y + 0.5, r: 1.4, door: true, label: () => d.label + '|이동', use: () => this.travel(d) });
      this.lightK = this.lightsOn() ? 1 : 0; this.lightAt = 0; this.switchImg = null;
      if (map.lightSwitch) {   // 식당 전등 스위치 (벽 그림 + 상호작용)
        const l = map.lightSwitch, p = this.wallFacePos(l.x, l.y, 'L', 36);
        this.switchImg = this.add.image(p.x, p.y, 'lightswitch' + this.lightK).setDepth(BB.Iso.depth(l.x + 0.5, l.y + 0.5) + 0.1);
        this.interactables.push({ x: l.x, y: l.y, cx: l.x + 0.5, cy: l.y + 1.2, r: 1.2, img: this.switchImg, pad: 5,
          label: () => '전등 스위치|' + (S.data.lights ? '불 끄기' : '불 켜기'), use: () => { this.player.act('interact', 0.35); this.setLights(!S.data.lights); } });
      }
      if (map.vendor) {
        const vk = this.textures.exists('vendor') ? 'vendor' : 'cust7';
        this.vendor = new BB.Walker(this, vk, map.vendor.x + 0.5, map.vendor.y + 0.5);
        this.vendor.dir = 'down'; this.grid.set(map.vendor.x, map.vendor.y, 1);
        const v = map.vendor;
        this.interactables.push({ x: v.x, y: v.y, cx: v.x + 0.5, cy: v.y + 0.5, r: 1.5, npc: true, spr: this.vendor.spr,
          label: () => (this.vendor.spr.visible ? '노점상 로웬|대화하기' : null), use: () => this.manage.vendorTalk() });
      }

      // 플레이어
      const ps = S.data.player;
      let sx = ps.x, sy = ps.y;
      if (this.grid.collides(sx, sy, 0.24)) {          // 건물·가구 안에 생기지 않게: 가장 가까운 빈 칸으로
        const near = this.nearestFree(Math.floor(sx), Math.floor(sy));
        if (near) { sx = near.x + 0.5; sy = near.y + 0.5; } else { sx = map.start.x; sy = map.start.y; }
      }
      this.player = new BB.Player(this, sx, sy, ps.dir || 'down');
      this.cameras.main.startFollow(this.player.spr, true, 0.12, 0.12, 0, 20);
      this.cameras.main.fadeIn(350, 0, 0, 0);
      this.residents = new BB.ResidentCrowd(this);
      this.staffCrew = new BB.StaffCrew(this);       // 근무 중인 직원 (src/systems/staff.js)   // 일정대로 오가는 주민 (src/systems/residents.js)

      this.buildLighting();
      this.buildWeather();
      if (map.restaurant) {   // 이 맵에 없는 테이블 자리의 빈 접시는 빈 테이블로 옮긴다
        const tables = [...new Set(this.customers.seats.map((r) => r.table.x + ',' + r.table.y))], dirty = S.data.kitchen.dirty;
        dirty.forEach((k, i) => { if (!this.tableTop[k]) { const t = tables.find((x) => !dirty.includes(x)); if (t) dirty[i] = t; } });
      }
      this.kitchen.refreshVisuals();

      // 키 입력은 BB.Input(UI 라우터)에서 받는다. 마우스: 가리키면 강조, 클릭하면 걸어가서 상호작용 / 바닥 클릭은 이동
      this.input.mouse && this.input.mouse.disableContextMenu();
      this.input.on('pointerdown', (p) => this.onPointer(p));
      this.hoverT = null;
      if (!this.textures.exists('marker')) {
        const P = BB.px, g = P.make(7, 6);
        P.poly(g, [[0, 0], [7, 0], [3.5, 5]], '#ffe08a'); P.outline(g, '#0b0d16'); P.commit(g); P.register(this, 'marker', g, 'ui');
      }
      this.marker = this.add.image(0, 0, 'marker').setOrigin(0.5, 1).setDepth(19990).setVisible(false);
      BB.Time.sync();
      this.audioT = 0; this.updateAudio(true);

      this.offs = [
        BB.Bus.on('collapse', (cb) => this.onCollapse(cb)),
        BB.Bus.on('newday', (s) => this.time.delayedCall(700, () => this.manage.settlement(s))),
        BB.Bus.on('open', () => this.signImg && this.signImg.setTexture(S.data.open ? 'sign_open' : 'sign_closed')),
        BB.Bus.on('restroom', () => this.refreshRestrooms()),
      ];
      this.refreshRestrooms();
      this.events.once('shutdown', () => { this.offs.forEach((f) => f()); BB.UI.prep(null); });
      BB.UI.attach(this);
      BB.scene = this;
      BB.Bus.emit('mapchange', id);
    }

    // ── 맵 생성 ──
    buildFloor(map, W, H) {
      const rugAt = {};
      for (const r of map.rugs || []) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
        rugAt[x + ',' + y] = (x === r.x ? 1 : 0) | (x === r.x + r.w - 1 ? 2 : 0) | (y === r.y ? 4 : 0) | (y === r.y + r.h - 1 ? 8 : 0);
      }
      const out = map.outdoor ? 'o' : '';
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let ch = map.rows[y][x];
        if (WALL[ch]) {   // 얇은 칸막이 벽 칸: 벽 밑이 비지 않게 옆 칸의 바닥을 깐다 (바깥벽은 건너뜀)
          if (WALL[ch][0] !== 'iw') continue;
          const nb = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([dx, dy]) => (map.rows[y + dy] || '')[x + dx]).find((c) => c && !WALL[c]);
          ch = nb || '.';
        }
        const p = BB.Iso.toScreen(x + 0.5, y + 0.5), v = (x * 7 + y * 13) % 4;
        this.add.image(p.x, p.y, (ch === '.' && map.hallFloor ? map.hallFloor : FLOOR[ch] || 'floor_wood') + v).setDepth(-10000 + x + y);
        if (rugAt[x + ',' + y] !== undefined) this.add.image(p.x, p.y, 'rug' + rugAt[x + ',' + y]).setDepth(-9000 + x + y);
        if (x === W - 1) this.addImg('edge_r' + out, x + 0.5, y + 0.5, -9500);
        if (y === H - 1) this.addImg('edge_l' + out, x + 0.5, y + 0.5, -9500);
      }
    }
    isWall(x, y) { const r = this.map.rows[y]; return !r || x < 0 || x >= r.length || !!WALL[r[x]]; }
    faceOf(x, y) { return !this.isWall(x, y + 1) ? 'L' : 'R'; }
    buildWalls(map, W, H) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const ch = map.rows[y][x], w = WALL[ch];
        if (!w) continue;
        this.grid.set(x, y, 1);
        const face = this.faceOf(x, y), [st, deco] = w;
        if (st === 'iw') {   // 안쪽 벽: 이웃(안쪽 벽 · 문 칸 · 바깥벽)과 이어지는 모양
          const link = (xx, yy) => { const c = (map.rows[yy] || '')[xx]; return c === 'K' || c === 'J' || (!!c && !!WALL[c]); };
          const m = (link(x, y - 1) ? 1 : 0) | (link(x + 1, y) ? 2 : 0) | (link(x, y + 1) ? 4 : 0) | (link(x - 1, y) ? 8 : 0);
          this.fades.push(this.addImg('iwall' + m, x + 0.5, y + 0.5, BB.Iso.depth(x + 0.5, y + 0.5) + 4));
          continue;
        }
        const key = deco ? `wall_${st}_${deco}${face}` : `wall_${st}${(x * 3 + y * 5) % 3}`;
        const img = this.addImg(key, x + 0.5, y + 0.5, BB.Iso.depth(x + 0.5, y + 0.5));   // 덧셈 없이 칸 가운데: 벽에 바짝 붙은 사람(벽에서 0.24칸)이 옆 벽 칸에 잘리지 않는다
        if (st === 'part') this.fades.push(img);
        const fp = this.wallFacePos(x, y, face, 30);
        if (deco === 'window') this.addLight({ x: fp.x, y: fp.y - 25, r: 40, kind: 'cold' }, this.handles.base);   // 창 가운데 (바닥에서 55px)
        if (deco === 'litwindow') this.addLight({ x: fp.x, y: fp.y - 15, r: 40, kind: 'window' }, this.handles.base);
      }
      for (const l of map.lanterns || []) {
        const face = this.faceOf(l.x, l.y), p = this.wallFacePos(l.x, l.y, face, 52);
        // 자기 벽 바로 위: 벽 앞에 선 사람이 등불보다 앞에 온다. 옆 칸 가구와의 순서는 sortLanterns
        const img = this.add.image(p.x, p.y, 'lantern_' + face).setOrigin(...BB.TexOrigin['lantern_' + face]).setDepth(BB.Iso.depth(l.x + 0.5, l.y + 0.5) + 0.1);
        (this.lanternImgs = this.lanternImgs || []).push({ img, base: img.depth, x: face === 'L' ? l.x - 1 : l.x + 1, y: face === 'L' ? l.y + 1 : l.y - 1 });
        this.addLight({ x: p.x + (face === 'L' ? -10 : 10), y: p.y + 16, r: 56, kind: 'lantern' }, this.handles.base);
      }
    }
    // 벽등 바로 옆(화면 뒤쪽) 칸에 가구(+5)가 붙어 있으면 등불이 그 가구보다 앞. 비어 있으면 그 칸을 지나는 사람이 앞
    sortLanterns() { for (const l of this.lanternImgs) l.img.setDepth(l.base + (this.grid.get(l.x, l.y) ? 5 : 0)); }
    wallFacePos(x, y, face, up) {
      const p = face === 'L' ? BB.Iso.toScreen(x + 0.5, y + 1) : BB.Iso.toScreen(x + 1, y + 0.5);
      return { x: Math.round(p.x), y: Math.round(p.y - up) };
    }
    addImg(key, u, v, depth) {
      const p = BB.Iso.toScreen(u, v), o = BB.TexOrigin[key] || [0.5, 0.5];
      return this.add.image(Math.round(p.x), Math.round(p.y), key).setOrigin(o[0], o[1]).setDepth(depth);
    }

    // 오브젝트 하나 배치 (이미지 · 충돌 · 조명 · 불꽃 · 상호작용)
    addObject(o, list) {
      const def = BB.ObjDefs[o.type]; if (!def) return null;
      const w = def.w || 1, h = def.h || 1, cu = o.x + w / 2, cv = o.y + h / 2;
      const hd = { imgs: [], lights: [], inter: [], cells: [], tkeys: [] };
      const tex = o.type === 'sign' ? (S.data.open ? 'sign_open' : 'sign_closed') : def.bySeat ? def.tex + '_' + o.seat : def.tex;
      const img = this.addImg(tex, cu, cv, BB.Iso.depth(cu, cv) + (def.under ? 0.3 : 5));   // 의자: 앉은 사람(+0.6)보다 아래
      hd.imgs.push(img);
      // 등받이가 앞쪽인 의자(l·u): 등받이만 앉은 사람(+0.6) 위에 한 번 더 그려 등을 가린다
      if (def.bySeat && this.textures.exists(tex + '_back')) hd.imgs.push(this.addImg(tex + '_back', cu, cv, BB.Iso.depth(cu, cv) + 0.8));
      if (FADE_TEX.includes(tex)) this.fades.push(img);
      for (let y = o.y; y < o.y + h; y++) for (let x = o.x; x < o.x + w; x++) { this.grid.set(x, y, def.door ? 3 : o.seat ? 2 : 1); hd.cells.push([x, y]); }
      const c = BB.Iso.toScreen(cu, cv);
      for (const l of def.lights || []) {
        this.addLight({ x: Math.round(c.x + l.dx), y: Math.round(c.y + l.dy), r: l.r, kind: l.kind, id: l.on || null, on: !l.on, outdoorOnly: o.type === 'lamppost' }, null, hd);
        const fl = (sheet, dx, dy) => hd.imgs.push(this.add.sprite(Math.round(c.x + dx), Math.round(c.y + dy), sheet).setOrigin(0.5, 1).setDepth(img.depth + 0.05).play({ key: sheet, startFrame: Math.floor(Math.random() * 3) }));
        if (l.flame) fl('flame_c', l.flame[0], l.flame[1] + 1);
        for (const f of l.flames || []) fl('flame_c', f[0], f[1] + 1);
        if (l.fire) fl('flame_f', l.fire[0], l.fire[1]);
      }
      if (o.type === 'sign') this.signImg = img;
      if (o.type === 'buffet') this.buffetTiles.push({ x: o.x, y: o.y });
      if (def.door) this.kdoors.push({ x: o.x, y: o.y, img, t: 0, pre: def.frames || 'kdoor', cust: !!def.custDoor, wc: def.wc || null });
      if (def.custDoor) this.grid.custDoor[o.y * this.grid.w + o.x] = 1;
      if (def.table) for (const [x, y] of hd.cells) { const k = x + ',' + y; this.tableTop[k] = def.table; this.tableOf[k] = o.x + ',' + o.y; hd.tkeys.push(k); }   // 여러 칸 테이블: 모든 칸이 상판
      if (o.id && ['fridge', 'sink', 'stove', 'oven'].includes(o.id)) this.kitchen.register(o.id, img, o);
      if (o.id === 'sink') {
        const dr = this.add.sprite(Math.round(c.x - 3), Math.round(c.y - 34), 'drip').setOrigin(0.5, 0).setDepth(img.depth + 0.05).play('drip').setVisible(false);
        this.kitchen.overlays.drip = dr; hd.imgs.push(dr);
      }
      let rec = null;
      if (o.seat) {   // 좌석 기록: 손님(직원석 제외) · 플레이어가 함께 쓴다
        const d = SEAT_DIR[o.seat];
        rec = { x: o.x, y: o.y, dir: o.seat, table: { x: o.x + d[0], y: o.y + d[1] }, lift: def.lift || 3, staff: !!o.staff, occupant: null };
        if (this.customers && !o.staff) this.customers.seats.push(rec);
      }
      const it = rec && this.map.playerSeats ? { label: () => (rec.occupant || this.player.seat ? null : rec.staff ? '휴게 의자|앉기' : '의자|앉기'), use: () => this.sitSeat(rec) } : this.interactionFor(o);
      if (it) { const e = { x: o.x, y: o.y, w, h, cx: cu, cy: cv, r: 1.2 + (Math.max(w, h) - 1) * 0.5, img, ...it }; this.interactables.push(e); hd.inter.push(e); }
      hd.seat = rec;
      (list || this.handles.base).push(hd);
      return hd;
    }
    addLight(l, list, hd) {
      l.ph = Math.random() * 10; if (l.on === undefined) l.on = true;
      const glowKey = (l.kind === 'cold' ? 'coldglow' : 'glow') + l.r;
      l.glow = this.add.image(l.x, l.y, glowKey).setBlendMode(Phaser.BlendModes.ADD).setDepth(19000);
      this.lights.push(l);
      if (hd) hd.lights.push(l); else if (list) list.push({ imgs: [], lights: [l], inter: [], cells: [] });
    }
    setLight(id, on) { for (const l of this.lights) if (l.id === id) l.on = on; }
    removeHandle(hd) {
      hd.imgs.forEach((i) => { this.fades = this.fades.filter((f) => f !== i); i.destroy(); });
      hd.lights.forEach((l) => { l.glow.destroy(); this.lights = this.lights.filter((x) => x !== l); });
      this.interactables = this.interactables.filter((e) => !hd.inter.includes(e));
      hd.cells.forEach(([x, y]) => this.grid.set(x, y, 0));
      (hd.tkeys || []).forEach((k) => { delete this.tableTop[k]; delete this.tableOf[k]; });
      if (hd.seat && this.customers) this.customers.seats = this.customers.seats.filter((r) => r !== hd.seat);
    }
    // 업그레이드로 해금된 오브젝트(테이블 등)
    syncReq() {
      this.map.objects.forEach((o, i) => {
        if (!o.req || this.reqAdded.has(i) || S.data.upgrades[o.req[0]] < o.req[1]) return;
        this.reqAdded.add(i); this.addObject(o, this.handles.base);
      });
    }
    buildDecor() {
      this.handles.decor.forEach((hd) => this.removeHandle(hd)); this.handles.decor = [];
      const list = S.data.decor[this.mapId] || [], keep = [];
      for (const d of list) {
        // 놓을 수 없는 칸(맵이 바뀌었거나 업그레이드 가구와 겹침)의 장식은 보관함으로 돌린다
        const base = BB.decorBase(d.type), def = BB.ObjDefs[d.type], cells = [];
        if (def) for (let y = d.y; y < d.y + (def.h || 1); y++) for (let x = d.x; x < d.x + (def.w || 1); x++) cells.push(this.grid.get(x, y));
        if (!BB.Decor[base] || !def || cells.some((c) => c !== 0)) { if (BB.Decor[base]) S.data.decorStock[base] = (S.data.decorStock[base] || 0) + 1; continue; }
        keep.push(d);
        this.addObject({ type: d.type, x: d.x, y: d.y, seat: d.seat, decor: true }, this.handles.decor);
      }
      if (keep.length < list.length) { S.data.decor[this.mapId] = keep; BB.Bus.emit('toast', `놓을 자리가 없는 장식 ${list.length - keep.length}개를 보관함으로 옮겼습니다.`); }
      this.sortLanterns();
    }

    // ── 상호작용 정의 ──
    interactionFor(o) {
      const K = this.kitchen, M = this.manage, inR = !!this.map.restaurant;
      const t = (label, use) => ({ label: typeof label === 'function' ? label : () => label, use });
      const st = (sid) => { const ph = K.phase(sid); return ph.p === 'idle' ? '빔' : ph.p === 'cooking' ? `${ph.left}초` : ph.p === 'burnt' ? '탐!' : '완성'; };
      switch (o.type) {
        case 'fridge': return inR && t('냉장고|열기', () => K.storageMenu('fridge'));
        case 'shelf': return inR && t('식재료 선반|열기', () => K.storageMenu('shelf'));
        case 'toolrack': return inR && t('조리 도구 보관대|열기', () => K.rackMenu());
        case 'sink': return inR && t(() => `싱크대 (접시 ${S.data.kitchen.plates})|설거지`, () => K.sinkUse());
        case 'worktable': return inR && t('작업용 조리대|장식하기', () => K.workMenu());
        case 'cutting': return inR && t('도마|재료 손질', () => K.prepMenu());
        case 'stove': return inR && t(() => `가스레인지 (냄비 ${st('stove_pot')} · 팬 ${st('stove_pan')})|조리하기`, () => K.stationMenu(['stove_pot', 'stove_pan'], '가스레인지'));
        case 'oven': return inR && t(() => `오븐 (${K.phaseText('oven')})|조리하기`, () => K.stationMenu(['oven'], '오븐'));
        case 'trash': return inR && t('쓰레기통|버리기', () => K.trashMenu());
        case 'buffet': return inR && t(() => `뷔페 진열대 (${S.data.kitchen.buffet.length}/${K.buffetMax()})|진열하기`, () => K.buffetMenu());
        case 'register': return t('계산대|장부·관리', () => M.registerMenu());
        case 'sign': return t(() => (S.data.open ? '영업 표지판|영업 종료' : `영업 표지판 (${BB.Time.hoursLabel('restaurant')})|영업 시작`), () => this.toggleOpen());
        case 'table': case 'rtable': case 'ltable': case 'sqtable': case 'duotable': case 'duotable_v': case 'longtable': case 'longtable_v': case 'bigtable':
        case 'counter': case 'counterh': case 'counter_c': {
          const d = BB.ObjDefs[o.type], keys = [];
          for (let y = o.y; y < o.y + (d.h || 1); y++) for (let x = o.x; x < o.x + (d.w || 1); x++) keys.push(x + ',' + y);
          const dirty = () => keys.find((k) => K.tableHasPlate(k));
          return inR && { label: () => (dirty() ? '테이블|빈 접시 치우기' : null), use: () => { const k = dirty(); if (k) K.collectPlate(k); } };
        }
        case 'bed': return t('침대|잠자기', () => M.bedMenu());
        case 'wardrobe': return t('옷장|갈아입기', () => M.wardrobeMenu());
        case 'desk': return t('책상|장부·꾸미기', () => M.deskMenu());
        case 'chest': return t('보관 상자|열기', () => M.chestMenu());
        case 'armchair': return t('안락의자|앉기', () => this.sitDown(o));
        case 'wcsink': case 'wcsinkm': return t('세면대|손 씻기', () => this.washHands(o));
        case 'stall': return t(() => (BB.Time.isOpenHours('market') ? '시장 노점|재료 사기' : `시장 노점 (영업 ${BB.Time.hoursLabel('market')})|살펴보기`), () => M.marketMenu());
        case 'well': return t('우물|물 마시기', () => BB.Bus.emit('toast', '차가운 물을 한 모금 마셨습니다. (피로 -2)') || S.addFatigue(-2));
      }
      return null;
    }
    sitDown(o) {
      const exit = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([dx, dy]) => ({ x: o.x + dx, y: o.y + dy })).find((p) => this.grid.get(p.x, p.y) === 0);
      if (!exit) return;
      this.player.sitOn({ x: o.x, y: o.y, dir: 'down', lift: 5, exit });
      BB.Bus.emit('toast', '의자에 앉아 잠시 쉽니다. (움직이면 일어남)');
    }
    // 화장실 세면대: 짧은 동작 + 피로 조금 회복 (자주 씻어도 효과는 1분에 한 번)
    washHands(o) {
      const p = this.player; p.faceTo(o.x + 0.5, o.y + 0.5); p.act('interact', 0.8);
      BB.Bus.emit('sfx', 'wash');
      const now = this.time.now, ok = !this.washT || now - this.washT > 60000;
      if (ok) { this.washT = now; S.addFatigue(-2); }
      BB.Bus.emit('toast', ok ? '찬물에 손을 씻으니 개운합니다. (피로 -2)' : '손을 씻었습니다.');
    }
    // 식당 의자에 앉기 (손님에게는 그동안 배정하지 않는다)
    sitSeat(rec) {
      if (rec.occupant) return;
      const t = rec.table, opts = [[rec.x * 2 - t.x, rec.y * 2 - t.y], [rec.x + 1, rec.y], [rec.x - 1, rec.y], [rec.x, rec.y + 1], [rec.x, rec.y - 1]];
      const e = opts.find(([x, y]) => this.grid.get(x, y) === 0);
      if (!e) return BB.Bus.emit('toast', '일어날 자리가 없어 앉을 수 없습니다.');
      rec.occupant = 'player';
      this.player.sitOn({ x: rec.x, y: rec.y, dir: FACE[rec.dir], lift: rec.lift, exit: { x: e[0], y: e[1] }, rec });
      BB.Bus.emit('toast', rec.staff ? '휴게 의자에 앉았습니다. E: 식사하기 · 움직이면 일어남' : '의자에 앉았습니다. E: 식사하기 · 움직이면 일어남');
    }
    seatMenu() {
      const K = this.kitchen, items = [], iname = (id) => BB.Items[id].name;
      if (this.meal) return BB.Bus.emit('toast', '식사 중입니다…');
      S.data.inventory.forEach((it, i) => { if (BB.Items[it.id].kind === 'dish') items.push({ icon: it.id, label: `${iname(it.id)} 먹기`, sub: `가방 · ${BB.QualityName[it.q]}`, onPick: () => { const x = S.data.inventory[i]; if (x && x.id === it.id) { S.removeAt(i); this.startMeal(x); } } }); });
      if (this.map.restaurant) S.data.kitchen.buffet.forEach((it) => items.push({ icon: it.id, label: `${iname(it.id)} 먹기`, sub: `뷔페 진열대 · ${BB.QualityName[it.q]}`, onPick: () => { const x = K.takeFromBuffet(it.id); if (x) this.startMeal(x); } }));
      items.push({ label: '일어나기', sub: '자리에서 일어납니다', onPick: () => this.player.seat && this.player.standUp() });
      BB.UI.modal({ title: '식사하기', desc: items.length > 1 ? '가방이나 뷔페 진열대의 요리를 먹으면 그냥 쉬는 것보다 피로가 더 많이 풀립니다.' : '먹을 요리가 없습니다. 가방이나 뷔페 진열대에 요리가 있어야 합니다.', items });
    }
    startMeal(it) {
      const seat = this.player.seat; if (!seat) return;
      const q = it.q || 0;
      this.meal = { seat, left: 5, rate: (10 + q * 2) / 5, key: seat.rec ? seat.rec.table.x + ',' + seat.rec.table.y : null, name: BB.Items[it.id].name };
      BB.Bus.emit('sfx', 'pickup');
      BB.Bus.emit('toast', `${this.meal.name}을(를) 먹습니다…`);
    }
    endMeal(early) {
      const m = this.meal; if (!m) return; this.meal = null;
      if (m.key && this.tableTop[m.key] !== undefined) { S.data.kitchen.dirty.push(m.key); this.kitchen.refreshVisuals(); }
      BB.Bus.emit('toast', early ? '식사를 마치지 못하고 일어났습니다.' : `${m.name}을(를) 다 먹었습니다. 피로가 풀립니다.`);
    }
    toggleOpen() {
      if (!S.data.open && !BB.Time.isOpenHours('restaurant')) return BB.Bus.emit('toast', `지금은 영업시간이 아닙니다. (${BB.Time.hoursLabel('restaurant')})`);
      S.data.open = !S.data.open;
      if (S.data.open) { S.data.stats.opened = (S.data.stats.opened || 0) + 1; BB.Bus.emit('stats'); }
      if (S.data.open && this.customers) this.customers.timer = 2;
      if (S.data.open) this.setLights(true);   // 영업을 시작하면 불도 켠다 (끝난 뒤에는 정리할 수 있게 그대로)
      this.player.act('interact', 0.35);
      BB.Bus.emit('toast', S.data.open ? '영업을 시작했습니다. 손님이 찾아옵니다.' : '영업을 종료했습니다. 새 손님을 받지 않습니다.');
      BB.Bus.emit('open');
      if (!S.data.open) S.autosave('영업 종료');
    }

    // ── 식당 전등 ── 켜면 방 전체의 어둠이 옅어진다 (광원을 따로 두지 않는다)
    lightsOn() { return !!this.map.restaurant && !!S.data.lights; }
    setLights(on) {
      if (!!S.data.lights === on) return;
      S.data.lights = on;
      if (this.switchImg) this.switchImg.setTexture('lightswitch' + (on ? 1 : 0));
      BB.Bus.emit('sfx', 'switch');
      BB.Bus.emit('toast', on ? '식당 불을 켰습니다.' : '식당 불을 껐습니다.');
    }

    // ── 맵 이동 ──
    // 문 칸으로 걸어 들어갔을 때 (플레이어 이동에서 호출)
    walkIntoDoor(x, y) {
      if (this.busy || this.player.locked) return false;
      const d = (this.map.doors || []).find((o) => o.x === x && o.y === y);
      if (!d) return false;
      const c = BB.MapLinks.check(d);
      if (!c.ok) {                                     // 잠김·영업시간 밖: 안내만 (같은 문은 2초에 한 번)
        const now = this.time.now;
        if (this.doorMsg !== d.id || now - (this.doorMsgT || 0) > 2000) { this.doorMsg = d.id; this.doorMsgT = now; BB.Bus.emit('toast', c.msg); }
        return false;
      }
      this.travel(d); return true;
    }
    // 출입구 → 짝 출입구 바로 앞 빈 칸으로 이동 (문을 등지고 맵 안쪽을 본다)
    travel(d) {
      const c = BB.MapLinks.check(d);
      if (!c.ok) return BB.Bus.emit('toast', c.msg);
      const a = BB.MapLinks.arrival(d.to, d.toDoor);
      if (!a) return BB.Bus.emit('toast', `${d.label} — 연결된 출입구를 찾지 못했습니다.`);
      if (this.customers && this.customers.active().length) BB.Bus.emit('toast', '가게를 비운 사이 손님들이 돌아갔습니다.');
      this.go(d.to, a.x, a.y, a.dir, d.toDoor);
    }
    nearestFree(x0, y0) {
      const g = this.grid, seen = new Set([x0 + ',' + y0]), q = [[x0, y0]];
      while (q.length) {
        const [x, y] = q.shift();
        if (!g.collides(x + 0.5, y + 0.5, 0.24)) return { x, y };
        if (seen.size > 400) return null;
        for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (a >= 0 && b >= 0 && a < g.w && b < g.h && !seen.has(a + ',' + b)) { seen.add(a + ',' + b); q.push([a, b]); }
      }
      return null;
    }
    go(map, x, y, dir, viaDoor) {
      if (this.busy) return; this.busy = true;
      this.kitchen.cancelPrep(); this.placer.cancel(); this.player.route = null;
      BB.Bus.emit('sfx', 'door');
      this.cameras.main.fade(300, 0, 0, 0, true);
      this.time.delayedCall(320, () => {
        S.data.lastPos[this.mapId] = { x: +this.player.u.toFixed(2), y: +this.player.v.toFixed(2) };
        S.data.player = { ...S.data.player, map, x, y, dir, door: viaDoor || null };
        this.scene.restart();
      });
    }
    onCollapse(cb) {
      this.busy = true;
      this.cameras.main.fade(900, 0, 0, 0, true);
      this.time.delayedCall(920, () => {
        cb();
        S.data.player = { ...S.data.player, map: 'home', x: 2.5, y: 2.5, dir: 'down' };
        this.scene.restart();
      });
    }
    rebuildPlayerLook() {
      BB.buildHero(this, 'player', S.data.player.outfit || 0);
      const p = this.player; p.spr.anims.stop(); p.spr.setTexture('player', BB.frameOf('idle', p.dir)); p.play('idle');
    }

    // ── 조명: 어둠 위에서 광원 모양을 지우고(느린 밝기 흔들림), 따뜻한 빛을 더한다 ──
    buildLighting() {
      this.dark = this.add.renderTexture(0, 0, BB.VIEW_W, BB.VIEW_H).setOrigin(0).setScrollFactor(0).setDepth(20000);
      // 화면 크기(줌)가 바뀌면 어둠 레이어를 맞추고, 카메라를 바로 주인공에 다시 맞춘다 → 주인공 기준으로 멀어지고 가까워짐
      const off = BB.Bus.on('viewresize', (v) => {
        if (this.dark && this.dark.scene) this.dark.resize(v.w, v.h);
        const cam = this.cameras.main, p = this.player && this.player.spr;
        if (p && cam) { cam.setSize(v.w, v.h); cam.centerOn(p.x, p.y - 20); }
      });
      this.events.once('shutdown', off);
      this.masks = {};
      for (const r of [28, 40, 56, 80]) this.masks[r] = this.make.image({ key: 'lightmask' + r, add: false }).setOrigin(0.5);
      this.motes = [];
      const warm = this.lights.filter((l) => l.kind !== 'cold');
      for (let i = 0; i < Math.min(14, warm.length * 2); i++) {
        const l = warm[i % warm.length];
        const m = this.add.image(0, 0, 'px1').setTint(0xffe08a).setDepth(19500).setAlpha(0);
        m.base = { x: l.x, y: l.y }; m.ph = Math.random() * 6; this.motes.push(m);
      }
    }
    // ── 날씨 효과: 야외는 빗줄기·눈발·안개, 폭우는 번개(실내에선 창 너머로 약하게). 정수 픽셀 조각만 쓴다 ──
    buildWeather() {
      const P = BB.px;
      if (!this.textures.exists('wx_rain')) {
        const r = P.make(2, 7); for (let i = 0; i < 7; i++) P.set(r, i < 4 ? 1 : 0, i, i < 2 ? '#5f7f9a' : '#9fc0d8'); P.commit(r); P.register(this, 'wx_rain', r, 'fx');
        const s = P.make(2, 2); P.set(s, 0, 0, '#e8ecf2'); P.set(s, 1, 0, '#c8d0dc'); P.set(s, 0, 1, '#c8d0dc'); P.commit(s); P.register(this, 'wx_snow', s, 'fx');
      }
      this.wx = { drops: [], fog: this.add.rectangle(0, 0, 4, 4, 0x9aa4b0, 0).setOrigin(0).setScrollFactor(0).setDepth(20001),
        flash: this.add.rectangle(0, 0, 4, 4, 0xe8eeff, 0).setOrigin(0).setScrollFactor(0).setDepth(20003), boltT: 8 + Math.random() * 10 };
      for (let i = 0; i < 90; i++) this.wx.drops.push(this.add.image(-10, -10, 'wx_rain').setScrollFactor(0).setDepth(20002).setOrigin(0.5, 1).setVisible(false));
    }
    updateWeather(dt) {
      const wx = this.wx; if (!wx) return;
      const t = BB.Weather.now(), out = !!this.map.outdoor, cam = this.cameras.main, W = cam.width, H = cam.height;
      const n = !out ? 0 : t === 'storm' ? 90 : t === 'rain' ? 55 : t === 'snow' ? 60 : 0, snow = t === 'snow', calm = S.settings.reduceFx;
      wx.drops.forEach((d, i) => {
        if (i >= n) { d.setVisible(false); return; }
        if (!d.visible || d.texture.key !== (snow ? 'wx_snow' : 'wx_rain')) { d.setTexture(snow ? 'wx_snow' : 'wx_rain').setVisible(true).setAlpha(snow ? 0.85 : 0.6); d.x = Math.random() * W; d.y = Math.random() * H; d.ph = Math.random() * 6; }
        const vy = snow ? 22 : t === 'storm' ? 300 : 220, vx = snow ? Math.sin((d.ph += dt) * 1.3) * 10 : -40;
        d.x += vx * dt; d.y += vy * dt * (calm ? 0.6 : 1);
        if (d.y > H + 8) { d.y = -8; d.x = Math.random() * (W + 40); }
        if (d.x < -8) d.x += W + 16; if (d.x > W + 8) d.x -= W + 16;
        d.setPosition(Math.round(d.x), Math.round(d.y));
      });
      wx.fog.setSize(W, H).setAlpha(out && t === 'fog' ? 0.22 : out && (t === 'rain' || t === 'storm') ? 0.06 : 0);
      // 번개: 폭우일 때 8~20초마다. 번쩍임 뒤 1~2초 있다가 천둥
      wx.flash.setSize(W, H);
      if (t === 'storm' && (wx.boltT -= dt) <= 0) {
        wx.boltT = 8 + Math.random() * 12;
        const peak = (out ? 0.55 : 0.12) * (calm ? 0.4 : 1);
        this.tweens.add({ targets: wx.flash, alpha: { from: peak, to: 0 }, duration: 260, ease: 'Quad.easeOut' });
        this.time.delayedCall(900 + Math.random() * 1100, () => BB.Audio && BB.Audio.thunder && BB.Audio.thunder(!out));
      }
    }
    darkness() {
      const od = BB.Time.outdoorDark();
      const wd = BB.Weather.def().dark * (1 - od);   // 궂은 날 낮은 더 어둡다 (밤에는 차이 없음)
      let base = this.map.outdoor ? od * 0.85 + wd : 0.36 + od * 0.24 + wd * 0.4;
      base += (0.08 + od * 0.06 - base) * this.lightK;   // 전등을 켠 만큼 옅어진다
      return Math.min(0.94, base * S.settings.dark);
    }
    flicker(l, t) {
      const p = l.ph;
      switch (l.kind) {
        case 'candle': return 0.9 + Math.sin(t * 1.3 + p) * 0.05 + Math.sin(t * 2.7 + p * 1.7) * 0.03;
        case 'lantern': return 0.94 + Math.sin(t * 0.7 + p) * 0.04;
        case 'fire': return 0.86 + Math.sin(t * 1.8 + p) * 0.07 + Math.sin(t * 3.9 + p) * 0.04;
        default: return 1;
      }
    }
    drawLighting(time) {
      const goal = this.lightsOn() ? 1 : 0, ld = Math.min(0.05, Math.max(0, time - this.lightAt) / 1000) / 0.3; this.lightAt = time;   // 전등은 0.3초에 걸쳐 켜지고 꺼진다
      this.lightK += Math.max(-ld, Math.min(ld, goal - this.lightK));
      const cam = this.cameras.main, t = time / 1000, a = this.darkness();
      const night = !this.map.outdoor || BB.Time.outdoorDark() > 0.35;
      const mix = (n, w) => Math.round(n + (w - n) * this.lightK);   // 어둠의 색: 밤 남색 → 전등을 켜면 따뜻한 갈색
      this.dark.clear().fill(mix(0x08, 0xa0) * 65536 + mix(0x0b, 0x58) * 256 + mix(0x1a, 0x10), a);
      for (const l of this.lights) {
        const on = l.on && (!l.outdoorOnly || night) && (l.kind !== 'cold' || BB.Time.outdoorDark() > 0.3);
        if (!on) { l.glow.setVisible(false); continue; }
        const k = this.flicker(l, t), m = this.masks[l.r];
        m.setPosition(Math.round(l.x - cam.scrollX), Math.round(l.y - cam.scrollY)).setAlpha(k * Math.min(1, a * 1.6));
        this.dark.erase(m);
        l.glow.setVisible(true).setAlpha(k * (0.4 + a * 0.6));
      }
      for (const m of this.motes) {
        m.ph += 0.0025;
        m.setPosition(m.base.x + Math.sin(m.ph * 2) * 20, m.base.y - ((m.ph * 18) % 40) + 12).setAlpha(Math.max(0, 0.18 + Math.sin(m.ph * 5) * 0.14) * a);
      }
    }
    puff(x, y, dark) {
      // 크기는 정수배(1→3)로만 바뀐다: 중간 배율에서 픽셀이 뭉개지지 않게
      const p = this.add.image(Math.round(x), Math.round(y), 'px').setTint(dark ? 0x2a2c35 : 0x767a84).setDepth(9050).setAlpha(0.7);
      this.tweens.addCounter({ from: 0, to: 1, duration: 1400, onUpdate: (tw) => { const k = tw.getValue(); p.y = Math.round(y - 20 * k); p.alpha = 0.7 * (1 - k); p.setScale(1 + Math.floor(k * 2.99)); }, onComplete: () => p.destroy() });
    }

    // ── 상호작용 ──
    nearest() {
      const p = this.player;
      if (p.seat && p.seat.rec && this.map.playerSeats) return this.seatTarget || (this.seatTarget = { label: () => (this.meal ? `식사 중 (${Math.ceil(this.meal.left)}초)|` : '의자|식사·일어나기'), use: () => this.seatMenu(), get cx() { return p.u; }, get cy() { return p.v; }, r: 9 });
      let best = null, bd = 1e9;
      const consider = (cx, cy, r, obj) => { const d = Math.hypot(p.u - cx, p.v - cy); if (d > r) return; const e = d - (obj.door ? 0.15 : 0); if (e < bd) { bd = e; best = obj; } };   // 거리가 같으면 문이 우선
      for (const it of this.interactables) if (it.label()) consider(it.cx, it.cy, it.r, it);
      if (this.customers) for (const c of this.customers.waiting()) consider(c.w.u, c.w.v, 1.45, { cust: c, label: () => c.label(), use: () => c.serve(), cx: c.w.u, cy: c.w.v });
      return best;
    }
    onAction(target) {
      if (this.placer.active) return this.placer.confirm();
      if (this.kitchen.prep) return this.kitchen.chop();
      if (this.busy || BB.UI.blocking() || BB.UI.justClosed() || this.player.action) return;
      const t = target || this.nearest();
      if (!t || !t.label()) return;
      if (!this.player.seat) { this.player.faceTo(t.cx, t.cy); this.player.play('idle'); }
      t.use();
    }
    // ── 마우스 ──
    pointerWorld(p) { return p.positionToCamera(this.cameras.main); }
    // 가리킨 대상: 그림 영역(높은 가구도 윗부분까지) → 바닥 칸 순서로 찾는다
    targetAt(wx, wy) {
      const cands = [];
      if (this.customers) for (const c of this.customers.waiting()) cands.push({ cust: c, spr: c.w.spr, label: () => c.label(), use: () => c.serve(), cx: c.w.u, cy: c.w.v, r: 1.45 });
      for (const it of this.interactables) if (it.label()) cands.push(it);
      let best = null, bd = -1e9;
      for (const it of cands) {
        const im = it.spr || it.img;
        if (!im || !im.visible) continue;
        const b = im.getBounds();
        if (it.pad && wx >= b.x - it.pad && wx <= b.right + it.pad && wy >= b.y - it.pad && wy <= b.bottom + it.pad) { if (im.depth > bd) { bd = im.depth; best = it; } continue; }   // 작은 그림은 둘레까지 누를 수 있게
        if (wx < b.x || wx > b.right || wy < b.y || wy > b.bottom) continue;
        const lx = Math.floor((wx - b.x) / Math.abs(im.scaleX || 1)), ly = Math.floor((wy - b.y) / Math.abs(im.scaleY || 1));
        if (this.textures.getPixelAlpha(lx, ly, im.texture.key, im.frame.name) === 0) continue;
        if (im.depth > bd) { bd = im.depth; best = it; }
      }
      if (best) return best;
      const r = BB.Iso.toTile(wx, wy), tx = Math.floor(r.u), ty = Math.floor(r.v);
      for (const it of cands) {
        const w = it.w || 1, h = it.h || 1;
        if (it.x !== undefined && tx >= it.x && tx < it.x + w && ty >= it.y && ty < it.y + h) return it;
        if (it.door && Math.hypot(r.u - it.cx, r.v - it.cy) < 1.1) return it;
      }
      return null;
    }
    onPointer(p) {
      if (this.placer.active) { this.placer.mouse = true; if (p.rightButtonDown()) this.placer.cancel(); else { this.placer.update(); this.placer.confirm(); } return; }
      if (this.kitchen.prep) return this.kitchen.chop();
      if (p.rightButtonDown() || this.busy || BB.UI.blocking() || BB.UI.justClosed() || this.player.action) return;
      const w = this.pointerWorld(p), t = this.targetAt(w.x, w.y), pl = this.player;
      if (t) {
        if (Math.hypot(pl.u - t.cx, pl.v - t.cy) <= t.r) { pl.route = null; return this.onAction(t); }
        const path = this.pathNear(t);
        if (!path) return BB.Bus.emit('toast', '그곳까지 갈 길이 없습니다.');
        pl.setRoute(path, () => { if (Math.hypot(pl.u - t.cx, pl.v - t.cy) <= t.r + 0.35) this.onAction(t); });
        return;
      }
      const r = BB.Iso.toTile(w.x, w.y), tx = Math.floor(r.u), ty = Math.floor(r.v);
      if (this.grid.get(tx, ty) !== 0) return;
      const path = this.grid.path(Math.floor(pl.u), Math.floor(pl.v), tx, ty);
      if (path) pl.setRoute(path.length ? path : [{ x: tx, y: ty }], null);
    }
    // 대상 옆의 빈 칸 중 가장 가까운 길
    pathNear(t) {
      const g = this.grid, pl = this.player, sx = Math.floor(pl.u), sy = Math.floor(pl.v);
      const x0 = Math.floor(t.x !== undefined ? t.x : t.cx), y0 = Math.floor(t.y !== undefined ? t.y : t.cy), w = t.w || 1, h = t.h || 1;
      let best = null;
      for (let y = y0 - 1; y <= y0 + h; y++) for (let x = x0 - 1; x <= x0 + w; x++) {
        if (g.get(x, y) !== 0 || Math.hypot(x + 0.5 - t.cx, y + 0.5 - t.cy) > t.r + 0.3) continue;
        const p = x === sx && y === sy ? [] : g.path(sx, sy, x, y);
        if (p && (!best || p.length < best.length)) best = p.length ? p : [{ x, y }];
      }
      return best;
    }
    updateHover() {
      const p = this.input.activePointer, cv = this.game.canvas;
      if (BB.UI.blocking() || this.placer.active || !p || p.x < 0) { this.hoverT = null; cv.style.cursor = ''; return; }
      const w = this.pointerWorld(p), t = this.targetAt(w.x, w.y);
      if (this.hoverT && this.hoverT !== t) { const im = this.hoverT.spr || this.hoverT.img; if (im && im.clearTint) im.clearTint(); }
      this.hoverT = t;
      cv.style.cursor = t ? 'pointer' : '';
      if (t) { const im = t.spr || t.img; if (im && im.setTint) im.setTint(0xfff0c8); }
    }
    surfaceAt(u, v) {
      const ch = (this.map.rows[Math.floor(v)] || '')[Math.floor(u)];
      return ch === 'g' ? 'grass' : ch === 'c' || ch === ',' || ch === 'K' ? 'stone' : 'wood';
    }
    // 배경음악 · 환경음: 장소 · 시간 · 영업 · 날씨에 맞춘다
    updateAudio() {
      const A = BB.Audio; if (!A) return;
      const d = S.data, ev = d.dailyEvent && d.dailyEvent.id, night = BB.Time.outdoorDark() > 0.5, wx = BB.Weather.now();
      const rain = wx === 'storm' ? 1 : wx === 'rain' ? 0.75 : 0, windy = wx === 'storm' || wx === 'snow' ? 0.35 : wx === 'cloudy' ? 0.1 : 0;
      const busy = this.customers ? Math.min(1, this.customers.active().length / 4) : 0;
      let music = this.mapId === 'home' ? 'home' : this.map.outdoor ? 'town' : 'restaurant';
      if (this.map.restaurant && d.open && (ev === 'rush' || ev === 'rare')) music = 'event';
      A.play(music);
      if (this.map.outdoor) A.setAmb({ rain, wind: Math.min(1, (night ? 0.6 : 0.35) + windy), night: wx === 'fog' ? 0.1 : night ? 1 : 0.2 });
      else A.setAmb({ rain: rain * 0.9, muffle: true, indoor: 1, fire: this.mapId === 'home' ? 1 : 0.3, busy });
    }

    // 주방 문: 플레이어(와 이후 직원)가 가까우면 열리고 멀어지면 닫힌다. 손님은 경로에서 제외
    updateDoor(dt) { for (const d of this.kdoors) this.updateOneDoor(d, dt); }
    updateOneDoor(d, dt) {
      const cx = d.x + 0.5, cy = d.y + 0.5, p = this.player, pd = Math.hypot(p.u - cx, p.v - cy);
      // 여자 화장실 문: 주인공은 들어갈 수 있을 때(또는 이미 안에 있을 때)만 열린다
      const pOk = !d.wc || this.inRestroom(d.wc) || BB.Restroom.playerMay(d.wc);
      if (!pOk && pd < 1.05) { const now = this.time.now; if (now - (this.wcMsgT || 0) > 3000) { this.wcMsgT = now; BB.Bus.emit('toast', BB.Restroom.whyBlocked()); } }
      let near = pOk && pd < 1.7;
      if (this.staffCrew && this.staffCrew.near(cx, cy)) near = true;
      if (d.cust && this.customers) near = near || this.customers.list.some((c) => !c.dead && Math.hypot(c.w.u - cx, c.w.v - cy) < 1.5);
      d.t = Math.max(0, Math.min(1, d.t + (near ? 1 : -1) * dt * 4));
      const f = d.t < 0.3 ? 0 : d.t < 0.75 ? 1 : 2;
      if (d.f !== f) { if (d.f === 0 && f === 1) BB.Bus.emit('sfx', 'door'); d.f = f; d.img.setTexture(d.pre + f); }
      this.grid.doorOpen[d.x + ',' + d.y] = d.t > 0.45;
    }
    // 주인공이 화장실 방 안에 있는지
    inRestroom(k) { const r = (this.map.restrooms || {})[k], p = this.player; return !!r && p.u >= r.x0 && p.u < r.x1 + 1 && p.v >= r.y0 && p.v < r.y1 + 1; }
    // 화장실 상태 표시: 더러운 바닥 · 고장 표지 · 홀 쪽 문 앞 '청소 중' 표지판 + 청소/수리 상호작용
    refreshRestrooms() {
      const rr = this.map.restrooms; if (!rr) return;
      (this.wcFx || []).forEach((o) => o.destroy()); this.wcFx = [];
      this.interactables = this.interactables.filter((e) => !e.wc);
      const R = BB.Restroom, img = (key, u, v, dy = 0, bias = 0.2) => { const p = BB.Iso.toScreen(u, v); const i = this.add.image(Math.round(p.x), Math.round(p.y + dy), key).setOrigin(0.5, 1).setDepth(BB.Iso.depth(u, v) + bias); this.wcFx.push(i); return i; };
      for (const k of ['m', 'w']) {
        const r = rr[k], st = R.status(k); if (!r) continue;
        if (st === 'ok') continue;
        img('wetsign', r.door.x - 0.62, r.door.y + 0.8, 0, 0.6);    // 홀 쪽 문 앞 '청소 중'
        if (st === 'dirty') {
          for (const m of r.mess) img('wcmess', m.x + 0.5, m.y + 0.5, 6, -1);
          const m = r.mess[0];
          this.interactables.push({ wc: k, x: m.x, y: m.y, cx: m.x + 0.5, cy: m.y + 0.5, r: 1.6, label: () => (R.status(k) === 'dirty' ? '더러운 바닥|청소하기' : null), use: () => this.fixRestroom(k, 'clean') });
        } else {
          const b = r.broken; img('wcmess', b.x + 0.5, b.y + 0.6, 6, -1); img('wcbroken', b.x + 0.3, b.y + 0.2, -30, 0.8);
          this.interactables.push({ wc: k, x: b.x, y: b.y - 1, cx: b.x + 0.5, cy: b.y - 0.5, r: 1.7, label: () => (R.status(k) === 'broken' ? '고장 난 변기 칸|수리하기' : null), use: () => this.fixRestroom(k, 'repair') });
        }
      }
    }
    fixRestroom(k, what) {
      const R = BB.Restroom, p = this.player;
      p.act('interact', 1.2); BB.Bus.emit('sfx', what === 'clean' ? 'wash' : 'chop'); S.addFatigue(1);
      if (what === 'clean') R.clean(k); else R.repair(k);
      BB.Bus.emit('toast', `${R.name(k)}을(를) ${what === 'clean' ? '깨끗이 청소했습니다' : '고쳤습니다'}. (피로 +1)`);
    }
    updateFades(dt) {
      const p = this.player, ps = BB.Iso.toScreen(p.u, p.v), pd = BB.Iso.depth(p.u, p.v);
      for (const img of this.fades) {
        const b = img.getBounds();
        const behind = pd < img.depth && ps.x > b.x - 4 && ps.x < b.right + 4 && ps.y - 20 > b.y && ps.y - 24 < b.bottom;
        const target = behind ? 0.35 : 1;
        img.alpha += (target - img.alpha) * Math.min(1, dt * 10);
      }
    }

    update(time, delta) {
      const dt = Math.min(0.05, delta / 1000);
      if (BB.UI.paused()) { this.drawLighting(time); return; }
      if ((this.audioT -= dt) <= 0) { this.audioT = 2; this.updateAudio(); }
      if (this.rebuildSoon) { this.rebuildSoon = false; this.syncReq(); this.buildDecor(); this.kitchen.refreshVisuals(); }
      if (!this.busy) BB.Time.update(dt);
      BB.Kitchen.tick(dt);
      if (this.player.seat) S.addFatigue(-dt * 0.06);
      if (this.meal) {
        if (this.player.seat !== this.meal.seat) this.endMeal(true);
        else { S.addFatigue(-dt * this.meal.rate); if ((this.meal.left -= dt) <= 0) this.endMeal(false); }
      }
      const p = this.player;
      p.locked = this.busy || BB.UI.blocking() || this.placer.active && false;
      if (this.kitchen.prep) p.sync(); else p.update(dt);
      this.updateDoor(dt);
      this.kitchen.update(dt);
      if (this.customers) this.customers.update(dt);
      this.residents.update(dt);
      this.staffCrew.update(dt);
      if (!this.busy) BB.StaffSys.tick(dt, !!this.map.restaurant);
      if (this.vendor) { const open = BB.Time.isOpenHours('market'); this.vendor.spr.setVisible(open); this.vendor.shadow.setVisible(open); this.vendor.step(dt); }
      this.placer.update();
      this.updateFades(dt);
      this.drawLighting(time);
      this.updateWeather(dt);
      this.updateHover();
      const t = p.locked || this.placer.active ? null : this.hoverT || this.nearest();
      if (t) {
        const c = BB.Iso.toScreen(t.cx, t.cy), im = t.spr || t.img, top = im ? Math.min(im.getBounds().y + 2, c.y - 30) : c.y - 52;
        const near = Math.hypot(p.u - t.cx, p.v - t.cy) <= t.r;
        BB.UI.prompt(S.settings.prompts ? t.label() : '', c.x, top - 8, near);
        this.marker.setVisible(true).setPosition(Math.round(c.x), Math.round(top - 1 + (S.settings.reduceFx ? 0 : Math.sin(time / 180) * 1.5)));
      } else { BB.UI.prompt(null); this.marker.setVisible(false); }
      if ((this.hudT -= dt) <= 0) { this.hudT = 0.25; BB.UI.hud(); BB.UI.tick(); }
      // 현재 위치 기록 + 주기 자동 저장
      if (this.busy) return;
      const ps = S.data.player; ps.x = +p.u.toFixed(2); ps.y = +p.v.toFixed(2); ps.dir = p.dir; ps.map = this.mapId;
      const iv = S.settings.autosave;
      if (iv > 0 && (this.autoT += dt) >= iv) { this.autoT = 0; S.autosave('주기'); }
    }
  };
})();

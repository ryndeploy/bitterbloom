// 플레이어 · 직원 스프라이트 (48×72 프레임, 캐릭터 키 64px) — 원화 기반 도트 시트
// 시트 구성: 행 = BB.DIRS(down·left·right·up), 열 = BB.ANIMS 순서 (BB.frameOf 와 같은 번호 체계)
// 원본 PNG: assets/sprites/{player,staff,npc}/ , 초상화: assets/portraits/ → tools/sprite/embed.py 로 sprite_sheets.js 생성
(function () {
  const FW = 48, FH = 72, FOOT = 67;          // 발바닥 y (원점)
  BB.CharFrame = BB.CharFrame || {};
  BB.HERO_FW = FW; BB.HERO_FH = FH;

  // 앞치마 색 (시트 hero0·hero1·hero2)
  const APRONS = [{ name: '카키 앞치마' }, { name: '남색 앞치마' }, { name: '검붉은 앞치마' }];
  BB.HeroOutfits = APRONS;

  // 부트 preload 에서 원본 시트를 불러 둔다
  BB.preloadSheets = function (scene) {
    for (const [k, uri] of Object.entries(BB.SPRITE_SHEETS || {})) scene.load.image('sheet_' + k, uri);
    for (const [k, uri] of Object.entries(BB.PORTRAITS || {})) scene.load.image('portrait_' + k, uri);   // 80×80 초상화
  };

  // 뒤 대각선(upleft·upright) 애니메이션
  // 대각선 원화가 있으면: 서기·걷기·달리기 = 대각선 원화 (걷기·달리기는 [위,위,기본,기본]×2 로 1px 흔듦 — 2·6번이 두 발 모은 기본 자세)
  //                      그 밖의 동작(요리·들기·앉기 등) = 뒷모습(up) 프레임
  // 원화가 없으면: 모든 동작을 지금까지처럼 앞 대각선(left·right) 프레임으로 (앉기만 뒷모습 — 앞쪽 등받이가 앞모습을 가리지 않게)
  // 뒤 대각선 걷기 원화(_bdwalk: 뒤 왼쪽 8칸, 다리가 움직임)가 있으면 걷기·달리기·들고 걷기는 그 8칸 (뒤 오른쪽은 좌우 반전)
  // 뒤 대각선 앉기 원화(_bdsit: 뒤 왼쪽 한 칸)가 있으면 앉기도 그 그림 (뒤 오른쪽은 좌우 반전)
  const BOB = [1, 1, 0, 0, 1, 1, 0, 0];
  function addDiagAnims(scene, key, has, order, walk, sit) {
    for (const [dir, side, fb] of [['upleft', 'L', 'left'], ['upright', 'R', 'right']]) {
      for (const a of order) {
        const k = `${key}_${a}_${dir}`; if (scene.anims.exists(k)) scene.anims.remove(k);
        const base = scene.anims.get(`${key}_${a}_${has || a === 'sit' ? 'up' : fb}`); if (!base) continue;
        let frames = base.frames.map(f => ({ key, frame: f.frame.name })), frameRate = base.frameRate;
        if (has && a === 'idle') { frames = [{ key, frame: 'bd' + side + '0' }]; frameRate = 1; }
        else if (sit && a === 'sit') { frames = [{ key, frame: 'bs' + side }]; frameRate = 1; }
        else if (has && walk && (a === 'walk' || a === 'run' || a === 'carrywalk')) { frames = Array.from({ length: 8 }, (_, i) => ({ key, frame: 'bw' + side + i })); frameRate = base.frameRate * 8 / base.frames.length; }
        else if (has && (a === 'walk' || a === 'run')) { frames = BOB.map(b => ({ key, frame: 'bd' + side + b })); frameRate = base.frameRate * BOB.length / base.frames.length; }
        scene.anims.create({ key: k, frames, frameRate, repeat: base.repeat });
      }
    }
  }

  // 원본 시트 → 프레임이 나뉜 텍스처 + 동작 애니메이션
  function buildSheet(scene, key, src) {
    const ORDER = Object.keys(BB.ANIMS), total = BB.ANIM_TOTAL;
    const srcKey = 'sheet_' + src;
    if (!scene.textures.exists(srcKey)) { console.warn('sprite sheet missing', srcKey); return; }
    const img = scene.textures.get(srcKey).getSourceImage();
    if (img.width !== FW * total || img.height !== FH * 4) console.warn('sprite sheet size', src, img.width, img.height);
    if (scene.textures.exists(key)) {
      for (const a of ORDER) for (const dir of [...BB.DIRS, 'upleft', 'upright']) scene.anims.remove(`${key}_${a}_${dir}`);
      scene.textures.remove(key);
    }
    // 걷기 전용 시트(_walk: 8프레임 × walk·run·carrywalk)가 있으면 오른쪽에 붙여 그 동작만 바꿔 쓴다
    const wKey = srcKey + '_walk', wimg = scene.textures.exists(wKey) ? scene.textures.get(wKey).getSourceImage() : null;
    // 뒤 대각선 정지 원화(_bdiag: 뒤 왼쪽·뒤 오른쪽)가 있으면 아래 줄에 붙이고, 걷기용으로 1px 올라간 칸도 만든다 (4프레임 걷기 전까지 임시)
    const bKey = srcKey + '_bdiag', bimg = scene.textures.exists(bKey) ? scene.textures.get(bKey).getSourceImage() : null;
    // 뒤 대각선 걷기 8칸(_bdwalk, 384×72 뒤 왼쪽): 그 아래 줄에 뒤 왼쪽 8칸 + 좌우 반전한 뒤 오른쪽 8칸
    const bwKey = srcKey + '_bdwalk', bwimg = bimg && scene.textures.exists(bwKey) ? scene.textures.get(bwKey).getSourceImage() : null;
    // 의자에 걸터앉기: 맨 아래 줄에 뒤 왼쪽·뒤 오른쪽(_bdsit) · 앞 왼쪽 2칸·앞 오른쪽 2칸(_fsit). 원화는 왼쪽만, 오른쪽은 좌우 반전
    const opt = (k) => (scene.textures.exists(srcKey + k) ? scene.textures.get(srcKey + k).getSourceImage() : null), bsimg = opt('_bdsit'), fsimg = opt('_fsit');
    const sitY = img.height + (bimg ? FH : 0) + (bwimg ? FH : 0);
    const SIT = [['bsL', bsimg, 0], ['bsR', bsimg, 0, 1], ['fsL0', fsimg, 0], ['fsL1', fsimg, 1], ['fsR0', fsimg, 0, 1], ['fsR1', fsimg, 1, 1]].filter((s) => s[1]);
    const tex = scene.textures.addCanvas(key, (() => {
      const c = document.createElement('canvas'); c.width = Math.max(img.width + (wimg ? wimg.width : 0), 16 * FW); c.height = sitY + (SIT.length ? FH : 0);
      const g = c.getContext('2d'); g.drawImage(img, 0, 0); if (wimg) g.drawImage(wimg, img.width, 0);
      if (bimg) for (let s = 0; s < 2; s++) for (let b = 0; b < 2; b++) g.drawImage(bimg, s * FW, 0, FW, FH, (s * 2 + b) * FW, img.height - b, FW, FH);
      SIT.forEach(([, im, col, flip], i) => { g.save(); g.translate((i + (flip ? 1 : 0)) * FW, sitY); g.scale(flip ? -1 : 1, 1); g.drawImage(im, col * FW, 0, FW, FH, 0, 0, FW, FH); g.restore(); });
      if (bwimg) {
        const y = img.height + FH;
        g.drawImage(bwimg, 0, 0, 8 * FW, FH, 0, y, 8 * FW, FH);
        for (let i = 0; i < 8; i++) { g.save(); g.translate((9 + i) * FW, y); g.scale(-1, 1); g.drawImage(bwimg, i * FW, 0, FW, FH, 0, 0, FW, FH); g.restore(); }
      }
      return c;
    })());
    for (let d = 0; d < 4; d++) for (let f = 0; f < total; f++) tex.add(d * total + f, 0, f * FW, d * FH, FW, FH);
    // 대각선 프레임은 숫자 프레임 뒤에 등록 (먼저 등록하면 Phaser 가 0번 프레임을 이것으로 바꿔 읽음)
    if (bimg) ['bdL0', 'bdL1', 'bdR0', 'bdR1'].forEach((n, i) => tex.add(n, 0, i * FW, img.height, FW, FH));
    SIT.forEach(([n], i) => tex.add(n, 0, i * FW, sitY, FW, FH));
    if (bwimg) for (let i = 0; i < 8; i++) { tex.add('bwL' + i, 0, i * FW, img.height + FH, FW, FH); tex.add('bwR' + i, 0, (8 + i) * FW, img.height + FH, FW, FH); }
    // 걷기 시트 프레임 수는 시트마다 다를 수 있다 (주인공 6 · 다른 캐릭터 8): 폭 ÷ (48 × 3동작)
    const WN = wimg ? Math.round(wimg.width / FW / 3) : BB.WALK_FRAMES, WALK6 = { walk: 0, run: WN, carrywalk: 2 * WN }, W0 = 4 * total;
    if (wimg) for (let d = 0; d < 4; d++) for (let f = 0; f < 3 * WN; f++) tex.add(W0 + d * 3 * WN + f, 0, img.width + f * FW, d * FH, FW, FH);
    BB.DIRS.forEach((dir, d) => {
      let s = 0;
      for (const a of ORDER) {
        const [n, fps, rep] = BB.ANIMS[a];
        // 8프레임 걷기: 초당 8프레임 = 1주기(두 걸음)/초 기준. 실제 재생 속도는 이동 속도로 timeScale 을 정한다 (Actor.stepRate)
        const frames = wimg && a in WALK6 ? Array.from({ length: WN }, (_, i) => ({ key, frame: W0 + d * 3 * WN + WALK6[a] + i }))
          : Array.from({ length: n }, (_, i) => ({ key, frame: d * total + s + i }));
        scene.anims.create({ key: `${key}_${a}_${dir}`, frames, frameRate: wimg && a in WALK6 ? WN : fps, repeat: rep ? -1 : 0 });
        s += n;
      }
    });
    addDiagAnims(scene, key, !!bimg, ORDER, !!bwimg, !!bsimg);
    if (fsimg) for (const [dir, side] of [['left', 'L'], ['right', 'R']]) {
      const k = `${key}_sit_${dir}`, { frameRate, repeat } = scene.anims.get(k); scene.anims.remove(k);
      scene.anims.create({ key: k, frames: [0, 1].map((i) => ({ key, frame: 'fs' + side + i })), frameRate, repeat });
    }
    BB.CharFrame[key + '_walk6'] = !!wimg;
    BB.CharFrame[key] = { w: FW, h: FH, ox: 0.5, oy: (FOOT + 0.5) / FH, head: FOOT - 2, sitFwd: !!(bsimg && fsimg) };
    if (BB.ASSET_MANIFEST) BB.ASSET_MANIFEST.textures[key] = { kind: 'character', w: img.width, h: img.height };
  }

  BB.buildHero = function (scene, key = 'player', outfit = 0) { buildSheet(scene, key, 'hero' + (APRONS[outfit] ? outfit : 0)); };
  // 직원: 남색 머리(staff_navy) · 갈색 머리(staff_brown)
  BB.STAFF_SPRITES = ['staff_navy', 'staff_brown'];
  BB.buildStaff = function (scene) { for (const k of BB.STAFF_SPRITES) buildSheet(scene, k, k); };
  // NPC(상인·젊은 여성·노인): 같은 31프레임 레이아웃. 지금은 idle·walk 만 고유 프레임, 나머지 동작은 확장용
  BB.NPC_SPRITES = ['npc_merchant', 'npc_woman', 'npc_elder'];
  BB.buildNPCSheets = function (scene) {
    for (const k of BB.NPC_SPRITES) buildSheet(scene, k, k);
    buildSheet(scene, 'vendor', 'npc_merchant');   // 골목 노점상 로웬 = 상인 시트
  };
  // 식당 손님: 도트가 완성된 생김새(번호 → 시트)는 시트로, 나머지는 임시 그림(characters.js)으로. 번호의 짝·홀은 성별(BB.customerGender)과 맞춘다
  BB.CUSTOMER_SPRITES = { 0: 'cust_courier', 2: 'cust_smith', 4: 'cust_guard' };    // 0 배달꾼(남) · 2 대장장이(남) · 4 야간 경비병(남)
  BB.buildCustomers = function (scene) {
    for (let i = 0; i < BB.CUSTOMER_LOOKS; i++) {
      const s = BB.CUSTOMER_SPRITES[i];
      if (s && scene.textures.exists('sheet_' + s)) buildSheet(scene, 'cust' + i, s);
      else BB.buildCharacter(scene, 'cust' + i, BB.CharacterLooks.customer(i), BB.CUSTOMER_ANIMS);
    }
  };
  // 대화창 초상화 (BB.UI.say 의 portrait 키 → 이미지 URL)
  const PT = BB.PORTRAITS || {};
  BB.PortraitURL = { hero: PT.hero, vendor: PT.merchant, merchant: PT.merchant, woman: PT.woman, elder: PT.elder };
})();

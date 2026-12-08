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

  // 원본 시트 → 프레임이 나뉜 텍스처 + 동작 애니메이션
  function buildSheet(scene, key, src) {
    const ORDER = Object.keys(BB.ANIMS), total = BB.ANIM_TOTAL;
    const srcKey = 'sheet_' + src;
    if (!scene.textures.exists(srcKey)) { console.warn('sprite sheet missing', srcKey); return; }
    const img = scene.textures.get(srcKey).getSourceImage();
    if (img.width !== FW * total || img.height !== FH * 4) console.warn('sprite sheet size', src, img.width, img.height);
    if (scene.textures.exists(key)) {
      for (const a of ORDER) for (const dir of BB.DIRS) scene.anims.remove(`${key}_${a}_${dir}`);
      scene.textures.remove(key);
    }
    // 걷기 전용 시트(_walk: 8프레임 × walk·run·carrywalk)가 있으면 오른쪽에 붙여 그 동작만 바꿔 쓴다
    const wKey = srcKey + '_walk', wimg = scene.textures.exists(wKey) ? scene.textures.get(wKey).getSourceImage() : null;
    const tex = scene.textures.addCanvas(key, (() => {
      const c = document.createElement('canvas'); c.width = img.width + (wimg ? wimg.width : 0); c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0); if (wimg) g.drawImage(wimg, img.width, 0); return c;
    })());
    for (let d = 0; d < 4; d++) for (let f = 0; f < total; f++) tex.add(d * total + f, 0, f * FW, d * FH, FW, FH);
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
    BB.CharFrame[key + '_walk6'] = !!wimg;
    BB.CharFrame[key] = { w: FW, h: FH, ox: 0.5, oy: (FOOT + 0.5) / FH, head: FOOT - 2 };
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
  // 대화창 초상화 (BB.UI.say 의 portrait 키 → 이미지 URL)
  const PT = BB.PORTRAITS || {};
  BB.PortraitURL = { hero: PT.hero, vendor: PT.merchant, merchant: PT.merchant, woman: PT.woman, elder: PT.elder };
})();

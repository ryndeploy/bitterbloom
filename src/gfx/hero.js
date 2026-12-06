// 플레이어 스프라이트 (40×56, SD 전신 픽셀) — 은색 반깐머리 · 파란 반다나 · 카키 앞치마
// 머리·몸통은 픽셀 단위로 직접 찍은 도트 데이터, 팔다리는 관절 위치로 프레임마다 다시 그린다.
// 부위마다 1px 외곽선을 둘러 겹치는 곳에 선이 생기게 하고, 마지막에 전체 실루엣 외곽선을 한 번 더 두른다.
(function () {
  const P = BB.px;
  const FW = 40, FH = 56, FOOT = 50;          // 발바닥 y (원점)
  BB.CharFrame = BB.CharFrame || {};

  // ── 팔레트 (재질마다 3~4단계) ──
  const BASE_PAL = {
    o: '#1b1826',
    W: '#f4f6fb', h: '#c6ccda', g: '#8c94a8', G: '#596075',          // 은색 머리
    s: '#f3cfb0', S: '#d9a487', k: '#9c5a52', p: '#eb9f94',          // 피부 · 입 · 볼
    e: '#211a2c', i: '#ffffff', n: '#6b95d6', N: '#2f4a80',          // 눈
    B: '#3f74d0', L: '#8ab8f2', D: '#2b509c', d: '#1c3268',          // 파란 반다나
    a: '#d3c899', A: '#aa9e69', K: '#7b7048', q: '#565034',          // 카키 앞치마
    c: '#5b6076', C: '#3e4254', x: '#2a2d3a',                        // 숯색 셔츠
  };
  const APRONS = [
    { name: '카키 앞치마' },
    { name: '남색 앞치마', a: '#6f86b8', A: '#4d6294', K: '#35466e', q: '#26324f' },
    { name: '검붉은 앞치마', a: '#c0646a', A: '#8f3d46', K: '#682a33', q: '#4a1d25' },
  ];
  const RAMP = {
    sleeve: ['#5b6076', '#3e4254', '#2a2d3a'],
    cuff: ['#8a90a6', '#6c7288', '#4c5166'],
    skin: ['#f3cfb0', '#e6b897', '#d9a487'],
    pants: ['#6a5444', '#4b3b33', '#33271f'],
    boot: ['#5a463c', '#3a2c27', '#211a19'],
  };

  // 도트 데이터: 'X3' = X 를 3번 (숫자 없으면 1번), '.' = 투명. 줄마다 공백으로 구분
  const rle = (rows, w) => rows.map((r, n) => {
    let s = '';
    for (const t of r.trim().split(/\s+/)) s += t[0].repeat(t.length > 1 ? +t.slice(1) : 1);
    if (s.length !== w) console.warn('hero row width', n, s.length, w, r);
    return s;
  });

  // 머리 24×21. 줄 문자열을 그대로 쓴다 (한 글자 = 1픽셀)
  const raw = (rows, w) => { rows.forEach((r, n) => r.length !== w && console.warn('hero raw row', n, r.length, r)); return rows; };
  const HEAD_F = raw([
    '.........hhhh.hh........',
    '.......hhWWWWhGhh.......',
    '.....hWWWWhhhGhhhhg.....',
    '....hWWhhhhGWWWhhhhg....',
    '...hWhhhhhGWWhhhhGhhg...',
    '..hWhhhggGhhhhhhGWWhhg..',
    '..hhhggsssggghhhGhhhhhg.',
    '.GghgsssssssgghhhhhhhhgG',
    '.GGgsssssssssghhhhhhhgG.',
    '.GGssGGGssssSSghhhhhgsG.',
    '.GSssssssssssSShhhgSssG.',
    '.SsseeeessssssseeeesssS.',
    '.SsseinesssssssseinessS.',
    '.SssenNesssssssenNesssS.',
    '.sppsNNsssssssssNNsppsS.',
    '.ssssssssssssssssssssSS.',
    '..sssssssssksssssssSS...',
    '...ssssssssssssssssSS...',
    '....sssssssssssssSSS....',
    '......sssssssssSSS......',
    '........SSSSSSSS........',
  ], 24);
  const HEAD_B = raw([
    '..........hhhhh.........',
    '.......hhWWWWhhhh.......',
    '.....hWWWhhhWWhhhhg.....',
    '....hWWhhhGWWhhhGhhg....',
    '...hWhhhhGWWhhhhGhhhg...',
    '..hWhhhhghhhhhhhgghhhg..',
    '..hhhhhghhhWhhhghhhhhgg.',
    '.ghhhhghhhWhhhghhhhhhggG',
    '.ghhhgghhhhhhggghhhhhggG',
    '.GghhghhhhhhggghhhhhggG.',
    '.GgghhhhggggghhhhgggggG.',
    'SGgggghhggggggghhgggggGS',
    'SGGggggggggggggggggggGGS',
    '.GGGgggggggggggggggggGG.',
    '..GGGGggggggggggggGGGG..',
    '...GGGGGGGGGGGGGGGGGG...',
    '....GGGGGGSSSSGGGGGG....',
    '......GGGSSSSSSGGG......',
    '........SSSSSSSS........',
    '.........SSSSSS.........',
    '..........SSSS..........',
  ], 24);
  // 옆모습(오른쪽을 봄). 반깐 쪽: 이마가 드러난다
  const HEAD_S = raw([
    '........hhhhh...........',
    '.....hhhWWWWhhh.........',
    '...hhWWWWhhGhhhhh.......',
    '..hWWhhhhGWWWhhhhhg.....',
    '.hWhhhGWWWhhhhGhhhhg....',
    'hWhhGWWhhhhhhGWWhhhhg...',
    'hhhGWhhhhhggghhhhhhhgs..',
    'ghGhhhhgghhhGhhhhgssss..',
    'gghhhhghhhhhhhhgSssssss.',
    'GghhhghhhhhhhggSssGGGss.',
    'GGghhgGGGGGGGgSssssssss.',
    'GGGGGGGGSSSGsssssseeess.',
    'GGGGGGGSsSGsssssssinNss.',
    'GGGGGGGSsSGssssssseNNsss',
    '.GGGGGGSSSGssssppsNNsss.',
    '.GGGGGSSsssssssssssssS..',
    '..GGGGSSssssssssssskS...',
    '...GGGSSssssssssssss....',
    '....GSSsssssssssssS.....',
    '......SSSsssssssSS......',
    '........SSSSSSSS........',
  ], 24);
  // 옆모습, 앞머리가 내려온 쪽 (왼쪽을 볼 때 좌우를 뒤집어 쓴다)
  const HEAD_S2 = HEAD_S.slice();
  const bang = { 6: 'hhhhWhg.', 7: 'hhhWhhhg', 8: 'ghhhhhhg', 9: 'SghhhhGs', 10: 'SsgghgSs' };
  for (const r in bang) HEAD_S2[r] = HEAD_S2[r].slice(0, 16) + bang[r];
  const TORSO_F = rle([
    '.3 d B8 d .3', '. c d B3 L3 B2 L D d x .', '. c C K C d B4 d B L C x .', '. c C K C2 d B2 d C D B C x .',
    '. c C a A8 K C x .', '. c C a A8 K C x .', '. c C a A2 q4 A2 K C x .', '. c C a A q A4 q A K C x .',
    '. c C a A q6 A K C x .', '. x K12 x .', '.2 a A10 K .2', '. a A12 K .', '. a A4 K A7 K .', '. a A4 K A6 K2 .',
  ], 16);
  const TORSO_B = rle([
    '.4 d B6 d .4', '.2 c C2 d B4 d C2 x .2', '. c C K C3 D2 C3 K C x .', '. c C2 K C2 D2 C2 K C2 x .',
    '. c C3 K C4 K C3 x .', '. c C4 K C2 K C4 x .', '. c C5 K2 C5 x .', '. c C4 K C2 K C4 x .',
    '. c C3 K C4 K C3 x .', '. x K4 a A2 a K4 x .', '.2 c C2 K a A2 a K C2 x .2', '.2 c C3 K A2 K C3 x .2',
    '.3 x3 K .2 K x3 .3', '.6 K .2 K .6',
  ], 16);
  const TORSO_S = rle([
    '.3 d B4 d .3', '.2 d B2 L2 B2 d .2', 'D B d c C4 d B K .', '. D c C6 a K .',
    '.2 c C5 a A K .', '.2 c C5 a A K .', '.2 c C5 a A2 K', '.2 c C5 a A2 K',
    '.2 c C5 a A2 K', '. K a K8 x', '. K . x C4 a A2 K', '.3 x C3 a A3 K',
    '.4 x C a A4 K', '.4 x a A4 K .',
  ], 12);

  function grid(g, rows, ox, oy, pal, flip) {
    const w = rows[0].length;
    rows.forEach((r, y) => { for (let x = 0; x < w; x++) { const ch = r[x]; if (ch !== '.') P.set(g, ox + (flip ? w - 1 - x : x), oy + y, pal[ch]); } });
  }
  // 두께 있는 팔다리: 단면 위치에 따라 밝은 면/중간/어두운 면, 길이 방향 t 에 따라 재질이 바뀐다
  function limb(g, x0, y0, x1, y1, w, mat) {
    const len = Math.max(1, Math.hypot(x1 - x0, y1 - y0)), steps = Math.ceil(len * 3);
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, cx = x0 + (x1 - x0) * t, cy = Math.round(y0 + (y1 - y0) * t), ramp = mat(t);
      const xs = Math.round(cx - (w - 1) / 2);
      for (let j = 0; j < w; j++) P.set(g, xs + j, cy, ramp[j === 0 ? 0 : j === w - 1 ? 2 : 1]);
    }
  }
  const armMat = (t) => (t < 0.62 ? RAMP.sleeve : t < 0.76 ? RAMP.cuff : RAMP.skin);
  const legMat = (t) => RAMP.pants;
  function hand(g, x, y) { P.rect(g, x - 1, y - 1, 3, 3, RAMP.skin[0]); P.set(g, x + 1, y + 1, RAMP.skin[2]); P.set(g, x + 1, y, RAMP.skin[1]); P.set(g, x, y + 1, RAMP.skin[1]); }
  // 부츠: 정면 5×4, 옆면은 앞코가 나온 6×4
  function boot(g, x, y, side) {
    const [hi, mid, lo] = RAMP.boot;
    if (side) { P.rect(g, x - 2, y - 3, 5, 3, mid); P.rect(g, x - 2, y - 3, 5, 1, hi); P.rect(g, x + 3, y - 1, 1, 1, mid); P.rect(g, x - 2, y, 6, 1, lo); P.set(g, x - 2, y - 2, hi); }
    else { P.rect(g, x - 2, y - 3, 5, 3, mid); P.rect(g, x - 2, y - 3, 5, 1, hi); P.set(g, x + 2, y - 2, lo); P.rect(g, x - 2, y, 5, 1, lo); }
  }
  // 부위 하나를 따로 그려 외곽선을 두른 뒤 프레임에 겹친다
  function part(frame, draw, outline = true) {
    const t = P.make(FW, FH); draw(t); if (outline) P.outline(t, BASE_PAL.o); P.blit(frame, t, 0, 0);
  }

  // ── 동작별 관절 ──
  // 반환: legs[{x,lift,fwd}] (발 위치), arms[{x,y}] (손 위치), body(몸통 y 오프셋), blink, item
  function pose(anim, i, view) {
    const n = BB.ANIMS[anim][0], side = view === 'side';
    const p = { body: 0, blink: false, item: null, arms: null, legs: null, sit: false, breath: 0 };
    const stand = () => {
      p.legs = side ? [{ x: -1, lift: 0 }, { x: 1, lift: 0 }] : [{ x: 0, lift: 0 }, { x: 0, lift: 0 }];
      p.arms = side ? [{ x: 0, y: 38 }, { x: 1, y: 38 }] : [{ x: 12, y: 38 }, { x: 27, y: 38 }];
    };
    // 6프레임 걷기: 0 접지(왼발 앞) 1 내려앉음 2 통과(오른발 듦) 3 접지(오른발 앞) 4 내려앉음 5 통과(왼발 듦)
    const walk = (stride, swing, lift) => {
      const F = [1, 0.5, 0, -1, -0.5, 0][i];           // 왼발 앞뒤 (+ = 앞)
      const liftL = [0, 0, 0, 0, 0, lift][i], liftR = [0, 0, lift, 0, 0, 0][i];
      p.body = [0, 1, 0, 0, 1, 0][i];
      if (side) {
        p.legs = [{ x: F * stride, lift: liftL }, { x: -F * stride, lift: liftR }];
        p.arms = [{ x: -F * swing, y: 38 - Math.abs(F) }, { x: F * swing, y: 38 - Math.abs(F) }];
      } else {
        // 정면: 앞으로 나온 발은 1px 아래(가까움), 뒤로 간 발은 1px 위. 팔은 반대 다리와 함께
        p.legs = [{ x: 0, lift: liftL, fwd: Math.round(F) }, { x: 0, lift: liftR, fwd: -Math.round(F) }];
        p.arms = [{ x: 12 + (F < 0 ? 1 : 0), y: 38 - Math.round(F * swing * 0.5) }, { x: 27 - (F > 0 ? 1 : 0), y: 38 + Math.round(F * swing * 0.5) }];
      }
    };
    switch (anim) {
      case 'idle': stand(); p.breath = i >= 2 ? 1 : 0; p.blink = i === 3; break;
      case 'walk': walk(3, 4, 3); break;
      case 'run': walk(5, 4, 3); if (side) p.arms.forEach((a) => (a.y -= 2)); break;
      case 'carrywalk': walk(3, 0, 2); p.arms = side ? [{ x: 6, y: 35 }, { x: 5, y: 35 }] : [{ x: 15, y: 35 }, { x: 24, y: 35 }]; p.item = 'plate'; break;
      case 'carry': stand(); p.breath = i; p.arms = side ? [{ x: 6, y: 35 + i }, { x: 5, y: 35 + i }] : [{ x: 15, y: 35 + i }, { x: 24, y: 35 + i }]; p.item = 'plate'; break;
      case 'interact': stand(); { const k = [0.4, 0.8, 1][i]; if (side) p.arms[0] = { x: Math.round(8 * k), y: Math.round(38 - 6 * k) }; else p.arms[1] = { x: 27 - Math.round(2 * k), y: Math.round(38 - 5 * k) }; } break;
      case 'cook': stand(); { const o = [[-1, 0], [0, 1], [1, 0], [0, -1]][i]; p.item = 'ladle'; if (side) p.arms = [{ x: 7 + o[0], y: 35 + o[1] }, { x: 5, y: 36 }]; else p.arms = [{ x: 14, y: 36 }, { x: 24 + o[0], y: 35 + o[1] }]; } break;
      case 'chop': stand(); { const y = [30, 33, 36, 36][i]; p.item = 'knife'; if (side) p.arms = [{ x: 7, y }, { x: 5, y: 37 }]; else p.arms = [{ x: 15, y: 37 }, { x: 25, y }]; } break;
      case 'sit': stand(); p.sit = true; p.body = 4; p.breath = i; p.arms = side ? [{ x: 4, y: 41 }, { x: 3, y: 41 }] : [{ x: 15, y: 41 }, { x: 24, y: 41 }]; break;
    }
    return p;
  }

  function drawFrame(pal, dir, anim, i) {
    const g = P.make(FW, FH), view = dir === 'down' ? 'front' : dir === 'up' ? 'back' : 'side';
    const p = pose(anim, i, view), b = p.body, HY = 6 + b, TY = 26 + b, HIP = 36 + b;
    const legsDraw = () => {
      if (p.sit) {
        if (view === 'side') part(g, (t) => { limb(t, 19, HIP, 24, HIP + 1, 4, legMat); limb(t, 24, HIP + 1, 24, HIP + 5, 4, legMat); boot(t, 25, HIP + 7, true); });
        else part(g, (t) => { for (const x of [17, 22]) { limb(t, x, HIP, x, HIP + 5, 4, legMat); boot(t, x, HIP + 7, false); } });
        return;
      }
      if (view === 'side') {
        // 뒤쪽 다리 먼저(어둡게), 앞쪽 다리
        const legs = p.legs;
        [1, 0].forEach((k) => {
          const L = legs[k], fx = 20 + L.x, fy = FOOT - L.lift, kx = (20 + fx) / 2 + (L.lift ? 1.5 : 0);
          part(g, (t) => {
            const mat = k === 1 ? () => [RAMP.pants[1], RAMP.pants[2], RAMP.pants[2]] : legMat;
            limb(t, 20, HIP, kx, (HIP + fy) / 2, 4, mat); limb(t, kx, (HIP + fy) / 2, fx, fy - 3, 4, mat); boot(t, Math.round(fx), fy, true);
          });
        });
      } else {
        p.legs.forEach((L, k) => {
          const x = k === 0 ? 17 : 22, fy = FOOT - L.lift + (L.fwd || 0) * (view === 'back' ? -1 : 1);
          part(g, (t) => { limb(t, x, HIP, x, fy - 3, 4, legMat); boot(t, x, fy, false); });
        });
      }
    };
    const armDraw = (k) => {
      const A = p.arms[k];
      if (view === 'side') {
        const sx = 20, sy = TY + 3, hx = 20 + A.x, hy = A.y + b + p.breath;
        part(g, (t) => {
          const mat = k === 1 ? (tt) => (tt < 0.62 ? [RAMP.sleeve[1], RAMP.sleeve[2], RAMP.sleeve[2]] : tt < 0.76 ? RAMP.cuff.slice(1).concat(RAMP.cuff[2]) : [RAMP.skin[1], RAMP.skin[2], RAMP.skin[2]]) : armMat;
          limb(t, sx, sy, hx, hy - 1, 4, mat); hand(t, Math.round(hx), Math.round(hy));
        });
      } else {
        const sx = k === 0 ? 13 : 26, sy = TY + 2, hx = A.x, hy = A.y + b + p.breath;
        part(g, (t) => { limb(t, sx, sy, hx, hy - 1, 4, armMat); hand(t, Math.round(hx), Math.round(hy)); });
      }
    };
    const itemDraw = () => {
      if (!p.item) return;
      const side = view === 'side', A = side ? p.arms[0] : p.arms[1], hx = Math.round(side ? 20 + A.x : A.x), hy = Math.round(A.y + b + p.breath);
      part(g, (t) => {
        if (p.item === 'plate') {
          const cx = side ? hx + 2 : 20, cy = hy - 2;
          P.rect(t, cx - 6, cy, 13, 2, '#e9eef4'); P.rect(t, cx - 5, cy + 2, 11, 1, '#aeb6c4'); P.rect(t, cx - 3, cy - 2, 7, 2, '#c8743a'); P.rect(t, cx - 2, cy - 3, 4, 1, '#e09a52'); P.set(t, cx - 1, cy - 2, '#f2d28a');
        } else if (p.item === 'knife') {
          const d = side ? 1 : -1; P.rect(t, hx + (side ? 1 : -1), hy - 1, 1, 2, '#5a3a24');
          for (let k = 0; k < 4; k++) P.set(t, hx + d * (2 + k), hy - 1, k === 3 ? '#9aa3b4' : '#dfe5ee'); P.rect(t, hx + d * 2, hy, side ? 3 : -3, 1, '#9aa3b4');
        } else if (p.item === 'ladle') {
          const d = side ? 1 : 0; P.line(t, hx, hy - 1, hx + 2 * d + 1, hy + 4, '#8a5a34'); P.rect(t, hx + 2 * d, hy + 4, 3, 2, '#aeb6c4'); P.set(t, hx + 2 * d, hy + 4, '#dfe5ee');
        }
      });
    };
    const headRows = view === 'front' ? HEAD_F : view === 'back' ? HEAD_B : dir === 'left' ? HEAD_S2 : HEAD_S;
    const headDraw = () => part(g, (t) => {
      let rows = headRows;
      if (p.blink && view !== 'back') rows = rows.map((r, y) => (y >= 12 && y <= 14 ? r.replace(/[inN]/g, 's').replace(/e/g, 's') : r));
      grid(t, rows, 8, HY, pal, false);
    });
    const torsoDraw = () => part(g, (t) => { if (view === 'side') grid(t, TORSO_S, 14, TY, pal); else grid(t, view === 'front' ? TORSO_F : TORSO_B, 12, TY, pal); });

    if (view === 'side') { armDraw(1); legsDraw(); torsoDraw(); if (p.item === 'plate') { armDraw(0); itemDraw(); } else { itemDraw(); armDraw(0); } headDraw(); }
    else if (view === 'back') { legsDraw(); armDraw(0); armDraw(1); torsoDraw(); headDraw(); }
    else { legsDraw(); torsoDraw(); armDraw(0); armDraw(1); if (p.item) itemDraw(); headDraw(); }
    P.outline(g, BASE_PAL.o);
    return g;
  }

  // 시트 생성. 프레임 번호 체계는 BB.frameOf 와 같다 (방향 × 전체 동작 프레임)
  BB.buildHero = function (scene, key = 'player', outfit = 0) {
    const pal = Object.assign({}, BASE_PAL, APRONS[outfit] || {});
    const ORDER = Object.keys(BB.ANIMS), total = BB.ANIM_TOTAL;
    const sheet = P.make(FW * total, FH * 4);
    BB.DIRS.forEach((dir, d) => {
      let f = 0;
      for (const a of ORDER) for (let i = 0; i < BB.ANIMS[a][0]; i++, f++) {
        // 오른쪽을 보는 그림을 그린 뒤 왼쪽은 뒤집는다. 왼쪽용 머리는 앞머리 쪽(HEAD_S2)을 쓴다
        let g = drawFrame(pal, dir, a, i);
        if (dir === 'left') g = P.mirror(g);
        P.blit(sheet, g, f * FW, d * FH);
      }
    });
    if (scene.textures.exists(key)) for (const a of ORDER) for (const dir of BB.DIRS) scene.anims.remove(`${key}_${a}_${dir}`);
    const tex = P.register(scene, key, sheet, 'character');
    for (let d = 0; d < 4; d++) for (let f = 0; f < total; f++) tex.add(d * total + f, 0, f * FW, d * FH, FW, FH);
    BB.DIRS.forEach((dir, d) => {
      let s = 0;
      for (const a of ORDER) {
        const [n, fps, rep] = BB.ANIMS[a];
        scene.anims.create({ key: `${key}_${a}_${dir}`, frames: Array.from({ length: n }, (_, i) => ({ key, frame: d * total + s + i })), frameRate: fps, repeat: rep ? -1 : 0 });
        s += n;
      }
    });
    BB.CharFrame[key] = { w: FW, h: FH, ox: 0.5, oy: (FOOT + 0.5) / FH };
  };
  BB.HeroOutfits = APRONS;
  BB.drawHeroFrame = (dir, anim, i, outfit = 0) => drawFrame(Object.assign({}, BASE_PAL, APRONS[outfit] || {}), dir, anim, i);
})();

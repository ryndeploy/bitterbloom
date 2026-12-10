// 캐릭터 스프라이트 시트 생성 — 32×48, 4방향 × 동작별 프레임
// 관절(엉덩이·무릎·발, 어깨·손) 위치를 프레임마다 계산해 실제로 팔다리가 교차하는 프레임 애니메이션을 만든다.
(function () {
  const P = BB.px, C = BB.C;
  BB.DIRS = ['down', 'left', 'right', 'up'];
  BB.FW = 32; BB.FH = 48;

  // 동작: [프레임 수, 초당 프레임, 반복]
  BB.ANIMS = {
    idle: [4, 3, true], walk: [4, 8, true], run: [4, 11, true], interact: [3, 10, false],
    cook: [4, 7, true], chop: [4, 10, true], carry: [2, 2, true], carrywalk: [4, 8, true], sit: [2, 1.5, true],
  };
  const ORDER = Object.keys(BB.ANIMS);
  const START = {}; let total = 0;
  for (const k of ORDER) { START[k] = total; total += BB.ANIMS[k][0]; }
  BB.ANIM_TOTAL = total;

  // 두께 있는 선(팔다리)
  function limb(g, x0, y0, x1, y1, w, col) {
    const len = Math.max(1, Math.hypot(x1 - x0, y1 - y0)), steps = Math.ceil(len * 2);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      P.rect(g, Math.round(x - (w - 1) / 2), Math.round(y), w, 1, typeof col === 'function' ? (xx, yy) => col(xx, yy, t) : col);
    }
  }

  // ── 동작별 관절 계산 ──
  BB.WALK_FRAMES = 8;   // 걷기·달리기·들고 걷기 한 주기(두 걸음) 프레임 수
  let N6 = 0;   // 걷기 프레임 생성 중이면 8 (보폭도 넓힌다)
  function pose(anim, i, side) {
    // 걷기 프레임 생성 중에는 위상을 1/4 주기 당겨, 0번 = 보폭 최대 · n/4 = 두 발 모임 (PNG 시트와 같은 순서)
    const n = N6 || BB.ANIMS[anim][0], ph = (i / n + (N6 ? 0.25 : 0)) * Math.PI * 2, s = Math.sin(ph), c = Math.cos(ph);
    const p = { bob: 0, lean: 0, hipY: 36, legs: null, arms: null, item: null, sit: false, armsBack: false };
    const walkLike = (amp, lift, armAmp, armY, bobAmp, bentArms) => {
      p.bob = -Math.round((1 - Math.abs(s)) * bobAmp);
      if (side) {
        p.legs = [{ fx: -s * amp, lift: c > 0 ? c * lift : 0, near: true }, { fx: s * amp, lift: c < 0 ? -c * lift : 0 }];
        p.arms = bentArms === 'carry' ? [{ hx: -6, hy: 30 }, { hx: -5, hy: 31 }]
          : [{ hx: s * armAmp, hy: 33 - (bentArms ? 4 : 0) - Math.abs(s) * (bentArms ? 1 : 0), near: true }, { hx: -s * armAmp, hy: 33 - (bentArms ? 4 : 0) }];
      } else {
        p.legs = [{ fy: s > 0.3 ? 1 : 0, lift: c > 0 ? Math.round(c * lift) : 0 }, { fy: s < -0.3 ? 1 : 0, lift: c < 0 ? Math.round(-c * lift) : 0 }];
        p.arms = bentArms === 'carry' ? [{ hx: 12, hy: 30 }, { hx: 20, hy: 30 }]
          : [{ hx: 9 + (bentArms ? 1 : 0), hy: 33 - Math.round(s * armY) - (bentArms ? 3 : 0) }, { hx: 23 - (bentArms ? 1 : 0), hy: 33 + Math.round(s * armY) - (bentArms ? 3 : 0) }];
      }
    };
    const still = () => {
      p.legs = side ? [{ fx: -1, lift: 0, near: true }, { fx: 1, lift: 0 }] : [{ fy: 0, lift: 0 }, { fy: 0, lift: 0 }];
      p.arms = side ? [{ hx: 0, hy: 34, near: true }, { hx: 1, hy: 34 }] : [{ hx: 9, hy: 34 }, { hx: 23, hy: 34 }];
    };
    switch (anim) {
      case 'idle': still(); p.bob = i >= 2 ? 1 : 0; p.armDy = i >= 2 ? 1 : 0; p.legBob = false; break;
      case 'walk': N6 ? walkLike(6, 2, 4, 2, 1, false) : walkLike(4, 2, 3, 2, 1, false); break;
      case 'run': walkLike(6, 3, 4, 3, 2, true); p.lean = side ? -1 : 0; break;
      case 'carrywalk': walkLike(4, 2, 0, 0, 1, 'carry'); p.item = 'plate'; break;
      case 'carry': still(); p.bob = i ? 1 : 0; p.arms = side ? [{ hx: -6, hy: 30 + (i ? 1 : 0), near: true }, { hx: -5, hy: 31 }] : [{ hx: 12, hy: 30 + (i ? 1 : 0) }, { hx: 20, hy: 30 + (i ? 1 : 0) }]; p.item = 'plate'; break;
      case 'interact': still(); { const k = [0.35, 0.7, 1][i]; p.arms = side ? [{ hx: -8 * k, hy: 34 - 6 * k, near: true }, { hx: -3 * k, hy: 33 }] : [{ hx: 9 + 3 * k, hy: 34 - 2 * k }, { hx: 23 - 3 * k, hy: 34 - 2 * k }]; } break;
      case 'cook': still(); { const o = [[-2, 0], [0, 1], [2, 0], [0, -1]][i]; p.arms = side ? [{ hx: -7 + o[0], hy: 30 + o[1], near: true }, { hx: -5, hy: 31 }] : [{ hx: 12, hy: 32 }, { hx: 20 + o[0], hy: 31 + o[1] }]; p.item = 'spoon'; } break;
      case 'chop': still(); { const y = [24, 27, 31, 31][i]; p.arms = side ? [{ hx: -7, hy: y, near: true }, { hx: -6, hy: 32 }] : [{ hx: 13, hy: 32 }, { hx: 20, hy: y }]; p.item = 'knife'; } break;
      case 'sit': p.sit = true; p.bob = 5 + (i ? 0 : 0); p.armDy = i; p.arms = side ? [{ hx: -4, hy: 38, near: true }, { hx: -3, hy: 38 }] : [{ hx: 12, hy: 38 }, { hx: 20, hy: 38 }]; p.legs = []; break;
    }
    return p;
  }

  // ── 그리기 ──
  function drawFrame(o, dir, anim, i) {
    const g = P.make(32, 48), side = dir === 'left', back = dir === 'up';
    const p = pose(anim, i, side), B = p.bob, L = p.lean, hipY = p.hipY + (p.sit ? 5 : 0) + (p.legBob === false ? 0 : 0);
    const coat = (x, y, t) => coatCol(o, x);
    const legCol = (near) => (xx, yy, t) => (t > 0.66 ? (near ? o.boot : C.o) : near ? o.pants : o.pantsLo);

    const drawLegs = (which) => {
      if (p.sit) {
        if (side) { limb(g, 17 + L, hipY + 1, 11, hipY + 1, 4, o.pants); limb(g, 11, hipY + 1, 11, 45, 3, (x, y, t) => (t > 0.5 ? o.boot : o.pants)); P.set(g, 9, 45, o.boot); }
        else { for (const lx of [13, 18]) limb(g, lx, hipY + 2, lx, 45, 3, (x, y, t) => (t > 0.45 ? o.boot : o.pantsLo)); }
        return;
      }
      p.legs.forEach((lg, k) => {
        if (which !== undefined && which !== k) return;
        if (side) {
          const hx = 16 + L + (k ? 1 : -1) * 0.5, fx = 16 + L + lg.fx, fy = 45 - lg.lift, kx = (hx + fx) / 2 - lg.lift * 0.9, ky = (hipY + fy) / 2;
          const col = legCol(!!lg.near);
          limb(g, hx, hipY, kx, ky, 3, lg.near ? o.pants : o.pantsLo);
          limb(g, kx, ky, fx, fy, 3, (x, y, t) => (t > 0.45 ? (lg.near ? o.boot : C.o) : lg.near ? o.pants : o.pantsLo));
          P.set(g, fx - 2, fy, lg.near ? o.boot : C.o); // 발끝
        } else {
          const hx = k ? 19 : 13, fy = 45 + lg.fy - lg.lift;
          limb(g, hx, hipY, hx, fy, 3, (x, y, t) => (t > 0.62 ? o.boot : k ? o.pantsLo : o.pants));
        }
      });
    };
    const drawArm = (a, near) => {
      const sx = side ? 16 + L : a.hx < 16 ? 9.5 : 22.5, sy = 25 + B;
      const hx = side ? 16 + L + a.hx : a.hx, hy = a.hy + B + (p.armDy || 0);
      const col = side ? (near ? o.coatHi : o.coatLo) : a.hx < 16 ? o.coatHi : o.coatLo;
      limb(g, sx, sy, hx, hy - 1, side ? 3 : 2, col);
      P.rect(g, Math.round(hx - 1), Math.round(hy - 1), 2, 2, near || !side ? o.skin : o.skinLo);
      return [hx, hy];
    };
    const drawTorso = () => {
      const bw = side ? 9 : 12, bx = side ? 12 + L : 10, top = 23 + B, bot = hipY + 2;
      P.rect(g, bx, top, bw, bot - top, (x, y) => (y === top && (x === bx || x === bx + bw - 1) ? null : coatCol(o, x, bx, bw)));
      if (o.skirt) P.rect(g, bx - (o.longHair ? 1 : 0), bot - 3, bw + (o.longHair ? 2 : 0), o.longHair ? 6 : 3, (x) => (x < bx + 2 ? o.coatLo : C.n0));
      if (o.apron && !back) { const ax = side ? bx : 12, aw = side ? 4 : 8; P.rect(g, ax, top + 5, aw, bot - top - 4, (x) => (x === ax + aw - 1 ? C.c0 : C.c1)); P.rect(g, ax, top + 5, aw, 1, C.c0); }
      if (o.vest && !back) { P.rect(g, side ? bx : 13, top + 2, side ? 3 : 6, bot - top - 4, o.vest); P.set(g, 16, top + 6, C.y2); P.set(g, 16, top + 9, C.y2); }
      if (o.belt) P.rect(g, bx, top + 9, bw, 1, o.belt);
      if (o.scarf) P.rect(g, bx, top, bw, 3, (x) => (x % 3 === 0 ? C.r1 : o.scarf));
      if (o.hood && !back) P.rect(g, bx, top, bw, 2, o.coatLo);
    };
    const drawItem = (hand) => {
      if (!p.item || !hand) return;
      const [hx, hy] = hand;
      if (p.item === 'plate') {
        const px = side ? hx - 3 : 16, py = side ? hy - 2 : hy - 1;
        P.ellipse(g, px, py, side ? 5 : 6.5, 2.2, C.c1); P.rect(g, px - 3, py - 3, 6, 2, C.w4); P.set(g, px - 1, py - 4, C.r3); P.set(g, px + 1, py - 3, C.m3);
      }
      if (p.item === 'knife') { if (side) { P.rect(g, hx - 7, hy - 1, 6, 1, C.k2); P.set(g, hx - 7, hy, C.k1); } else { P.rect(g, hx - 1, hy + 1, 1, 5, C.k2); } }
      if (p.item === 'spoon') { if (side) { limb(g, hx, hy, hx - 2, hy + 5, 1, C.w3); } else { P.rect(g, hx, hy, 1, 5, C.w3); } }
    };

    let hands = [];
    if (side) {
      hands[1] = drawArm(p.arms[1], false);
      drawLegs(1); drawLegs(0);
      if (p.sit) drawLegs();
      drawTorso();
      hands[0] = drawArm(p.arms[0], true);
      drawItem(hands[0]);
    } else if (back) {
      drawItem([16, (p.arms[0]?.hy || 30) + B]);
      drawLegs(); drawTorso();
      hands = p.arms.map((a) => drawArm(a, false));
    } else {
      drawLegs(); drawTorso();
      hands = p.arms.map((a) => drawArm(a, false));
      drawItem(hands[1]);
    }
    head(g, o, dir, B + (anim === 'idle' && i >= 2 ? 0 : 0), L);
    P.outline(g);
    return g;
  }
  function coatCol(o, x, bx = 10, bw = 12) {
    const k = (x - bx) / bw;
    return k < 0.2 ? o.coatHi : k > 0.72 ? o.coatLo : o.coat;
  }
  function head(g, o, dir, Y, L) {
    const cx = 16 + (dir === 'left' ? L - 1 : 0), cy = 15 + Y;
    if (o.hood) {
      P.ellipse(g, cx, cy, 8.5, 8.5, (x) => (x < cx - 3 ? o.coatHi : x > cx + 4 ? o.coatLo : o.coat));
      if (o.horns) { P.rect(g, cx - 8, cy - 10, 2, 4, C.c0); P.rect(g, cx + 6, cy - 10, 2, 4, C.c0); }
      if (dir === 'up') return;
      const fx = dir === 'left' ? cx - 2 : cx;
      P.ellipse(g, fx, cy + 2, 5.2, 5, (x, y) => (y < cy - 1 ? C.n0 : o.skinLo));
      const ey = cy + 1, eye = o.glow ? C.y3 : C.n0;
      if (dir === 'left') P.set(g, fx - 3, ey, eye); else { P.set(g, cx - 2, ey, eye); P.set(g, cx + 2, ey, eye); }
      return;
    }
    P.ellipse(g, cx, cy, 7.5, 7.5, (x) => (x > cx + 4 ? o.skinLo : o.skin));
    if (o.horns) { P.rect(g, cx - 8, cy - 9, 2, 4, C.c0); P.rect(g, cx + 6, cy - 9, 2, 4, C.c0); }
    const hair = (x, y) => (P.hash(x, y, 3) > 0.8 ? o.hairHi : o.hair);
    if (dir === 'up') { P.ellipse(g, cx, cy - 0.5, 8, 8, hair); if (o.longHair) P.rect(g, cx - 6, cy + 2, 12, 9, hair); else P.rect(g, cx - 3, cy + 6, 6, 2, o.skinLo); }
    else if (dir === 'left') {
      P.ellipse(g, cx + 1, cy - 3, 8, 5.5, hair); P.rect(g, cx + 1, cy - 2, 7, o.longHair ? 13 : 7, hair);
      P.set(g, cx - 8, cy + 2, o.skinLo); P.rect(g, cx - 5, cy + 1, 1, 2, C.o); P.set(g, cx - 4, cy + 4, o.blush);
    } else {
      P.ellipse(g, cx, cy - 4, 8.5, 5, hair);
      P.rect(g, cx - 8, cy - 4, 2, o.longHair ? 13 : 7, hair); P.rect(g, cx + 6, cy - 4, 2, o.longHair ? 13 : 7, hair);
      for (let x = cx - 6; x < cx + 6; x += 2) P.set(g, x, cy + 1 - (x % 4 === 0 ? 1 : 0), o.hair);
      P.rect(g, cx - 4, cy + 2, 2, 2, C.o); P.rect(g, cx + 2, cy + 2, 2, 2, C.o); P.set(g, cx - 4, cy + 2, C.c2); P.set(g, cx + 2, cy + 2, C.c2);
      P.set(g, cx - 5, cy + 5, o.blush); P.set(g, cx + 4, cy + 5, o.blush); P.rect(g, cx - 1, cy + 5, 2, 1, o.skinLo);
    }
    if (o.hat) { P.rect(g, cx - 8, cy - 9, 16, 3, o.hat); P.rect(g, cx - 5, cy - 12, 10, 3, o.hat); }
  }

  // 시트 등록 + 애니메이션 생성. anims: 만들 동작 목록(손님은 일부만)
  BB.buildCharacter = function (scene, key, o, anims = ORDER) {
    const sheet = P.make(32 * total, 48 * 4);
    BB.DIRS.forEach((dir, d) => {
      for (const a of anims) for (let i = 0; i < BB.ANIMS[a][0]; i++) {
        let g = drawFrame(o, dir === 'right' ? 'left' : dir, a, i);
        if (dir === 'right') g = P.mirror(g);
        P.blit(sheet, g, (START[a] + i) * 32, d * 48);
      }
    });
    // 걷기 계열은 8프레임(딛기·무게 싣기·엇갈림)을 따로 그려 시트 오른쪽에 붙인다
    const W6 = anims.filter((a) => a === 'walk' || a === 'run' || a === 'carrywalk');
    const WN = BB.WALK_FRAMES, wide = P.make(32 * (total + W6.length * WN), 48 * 4);
    P.blit(wide, sheet, 0, 0);
    N6 = WN;
    BB.DIRS.forEach((dir, d) => W6.forEach((a, ai) => {
      for (let i = 0; i < WN; i++) { let g = drawFrame(o, dir === 'right' ? 'left' : dir, a, i); if (dir === 'right') g = P.mirror(g); P.blit(wide, g, (total + ai * WN + i) * 32, d * 48); }
    }));
    N6 = 0;
    if (scene.textures.exists(key)) { for (const a of ORDER) for (const dir of BB.DIRS) scene.anims.remove(`${key}_${a}_${dir}`); }
    const tex = P.register(scene, key, wide, 'placeholder-character');
    // 프레임 이름: 기존 번호(BB.frameOf 와 같음) 그대로 + 6프레임 걷기는 4×total 뒤에 이어 붙인 번호
    const W0 = 4 * total;
    for (let d = 0; d < 4; d++) {
      for (let f = 0; f < total; f++) tex.add(d * total + f, 0, f * 32, d * 48, 32, 48);
      for (let f = 0; f < W6.length * WN; f++) tex.add(W0 + d * 3 * WN + f, 0, (total + f) * 32, d * 48, 32, 48);
    }
    BB.DIRS.forEach((dir, d) => {
      for (const a of anims) {
        const [n, fps, rep] = BB.ANIMS[a], k6 = W6.indexOf(a);
        const frames = k6 >= 0 ? Array.from({ length: WN }, (_, i) => ({ key, frame: W0 + d * 3 * WN + k6 * WN + i }))
          : Array.from({ length: n }, (_, i) => ({ key, frame: d * total + START[a] + i }));
        scene.anims.create({ key: `${key}_${a}_${dir}`, frames, frameRate: k6 >= 0 ? WN : fps, repeat: rep ? -1 : 0 });
      }
    });
    BB.CharFrame[key + '_walk6'] = true;
  };
  BB.drawCharFrame = drawFrame; // 디버그·미리보기용
  BB.DIR_BASE = { upleft: 'up', upright: 'up' };   // 뒤 대각선: 시트 행이 따로 없으므로 첫 프레임 번호는 뒷모습 행으로
  BB.frameOf = (anim, dir, i = 0) => BB.DIRS.indexOf(BB.DIR_BASE[dir] || dir) * total + START[anim] + i;

  const skins = [['#e3b48f', '#b98466'], ['#c99272', '#96624a'], ['#9fb39a', '#6f8670'], ['#b7b0c8', '#857c99'], ['#e0c7a8', '#b39272']];
  const base = { skin: '#e8b996', skinLo: '#b9876a', blush: '#d98a7a', hair: C.w1, hairHi: C.w2, pants: C.w1, pantsLo: C.w0, boot: C.o };
  BB.Outfits = [
    { name: '남색 앞치마', ...base, coat: C.n2, coatHi: C.n3, coatLo: C.n1, apron: true, scarf: C.r2 },
    { name: '검붉은 조끼', ...base, coat: '#e0d2b4', coatHi: C.c2, coatLo: C.c0, vest: C.r1, belt: C.w1, pants: C.n1, pantsLo: C.n0 },
    { name: '청록 외투', ...base, coat: C.t1, coatHi: C.t2, coatLo: C.t0, belt: C.w1, scarf: C.y0 },
  ];
  BB.CharacterLooks = {
    player: (i = 0) => BB.Outfits[i] || BB.Outfits[0],
    customer(i) {
      const R = P.rng(100 + i * 13), sk = skins[Math.floor(R() * skins.length)];
      const coats = [[C.t1, C.t2, C.t0], [C.p1, C.p2, C.p0], [C.r1, C.r2, C.r0], [C.s1, C.s2, C.s0], [C.m1, C.m2, C.m0], [C.w2, C.w3, C.w1], [C.n2, C.n3, C.n1]];
      const [coat, coatHi, coatLo] = coats[Math.floor(R() * coats.length)];
      const female = BB.customerGender(i) === 'w', hood = !female && R() > 0.45;
      return {
        skin: sk[0], skinLo: sk[1], blush: sk[1], hair: [C.w0, C.s3, C.c0, C.r1, C.o][Math.floor(R() * 5)], hairHi: C.s2,
        coat, coatHi, coatLo, pants: C.n1, pantsLo: C.n0, boot: C.w0, hood, glow: hood && R() > 0.5, horns: R() > 0.78,
        belt: R() > 0.5 ? C.w1 : null, skirt: female || R() > 0.85, hat: !hood && !female && R() > 0.6 ? C.n1 : null, longHair: female,
      };
    },
  };
  BB.CUSTOMER_LOOKS = 8;
  BB.customerGender = (i) => (i % 2 ? 'w' : 'm');   // 손님 생김새별 성별 (화장실 구분)
  BB.CUSTOMER_ANIMS = ['idle', 'walk', 'interact', 'carry', 'carrywalk', 'sit'];
})();

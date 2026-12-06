// 캐릭터 스프라이트 시트 생성 — 32×48, 4방향(아래/왼/오른/위) × 4프레임(대기,걸음A,대기,걸음B)
(function () {
  const P = BB.px, C = BB.C;
  BB.DIRS = ['down', 'left', 'right', 'up'];
  BB.FW = 32; BB.FH = 48;

  function frame(o, dir, f) {
    const g = P.make(32, 48);
    const walk = f === 1 ? 1 : f === 3 ? -1 : 0;
    const bob = walk !== 0 ? -1 : 0;
    const side = dir === 'left';
    // 다리
    if (side) {
      const a = walk * 2;
      leg(g, 13 + a, 38, o, walk < 0 ? 0 : 0);
      leg(g, 16 - a, 38, o, 0, true);
    } else {
      leg(g, 12, 38, o, walk > 0 ? 0 : walk < 0 ? 2 : 0);
      leg(g, 17, 38, o, walk < 0 ? 0 : walk > 0 ? 2 : 0, true);
    }
    const Y = bob;
    // 팔(뒤쪽)
    if (!side) {
      arm(g, 8, 26 + Y + (walk > 0 ? 1 : walk < 0 ? -1 : 0), o, false);
      arm(g, 22, 26 + Y + (walk < 0 ? 1 : walk > 0 ? -1 : 0), o, true);
    }
    // 몸통
    const bw = side ? 10 : 12, bx = side ? 11 : 10;
    P.rect(g, bx, 25 + Y, bw, 14, (x, y) => {
      const k = (x - bx) / bw;
      if (y > 36 + Y && o.skirt) return C.n0;
      return k < 0.18 ? o.coatHi : k > 0.72 ? o.coatLo : o.coat;
    });
    if (o.apron && dir !== 'up') {
      const ax = side ? 11 : 12, aw = side ? 5 : 8;
      P.rect(g, ax, 29 + Y, aw, 10, (x, y) => (y === 29 + Y ? C.c0 : x === ax + aw - 1 ? C.c0 : C.c1));
      if (!side) P.rect(g, 15, 32 + Y, 2, 2, C.r2);
    }
    if (o.belt) P.rect(g, bx, 33 + Y, bw, 1, o.belt);
    if (o.scarf) P.rect(g, bx, 24 + Y, bw, 3, (x) => (x % 3 === 0 ? C.r1 : o.scarf));
    if (o.hood && dir !== 'up') P.rect(g, bx, 24 + Y, bw, 2, o.coatLo);
    // 옆모습 팔(앞)
    if (side) arm(g, 14 + walk, 26 + Y, o, false, true);
    // 머리
    head(g, o, dir, Y);
    P.outline(g);
    return g;
  }
  function leg(g, x, y, o, lift, back) {
    const h = 8 - lift;
    P.rect(g, x, y, 3, h, (xx, yy) => (yy >= y + h - 3 ? (xx === x + 2 ? C.o : o.boot) : back ? o.pantsLo : o.pants));
  }
  function arm(g, x, y, o, dark, side) {
    P.rect(g, x, y, side ? 3 : 2, 8, (xx) => (dark ? o.coatLo : o.coatHi));
    P.rect(g, x, y + 8, side ? 3 : 2, 2, o.skinLo);
  }
  function head(g, o, dir, Y) {
    const cx = 16, cy = 16 + Y;
    if (o.hood) {
      P.ellipse(g, cx, cy, 8.5, 8.5, (x) => (x < cx - 3 ? o.coatHi : x > cx + 4 ? o.coatLo : o.coat));
      if (o.horns) { P.rect(g, 8, cy - 10, 2, 4, C.c0); P.rect(g, 22, cy - 10, 2, 4, C.c0); P.set(g, 7, cy - 11, C.c1); P.set(g, 24, cy - 11, C.c1); }
      if (dir === 'up') return;
      const fx = dir === 'left' ? cx - 2 : cx;
      P.ellipse(g, fx, cy + 2, 5.2, 5, (x, y) => (y < cy - 1 ? C.n0 : o.skinLo));
      const ey = cy + 1, eye = o.glow ? C.y3 : C.n0;
      if (dir === 'left') { P.set(g, fx - 3, ey, eye); }
      else { P.set(g, cx - 2, ey, eye); P.set(g, cx + 2, ey, eye); }
      return;
    }
    P.ellipse(g, cx, cy, 7.5, 7.5, (x, y) => (x > cx + 4 ? o.skinLo : o.skin));
    if (o.horns) { P.rect(g, 8, cy - 9, 2, 4, C.c0); P.rect(g, 22, cy - 9, 2, 4, C.c0); }
    // 머리카락
    const hair = (x, y) => (P.hash(x, y, 3) > 0.8 ? o.hairHi : o.hair);
    if (dir === 'up') {
      P.ellipse(g, cx, cy - 0.5, 8, 8, hair);
      return;
    }
    if (dir === 'left') {
      P.ellipse(g, cx + 1, cy - 2.5, 8, 6, hair);
      P.rect(g, cx + 1, cy - 2, 7, 8, hair);
      P.set(g, 9, cy + 2, o.skinLo); // 코
      P.rect(g, 11, cy, 1, 2, C.n0); // 눈
      P.set(g, 12, cy + 3, o.blush);
    } else {
      P.ellipse(g, cx, cy - 3, 8.5, 6, hair);
      P.rect(g, 8, cy - 3, 2, 7, hair); P.rect(g, 22, cy - 3, 2, 7, hair);
      for (let x = 10; x < 22; x += 3) P.set(g, x, cy + 1 - ((x / 3) % 2), o.hair); // 앞머리
      P.rect(g, 12, cy + 1, 1, 2, C.n0); P.rect(g, 19, cy + 1, 1, 2, C.n0);
      P.set(g, 12, cy + 1, C.n2);
      P.set(g, 11, cy + 4, o.blush); P.set(g, 20, cy + 4, o.blush);
    }
    if (o.hat) { P.rect(g, 8, cy - 9, 16, 3, o.hat); P.rect(g, 11, cy - 12, 10, 3, o.hat); }
  }

  // 시트 등록 + 애니메이션 생성
  BB.buildCharacter = function (scene, key, o) {
    const sheet = P.make(128, 192);
    BB.DIRS.forEach((dir, d) => {
      for (let f = 0; f < 4; f++) {
        let g = frame(o, dir === 'right' ? 'left' : dir, f);
        if (dir === 'right') g = P.mirror(g);
        P.blit(sheet, g, f * 32, d * 48);
      }
    });
    const tex = P.register(scene, key, sheet, 'placeholder-character');
    for (let d = 0; d < 4; d++) for (let f = 0; f < 4; f++) tex.add(d * 4 + f, 0, f * 32, d * 48, 32, 48);
    BB.DIRS.forEach((dir, d) => {
      scene.anims.create({ key: key + '_walk_' + dir, frames: [1, 0, 3, 0].map((f) => ({ key, frame: d * 4 + f })), frameRate: 8, repeat: -1 });
      scene.anims.create({ key: key + '_idle_' + dir, frames: [{ key, frame: d * 4 }], frameRate: 1 });
    });
  };

  const skins = [
    ['#e3b48f', '#b98466'], ['#c99272', '#96624a'], ['#9fb39a', '#6f8670'], ['#b7b0c8', '#857c99'], ['#e0c7a8', '#b39272'],
  ];
  BB.CharacterLooks = {
    player: { skin: '#e8b996', skinLo: '#b9876a', blush: '#d98a7a', hair: C.w1, hairHi: C.w2, coat: C.n2, coatHi: C.n3, coatLo: C.n1, pants: C.w1, pantsLo: C.w0, boot: C.o, apron: true, scarf: C.r2 },
    customer(i) {
      const R = P.rng(100 + i * 13), sk = skins[Math.floor(R() * skins.length)];
      const coats = [[C.t1, C.t2, C.t0], [C.p1, C.p2, C.p0], [C.r1, C.r2, C.r0], [C.s1, C.s2, C.s0], [C.m1, C.m2, C.m0], [C.w2, C.w3, C.w1], [C.n2, C.n3, C.n1]];
      const [coat, coatHi, coatLo] = coats[Math.floor(R() * coats.length)];
      const hood = R() > 0.45;
      return {
        skin: sk[0], skinLo: sk[1], blush: sk[1], hair: [C.w0, C.s3, C.c0, C.r1, C.o][Math.floor(R() * 5)], hairHi: C.s2,
        coat, coatHi, coatLo, pants: C.n1, pantsLo: C.n0, boot: C.w0, hood, glow: hood && R() > 0.5, horns: R() > 0.78,
        belt: R() > 0.5 ? C.w1 : null, skirt: R() > 0.7, hat: !hood && R() > 0.6 ? C.n1 : null,
      };
    },
  };
  BB.CUSTOMER_LOOKS = 8;
})();

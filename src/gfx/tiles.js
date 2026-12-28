// 바닥 · 벽 · 외벽 텍스처 (중간 밀도 쿼터뷰 픽셀아트, 코드 생성 임시 에셋)
(function () {
  const P = BB.px, C = BB.C;
  // 무늬 해시: 가로 3픽셀 덩어리 단위 (1픽셀 노이즈 방지)
  const nz = (x, y, s) => P.hash(Math.floor(x / 3), y, s);
  BB.TexOrigin = BB.TexOrigin || {}; // key -> [ox, oy]  스프라이트 원점(타일 중심 기준)

  const inD = (x, y, cx, cy, hw, hh) => Math.abs(x - cx) / hw + Math.abs(y - cy) / hh <= 1;
  const tileUV = (x, y) => { const X = x + 0.5 - 32, Y = y + 0.5; return [(X / 32 + Y / 16) / 2, (Y / 16 - X / 32) / 2]; };
  const floor = (fn) => { const g = P.make(64, 32); P.fill(g, (x, y) => inD(x, y, 32, 16, 32, 16), (x, y) => fn(x, y, ...tileUV(x, y))); return g; };

  // ── 바닥 ────────────────────────────────────────────────
  const floorWood = (seed) => {
    const R = P.rng(seed), joints = [R(), R(), R(), R()].map((v) => v * 0.7 + 0.15);
    return floor((x, y, u, v) => {
      const b = Math.floor(v * 4), fv = v * 4 - b, n = nz(x, y, seed);
      if (fv < 0.1) return C.w0;
      if (Math.abs(u - joints[b & 3]) < 0.022) return C.w0;
      if (fv > 0.86) return n > 0.4 ? C.w4 : C.w3;
      let c = (b + seed) % 3 === 0 ? C.w3 : C.w2;
      if (n < 0.1) c = C.w1; else if (n > 0.95) c = C.w4;
      return c;
    });
  };
  // 홀: 헤링본(ㅅ자) 호두나무 마루 — 한 칸에 띠 2줄, 띠마다 판재 방향이 엇갈린다
  const floorParquet = (seed) => floor((x, y, u, v) => {
    const band = Math.floor(u * 2), fu = u * 2 - band, odd = band % 2 === 1;
    if (fu < 0.045) return C.w0;                                         // 띠 경계
    const c = odd ? v + u : v - u, K = 5, ci = Math.floor(c * K + 50), fc = c * K + 50 - ci;
    if (fc < 0.12) return C.w1;                                          // 판재 이음매
    const hp = P.hash(ci, band, seed), a = odd ? v - u : v + u;          // a: 판재 길이 방향 (결)
    const g = P.hash(Math.floor(fc * 4), Math.floor(a * 9 + hp * 5), seed + ci);
    let col = hp > 0.62 ? C.w3 : C.w2;
    if (fc > 0.88 && col === C.w2) col = C.w3;                           // 판재 한쪽 모서리 빛
    else if (g > 0.9) col = col === C.w3 ? C.w2 : C.w1;                  // 결
    return col;
  });
  // 화장실: 작은 크림색 타일 + 파란 포인트 타일
  const floorBath = (seed) => floor((x, y, u, v) => {
    const cu = Math.floor(u * 4), cv = Math.floor(v * 4), fu = u * 4 - cu, fv = v * 4 - cv;
    if (fu < 0.1 || fv < 0.1) return C.c0;
    const accent = (cu + cv) % 4 === 0 && (cu - cv + 8) % 4 === 0;
    if (accent) return fu + fv < 0.6 ? C.bl2 : C.bl1;
    return fu + fv < 0.5 && P.hash(cu, cv, seed) > 0.5 ? C.c2 : C.c1;
  });
  // 홀: 회청색 대형 석재 타일 (한 칸에 2×2장) — 장마다 톤이 조금 다르고, 은은한 얼룩 · 밝은 줄눈
  const floorSlate = (seed) => floor((x, y, u, v) => {
    const cu = Math.floor(u * 2), cv = Math.floor(v * 2), fu = u * 2 - cu, fv = v * 2 - cv;
    if (fu < 0.035 || fv < 0.035) return C.sl4;                                  // 줄눈
    if (fu < 0.08 || fv < 0.08) return C.sl3;                                    // 모서리 빛
    if (fu > 0.95 || fv > 0.95) return C.sl0;                                    // 반대쪽 모서리 그림자
    const tone = P.hash(cu, cv, seed), m = P.hash(Math.floor(x / 5), Math.floor(y / 3), seed + cu * 3 + cv);
    let c = tone > 0.66 ? C.sl2 : tone > 0.33 ? C.sl1 : C.sl2;
    if (m > 0.93) c = c === C.sl2 ? C.sl1 : C.sl2;                               // 은은한 얼룩
    if (m < 0.02) c = C.sl3;
    return c;
  });
  const floorKitchen = (seed) => floor((x, y, u, v) => {
    const cu = Math.floor(u * 2), cv = Math.floor(v * 2), fu = u * 2 - cu, fv = v * 2 - cv, n = nz(x, y, seed);
    if (fu < 0.06 || fv < 0.06) return C.n1;
    const dark = (cu + cv) % 2 === 0;
    let c = dark ? C.t1 : C.s3;
    if (n < 0.12) c = dark ? C.t0 : C.s2;
    if (n > 0.95) c = dark ? C.t2 : C.s4;
    if (fv < 0.16 && n > 0.5) c = dark ? C.t2 : C.s4;
    if (!dark && Math.abs(fu - fv - 0.25) < 0.05 && fu < 0.6) c = C.s4;   // 광택
    return c;
  });
  const floorStone = (seed, mossy) => floor((x, y, u, v) => {
    const row = Math.floor(v * 2), cu = u * 2 + (row % 2 ? 0.5 : 0), cell = Math.floor(cu), fu = cu - cell, fv = v * 2 - row, n = nz(x, y, seed);
    if (fu < 0.07 || fv < 0.08) return mossy && n > 0.55 ? (n > 0.8 ? C.m2 : C.m1) : C.n1;
    const h = P.hash(cell, row, seed + 7);
    let c = h < 0.33 ? C.s1 : h < 0.75 ? C.s2 : C.t1;
    if (n < 0.12) c = C.s0; else if (n > 0.92) c = C.s3;
    return c;
  });
  // 바깥 돌길: 둥근 자갈 + 틈새 이끼
  const floorCobble = (seed) => floor((x, y, u, v) => {
    const n = nz(x, y, seed), su = u * 5, sv = v * 5;
    let best = 9, second = 9, id = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const cu = Math.floor(su) + a, cv = Math.floor(sv) + b;
      const pu = cu + 0.2 + P.hash(cu, cv, seed) * 0.6, pv = cv + 0.2 + P.hash(cv, cu, seed + 1) * 0.6;
      const d = Math.hypot(su - pu, sv - pv);
      if (d < best) { second = best; best = d; id = P.hash(cu, cv, 9); } else if (d < second) second = d;
    }
    if (second - best < 0.12) return n > 0.6 ? C.m1 : C.n0;
    let c = id < 0.4 ? C.s1 : id < 0.8 ? C.s2 : C.t1;
    if (best < 0.22 && n > 0.4) c = id < 0.4 ? C.s2 : C.s3;
    if (n < 0.06) c = C.s0;
    return c;
  });
  const floorGrass = (seed) => floor((x, y) => {
    const n = nz(x, y, seed), m = P.hash(x >> 2, y >> 1, seed + 3);
    if (n > 0.93) return C.m3;
    if (n > 0.8) return C.m2;
    if (m < 0.2) return C.t0;
    return n < 0.25 ? C.m0 : C.m1;
  });
  const rugTile = (mask) => {
    const g = P.make(64, 32);
    P.fill(g, (x, y) => inD(x, y, 32, 16, 30, 15), (x, y) => {
      const [u, v] = tileUV(x, y), n = nz(x, y, 31);
      const e = Math.min(mask & 1 ? u : 1, mask & 2 ? 1 - u : 1, mask & 4 ? v : 1, mask & 8 ? 1 - v : 1);
      if (e < 0.08) return C.n1;                       // 남색 테두리
      if (e < 0.12) return C.c0;                       // 크림 선
      if (e < 0.2) return n > 0.85 ? C.bl1 : C.bl0;
      const k = (Math.floor(u * 8) + Math.floor(v * 8)) % 2;
      return k ? (n > 0.85 ? C.r2 : C.r1) : n > 0.9 ? C.p1 : C.r1;
    });
    return g;
  };
  const edgeSlab = (side, outdoor) => {
    const g = P.make(64, 48);
    const col = (x, y, s, dark) => {
      if (s < 0.14) return outdoor ? (dark ? C.m0 : C.m1) : dark ? C.w1 : C.w2;
      const n = nz(x, y, 5);
      if (y % 5 === 0 || n < 0.06) return C.n0;
      return outdoor ? (dark ? C.w0 : C.w1) : dark ? (n > 0.7 ? C.s1 : C.s0) : n > 0.7 ? C.s2 : C.s1;
    };
    P.box(g, { cx: 32, by: 32, hw: 32, hh: 16, h: 14,
      left: side === 'l' ? (x, y, t, s) => col(x, y, s) : null,
      right: side === 'r' ? (x, y, t, s) => col(x, y, s, true) : null });
    return g;
  };

  // ── 벽 ──────────────────────────────────────────────────
  // style: stone(주방/집) | paper(홀: 검붉은 벽지 + 나무 징두리) | facade(바깥 건물: 회벽 + 목조 + 지붕)
  // deco: window | door | shelf | frame | null  (L: +v 쪽을 보는 면, R: +u 쪽 면)
  function wallBlock(seed, style, h, decoL, decoR) {
    const H = h + 32, g = P.make(64, H);
    const R = P.rng(seed), vines = [];
    for (let i = 0; i < 3; i++) if (R() > (style === 'paper' ? 0.85 : 0.45) && style !== 'tile') vines.push({ t: R() * 0.9 + 0.05, len: 0.2 + R() * 0.5, side: R() > 0.5 ? 'L' : 'R' });
    const face = (side, dark) => (x, y, t, s) => {
      const deco = side === 'L' ? decoL : decoR, sy = s * h, n = nz(x, y, seed);
      const d = decoPix(deco, x, y, t, sy, h, n, seed, style);
      if (d) return d;
      for (const vn of vines) if (vn.side === side && Math.abs(t - vn.t) < 0.03 + (P.hash(Math.floor(sy), 3, seed) > 0.7 ? 0.03 : 0) && s < vn.len) return n > 0.5 ? C.m2 : C.m1;
      if (style === 'paper') return paperCol(x, y, t, sy, h, dark, n);
      if (style === 'facade') return facadeCol(x, y, t, sy, h, dark, n, seed);
      if (style === 'tile') return tileCol(x, y, t, sy, h, dark, n);
      return stoneCol(x, y, t, sy, dark, n, seed);
    };
    P.box(g, { cx: 32, by: H - 16, hw: 32, hh: 16, h, left: face('L', false), right: face('R', true),
      top: (x, y, u, v) => {
        const n = nz(x, y, seed + 2);
        if (style === 'paper') return u < 0.08 || v < 0.08 || u > 0.92 || v > 0.92 ? C.w4 : (u * 4) % 1 < 0.1 ? C.w2 : n > 0.9 ? C.w4 : C.w3;
        if (style === 'facade') return n > 0.85 ? C.n3 : C.n2;
        if (style === 'tile') return u < 0.08 || v < 0.08 || u > 0.92 || v > 0.92 ? C.c1 : C.c0;
        if (u < 0.06 || v < 0.06 || u > 0.94 || v > 0.94) return C.s2;
        return n > 0.93 ? C.s2 : n < 0.08 ? C.m0 : C.s1;
      },
      hi: style === 'paper' ? C.w5 : style === 'facade' ? C.n3 : style === 'tile' ? C.c2 : C.s3, edge: C.o });
    return g;
  }
  // 장식 높이: 창문은 징두리판(벽 60%)보다 위, 외벽은 처마 아래 · 가로 들보 사이
  function decoPix(deco, x, y, t, sy, h, n, seed, style) {
    if (!deco) return null;
    const [wy0, wy1] = style === 'facade' ? [23, 55] : [9, 41], wh = wy1 - wy0;
    if ((deco === 'window' || deco === 'litwindow') && t > 0.24 && t < 0.76 && sy >= wy1 && sy < wy1 + 3) {   // 창턱
      return sy < wy1 + 1 ? C.w4 : C.w2;
    }
    if (deco === 'window' && t > 0.28 && t < 0.72 && sy > wy0 && sy < wy1) {
      const tt = (t - 0.28) / 0.44, ss = (sy - wy0) / wh;
      if (ss < 0.22 && Math.abs(tt - 0.5) > Math.sqrt(Math.max(0, 0.25 - ((0.22 - ss) / 0.22) ** 2 * 0.25))) return null;
      if (tt < 0.1 || tt > 0.9 || ss > 0.92) return C.w1;
      if (Math.abs(tt - 0.5) < 0.06 || Math.abs(ss - 0.52) < 0.04) return C.w2;
      return n > 0.8 ? C.t4 : ss < 0.5 ? C.t3 : C.t2;
    }
    if (deco === 'litwindow' && t > 0.28 && t < 0.72 && sy > wy0 && sy < wy1) {
      const tt = (t - 0.28) / 0.44, ss = (sy - wy0) / wh;
      if (tt < 0.1 || tt > 0.9 || ss < 0.07 || ss > 0.92) return C.w1;
      if (Math.abs(tt - 0.5) < 0.06 || Math.abs(ss - 0.5) < 0.04) return C.w1;
      return n > 0.8 ? C.y3 : ss < 0.5 ? C.y2 : C.y1; // 따뜻한 창문 불빛
    }
    // 문: 벽 한 칸 거의 전체 폭 · 높이 74 (캐릭터 64px). style 별로 다른 문짝
    //   paper/facade = 정문: 위 유리창 두 칸 + 아래 판넬 + 황동 손잡이 · stone = 후문: 판자 + 쇠띠 + 철판
    //   wcdoor = 화장실: 좁은 남색 문 + 표지판
    if ((deco === 'door' || deco === 'wcdoor') && t > 0.06 && t < 0.94 && sy > h - 74) {
      const tt = (t - 0.06) / 0.88, ss = (sy - (h - 74)) / 74, wc = deco === 'wcdoor';
      if (ss < 0.1 && Math.abs(tt - 0.5) > Math.sqrt(Math.max(0, 0.25 - ((0.1 - ss) / 0.1) ** 2 * 0.25))) return null;   // 위쪽 둥근 아치
      const fo = wc ? 0.16 : 0.05, fi = wc ? 0.24 : 0.13;                    // 화장실 문은 좁게 (문틀이 넓다)
      if (wc && (tt < fo || tt > 1 - fo)) return null;
      if (tt < fo || tt > 1 - fo) return C.w0;                               // 문틀 바깥선
      if (tt < fi || tt > 1 - fi || ss < 0.05) return n > 0.8 ? C.w3 : C.w2; // 문틀
      if (ss > 0.965) return C.w1;                                           // 문지방
      const it = (tt - fi) / (1 - 2 * fi);                                   // 문짝 안쪽 좌표 0~1
      if (wc) {
        if (it < 0.06 || it > 0.94) return C.bl0;
        if (ss > 0.22 && ss < 0.36 && it > 0.22 && it < 0.78) {             // 표지판: 크림 바탕에 두 사람
          const px = (it - 0.22) / 0.56, py = (ss - 0.22) / 0.14;
          if (px < 0.08 || px > 0.92 || py < 0.12 || py > 0.88) return C.k2;
          const fig = (cx) => (Math.abs(px - cx) < 0.06 && py < 0.38) || (Math.abs(px - cx) < 0.1 && py > 0.45 && py < 0.8);
          if (fig(0.3)) return C.n2; if (fig(0.7)) return C.r2;
          return C.c2;
        }
        if (it > 0.74 && it < 0.86 && Math.abs(ss - 0.56) < 0.025) return C.k2;  // 손잡이
        if (Math.abs(ss - 0.5) < 0.012 || (ss > 0.62 && (it < 0.14 || it > 0.86))) return C.bl0;
        return n > 0.88 ? C.bl2 : C.bl1;
      }
      if (style === 'stone') {
        if (ss > 0.82) return Math.floor(it * 8) % 4 === 0 && Math.abs(ss - 0.86) < 0.02 ? C.k2 : n > 0.85 ? C.k1 : C.k0;   // 철판 + 리벳
        if (Math.abs(ss - 0.3) < 0.022 || Math.abs(ss - 0.66) < 0.022) return C.k0;   // 쇠띠
        if (it > 0.76 && it < 0.86 && Math.abs(ss - 0.52) < 0.03) return C.k2;        // 쇠 손잡이
        const pl = Math.floor(it * 4);
        return it * 4 - pl < 0.12 ? C.w1 : n > 0.85 ? C.w3 : C.w2;
      }
      // 정문
      if (it < 0.05 || it > 0.95 || Math.abs(it - 0.5) < 0.03) return C.w1;           // 문짝 테두리 · 가운데 이음
      if (ss > 0.12 && ss < 0.5) {                                                     // 유리창 두 칸
        const gi = it < 0.5 ? (it - 0.1) / 0.36 : (it - 0.54) / 0.36;
        if (gi < 0 || gi > 1 || ss < 0.15 || ss > 0.47) return C.w2;
        if (Math.abs(ss - 0.31) < 0.012) return C.w2;                                   // 창살
        return gi + (ss - 0.15) * 1.6 < 0.35 ? C.t4 : ss < 0.31 ? C.t3 : C.t2;         // 유리 (빛 반사)
      }
      if (ss > 0.56 && ss < 0.9) {                                                     // 아래 판넬
        const pi = it < 0.5 ? (it - 0.1) / 0.36 : (it - 0.54) / 0.36, ps = (ss - 0.56) / 0.34;
        if (pi > 0 && pi < 1 && ps > 0.06 && ps < 0.94) return pi < 0.1 || ps < 0.12 ? C.w5 : pi > 0.9 || ps > 0.88 ? C.w2 : C.w4;
      }
      if (Math.abs(it - 0.5) < 0.1 && Math.abs(ss - 0.53) < 0.025 && Math.abs(it - 0.5) > 0.04) return C.y2;   // 황동 손잡이 한 쌍
      return n > 0.88 ? C.w4 : C.w3;
    }
    if (deco === 'mirror' && t > 0.26 && t < 0.74 && sy > 10 && sy < 40) {   // 세면대 위 거울
      const tt = (t - 0.26) / 0.48, ss = (sy - 10) / 30;
      if (tt < 0.08 || tt > 0.92 || ss < 0.06 || ss > 0.94) return C.k2;
      const r = tt * 0.6 + ss;
      return Math.abs(r - 0.45) < 0.06 || Math.abs(r - 0.62) < 0.03 ? C.c2 : ss < 0.5 ? C.t4 : C.s4;
    }
    if (deco === 'shelf' && t > 0.15 && t < 0.85 && sy > 18 && sy < 38) {
      const ss = sy - 18;
      if (ss > 18) return C.w2;
      if (ss > 16) return C.w4;
      const j = Math.floor(t * 10), hj = P.hash(j, 1, seed);
      if (ss > 16 - (6 + hj * 6) && hj > 0.25) return [C.t2, C.r2, C.y1, C.p2, C.m2][j % 5];
      return C.n0;
    }
    if (deco === 'frame' && t > 0.3 && t < 0.7 && sy > 13 && sy < 37) { // 액자 (홀 벽)
      const tt = (t - 0.3) / 0.4, ss = (sy - 13) / 24;
      if (tt < 0.1 || tt > 0.9 || ss < 0.1 || ss > 0.9) return n > 0.6 ? C.y1 : C.y0;
      if (Math.hypot(tt - 0.5, (ss - 0.45) * 1.2) < 0.18) return n > 0.5 ? C.r2 : C.r3; // 쓴꽃 그림
      return ss > 0.6 ? C.n1 : C.n2;
    }
    return null;
  }
  function stoneCol(x, y, t, sy, dark, n, seed) {
    if (sy < 3) return dark ? C.s2 : C.s3;
    if (sy > 5 && sy < 10) return sy < 6.2 ? C.w0 : n > 0.8 ? C.w3 : C.w2;
    const row = Math.floor((sy - 10) / 7), ct = t * 4 + (row % 2 ? 0.125 : 0), ci = Math.floor(ct);
    if ((sy - 10) % 7 < 1 || ct - ci < 0.05) return C.n0;
    const hb = P.hash(ci, row, seed);
    let c = dark ? (hb > 0.6 ? C.s1 : C.s0) : hb > 0.6 ? C.s2 : C.s1;
    if (hb > 0.88) c = dark ? C.t0 : C.t1;
    if (n > 0.93) c = dark ? C.s2 : C.s3;
    if (sy > 50 && n < (sy - 50) / 22) c = n < 0.18 ? C.m1 : C.m0;
    return c;
  }
  function paperCol(x, y, t, sy, h, dark, n) {
    const wain = h * 0.6;
    if (sy < 3) return dark ? C.w3 : C.w4;
    if (sy > wain) { // 나무 징두리 판넬
      if (sy < wain + 2) return C.y0;
      const pt = (t * 3) % 1;
      if (pt < 0.07 || sy > h - 3) return dark ? C.w0 : C.w1;
      return dark ? C.w1 : n > 0.85 ? C.w3 : C.w2;
    }
    if (sy > 6 && sy < 8) return C.y0;
    const stripe = Math.floor(t * 16) % 2;
    let c = stripe ? (dark ? C.r0 : C.r1) : dark ? '#4a141b' : '#6e1f25';
    if (n > 0.94) c = dark ? C.r1 : C.r2;
    return c;
  }
  // 화장실 벽: 위는 크림 타일, 허리 아래는 파란 타일, 사이에 파란 띠
  function tileCol(x, y, t, sy, h, dark, n) {
    const band = h * 0.55;
    if (sy < 3) return dark ? C.c0 : C.c1;
    if (Math.abs(sy - band) < 2) return dark ? C.n1 : C.bl0;
    const tw = sy > band ? 7 : 8, row = Math.floor(sy / tw), k = (t * 8 + (row % 2) * 0.5) % 1;
    if (sy % tw < 1 || k < 0.07) return sy > band ? C.n1 : C.c0;
    if (sy > band) return dark ? C.bl0 : n > 0.85 ? C.bl2 : C.bl1;
    return dark ? (n > 0.85 ? C.c1 : C.c0) : n > 0.85 ? C.c2 : C.c1;
  }
  // 회벽 색 (n: 가로 3픽셀 결 무늬값). 외벽 타일과 타이틀 배경 건물이 같이 쓴다
  BB.plaster = (n, dark) => (dark ? (n > 0.8 ? C.c0 : '#8a7a5c') : n > 0.85 ? C.c1 : n < 0.06 ? C.m1 : C.c0);
  function facadeCol(x, y, t, sy, h, dark, n, seed) {
    if (sy < 16) { // 지붕 처마 (슬레이트)
      const row = Math.floor(sy / 4), k = (t * 8 + (row % 2) * 0.5) % 1;
      if (sy % 4 < 1 || k < 0.08) return C.o;
      return dark ? (n > 0.7 ? C.n2 : C.n1) : n > 0.7 ? C.n3 : C.n2;
    }
    if (sy < 19) return C.w0;
    if (sy > h - 10) return dark ? C.s0 : n > 0.6 ? C.s2 : C.s1; // 돌 기단
    const beam = Math.abs(t - 0.02) < 0.04 || Math.abs(t - 0.98) < 0.04 || Math.abs(sy - h * 0.55) < 1.5;
    if (beam) return dark ? C.w0 : C.w1;
    return BB.plaster(n, dark);
  }


  // ── 칸막이 벽 v2: 두께가 보이는 얇은 벽 + 어두운 나무 윗장식 + 걸레받이 ──
  // mask: 1 위(-v) · 2 오른쪽(+u) · 4 아래(+v) · 8 왼쪽(-u) 이웃과 이어짐. 끊긴 쪽은 마구리(끝단)로 마감
  function innerWall(mask) {
    const h = 56, H = h + 40, g = P.make(64, H), ox = 32, oy = H - 32;
    const a = 0.33, b = 0.67;
    const face = (x, y, f, t, s) => {
      const sy = s * h, dark = f.nu > f.nv, n = nz(x, y, 7);
      if (sy > h - 5) return sy > h - 1.5 ? C.o : dark ? C.w0 : C.w1;          // 걸레받이
      return paperCol(x, y, t, sy, h, dark, n);
    };
    const cap = (x, y, u, v) => (nz(x, y, 9) > 0.9 ? C.w3 : C.w2);
    const capSide = (x, y, f) => (f.nu > f.nv ? C.w0 : C.w1);
    const piece = (u0, v0, u1, v1) => {
      P.prism(g, { ox, oy, pts: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], z0: 0, z1: h - 4, side: face });
      P.prism(g, { ox, oy, pts: [[u0 - 0.03, v0 - 0.03], [u1 + 0.03, v0 - 0.03], [u1 + 0.03, v1 + 0.03], [u0 - 0.03, v1 + 0.03]], z0: h - 4, z1: h, top: cap, side: capSide });
    };
    // 뒤 → 앞 순서로 그려 겹침을 맞춘다
    if (mask & 1) piece(a, 0, b, a);
    if (mask & 8) piece(0, a, a, b);
    piece(a, a, b, b);
    if (mask & 2) piece(b, a, 1, b);
    if (mask & 4) piece(a, b, b, 1);
    // 끝단(이웃 없는 쪽)에 세운 기둥: 살짝 굵고 밝은 나무
    if (mask === 0 || [1, 2, 4, 8].includes(mask)) P.prism(g, { ox, oy, pts: [[a - 0.04, a - 0.04], [b + 0.04, a - 0.04], [b + 0.04, b + 0.04], [a - 0.04, b + 0.04]], z0: 0, z1: h + 3, top: C.w3, side: (x, y, f, t, s) => (s < 0.06 ? C.w4 : f.nu > f.nv ? C.w1 : C.w2) });
    P.outline(g);
    return g;
  }

  // ── 등록 ────────────────────────────────────────────────
  BB.buildTiles = function (scene) {
    const reg = (key, g, oy) => { P.register(scene, key, g, 'placeholder-tile'); BB.TexOrigin[key] = [0.5, oy != null ? oy : (g.h - 16) / g.h]; };
    for (let i = 0; i < 4; i++) {
      reg('floor_wood' + i, floorWood(11 + i), 0.5);
      reg('floor_kitchen' + i, floorKitchen(21 + i), 0.5);
      reg('floor_parquet' + i, floorParquet(61 + i), 0.5);
      reg('floor_slate' + i, floorSlate(81 + i), 0.5);
      reg('floor_bath' + i, floorBath(71 + i), 0.5);
      reg('floor_stone' + i, floorStone(31 + i, i % 2 === 0), 0.5);
      reg('floor_cobble' + i, floorCobble(41 + i), 0.5);
      reg('floor_grass' + i, floorGrass(51 + i), 0.5);
    }
    for (let m = 0; m < 16; m++) reg('rug' + m, rugTile(m), 0.5);
    reg('edge_l', edgeSlab('l'), 18 / 48); reg('edge_r', edgeSlab('r'), 18 / 48);
    reg('edge_lo', edgeSlab('l', true), 18 / 48); reg('edge_ro', edgeSlab('r', true), 18 / 48);
    const styles = { stone: 80, paper: 80, part: 44, facade: 84, tile: 80 };  // 64px 캐릭터 기준 벽 높이
    for (const st in styles) {
      const style = st === 'part' ? 'paper' : st, h = styles[st];
      for (let i = 0; i < 3; i++) reg(`wall_${st}${i}`, wallBlock(60 + i * 7 + h, style, h, null, null));
      for (const deco of ['window', 'litwindow', 'shelf', 'door', 'frame', 'wcdoor', 'mirror']) {
        reg(`wall_${st}_${deco}L`, wallBlock(80 + h, style, h, deco, null));
        reg(`wall_${st}_${deco}R`, wallBlock(81 + h, style, h, null, deco));
      }
    }
    for (let m = 0; m < 16; m++) { const g = innerWall(m); P.register(scene, 'iwall' + m, g, 'placeholder-tile'); BB.TexOrigin['iwall' + m] = [0.5, (g.h - 16) / g.h]; }
  };
})();

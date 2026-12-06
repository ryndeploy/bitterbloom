// 바닥·벽·가구 텍스처 생성 (중간 밀도 쿼터뷰 픽셀아트, 임시 에셋)
(function () {
  const P = BB.px, C = BB.C;
  BB.TexOrigin = {}; // key -> [ox, oy]  (스프라이트 원점: 타일 중심에 맞춤)

  const inD = (x, y, cx, cy, hw, hh) => Math.abs(x - cx) / hw + Math.abs(y - cy) / hh <= 1;
  const tileUV = (x, y) => { const X = x + 0.5 - 32, Y = y + 0.5; return [(X / 32 + Y / 16) / 2, (Y / 16 - X / 32) / 2]; };
  const dith = (x, y, a, b, p, s) => (P.hash(x, y, s) < p ? b : a);

  // ── 바닥 ────────────────────────────────────────────────
  function floorWood(seed) {
    const g = P.make(64, 32), R = P.rng(seed);
    const joints = [R(), R(), R(), R()].map((v) => v * 0.7 + 0.15);
    P.fill(g, (x, y) => inD(x, y, 32, 16, 32, 16), (x, y) => {
      const [u, v] = tileUV(x, y), b = Math.floor(v * 4), fv = v * 4 - b, n = P.hash(x, y, seed);
      if (fv < 0.1) return C.w0;
      if (Math.abs(u - joints[b & 3]) < 0.022) return C.w0;
      if (fv > 0.86) return n > 0.4 ? C.w4 : C.w3;
      let c = (b + seed) % 3 === 0 ? C.w3 : C.w2;
      if (n < 0.1) c = C.w1; else if (n > 0.95) c = C.w4;
      if (P.hash(Math.floor(u * 22), b, seed) > 0.93) c = C.w1; // 옹이/얼룩
      return c;
    });
    return g;
  }
  function floorStone(seed, mossy) {
    const g = P.make(64, 32);
    P.fill(g, (x, y) => inD(x, y, 32, 16, 32, 16), (x, y) => {
      const [u, v] = tileUV(x, y), row = Math.floor(v * 2), off = row % 2 ? 0.5 : 0;
      const cu = u * 2 + off, cell = Math.floor(cu), fu = cu - cell, fv = v * 2 - row, n = P.hash(x, y, seed);
      if (fu < 0.07 || fv < 0.08) return mossy && n > 0.55 ? (n > 0.8 ? C.m2 : C.m1) : C.n1;
      const h = P.hash(cell, row, seed + 7);
      let c = h < 0.33 ? C.s1 : h < 0.75 ? C.s2 : C.t1;
      if (n < 0.12) c = C.s0; else if (n > 0.92) c = C.s3;
      if (fu > 0.9 || fv > 0.9) c = C.s0;
      if (fv < 0.18 && fu > 0.1 && n > 0.5) c = C.s3; // 윗모서리 하이라이트
      return c;
    });
    return g;
  }
  function rugTile(mask) { // mask 비트: 1=-u 가장자리 2=+u 4=-v 8=+v
    const g = P.make(64, 32);
    P.fill(g, (x, y) => inD(x, y, 32, 16, 30, 15), (x, y) => {
      const [u, v] = tileUV(x, y), n = P.hash(x, y, 31);
      const e = Math.min(mask & 1 ? u : 1, mask & 2 ? 1 - u : 1, mask & 4 ? v : 1, mask & 8 ? 1 - v : 1);
      if (e < 0.08) return C.r0;
      if (e < 0.16) return n > 0.3 ? C.y0 : C.r0;
      if (e < 0.22) return C.r0;
      const k = (Math.floor(u * 8) + Math.floor(v * 8)) % 2;
      return k ? (n > 0.85 ? C.r2 : C.r1) : n > 0.9 ? C.p1 : C.r1;
    });
    return g;
  }
  // 바닥 앞단면(잘린 단면) — 쿼터뷰 컷어웨이 테두리
  function edgeSlab(side) {
    const g = P.make(64, 48);
    P.box(g, {
      cx: 32, by: 32, hw: 32, hh: 16, h: 14,
      left: side === 'l' ? (x, y, t, s) => slabCol(x, y, s) : null,
      right: side === 'r' ? (x, y, t, s) => slabCol(x, y, s, true) : null,
    });
    return g;
  }
  const slabCol = (x, y, s, dark) => {
    if (s < 0.14) return dark ? C.w1 : C.w2;
    const n = P.hash(x, y, 5);
    if ((y % 5 === 0) || n < 0.06) return C.n0;
    return dark ? (n > 0.7 ? C.s1 : C.s0) : n > 0.7 ? C.s2 : C.s1;
  };

  // ── 벽 블록 ─────────────────────────────────────────────
  // face: 'L'(+y 쪽을 보는 면) 또는 'R'(+x 쪽). deco: null | 'window' | 'door' | 'shelf'
  function wallBlock(seed, decoL, decoR) {
    const H = 96, g = P.make(64, H), h = 64;
    const vines = [];
    const R = P.rng(seed);
    for (let i = 0; i < 3; i++) if (R() > 0.45) vines.push({ t: R() * 0.9 + 0.05, len: 0.2 + R() * 0.5, side: R() > 0.5 ? 'L' : 'R' });
    const face = (side, dark) => (x, y, t, s) => {
      const deco = side === 'L' ? decoL : decoR;
      const sy = s * h, n = P.hash(x, y, seed);
      // 장식: 창문 / 문 / 선반
      if (deco === 'window' && t > 0.3 && t < 0.72 && sy > 14 && sy < 44) {
        const tt = (t - 0.3) / 0.42, ss = (sy - 14) / 30;
        const arch = ss < 0.25 && Math.abs(tt - 0.5) > Math.sqrt(Math.max(0, 0.25 - (0.25 - ss) ** 2 * 4)) ;
        if (arch) return wallCol(x, y, t, sy, dark, n, seed);
        if (tt < 0.1 || tt > 0.9 || ss > 0.88) return C.w1;
        if (Math.abs(tt - 0.5) < 0.06 || Math.abs(ss - 0.5) < 0.05) return C.w2;
        return n > 0.78 ? C.t4 : ss < 0.5 ? C.t3 : C.t2;
      }
      if (deco === 'door' && t > 0.24 && t < 0.78 && sy > 12) {
        const tt = (t - 0.24) / 0.54, ss = (sy - 12) / (h - 12);
        if (ss < 0.18 && Math.abs(tt - 0.5) > Math.sqrt(Math.max(0, 0.25 - (0.18 - ss) ** 2 * 7.7))) return wallCol(x, y, t, sy, dark, n, seed);
        if (tt < 0.08 || tt > 0.92) return C.w0;
        if (Math.abs(ss - 0.3) < 0.025 || Math.abs(ss - 0.78) < 0.025) return C.k0;
        if (tt > 0.74 && tt < 0.8 && Math.abs(ss - 0.55) < 0.03) return C.y2;
        const pl = Math.floor(tt * 4);
        return (tt * 4 - pl) < 0.12 ? C.w1 : n > 0.85 ? C.w4 : C.w3;
      }
      if (deco === 'shelf' && t > 0.15 && t < 0.85 && sy > 18 && sy < 40) {
        const ss = sy - 18;
        if (ss > 18) return C.w2;
        if (ss > 16) return C.w4;
        const j = Math.floor(t * 10);
        const hj = P.hash(j, 1, seed);
        if (ss > 16 - (6 + hj * 6) && hj > 0.25) return [C.t2, C.r2, C.y1, C.p2, C.m2][j % 5];
        return C.n0;
      }
      // 덩굴
      for (const vn of vines) if (vn.side === side && Math.abs(t - vn.t) < 0.03 + (P.hash(Math.floor(sy), 3, seed) > 0.7 ? 0.03 : 0) && s < vn.len) return n > 0.5 ? C.m2 : C.m1;
      return wallCol(x, y, t, sy, dark, n, seed);
    };
    P.box(g, {
      cx: 32, by: H - 16, hw: 32, hh: 16, h,
      left: face('L', false), right: face('R', true),
      top: (x, y, u, v) => { const n = P.hash(x, y, seed + 2); if (u < 0.06 || v < 0.06 || u > 0.94 || v > 0.94) return C.s2; return n > 0.93 ? C.s2 : n < 0.08 ? C.m0 : C.s1; },
      hi: C.s4, edge: C.s0,
    });
    return g;
  }
  function wallCol(x, y, t, sy, dark, n, seed) {
    if (sy < 3) return dark ? C.s2 : C.s3; // 윗돌
    if (sy > 5 && sy < 10) { // 나무 들보
      if (sy < 6.2) return C.w0;
      return n > 0.8 ? C.w3 : C.w2;
    }
    const row = Math.floor((sy - 10) / 7), off = row % 2 ? 0.125 : 0;
    const ct = t * 4 + off, ci = Math.floor(ct);
    if ((sy - 10) % 7 < 1 || ct - ci < 0.05) return C.n0;
    const hb = P.hash(ci, row, seed);
    let c = dark ? (hb > 0.6 ? C.s1 : C.s0) : hb > 0.6 ? C.s2 : C.s1;
    if (hb > 0.88) c = dark ? C.t0 : C.t1;
    if (n > 0.93) c = dark ? C.s2 : C.s3;
    if (sy > 50 && n < (sy - 50) / 22) c = n < 0.18 ? C.m1 : C.m0; // 바닥 이끼
    return c;
  }

  // ── 가구 ────────────────────────────────────────────────
  const B = (H) => ({ g: P.make(64, H), by: H - 16 });
  const woodSide = (dark) => (x, y, t, s) => {
    const n = P.hash(x, y, 9);
    if (s < 0.14) return dark ? C.w2 : C.w4;
    if (t < 0.06 || t > 0.94 || s > 0.9) return dark ? C.w0 : C.w1;
    if (Math.abs(t - 0.5) < 0.03) return dark ? C.w0 : C.w1;
    return dark ? (n > 0.8 ? C.w2 : C.w1) : n > 0.85 ? C.w3 : C.w2;
  };
  const woodTop = (x, y, u, v) => {
    const n = P.hash(x, y, 4), b = Math.floor(u * 4);
    if (u * 4 - b < 0.08) return C.w2;
    return n > 0.9 ? C.w5 : n < 0.08 ? C.w3 : C.w4;
  };
  const stoneSide = (dark) => (x, y, t, s) => {
    const n = P.hash(x, y, 12), row = Math.floor(s * 3), ct = t * 3 + (row % 2) * 0.5;
    if (s * 3 - row < 0.12 || ct - Math.floor(ct) < 0.07) return C.n0;
    const hb = P.hash(Math.floor(ct), row, 3);
    return dark ? (hb > 0.5 ? C.s1 : C.s0) : hb > 0.5 ? C.s2 : C.s1;
  };

  const F = {
    counter() {
      const { g, by } = B(70);
      P.box(g, { cx: 32, by, hw: 31, hh: 15.5, h: 22, top: woodTop, left: woodSide(false), right: woodSide(true), hi: C.w5, edge: C.w1 });
      return g;
    },
    pantry() {
      const { g, by } = B(96);
      const jar = (x, y, t, s, dark) => {
        const n = P.hash(x, y, 21), sh = Math.floor(s * 4), fs = s * 4 - sh;
        if (t < 0.07 || t > 0.93) return dark ? C.w0 : C.w2;
        if (fs > 0.86) return dark ? C.w1 : C.w3;
        const j = Math.floor(t * 7), hj = P.hash(j, sh, 2);
        if (!dark && fs > 0.35 && hj > 0.2) {
          const col = [C.r2, C.t2, C.y1, C.m2, C.p2, C.c0][(j + sh) % 6];
          return t * 7 - j < 0.2 ? C.n0 : fs < 0.45 ? C.k1 : n > 0.8 ? C.c1 : col;
        }
        return dark ? C.w0 : C.n0;
      };
      P.box(g, { cx: 32, by, hw: 27, hh: 13.5, h: 50, top: woodTop, left: (x, y, t, s) => jar(x, y, t, s, false), right: (x, y, t, s) => jar(x, y, t, s, true), hi: C.w5, edge: C.w1 });
      P.outline(g);
      return g;
    },
    cutting() {
      const g = F.counter(), by = 54, ty = by - 22;
      // 도마 + 칼 + 채소 조각
      P.poly(g, [[22, ty - 6], [40, ty + 3], [34, ty + 6], [16, ty - 3]], (x, y) => (P.hash(x, y, 8) > 0.85 ? C.c1 : C.c0));
      P.line(g, 16, ty - 3, 34, ty + 6, C.w3);
      P.line(g, 40, ty - 2, 50, ty + 3, C.k2); P.line(g, 39, ty - 1, 49, ty + 4, C.k1); P.line(g, 36, ty - 4, 39, ty - 2, C.w1);
      [[24, ty - 1, C.m2], [27, ty, C.m3], [29, ty + 1, C.r3], [21, ty - 3, C.y1]].forEach(([x, y, c]) => { P.set(g, x, y, c); P.set(g, x + 1, y, c); });
      return g;
    },
    pot() {
      const { g, by } = B(80);
      P.box(g, { cx: 32, by, hw: 29, hh: 14.5, h: 12, top: (x, y) => (P.hash(x, y, 1) > 0.7 ? C.s2 : C.s1), left: stoneSide(false), right: stoneSide(true), hi: C.s3 });
      // 아궁이 불
      P.fill(g, (x, y) => x > 14 && x < 26 && y > by - 4 && y < by + 6 && Math.abs(x - 20) + Math.abs(y - by - 3) < 7, (x, y) => (P.hash(x, y, 4) > 0.6 ? C.f2 : C.f1));
      const cy = by - 20;
      P.ellipse(g, 32, cy + 4, 17, 12, (x, y) => (x < 27 ? C.k1 : x > 40 ? C.o : C.k0));
      P.ellipse(g, 32, cy - 3, 16, 6, C.k0);
      P.ellipse(g, 32, cy - 3, 13, 4.5, (x, y) => { const n = P.hash(x, y, 6); return n > 0.88 ? C.y2 : n > 0.6 ? C.w4 : C.w3; });
      P.set(g, 28, cy - 4, C.c1); P.set(g, 35, cy - 2, C.c1); P.set(g, 31, cy - 3, C.m3);
      P.rect(g, 13, cy + 1, 3, 2, C.k1); P.rect(g, 48, cy + 1, 3, 2, C.k0);
      P.outline(g);
      return g;
    },
    oven() {
      const { g, by } = B(84);
      const brick = (dark) => (x, y, t, s) => {
        const row = Math.floor(y / 3), ct = x / 6 + (row % 2) * 0.5;
        if (y % 3 === 0 || ct - Math.floor(ct) < 0.15) return C.r0;
        const hb = P.hash(Math.floor(ct), row, 4);
        return dark ? (hb > 0.5 ? C.b0 : C.r1) : hb > 0.5 ? C.b1 : C.b0;
      };
      P.box(g, { cx: 32, by, hw: 29, hh: 14.5, h: 14, top: C.s1, left: brick(false), right: brick(true) });
      const cy = by - 18;
      P.fill(g, (x, y) => ((x - 32) / 26) ** 2 + ((y - cy) / 26) ** 2 <= 1 && y < cy + 10, brick(false));
      P.fill(g, (x, y) => ((x - 32) / 26) ** 2 + ((y - cy) / 26) ** 2 <= 1 && y < cy + 10 && x > 40, brick(true));
      // 아치 입구 + 불
      P.ellipse(g, 26, cy + 6, 9, 8, C.r0);
      P.fill(g, (x, y) => ((x - 26) / 7) ** 2 + ((y - cy - 7) / 6) ** 2 <= 1, (x, y) => { const n = P.hash(x, y, 2); return y > cy + 8 ? (n > 0.4 ? C.f2 : C.y3) : n > 0.6 ? C.f1 : C.o; });
      P.rect(g, 42, cy - 30, 6, 10, (x, y) => (x > 45 ? C.s0 : C.s1));
      P.outline(g);
      return g;
    },
    grill() {
      const { g, by } = B(74);
      P.box(g, {
        cx: 32, by, hw: 29, hh: 14.5, h: 18, left: stoneSide(false), right: stoneSide(true), hi: C.s3,
        top: (x, y, u, v) => {
          if (u < 0.1 || v < 0.1 || u > 0.9 || v > 0.9) return C.s2;
          if (Math.floor(u * 14) % 2 === 0) return C.k0;
          const n = P.hash(x, y, 7);
          return n > 0.75 ? C.f1 : n > 0.5 ? C.f0 : n > 0.2 ? C.r1 : C.r0;
        },
      });
      const ty = by - 18;
      P.line(g, 20, ty - 4, 42, ty + 7, C.c0); P.rect(g, 26, ty - 3, 4, 3, C.r2); P.rect(g, 33, ty + 1, 4, 3, C.r3);
      P.outline(g);
      return g;
    },
    trash() {
      const g = cylinder(64, 54, 9, 16, [C.k1, C.k0, C.s0], (x, y, s) => (Math.abs(s - 0.25) < 0.06 || Math.abs(s - 0.8) < 0.06 ? C.k2 : null));
      P.set(g, 30, 22, C.m2); P.set(g, 34, 21, C.r2);
      return g;
    },
    table() {
      const { g, by } = B(70);
      const side = (dark) => (x, y, t, s) => {
        if (s < 0.22) return dark ? C.w1 : C.w3;
        if ((t < 0.14 || t > 0.86) || (Math.abs(t - 0.5) < 0.07 && !dark)) return dark ? C.w0 : C.w1;
        return null;
      };
      P.box(g, { cx: 32, by, hw: 25, hh: 12.5, h: 20, top: woodTop, left: side(false), right: side(true), hi: C.w5 });
      const ty = by - 20;
      // 촛대 + 촛불
      P.rect(g, 30, ty - 9, 4, 7, (x) => (x > 32 ? C.c0 : C.c1));
      P.rect(g, 28, ty - 2, 8, 2, C.k1);
      P.set(g, 31, ty - 10, C.y3); P.set(g, 31, ty - 11, C.y2); P.set(g, 32, ty - 10, C.y2); P.set(g, 31, ty - 12, C.f2);
      P.set(g, 33, ty - 7, C.c2);
      P.outline(g);
      return g;
    },
    stool() {
      const g = P.make(64, 56), by = 40;
      [[26, by - 1], [38, by - 1], [30, by + 3], [34, by + 3]].forEach(([x, y]) => P.rect(g, x, y - 9, 2, 9, C.w1));
      P.ellipse(g, 32, by - 10, 9, 5, C.r1);
      P.ellipse(g, 32, by - 12, 9, 4.5, (x, y) => (P.hash(x, y, 3) > 0.8 ? C.r3 : x < 30 ? C.r3 : C.r2));
      P.outline(g);
      return g;
    },
    barrel() { return cylinder(64, 62, 11, 26, [C.w4, C.w3, C.w1], (x, y, s) => (Math.abs(s - 0.18) < 0.05 || Math.abs(s - 0.82) < 0.05 ? C.k1 : x % 4 === 0 ? C.w1 : null)); },
    crate() {
      const { g, by } = B(56);
      const pl = (dark) => (x, y, t, s) => (s < 0.12 || s > 0.88 || t < 0.1 || t > 0.9 || Math.abs(t - s) < 0.08 ? (dark ? C.w1 : C.w3) : (s * 3) % 1 < 0.15 ? C.w0 : dark ? C.w1 : C.w2);
      P.box(g, { cx: 32, by, hw: 17, hh: 8.5, h: 16, top: (x, y, u) => ((u * 4) % 1 < 0.15 ? C.w1 : C.w3), left: pl(false), right: pl(true), hi: C.w4 });
      P.outline(g);
      return g;
    },
    bookshelf() {
      const { g, by } = B(96);
      const bk = (dark) => (x, y, t, s) => {
        const sh = Math.floor(s * 4), fs = s * 4 - sh;
        if (t < 0.07 || t > 0.93 || fs > 0.85) return dark ? C.w0 : C.w2;
        if (dark) return C.w1;
        const j = Math.floor(t * 12), hj = P.hash(j, sh, 5);
        if (fs > 0.2 + hj * 0.3) return [C.r1, C.t1, C.p1, C.y0, C.m1, C.n2][Math.floor(hj * 6)];
        return C.n0;
      };
      P.box(g, { cx: 32, by, hw: 27, hh: 13.5, h: 50, top: woodTop, left: bk(false), right: bk(true), hi: C.w5, edge: C.w1 });
      P.outline(g);
      return g;
    },
    plant() {
      const g = cylinder(64, 70, 7, 10, [C.b2, C.b1, C.b0], () => null, 40);
      const R = P.rng(77);
      for (let i = 0; i < 70; i++) {
        const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 12, x = 32 + Math.cos(a) * r * 1.1, y = 30 + Math.sin(a) * r * 0.9 - R() * 6;
        P.set(g, x, y, R() > 0.6 ? C.m3 : R() > 0.3 ? C.m2 : C.m1); P.set(g, x + 1, y, C.m1);
      }
      [[26, 22], [36, 26], [31, 18]].forEach(([x, y]) => { P.set(g, x, y, C.r3); P.set(g, x + 1, y, C.r2); P.set(g, x, y + 1, C.r2); P.set(g, x + 1, y + 1, C.r0); });
      P.outline(g);
      return g;
    },
    sign(open) {
      const g = P.make(64, 74), by = 58;
      P.rect(g, 31, by - 40, 3, 40, (x) => (x > 32 ? C.w1 : C.w3));
      P.rect(g, 20, by - 40, 24, 15, (x, y) => (y === by - 40 || y === by - 26 ? C.w1 : P.hash(x, y, 1) > 0.85 ? C.w4 : C.w3));
      P.rect(g, 22, by - 38, 20, 11, open ? C.r1 : C.n1);
      // 꽃 문양 (BITTERBLOOM)
      const fc = open ? C.y2 : C.s2;
      [[32, by - 35], [29, by - 33], [35, by - 33], [32, by - 31], [30, by - 30], [34, by - 30]].forEach(([x, y]) => P.set(g, x, y, fc));
      P.set(g, 32, by - 33, open ? C.y3 : C.s3);
      P.rect(g, 18, by - 2, 28, 2, C.s1);
      P.outline(g);
      return g;
    },
    lantern() {
      const g = P.make(16, 22);
      P.rect(g, 7, 0, 2, 4, C.k0);
      P.rect(g, 4, 4, 8, 2, C.k1);
      P.rect(g, 4, 6, 8, 11, (x, y) => (x === 4 || x === 11 ? C.k0 : y < 9 ? C.y3 : P.hash(x, y, 1) > 0.5 ? C.y2 : C.f2));
      P.rect(g, 7, 6, 2, 11, C.k0);
      P.rect(g, 3, 17, 10, 2, C.k1);
      P.outline(g);
      return g;
    },
  };
  // 원통형 물체(통, 화분)
  function cylinder(W, H, rx, h, cols, band, baseY) {
    const g = P.make(W, H), cx = W / 2, by = baseY || H - 14, ty = by - h, ry = rx * 0.5;
    for (let y = ty; y <= by; y++) {
      const s = (y - ty) / h, r = rx + Math.sin(s * Math.PI) * 1.5;
      for (let x = Math.floor(cx - r); x < cx + r; x++) {
        const k = (x - (cx - r)) / (2 * r), b = band(x, y, s);
        P.set(g, x, y + Math.sqrt(Math.max(0, 1 - ((x + 0.5 - cx) / r) ** 2)) * ry, b || (k < 0.3 ? cols[0] : k < 0.75 ? cols[1] : cols[2]));
      }
    }
    P.ellipse(g, cx, ty, rx, ry, (x, y) => (Math.hypot((x - cx) / rx, (y - ty) / ry) > 0.75 ? cols[2] : cols[1]));
    P.outline(g);
    return g;
  }

  // ── 등록 ────────────────────────────────────────────────
  BB.buildTiles = function (scene) {
    const reg = (key, g, oy) => { P.register(scene, key, g, 'placeholder-tile'); BB.TexOrigin[key] = [0.5, oy != null ? oy : (g.h - 16) / g.h]; };
    for (let i = 0; i < 4; i++) reg('floor_wood' + i, floorWood(11 + i), 0.5);
    for (let i = 0; i < 4; i++) reg('floor_stone' + i, floorStone(21 + i, i % 2 === 0), 0.5);
    for (let m = 0; m < 16; m++) reg('rug' + m, rugTile(m), 0.5);
    reg('edge_l', edgeSlab('l'), 18 / 48); reg('edge_r', edgeSlab('r'), 18 / 48);
    for (let i = 0; i < 4; i++) reg('wall' + i, wallBlock(40 + i, null, null));
    reg('wall_winL', wallBlock(50, 'window', null)); reg('wall_winR', wallBlock(51, null, 'window'));
    reg('wall_shelfL', wallBlock(52, 'shelf', null)); reg('wall_shelfR', wallBlock(53, null, 'shelf'));
    reg('wall_doorL', wallBlock(54, 'door', null));
    for (const k of ['counter', 'pantry', 'cutting', 'pot', 'oven', 'grill', 'trash', 'table', 'stool', 'barrel', 'crate', 'bookshelf', 'plant']) {
      const g = F[k](); const by = { stool: 40, trash: 40, barrel: 48, plant: 40 }[k];
      reg(k, g, by != null ? by / g.h : undefined);
    }
    reg('sign_open', F.sign(true), 58 / 74); reg('sign_closed', F.sign(false), 58 / 74);
    P.register(scene, 'lantern', F.lantern(), 'placeholder-prop');

    // 그림자, 조명 마스크/광원
    const sh = P.make(24, 10); P.ellipse(sh, 12, 5, 11, 4, '#000000'); P.register(scene, 'shadow', sh);
    for (const r of [40, 64, 96]) {
      const m = P.make(r * 2, r * 2); P.radial(m, r, r, r, '#ffffff', [1, 0.85, 0.6, 0.35, 0.15]); P.register(scene, 'lightmask' + r, m, 'fx');
      const w = P.make(r * 2, r * 2); P.radial(w, r, r, r, '#ffb44a', [0.26, 0.19, 0.12, 0.06, 0.025]); P.register(scene, 'glow' + r, w, 'fx');
      const t = P.make(r * 2, r * 2); P.radial(t, r, r, r, '#5fb3a8', [0.2, 0.14, 0.08, 0.04, 0.015]); P.register(scene, 'coldglow' + r, t, 'fx');
    }
    const px = P.make(2, 2); P.rect(px, 0, 0, 2, 2, '#ffffff'); P.register(scene, 'px', px, 'fx');
  };
})();

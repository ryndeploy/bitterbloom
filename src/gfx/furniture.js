// 가구 · 주방 시설 · 집 가구 · 야외 소품 텍스처 (코드 생성 임시 에셋)
(function () {
  const P = BB.px, C = BB.C;
  // 무늬용 해시: 1픽셀 점이 아니라 가로 3픽셀 덩어리(결) 단위로 바뀐다 → 노이즈 대신 정돈된 픽셀 클러스터
  const h = (x, y, s) => P.hash(Math.floor(x / 3), y, s);

  // 1×1 타일 캔버스: 타일 (0,0) 꼭짓점 = (32, H-32), 중심 = (32, H-16)
  const T = (H, W = 64, cu = 32, cy = H - 32) => ({ g: P.make(W, H), ox: cu, oy: cy });
  // 직육면체 (uv 사각형, z 범위)
  const cube = (t, u0, v0, u1, v1, z0, z1, top, side) => P.prism(t.g, { ox: t.ox, oy: t.oy, pts: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], z0, z1, top, side });
  // 면 방향에 따른 기본 음영 (+u 면 어둡게)
  const sh = (light, dark) => (x, y, f) => (f.nu > f.nv ? dark : light);
  const scr = (t, u, v, z) => [t.ox + (u - v) * 32, t.oy + (u + v) * 16 - z];

  const wood = (x, y, f, t, s) => { const n = h(x, y, 4); const d = f.nu > f.nv; if (s < 0.1) return d ? C.w2 : C.w4; return d ? (n > 0.8 ? C.w2 : C.w1) : n > 0.85 ? C.w3 : C.w2; };
  const woodTop = (x, y, u, v) => { const n = h(x, y, 4); if ((u * 4) % 1 < 0.08) return C.w2; return n > 0.9 ? C.w5 : n < 0.08 ? C.w3 : C.w4; };
  // 금속: 노이즈 없이 윗 모서리 하이라이트 · 아랫단 그림자 · 대각 반사선 한 줄
  const steel = (x, y, f, t, s) => { const d = f.nu > f.nv; if (s < 0.08) return d ? C.k1 : C.k2; if (s > 0.9) return d ? C.o : C.k0; return d ? C.k0 : (t > 0.15 && t < 0.22 ? C.k2 : C.k1); };
  const steelTop = (x, y, u, v) => { if (u === undefined) return C.k1; if (u < 0.05 || v < 0.05) return C.k2; if (u > 0.95 || v > 0.95) return C.k0; const r = (u * 2.2 + v * 0.8) % 1; return r < 0.05 ? C.k2 : C.k1; };

  // ── 주방 시설 ───────────────────────────────────────────
  function stove() {
    const t = T(76);
    cube(t, 0.06, 0.08, 0.94, 0.94, 0, 22,
      (x, y, u, v) => {
        for (const bu of [0.3, 0.7]) { const d = Math.hypot(u - bu, (v - 0.52) * 1); if (d < 0.17) return d < 0.06 ? C.n0 : d < 0.12 ? (h(x, y, 1) > 0.5 ? C.s0 : C.k0) : C.s1; }
        if (u < 0.1 || v < 0.12 || u > 0.9 || v > 0.9) return C.k1;
        return h(x, y, 3) > 0.9 ? C.s1 : C.o;
      },
      (x, y, f, tt, s) => {
        if (f.nv > f.nu) { // 앞면: 손잡이 + 조절 손잡이
          if (s < 0.12) return C.k2;
          if (s > 0.18 && s < 0.32) { const k = Math.floor(tt * 5); return (tt * 5) % 1 > 0.35 && (tt * 5) % 1 < 0.7 && k > 0 && k < 5 ? C.y2 : C.k0; }
          if (Math.abs(s - 0.45) < 0.04 && tt > 0.15 && tt < 0.85) return C.k2;
          if (s > 0.5 && tt > 0.1 && tt < 0.9) return s > 0.92 ? C.o : C.n1;
        }
        return steel(x, y, f, tt, s);
      });
    return t.g;
  }
  function oven(on) {
    const t = T(98);
    cube(t, 0.62, 0.15, 0.78, 0.3, 30, 62, C.s1, sh(C.s2, C.s0)); // 연통
    cube(t, 0.06, 0.08, 0.94, 0.94, 0, 34, (x, y, u, v) => (u < 0.08 || v < 0.08 || u > 0.92 || v > 0.92 ? C.k1 : steelTop(x, y)),
      (x, y, f, tt, s) => {
        if (f.nv > f.nu) {
          if (s > 0.2 && s < 0.78 && tt > 0.14 && tt < 0.86) {
            if (s < 0.26 || s > 0.72 || tt < 0.2 || tt > 0.8) return C.k0;
            if (on) return h(x, y, 5) > 0.55 ? C.f2 : s > 0.55 ? C.y2 : C.f1;
            return s > 0.55 ? C.r0 : C.n0;
          }
          if (Math.abs(s - 0.12) < 0.03 && tt > 0.25 && tt < 0.75) return C.k2;
          if (s > 0.86) return C.o;
        }
        if (f.nu > f.nv && (Math.abs(tt - 0.15) < 0.03 || Math.abs(tt - 0.85) < 0.03) && Math.floor(s * 8) % 2 === 0) return C.k2; // 리벳
        return steel(x, y, f, tt, s);
      });
    P.outline(t.g);
    return t.g;
  }
  function worktable(extra) {
    const t = T(70);
    for (const [a, b] of [[0.1, 0.1], [0.82, 0.1], [0.1, 0.82], [0.82, 0.82]]) cube(t, a, b, a + 0.08, b + 0.08, 0, 20, null, sh(C.w2, C.w0));
    cube(t, 0.1, 0.1, 0.9, 0.9, 5, 7, C.w2, sh(C.w3, C.w1));
    // 아래 선반의 냄비/그릇
    const [px, py] = scr(t, 0.45, 0.55, 7); P.ellipse(t.g, px, py - 2, 5, 3, C.k1); P.rect(t.g, px - 4, py - 5, 8, 2, C.k2);
    cube(t, 0.04, 0.04, 0.96, 0.96, 19, 22, (x, y, u, v) => (u < 0.05 || v < 0.05 ? C.k2 : steelTop(x, y)), sh(C.k2, C.k1));
    if (extra) extra(t);
    P.outline(t.g);
    return t.g;
  }
  function cutting() {
    return worktable((t) => {
      P.prism(t.g, { ox: t.ox, oy: t.oy, pts: [[0.2, 0.3], [0.65, 0.3], [0.65, 0.8], [0.2, 0.8]], z0: 22, z1: 24, top: (x, y) => (h(x, y, 8) > 0.85 ? C.c1 : C.w5), side: sh(C.w4, C.w3) });
      const a = scr(t, 0.75, 0.3, 24), b = scr(t, 0.85, 0.75, 24);
      P.line(t.g, a[0], a[1], b[0], b[1], C.k2); P.line(t.g, a[0] + 1, a[1], b[0] + 1, b[1], C.k1);
      const c = scr(t, 0.85, 0.75, 24); P.rect(t.g, c[0] - 1, c[1], 3, 3, C.w1);
      [[0.3, 0.45, C.m2], [0.4, 0.55, C.r3], [0.35, 0.65, C.y1]].forEach(([u, v, col]) => { const p = scr(t, u, v, 24); P.rect(t.g, p[0], p[1] - 1, 2, 1, col); });
    });
  }
  function sink(on) {
    const t = T(78);
    cube(t, 0.05, 0.05, 0.95, 0.95, 0, 20, null, (x, y, f, tt, s) => {
      if (f.nv > f.nu && s > 0.15 && s < 0.9 && tt > 0.1 && tt < 0.9 && Math.abs(tt - 0.5) > 0.03) return (tt < 0.5 ? tt - 0.1 : tt - 0.53) < 0.03 ? C.w1 : C.w3;
      return wood(x, y, f, tt, s);
    });
    cube(t, 0.04, 0.04, 0.96, 0.96, 20, 22, (x, y, u, v) => {
      if (u > 0.22 && u < 0.78 && v > 0.25 && v < 0.85) {
        if (u < 0.27 || v < 0.3) return C.o;
        return on ? (h(x, y, 3) > 0.6 ? C.t4 : C.t3) : C.n1;
      }
      return steelTop(x, y);
    }, sh(C.k2, C.k1));
    // 수도꼭지
    const b = scr(t, 0.5, 0.12, 22); P.rect(t.g, b[0] - 1, b[1] - 12, 2, 12, C.k2); P.rect(t.g, b[0] - 1, b[1] - 12, 6, 2, C.k2); P.set(t.g, b[0] + 4, b[1] - 10, C.k1);
    if (on) { for (let i = 0; i < 9; i++) P.set(t.g, b[0] + 4, b[1] - 9 + i, i % 3 ? C.t4 : C.c2); }
    P.outline(t.g);
    return t.g;
  }
  function fridge(open) {
    const t = T(104);
    cube(t, 0.08, 0.1, 0.92, 0.92, 0, 58, (x, y, u, v) => (u < 0.08 || v < 0.08 || u > 0.92 || v > 0.92 ? C.w5 : C.w4),
      (x, y, f, tt, s) => {
        if (f.nv > f.nu) {
          if (open && tt > 0.08 && tt < 0.92 && s > 0.06 && s < 0.94) { // 내부 선반
            const sl = Math.floor(s * 4), fs = s * 4 - sl;
            if (fs > 0.85) return C.k2;
            const j = Math.floor(tt * 6), hj = h(j, sl, 4);
            if (fs > 0.4 && hj > 0.25) return [C.r2, C.r3, C.t3, C.c1, C.m2][(j + sl) % 5];
            return C.t0;
          }
          if (Math.abs(s - 0.42) < 0.015) return C.w0;
          if (tt < 0.06 || tt > 0.94 || s < 0.04 || s > 0.96) return C.w1;
          if ((Math.abs(s - 0.2) < 0.03 || Math.abs(s - 0.7) < 0.03) && tt > 0.78 && tt < 0.9) return C.y2; // 걸쇠
          if (tt < 0.12 && (Math.abs(s - 0.1) < 0.03 || Math.abs(s - 0.34) < 0.03 || Math.abs(s - 0.55) < 0.03 || Math.abs(s - 0.86) < 0.03)) return C.y0; // 경첩
          return h(x, y, 6) > 0.85 ? C.w4 : C.w3;
        }
        return f.nu > f.nv ? (s < 0.05 ? C.w3 : (tt * 3) % 1 < 0.06 ? C.w0 : C.w2) : C.w3;
      });
    if (open) { // 열린 문짝
      const a = scr(t, 0.08, 0.92, 58), b = scr(t, -0.25, 1.05, 58), c = scr(t, -0.25, 1.05, 2), d = scr(t, 0.08, 0.92, 2);
      P.poly(t.g, [a, b, c, d], (x, y) => (h(x, y, 2) > 0.85 ? C.w4 : C.w3));
    }
    P.outline(t.g);
    return t.g;
  }
  function shelf() {
    const t = T(100);
    for (const [a, b] of [[0.1, 0.25], [0.84, 0.25], [0.1, 0.75], [0.84, 0.75]]) cube(t, a, b, a + 0.06, b + 0.06, 0, 56, C.w3, sh(C.w2, C.w0));
    for (let i = 0; i < 4; i++) {
      const z = 4 + i * 16;
      cube(t, 0.08, 0.22, 0.92, 0.84, z, z + 2, C.w4, sh(C.w3, C.w1));
      if (i === 3) break;
      for (let k = 0; k < 3; k++) { // 자루/병/항아리
        const p = scr(t, 0.2 + k * 0.28, 0.6, z + 2), kind = (i + k) % 3, col = [C.c0, C.r2, C.t2][kind];
        if (kind === 0) { P.ellipse(t.g, p[0], p[1] - 5, 5, 5, (x) => (x < p[0] ? C.c1 : C.c0)); P.rect(t.g, p[0] - 1, p[1] - 11, 3, 2, C.w2); }
        else { P.rect(t.g, p[0] - 3, p[1] - 8, 6, 8, (x) => (x < p[0] ? col : C.o)); P.rect(t.g, p[0] - 2, p[1] - 10, 4, 2, C.k1); P.set(t.g, p[0] - 2, p[1] - 6, C.c2); }
      }
    }
    // 매달린 마늘·허브
    for (const u of [0.25, 0.55]) { const p = scr(t, u, 0.3, 54); P.rect(t.g, p[0], p[1], 1, 6, C.c0); P.ellipse(t.g, p[0], p[1] + 8, 2.5, 3, u < 0.4 ? C.c1 : C.m2); }
    P.outline(t.g);
    return t.g;
  }
  function toolrack() {
    const t = T(96);
    cube(t, 0.15, 0.42, 0.22, 0.58, 0, 52, C.w3, sh(C.w2, C.w0));
    cube(t, 0.78, 0.42, 0.85, 0.58, 0, 52, C.w3, sh(C.w2, C.w0));
    cube(t, 0.12, 0.46, 0.88, 0.54, 22, 52, C.w3, (x, y, f, tt, s) => (f.nv > f.nu ? (s < 0.08 ? C.w4 : C.w2) : C.w1));
    const tools = [['knife', 0.25], ['ladle', 0.4], ['knife', 0.55], ['cleaver', 0.7], ['spoon', 0.82]];
    for (const [k, u] of tools) {
      const p = scr(t, u, 0.54, 48);
      P.rect(t.g, p[0], p[1], 1, 2, C.k0);
      if (k === 'knife') { P.rect(t.g, p[0] - 1, p[1] + 2, 2, 5, C.w1); P.rect(t.g, p[0] - 1, p[1] + 7, 2, 9, C.k2); }
      if (k === 'cleaver') { P.rect(t.g, p[0] - 1, p[1] + 2, 2, 5, C.w1); P.rect(t.g, p[0] - 3, p[1] + 7, 6, 7, C.k2); P.rect(t.g, p[0] - 3, p[1] + 7, 6, 1, C.k1); }
      if (k === 'ladle') { P.rect(t.g, p[0], p[1] + 2, 1, 12, C.k1); P.ellipse(t.g, p[0], p[1] + 16, 3, 2, C.k2); }
      if (k === 'spoon') { P.rect(t.g, p[0], p[1] + 2, 1, 10, C.w3); P.ellipse(t.g, p[0], p[1] + 13, 2, 2.5, C.w4); }
    }
    P.outline(t.g);
    return t.g;
  }
  // 조리 도구 오버레이 (가스레인지 위)
  function potOverlay() {
    const g = P.make(24, 20);
    P.ellipse(g, 12, 12, 10, 7, (x) => (x < 9 ? C.k1 : x > 16 ? C.o : C.k0));
    P.ellipse(g, 12, 7, 9, 3.5, C.k0);
    P.ellipse(g, 12, 7, 7, 2.5, (x, y) => (h(x, y, 6) > 0.8 ? C.y2 : C.w4));
    P.rect(g, 1, 9, 2, 2, C.k1); P.rect(g, 21, 9, 2, 2, C.k0);
    P.outline(g); return g;
  }
  function panOverlay() {
    const g = P.make(28, 14);
    P.ellipse(g, 11, 8, 9, 4.5, C.k0);
    P.ellipse(g, 11, 7, 7.5, 3, (x, y) => (h(x, y, 3) > 0.7 ? C.r3 : C.w2));
    P.line(g, 19, 7, 26, 4, C.w1); P.line(g, 19, 8, 26, 5, C.w0);
    P.outline(g); return g;
  }

  // ── 홀 ──────────────────────────────────────────────────
  function table() {
    const t = T(70);
    for (const [a, b] of [[0.18, 0.18], [0.74, 0.18], [0.18, 0.74], [0.74, 0.74]]) cube(t, a, b, a + 0.08, b + 0.08, 0, 17, null, sh(C.w1, C.w0));
    cube(t, 0.1, 0.1, 0.9, 0.9, 17, 21, woodTop, sh(C.w3, C.w1));
    const p = scr(t, 0.5, 0.5, 21); // 촛대 (불꽃은 별도 애니메이션 스프라이트)
    P.rect(t.g, p[0] - 2, p[1] - 8, 4, 7, (x) => (x > p[0] ? C.c0 : C.c1));
    P.rect(t.g, p[0] - 4, p[1] - 1, 8, 2, C.k1); P.set(t.g, p[0] + 1, p[1] - 6, C.c2);
    P.outline(t.g); return t.g;
  }
  function buffet() {
    const t = T(70);
    cube(t, 0.04, 0.12, 0.96, 0.88, 0, 20, (x, y, u, v) => (v < 0.2 || v > 0.8 ? C.y1 : h(x, y, 3) > 0.9 ? C.c2 : C.c1),
      (x, y, f, tt, s) => {
        if (s > 0.82) return f.nu > f.nv ? C.y0 : C.y1; // 금빛 단
        if (s > 0.74) return C.r0;
        return f.nu > f.nv ? C.r0 : (tt * 10) % 1 < 0.12 ? C.r1 : C.r2; // 늘어진 천 주름
      });
    P.outline(t.g); return t.g;
  }
  function register() {
    const t = T(84);
    cube(t, 0.06, 0.06, 0.94, 0.94, 0, 24, woodTop, (x, y, f, tt, s) => (f.nv > f.nu && s > 0.2 && s < 0.85 && Math.abs((tt * 2) % 1 - 0.5) < 0.4 ? (s < 0.25 || s > 0.8 ? C.w1 : C.w3) : wood(x, y, f, tt, s)));
    cube(t, 0.35, 0.25, 0.8, 0.7, 24, 36, (x, y) => (h(x, y, 2) > 0.7 ? C.y2 : C.y1), (x, y, f, tt, s) => (f.nv > f.nu ? (s > 0.3 && s < 0.7 && Math.floor(tt * 4) % 2 === 0 ? C.c1 : C.y1) : C.y0));
    cube(t, 0.4, 0.3, 0.75, 0.38, 36, 44, C.y2, sh(C.y1, C.y0));
    for (const [u, v] of [[0.18, 0.7], [0.22, 0.78], [0.15, 0.82]]) { const p = scr(t, u, v, 24); P.ellipse(t.g, p[0], p[1] - 1, 2.5, 1.5, C.y2); P.set(t.g, p[0] - 1, p[1] - 2, C.y3); }
    P.outline(t.g); return t.g;
  }
  function stool() {
    const g = P.make(64, 56), by = 40;
    [[26, by - 1], [38, by - 1], [30, by + 3], [34, by + 3]].forEach(([x, y]) => P.rect(g, x, y - 9, 2, 9, C.w1));
    P.ellipse(g, 32, by - 10, 9, 5, C.r1);
    P.ellipse(g, 32, by - 12, 9, 4.5, (x, y) => (h(x, y, 3) > 0.8 ? C.r3 : x < 30 ? C.r3 : C.r2));
    P.outline(g); return g;
  }
  function cylinder(W, H, rx, hh, cols, band, baseY) {
    const g = P.make(W, H), cx = W / 2, by = baseY || H - 14, ty = by - hh, ry = rx * 0.5;
    for (let y = ty; y <= by; y++) {
      const s = (y - ty) / hh, r = rx + Math.sin(s * Math.PI) * 1.5;
      for (let x = Math.floor(cx - r); x < cx + r; x++) {
        const k = (x - (cx - r)) / (2 * r), b = band(x, y, s);
        P.set(g, x, y + Math.sqrt(Math.max(0, 1 - ((x + 0.5 - cx) / r) ** 2)) * ry, b || (k < 0.3 ? cols[0] : k < 0.75 ? cols[1] : cols[2]));
      }
    }
    P.ellipse(g, cx, ty, rx, ry, (x, y) => (Math.hypot((x - cx) / rx, (y - ty) / ry) > 0.75 ? cols[2] : cols[1]));
    P.outline(g); return g;
  }
  const barrel = () => cylinder(64, 62, 11, 26, [C.w4, C.w3, C.w1], (x, y, s) => (Math.abs(s - 0.18) < 0.05 || Math.abs(s - 0.82) < 0.05 ? C.k1 : x % 4 === 0 ? C.w1 : null), 48);
  const trash = () => { const g = cylinder(64, 54, 9, 16, [C.k1, C.k0, C.s0], (x, y, s) => (Math.abs(s - 0.25) < 0.06 || Math.abs(s - 0.8) < 0.06 ? C.k2 : null), 40); P.set(g, 30, 22, C.m2); P.set(g, 34, 21, C.r2); return g; };
  function crate() {
    const t = T(56);
    const pl = (x, y, f, tt, s) => (s < 0.12 || s > 0.88 || tt < 0.1 || tt > 0.9 || Math.abs(tt - s) < 0.08 ? (f.nu > f.nv ? C.w1 : C.w3) : (s * 3) % 1 < 0.15 ? C.w0 : f.nu > f.nv ? C.w1 : C.w2);
    cube(t, 0.22, 0.22, 0.78, 0.78, 0, 16, (x, y, u) => ((u * 4) % 1 < 0.15 ? C.w1 : C.w3), pl);
    P.outline(t.g); return t.g;
  }
  function bookshelf() {
    const t = T(100);
    cube(t, 0.08, 0.15, 0.92, 0.85, 0, 54, woodTop, (x, y, f, tt, s) => {
      if (f.nu > f.nv) return (tt * 3) % 1 < 0.06 ? C.w0 : C.w1;
      const sl = Math.floor(s * 4), fs = s * 4 - sl;
      if (tt < 0.06 || tt > 0.94 || fs > 0.85) return C.w2;
      const j = Math.floor(tt * 12), hj = h(j, sl, 5);
      if (fs > 0.2 + hj * 0.3) return [C.r1, C.t1, C.p1, C.y0, C.m1, C.n2][Math.floor(hj * 6)];
      return C.n0;
    });
    P.outline(t.g); return t.g;
  }
  function plant() {
    const g = cylinder(64, 70, 7, 10, [C.b2, C.b1, C.b0], () => null, 40), R = P.rng(77);
    for (let i = 0; i < 70; i++) {
      const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 12, x = 32 + Math.cos(a) * r * 1.1, y = 30 + Math.sin(a) * r * 0.9 - R() * 6;
      P.set(g, x, y, R() > 0.6 ? C.m3 : R() > 0.3 ? C.m2 : C.m1); P.set(g, x + 1, y, C.m1);
    }
    [[26, 22], [36, 26], [31, 18]].forEach(([x, y]) => { P.rect(g, x, y, 2, 2, C.r2); P.set(g, x, y, C.r3); });
    P.outline(g); return g;
  }
  function sign(open) {
    const g = P.make(64, 74), by = 58;
    P.rect(g, 31, by - 40, 3, 40, (x) => (x > 32 ? C.w1 : C.w3));
    P.rect(g, 20, by - 40, 24, 15, (x, y) => (y === by - 40 || y === by - 26 ? C.w1 : h(x, y, 1) > 0.85 ? C.w4 : C.w3));
    P.rect(g, 22, by - 38, 20, 11, open ? C.r1 : C.n1);
    const fc = open ? C.y2 : C.s2;
    [[32, by - 35], [29, by - 33], [35, by - 33], [32, by - 31], [30, by - 30], [34, by - 30]].forEach(([x, y]) => P.set(g, x, y, fc));
    P.set(g, 32, by - 33, open ? C.y3 : C.s3);
    P.rect(g, 18, by - 2, 28, 2, C.s1);
    P.outline(g); return g;
  }
  function lantern() {
    const g = P.make(16, 22);
    P.rect(g, 7, 0, 2, 4, C.k0); P.rect(g, 4, 4, 8, 2, C.k1);
    P.rect(g, 4, 6, 8, 11, (x, y) => (x === 4 || x === 11 ? C.k0 : y < 9 ? C.y3 : C.y2));
    P.rect(g, 7, 6, 2, 11, C.k0); P.rect(g, 3, 17, 10, 2, C.k1);
    P.outline(g); return g;
  }
  function candelabra() {
    const g = P.make(64, 84), cx = 32, by = 68;
    P.ellipse(g, cx, by - 1, 7, 3, C.k0);
    P.rect(g, cx - 1, by - 40, 3, 40, (x) => (x > cx ? C.k0 : C.k1));
    P.rect(g, cx - 11, by - 42, 23, 2, C.k1);
    for (const dx of [-10, 0, 10]) { P.rect(g, cx + dx - 2, by - 44 - (dx ? 0 : 4), 4, 2, C.k2); P.rect(g, cx + dx - 1, by - 51 - (dx ? 0 : 4), 3, 7, (x) => (x > cx + dx ? C.c0 : C.c1)); }
    P.outline(g); return g;
  }
  function bloomvase() {
    const g = P.make(64, 80), cx = 32, by = 64;
    P.rect(g, cx - 5, by - 20, 10, 20, (x) => (x < cx - 1 ? C.s3 : x > cx + 2 ? C.s1 : C.s2));
    P.rect(g, cx - 7, by - 22, 14, 3, C.s3);
    P.ellipse(g, cx, by - 28, 6, 6, (x) => (x < cx ? C.p2 : C.p1));
    const R = P.rng(5);
    for (let i = 0; i < 9; i++) { const x = cx + (R() - 0.5) * 18, y = by - 36 - R() * 14; P.line(g, cx, by - 32, x, y + 2, C.m1); P.ellipse(g, x, y, 2.4, 2.2, R() > 0.4 ? C.r2 : C.r3); P.set(g, x, y, C.y2); }
    P.outline(g); return g;
  }
  function statue() {
    const g = P.make(64, 96), cx = 32, by = 80;
    P.rect(g, cx - 10, by - 12, 20, 12, (x, y) => (y === by - 12 ? C.s3 : x > cx + 4 ? C.s0 : C.s1));
    P.rect(g, cx - 6, by - 40, 12, 28, (x, y) => (x > cx + 2 ? C.s1 : h(x, y, 4) > 0.85 ? C.s3 : C.s2));
    P.ellipse(g, cx, by - 46, 6, 7, (x) => (x > cx + 2 ? C.s1 : C.s2));
    P.poly(g, [[cx - 6, by - 36], [cx - 18, by - 52], [cx - 12, by - 34]], C.s1); P.poly(g, [[cx + 6, by - 36], [cx + 18, by - 52], [cx + 12, by - 34]], C.s0); // 날개
    P.set(g, cx - 2, by - 47, C.r3); P.set(g, cx + 2, by - 47, C.r3);
    for (let i = 0; i < 8; i++) P.set(g, cx - 9 + h(i, 1, 3) * 18, by - 6 - h(i, 2, 3) * 10, C.m1);
    P.outline(g); return g;
  }

  // ── 집 가구 ─────────────────────────────────────────────
  function bed() { // 1×2 (v 방향)
    const t = T(84, 96, 64, 84 - 48);
    cube(t, 0.05, 0.05, 0.95, 0.18, 0, 40, woodTop, sh(C.w3, C.w1)); // 머리판
    cube(t, 0.08, 0.15, 0.92, 1.95, 0, 12, null, sh(C.w2, C.w0));
    cube(t, 0.1, 0.17, 0.9, 1.93, 12, 18, (x, y, u, v) => {
      if (v < 0.55) return u > 0.2 && u < 0.8 && v > 0.25 ? (h(x, y, 2) > 0.8 ? C.c1 : C.c2) : C.c1; // 베개
      if (v < 0.62) return C.c0;
      return (Math.floor(u * 6) + Math.floor(v * 6)) % 2 ? C.p1 : C.r1; // 누빈 이불
    }, (x, y, f) => (f.nu > f.nv ? C.r0 : C.p1));
    cube(t, 0.05, 1.82, 0.95, 1.95, 0, 22, woodTop, sh(C.w3, C.w1)); // 발판
    P.outline(t.g); return t.g;
  }
  function wardrobe() {
    const t = T(112);
    cube(t, 0.08, 0.2, 0.92, 0.8, 0, 66, woodTop, (x, y, f, tt, s) => {
      if (f.nv > f.nu) {
        if (s < 0.06 || s > 0.94 || tt < 0.05 || tt > 0.95 || Math.abs(tt - 0.5) < 0.02) return C.w0;
        if (Math.abs(s - 0.5) < 0.04 && (Math.abs(tt - 0.44) < 0.03 || Math.abs(tt - 0.56) < 0.03)) return C.y2;
        const pt = (tt * 2) % 1, ps = s;
        if ((pt > 0.15 && pt < 0.85) && (Math.abs(ps - 0.12) < 0.015 || Math.abs(ps - 0.88) < 0.015)) return C.w4;
        return h(x, y, 3) > 0.9 ? C.w4 : C.w3;
      }
      return wood(x, y, f, tt, s);
    });
    P.outline(t.g); return t.g;
  }
  function desk() {
    const t = T(76);
    cube(t, 0.1, 0.15, 0.3, 0.85, 0, 22, null, sh(C.w2, C.w0));
    cube(t, 0.72, 0.15, 0.9, 0.85, 0, 22, null, sh(C.w2, C.w0));
    cube(t, 0.06, 0.1, 0.94, 0.9, 22, 25, woodTop, sh(C.w3, C.w1));
    let p = scr(t, 0.3, 0.45, 25); P.rect(t.g, p[0] - 6, p[1] - 3, 10, 3, C.r1); P.rect(t.g, p[0] - 5, p[1] - 6, 9, 3, C.t1); P.rect(t.g, p[0] - 6, p[1] - 6, 1, 6, C.c1);
    p = scr(t, 0.6, 0.6, 25); P.poly(t.g, [[p[0] - 6, p[1]], [p[0], p[1] - 3], [p[0] + 6, p[1]], [p[0], p[1] + 3]], C.c1); P.line(t.g, p[0] - 2, p[1], p[0] + 2, p[1] - 1, C.n2);
    p = scr(t, 0.75, 0.3, 25); P.rect(t.g, p[0] - 1, p[1] - 7, 3, 7, C.c1); P.rect(t.g, p[0] - 3, p[1], 7, 1, C.k1);
    P.outline(t.g); return t.g;
  }
  function chest() {
    const t = T(58);
    cube(t, 0.14, 0.25, 0.86, 0.75, 0, 18, (x, y, u) => ((u * 5) % 1 < 0.12 ? C.w2 : C.w4), (x, y, f, tt, s) => {
      if (Math.abs(tt - 0.15) < 0.04 || Math.abs(tt - 0.85) < 0.04 || Math.abs(s - 0.3) < 0.05) return C.k0;
      if (f.nv > f.nu && Math.abs(tt - 0.5) < 0.05 && s > 0.3 && s < 0.55) return C.y2;
      return wood(x, y, f, tt, s);
    });
    P.outline(t.g); return t.g;
  }
  function armchair() {
    const t = T(70);
    cube(t, 0.15, 0.15, 0.85, 0.85, 0, 12, null, sh(C.w2, C.w0));
    cube(t, 0.18, 0.18, 0.82, 0.82, 12, 18, (x, y) => (h(x, y, 1) > 0.85 ? C.r3 : C.r2), sh(C.r1, C.r0));
    cube(t, 0.12, 0.12, 0.88, 0.3, 12, 38, (x) => C.r2, sh(C.r2, C.r0)); // 등받이
    cube(t, 0.12, 0.3, 0.26, 0.86, 12, 24, C.r2, sh(C.r1, C.r0));
    cube(t, 0.74, 0.3, 0.88, 0.86, 12, 24, C.r2, sh(C.r1, C.r0));
    P.outline(t.g); return t.g;
  }
  function fireplace() {
    const t = T(96);
    cube(t, 0.15, 0.05, 0.6, 0.95, 0, 46, (x, y) => (h(x, y, 2) > 0.7 ? C.s3 : C.s2), (x, y, f, tt, s) => {
      if (f.nu > f.nv && tt > 0.22 && tt < 0.78 && s > 0.45) { if (s < 0.52 || tt < 0.28 || tt > 0.72) return C.s0; return C.o; }
      const row = Math.floor(s * 7), ct = tt * 4 + (row % 2) * 0.5;
      if ((s * 7) % 1 < 0.12 || ct % 1 < 0.06) return C.n0;
      return f.nu > f.nv ? (h(Math.floor(ct), row, 1) > 0.5 ? C.s1 : C.s0) : C.s2;
    });
    cube(t, 0.1, 0.02, 0.66, 0.98, 30, 33, C.w4, sh(C.w3, C.w1)); // 선반
    P.outline(t.g); return t.g;
  }

  // ── 야외 ────────────────────────────────────────────────
  function tree(seed) {
    const g = P.make(80, 128), cx = 40, by = 112, R = P.rng(seed);
    P.rect(g, cx - 4, by - 36, 8, 36, (x, y) => (x < cx - 1 ? C.w3 : x > cx + 2 ? C.w0 : h(x, y, 3) > 0.7 ? C.w2 : C.w1));
    P.rect(g, cx - 7, by - 3, 14, 3, C.w1);
    const blobs = [[0, -64, 26, 22], [-14, -52, 16, 14], [14, -50, 17, 15], [0, -82, 18, 16], [-8, -40, 12, 9], [10, -40, 12, 9]];
    for (const [dx, dy, rx, ry] of blobs) P.ellipse(g, cx + dx, by + dy, rx, ry, (x, y) => {
      const n = h(x, y, seed), lx = (x - cx - dx) / rx, ly = (y - by - dy) / ry;
      if (lx + ly > 0.55) return n > 0.5 ? C.t0 : C.m0; // 남색·청록 그림자
      if (lx + ly < -0.6 && n > 0.3) return C.m3;
      return n > 0.85 ? C.m3 : n > 0.4 ? C.m2 : C.m1;
    });
    for (let i = 0; i < 6; i++) { const x = cx + (R() - 0.5) * 40, y = by - 50 - R() * 40; P.rect(g, x, y, 2, 2, C.r2); P.set(g, x, y, C.r3); }
    P.outline(g); return g;
  }
  function lamppost() {
    const g = P.make(32, 100), cx = 16, by = 92;
    P.rect(g, cx - 4, by - 4, 8, 4, C.k0);
    P.rect(g, cx - 1, by - 56, 3, 52, (x) => (x > cx ? C.o : C.k1));
    P.rect(g, cx - 6, by - 58, 13, 2, C.k1);
    P.rect(g, cx - 5, by - 72, 11, 13, (x, y) => (x === cx - 5 || x === cx + 5 ? C.k0 : y < by - 68 ? C.y3 : C.y2));
    P.rect(g, cx - 1, by - 72, 3, 13, C.k0); P.rect(g, cx - 7, by - 75, 15, 3, C.k1); P.rect(g, cx - 2, by - 78, 5, 3, C.k0);
    P.outline(g); return g;
  }
  function fence() {
    const t = T(56);
    for (const u of [0.1, 0.5, 0.9]) cube(t, u - 0.05, 0.45, u + 0.05, 0.55, 0, 18, C.w3, sh(C.w2, C.w0));
    cube(t, 0.0, 0.47, 1.0, 0.53, 9, 12, C.w3, sh(C.w3, C.w1));
    cube(t, 0.0, 0.47, 1.0, 0.53, 15, 17, C.w3, sh(C.w3, C.w1));
    P.outline(t.g); return t.g;
  }
  function bush() {
    const g = P.make(64, 52), cx = 32, by = 38;
    for (const [dx, dy, r] of [[-8, -6, 9], [7, -7, 10], [0, -12, 9]]) P.ellipse(g, cx + dx, by + dy, r, r * 0.8, (x, y) => { const n = h(x, y, 8); return y > by + dy + 2 ? C.t0 : n > 0.8 ? C.m3 : n > 0.3 ? C.m2 : C.m1; });
    P.outline(g); return g;
  }
  function stall() { // 2×1 (u 방향) 시장 노점
    const t = T(110, 96, 32, 110 - 48);
    cube(t, 0.05, 0.25, 1.95, 0.85, 0, 20, woodTop, wood);
    for (const [u, v] of [[0.08, 0.2], [1.85, 0.2], [0.08, 0.85], [1.85, 0.85]]) cube(t, u, v, u + 0.07, v + 0.07, 20, 52, C.w2, sh(C.w2, C.w0));
    // 줄무늬 차양
    P.prism(t.g, { ox: t.ox, oy: t.oy, pts: [[0, 0.1], [2, 0.1], [2, 1.05], [0, 1.05]], z0: 52, z1: 56,
      top: (x, y, u) => (Math.floor(u * 6) % 2 ? C.r2 : C.c1), side: (x, y, f, tt) => (Math.floor(tt * 12) % 2 ? C.r1 : C.c0) });
    // 진열 상품
    const goods = [[0.3, C.r3, C.r2], [0.7, C.p2, C.p1], [1.1, C.y1, C.w4], [1.5, C.m2, C.m1]];
    for (const [u, a, b] of goods) { const p = scr(t, u, 0.55, 20); for (let i = 0; i < 6; i++) P.ellipse(t.g, p[0] + (i % 3) * 4 - 4, p[1] - 3 - Math.floor(i / 3) * 3, 2.2, 2, i % 2 ? a : b); }
    P.outline(t.g); return t.g;
  }
  function well() {
    const g = cylinder(64, 80, 13, 16, [C.s3, C.s2, C.s0], (x, y, s) => ((y % 4 === 0) ? C.n0 : null), 58);
    P.rect(g, 19, 14, 2, 32, C.w1); P.rect(g, 43, 14, 2, 32, C.w1);
    P.poly(g, [[14, 16], [32, 6], [50, 16], [32, 20]], (x, y) => (h(x, y, 2) > 0.7 ? C.n3 : C.n2));
    P.rect(g, 30, 20, 3, 10, C.c0); P.rect(g, 28, 30, 7, 5, C.w3);
    P.outline(g); return g;
  }

  // ── 주방 문 (닫힘 → 열림 3프레임) ──────────────────────────
  function kdoor(frame) {   // 기둥·상인방은 캐릭터(64px)보다 높게, 문짝은 허리~가슴 높이의 스윙 도어
    const t = T(124);
    const post = (x, y, f, tt, s) => (f.nu > f.nv ? C.w1 : h(x, y, 2) > 0.85 ? C.w4 : C.w3);
    cube(t, 0.3, 0.0, 0.7, 0.12, 0, 76, C.w4, post);
    cube(t, 0.3, 0.88, 0.7, 1.0, 0, 76, C.w4, post);
    cube(t, 0.3, 0.0, 0.7, 1.0, 70, 76, (x, y) => (h(x, y, 3) > 0.8 ? C.w5 : C.w4), (x, y, f, tt, s) => (s < 0.2 ? C.w4 : f.nu > f.nv ? C.w1 : C.w2));
    const leaf = (x, y, f, tt, s) => { if (f.nu < 0.01 && f.nv < 0.01) return C.w2; const n = h(x, y, 4); if (Math.abs(s - 0.25) < 0.04 || Math.abs(s - 0.75) < 0.04) return C.k0; return (tt * 3) % 1 < 0.1 ? C.w1 : f.nu > f.nv ? (n > 0.8 ? C.w3 : C.w2) : n > 0.8 ? C.w4 : C.w3; };
    const z0 = 10, z1 = 46;
    if (frame === 0) P.prism(t.g, { ox: t.ox, oy: t.oy, pts: [[0.46, 0.12], [0.54, 0.12], [0.54, 0.88], [0.46, 0.88]], z0, z1, top: C.w3, side: leaf });
    if (frame === 1) P.prism(t.g, { ox: t.ox, oy: t.oy, pts: [[0.46, 0.12], [0.54, 0.12], [0.98, 0.62], [0.9, 0.66]], z0, z1, top: C.w3, side: leaf });
    if (frame === 2) P.prism(t.g, { ox: t.ox, oy: t.oy, pts: [[0.5, 0.12], [1.22, 0.12], [1.22, 0.2], [0.5, 0.2]], z0, z1, top: C.w3, side: leaf });
    P.outline(t.g); return t.g;
  }

  // ── 등록 ────────────────────────────────────────────────
  BB.buildFurniture = function (scene) {
    const reg = (key, g, oy, ox) => { P.register(scene, key, g, 'placeholder-furniture'); BB.TexOrigin[key] = [ox != null ? ox : 0.5, oy != null ? oy : (g.h - 16) / g.h]; };
    reg('stove', stove()); reg('oven', oven(false)); reg('oven_on', oven(true));
    reg('worktable', worktable()); reg('cutting', cutting());
    reg('sink', sink(false)); reg('sink_on', sink(true));
    reg('fridge', fridge(false)); reg('fridge_open', fridge(true));
    reg('shelf', shelf()); reg('toolrack', toolrack());
    reg('table', table()); reg('buffet', buffet()); reg('register', register());
    reg('stool', stool(), 40 / 56); reg('barrel', barrel(), 48 / 62); reg('trash', trash(), 40 / 54);
    reg('crate', crate()); reg('bookshelf', bookshelf()); reg('plant', plant(), 40 / 70);
    reg('sign_open', sign(true), 58 / 74); reg('sign_closed', sign(false), 58 / 74);
    reg('candelabra', candelabra(), 68 / 84); reg('bloomvase', bloomvase(), 64 / 80); reg('statue', statue(), 80 / 96);
    reg('bed', bed(), 60 / 84); reg('wardrobe', wardrobe()); reg('desk', desk()); reg('chest', chest()); reg('armchair', armchair()); reg('fireplace', fireplace());
    reg('tree0', tree(3), 112 / 128); reg('tree1', tree(9), 112 / 128); reg('lamppost', lamppost(), 92 / 100);
    reg('fence', fence()); reg('bush', bush(), 38 / 52); reg('stall', stall(), 86 / 110); reg('well', well(), 58 / 80);
    for (let f = 0; f < 3; f++) reg('kdoor' + f, kdoor(f));
    P.register(scene, 'lantern', lantern(), 'placeholder-prop');
    P.register(scene, 'pot_ov', potOverlay(), 'placeholder-prop');
    P.register(scene, 'pan_ov', panOverlay(), 'placeholder-prop');
  };
})();

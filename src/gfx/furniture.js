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
  // 냉장고(아이스박스): 짧은 다리 위 짙은 나무 몸통 · 쇠 테두리와 띠 · 위아래 두 문짝(이음매 · 쇠 손잡이 · 경첩) · 윗면 환기구
  function fridge(open) {
    const t = T(108), U0 = 0.14, U1 = 0.86, V0 = 0.14, V1 = 0.86;
    for (const [a, b] of [[U0 + 0.02, V0 + 0.02], [U1 - 0.08, V0 + 0.02], [U0 + 0.02, V1 - 0.08], [U1 - 0.08, V1 - 0.08]]) cube(t, a, b, a + 0.06, b + 0.06, 0, 5, null, sh(C.k1, C.k0));   // 다리
    cube(t, U0, V0, U1, V1, 5, 64,
      (x, y, u, v) => { if (u < 0.1 || v < 0.1 || u > 0.9 || v > 0.9) return C.k2; if (Math.abs(u - 0.5) < 0.22 && Math.abs(v - 0.5) < 0.12 && (Math.floor(u * 30) % 2 === 0)) return C.k0; return h(x, y, 3) > 0.85 ? C.w3 : C.w2; },
      (x, y, f, tt, s) => {
        const front = f.nv > f.nu;
        if (s < 0.05 || s > 0.95) return front ? C.k2 : C.k1;                 // 위·아래 쇠 테두리
        if (tt < 0.05 || tt > 0.95) return front ? C.k1 : C.k0;               // 모서리 쇠
        if (!front) { if (Math.abs(s - 0.4) < 0.02) return C.k0; return (tt * 3) % 1 < 0.05 ? C.w0 : h(x, y, 5) > 0.85 ? C.w2 : C.w1; }
        if (open && tt > 0.1 && tt < 0.9 && s > 0.08 && s < 0.92) {        // 열렸을 때: 차가운 내부와 선반
          const sl = Math.floor(s * 4), fs = s * 4 - sl;
          if (fs > 0.85) return C.k2;
          const j = Math.floor(tt * 6), hj = h(j, sl, 4);
          if (fs > 0.4 && hj > 0.25) return [C.r2, C.r3, C.t3, C.c1, C.m2][(j + sl) % 5];
          return C.t0;
        }
        if (Math.abs(s - 0.4) < 0.025) return C.o;                            // 위·아래 문짝 이음매
        if (Math.abs(s - 0.4) < 0.05) return C.k1;
        if (tt < 0.1 || tt > 0.9) return C.w0;                                // 문틀 그림자
        if (tt > 0.74 && tt < 0.8 && ((s > 0.14 && s < 0.32) || (s > 0.5 && s < 0.76))) return tt < 0.77 ? C.k2 : C.k0;   // 쇠 손잡이
        if (tt < 0.16 && (Math.abs(s - 0.12) < 0.025 || Math.abs(s - 0.32) < 0.025 || Math.abs(s - 0.52) < 0.025 || Math.abs(s - 0.84) < 0.025)) return C.y0; // 경첩
        if (Math.abs(s - 0.62) < 0.02 && tt > 0.24 && tt < 0.62) return C.k1;  // 아래 문짝 쇠띠
        return h(x, y, 6) > 0.86 ? C.w4 : C.w3;
      });
    if (open) { // 열린 아래 문짝
      const a = scr(t, U0, V1, 40), b = scr(t, -0.2, V1 + 0.12, 40), c = scr(t, -0.2, V1 + 0.12, 7), d = scr(t, U0, V1, 7);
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
  // 영업 표지판: 정문 벽과 나란히(u 방향) 선 나무 판. 앞면(+v)에 꽃 문양
  function sign(open) {
    const t = T(74), bloom = ['...####...', '...####...', '##.####.##', '####oo####', '####oo####', '##.####.##', '...####...', '...####...', '....mm....', '..mmmm....', '....mm....'];
    for (const u of [0.16, 0.8]) { cube(t, u - 0.03, 0.24, u + 0.07, 0.76, 0, 4, C.w3, sh(C.w2, C.w0)); cube(t, u, 0.46, u + 0.05, 0.54, 4, 22, C.w3, sh(C.w3, C.w1)); }
    cube(t, 0.06, 0.45, 0.96, 0.55, 20, 44, C.w4, (x, y, f, a, s) => {
      if (f.nu > f.nv) return C.w1;
      const px = Math.floor(a * 28.8), py = Math.floor(s * 24);
      if (px < 2 || px > 26 || py < 2 || py > 21) return h(x, y, 1) > 0.8 ? C.w4 : C.w3;
      const k = (bloom[py - 6] || '')[px - 9];
      if (k === '#') return open ? C.y2 : C.s3; if (k === 'o') return open ? C.r3 : C.s1;
      if (k === 'm') return open ? C.m2 : C.s1;
      return open ? (py < 4 ? C.r2 : C.r1) : py < 4 ? C.n2 : C.n1;
    });
    cube(t, 0.02, 0.4, 1.0, 0.6, 44, 47, C.w5, sh(C.w4, C.w1));                                                          // 판 위 덮개
    P.outline(t.g); return t.g;
  }
  // 등불 상자: 바닥이 마름모인 유리 상자 + 네 귀 쇠테 + 층진 지붕. (cu, cv) 가운데 칸 좌표 · z 유리 아래 높이 · r 반폭 · hg 유리 높이
  function lampBox(t, cu, cv, z, r, hg) {
    const c = (q, z0, z1, top, side) => cube(t, cu - q, cv - q, cu + q, cv + q, z0, z1, top, side);
    c(r + 0.04, z - 2, z, C.k1, sh(C.k1, C.k0));
    c(r, z, z + hg, C.k0, (x, y, f, a, s) => (a < 0.16 || a > 0.84 ? C.k0 : f.nu > f.nv ? (s < 0.3 ? C.y2 : C.y1) : s < 0.45 ? C.y3 : C.y2));
    c(r + 0.06, z + hg, z + hg + 2, C.k2, sh(C.k1, C.k0));
    c(r - 0.02, z + hg + 2, z + hg + 4, C.k1, sh(C.k1, C.k0));
    c(r * 0.4, z + hg + 4, z + hg + 7, C.k1, sh(C.k1, C.k0));
  }
  // 벽등: 벽에서 바깥으로 뻗은 쇠팔 끝에 매달린 등불. side L = +v 를 보는 벽 · R = +u 를 보는 벽. 기준점 (24, 10) = 벽에 박힌 자리
  function lantern(side) {
    const g = P.make(48, 44), t = { g, ox: 24, oy: 10 }, L = side === 'L', a = 0.3, box = (n0, n1, w, z0, z1, top, s) => (L ? cube(t, -w, n0, w, n1, z0, z1, top, s) : cube(t, n0, -w, n1, w, z0, z1, top, s));
    box(0, 0.03, 0.08, -7, 5, C.k1, sh(C.k1, C.k0));                                                                     // 벽 받침쇠
    box(0.03, a + 0.03, 0.025, 1, 3, C.k2, sh(C.k1, C.k0));                                                              // 쇠팔
    lampBox(t, L ? 0 : a, L ? a : 0, -17, 0.13, 11);
    P.outline(g); return g;
  }
  // 전등 스위치: +v 를 보는 벽에 붙은 황동 판 + 위아래로 젖히는 손잡이 (켜짐: 위 · 꺼짐: 아래). 기준점 (16, 16) = 판 가운데
  function lightSwitch(on) {
    const g = P.make(32, 32), t = { g, ox: 16, oy: 16 };
    cube(t, -0.14, 0, 0.14, 0.04, -7, 7, C.y3, (x, y, f, a, s) => (f.nu > f.nv ? C.y1 : a < 0.12 || s < 0.1 ? C.y3 : a > 0.88 || s > 0.9 ? C.y1 : C.y2));
    cube(t, -0.05, 0.04, 0.05, 0.06, -4, 4, C.k0, sh(C.k0, C.k0));                                                       // 손잡이가 움직이는 홈
    cube(t, -0.045, 0.06, 0.045, 0.14, on ? 0 : -4, on ? 4 : 0, C.c2, sh(on ? C.c2 : C.c1, C.c0));
    P.outline(g); return g;
  }
  // 촛대: 팔이 u 방향으로 뻗는다 (촛불 위치는 maps.js 의 flames 와 맞춘다)
  function candelabra() {
    const t = T(84), g = t.g;
    cube(t, 0.36, 0.36, 0.64, 0.64, 0, 3, C.k1, sh(C.k1, C.k0)); cube(t, 0.43, 0.43, 0.57, 0.57, 3, 6, C.k1, sh(C.k1, C.k0));
    cube(t, 0.47, 0.47, 0.53, 0.53, 6, 44, C.k1, sh(C.k1, C.k0));
    cube(t, 0.17, 0.47, 0.83, 0.53, 40, 42, C.k2, sh(C.k1, C.k0));
    for (const [du, z] of [[-0.3, 42], [0, 46], [0.3, 42]]) { const c = (r, a, b, top, s) => cube(t, 0.5 + du - r, 0.5 - r, 0.5 + du + r, 0.5 + r, a, b, top, s); c(0.07, z, z + 2, C.k2, sh(C.k2, C.k1)); c(0.035, z + 2, z + 9, C.c2, sh(C.c1, C.c0)); }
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
  // 잎 묶음: 작은 잎(3~4픽셀)을 아래 그늘 → 위 빛 순서로 겹쳐 찍는다. 가장자리가 잎 모양으로 들쭉날쭉해지고 묶음 사이에 그늘이 남는다
  const LEAF = [[[0, 0], [1, 0], [2, 0], [1, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]]];
  function leaves(g, cx, cy, rx, ry, R, lit) {   // lit: 묶음 전체 밝기 (-1 뒤쪽 그늘 ~ 1 위쪽 빛)
    const TONE = [C.t0, C.m0, C.m1, C.m2, C.m3], list = [];
    P.ellipse(g, cx, cy + 1, rx - 1.5, ry - 1.5, lit < 0 ? C.t0 : C.m0);
    for (let i = 0; i < rx * ry * 0.95; i++) {
      const a = R() * Math.PI * 2, d = Math.sqrt(R()), dx = Math.cos(a) * d, dy = Math.sin(a) * d;
      list.push([dx, dy, Math.floor(R() * 4), (R() - 0.5) * 0.5]);
    }
    list.sort((p, q) => q[1] - p[1]);
    for (const [dx, dy, k, j] of list) {
      const l = -dx * 0.45 - dy * 0.95 + lit * 0.45 + j, c = TONE[l > 0.95 ? 4 : l > 0.35 ? 3 : l > -0.25 ? 2 : l > -0.8 ? 1 : 0];
      for (const [x, y] of LEAF[k]) P.set(g, cx + dx * rx + x - 1, cy + dy * ry + y, c);
    }
  }
  // 가지: 밑이 굵고 끝이 가는 꺾은선. 왼쪽은 빛, 오른쪽은 그늘
  function limb(g, pts, w0, w1) {
    const n = pts.length - 1;
    for (let i = 0; i < n; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], len = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
      for (let j = 0; j <= len; j++) {
        const q = j / len, w = Math.max(1, Math.round(w0 + (w1 - w0) * ((i + q) / n))), x = Math.round(x0 + (x1 - x0) * q - w / 2), y = Math.round(y0 + (y1 - y0) * q);
        for (let k = 0; k < w; k++) P.set(g, x + k, y, k === 0 && w > 2 ? C.w3 : k >= w * 0.65 ? C.w0 : P.hash(x + k, Math.floor(y / 4), 3) > 0.7 ? C.w2 : C.w1);
      }
    }
  }
  function tree(kind) {
    const g = P.make(80, 128), cx = 40, by = 112, R = P.rng(kind ? 9 : 3), at = (l) => l.map(([x, y]) => [cx + x, by + y]);
    // [x, y, 가로, 세로, 밝기] — 뒤 묶음부터. 묶음 사이가 벌어진 곳으로 가지가 보인다
    const T = kind ? {
      limbs: [[[[1, -1], [0, -22], [3, -44], [1, -70]], 8, 3], [[[1, -26], [-9, -38], [-19, -46]], 4, 2], [[[2, -34], [12, -45], [21, -53]], 4, 2], [[[2, -52], [-7, -62], [-13, -70]], 3, 2]],
      back: [[-9, -56, 11, 8, -1], [12, -66, 11, 8, -1], [1, -78, 12, 9, -1]],
      front: [[-22, -47, 11, 7, -0.2], [23, -54, 11, 7, -0.3], [8, -51, 9, 6, -0.5], [-15, -68, 12, 8, 0.3], [16, -73, 12, 8, 0], [-4, -61, 9, 6, 0], [1, -88, 13, 9, 0.7]],
    } : {
      limbs: [[[[0, -1], [1, -20], [-1, -40], [2, -62]], 9, 3], [[[0, -24], [11, -36], [22, -42]], 5, 2], [[[0, -30], [-12, -41], [-22, -50]], 5, 2], [[[0, -46], [9, -58], [13, -68]], 3, 2]],
      back: [[-11, -62, 12, 9, -1], [13, -56, 11, 8, -1], [2, -74, 13, 9, -1]],
      front: [[24, -43, 11, 7, -0.3], [-24, -51, 12, 8, 0], [-8, -46, 9, 6, -0.5], [19, -64, 12, 8, 0], [5, -60, 10, 7, 0], [-14, -72, 13, 9, 0.5], [7, -84, 13, 9, 0.6]],
    };
    for (const b of T.back) leaves(g, cx + b[0], by + b[1], b[2], b[3], R, b[4]);
    P.poly(g, at([[-9, 0], [-4, -9], [5, -9], [10, 0], [4, -2], [0, 1], [-4, -2]]), (x) => (x < cx - 3 ? C.w2 : x > cx + 3 ? C.w0 : C.w1));   // 뿌리목
    for (const [pts, w0, w1] of T.limbs) limb(g, at(pts), w0, w1);
    for (const b of T.front) leaves(g, cx + b[0], by + b[1], b[2], b[3], R, b[4]);
    for (const b of T.front) if (R() > 0.35) { const x = cx + b[0] + Math.round((R() - 0.5) * b[2]), y = by + b[1] + Math.round(R() * b[3] * 0.6); P.rect(g, x, y, 2, 2, C.r2); P.set(g, x, y, C.r3); }   // 붉은 열매
    P.outline(g); return g;
  }
  // 가로등: 돌 받침 + 쇠기둥 + 네모 등불 (바닥 칸과 같은 방향)
  function lamppost() {
    const t = { g: P.make(32, 100), ox: 16, oy: 76 }, c = (r, z0, z1, top, side) => cube(t, 0.5 - r, 0.5 - r, 0.5 + r, 0.5 + r, z0, z1, top, side);
    c(0.18, 0, 5, C.s3, sh(C.s2, C.s0)); c(0.1, 5, 11, C.k1, sh(C.k1, C.k0)); c(0.035, 11, 57, C.k1, sh(C.k1, C.o)); c(0.07, 40, 42, C.k2, sh(C.k1, C.k0));
    lampBox(t, 0.5, 0.5, 59, 0.15, 13);
    P.outline(t.g); return t.g;
  }
  function fence() {
    const t = T(56);
    for (const u of [0.1, 0.5, 0.9]) cube(t, u - 0.05, 0.45, u + 0.05, 0.55, 0, 18, C.w3, sh(C.w2, C.w0));
    cube(t, 0.0, 0.47, 1.0, 0.53, 9, 12, C.w3, sh(C.w3, C.w1));
    cube(t, 0.0, 0.47, 1.0, 0.53, 15, 17, C.w3, sh(C.w3, C.w1));
    P.outline(t.g); return t.g;
  }
  function bush() {
    const g = P.make(64, 52), cx = 32, by = 38, R = P.rng(8);
    for (const b of [[1, -12, 9, 6, -0.8], [-9, -6, 9, 6, 0], [9, -6, 10, 6, -0.3], [-3, -13, 8, 6, 0.6], [2, -4, 8, 5, 0.1]]) leaves(g, cx + b[0], by + b[1], b[2], b[3], R, b[4]);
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
  function kdoor(frame, rot) {   // 기둥·상인방은 캐릭터(64px)보다 높게, 문짝은 허리~가슴 높이의 스윙 도어
    const t = T(124);
    const sw = (q) => (rot ? q.map(([u, v]) => [v, u]) : q);
    const cube = (t, u0, v0, u1, v1, z0, z1, top, side) => P.prism(t.g, { ox: t.ox, oy: t.oy, pts: sw([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]), z0, z1, top, side });
    const leafP = (pts, z0, z1, top, side) => P.prism(t.g, { ox: t.ox, oy: t.oy, pts: sw(pts), z0, z1, top, side });
    const post = (x, y, f, tt, s) => (f.nu > f.nv ? C.w1 : h(x, y, 2) > 0.85 ? C.w4 : C.w3);
    cube(t, 0.3, 0.0, 0.7, 0.12, 0, 76, C.w4, post);
    cube(t, 0.3, 0.88, 0.7, 1.0, 0, 76, C.w4, post);
    cube(t, 0.3, 0.0, 0.7, 1.0, 70, 76, (x, y) => (h(x, y, 3) > 0.8 ? C.w5 : C.w4), (x, y, f, tt, s) => (s < 0.2 ? C.w4 : f.nu > f.nv ? C.w1 : C.w2));
    // 양쪽으로 열리는 식당 스윙 도어: 문짝 두 장, 둥근 유리창(황동 테), 아래 철판
    const leaf = (x, y, f, tt, s) => {
      if (f.nu < 0.01 && f.nv < 0.01) return C.w2;
      const d = Math.hypot((tt - 0.5) / 0.3, (s - 0.3) / 0.13);
      if (d < 0.7) return d < 0.35 && s < 0.3 ? C.t4 : s < 0.3 ? C.t3 : C.t2;
      if (d < 1) return C.y1;
      if (s > 0.84) return f.nu > f.nv ? C.k0 : C.k1;
      if (s < 0.04 || tt < 0.08 || tt > 0.92) return C.w1;
      return f.nu > f.nv ? (h(x, y, 4) > 0.85 ? C.w3 : C.w2) : h(x, y, 4) > 0.85 ? C.w4 : C.w3;
    };
    const z0 = 8, z1 = 54, L = 0.37, th = 0.035, ang = [0, 0.75, 1.45][frame];
    const panel = (hv, dir) => {   // hv: 경첩 v 위치, dir: 닫힐 때 뻗는 방향(+1/-1)
      const eu = 0.5 + Math.sin(ang) * L, ev = hv + dir * Math.cos(ang) * L;
      const nu = -(ev - hv) / L * th, nv = (eu - 0.5) / L * th;
      leafP([[0.5 - nu, hv - nv], [eu - nu, ev - nv], [eu + nu, ev + nv], [0.5 + nu, hv + nv]], z0, z1, C.w3, leaf);
    };
    panel(0.12, 1); panel(0.88, -1);
    P.outline(t.g); return t.g;
  }


  // ── 식당 v2 가구 ─────────────────────────────────────────
  const circle = (cu, cv, r, n = 16) => Array.from({ length: n }, (_, i) => [cu + Math.cos((i / n) * Math.PI * 2) * r, cv + Math.sin((i / n) * Math.PI * 2) * r]);
  // 둥근 테이블: 가운데 기둥 + 둥근 상판
  function rtable() {
    const t = T(70);
    P.prism(t.g, { ox: t.ox, oy: t.oy, pts: circle(0.5, 0.5, 0.2, 10), z0: 0, z1: 3, top: C.w1, side: sh(C.w1, C.w0) });
    cube(t, 0.45, 0.45, 0.55, 0.55, 3, 17, null, sh(C.w2, C.w0));
    cloth(t, circle(0.5, 0.5, 0.47, 20), (u, v) => 0.47 - Math.hypot(u - 0.5, v - 0.5), 20, 8, 5);
    P.outline(t.g); return t.g;
  }
  // 천 덮은 사각 테이블 (별실)
  function ltable() {
    const t = T(70);
    for (const [a, b] of [[0.1, 0.1], [0.84, 0.1], [0.1, 0.84], [0.84, 0.84]]) cube(t, a, b, a + 0.06, b + 0.06, 0, 2, null, sh(C.w1, C.w0));
    rectCloth(t, [0.1, 0.1, 0.9, 0.9], 19, 17, 3);   // 바닥까지 늘어진 식탁보
    P.outline(t.g); return t.g;
  }

  // ── 흰 식탁보 (파란 포인트) ──────────────────────────────
  // pts: 상판 윤곽(uv), edge(u, v): 가장자리까지 거리. 윗면에 파란 테두리선, 늘어진 천 밑단에 파란 띠
  function cloth(t, pts, edge, z, drop, seed) {
    P.prism(t.g, { ox: t.ox, oy: t.oy, pts, z0: z - drop, z1: z + 1,
      top: (x, y, u, v) => {
        if (u === undefined) return C.c2;
        const e = edge(u, v);
        if (e < 0.025) return C.c1;                                   // 접힌 가장자리
        if (e > 0.05 && e < 0.08) return C.bl1;                       // 파란 테두리선
        return C.c2;
      },
      side: (x, y, f, tt, s) => {
        const dk = f.nu > f.nv, fold = (tt * Math.max(3, Math.round(drop / 2.5))) % 1 < 0.12;
        if (s > 0.6 && s < 0.82) return dk ? C.bl0 : C.bl1;         // 밑단 파란 띠
        if (s >= 0.82) return dk ? C.c0 : C.c1;
        return dk ? (fold ? C.c0 : C.c1) : fold ? C.c1 : C.c2;
      } });
  }
  const rectPts = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const rectEdge = (u0, v0, u1, v1) => (u, v) => Math.min(u - u0, u1 - u, v - v0, v1 - v);
  const rectCloth = (t, b, z, drop, seed) => { const o = 0.035, r = [b[0] - o, b[1] - o, b[2] + o, b[3] + o]; cloth(t, rectPts(...r), rectEdge(...r), z, drop, seed); };

  // ── 식당 테이블 (정사각 · 2인용 · 직사각 · 대형): 원목 다리 + 흰 식탁보 ─────
  const leg = (t, u, v, z, w = 0.075) => cube(t, u, v, u + w, v + w, 0, z, null, (x, y, f, tt, s) => (f.nu > f.nv ? (tt > 0.7 ? C.w1 : C.w0) : tt < 0.3 ? C.w3 : s > 0.9 ? C.w1 : C.w2));
  function fourLegs(t, b, z, w) {
    const [u0, v0, u1, v1] = b, i = 0.1;
    for (const [u, v] of [[u0 + i, v0 + i], [u1 - i - (w || 0.075), v0 + i], [u0 + i, v1 - i - (w || 0.075)], [u1 - i - (w || 0.075), v1 - i - (w || 0.075)]]) leg(t, u, v, z - 9, w);
  }
  // 정사각 4인 테이블 (1×1)
  function sqtable() {
    const t = T(70), b = [0.08, 0.08, 0.92, 0.92];
    fourLegs(t, b, 21); rectCloth(t, b, 21, 9, 11);
    P.outline(t.g); return t.g;
  }
  // 2인 마주보기 테이블 (1×1): 가운데 기둥 + 십자 받침, 작은 상판 위 러너 — along 방향으로 두 사람이 마주 앉는다
  function duotable(along) {
    const t = T(70), b = along === 'u' ? [0.14, 0.2, 0.86, 0.8] : [0.2, 0.14, 0.8, 0.86];
    cube(t, 0.22, 0.46, 0.78, 0.54, 0, 3, C.w2, sh(C.w1, C.w0));
    cube(t, 0.46, 0.22, 0.54, 0.78, 0, 3, C.w2, sh(C.w1, C.w0));
    cube(t, 0.44, 0.44, 0.56, 0.56, 3, 16, null, (x, y, f, tt, s) => (f.nu > f.nv ? C.w0 : tt < 0.35 ? C.w3 : C.w2));
    cube(t, 0.38, 0.38, 0.62, 0.62, 13, 16, C.w2, sh(C.w2, C.w1));
    rectCloth(t, b, 20, 7, 23);
    P.outline(t.g); return t.g;
  }
  // 직사각 4~6인 테이블: along 'u'(2×1) | 'v'(1×2)
  function longtable(along) {
    const U = along === 'u', t = U ? T(80, 96, 32, 80 - 48) : T(80, 96, 64, 80 - 48);
    const b = U ? [0.06, 0.1, 1.94, 0.9] : [0.1, 0.06, 0.9, 1.94];
    fourLegs(t, b, 21, 0.085);
    // 바닥 가로대(스트레처)
    if (U) cube(t, 0.2, 0.47, 1.8, 0.53, 4, 6, C.w2, sh(C.w2, C.w0)); else cube(t, 0.47, 0.2, 0.53, 1.8, 4, 6, C.w2, sh(C.w2, C.w0));
    rectCloth(t, b, 21, 9, 37);
    P.outline(t.g); return t.g;
  }
  // 대형 4~8인 테이블 (2×2): 두꺼운 다리, 가로대, 마구리판, 가운데 러너
  function bigtable() {
    const t = T(96, 128, 64, 96 - 64), b = [0.06, 0.06, 1.94, 1.94];
    fourLegs(t, b, 22, 0.1);
    leg(t, 0.95, 0.16, 13, 0.1); leg(t, 0.95, 1.74, 13, 0.1);   // 가운데 보조 다리
    cube(t, 0.2, 0.96, 1.8, 1.04, 4, 6, C.w2, sh(C.w2, C.w0));
    rectCloth(t, b, 22, 10, 53);
    P.outline(t.g); return t.g;
  }
  // 의자: dir = 테이블 쪽 방향. 등받이는 반대편
  // 손님 의자: 밝은 원목 틀 + 파란 방석·등받이 쿠션(크림색 테두리) — 식탁보와 한 벌. staff: 직원 휴게 의자(원목)
  // backOnly: 앞쪽 등받이(l·u)만 따로 — 앉은 사람 위에 겹쳐 그려 등을 가린다
  function chair(dir, staff, backOnly) {
    const t = T(76);
    const back = { r: [0.18, 0.2, 0.28, 0.8], l: [0.72, 0.2, 0.82, 0.8], d: [0.2, 0.18, 0.8, 0.28], u: [0.2, 0.72, 0.8, 0.82] }[dir];
    const alongV = dir === 'r' || dir === 'l';
    const oak = (x, y, f, tt, s) => (f.nu > f.nv ? (tt > 0.6 ? C.w2 : C.w3) : tt < 0.35 ? C.w5 : C.w4);
    const pad = (x, y, f, tt, s) => {                                   // 쿠션 옆면: 크림 테두리 + 파랑
      if (s < 0.22 || s > 0.82) return f.nu > f.nv ? C.c0 : C.c1;
      return f.nu > f.nv ? C.bl0 : C.bl1;
    };
    // 등받이: 양쪽 기둥 + 위 가로대 (+ 손님 의자는 가운데 쿠션)
    const drawBack = (z1) => {
      const [u0, v0, u1, v1] = back, pw = 0.09;
      const p1 = alongV ? [u0, v0, u1, v0 + pw] : [u0, v0, u0 + pw, v1], p2 = alongV ? [u0, v1 - pw, u1, v1] : [u1 - pw, v0, u1, v1];
      cube(t, ...p1, 14, z1, C.w5, oak); cube(t, ...p2, 14, z1, C.w5, oak);
      const inner = alongV ? [u0 + 0.01, v0 + pw, u1 - 0.01, v1 - pw] : [u0 + pw, v0 + 0.01, u1 - pw, v1 - 0.01];
      if (staff) { cube(t, ...inner, z1 - 12, z1 - 9, C.w4, oak); cube(t, ...inner, z1 - 5, z1 - 1, C.w5, oak); return; }
      cube(t, ...inner, 19, z1 - 4, C.bl2, pad);
      cube(t, ...(alongV ? [u0, v0, u1, v1] : [u0, v0, u1, v1]), z1 - 4, z1, C.w5, oak);   // 위 가로대
    };
    if (backOnly) {
      drawBack(28);
      const g = t.g, on = (x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h && g.d[(y * g.w + x) * 4 + 3] > 40, low = [];
      for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (!on(x, y) && on(x, y - 1) && !on(x, y + 1)) low.push((y * g.w + x) * 4 + 3);
      P.outline(g); low.forEach((i) => { g.d[i] = 0; });   // 아래쪽 외곽선은 뺀다: 좌판과 이어지는 곳이라 빈 의자에 줄이 생긴다
      return g;
    }
    const behind = dir === 'r' || dir === 'd';
    if (behind) drawBack(40);
    for (const [a, b] of [[0.2, 0.2], [0.74, 0.2], [0.2, 0.74], [0.74, 0.74]]) cube(t, a, b, a + 0.06, b + 0.06, 0, 14, null, oak);
    cube(t, 0.22, 0.47, 0.78, 0.53, 5, 7, C.w3, oak);                                           // 다리 가로대
    cube(t, 0.18, 0.18, 0.82, 0.82, 12, 15, C.w4, (x, y, f) => (f.nu > f.nv ? C.w2 : C.w4));    // 좌판 틀
    if (staff) cube(t, 0.2, 0.2, 0.8, 0.8, 15, 17, (x, y, u, v) => ((u * 4) % 1 < 0.1 ? C.w3 : C.w4), sh(C.w3, C.w2));
    else cube(t, 0.2, 0.2, 0.8, 0.8, 15, 19, (x, y, u, v) => {                                   // 방석
      if (u === undefined) return C.bl1;
      const e = Math.min(u - 0.2, 0.8 - u, v - 0.2, 0.8 - v);
      if (e < 0.04) return C.c1;                                                                  // 크림 테두리
      if (Math.hypot(u - 0.5, v - 0.5) < 0.04) return C.bl0;                                     // 가운데 단추
      return (u + v) < 0.85 ? C.bl2 : C.bl1;
    }, pad);
    if (!behind) drawBack(28);   // 앞쪽 등받이는 낮게 (앉은 손님을 가리지 않게)
    P.outline(t.g); return t.g;
  }
  // 바 의자: 아래로 벌어진 원목 다리 4개 + 황동 발받침 링 + 파란 방석 (손님 의자와 한 벌)
  function barstool() {
    const g = P.make(64, 64), by = 48, cx = 32, top = by - 23;
    const leg = (x0, y0, x1, y1, c) => { P.line(g, x0, y0, x1, y1, c); P.line(g, x0 + 1, y0, x1 + 1, y1, c); };
    leg(cx - 4, top - 1, cx - 7, by - 3, C.w2); leg(cx + 3, top - 1, cx + 6, by - 3, C.w2);               // 뒤 다리
    for (let x = cx - 10; x <= cx + 10; x++) for (let y = by - 14; y <= by - 4; y++) {
      const d = ((x - cx) / 10) ** 2 + ((y - (by - 9)) / 4.5) ** 2, d2 = ((x - cx) / 8.5) ** 2 + ((y - (by - 9)) / 3.2) ** 2;
      if (d <= 1 && d2 > 1) P.set(g, x, y, y > by - 9 ? C.y1 : C.y0);   // 황동 발받침 링
    }
    leg(cx - 7, top, cx - 12, by, C.w4); leg(cx + 6, top, cx + 11, by, C.w3);                              // 앞 다리 (벌어짐)
    P.set(g, cx - 12, by - 1, C.w5);
    P.ellipse(g, cx, top + 1, 10, 4.5, C.w3);                                                               // 좌판 받침
    P.ellipse(g, cx, top - 1, 10, 4.5, C.w4);
    P.ellipse(g, cx, top - 3, 10, 4.5, (x, y) => (y > top - 3 ? C.bl1 : C.bl0));                           // 방석 옆면
    P.ellipse(g, cx, top - 5, 10, 4.5, (x, y) => {                                                          // 방석 윗면
      const d = ((x - cx) / 10) ** 2 + ((y - (top - 5)) / 4.5) ** 2;
      if (d > 0.7) return C.c1;                                                                              // 크림 테두리
      return x < cx - 2 && y < top - 5 ? C.bl2 : C.bl1;
    });
    P.set(g, cx, top - 5, C.bl0);
    P.outline(g); return g;
  }
  // 바 카운터: along = 'v'(세로로 이어짐) | 'u'(가로) | 'c'(모서리)
  function counter(along) {
    const t = T(80);
    const body = (x, y, f, tt, s) => {
      if (s > 0.9) return C.w0;
      const pl = (tt * 2) % 1;
      if (pl < 0.08 || pl > 0.92 || s < 0.12 || s > 0.82) return f.nu > f.nv ? C.w0 : C.w1;
      return f.nu > f.nv ? (h(x, y, 2) > 0.85 ? C.w2 : C.w1) : h(x, y, 2) > 0.85 ? C.w3 : C.w2;
    };
    // 윗판: 흰 대리석 (회색 결 · 앞 모서리 그림자)
    const marble = (x, y, u, v) => {
      if (u === undefined) return C.c1;
      const k = (u * 1.6 + v * 0.8 + Math.sin(v * 9 + u * 4) * 0.12) * 2.2, f = k - Math.floor(k);
      if (Math.abs(f - 0.5) < 0.03) return C.s4;                       // 회색 결
      if (Math.abs(f - 0.56) < 0.025) return C.c1;
      return C.c2;
    };
    const edge = (x, y, f, tt, s) => (s < 0.35 ? C.c2 : f.nu > f.nv ? C.c0 : C.c1);
    // 모서리: 위(-v)·왼쪽(-u)으로 이어지는 L자 — 안쪽 구석이 튀어나오지 않게 두 조각으로 (뒤 조각 먼저)
    const parts = along === 'v' ? [[0.12, 0, 0.88, 1]] : along === 'u' ? [[0, 0.12, 1, 0.88]] : [[0, 0.12, 0.12, 0.88], [0.12, 0, 0.88, 0.88]];
    const inset = (r) => (along === 'v' ? [r[0] + 0.04, r[1], r[2] - 0.04, r[3]] : along === 'u' ? [r[0], r[1] + 0.04, r[2], r[3] - 0.04]
      : r[0] === 0 ? [0, r[1] + 0.04, r[2] + 0.04, r[3] - 0.04] : [r[0] + 0.04, 0, r[2] - 0.04, r[3] - 0.04]);
    for (const r of parts) cube(t, ...inset(r), 0, 28, null, body);
    for (const r of parts) cube(t, ...r, 28, 32, marble, edge);
    P.outline(t.g); return t.g;
  }
  // 그릇장: 유리문 안에 접시
  function dishcab() {
    const t = T(110);
    cube(t, 0.08, 0.2, 0.92, 0.85, 0, 70, (x, y) => (h(x, y, 2) > 0.85 ? C.w3 : C.w2), (x, y, f, tt, s) => {
      if (f.nu > f.nv) return (s * 4) % 1 < 0.06 ? C.w0 : C.w1;
      if (s < 0.06) return C.w4;
      if (s > 0.62) { if (s > 0.94 || Math.abs(tt - 0.5) < 0.03 || (s - 0.62) * 3 % 1 < 0.06) return C.w1; return Math.abs(tt - 0.45) < 0.03 && s > 0.7 && s < 0.8 ? C.y2 : C.w2; }
      if (tt < 0.07 || tt > 0.93 || Math.abs(tt - 0.5) < 0.025) return C.w1;
      const row = Math.floor((s - 0.06) / 0.19), fs = ((s - 0.06) / 0.19) % 1;
      if (fs > 0.86) return C.w3;                                    // 선반
      const k = ((tt - 0.07) / 0.86) * 5 % 1;
      if (fs > 0.25 && Math.abs(k - 0.5) < 0.38) return k < 0.3 ? C.c2 : (row % 2 ? C.b1 : C.c1); // 세워 둔 접시
      return C.n0;
    });
    P.outline(t.g); return t.g;
  }
  // 냄비 걸이
  function potrack() {
    const t = T(108);
    cube(t, 0.12, 0.42, 0.2, 0.58, 0, 70, C.w3, sh(C.w2, C.w0));
    cube(t, 0.8, 0.42, 0.88, 0.58, 0, 70, C.w3, sh(C.w2, C.w0));
    cube(t, 0.12, 0.46, 0.88, 0.54, 64, 68, C.k2, sh(C.k1, C.k0));
    cube(t, 0.16, 0.3, 0.84, 0.7, 8, 11, C.w3, sh(C.w2, C.w1));
    [[0.3, 'pot', C.y0], [0.5, 'pan', C.k1], [0.7, 'pot', C.k1]].forEach(([u, k, col]) => {
      const p = scr(t, u, 0.5, 64); P.rect(t.g, p[0], p[1], 1, 5, C.k0);
      if (k === 'pot') { P.rect(t.g, p[0] - 5, p[1] + 5, 11, 9, (x) => (x < p[0] - 1 ? col : C.k0)); P.rect(t.g, p[0] - 6, p[1] + 5, 13, 2, C.k2); }
      else { P.ellipse(t.g, p[0], p[1] + 12, 6, 6, (x) => (x < p[0] ? C.k1 : C.k0)); P.rect(t.g, p[0], p[1] + 4, 1, 3, C.w1); }
    });
    // 아래 선반의 그릇
    const q = scr(t, 0.5, 0.5, 11); P.ellipse(t.g, q[0] - 6, q[1] - 2, 5, 2.5, C.c1); P.ellipse(t.g, q[0] + 6, q[1] - 2, 4, 2, C.b1);
    P.outline(t.g); return t.g;
  }
  // 항아리 선반 (낮고 넓다)
  function jarshelf() {
    const t = T(84);
    for (const [a, b] of [[0.08, 0.25], [0.86, 0.25], [0.08, 0.75], [0.86, 0.75]]) cube(t, a, b, a + 0.06, b + 0.06, 0, 40, C.w3, sh(C.w2, C.w0));
    for (let i = 0; i < 3; i++) {
      const z = 2 + i * 18;
      cube(t, 0.06, 0.22, 0.94, 0.84, z, z + 2, C.w4, sh(C.w3, C.w1));
      if (i === 2) break;
      for (let k = 0; k < 3; k++) {
        const p = scr(t, 0.22 + k * 0.28, 0.6, z + 2), col = [C.t1, C.y0, C.r1, C.m1][(i * 3 + k) % 4], hh = 9 + ((i + k) % 2) * 3;
        P.ellipse(t.g, p[0], p[1] - hh / 2, 4.5, hh / 2, (x) => (x < p[0] - 1 ? col : x > p[0] + 2 ? C.o : col));
        P.rect(t.g, p[0] - 3, p[1] - hh - 2, 6, 2, C.c1); P.set(t.g, p[0] - 2, p[1] - hh / 2 - 1, C.c2);
      }
    }
    P.outline(t.g); return t.g;
  }
  // 괘종시계
  function clock() {
    const t = T(132);
    cube(t, 0.28, 0.3, 0.72, 0.7, 0, 12, C.w2, sh(C.w2, C.w0));
    cube(t, 0.32, 0.34, 0.68, 0.66, 12, 72, C.w2, (x, y, f, tt, s) => {
      if (f.nu > f.nv) return C.w0;
      if (tt > 0.25 && tt < 0.75 && s > 0.2 && s < 0.85) { if (tt < 0.3 || tt > 0.7 || s < 0.24 || s > 0.81) return C.y0; const pe = Math.abs(tt - 0.5) < 0.05 && s < 0.65; const bob = Math.hypot(tt - 0.5, (s - 0.68) * 1.2) < 0.1; return bob ? C.y2 : pe ? C.y1 : C.n0; }
      return h(x, y, 2) > 0.88 ? C.w3 : C.w1;
    });
    cube(t, 0.26, 0.28, 0.74, 0.72, 72, 94, C.w3, (x, y, f, tt, s) => {
      if (f.nu > f.nv) return C.w0;
      const d = Math.hypot(tt - 0.5, (s - 0.5) * 1.3);
      if (d < 0.32) { if (d > 0.27) return C.y1; const ang = Math.atan2(s - 0.5, tt - 0.5); if (d < 0.2 && (Math.abs(ang + 1.57) < 0.18 || Math.abs(ang) < 0.25 && d < 0.14)) return C.o; return C.c2; }
      return C.w2;
    });
    cube(t, 0.24, 0.26, 0.76, 0.74, 94, 98, C.w4, sh(C.w3, C.w1));
    P.outline(t.g); return t.g;
  }
  // 낮은 찬장 + 술병
  function sideboard() {
    const t = T(84);
    cube(t, 0.1, 0.12, 0.9, 0.88, 0, 26, woodTop, (x, y, f, tt, s) => {
      if (s > 0.9) return C.w0;
      const k = (tt * 3) % 1;
      if (k < 0.06 || s < 0.1) return f.nu > f.nv ? C.w0 : C.w1;
      if (Math.abs(k - 0.5) < 0.06 && Math.abs(s - 0.3) < 0.05) return C.y2;
      return wood(x, y, f, tt, s);
    });
    [[0.3, 0.4, C.m1], [0.45, 0.5, C.r1], [0.6, 0.35, C.t1], [0.7, 0.6, C.y0]].forEach(([u, v, col], i) => {
      const p = scr(t, u, v, 26), hh = 12 + (i % 2) * 4;
      P.rect(t.g, p[0] - 2, p[1] - hh, 4, hh, (x) => (x > p[0] ? C.o : col)); P.rect(t.g, p[0] - 1, p[1] - hh - 4, 2, 4, col); P.set(t.g, p[0] - 1, p[1] - hh + 3, C.c2);
    });
    P.outline(t.g); return t.g;
  }
  // 큰 화분 나무
  function bigplant() {
    const g = cylinder(64, 112, 10, 16, [C.t2, C.t1, C.t0], (x, y, s) => (Math.abs(s - 0.2) < 0.07 ? C.y0 : null), 92), R = P.rng(31);
    P.rect(g, 31, 40, 3, 36, (x) => (x > 32 ? C.w0 : C.w1));
    for (let i = 0; i < 240; i++) {
      const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 20, x = 32 + Math.cos(a) * r * 1.05, y = 34 + Math.sin(a) * r * 0.85 - R() * 4;
      const c = y < 26 ? (R() > 0.4 ? C.m3 : C.m2) : x > 36 ? (R() > 0.5 ? C.m1 : C.m0) : R() > 0.5 ? C.m2 : C.m1;
      P.set(g, x, y, c); P.set(g, x + 1, y, c);
    }
    P.outline(g); return g;
  }
  // 곡물 자루 더미
  function sacks() {
    const g = P.make(64, 56), by = 40;
    const sack = (cx, cy, rx, ry) => { P.ellipse(g, cx, cy, rx, ry, (x, y) => (x > cx + rx * 0.4 ? C.c0 : h(x, y, 5) > 0.88 ? C.c0 : C.c1)); P.rect(g, cx - 2, cy - ry - 2, 4, 3, C.w2); P.rect(g, cx - 3, cy - ry + 1, 6, 1, C.w1); };
    sack(25, by - 7, 8, 8); sack(39, by - 7, 8, 8); sack(32, by - 17, 8, 8);
    P.set(g, 31, by - 14, C.w1); P.set(g, 33, by - 13, C.w1);
    P.outline(g); return g;
  }
  // 채소 상자
  function vegcrate() {
    const g = crate();
    const R = P.rng(12);
    for (let i = 0; i < 26; i++) { const x = 24 + R() * 16, y = 22 + R() * 6; const k = R(); P.ellipse(g, x, y, 2, 1.6, k > 0.66 ? C.r2 : k > 0.33 ? C.m2 : C.y1); }
    for (let i = 0; i < 4; i++) { const x = 26 + i * 4; P.rect(g, x, 18, 1, 4, C.m3); }
    P.outline(g); return g;
  }

  // ── 화장실 ────────────────────────────────────────────────
  // 세면대: 원목 하부장 + 흰 도기 세면볼 + 황동 수도꼭지
  function wcsink() {
    const t = T(84);
    cube(t, 0.12, 0.08, 0.88, 0.62, 0, 26, null, (x, y, f, tt, s) => {
      if (f.nu > f.nv) return s > 0.9 ? C.w0 : C.w1;
      if (s < 0.08 || s > 0.92) return C.w1;
      if (Math.abs(tt - 0.5) < 0.03) return C.w1;
      if (Math.abs(s - 0.45) < 0.04 && (Math.abs(tt - 0.4) < 0.04 || Math.abs(tt - 0.6) < 0.04)) return C.y2;   // 손잡이
      return h(x, y, 3) > 0.88 ? C.w4 : C.w3;
    });
    cube(t, 0.1, 0.06, 0.9, 0.64, 26, 29, (x, y, u, v) => { if (u === undefined) return C.c1; const d = Math.hypot((u - 0.5) / 1.3, v - 0.36); return d < 0.14 ? (d < 0.05 ? C.s2 : C.s4) : d < 0.17 ? C.c0 : C.c2; }, (x, y, f, tt, s) => (s < 0.4 ? C.c2 : f.nu > f.nv ? C.c0 : C.c1));
    const p = scr(t, 0.5, 0.12, 29);   // 수도꼭지
    P.rect(t.g, p[0] - 1, p[1] - 9, 2, 9, (x) => (x > p[0] - 1 ? C.y1 : C.y2)); P.rect(t.g, p[0] - 1, p[1] - 9, 5, 2, C.y2); P.set(t.g, p[0] + 3, p[1] - 7, C.y1);
    P.set(t.g, p[0] - 4, p[1] - 3, C.y2); P.set(t.g, p[0] + 3, p[1] - 2, C.y2);
    // 비누 받침
    const q = scr(t, 0.8, 0.18, 29); P.rect(t.g, q[0] - 2, q[1] - 2, 4, 2, C.c2); P.rect(t.g, q[0] - 1, q[1] - 3, 2, 1, C.p2);
    P.outline(t.g); return t.g;
  }
  // 화장실 칸: 크림색 칸막이 + 남색 문(앞쪽 +v 면) + 사용 표시등
  function wcstall() {
    const t = T(110);
    const part = (x, y, f, tt, s) => (s < 0.05 ? C.k2 : s > 0.92 ? C.k0 : f.nu > f.nv ? C.c0 : C.c1);
    cube(t, 0.02, 0.02, 0.98, 0.08, 6, 60, C.c2, part);                // 뒤판
    cube(t, 0.02, 0.02, 0.08, 0.98, 6, 60, C.c2, part);                // 왼쪽 칸막이
    cube(t, 0.92, 0.02, 0.98, 0.98, 6, 60, C.c2, part);                // 오른쪽 칸막이
    for (const [u, v] of [[0.02, 0.92], [0.92, 0.92]]) cube(t, u, v, u + 0.06, v + 0.06, 0, 6, C.k1, sh(C.k1, C.k0));   // 받침 발
    cube(t, 0.1, 0.92, 0.9, 0.97, 8, 58, C.bl2, (x, y, f, tt, s) => {   // 문
      if (f.nu > f.nv) return C.bl0;
      if (tt < 0.05 || tt > 0.95 || s < 0.04 || s > 0.96) return C.bl0;
      if (tt > 0.78 && tt < 0.86 && Math.abs(s - 0.5) < 0.05) return Math.abs(s - 0.47) < 0.02 ? C.m3 : C.k2;   // 잠금 표시(초록=비어 있음)
      if (Math.abs(s - 0.25) < 0.012 || Math.abs(s - 0.75) < 0.012) return C.bl0;
      return h(x, y, 5) > 0.9 ? C.bl2 : C.bl1;
    });
    cube(t, 0.02, 0.92, 0.98, 0.98, 58, 61, C.k2, sh(C.k2, C.k1));     // 위 가로대
    P.outline(t.g); return t.g;
  }
  // 수건걸이: 원목 스탠드에 흰 수건 · 파란 수건
  function towelrack() {
    const t = T(84);
    for (const v of [0.3, 0.7]) cube(t, 0.46, v - 0.04, 0.54, v + 0.04, 0, 44, C.w4, sh(C.w3, C.w1));
    cube(t, 0.44, 0.22, 0.56, 0.78, 0, 3, C.w3, sh(C.w2, C.w0));
    cube(t, 0.47, 0.26, 0.53, 0.74, 41, 44, C.w4, sh(C.w4, C.w2));
    cube(t, 0.42, 0.3, 0.58, 0.49, 22, 42, C.c2, (x, y, f, tt, s) => (s > 0.85 ? C.bl1 : f.nu > f.nv ? C.c0 : C.c1));
    cube(t, 0.42, 0.51, 0.58, 0.7, 26, 42, C.bl2, (x, y, f, tt, s) => (s > 0.85 ? C.c1 : f.nu > f.nv ? C.bl0 : C.bl1));
    P.outline(t.g); return t.g;
  }

  // 화장실 문 (홀 칸막이에 다는 여닫이 문): kind 'm' 남색 표지판 · 'w' 붉은 표지판. frame 0 닫힘 ~ 2 활짝
  function rdoor(frame, kind) {
    const t = T(124);
    const post = (x, y, f) => (f.nu > f.nv ? C.w1 : h(x, y, 2) > 0.85 ? C.w4 : C.w3);
    cube(t, 0.3, 0.0, 0.7, 0.12, 0, 76, C.w4, post);
    cube(t, 0.3, 0.88, 0.7, 1.0, 0, 76, C.w4, post);
    cube(t, 0.3, 0.0, 0.7, 1.0, 70, 76, (x, y) => (h(x, y, 3) > 0.8 ? C.w5 : C.w4), (x, y, f, tt, s) => (s < 0.2 ? C.w4 : f.nu > f.nv ? C.w1 : C.w2));
    const plate = kind === 'm' ? C.bl1 : C.r2;
    const leaf = (x, y, f, tt, s) => {
      if (f.nu < 0.01 && f.nv < 0.01) return C.w2;
      if (s > 0.9) return f.nu > f.nv ? C.k0 : C.k1;                                     // 아래 철판
      if (tt > 0.3 && tt < 0.7 && s > 0.16 && s < 0.4) {                                // 표지판
        const px = (tt - 0.3) / 0.4, py = (s - 0.16) / 0.24;
        if (px < 0.1 || px > 0.9 || py < 0.08 || py > 0.92) return C.y1;
        const head = Math.hypot((px - 0.5) / 0.6, (py - 0.28) / 0.6) < 0.16;
        const body = kind === 'm' ? Math.abs(px - 0.5) < 0.14 && py > 0.42 && py < 0.85 : py > 0.42 && py < 0.85 && Math.abs(px - 0.5) < 0.06 + (py - 0.42) * 0.45;
        return head || body ? C.c2 : plate;
      }
      if (tt > 0.82 && tt < 0.9 && Math.abs(s - 0.52) < 0.03) return C.y2;              // 손잡이
      if (s < 0.04 || tt < 0.06 || tt > 0.94) return C.w1;
      if (Math.abs(s - 0.62) < 0.01 || Math.abs(s - 0.82) < 0.01) return C.w2;
      return f.nu > f.nv ? (h(x, y, 4) > 0.85 ? C.w3 : C.w2) : h(x, y, 4) > 0.85 ? C.w4 : C.w3;
    };
    const L = 0.76, th = 0.035, ang = [0, 0.7, 1.45][frame], eu = 0.5 + Math.sin(ang) * L, ev = 0.12 + Math.cos(ang) * L;
    const nu = -(ev - 0.12) / L * th, nv = (eu - 0.5) / L * th;
    P.prism(t.g, { ox: t.ox, oy: t.oy, pts: [[0.5 - nu, 0.12 - nv], [eu - nu, ev - nv], [eu + nu, ev + nv], [0.5 + nu, 0.12 + nv]], z0: 3, z1: 66, top: C.w3, side: leaf });
    P.outline(t.g); return t.g;
  }
  // 소변기: 벽에 붙은 흰 도기 + 칸막이 판
  function urinal() {
    const t = T(90);
    cube(t, 0.3, 0.02, 0.7, 0.1, 50, 58, C.k2, sh(C.k2, C.k1));                     // 물내림 장치
    cube(t, 0.48, 0.05, 0.52, 0.1, 40, 50, C.k2, sh(C.k2, C.k1));
    P.prism(t.g, { ox: t.ox, oy: t.oy, pts: circle(0.5, 0.2, 0.17, 12).map(([u, v]) => [u, Math.max(0.04, v)]), z0: 14, z1: 42,
      top: C.c1, side: (x, y, f, tt, s) => (s > 0.85 ? C.c0 : tt < 0.3 ? C.c2 : f.nu > f.nv ? C.c0 : C.c1) });
    const p = scr(t, 0.5, 0.3, 30); P.ellipse(t.g, p[0], p[1], 3, 2, C.s4);
    cube(t, 0.92, 0.02, 0.98, 0.7, 10, 54, C.c2, (x, y, f, tt, s) => (s < 0.05 ? C.k2 : f.nu > f.nv ? C.c0 : C.c1));   // 칸막이 판
    P.outline(t.g); return t.g;
  }
  // 거울 달린 세면대 (칸막이 앞에 세우는 형)
  function wcsinkm() {
    const t = T(110), g0 = wcsink();
    cube(t, 0.16, 0.02, 0.84, 0.08, 30, 72, C.k2, (x, y, f, tt, s) => {
      if (f.nu > f.nv) return C.k1;
      if (tt < 0.07 || tt > 0.93 || s < 0.05 || s > 0.95) return C.k2;
      const r = tt * 0.6 + s; return Math.abs(r - 0.45) < 0.05 || Math.abs(r - 0.62) < 0.03 ? C.c2 : s < 0.5 ? C.t4 : C.s4;
    });
    for (let y = 0; y < g0.h; y++) for (let x = 0; x < g0.w; x++) { const i = (y * g0.w + x) * 4; if (g0.d[i + 3] > 40) P.set(t.g, x, y + (t.g.h - g0.h), '#' + [0, 1, 2].map((k) => g0.d[i + k].toString(16).padStart(2, '0')).join('')); }
    P.outline(t.g); return t.g;
  }
  // 화장대: 원목 탁자 + 둥근 거울 + 작은 병들 + 등
  function vanity() {
    const t = T(100);
    for (const [a, b] of [[0.18, 0.2], [0.76, 0.2], [0.18, 0.74], [0.76, 0.74]]) cube(t, a, b, a + 0.06, b + 0.06, 0, 22, null, sh(C.w3, C.w1));
    cube(t, 0.14, 0.16, 0.86, 0.84, 22, 26, C.w4, (x, y, f, tt, s) => (s < 0.3 ? C.w5 : f.nu > f.nv ? C.w2 : C.w3));
    P.prism(t.g, { ox: t.ox, oy: t.oy, pts: [[0.85, 0.25], [0.9, 0.25], [0.9, 0.75], [0.85, 0.75]], z0: 26, z1: 62, top: C.y1,
      side: (x, y, f, tt, s) => { const d = Math.hypot((tt - 0.5) / 0.5, (s - 0.5) / 0.5); return d > 0.86 ? (d > 1 ? null : C.y1) : f.nu > f.nv ? (s < 0.5 ? C.t4 : C.s4) : C.y0; } });
    const b1 = scr(t, 0.4, 0.35, 26), b2 = scr(t, 0.55, 0.5, 26);
    P.rect(t.g, b1[0] - 1, b1[1] - 5, 3, 5, C.p2); P.set(t.g, b1[0], b1[1] - 6, C.y2);
    P.rect(t.g, b2[0] - 1, b2[1] - 4, 2, 4, C.bl2); P.rect(t.g, b2[0] + 3, b2[1] - 3, 3, 3, C.c2);
    P.outline(t.g); return t.g;
  }
  // 노란 '청소 중' 표지판 (A자 접이식): 앞판은 +v 쪽으로 기울고 뒷다리가 오른쪽 뒤로 보인다
  function wetsign() {
    const g = P.make(32, 34);
    P.poly(g, [[17, 4], [23, 7], [29, 23], [23, 20]], C.y0);                                                             // 뒤판 안쪽
    P.poly(g, [[11, 4], [22, 9.5], [16, 30], [3, 23.5]], (x, y) => (x < 9 && y < 22 ? C.y3 : y > 22 + (x - 3) * 0.5 ? C.y1 : C.y2));
    P.rect(g, 12, 11, 3, 8, C.o); P.rect(g, 11, 21, 3, 3, C.o);                                                          // 느낌표
    P.outline(g); return g;
  }
  // 더러워진 바닥: 물웅덩이 + 휴지 조각
  function wcmess() {
    const g = P.make(40, 20);
    P.ellipse(g, 18, 10, 13, 5, (x, y) => (x < 14 && y < 9 ? C.c2 : C.t4));
    P.ellipse(g, 30, 13, 5, 2.5, C.t4);
    P.rect(g, 8, 13, 4, 2, C.c2); P.set(g, 12, 14, C.c1); P.rect(g, 25, 6, 3, 2, C.c2);
    return g;
  }
  // 고장 표지: 빨간 X 가 있는 노란 판
  function wcbroken() {
    const g = P.make(18, 26), at = (x, y, w, q, c) => P.rect(g, x, y, w, q, (px, py) => c), sk = (x) => Math.floor(x / 2);   // 화장실 칸과 나란하게 비스듬히
    for (let x = 1; x < 17; x++) { at(x, 1 + sk(x), 1, 12, C.y2); at(x, 12 + sk(x), 1, 1, C.y0); }
    for (let i = 0; i < 8; i++) for (const x of [5 + i, 6 + i]) { at(x, 3 + i + sk(x), 1, 1, C.r2); at(18 - x, 3 + i + sk(18 - x), 1, 1, C.r2); }
    at(8, 17, 2, 6, C.k1);
    P.outline(g); return g;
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
    reg('tree0', tree(0), 112 / 128); reg('tree1', tree(1), 112 / 128); reg('lamppost', lamppost(), 92 / 100);
    reg('fence', fence()); reg('bush', bush(), 38 / 52); reg('stall', stall(), 86 / 110); reg('well', well(), 58 / 80);
    for (let f = 0; f < 3; f++) { reg('kdoor' + f, kdoor(f)); reg('kdoorh' + f, kdoor(f, true)); }
    reg('rtable', rtable()); reg('ltable', ltable());
    reg('sqtable', sqtable()); reg('duotable_u', duotable('u')); reg('duotable_v', duotable('v'));
    reg('longtable_u', longtable('u'), 56 / 80); reg('longtable_v', longtable('v'), 56 / 80); reg('bigtable', bigtable(), 64 / 96); reg('barstool', barstool(), 48 / 64);
    for (const d of ['r', 'l', 'd', 'u']) { reg('chair_' + d, chair(d)); reg('schair_' + d, chair(d, true)); }
    for (const d of ['l', 'u']) { reg('chair_' + d + '_back', chair(d, false, true)); reg('schair_' + d + '_back', chair(d, true, true)); }
    reg('counter', counter('v')); reg('counterh', counter('u')); reg('counter_c', counter('c'));
    reg('dishcab', dishcab()); reg('potrack', potrack()); reg('jarshelf', jarshelf()); reg('clock', clock());
    reg('wcsink', wcsink()); reg('wcstall', wcstall()); reg('towelrack', towelrack());
    reg('urinal', urinal()); reg('wcsinkm', wcsinkm()); reg('vanity', vanity());
    for (let f = 0; f < 3; f++) { reg('rdoorm' + f, rdoor(f, 'm')); reg('rdoorw' + f, rdoor(f, 'w')); }
    P.register(scene, 'wetsign', wetsign(), 'placeholder-prop'); P.register(scene, 'wcmess', wcmess(), 'placeholder-prop'); P.register(scene, 'wcbroken', wcbroken(), 'placeholder-prop');
    reg('sideboard', sideboard()); reg('bigplant', bigplant(), 92 / 112); reg('sacks', sacks(), 40 / 56); reg('vegcrate', vegcrate());
    for (const q of ['L', 'R']) { P.register(scene, 'lantern_' + q, lantern(q), 'placeholder-prop'); BB.TexOrigin['lantern_' + q] = [0.5, 10 / 44]; }
    for (const s of [0, 1]) P.register(scene, 'lightswitch' + s, lightSwitch(s), 'placeholder-prop');
    P.register(scene, 'pot_ov', potOverlay(), 'placeholder-prop');
    P.register(scene, 'pan_ov', panOverlay(), 'placeholder-prop');
  };
})();

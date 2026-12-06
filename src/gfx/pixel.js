// 픽셀 드로잉 유틸리티 — ImageData 위에 직접 점을 찍어 텍스처를 만든다.
(function () {
  const cache = {};
  function rgba(hex) {
    if (cache[hex]) return cache[hex];
    const h = hex.replace('#', '');
    return (cache[hex] = [
      parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16),
      h.length > 6 ? parseInt(h.slice(6, 8), 16) : 255,
    ]);
  }
  const pick = (f, ...a) => (typeof f === 'function' ? f(...a) : f);

  const P = (BB.px = {
    rgba,
    rng(seed) {
      let s = (seed * 2654435761) >>> 0 || 1;
      return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
    },
    hash(x, y, s = 0) {
      let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    },
    make(w, h) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(w, h);
      return { c, ctx, img, d: img.data, w, h };
    },
    set(g, x, y, col) {
      if (!col) return;
      x = Math.floor(x); y = Math.floor(y);
      if (x < 0 || y < 0 || x >= g.w || y >= g.h) return;
      const [r, gg, b, a] = rgba(col);
      const i = (y * g.w + x) * 4, d = g.d;
      if (a === 255 || d[i + 3] === 0) { d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = a; return; }
      const k = a / 255;
      d[i] = r * k + d[i] * (1 - k); d[i + 1] = gg * k + d[i + 1] * (1 - k); d[i + 2] = b * k + d[i + 2] * (1 - k);
      d[i + 3] = Math.max(d[i + 3], a);
    },
    alpha(g, x, y) { return x < 0 || y < 0 || x >= g.w || y >= g.h ? 0 : g.d[(y * g.w + x) * 4 + 3]; },
    rect(g, x, y, w, h, col) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P.set(g, x + i, y + j, pick(col, x + i, y + j)); },
    fill(g, test, col) {
      for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (test(x + 0.5, y + 0.5)) P.set(g, x, y, pick(col, x, y));
    },
    poly(g, pts, col) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      for (let y = Math.floor(y0); y <= Math.ceil(y1); y++)
        for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
          const px = x + 0.5, py = y + 0.5;
          let inside = false;
          for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
            const [xi, yi] = pts[i], [xj, yj] = pts[j];
            if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
          }
          if (inside) P.set(g, x, y, pick(col, x, y));
        }
    },
    line(g, x0, y0, x1, y1, col) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        P.set(g, x0, y0, pick(col, x0, y0));
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    },
    ellipse(g, cx, cy, rx, ry, col) {
      P.fill(g, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, col);
    },
    // 불투명 픽셀 바깥쪽에 1px 외곽선을 자동으로 두른다.
    outline(g, col = BB.C.o) {
      const a = new Uint8Array(g.w * g.h);
      for (let i = 0; i < g.w * g.h; i++) a[i] = g.d[i * 4 + 3] > 40 ? 1 : 0;
      const on = (x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h && a[y * g.w + x];
      for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++)
        if (!a[y * g.w + x] && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) P.set(g, x, y, col);
    },
    // 2:1 쿼터뷰 상자. 바닥 마름모 중심 (cx,by), 반폭 hw, 반높이 hh, 높이 h.
    // 면 색 함수: top(x,y,u,v) / left(x,y,t,s) / right(x,y,t,s)  (t: 가로 0..1, s: 위→아래 0..1)
    box(g, o) {
      const { cx, by, hw, hh, h } = o, ty = by - h;
      const Nt = [cx, ty - hh], Et = [cx + hw, ty], St = [cx, ty + hh], Wt = [cx - hw, ty];
      const E = [cx + hw, by], S = [cx, by + hh], W = [cx - hw, by];
      if (h > 0) {
        if (o.left) P.poly(g, [Wt, St, S, W], (x, y) => { const t = (x + 0.5 - (cx - hw)) / hw, top = ty + t * hh; return pick(o.left, x, y, t, (y + 0.5 - top) / h); });
        if (o.right) P.poly(g, [St, Et, E, S], (x, y) => { const t = (x + 0.5 - cx) / hw, top = ty + hh - t * hh; return pick(o.right, x, y, t, (y + 0.5 - top) / h); });
      }
      if (o.top) P.poly(g, [Nt, Et, St, Wt], (x, y) => {
        const X = x + 0.5 - cx, Y = y + 0.5 - (ty - hh);
        return pick(o.top, x, y, (X / hw + Y / hh) / 2, (Y / hh - X / hw) / 2);
      });
      if (o.hi) { P.line(g, Wt[0] + 1, Wt[1], St[0], St[1] - 1, o.hi); P.line(g, St[0], St[1] - 1, Et[0] - 1, Et[1], o.hi); }
      if (o.edge && h > 2) P.line(g, St[0], St[1], S[0], S[1] - 1, o.edge);
    },
    // 임의의 사각 바닥면(타일 uv 좌표)을 가진 쿼터뷰 기둥. ox,oy = 타일 (0,0) 꼭짓점의 화면 위치.
    // side(x,y,face,t,s): face = {nu,nv} 바깥 법선, t: 가로 0..1, s: 위→아래 0..1
    prism(g, o) {
      const pts = o.pts, n = pts.length;
      const pr = (u, v, z) => [o.ox + (u - v) * 32, o.oy + (u + v) * 16 - z];
      const cu = pts.reduce((a, p) => a + p[0], 0) / n, cv = pts.reduce((a, p) => a + p[1], 0) / n;
      const H = o.z1 - o.z0;
      if (o.side && H > 0) for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n];
        let nu = b[1] - a[1], nv = -(b[0] - a[0]);
        const mu = (a[0] + b[0]) / 2 - cu, mv = (a[1] + b[1]) / 2 - cv;
        if (nu * mu + nv * mv < 0) { nu = -nu; nv = -nv; }
        if (nu + nv <= 0.001) continue;
        const A1 = pr(a[0], a[1], o.z1), B1 = pr(b[0], b[1], o.z1), B0 = pr(b[0], b[1], o.z0), A0 = pr(a[0], a[1], o.z0);
        const xl = Math.min(A1[0], B1[0]), xr = Math.max(A1[0], B1[0]);
        P.poly(g, [A1, B1, B0, A0], (x, y) => {
          const t = xr > xl ? (x + 0.5 - xl) / (xr - xl) : 0.5;
          const ty = A1[0] < B1[0] ? A1[1] + (B1[1] - A1[1]) * t : B1[1] + (A1[1] - B1[1]) * t;
          return pick(o.side, x, y, { nu, nv }, t, (y + 0.5 - ty) / H);
        });
      }
      if (o.top) P.poly(g, pts.map((p) => pr(p[0], p[1], o.z1)), (x, y) => {
        const X = x + 0.5 - o.ox, Y = y + 0.5 - o.oy + o.z1;
        return pick(o.top, x, y, (X / 32 + Y / 16) / 2, (Y / 16 - X / 32) / 2);
      });
    },
    // 단계(band)가 있는 원형 그라디언트 — 픽셀아트 조명용
    radial(g, cx, cy, r, col, alphas) {
      const [R, G, B] = rgba(col);
      for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
        if (d >= 1) continue;
        const band = Math.min(alphas.length - 1, Math.floor(d * alphas.length));
        const i = (y * g.w + x) * 4;
        g.d[i] = R; g.d[i + 1] = G; g.d[i + 2] = B; g.d[i + 3] = Math.round(alphas[band] * 255);
      }
    },
    mirror(src) {
      const g = P.make(src.w, src.h);
      for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
        const a = (y * src.w + x) * 4, b = (y * src.w + (src.w - 1 - x)) * 4;
        for (let k = 0; k < 4; k++) g.d[b + k] = src.d[a + k];
      }
      return g;
    },
    blit(dst, src, ox, oy) {
      for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
        const a = (y * src.w + x) * 4;
        if (src.d[a + 3] === 0) continue;
        const X = ox + x, Y = oy + y;
        if (X < 0 || Y < 0 || X >= dst.w || Y >= dst.h) continue;
        const b = (Y * dst.w + X) * 4;
        for (let k = 0; k < 4; k++) dst.d[b + k] = src.d[a + k];
      }
    },
    // 고립 픽셀 제거: 상하좌우 4칸 중 3칸 이상이 같은 색인데 혼자 다른 점(노이즈)을 그 색으로 바꾼다.
    // 선·테두리처럼 이어진 픽셀은 이웃이 같은 색이라 남는다.
    despeckle(g, passes = 2) {
      const W = g.w, H = g.h, d = g.d;
      for (let pass = 0; pass < passes; pass++) {
        const src = new Uint8ClampedArray(d), key = (i) => (src[i] << 24) | (src[i + 1] << 16) | (src[i + 2] << 8) | src[i + 3];
        let changed = 0;
        for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
          const i = (y * W + x) * 4; if (src[i + 3] < 255) continue;
          const me = key(i), nb = [i - 4, i + 4, i - W * 4, i + W * 4];
          if (nb.some((j) => src[j + 3] < 255)) continue;
          const ks = nb.map(key); if (ks.includes(me)) continue;
          for (const k of ks) if (ks.filter((q) => q === k).length >= 3) { const j = nb[ks.indexOf(k)]; d[i] = src[j]; d[i + 1] = src[j + 1]; d[i + 2] = src[j + 2]; changed++; break; }
        }
        if (!changed) break;
      }
      return g;
    },
    commit(g) { g.ctx.putImageData(g.img, 0, 0); return g; },
    // Phaser 텍스처로 등록하고 에셋 목록에 '임시 생성' 으로 기록
    register(scene, key, g, kind = 'generated') {
      if (/tile|furniture|prop/.test(kind)) P.despeckle(g);
      P.commit(g);
      if (scene.textures.exists(key)) scene.textures.remove(key);
      const tex = scene.textures.addCanvas(key, g.c);
      BB.ASSET_MANIFEST.textures[key] = { kind, w: g.w, h: g.h };
      return tex;
    },
  });
})();

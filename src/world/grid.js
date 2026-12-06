// 쿼터뷰 좌표 변환 + 충돌 그리드 + A* 경로 탐색
(function () {
  BB.Iso = {
    ox: 0, oy: 0,
    toScreen(u, v) { return { x: (u - v) * 32 + BB.Iso.ox, y: (u + v) * 16 + BB.Iso.oy }; },
    // 화면 방향 벡터 → 타일 좌표 이동량
    screenToTileDelta(sx, sy) { return { du: sx / 64 + sy / 32, dv: sy / 32 - sx / 64 }; },
    depth(u, v) { return (u + v) * 10; },
  };

  BB.Grid = class {
    constructor(w, h) { this.w = w; this.h = h; this.cells = new Uint8Array(w * h); }  // 0 빈칸, 1 막힘, 2 의자(손님만)
    get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 1 : this.cells[y * this.w + x]; }
    set(x, y, v) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.cells[y * this.w + x] = v; }
    blocked(x, y) { return this.get(x, y) !== 0; }
    // 원형(반지름 r) 몸체가 (u,v)에 있을 때 충돌 여부
    collides(u, v, r) {
      const pts = [[u - r, v - r], [u + r, v - r], [u - r, v + r], [u + r, v + r]];
      return pts.some(([a, b]) => this.blocked(Math.floor(a), Math.floor(b)));
    }
    // 4방향 A*. goal 칸은 의자(2)여도 허용
    path(sx, sy, gx, gy) {
      const W = this.w, key = (x, y) => y * W + x;
      const ok = (x, y) => (x === gx && y === gy) ? this.get(x, y) !== 1 : this.get(x, y) === 0;
      const open = [{ x: sx, y: sy, g: 0, f: 0 }], came = new Map(), gs = new Map([[key(sx, sy), 0]]);
      const closed = new Set();
      while (open.length) {
        let bi = 0; for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
        const cur = open.splice(bi, 1)[0], ck = key(cur.x, cur.y);
        if (cur.x === gx && cur.y === gy) {
          const out = []; let k = ck;
          while (k !== undefined && k !== key(sx, sy)) { out.unshift({ x: k % W, y: Math.floor(k / W) }); k = came.get(k); }
          return out;
        }
        if (closed.has(ck)) continue; closed.add(ck);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cur.x + dx, ny = cur.y + dy, nk = key(nx, ny);
          if (!ok(nx, ny) || closed.has(nk)) continue;
          const ng = cur.g + 1;
          if (ng < (gs.get(nk) ?? 1e9)) { gs.set(nk, ng); came.set(nk, ck); open.push({ x: nx, y: ny, g: ng, f: ng + Math.abs(gx - nx) + Math.abs(gy - ny) }); }
        }
      }
      return null;
    }
  };
})();

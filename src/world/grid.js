// 쿼터뷰 좌표 변환 + 충돌 그리드 + A* 경로 탐색
(function () {
  BB.Iso = {
    ox: 0, oy: 0,
    toScreen(u, v) { return { x: (u - v) * 32 + BB.Iso.ox, y: (u + v) * 16 + BB.Iso.oy }; },
    toTile(x, y) { const X = x - BB.Iso.ox, Y = y - BB.Iso.oy; return { u: (X / 32 + Y / 16) / 2, v: (Y / 16 - X / 32) / 2 }; },
    screenToTileDelta(sx, sy) { return { du: sx / 64 + sy / 32, dv: sy / 32 - sx / 64 }; },
    depth(u, v) { return (u + v) * 10; },
  };

  // 칸 값: 0 빈칸 · 1 막힘 · 2 의자(손님만 목표로 진입) · 3 문(열렸을 때만 통과)
  BB.Grid = class {
    constructor(w, h) { this.w = w; this.h = h; this.cells = new Uint8Array(w * h); this.staffOnly = new Uint8Array(w * h); this.custDoor = new Uint8Array(w * h); this.doorOpen = {}; }
    get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 1 : this.cells[y * this.w + x]; }
    set(x, y, v) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.cells[y * this.w + x] = v; }
    blocked(x, y) { const c = this.get(x, y); return c === 3 ? !this.doorOpen[x + ',' + y] : c !== 0; }
    // 원형 몸체(반지름 r)가 (u,v)에 있을 때 충돌 여부
    collides(u, v, r) {
      return [[u - r, v - r], [u + r, v - r], [u - r, v + r], [u + r, v + r]].some(([a, b]) => this.blocked(Math.floor(a), Math.floor(b)));
    }
    // 4방향 A*. opts.customer: 직원 전용 구역(주방)과 문을 피한다. 목표 칸이 의자(2)여도 허용
    path(sx, sy, gx, gy, opts = {}) {
      const W = this.w, key = (x, y) => y * W + x;
      const ok = (x, y) => {
        const c = this.get(x, y);
        if (opts.customer && this.staffOnly[key(x, y)]) return false;
        if (x === gx && y === gy) return c !== 1;
        return c === 0 || (c === 3 && (!opts.customer || this.custDoor[key(x, y)] === 1));   // 손님은 화장실 문만 지난다
      };
      const open = [{ x: sx, y: sy, g: 0, f: 0 }], came = new Map(), gs = new Map([[key(sx, sy), 0]]), closed = new Set();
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

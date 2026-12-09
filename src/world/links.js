// 출입구(맵 연결) 시스템
// 모든 출입구는 고유 ID 를 갖고, 목적지 맵과 "목적지 출입구 ID" 로 짝을 이룬다 (좌표·NPC 위치로 연결하지 않음).
// 출입구 데이터: { id, x, y, to(목적지 맵), toDoor(목적지 출입구 ID), label, hours?(BB.Time 영업시간 키 또는 [시작분, 끝분]),
//                 locked?(잠김 안내 문구 · S.data.doors[id].locked 로 열고 닫음), interact?(false 면 상호작용 표시 없음), face?, in? }
//  - 벽 문: 맨 윗줄(y=0) 또는 왼쪽 열(x=0)의 벽 칸
//  - 가장자리 길: 맵 밖 한 칸(x=-1 · x=W · y=-1 · y=H). 그쪽으로 걸어 나가면 이동
// 도착 좌표 = 짝 출입구에서 맵 안쪽으로 한 칸 (막혀 있으면 가장 가까운 빈 칸). 도착 방향 = 문을 등지고 맵 안쪽
(function () {
  const S = BB.State;
  const L = (BB.MapLinks = {
    errors: [],
    map(id) { return BB.Maps[id]; },
    door(mapId, doorId) { const m = BB.Maps[mapId]; return m && (m.doors || []).find((d) => d.id === doorId); },
    size(m) { return { W: m.rows[0].length, H: m.rows.length }; },
    // 맵 안쪽 방향 (칸 단위)
    inward(m, d) {
      if (d.in) return d.in;
      const { W, H } = L.size(m);
      if (d.y < 0) return [0, 1]; if (d.y >= H) return [0, -1];
      if (d.x < 0) return [1, 0]; if (d.x >= W) return [-1, 0];
      if (d.y === 0) return [0, 1]; if (d.x === 0) return [1, 0];
      if (d.y === H - 1) return [0, -1]; if (d.x === W - 1) return [-1, 0];
      return [0, 1];
    },
    // 문을 등진 방향: 화면에서 아래쪽으로 들어오면 앞모습, 위쪽으로 들어가면 뒷모습
    facing(m, d) {
      if (d.face) return d.face;
      const [du, dv] = L.inward(m, d), sy = (du + dv) * 16;
      return sy >= 0 ? 'down' : 'up';
    },
    // 정적 막힘 칸 (벽 · 오브젝트 점유). 실행 중에는 장면의 충돌 그리드를 쓴다
    staticBlocked(m) {
      const { W, H } = L.size(m), b = new Uint8Array(W * H), FL = BB.FLOORCHARS || {};
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!(m.rows[y][x] in FL)) b[y * W + x] = 1;
      for (const o of m.objects || []) {
        if (o.req) continue;
        const def = BB.ObjDefs[o.type] || {}, w = def.w || 1, h = def.h || 1;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (o.x + i < W && o.y + j < H) b[(o.y + j) * W + o.x + i] = 1;
      }
      if (m.vendor) b[m.vendor.y * W + m.vendor.x] = 1;
      return { W, H, at: (x, y) => x < 0 || y < 0 || x >= W || y >= H || !!b[y * W + x] };
    },
    // 도착 칸: 안쪽 한 칸에서 시작해 막혀 있으면 가까운 빈 칸 (너비 우선)
    arrival(mapId, doorId, blocked) {
      const m = BB.Maps[mapId], d = L.door(mapId, doorId); if (!m || !d) return null;
      const [du, dv] = L.inward(m, d), isB = blocked || L.staticBlocked(m).at;
      const sx = d.x + du, sy = d.y + dv, seen = new Set([sx + ',' + sy]), q = [[sx, sy]];
      while (q.length) {
        const [x, y] = q.shift();
        if (!isB(x, y)) return { x: x + 0.5, y: y + 0.5, dir: L.facing(m, d) };
        if (seen.size > 60) break;
        for (const [a, b] of [[x + du, y + dv], [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (!seen.has(a + ',' + b)) { seen.add(a + ',' + b); q.push([a, b]); }
      }
      return null;
    },
    // 지금 지날 수 있는지: { ok, msg }
    check(d) {
      if (!d.to) return { ok: false, msg: d.locked || `${d.label} — 아직 갈 수 없습니다.` };
      const st = (S.data.doors || {})[d.id];
      const locked = st && 'locked' in st ? st.locked : !!d.locked;
      if (locked) return { ok: false, msg: typeof d.locked === 'string' ? d.locked : `${d.label} — 잠겨 있습니다.` };
      if (d.hours) {
        const T = BB.Time, open = Array.isArray(d.hours) ? T.within(d.hours) : T.isOpenHours(d.hours);
        if (!open) return { ok: false, msg: `${d.label} — 지금은 닫혀 있습니다 (${Array.isArray(d.hours) ? `${T.clock(d.hours[0], '24h')}~${T.clock(d.hours[1], '24h')}` : T.hoursLabel(d.hours)})` };
      }
      return { ok: true };
    },
    setLocked(doorId, on) { S.data.doors = S.data.doors || {}; S.data.doors[doorId] = { ...(S.data.doors[doorId] || {}), locked: !!on }; },
    // 연결 검사: 모든 출입구 ID 가 유일한지, 목적지 출입구가 있는지, 목적지 출입구가 다시 이 문을 가리키는지(양방향), 도착 칸이 빈 칸인지
    validate() {
      const errs = [], ids = new Map();
      for (const [mid, m] of Object.entries(BB.Maps)) for (const d of m.doors || []) {
        if (!d.id) { errs.push(`${mid}: ID 없는 출입구 (${d.x},${d.y})`); continue; }
        if (ids.has(d.id)) errs.push(`출입구 ID 중복: ${d.id} (${ids.get(d.id)}, ${mid})`); ids.set(d.id, mid);
      }
      for (const [mid, m] of Object.entries(BB.Maps)) for (const d of m.doors || []) {
        if (!d.id || !d.to) continue;
        const t = L.door(d.to, d.toDoor);
        if (!BB.Maps[d.to]) { errs.push(`${d.id}: 목적지 맵 없음 (${d.to})`); continue; }
        if (!t) { errs.push(`${d.id}: 목적지 출입구 없음 (${d.to}.${d.toDoor})`); continue; }
        if (t.to !== mid || t.toDoor !== d.id) errs.push(`${d.id}: 양방향 아님 — ${t.id} 는 ${t.to}.${t.toDoor} 로 연결됨`);
        const a = L.arrival(d.to, d.toDoor);
        if (!a) errs.push(`${d.id}: ${d.to} 에 도착할 빈 칸이 없음`);
        else { const [du, dv] = L.inward(BB.Maps[d.to], t); if (Math.floor(a.x) !== t.x + du || Math.floor(a.y) !== t.y + dv) errs.push(`${d.id}: 도착 칸이 문 바로 앞이 아님 (${a.x},${a.y})`); }
      }
      L.errors = errs;
      if (errs.length) console.error('[출입구 연결 오류]\n' + errs.join('\n'));
      return errs;
    },
    // 표 (검수용): 출입구 ID · 현재 맵 · 목적지 맵 · 목적지 출입구 · 도착 좌표 · 방향
    table() {
      const out = [];
      for (const [mid, m] of Object.entries(BB.Maps)) for (const d of m.doors || []) {
        const a = d.to ? L.arrival(d.to, d.toDoor) : null;
        out.push({ id: d.id, map: mid, x: d.x, y: d.y, to: d.to || '-', toDoor: d.toDoor || '-', arrive: a ? `${a.x},${a.y} ${a.dir}` : '-', hours: d.hours || '', locked: d.locked ? 'Y' : '' });
      }
      return out;
    },
  });
})();

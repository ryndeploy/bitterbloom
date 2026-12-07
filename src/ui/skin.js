// 픽셀 UI 스킨: 9-slice 틀과 로고를 캔버스로 직접 찍어 CSS 변수(border-image)로 쓴다. 안티앨리어싱 없음, 1칸 = 게임 픽셀 1개
(function () {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
  const dot = (x, X, Y, col, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };
  // 틀: 바깥 검정 1칸 · 밝은 면(위·왼) / 어두운 면(아래·오른) · 안쪽 금선 · 모서리 징
  function frame(size, c) {
    const [cv, x] = mk(size, size), n = size, E = n - 1;
    dot(x, 0, 0, c.fill, n, n);
    dot(x, 0, 0, c.o, n, 1); dot(x, 0, E, c.o, n, 1); dot(x, 0, 0, c.o, 1, n); dot(x, E, 0, c.o, 1, n);
    dot(x, 1, 1, c.hi, n - 2, 1); dot(x, 1, 1, c.hi, 1, n - 2);                       // 밝은 면
    dot(x, 1, E - 1, c.lo, n - 2, 1); dot(x, E - 1, 1, c.lo, 1, n - 2);               // 어두운 면
    dot(x, 2, 2, c.mid, n - 4, 1); dot(x, 2, 2, c.mid, 1, n - 4);                     // 안쪽 줄 (면 전환)
    dot(x, 2, E - 2, c.line, n - 4, 1); dot(x, E - 2, 2, c.line, 1, n - 4); dot(x, 2, 2, c.line, n - 4, 1); dot(x, 2, 2, c.line, 1, n - 4);
    for (const [a, b] of [[0, 0], [E, 0], [0, E], [E, E]]) dot(x, a, b, '#00000000');
    for (const [a, b] of [[0, 0], [E, 0], [0, E], [E, E]]) x.clearRect(a, b, 1, 1);
    // 모서리 징
    for (const [a, b] of [[3, 3], [E - 4, 3], [3, E - 4], [E - 4, E - 4]]) { dot(x, a, b, c.rivet, 2, 2); dot(x, a, b, c.rivetHi); }
    return cv;
  }
  const SK = (BB.Skin = {
    urls: {},
    build() {
      const base = { o: '#0b0d16' };
      const sets = {
        btn:     Object.assign({ fill: '#243146', hi: '#6a88ac', lo: '#0c121c', mid: '#34475f', line: '#34475f', rivet: '#8fb0d0', rivetHi: '#dff2ff' }, base),
        btnHot:  Object.assign({ fill: '#35527a', hi: '#bfe6ff', lo: '#101a2a', mid: '#6aa6d8', line: '#9ad0ff', rivet: '#dff2ff', rivetHi: '#ffffff' }, base),
        btnOff:  Object.assign({ fill: '#1a212c', hi: '#3a4656', lo: '#0e1218', mid: '#242c38', line: '#242c38', rivet: '#3a4656', rivetHi: '#4a5666' }, base),
        btnSel:  Object.assign({ fill: '#1f5a70', hi: '#aef0ff', lo: '#0c202c', mid: '#4aa0c0', line: '#7ad0e8', rivet: '#aef0ff', rivetHi: '#ffffff' }, base),
        panel:   Object.assign({ fill: '#101822', hi: '#46607f', lo: '#06090e', mid: '#1c2a3c', line: '#6fb4e0', rivet: '#6fb4e0', rivetHi: '#bfe6ff' }, base),
        slot:    Object.assign({ fill: '#1c2838', hi: '#5a7898', lo: '#0c121a', mid: '#2e4058', line: '#2e4058', rivet: '#7898b8', rivetHi: '#cfe8ff' }, base),
      };
      for (const k in sets) SK.urls[k] = `url(${frame(k === 'panel' ? 16 : 14, sets[k]).toDataURL()})`;
      SK.slice = { btn: 6, panel: 7, slot: 6 };
    },
    apply(ui, z) {
      for (const k in SK.urls) ui.style.setProperty('--sk-' + k, SK.urls[k]);
      ui.style.setProperty('--z', z);
    },
    // 톱니바퀴 아이콘 18×18: 위쪽 왼쪽 빛, 아래쪽 오른쪽 그림자, 검정 외곽선
    gear() {
      const n = 18, [cv, x] = mk(n, n), c = (n - 1) / 2, img = x.createImageData(n, n);
      const put = (px, py, col) => { const i = (py * n + px) * 4; img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2]; img.data[i + 3] = 255; };
      const inside = (px, py) => {
        const dx = px - c, dy = py - c, r = Math.hypot(dx, dy), ang = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
        const tooth = Math.abs(((ang + 22.5) % 45) - 22.5) < 11;
        return r <= (tooth ? 7.6 : 5.9) && r >= 2.6;
      };
      const mask = []; for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) mask[py * n + px] = inside(px, py);
      const at = (px, py) => px >= 0 && py >= 0 && px < n && py < n && mask[py * n + px];
      for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) {
        if (at(px, py)) {
          const lit = !at(px - 1, py - 1) || !at(px, py - 1) || !at(px - 1, py), sh = !at(px + 1, py + 1) || !at(px + 1, py) || !at(px, py + 1);
          put(px, py, lit && !sh ? [223, 242, 255] : sh && !lit ? [70, 96, 130] : (px + py < c * 2 ? [159, 184, 216] : [118, 146, 182]));
        }
      }
      const snap = Uint8ClampedArray.from(img.data), has = (px, py) => px >= 0 && py >= 0 && px < n && py < n && snap[(py * n + px) * 4 + 3] > 0;
      for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) if (!has(px, py)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (has(px + dx, py + dy)) { put(px, py, [8, 11, 20]); break; }
      x.putImageData(img, 0, 0); return cv.toDataURL();
    },
    // BITTERBLOOM 로고: 올드블랙풍 굵은 블랙레터 픽셀 글자(쐐기 세리프 · 각진 획)를 직접 찍고 외곽선만 두른다. 입체·그림자 없음
    logo() {
      const G = {
        B: ['#########...', '.##########.', '..####.#####', '..####..####', '..####..####', '..####.####.', '..#######...', '..########..', '..####.####.', '..####..####', '..####..####', '..####..####', '..####.####.', '.#########..', '#########...'],
        I: ['######.', '.######', '..####.', '..####.', '..####.', '..####.', '..####.', '..####.', '..####.', '..####.', '..####.', '..####.', '..####.', '.######', '######.'],
        T: ['#############', '#############', '##...####..##', '#....####...#', '.....####....', '.....####....', '.....####....', '.....####....', '.....####....', '.....####....', '.....####....', '.....####....', '.....####....', '....######...', '...######....'],
        E: ['###########.', '.###########', '..####...###', '..####....##', '..####.....#', '..####.#....', '..######....', '..######....', '..####.#....', '..####.....#', '..####....##', '..####...###', '..####..####', '.###########', '###########.'],
        R: ['#########....', '.##########..', '..####.#####.', '..####..####.', '..####..####.', '..####.####..', '..#######....', '..########...', '..####.####..', '..####..####.', '..####..####.', '..####...####', '..####...####', '.######..####', '######....###'],
        L: ['######......', '.######.....', '..####......', '..####......', '..####......', '..####......', '..####......', '..####......', '..####......', '..####......', '..####.....#', '..####....##', '..####...###', '.###########', '###########.'],
        O: ['...#######..', '.##########.', '#####..#####', '####....####', '####....####', '####....####', '####....####', '####....####', '####....####', '####....####', '####....####', '####....####', '#####..#####', '.##########.', '..#######...'],
        M: ['####..####..####....', '.#################..', '..################..', '..####..####..####..', '..####..####..####..', '..####..####..####..', '..####..####..####..', '..####..####..####..', '..####..####..####..', '..####..####..####..', '..####..####..####..', '..####..####..####..', '..####..####..####..', '..#####.#####.#####.', '...####..####..####.'],
      };
      const txt = 'BITTERBLOOM', gap = 1, pad = 2, GH = 15;
      let X = 0; const cells = [];
      for (const ch of txt) { const g = G[ch]; g.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] === '#') cells.push([X + x, y]); }); X += g[0].length + gap; }
      const w = X - gap + pad * 2, h = GH + pad * 2, [cv, x] = mk(w, h), out = x.createImageData(w, h);
      const put = (px, py, col, a = 255) => { const i = (py * w + px) * 4; out.data[i] = col[0]; out.data[i + 1] = col[1]; out.data[i + 2] = col[2]; out.data[i + 3] = a; };
      const bands = [[246, 252, 255], [214, 238, 255], [170, 212, 244], [128, 176, 226], [92, 134, 196], [66, 100, 164]];
      for (const [cx, cy] of cells) put(cx + pad, cy + pad, bands[Math.min(bands.length - 1, Math.floor((cy / GH) * bands.length))]);
      const snap = Uint8ClampedArray.from(out.data), has = (px, py) => px >= 0 && py >= 0 && px < w && py < h && snap[(py * w + px) * 4 + 3] > 0;
      for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {   // 검정 외곽선 1칸
        if (has(px, py)) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (has(px + dx, py + dy)) { put(px, py, [11, 13, 22]); break; }
      }
      x.putImageData(out, 0, 0);
      return { url: cv.toDataURL(), w, h };
    },
  });
})();
